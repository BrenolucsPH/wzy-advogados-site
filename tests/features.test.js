import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { startTestServer, postJson, validLead } from './helpers.js';
import { normalizeBrPhone, formatBrPhone, contactSchema } from '../src/server/validation.js';
import { openDatabase } from '../src/server/db.js';
import { processMailQueue } from '../src/server/mailer.js';
import { loadConfig } from '../src/server/config.js';
import { backupDatabase, restoreDatabase } from '../scripts/backup-lib.js';
import { esc } from '../src/site/layout.js';
import { PRIVACY_VERSION } from '../src/site/content/legal-version.js';

describe('normalização de entradas (UX-08, EXT-06)', () => {
  test('telefone aceita vários formatos', () => {
    for (const input of ['+55 (11) 91234-5678', '011 91234 5678', '11912345678', ' 11 9 1234-5678 ']) {
      assert.equal(normalizeBrPhone(input), '11912345678', input);
    }
    assert.equal(normalizeBrPhone('(21) 3456-7890'), '2134567890');
    for (const bad of ['123', '(00) 91234-5678', '(11) 81234-5678', '(11) 9123-4567', '1191234567890']) {
      assert.equal(normalizeBrPhone(bad), null, bad);
    }
    assert.equal(formatBrPhone('11912345678'), '(11) 91234-5678');
    assert.equal(formatBrPhone('2134567890'), '(21) 3456-7890');
  });

  test('nome e e-mail com espaços extras são limpos', () => {
    const r = contactSchema.safeParse({ ...validLead(), name: '  Ana   Paula  ', email: '  ANA@Example.COM ' });
    assert.ok(r.success);
    assert.equal(r.data.name, 'Ana Paula');
    assert.equal(r.data.email, 'ana@example.com');
  });

  test('exige ao menos um meio de contato', () => {
    const r = contactSchema.safeParse({ ...validLead(), email: '', phone: '' });
    assert.ok(!r.success);
  });
});

describe('fluxo de contato', () => {
  test('envio válido grava o contato e o registro de aceite (LGPD-02)', async () => {
    const srv = await startTestServer();
    try {
      const res = await postJson(srv.base, '/api/contato', { ...validLead(), phone: '11 91234-5678' });
      assert.equal(res.status, 201);
      const row = /** @type {any} */ (srv.db.raw.prepare('SELECT * FROM leads').get());
      assert.equal(row.name, 'Maria da Silva');
      assert.equal(row.phone, '11912345678');
      assert.equal(row.privacy_version, PRIVACY_VERSION);
      assert.match(row.privacy_ack_at, /^\d{4}-\d{2}-\d{2}T/);
      assert.equal(row.mail_status, 'pending');
      assert.equal(srv.savedCount(), 1, 'fila de e-mail acionada');
    } finally {
      await srv.close();
    }
  });

  test('erros voltam por campo, com mensagem que diz como resolver (UX-19)', async () => {
    const srv = await startTestServer();
    try {
      const res = await postJson(srv.base, '/api/contato', { ...validLead(), email: 'x@', phone: '' });
      const body = await res.json();
      assert.equal(res.status, 422);
      assert.match(body.fields.email, /nome@provedor/);
    } finally {
      await srv.close();
    }
  });

  test('métricas de desempenho: válidas aceitas, inválidas recusadas', async () => {
    const srv = await startTestServer();
    try {
      assert.equal((await postJson(srv.base, '/api/vitals', { metric: 'LCP', value: 1234.5, page: '/' })).status, 204);
      assert.equal((await postJson(srv.base, '/api/vitals', { metric: 'XSS', value: 1, page: '/' })).status, 422);
      assert.equal((await postJson(srv.base, '/api/vitals', { metric: 'LCP', value: 1, page: '<script>' })).status, 422);
    } finally {
      await srv.close();
    }
  });
});

describe('prazo de guarda (LGPD-08)', () => {
  test('contatos vencidos são excluídos, recentes ficam', async () => {
    const db = openDatabase(':memory:');
    const lead = { name: 'A', email: 'a@a.com', phone: null, area: 'civil', message: 'mensagem de teste', privacyVersion: 'v' };
    const now = new Date('2026-12-05T12:00:00Z');
    await db.insertLead(lead, new Date('2026-05-01T00:00:00Z')); // 218 dias atrás
    await db.insertLead(lead, new Date('2026-11-01T00:00:00Z')); // 34 dias atrás
    assert.equal(await db.purgeExpired(180, now), 1);
    assert.equal(await db.count(), 1);
    await db.close();
  });
});

