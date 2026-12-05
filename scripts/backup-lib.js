import { DatabaseSync } from 'node:sqlite';
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * Cópia consistente do banco, mesmo com o servidor rodando (VACUUM INTO).
 * @param {string} source @param {string} dest
 */
export function backupDatabase(source, dest) {
  if (!existsSync(source)) throw new Error(`Banco não encontrado: ${source}`);
  mkdirSync(dirname(dest), { recursive: true });
  const db = new DatabaseSync(source, { readOnly: true });
  try {
    db.prepare('VACUUM INTO ?').run(dest);
  } finally {
    db.close();
  }
  verifyDatabase(dest);
  return dest;
}

/** Confere integridade do arquivo. @param {string} file */
export function verifyDatabase(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const row = /** @type {{integrity_check: string}} */ (db.prepare('PRAGMA integrity_check').get());
    if (row.integrity_check !== 'ok') throw new Error(`Backup corrompido: ${row.integrity_check}`);
    return Number(/** @type {{n: number}} */ (db.prepare('SELECT COUNT(*) AS n FROM leads').get()).n);
  } finally {
    db.close();
  }
}

/**
 * Restaura um backup. O servidor deve estar parado.
 * @param {string} backupFile @param {string} target
 */
export function restoreDatabase(backupFile, target) {
  const rows = verifyDatabase(backupFile);
  mkdirSync(dirname(target), { recursive: true });
  for (const suffix of ['-wal', '-shm']) rmSync(target + suffix, { force: true });
  copyFileSync(backupFile, target);
  return rows;
}
