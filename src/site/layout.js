/** Escapa texto para HTML (SEG-11). Todo valor dinâmico passa por aqui. @param {unknown} s */
export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Ícones lineares, traço 1,5px, mesma grade 24x24 (DES-23). Decorativos: aria-hidden. */
export const icon = {
  menu: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  close: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  chat: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-4 3v-3H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/></svg>',
  arrow: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};

/**
 * @typedef {object} PageMeta
 * @property {string} path URL canônica, ex.: "/quem-somos"
 * @property {string} title
 * @property {string} description
 * @property {string} body HTML do <main>
 * @property {string} [nav] item ativo do menu
 * @property {boolean} [noindex]
 */

export const NAV = [
  { href: '/quem-somos', label: 'Quem somos' },
  { href: '/direito-trabalhista', label: 'Direito Trabalhista' },
  { href: '/direito-civil', label: 'Direito Civil' },
  { href: '/perguntas-frequentes', label: 'Perguntas frequentes' },
];

/**
 * @param {PageMeta} page
 * @param {import('./config.js').SiteConfig} site
 * @param {Record<string, string>} assets mapa nome lógico -> URL com hash
 */
export function layout(page, site, assets) {
  const canonical = site.url + (page.path === '/' ? '/' : page.path);
  const fullTitle = page.path === '/' ? `${site.name} | Advocacia Trabalhista e Cível` : `${page.title} | ${site.name}`;
  const navItems = NAV.map(
    (n) =>
      `<li><a href="${n.href}"${page.nav === n.href ? ' aria-current="page"' : ''}>${esc(n.label)}</a></li>`,
  ).join('');
  const contactCurrent = page.nav === '/contato' ? ' aria-current="page"' : '';

  const legalLine = [
    site.legalName && esc(site.legalName),
    site.cnpj && `CNPJ ${esc(site.cnpj)}`,
    site.oab && `Registro na OAB: ${esc(site.oab)}`,
  ]
    .filter(Boolean)
    .join(' · ');

  const contactLines = [
    site.phone && `<li><a href="tel:+55${esc(site.phone.replace(/\D/g, ''))}">${esc(site.phone)}</a></li>`,
    site.whatsapp &&
      `<li><a href="https://wa.me/55${esc(site.whatsapp)}" rel="noopener" target="_blank">WhatsApp<span class="visually-hidden"> (abre em nova aba)</span></a></li>`,
    site.email && `<li><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></li>`,
    site.address && `<li>${esc(site.address)}</li>`,
    site.hours && `<li>${esc(site.hours)}</li>`,
  ]
    .filter(Boolean)
    .join('');

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(page.description)}">
${page.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(canonical)}">`}
<meta name="theme-color" content="#14171b">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(site.url + assets['og.png'])}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(site.name)}: Direito do Trabalho e Direito Civil">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${assets['favicon.svg']}" type="image/svg+xml">
<link rel="preload" href="${assets['font-body-400']}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${assets['font-head-600']}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets['styles.css']}">
<noscript><link rel="stylesheet" href="${assets['nojs.css']}"></noscript>
<script type="module" src="${assets['main.js']}"></script>
</head>
<body>
<a class="skip-link" href="#conteudo">Pular para o conteúdo</a>
<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="/" aria-label="${esc(site.name)}, página inicial"><span class="brand-mark">WZY</span> Advogados</a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="menu-principal">
      <span class="nav-toggle-open">${icon.menu}<span>Menu</span></span>
      <span class="nav-toggle-close">${icon.close}<span>Fechar</span></span>
    </button>
    <nav class="site-nav" id="menu-principal" aria-label="Menu principal">
      <ul>${navItems}<li><a class="btn btn-primary btn-small" href="/contato"${contactCurrent}>Contato</a></li></ul>
    </nav>
  </div>
</header>
<main id="conteudo" tabindex="-1">
${page.body}
</main>
<footer class="site-footer">
  <div class="container footer-grid">
    <div>
      <p class="footer-brand"><span class="brand-mark">WZY</span> Advogados</p>
      <p class="muted">Direito do Trabalho e Direito Civil.</p>
    </div>
    <nav aria-label="Rodapé: páginas">
      <h2 class="footer-title">Páginas</h2>
      <ul class="footer-list">
        ${NAV.map((n) => `<li><a href="${n.href}">${esc(n.label)}</a></li>`).join('')}
        <li><a href="/contato">Contato</a></li>
      </ul>
    </nav>
    ${contactLines ? `<div><h2 class="footer-title">Fale com o escritório</h2><ul class="footer-list">${contactLines}</ul></div>` : ''}
    <nav aria-label="Rodapé: informações legais">
      <h2 class="footer-title">Privacidade</h2>
      <ul class="footer-list">
        <li><a href="/politica-de-privacidade">Política de Privacidade</a></li>
        <li><a href="/termos-de-uso">Termos de Uso</a></li>
        <li><a href="/cookies">Preferências de cookies</a></li>
      </ul>
    </nav>
  </div>
  <div class="container footer-bottom">
    <p>© ${new Date().getFullYear()} ${esc(site.name)}${legalLine ? ` · ${legalLine}` : ''}</p>
    <p>Conteúdo informativo. Não substitui a análise de um advogado sobre o seu caso.</p>
    <p>Fotos ilustrativas de banco de imagens (Unsplash). Não retratam a equipe, o escritório nem clientes.</p>
  </div>
</footer>
<button class="chat-launcher" type="button" data-chat-open aria-haspopup="dialog">${icon.chat}<span>Dúvidas frequentes</span></button>
<div class="consent" data-consent hidden>
  <div class="consent-inner" role="region" aria-labelledby="consent-title">
    <h2 class="consent-title" id="consent-title">Medição de desempenho</h2>
    <p>Com a sua permissão, medimos de forma anônima a velocidade das páginas para melhorar o site. Não usamos publicidade nem rastreadores de terceiros. <a href="/cookies">Saiba mais</a></p>
    <div class="consent-actions">
      <button class="btn btn-secondary" type="button" data-consent-choice="reject">Recusar</button>
      <button class="btn btn-secondary" type="button" data-consent-choice="accept">Aceitar</button>
    </div>
  </div>
</div>
</body>
</html>
`;
}
