import { readConsent, saveConsent } from './consent.js';

// Mapa de módulos com hash, preenchido no build.
const MODULES = {
  chat: '__MOD_chat__',
  contact: '__MOD_contact__',
  vitals: '__MOD_vitals__',
  cookies: '__MOD_cookies__',
};

/* ---------- Menu no celular ---------- */
const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('menu-principal');
if (toggle && nav) {
  const setOpen = (/** @type {boolean} */ open) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      /** @type {HTMLElement} */ (toggle).focus();
    }
  });
}

/* ---------- Consentimento: nenhum script de medição antes do aceite (LGPD-04) ---------- */
const banner = /** @type {HTMLElement | null} */ (document.querySelector('[data-consent]'));
const startVitals = () => import(MODULES.vitals).then((m) => m.startVitals());
const consent = readConsent();
if (consent?.performance) startVitals();
if (!consent && banner && location.pathname !== '/cookies') banner.hidden = false;
banner?.addEventListener('click', (e) => {
  const btn = /** @type {HTMLElement} */ (e.target).closest('[data-consent-choice]');
  if (!btn) return;
  const accepted = btn.getAttribute('data-consent-choice') === 'accept';
  saveConsent(accepted);
  banner.hidden = true;
  if (accepted) startVitals();
});

/* ---------- Chat de perguntas: carrega só quando a pessoa abre (PERF-05) ---------- */
const launcher = /** @type {HTMLButtonElement | null} */ (document.querySelector('[data-chat-open]'));
launcher?.addEventListener('click', async () => {
  launcher.setAttribute('aria-busy', 'true');
  try {
    const m = await import(MODULES.chat);
    m.openChat(launcher);
  } catch {
    location.href = '/perguntas-frequentes';
  } finally {
    launcher.removeAttribute('aria-busy');
  }
});

/* ---------- Módulos por página ---------- */
if (document.querySelector('[data-contact-form]')) import(MODULES.contact).then((m) => m.initContact());
if (document.querySelector('[data-cookie-form]')) import(MODULES.cookies).then((m) => m.initCookies());
