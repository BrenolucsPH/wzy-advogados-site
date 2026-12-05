/**
 * Testa o adaptador Postgres (usado no Vercel + Supabase) contra um Postgres real embutido (PGlite).
 * Aplica a mesma migração do Supabase e roda as consultas com o papel wzy_app (privilégio mínimo).
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { openPostgres } from '../src/server/db-postgres.js';
import { createApp } from '../src/server/app.js';
import { loadConfig } from '../src/server/config.js';
import { processMailQueue } from '../src/server/mailer.js';

const ORIGIN = 'https://wzy.example';
const lead = { name: 'Ana', email: 'ana@example.com', phone: null, area: 'civil', message: 'mensagem de teste longa', privacyVersion: 'v1' };

describe('banco Postgres (Supabase)', () => {
  /** @type {PGlite} */ let pg;
  /** @type {PGLiteSocketServer} */ let server;
  /** @type {ReturnType<typeof openPostgres>} */ let db;
  /** @type {string} */ let url;

  before(async () => {
    pg = await PGlite.create();
    await pg.exec(readFileSync('db/migrations/001_init.sql', 'utf8'));
    await pg.exec(readFileSync('db/migrations/001_init.sql', 'utf8')); // migração pode rodar de novo sem erro
    server = new PGLiteSocketServer({ db: pg, port: 0, host: '127.0.0.1' });
    await server.start();
    url = `postgresql://postgres:postgres@${server.getServerConn()}/postgres?sslmode=disable`;
    db = openPostgres(url, { max: 1 });
    await db.sql`set role wzy_app`; // a partir daqui, tudo roda com o papel do site
  });
  after(async () => {
    await db.close();
    await server.stop();
    await pg.close();
  });

  test('grava, lista a fila, marca envio e conta', async () => {
    const saved = await db.insertLead(lead);
    assert.match(saved.id, /^[0-9a-f-]{36}$/);
    const pending = await db.pendingLeads(10);
    assert.equal(pending.length, 1);
    assert.equal(pending[0].name, 'Ana');
    assert.match(pending[0].created_at, /Z$/);
    await processMailQueue(db, { enabled: true, sendLeadNotice: async () => {} });
    assert.equal((await db.pendingLeads(10)).length, 0);
    assert.equal(await db.count(), 1);
  });

  test('prazo de guarda exclui só os vencidos (LGPD-08)', async () => {
    await db.insertLead(lead, new Date(Date.now() - 200 * 86_400_000));
    const before = await db.count();
    assert.equal(await db.purgeExpired(180), 1);
    assert.equal(await db.count(), before - 1);
  });

  test('injeção de SQL vira texto literal (SEG-09)', async () => {
    const payload = "x'); drop table app.leads; --";
    const { id } = await db.insertLead({ ...lead, message: payload });
    const [row] = await db.sql`select message from app.leads where id = ${id}`;
    assert.equal(row.message, payload);
  });

  test('papel wzy_app não altera estrutura nem colunas fora da fila (SEG-08)', async () => {
    await assert.rejects(db.sql`drop table app.leads`, /must be owner|permission denied/);
    await assert.rejects(db.sql`update app.leads set name = 'x'`, /permission denied/);
    await assert.rejects(db.sql`update app.settings set value = 'x'`, /permission denied/);
    await assert.rejects(db.sql`create table app.hack (id int)`, /permission denied/);
  });

  test('banco recusa dados fora das regras mesmo se a validação falhar (defesa em profundidade)', async () => {
    await assert.rejects(db.insertLead({ ...lead, area: 'penal' }), /check constraint/);
    await assert.rejects(db.insertLead({ ...lead, email: null, phone: null }), /check constraint/);
  });

  test('limite de requisições compartilhado, sem guardar o IP (SEG-22)', async () => {
    const store = db.rateLimitStore('t', 60_000);
    assert.ok(store);
    const a = await store.increment('203.0.113.9');
    const b = await store.increment('203.0.113.9');
    assert.equal(a.totalHits, 1);
    assert.equal(b.totalHits, 2);
    await store.decrement('203.0.113.9');
    const keys = await db.sql`select key, hits from app.rate_limits`;
    assert.equal(keys.length, 1);
    assert.equal(keys[0].hits, 1);
    assert.ok(!String(keys[0].key).includes('203.0.113.9'), 'IP não pode ser gravado');
    await store.resetKey('203.0.113.9');
    assert.equal((await db.sql`select count(*)::int as n from app.rate_limits`)[0].n, 0);
  });

  test('API completa sobre Postgres: aceita envio, bloqueia o 6º (modo Vercel, sem arquivos estáticos)', async () => {
    const config = loadConfig({ NODE_ENV: 'test', SITE_URL: ORIGIN, DATABASE_URL: url, TRUST_PROXY: '1' });
    const app = createApp({ config, db, serveStatic: false });
    const srv = await new Promise((r) => {
      const s = app.listen(0, '127.0.0.1', () => r(s));
    });
    const { port } = /** @type {any} */ (srv).address();
    const post = (/** @type {object} */ body) =>
      fetch(`http://127.0.0.1:${port}/api/contato`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: ORIGIN, 'x-forwarded-for': '198.51.100.7' },
        body: JSON.stringify(body),
      });
    try {
      const body = { name: 'Bruno Lima', email: 'b@example.com', phone: '', area: 'trabalhista', message: 'Preciso de orientação trabalhista.', privacyAck: true, website: '' };
      for (let i = 0; i < 5; i++) assert.equal((await post(body)).status, 201);
      assert.equal((await post(body)).status, 429);
      const page = await fetch(`http://127.0.0.1:${port}/`);
      assert.equal(page.status, 404, 'no Vercel a função não serve páginas');
    } finally {
      await new Promise((r) => /** @type {any} */ (srv).close(r));
    }
  });
});
