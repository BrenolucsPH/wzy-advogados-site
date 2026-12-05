import { IMAGENS } from './content/imagens.js';

/** @typedef {keyof typeof IMAGENS} NomeFoto */

/**
 * <picture> responsivo: AVIF com WebP de reserva, largura e altura explícitas (sem salto de layout, PERF/UX).
 * As fotos são ilustrativas e não trazem informação: alt="" para leitores de tela as ignorarem (A11Y).
 * @param {NomeFoto} nome
 * @param {Record<string, string>} assets mapa nome lógico -> URL com hash
 * @param {{ sizes: string, eager?: boolean, className?: string }} opts
 */
export function foto(nome, assets, { sizes, eager = false, className = '' }) {
  const img = IMAGENS[nome];
  const srcset = (/** @type {string} */ fmt) => img.widths.map((w) => `${assets[`img/${nome}-${w}.${fmt}`]} ${w}w`).join(', ');
  const largest = img.widths[img.widths.length - 1];
  const fallbackW = img.widths[1] ?? largest;
  const width = fallbackW;
  const height = Math.round(fallbackW / img.ratio);
  const loading = eager ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<picture class="${className}">
  <source type="image/avif" srcset="${srcset('avif')}" sizes="${sizes}">
  <img src="${assets[`img/${nome}-${fallbackW}.webp`]}" srcset="${srcset('webp')}" sizes="${sizes}" width="${width}" height="${height}" alt="" ${loading} decoding="async">
</picture>`;
}
