import { readConsent, saveConsent } from './consent.js';

export function initCookies() {
  const form = /** @type {HTMLFormElement} */ (document.querySelector('[data-cookie-form]'));
  const box = /** @type {HTMLInputElement} */ (form.querySelector('[name="performance"]'));
  const status = /** @type {HTMLElement} */ (form.querySelector('[data-cookie-status]'));
  const current = readConsent();
  box.checked = Boolean(current?.performance);
  if (current) {
    const when = new Date(current.at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
    status.textContent = `Escolha atual salva em ${when}.`;
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    saveConsent(box.checked);
    status.textContent = box.checked
      ? 'Preferências salvas. A medição de desempenho está ativa.'
      : 'Preferências salvas. A medição de desempenho está desativada.';
  });
}
