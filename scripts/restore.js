/** Uso: npm run restore -- backups/wzy-AAAA-MM-DDTHH-MM-SS.sqlite   (com o servidor parado) */
import { restoreDatabase } from './backup-lib.js';

const file = process.argv[2];
if (!file) {
  console.error('Informe o arquivo de backup. Ex.: npm run restore -- backups/wzy-2026-12-05T10-00-00.sqlite');
  process.exit(1);
}
const target = process.env.DATABASE_PATH || './data/wzy.sqlite';
const rows = restoreDatabase(file, target);
console.log(`Restaurado em ${target} (${rows} contatos). Inicie o servidor novamente.`);
