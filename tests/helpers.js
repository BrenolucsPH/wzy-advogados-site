import { createApp } from '../src/server/app.js';
import { openDatabase } from '../src/server/db.js';
import { loadConfig } from '../src/server/config.js';

export const ORIGIN = 'http://localhost:3999';

/** Sobe o app numa porta livre com banco em memória. */
/** @param {{ limits?: { contact?: number, contactFailures?: number } }} [opts] */
export async function startTestServer(opts = {}) {
  const config = loadConfig({ NODE_ENV: 'test', SITE_URL: ORIGIN, DATABASE_PATH: ':memory:' });
  const db = openDatabase(':memory:');
  let saved = 0;
  const app = createApp({ config, db, onLeadSaved: () => saved++, limits: opts.limits });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = /** @type {import('node:net').AddressInfo} */ (/** @type {any} */ (server).address());
  const base = `http://127.0.0.1:${port}`;
  return {
    base,
    db,
    savedCount: () => saved,
    async close() {
      await new Promise((r) => /** @type {any} */ (server).close(r));
      await db.close();
    },
  };
}

export const validLead = () => ({
  name: 'Maria da Silva',
  email: 'maria@example.com',
  phone: '',
  area: 'trabalhista',
  message: 'Fui demitida e não recebi as verbas rescisórias.',
  privacyAck: true,
  website: '',
});

/** @param {string} base @param {string} path @param {unknown} body @param {Record<string, string>} [headers] */
export function postJson(base, path, body, headers = {}) {
  return fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: ORIGIN, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}
