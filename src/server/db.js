import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

/**
 * @typedef {object} NewLead
 * @property {string} name
 * @property {string | null} email
 * @property {string | null} phone
 * @property {string} area
 * @property {string} message
 * @property {string} privacyVersion
 */

/**
 * @typedef {object} PendingLead
 * @property {string} id
 * @property {string} created_at ISO
 * @property {string} name
 * @property {string | null} email
 * @property {string | null} phone
 * @property {string} area
 * @property {string} message
 * @property {number} mail_attempts
 */

/**
 * Interface comum aos dois bancos (SQLite local e Postgres na nuvem).
 * @typedef {object} Database
 * @property {(lead: NewLead, now?: Date) => Promise<{ id: string, createdAt: string }>} insertLead
 * @property {(limit?: number) => Promise<PendingLead[]>} pendingLeads
 * @property {(id: string, status: 'pending' | 'sent' | 'failed') => Promise<void>} markMail
 * @property {(retentionDays: number, now?: Date) => Promise<number>} purgeExpired exclui contatos vencidos (LGPD-08)
 * @property {() => Promise<number>} count
 * @property {(prefix: string, windowMs: number) => import('express-rate-limit').Store | undefined} rateLimitStore
 *   armazenamento compartilhado do limite de requisições; undefined = memória do processo
 * @property {() => Promise<void>} close
 */

/**
 * Banco SQLite local (desenvolvimento, Docker, testes). Consultas preparadas com parâmetros (SEG-09).
 * @param {string} path caminho do arquivo ou ':memory:'
 */
export function openDatabase(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      area TEXT NOT NULL,
      message TEXT NOT NULL,
      privacy_version TEXT NOT NULL,
      privacy_ack_at TEXT NOT NULL,
      mail_status TEXT NOT NULL DEFAULT 'pending',
      mail_attempts INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at);
    CREATE INDEX IF NOT EXISTS idx_leads_mail_status ON leads(mail_status, created_at);
  `);

  const insertStmt = db.prepare(`
    INSERT INTO leads (id, created_at, name, email, phone, area, message, privacy_version, privacy_ack_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const pendingStmt = db.prepare(`
    SELECT id, created_at, name, email, phone, area, message, mail_attempts
    FROM leads WHERE mail_status = 'pending' ORDER BY created_at LIMIT ?
  `);
  const markStmt = db.prepare(`UPDATE leads SET mail_status = ?, mail_attempts = mail_attempts + 1 WHERE id = ?`);
  const purgeStmt = db.prepare(`DELETE FROM leads WHERE created_at < ?`);
  const countStmt = db.prepare(`SELECT COUNT(*) AS total FROM leads`);

  return {
    /** Acesso direto, usado só em testes e scripts locais. */
    raw: db,
    /** @type {Database['insertLead']} */
    async insertLead(lead, now = new Date()) {
      const id = randomUUID();
      const ts = now.toISOString();
      insertStmt.run(id, ts, lead.name, lead.email, lead.phone, lead.area, lead.message, lead.privacyVersion, ts);
      return { id, createdAt: ts };
    },
    /** @type {Database['pendingLeads']} */
    async pendingLeads(limit = 10) {
      return /** @type {PendingLead[]} */ (/** @type {unknown} */ (pendingStmt.all(limit)));
    },
    /** @type {Database['markMail']} */
    async markMail(id, status) {
      markStmt.run(status, id);
    },
    /** @type {Database['purgeExpired']} */
    async purgeExpired(retentionDays, now = new Date()) {
      const cutoff = new Date(now.getTime() - retentionDays * 86_400_000).toISOString();
      return Number(purgeStmt.run(cutoff).changes);
    },
    async count() {
      return Number(/** @type {{total: number}} */ (countStmt.get()).total);
    },
    /** Processo único: o limite fica na memória. */
    rateLimitStore() {
      return undefined;
    },
    async close() {
      db.close();
    },
  };
}

/** @typedef {ReturnType<typeof openDatabase>} SqliteDatabase */
