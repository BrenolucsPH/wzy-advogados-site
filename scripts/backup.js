/** Uso: npm run backup  (gera backups/wzy-AAAA-MM-DDTHH-MM-SS.sqlite e mantém os 30 mais recentes) */
import { readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { backupDatabase } from './backup-lib.js';

const source = process.env.DATABASE_PATH || './data/wzy.sqlite';
const dir = process.env.BACKUP_DIR || './backups';
const stamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
const dest = join(dir, `wzy-${stamp}.sqlite`);
backupDatabase(source, dest);
const files = readdirSync(dir).filter((f) => /^wzy-.*\.sqlite$/.test(f)).sort();
for (const old of files.slice(0, Math.max(0, files.length - 30))) rmSync(join(dir, old));
console.log(`Backup criado e verificado: ${dest}`);
