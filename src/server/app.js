import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import { rateLimit } from 'express-rate-limit';
import { randomUUID } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { log } from './logger.js';
import { contactSchema, fieldErrors } from './validation.js';
import { PRIVACY_VERSION } from '../site/content/legal-version.js';

/**
 * @typedef {object} AppDeps
 * @property {import('./config.js').Config} config
 * @property {import('./db.js').Database} db
 * @property {() => void} [onLeadSaved] chamado após gravar um contato (dispara a fila de e-mail)
 * @property {string} [distDir]
 * @property {boolean} [serveStatic] false no Vercel: as páginas saem da CDN e só a API passa por aqui
 * @property {{ contact?: number, contactFailures?: number }} [limits] limites por IP (padrão: 5 envios/15 min, 10 erros/hora)
 */

const METRICS = new Set(['LCP', 'INP', 'CLS', 'FCP', 'TTFB']);

/** @param {AppDeps} deps */
export function createApp({ config, db, onLeadSaved = () => {}, distDir = resolve('dist'), limits = {}, serveStatic = true }) {
  const app = express();
  const isProd = config.NODE_ENV === 'production' || config.NODE_ENV === 'staging';
  const allowedOrigins = new Set(config.ALLOWED_ORIGINS);
  const publicDir = join(distDir, 'public');
  const notFoundPage = join(distDir, '404.html');
  if (serveStatic && !existsSync(notFoundPage)) {
    throw new Error('Páginas não encontradas em dist/. Rode "npm run build" antes de iniciar o servidor.');
  }
  const notFoundHtml = serveStatic ? readFileSync(notFoundPage, 'utf8') : '';

  app.disable('x-powered-by');
  app.set('trust proxy', config.TRUST_PROXY);

  // Identificador de requisição para correlacionar logs sem dados pessoais.
  app.use((req, res, next) => {
    res.locals.requestId = randomUUID();
    next();
  });

  // HTTP -> HTTPS atrás do proxy da hospedagem (SEG-19).
  if (isProd) {
    app.use((req, res, next) => {
      if (req.secure) return next();
      res.redirect(301, `https://${req.hostname}${req.originalUrl}`);
    });
  }

  // Cabeçalhos de segurança (SEG-21). CSP sem 'unsafe-inline': nenhum script ou estilo inline no site.
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'"],
          imgSrc: ["'self'", 'data:'],
          fontSrc: ["'self'"],
          connectSrc: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          objectSrc: ["'none'"],
          manifestSrc: ["'self'"],
          ...(isProd ? { upgradeInsecureRequests: [] } : {}),
        },
      },
      strictTransportSecurity: { maxAge: 31_536_000, includeSubDomains: true },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use((_req, res, next) => {
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=(), interest-cohort=()',
    );
    next();
  });

  app.use(compression()); // gzip/brotli (PERF-20)

  // Remove barra final: /quem-somos/ -> /quem-somos
  app.use((req, res, next) => {
    if (req.path.length > 1 && req.path.endsWith('/') && (req.method === 'GET' || req.method === 'HEAD')) {
      const q = req.originalUrl.slice(req.path.length);
      return res.redirect(301, req.path.replace(/\/+$/, '') + q);
    }
    next();
  });

  app.get('/healthz', (_req, res) => {
    res.set('Cache-Control', 'no-store').json({ ok: true });
  });

  // ---------- API ----------
  const api = express.Router();

  // Sem CORS: a API só atende a própria origem (SEG-20). Nenhum cabeçalho Access-Control-* é enviado.
  // Proteção CSRF: exige Origin igual ao site e corpo JSON (SEG-06). O site não usa cookies de sessão.
  api.use((req, res, next) => {
    if (req.method !== 'POST') return res.status(405).set('Allow', 'POST').json({ error: 'Método não permitido.' });
    const origin = req.get('origin');
    if (!origin || !allowedOrigins.has(origin)) {
      log('security', 'api.origin_rejected', { path: req.path, originPresent: Boolean(origin), requestId: res.locals.requestId });
      return res.status(403).json({ error: 'Requisição recusada.' });
    }
    if (!req.is('application/json')) {
      return res.status(415).json({ error: 'Formato não suportado.' });
    }
    next();
  });
  api.use(express.json({ limit: '12kb', strict: true }));

  const rateLimitHandler = (/** @type {string} */ name) =>
    /** @type {import('express').RequestHandler} */ (
      (req, res) => {
        log('security', 'rate_limit.blocked', { limiter: name, path: req.path, requestId: res.locals.requestId });
        res.status(429).json({ error: 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.' });
      }
    );

  // Limite geral do formulário: 5 envios aceitos a cada 15 minutos por IP (SEG-22).
  // Envios com erro não contam aqui (quem corrige um campo não é punido); eles contam no limite progressivo.
  const contactLimiter = rateLimit({
    store: db.rateLimitStore('contact', 15 * 60_000),
    windowMs: 15 * 60_000,
    limit: limits.contact ?? 5,
    skipFailedRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: rateLimitHandler('contact'),
  });
  // Bloqueio progressivo: quem erra muitas vezes (robôs testando entradas) fica bloqueado por 1 hora.
  const contactFailureLimiter = rateLimit({
    store: db.rateLimitStore('contact_fail', 60 * 60_000),
    windowMs: 60 * 60_000,
    limit: limits.contactFailures ?? 10,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: rateLimitHandler('contact_failures'),
  });

  api.post('/contato', contactFailureLimiter, contactLimiter, async (req, res) => {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ error: 'Revise os campos destacados.', fields: fieldErrors(parsed.error) });
    }
    const data = parsed.data;
    if (data.isBot) {
      // Responde como sucesso para não ensinar o robô, mas não grava nada.
      log('security', 'contact.honeypot', { requestId: res.locals.requestId });
      return res.status(201).json({ ok: true });
    }
    const saved = await db.insertLead({
      name: data.name,
      email: data.email,
      phone: data.phone,
      area: data.area,
      message: data.message,
      privacyVersion: PRIVACY_VERSION,
    });
    log('info', 'contact.saved', { leadId: saved.id, area: data.area, requestId: res.locals.requestId });
    onLeadSaved();
    res.status(201).json({ ok: true });
  });

  // Métricas de desempenho de visitantes que aceitaram a medição (PERF-25, LGPD-04).
  const vitalsLimiter = rateLimit({
    store: db.rateLimitStore('vitals', 60_000),
    windowMs: 60_000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: rateLimitHandler('vitals'),
  });
  api.post('/vitals', vitalsLimiter, (req, res) => {
    const body = req.body;
    const valid =
      body &&
      typeof body === 'object' &&
      METRICS.has(body.metric) &&
      typeof body.value === 'number' &&
      Number.isFinite(body.value) &&
      body.value >= 0 &&
      body.value < 120_000 &&
      typeof body.page === 'string' &&
      /^\/[a-z0-9-]*$/.test(body.page);
    if (!valid) return res.status(422).json({ error: 'Dados inválidos.' });
    log('info', 'web_vitals', { metric: body.metric, value: Math.round(body.value * 1000) / 1000, page: body.page });
    res.status(204).end();
  });

  api.use((_req, res) => res.status(404).json({ error: 'Endereço não encontrado.' }));
  app.use('/api', api);

  if (serveStatic) {
    // ---------- Arquivos estáticos (páginas geradas no build) ----------
    app.use(
      express.static(publicDir, {
        extensions: ['html'],
        index: 'index.html',
        dotfiles: 'ignore',
        redirect: false,
        setHeaders(res, filePath) {
          if (/[\\/]assets[\\/]/.test(filePath)) {
            // Nome do arquivo tem hash do conteúdo: pode ficar em cache por 1 ano (PERF-21).
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
          }
        },
      }),
    );

    // 404 com status HTTP 404 de verdade (EXT-05).
    app.use((req, res) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).send('Método não permitido.');
      res.status(404).type('html').set('Cache-Control', 'no-store').send(notFoundHtml);
    });
  } else {
    app.use((_req, res) => res.status(404).json({ error: 'Endereço não encontrado.' }));
  }

  // Erros: visitante vê mensagem genérica; detalhes vão só para o log (SEG-18).
  app.use(
    /** @type {import('express').ErrorRequestHandler} */ (
      (err, req, res, _next) => {
        const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 500;
        if (status >= 500) {
          log('error', 'http.unhandled_error', {
            requestId: res.locals.requestId,
            path: req.path,
            errorName: err?.name,
            detail: String(err?.message ?? '').slice(0, 300),
          });
        }
        const msg = status === 500 ? 'Não foi possível concluir agora. Tente novamente em instantes.' : 'Requisição inválida.';
        if (req.path.startsWith('/api')) return res.status(status).json({ error: msg });
        res.status(status).type('text').send(msg);
      }
    ),
  );

  return app;
}
