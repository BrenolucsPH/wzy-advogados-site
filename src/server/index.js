import { loadConfig } from './config.js';
import { openDatabase } from './db.js';
import { createApp } from './app.js';
import { createMailer, processMailQueue } from './mailer.js';
import { log } from './logger.js';

/** @type {import("./config.js").Config} */
let config;
try {
  config = loadConfig();
} catch (err) {
  process.stderr.write(`${err instanceof Error ? err.message : err}\n`);
  process.exit(1);
}

const db = openDatabase(config.DATABASE_PATH);
const mailer = createMailer(config);
if (!mailer.enabled) {
  log('warn', 'mail.disabled', { note: 'SMTP não configurado: contatos ficam guardados no banco sem aviso por e-mail.' });
}

let queueRunning = false;
async function runQueue() {
  if (queueRunning) return;
  queueRunning = true;
  try {
    await processMailQueue(db, mailer);
  } finally {
    queueRunning = false;
  }
}

function runPurge() {
  const removed = db.purgeExpired(config.LEAD_RETENTION_DAYS);
  if (removed > 0) log('info', 'retention.purged', { removed, retentionDays: config.LEAD_RETENTION_DAYS });
}

const app = createApp({ config, db, onLeadSaved: () => void runQueue() });

runPurge();
setInterval(runPurge, 6 * 60 * 60_000).unref(); // a cada 6 horas
setInterval(() => void runQueue(), 5 * 60_000).unref(); // fila de e-mail: nova tentativa a cada 5 minutos

const server = app.listen(config.PORT, () => {
  log('info', 'server.started', { port: config.PORT, env: config.NODE_ENV });
});
server.headersTimeout = 15_000;
server.requestTimeout = 20_000;

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
