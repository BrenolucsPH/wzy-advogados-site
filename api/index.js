/**
 * Função serverless do Vercel: atende só /api/*. As páginas são arquivos estáticos na CDN.
 * Se a configuração estiver incompleta, responde 503 com mensagem clara em vez de quebrar (EXT-09).
 */
import express from 'express';
import { waitUntil } from '@vercel/functions';
import { loadConfig } from '../src/server/config.js';
import { openPostgres } from '../src/server/db-postgres.js';
import { createApp } from '../src/server/app.js';
import { createMailer, processMailQueue } from '../src/server/mailer.js';
import { log } from '../src/server/logger.js';

function buildHandler() {
  try {
    const config = loadConfig({
      ...process.env,
      SITE_URL: process.env.SITE_URL || `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'localhost'}`,
      TRUST_PROXY: process.env.TRUST_PROXY || '1',
    });
    if (!config.DATABASE_URL) throw new Error('DATABASE_URL: obrigatória no Vercel');
    const db = openPostgres(config.DATABASE_URL);
    const mailer = createMailer(config);
    // Após responder ao visitante: envia o aviso por e-mail e aplica o prazo de guarda (PERF-18, LGPD-08).
    const afterSave = async () => {
      try {
        await processMailQueue(db, mailer);
        await db.purgeExpired(config.LEAD_RETENTION_DAYS);
      } catch (err) {
        log('error', 'background.error', { detail: err instanceof Error ? err.message.slice(0, 200) : 'unknown' });
      }
    };
    return createApp({ config, db, serveStatic: false, onLeadSaved: () => waitUntil(afterSave()) });
  } catch (err) {
    log('error', 'config.invalid', { detail: err instanceof Error ? err.message.slice(0, 500) : 'unknown' });
    const fallback = express();
    fallback.disable('x-powered-by');
    fallback.post(['/api/contato', '/api/vitals'], (_req, res) => {
      res.status(503).set('Cache-Control', 'no-store').json({
        error: 'O formulário está temporariamente indisponível. Tente novamente mais tarde.',
      });
    });
    fallback.use((_req, res) => res.status(404).json({ error: 'Endereço não encontrado.' }));
    return fallback;
  }
}

export default buildHandler();
