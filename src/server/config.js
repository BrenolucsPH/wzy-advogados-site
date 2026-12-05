import { z } from 'zod';

const emptyToUndefined = (/** @type {unknown} */ v) => (typeof v === 'string' && v.trim() === '' ? undefined : v);

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'staging', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    SITE_URL: z.string().url().transform((u) => u.replace(/\/+$/, '')),
    TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
    DATABASE_PATH: z.string().min(1).default('./data/wzy.sqlite'),
    LEAD_RETENTION_DAYS: z.coerce.number().int().min(1).max(3650).default(180),
    SMTP_HOST: z.preprocess(emptyToUndefined, z.string().optional()),
    SMTP_PORT: z.coerce.number().int().default(587),
    SMTP_USER: z.preprocess(emptyToUndefined, z.string().optional()),
    SMTP_PASS: z.preprocess(emptyToUndefined, z.string().optional()),
    SMTP_FROM: z.preprocess(emptyToUndefined, z.string().optional()),
    LEADS_INBOX: z.preprocess(emptyToUndefined, z.string().email().optional()),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' || env.NODE_ENV === 'staging') {
      for (const key of /** @type {const} */ (['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'LEADS_INBOX'])) {
        if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: `obrigatória em ${env.NODE_ENV}` });
      }
      if (!env.SITE_URL.startsWith('https://')) {
        ctx.addIssue({ code: 'custom', path: ['SITE_URL'], message: 'precisa usar https:// fora do desenvolvimento' });
      }
    }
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
    throw new Error(`Configuração inválida. Corrija o .env: ${problems}`);
  }
  return parsed.data;
}
