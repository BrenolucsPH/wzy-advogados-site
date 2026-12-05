/** Escolha de consentimento guardada só no navegador (LGPD-03). */
const KEY = 'wzy-consent';

/** @returns {{ v: number, performance: boolean, at: string } | null} */
export function readConsent() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && data.v === 1 && typeof data.performance === 'boolean' ? data : null;
  } catch {
    return null;
  }
}

/** @param {boolean} performance */
export function saveConsent(performance) {
  const data = { v: 1, performance, at: new Date().toISOString() };
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* navegação privada sem armazenamento: a escolha vale só nesta página */
  }
  document.dispatchEvent(new CustomEvent('consent:change', { detail: data }));
  return data;
}
