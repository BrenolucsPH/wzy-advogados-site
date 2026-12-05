/**
 * Gera o site estático em dist/ (PERF-06: páginas prontas no build, ótimas para SEO).
 * - Arquivos de assets recebem hash do conteúdo no nome (cache longo, PERF-21).
 * - 404.html fica fora da pasta pública: o servidor o entrega com status 404.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { siteConfig } from './config.js';
import { layout } from './layout.js';
import { pages, faqList } from './pages.js';
import { legalPages } from './pages-legal.js';
import { GRUPOS } from './content/faq.js';
import { IMAGENS } from './content/imagens.js';

const root = resolve('.');
const dist = join(root, 'dist');
const pub = join(dist, 'public');
const assetsDir = join(pub, 'assets');
const site = siteConfig();

rmSync(dist, { recursive: true, force: true });
mkdirSync(assetsDir, { recursive: true });

/** @type {Record<string, string>} */
const assets = {};

/** @param {string} logical @param {string | Buffer} content @param {string} ext */
function emit(logical, content, ext) {
  const hash = createHash('sha256').update(content).digest('hex').slice(0, 10);
  const base = logical.replace(/\.[a-z0-9]+$/i, '').replace(/[^a-z0-9-]/gi, '-');
  const file = `${base}.${hash}.${ext}`;
  writeFileSync(join(assetsDir, file), content);
  assets[logical] = `/assets/${file}`;
  return assets[logical];
}

// Fontes auto-hospedadas (PERF-08): 3 arquivos, subconjunto latino, licença OFL.
const fontDir = (/** @type {string} */ pkg) => join(root, 'node_modules', '@fontsource', pkg, 'files');
emit('font-head-600', readFileSync(join(fontDir('source-serif-4'), 'source-serif-4-latin-600-normal.woff2')), 'woff2');
emit('font-body-400', readFileSync(join(fontDir('ibm-plex-sans'), 'ibm-plex-sans-latin-400-normal.woff2')), 'woff2');
emit('font-body-600', readFileSync(join(fontDir('ibm-plex-sans'), 'ibm-plex-sans-latin-600-normal.woff2')), 'woff2');

emit('favicon.svg', readFileSync(join(root, 'src/site/static/favicon.svg')), 'svg');
const ogPath = join(root, 'src/site/static/og.png');
if (existsSync(ogPath)) emit('og.png', readFileSync(ogPath), 'png');
else assets['og.png'] = '/assets/og-missing.png';

// Fotos ilustrativas já otimizadas (npm run images)
for (const [nome, img] of Object.entries(IMAGENS)) {
  for (const w of img.widths) {
    for (const fmt of ['avif', 'webp']) {
      emit(`img/${nome}-${w}.${fmt}`, readFileSync(join(root, 'src/site/static/img', `${nome}-${w}.${fmt}`)), fmt);
    }
  }
}

const css = readFileSync(join(root, 'src/client/styles.css'), 'utf8')
  .replace('__FONT_HEAD_600__', assets['font-head-600'])
  .replace('__FONT_BODY_400__', assets['font-body-400'])
  .replace('__FONT_BODY_600__', assets['font-body-600']);
emit('styles.css', css, 'css');
emit('nojs.css', readFileSync(join(root, 'src/client/nojs.css')), 'css');

// Perguntas do chat: mesma fonte da página de perguntas frequentes.
emit('faq.json', JSON.stringify(faqList(site).map(({ id, grupo, pergunta, resposta }) => ({ id, grupo, pergunta, resposta }))), 'json');

// JavaScript dividido por função (PERF-05). Ordem: dependências primeiro.
const js = (/** @type {string} */ name) => readFileSync(join(root, 'src/client', name), 'utf8');
const rel = (/** @type {string} */ logical) => `./${assets[logical].split('/').pop()}`;
emit('consent.js', js('consent.js'), 'js');
const withConsent = (/** @type {string} */ src) => src.replaceAll("'./consent.js'", `'${rel('consent.js')}'`);
emit('cookies.js', withConsent(js('cookies.js')), 'js');
emit('vitals.js', js('vitals.js'), 'js');
emit('contact.js', js('contact.js'), 'js');
emit('chat.js', js('chat.js').replace('__FAQ_JSON__', assets['faq.json']), 'js');
let main = withConsent(js('main.js'));
for (const m of ['chat', 'contact', 'vitals', 'cookies']) main = main.replace(`'__MOD_${m}__'`, `'${rel(`${m}.js`)}'`);
emit('main.js', main, 'js');

// Páginas
const p = pages(site, assets);
const l = legalPages(site);
const all = [p.home, p.quemSomos, p.trabalhista, p.civil, p.faqPage, p.contato, l.privacidade, l.termos, l.cookies];
for (const page of all) {
  writeFileSync(join(pub, page.file), layout(page, site, assets));
}
writeFileSync(join(dist, '404.html'), layout(p.notFound, site, assets));
// No Vercel a CDN entrega 404.html da pasta pública com status 404 real.
if (process.env.VERCEL) writeFileSync(join(pub, '404.html'), layout(p.notFound, site, assets));

// SEO (EXT-05)
const today = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${all.map((pg) => `  <url><loc>${site.url}${pg.path}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`;
writeFileSync(join(pub, 'sitemap.xml'), sitemap);
const indexable = site.indexable;
writeFileSync(
  join(pub, 'robots.txt'),
  indexable
    ? `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${site.url}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n', // homologação e desenvolvimento não são indexados
);

// Avisos de conteúdo obrigatório faltando
const missing = [
  !site.oab && 'FIRM_OAB_REGISTRATION (registro da sociedade na OAB: exigido na publicidade da advocacia)',
  !site.legalName && 'FIRM_LEGAL_NAME',
  !site.cnpj && 'FIRM_CNPJ',
  !existsSync(ogPath) && 'src/site/static/og.png (imagem de compartilhamento: rode npm run og)',
].filter(Boolean);
if (missing.length) {
  process.stdout.write(`Aviso: dados não preenchidos (o site funciona, mas revise antes de publicar):\n - ${missing.join('\n - ')}\n`);
}
process.stdout.write(`Build concluído: ${all.length} páginas + 404 em dist/ (${Object.keys(GRUPOS).length} grupos de perguntas).\n`);
