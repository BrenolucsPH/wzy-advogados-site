/**
 * Gera as versões otimizadas das fotos (PERF: AVIF + WebP em 3 larguras, sem metadados EXIF).
 * Uso: npm run images -- <pasta com os originais baixados do Unsplash>
 * Saída: src/site/static/img/<nome>-<largura>.<avif|webp>
 */
import { mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { IMAGENS, ORIGINAIS } from '../src/site/content/imagens.js';

const input = process.argv[2];
if (!input) {
  process.stderr.write('Uso: npm run images -- <pasta-dos-originais>\n');
  process.exit(1);
}
const out = resolve('src/site/static/img');
mkdirSync(out, { recursive: true });

for (const [nome, img] of Object.entries(IMAGENS)) {
  const file = join(input, ORIGINAIS[/** @type {keyof typeof ORIGINAIS} */ (nome)]);
  if (!existsSync(file)) throw new Error(`Original não encontrado: ${file}`);
  const meta = await sharp(file).metadata();
  const w0 = meta.width ?? 0;
  const h0 = meta.height ?? 0;
  // Recorte central na proporção desejada
  const cropW = Math.min(w0, Math.round(h0 * img.ratio));
  const cropH = Math.round(cropW / img.ratio);
  const base = sharp(file).extract({ left: Math.round((w0 - cropW) / 2), top: Math.round((h0 - cropH) / 2), width: cropW, height: cropH });
  for (const w of img.widths) {
    const resized = base.clone().resize({ width: w });
    await resized.clone().avif({ quality: 50, effort: 6 }).toFile(join(out, `${nome}-${w}.avif`));
    await resized.clone().webp({ quality: 72, effort: 6 }).toFile(join(out, `${nome}-${w}.webp`));
  }
  process.stdout.write(`${nome}: ${cropW}x${cropH} -> ${img.widths.join(', ')}\n`);
}