describe('fila de e-mail (PERF-18, EXT-09)', () => {
  const lead = { name: 'A', email: 'a@a.com', phone: null, area: 'civil', message: 'mensagem de teste', privacyVersion: 'v' };

  test('falha do provedor: no máximo uma nova tentativa, contato não se perde', async () => {
    const db = openDatabase(':memory:');
    await db.insertLead(lead);
    let calls = 0;
    const failing = { enabled: true, sendLeadNotice: async () => { calls++; throw new Error('SMTP fora do ar'); } };
    await processMailQueue(db, failing);
    await processMailQueue(db, failing);
    await processMailQueue(db, failing);
    assert.equal(calls, 2);
    const row = /** @type {any} */ (db.raw.prepare('SELECT mail_status, mail_attempts FROM leads').get());
    assert.equal(row.mail_status, 'failed');
    assert.equal(row.mail_attempts, 2);
    assert.equal(await db.count(), 1);
    await db.close();
  });

  test('envio com sucesso marca como enviado', async () => {
    const db = openDatabase(':memory:');
    await db.insertLead(lead);
    /** @type {any[]} */
    const sent = [];
    await processMailQueue(db, { enabled: true, sendLeadNotice: async (l) => void sent.push(l) });
    assert.equal(sent.length, 1);
    assert.equal(/** @type {any} */ (db.raw.prepare('SELECT mail_status FROM leads').get()).mail_status, 'sent');
    await db.close();
  });

  test('e-mail ao escritório é só texto (sem HTML vindo do visitante)', () => {
    const src = readFileSync('src/server/mailer.js', 'utf8');
    assert.doesNotMatch(src, /\bhtml\s*:/);
  });
});

