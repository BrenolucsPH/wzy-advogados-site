/**
 * Testes das proteções (SEG-27): tentam quebrar o site como um atacante faria.
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, postJson, validLead, ORIGIN } from './helpers.js';
import { addLogSink } from '../src/server/logger.js';

describe('cabeçalhos e arquivos expostos', () => {
  /** @type {Awaited<ReturnType<typeof startTestServer>>} */
  let srv;
  before(async () => (srv = await startTestServer()));
  after(() => srv.close());

  test('cabeçalhos de segurança presentes (SEG-21)', async () => {
    const res = await fetch(srv.base + '/');
    assert.equal(res.status, 200);
    const csp = res.headers.get('content-security-policy') ?? '';
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /script-src 'self'(;|$)/, 'script-src sem unsafe-inline');
    assert.match(csp, /frame-ancestors 'none'/);
    assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.match(res.headers.get('strict-transport-security') ?? '', /max-age=31536000/);
    assert.match(res.headers.get('permissions-policy') ?? '', /camera=\(\)/);
    assert.equal(res.headers.get('x-powered-by'), null);
  });

  test('sem CORS liberado (SEG-20)', async () => {
    const res = await fetch(srv.base + '/api/contato', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } });
    assert.equal(res.headers.get('access-control-allow-origin'), null);
  });

  test('404 com status real (EXT-05)', async () => {
    for (const path of ['/nao-existe', '/404', '/404.html', '/assets/nada.js']) {
      const res = await fetch(srv.base + path);
      assert.equal(res.status, 404, path);
    }
    const html = await (await fetch(srv.base + '/qualquer')).text();
    assert.match(html, /Página não encontrada/);
  });

  test('arquivos sensíveis não são servidos (SEG-25)', async () => {
    for (const path of [
      '/.env', '/.env.example', '/.git/config', '/package.json', '/src/server/app.js',
      '/data/wzy.sqlite', '/backups/', '/%2e%2e/package.json', '/..%2f..%2fpackage.json',
      '/assets/', '/node_modules/express/package.json', '/main.js.map',
    ]) {
      const res = await fetch(srv.base + path);
      assert.ok(res.status === 404 || res.status === 400, `${path} -> ${res.status}`);
    }
  });

  test('sem listagem de diretório e sem source maps', async () => {
    const res = await fetch(srv.base + '/assets');
    assert.equal(res.status, 404);
    const html = await (await fetch(srv.base + '/')).text();
    const js = html.match(/\/assets\/main\.[a-f0-9]+\.js/)?.[0];
    assert.ok(js);
    const body = await (await fetch(srv.base + js)).text();
    assert.doesNotMatch(body, /sourceMappingURL/);
  });

  test('assets com cache longo, HTML revalida (PERF-21)', async () => {
    const html = await (await fetch(srv.base + '/')).text();
    const css = html.match(/\/assets\/styles\.[a-f0-9]+\.css/)?.[0];
    assert.ok(css);
    const res = await fetch(srv.base + css);
    assert.match(res.headers.get('cache-control') ?? '', /immutable/);
    const page = await fetch(srv.base + '/');
    assert.match(page.headers.get('cache-control') ?? '', /must-revalidate/);
  });

  test('compressão ativa (PERF-20)', async () => {
    const res = await fetch(srv.base + '/', { headers: { 'accept-encoding': 'br, gzip' } });
    assert.ok(['br', 'gzip'].includes(res.headers.get('content-encoding') ?? ''));
  });
});

