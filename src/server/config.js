import { z } from 'zod';

const emptyToUndefined = (/** @type {unknown} */ v) => (typeof v === 'string' && v.trim() === '' ? undefined : v);
/** Campo de texto opcional: string vazia conta como ausente. @param {z.ZodString} [s] */
const optional = (s = z.string()) => z.preprocess(emptyToUndefined, s.optional());

const SMTP_KEYS = /** @type {const} */ (['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'LEADS_INBOX']);

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'staging', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    SITE_URL: z.string().url().transform((u) => u.replace(/\/+$/, '')),
    TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
    DATABASE_PATH: z.string().min(1).default('./data/wzy.sqlite'),
    DATABASE_URL: optional(z.string().regex(/^postgres(ql)?:\/\//, 'precisa começar com postgresql://')),
    LEAD_RETENTION_DAYS: z.coerce.number().int().min(1).max(3650).default(180),
    SMTP_HOST: optional(),
    SMTP_PORT: z.coerce.number().int().default(587),
    SMTP_USER: optional(),
    SMTP_PASS: optional(),
    SMTP_FROM: optional(),
    LEADS_INBOX: optional(z.string().email()),
    // Variáveis de sistema do Vercel (definidas pela plataforma, não pelo visitante)
    VERCEL_URL: optional(),
    VERCEL_BRANCH_URL: optional(),
    VERCEL_PROJECT_PRODUCTION_URL: optional(),
  })
  .superRefine((env, ctx) => {
    // SMTP: tudo ou nada. Os contatos ficam no banco; o e-mail é o aviso ao escritório.
    const given = SMTP_KEYS.filter((k) => env[k]);
    if (given.length > 0 && given.length < SMTP_KEYS.length) {
      for (const key of SMTP_KEYS) {
        if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'obrigatória quando o SMTP é configurado' });
      }
    }
    if ((env.NODE_ENV === 'production' || env.NODE_ENV === 'staging') && !env.SITE_URL.startsWith('https://')) {
      ctx.addIssue({ code: 'custom', path: ['SITE_URL'], message: 'precisa usar https:// fora do desenvolvimento' });
    }
  })
  .transform((env) => {
    const origins = new Set([new URL(env.SITE_URL).origin]);
    for (const host of [env.VERCEL_URL, env.VERCEL_BRANCH_URL, env.VERCEL_PROJECT_PRODUCTION_URL]) {
      if (host) origins.add(`https://${host.replace(/^https?:\/\//, '')}`);
    }
    return { ...env, ALLOWED_ORIGINS: [...origins], SMTP_ENABLED: SMTP_KEYS.every((k) => env[k]) };
  });

/** @typedef {z.infer<typeof schema>} Config */

/**
 * Valida as variáveis de ambiente na inicialização (SEG-15).
 * Falha com mensagem que cita só os nomes das variáveis, nunca os valores.
 * @param {Record<string, string | undefined>} env
 * @returns {Config}
 */
export function loadConfig(env = process.env) {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Configuração inválida. Corrija as variáveis de ambiente: ${problems}`);
  }
  return parsed.data;
}
