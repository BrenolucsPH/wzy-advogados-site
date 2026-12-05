/**
 * Medição de Core Web Vitals de visitantes reais, só com consentimento (PERF-25, LGPD-04).
 * Usa APIs nativas do navegador: sem biblioteca e sem serviço de terceiros.
 */
let started = false;

export function startVitals() {
  if (started || !('PerformanceObserver' in window)) return;
  started = true;
  const page = location.pathname === '/' ? '/' : location.pathname.replace(/[^a-z0-9/-]/g, '');
  /** @type {Record<string, number>} */
  const metrics = {};

  const observe = (/** @type {string} */ type, /** @type {(list: PerformanceObserverEntryList) => void} */ cb, extra = {}) => {
    try {
      new PerformanceObserver(cb).observe({ type, buffered: true, ...extra });
    } catch {
      /* navegador sem suporte a esta métrica */
    }
  };

  observe('largest-contentful-paint', (list) => {
    const last = list.getEntries().at(-1);
    if (last) metrics.LCP = last.startTime;
  });
  observe('paint', (list) => {
    for (const e of list.getEntries()) if (e.name === 'first-contentful-paint') metrics.FCP = e.startTime;
  });
  let cls = 0;
  observe('layout-shift', (list) => {
    for (const e of /** @type {any[]} */ (list.getEntries())) if (!e.hadRecentInput) cls += e.value;
    metrics.CLS = cls;
  });
  observe(
    'event',
    (list) => {
      for (const e of list.getEntries()) metrics.INP = Math.max(metrics.INP ?? 0, e.duration);
    },
    { durationThreshold: 40 },
  );
  const nav = /** @type {PerformanceNavigationTiming | undefined} */ (performance.getEntriesByType('navigation')[0]);
  if (nav) metrics.TTFB = nav.responseStart;

  let sent = false;
  const flush = () => {
    if (sent || document.visibilityState !== 'hidden') return;
    sent = true;
    for (const [metric, value] of Object.entries(metrics)) {
      const blob = new Blob([JSON.stringify({ metric, value, page })], { type: 'application/json' });
      navigator.sendBeacon('/api/vitals', blob);
    }
  };
  document.addEventListener('visibilitychange', flush);
}