describe('backup e restauração (EXT-02)', () => {
  test('backup íntegro e restauração recuperam os dados', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'wzy-bkp-'));
    try {
      const dbPath = join(dir, 'live.sqlite');
      const db = openDatabase(dbPath);
      await db.insertLead({ name: 'B', email: 'b@b.com', phone: null, area: 'civil', message: 'mensagem de teste', privacyVersion: 'v' });
      const backup = backupDatabase(dbPath, join(dir, 'bkp', 'b1.sqlite'));
      await db.insertLead({ name: 'C', email: 'c@c.com', phone: null, area: 'civil', message: 'depois do backup', privacyVersion: 'v' });
      await db.close();
      const restored = restoreDatabase(backup, join(dir, 'restored.sqlite'));
      assert.equal(restored, 1);
      const check = openDatabase(join(dir, 'restored.sqlite'));
      assert.equal(await check.count(), 1);
      await check.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('configuração (SEG-15, EXT-03)', () => {
  test('produção sem HTTPS ou com SMTP incompleto não inicia, e o erro não mostra valores', () => {
    assert.throws(
      () => loadConfig({ NODE_ENV: 'production', SITE_URL: 'http://exemplo.com.br', SMTP_PASS: 'senha-secreta-123' }),
      (err) => {
        const msg = /** @type {Error} */ (err).message;
        assert.match(msg, /SMTP_HOST/);
        assert.match(msg, /SITE_URL/);
        assert.doesNotMatch(msg, /senha-secreta-123/);
        return true;
      },
    );
  });

  test('origens aceitas: domínio próprio + URLs do Vercel; SMTP ausente é permitido', () => {
    const c = loadConfig({ NODE_ENV: 'production', SITE_URL: 'https://www.exemplo.com.br', VERCEL_URL: 'wzy-abc.vercel.app' });
    assert.deepEqual(c.ALLOWED_ORIGINS, ['https://www.exemplo.com.br', 'https://wzy-abc.vercel.app']);
    assert.equal(c.SMTP_ENABLED, false);
  });

  test('DATABASE_URL inválida é recusada sem mostrar o valor', () => {
    assert.throws(
      () => loadConfig({ SITE_URL: 'http://localhost:3000', DATABASE_URL: 'mysql://u:segredo-xyz@h/db' }),
      (err) => !/segredo-xyz/.test(/** @type {Error} */ (err).message) && /DATABASE_URL/.test(/** @type {Error} */ (err).message),
    );
  });

  test('SITE_URL obrigatória', () => {
    assert.throws(() => loadConfig({}), /SITE_URL/);
  });
});

describe('páginas geradas (EXT-05, A11Y-04)', () => {
  const pages = ['index', 'quem-somos', 'direito-trabalhista', 'direito-civil', 'perguntas-frequentes', 'contato', 'politica-de-privacidade', 'termos-de-uso', 'cookies'];

  test('cada página tem um único H1, lang pt-BR, title e description únicos', () => {
    const titles = new Set();
    const descs = new Set();
    for (const p of pages) {
      const html = readFileSync(`dist/public/${p}.html`, 'utf8');
      assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, `${p}: H1`);
      assert.match(html, /<html lang="pt-BR">/);
      const title = html.match(/<title>(.*?)<\/title>/)?.[1];
      const desc = html.match(/<meta name="description" content="(.*?)"/)?.[1];
      assert.ok(title && desc, p);
      titles.add(title);
      descs.add(desc);
      assert.match(html, /property="og:title"/);
      assert.match(html, /class="skip-link" href="#conteudo"/);
      assert.doesNotMatch(html, /style="|<script>(?!<\/)|on(click|load|error)=/i, `${p}: sem inline (CSP)`);
    }
    assert.equal(titles.size, pages.length);
    assert.equal(descs.size, pages.length);
  });

  test('todos os campos do formulário têm rótulo associado', () => {
    const html = readFileSync('dist/public/contato.html', 'utf8');
    const ids = [...html.matchAll(/<(?:input|select|textarea)[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(ids.length >= 6);
    for (const id of ids) assert.match(html, new RegExp(`<label[^>]*for="${id}"`), id);
  });

  test('links internos apontam para páginas existentes (DES-19)', () => {
    const existing = new Set(['/', ...pages.filter((p) => p !== 'index').map((p) => `/${p}`)]);
    for (const p of pages) {
      const html = readFileSync(`dist/public/${p}.html`, 'utf8');
      for (const [, href] of html.matchAll(/href="(\/[^"#]*)(?:#[^"]*)?"/g)) {
        if (href.startsWith('/assets/')) continue;
        assert.ok(existing.has(href), `${p}: link quebrado ${href}`);
      }
    }
  });

  test('fotos: auto-hospedadas, leves, com dimensões e alt (PERF, A11Y, LGPD)', () => {
    let total = 0;
    for (const p of pages) {
      const html = readFileSync(`dist/public/${p}.html`, 'utf8');
      for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
        total++;
        assert.match(tag, /\bwidth="\d+" height="\d+"/, `${p}: dimensões evitam salto de layout`);
        assert.match(tag, /\balt="[^"]*"/, `${p}: alt obrigatório`);
        assert.match(tag, /\b(loading="lazy"|fetchpriority="high")/, `${p}: prioridade de carregamento`);
      }
      // Toda URL de imagem aponta para /assets/ do próprio site (nenhum banco de imagens recebe dados do visitante)
      for (const [, url] of html.matchAll(/(?:src|srcset)="([^"]+)"/g)) {
        for (const part of url.split(',')) {
          const file = part.trim().split(' ')[0];
          assert.match(file, /^\/assets\//, `${p}: ${file}`);
          const size = statSync(join('dist/public', file)).size;
          assert.ok(size < 100_000, `${p}: ${file} tem ${size} bytes`);
        }
      }
    }
    assert.ok(total >= 6, 'fotos presentes nas páginas');
    assert.match(readFileSync('dist/public/index.html', 'utf8'), /Fotos ilustrativas de banco de imagens/);
  });

  test('sitemap e robots existem', () => {
    assert.match(readFileSync('dist/public/sitemap.xml', 'utf8'), /<urlset/);
    assert.match(readFileSync('dist/public/robots.txt', 'utf8'), /User-agent/);
  });

  test('escape de HTML', () => {
    assert.equal(esc(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
  });
});

describe('configuração do Vercel', () => {
  test('cada página gerada tem rota limpa e redirecionamento do .html; sem cleanUrls (quebraria o 404)', () => {
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
    assert.equal(vercel.cleanUrls, undefined);
    const pages = ['quem-somos', 'direito-trabalhista', 'direito-civil', 'perguntas-frequentes', 'contato', 'politica-de-privacidade', 'termos-de-uso', 'cookies'];
    for (const p of pages) {
      assert.ok(vercel.rewrites.some((/** @type {any} */ r) => r.source === `/${p}` && r.destination === `/${p}.html`), `rewrite ${p}`);
      assert.ok(vercel.redirects.some((/** @type {any} */ r) => r.source === `/${p}.html` && r.destination === `/${p}`), `redirect ${p}`);
    }
    const generated = readFileSync('dist/public/sitemap.xml', 'utf8').match(/<loc>[^<]+<\/loc>/g) ?? [];
    assert.equal(generated.length, pages.length + 1, 'sitemap e rotas do Vercel cobrem as mesmas páginas');
    const csp = vercel.headers[0].headers.find((/** @type {any} */ h) => h.key === 'Content-Security-Policy').value;
    assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
  });
});

describe('função 404 do Vercel', () => {
  test('responde 404 com a página de não encontrado', async () => {
    const { default: handler } = await import('../api/nao-encontrado.js');
    /** @type {Record<string, string>} */
    const headers = {};
    let body = '';
    const res = /** @type {any} */ ({
      statusCode: 0,
      setHeader: (/** @type {string} */ k, /** @type {string} */ v) => (headers[k.toLowerCase()] = v),
      end: (/** @type {string} */ b) => (body = b ?? ''),
    });
    handler(/** @type {any} */ ({ method: 'GET' }), res);
    assert.equal(res.statusCode, 404);
    assert.match(headers['content-type'], /text\/html/);
    assert.match(body, /Página não encontrada/);
  });

  test('regra final não captura páginas, arquivos nem a API', () => {
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
    const last = vercel.rewrites.at(-1);
    assert.equal(last.destination, '/api/nao-encontrado');
    const re = new RegExp(`^${last.source}$`);
    for (const ok of ['/', '/assets/main.123.js', '/api/contato', '/robots.txt', '/sitemap.xml']) assert.ok(!re.test(ok), ok);
    for (const miss of ['/nao-existe', '/a/b', '/.env', '/package.json']) assert.ok(re.test(miss), miss);
  });
});
