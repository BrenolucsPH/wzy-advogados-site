import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server/app.js';
import { openDatabase } from '../src/server/db.js';
import { loadConfig } from '../src/server/config.js';

const prodEnv = {
  NODE_ENV: 'production',
  SITE_URL: 'https://www.exemplo.com.br',
  TRUST_PROXY: '1',
  SMTP_HOST: 'smtp.exemplo.com.br',
  SMTP_USER: 'usuario',
  SMTP_PASS: 'valor-de-teste',
  SMTP_FROM: 'site@exemplo.com.br',
  LEADS_INBOX: 'contato@exemplo.com.br',
};

test('produção: HTTP redireciona para HTTPS e HTTPS recebe HSTS + upgrade-insecure-requests (SEG-19)', async () => {
  const db = openDatabase(':memory:');
  const app = createApp({ config: loadConfig(prodEnv), db });
  const server = await new Promise((r) => {
    const s = app.listen(0, '127.0.0.1', () => r(s));
  });
  const { port } = /** @type {any} */ (server).address();
  try {
    const http = await fetch(`http://127.0.0.1:${port}/contato`, { redirect: 'manual', headers: { 'x-forwarded-proto': 'http' } });
    assert.equal(http.status, 301);
    assert.match(http.headers.get('location') ?? '', /^https:\/\//);
    const https = await fetch(`http://127.0.0.1:${port}/contato`, { headers: { 'x-forwarded-proto': 'https' } });
    assert.equal(https.status, 200);
    assert.match(https.headers.get('strict-transport-security') ?? '', /max-age=31536000/);
    assert.match(https.headers.get('content-security-policy') ?? '', /upgrade-insecure-requests/);
  } finally {
    await new Promise((r) => /** @type {any} */ (server).close(r));
    await db.close();
  }
});