describe('formulário de contato: ataques', () => {
  /** @type {Awaited<ReturnType<typeof startTestServer>>} */
  let srv;
  before(async () => (srv = await startTestServer({ limits: { contact: 1000, contactFailures: 1000 } })));
  after(() => srv.close());

  test('sem cabeçalho Origin é recusado (CSRF, SEG-06)', async () => {
    const res = await fetch(srv.base + '/api/contato', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(validLead()),
    });
    assert.equal(res.status, 403);
  });

  test('Origin de outro site é recusado (CSRF)', async () => {
    const res = await postJson(srv.base, '/api/contato', validLead(), { origin: 'https://evil.example' });
    assert.equal(res.status, 403);
  });

  test('form HTML simples de outro site (text/plain) é recusado', async () => {
    const res = await fetch(srv.base + '/api/contato', {
      method: 'POST',
      headers: { 'content-type': 'text/plain', origin: ORIGIN },
      body: 'name=x',
    });
    assert.equal(res.status, 415);
  });

  test('SQL injection no nome é barrado e a tabela continua intacta (SEG-09)', async () => {
    const res = await postJson(srv.base, '/api/contato', { ...validLead(), name: "Robert'); DROP TABLE leads;--" });
    assert.equal(res.status, 422);
    const body = await res.json();
    assert.ok(body.fields.name);
    assert.equal(await srv.db.count(), 0);
  });

  test('SQL injection na mensagem é gravado como texto literal (consulta parametrizada)', async () => {
    const payload = "x' OR '1'='1'; DELETE FROM leads; --";
    const res = await postJson(srv.base, '/api/contato', { ...validLead(), message: payload });
    assert.equal(res.status, 201);
    const row = /** @type {any} */ (srv.db.raw.prepare('SELECT message FROM leads').get());
    assert.equal(row.message, payload);
    assert.equal(await srv.db.count(), 1);
  });

  test('script no nome é barrado; na mensagem nunca é exibido como HTML (SEG-11)', async () => {
    const res = await postJson(srv.base, '/api/contato', { ...validLead(), name: '<script>alert(1)</script>' });
    assert.equal(res.status, 422);
    // A mensagem é guardada como texto e só sai em e-mail de texto puro (ver mailer.test.js).
  });

  test('campos extras (ex.: preço, papel de admin) são recusados', async () => {
    const res = await postJson(srv.base, '/api/contato', { ...validLead(), role: 'admin', price: 0 });
    assert.equal(res.status, 422);
  });

  test('tipos errados e valores fora da lista são recusados (SEG-10)', async () => {
    for (const bad of [
      { ...validLead(), area: 'penal' },
      { ...validLead(), privacyAck: 'true' },
      { ...validLead(), privacyAck: false },
      { ...validLead(), name: ['a', 'b'] },
      { ...validLead(), message: 'x'.repeat(2001) },
      { ...validLead(), email: 'nao-e-email', phone: '' },
      { ...validLead(), email: '', phone: '123' },
    ]) {
      const res = await postJson(srv.base, '/api/contato', bad);
      assert.equal(res.status, 422, JSON.stringify(bad).slice(0, 80));
    }
  });

  test('JSON malformado e corpo grande demais não derrubam o servidor', async () => {
    const r1 = await postJson(srv.base, '/api/contato', '{"name": ');
    assert.equal(r1.status, 400);
    const body = await r1.json();
    assert.doesNotMatch(JSON.stringify(body), /SyntaxError|at JSON|stack/i, 'sem detalhes internos (SEG-18)');
    const r2 = await postJson(srv.base, '/api/contato', JSON.stringify({ ...validLead(), message: 'x'.repeat(50_000) }));
    assert.equal(r2.status, 413);
  });

  test('campo-armadilha preenchido: responde sucesso, não grava', async () => {
    const before = await srv.db.count();
    const res = await postJson(srv.base, '/api/contato', { ...validLead(), website: 'http://spam.example' });
    assert.equal(res.status, 201);
    assert.equal(await srv.db.count(), before);
  });

  test('métodos diferentes de POST na API são recusados', async () => {
    const res = await fetch(srv.base + '/api/contato');
    assert.equal(res.status, 405);
  });
});

describe('limite de requisições (SEG-22)', () => {
  test('6º envio em 15 minutos é bloqueado', async () => {
    const srv = await startTestServer();
    try {
      for (let i = 0; i < 5; i++) {
        const ok = await postJson(srv.base, '/api/contato', validLead());
        assert.equal(ok.status, 201);
      }
      const blocked = await postJson(srv.base, '/api/contato', validLead());
      assert.equal(blocked.status, 429);
    } finally {
      await srv.close();
    }
  });

  test('bloqueio progressivo após 10 envios inválidos', async () => {
    const srv = await startTestServer();
    try {
      for (let i = 0; i < 10; i++) {
        const r = await postJson(srv.base, '/api/contato', { name: '' });
        assert.equal(r.status, 422);
      }
      const blocked = await postJson(srv.base, '/api/contato', validLead());
      assert.equal(blocked.status, 429);
      assert.equal(await srv.db.count(), 0);
    } finally {
      await srv.close();
    }
  });
});

describe('logs sem dados pessoais (SEG-23, EXT-08)', () => {
  test('envio válido não registra nome, e-mail, telefone nem mensagem', async () => {
    const srv = await startTestServer();
    /** @type {string[]} */
    const lines = [];
    const remove = addLogSink((e) => lines.push(JSON.stringify(e)));
    try {
      const lead = { ...validLead(), phone: '(21) 99876-5432' };
      const res = await postJson(srv.base, '/api/contato', lead);
      assert.equal(res.status, 201);
      const all = lines.join('\n');
      assert.match(all, /contact\.saved/);
      for (const secret of [lead.name, lead.email, '21998765432', lead.message]) {
        assert.ok(!all.includes(secret), `log contém ${secret}`);
      }
    } finally {
      remove();
      await srv.close();
    }
  });

  test('origem recusada gera evento de segurança', async () => {
    const srv = await startTestServer();
    /** @type {Array<Record<string, unknown>>} */
    const events = [];
    const remove = addLogSink((e) => events.push(e));
    try {
      await postJson(srv.base, '/api/contato', validLead(), { origin: 'https://evil.example' });
      assert.ok(events.some((e) => e.level === 'security' && e.event === 'api.origin_rejected'));
    } finally {
      remove();
      await srv.close();
    }
  });
});

describe('itens sem aplicação, verificados por ausência', () => {
  test('não existem rotas de admin, login ou upload', async () => {
    const srv = await startTestServer();
    try {
      for (const path of ['/admin', '/login', '/api/admin', '/api/leads', '/api/upload', '/wp-admin']) {
        const res = await fetch(srv.base + path);
        assert.ok([404, 405].includes(res.status), `${path} -> ${res.status}`);
      }
    } finally {
      await srv.close();
    }
  });
});
