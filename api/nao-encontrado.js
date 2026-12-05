/**
 * Página 404 com status HTTP 404 real no Vercel (EXT-05).
 * O vercel.json encaminha para cá qualquer caminho que não seja página, arquivo ou API.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const html = readFileSync(join(process.cwd(), 'dist', '404.html'), 'utf8');

/** @param {import('node:http').IncomingMessage} req @param {import('node:http').ServerResponse} res */
export default function handler(req, res) {
  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(req.method === 'HEAD' ? undefined : html);
}
