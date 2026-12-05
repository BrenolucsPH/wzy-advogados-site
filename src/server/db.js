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
 * Abre o banco local. Todo acesso usa consultas preparadas com parâmetros (SEG-09).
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
    raw: db,
    /** @param {NewLead} lead @param {Date} [now] */
    insertLead(lead, now = new Date()) {
      const id = randomUUID();
      const ts = now.toISOString();
      insertStmt.run(id, ts, lead.name, lead.email, lead.phone, lead.area, lead.message, lead.privacyVersion, ts);
      return { id, createdAt: ts };
    },
    /** @param {number} limit */
    pendingLeads(limit = 10) {
      return /** @type {Array<{id: string, created_at: string, name: string, email: string | null, phone: string | null, area: string, message: string, mail_attempts: number}>} */ (
        pendingStmt.all(limit)
      );
    },
    /** @param {string} id @param {'pending' | 'sent' | 'failed'} status */
    markMail(id, status) {
      markStmt.run(status, id);
    },
    /**
     * Exclui contatos mais antigos que o prazo de guarda (LGPD-08).
     * @param {number} retentionDays @param {Date} [now]
     */
    purgeExpired(retentionDays, now = new Date()) {
      const cutoff = new Date(now.getTime() - retentionDays * 86_400_000).toISOString();
      const result = purgeStmt.run(cutoff);
      return Number(result.changes);
    },
    count() {
      return Number(/** @type {{total: number}} */ (countStmt.get()).total);
    },
    close() {
      db.close();
    },
  };
}

/** @typedef {ReturnType<typeof openDatabase>} Database */
