/**
 * Gera src/site/static/og.png (1200x630) com o Chrome em modo headless.
 * Uso: npm run og   (opcional: CHROME_PATH=/caminho/do/chrome)
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const chrome = candidates.find((c) => c && existsSync(c));
if (!chrome) throw new Error('Chrome não encontrado. Defina CHROME_PATH.');

const font = (/** @type {string} */ p) => pathToFileURL(resolve('node_modules/@fontsource', p)).href;
const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>
@font-face{font-family:H;src:url(${font('source-serif-4/files/source-serif-4-latin-600-normal.woff2')})}
@font-face{font-family:B;src:url(${font('ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2')})}
html,body{margin:0;width:1200px;height:630px;background:#14171b;color:#f3f2ee}
.w{box-sizing:border-box;height:630px;padding:88px 96px;display:flex;flex-direction:column;justify-content:space-between}
.b{font:600 44px H}.b span{color:#d4b06a;letter-spacing:.04em}
h1{font:600 64px/1.15 H;margin:0;max-width:960px}
p{font:400 30px B;color:#b6bcc6;margin:0}
</style></head><body><div class="w"><div class="b"><span>WZY</span> Advogados</div>
<h1>Direito do Trabalho<br>e Direito Civil</h1><p>Orientação clara. Atendimento direto.</p></div></body></html>`;

const dir = mkdtempSync(join(tmpdir(), 'og-'));
const file = join(dir, 'og.html');
writeFileSync(file, html);
const out = resolve('src/site/static/og.png');
execFileSync(chrome, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
  '--window-size=1200,630', `--screenshot=${out}`, pathToFileURL(file).href,
], { stdio: 'inherit' });
console.log(`Imagem gerada: ${out}`);
