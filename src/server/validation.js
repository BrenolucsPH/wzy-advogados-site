import { z } from 'zod';

export const AREAS = /** @type {const} */ ({
  trabalhista: 'Direito do Trabalho',
  civil: 'Direito Civil',
  outro: 'Outro assunto',
  privacidade: 'Meus dados pessoais (LGPD)',
});

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Remove espaços extras e caracteres de controle (UX-08). @param {string} s */
export function cleanText(s) {
  return s.replace(CONTROL_CHARS, '').replace(/[ \t]+/g, ' ').trim();
}

/**
 * Aceita telefone em vários formatos e devolve só os dígitos com DDD (UX-08, EXT-06).
 * Ex.: "+55 (11) 91234-5678", "011 91234 5678", "11912345678" -> "11912345678".
 * @param {string} input
 * @returns {string | null} null se não for um telefone brasileiro válido
 */
export function normalizeBrPhone(input) {
  let d = input.replace(/\D/g, '');
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) d = d.slice(2);
  if ((d.length === 11 || d.length === 12) && d.startsWith('0')) d = d.slice(1);
  if (d.length !== 10 && d.length !== 11) return null;
  if (!/^[1-9][1-9]/.test(d)) return null; // DDD válido: 11 a 99, sem zero
  if (d.length === 11 && d[2] !== '9') return null; // celular começa com 9
  if (d.length === 10 && !/[2-5]/.test(d[2])) return null; // fixo começa com 2 a 5
  return d;
}

/** Formata para exibição: (11) 91234-5678. @param {string} digits */
export function formatBrPhone(digits) {
  const ddd = digits.slice(0, 2);
  const rest = digits.slice(2);
  const cut = rest.length === 9 ? 5 : 4;
  return `(${ddd}) ${rest.slice(0, cut)}-${rest.slice(cut)}`;
}

const optionalTrimmed = z
  .string()
  .max(300)
  .optional()
  .transform((v) => (v === undefined ? '' : v.trim()));

export const contactSchema = z
  .object({
    name: z
      .string({ error: 'Informe seu nome.' })
      .max(300)
      .transform(cleanText)
      .pipe(
        z
          .string()
          .min(2, 'Informe seu nome.')
          .max(120, 'Use no máximo 120 caracteres.')
          .regex(/^[\p{L}\p{M}' .-]+$/u, 'Use apenas letras, espaços, apóstrofo, ponto ou hífen.'),
      ),
    email: optionalTrimmed.pipe(
      z.union([z.literal(''), z.string().max(254).email('Confira o e-mail: falta algo como nome@provedor.com.br.')]),
    ),
    phone: optionalTrimmed,
    area: z.enum(/** @type {[keyof typeof AREAS, ...Array<keyof typeof AREAS>]} */ (Object.keys(AREAS)), {
      error: 'Escolha o assunto.',
    }),
    message: z
      .string({ error: 'Conte brevemente o que aconteceu.' })
      .max(4000)
      .transform((v) => v.replace(CONTROL_CHARS, '').trim())
      .pipe(
        z
          .string()
          .min(10, 'Conte um pouco mais (mínimo de 10 caracteres).')
          .max(2000, 'Use no máximo 2.000 caracteres.'),
      ),
    privacyAck: z.literal(true, { error: 'Marque a ciência da Política de Privacidade para enviar.' }),
    website: z.string().max(200).optional(), // armadilha para robôs: pessoas não veem este campo
  })
  .strict()
  .transform((data, ctx) => {
    let phone = null;
    if (data.phone) {
      phone = normalizeBrPhone(data.phone);
      if (!phone) {
        ctx.addIssue({ code: 'custom', path: ['phone'], message: 'Confira o telefone: use DDD + número, como (11) 91234-5678.' });
        return z.NEVER;
      }
    }
    const email = data.email ? data.email.toLowerCase() : null;
    if (!email && !phone) {
      ctx.addIssue({ code: 'custom', path: ['email'], message: 'Informe um e-mail ou um telefone para retornarmos.' });
      return z.NEVER;
    }
    return {
      name: data.name,
      email,
      phone,
      area: data.area,
      message: data.message,
      isBot: Boolean(data.website && data.website.trim() !== ''),
    };
  });

/**
 * Converte erros do zod em { campo: mensagem } para o front-end exibir junto de cada campo.
 * @param {import('zod').ZodError} error
 */
export function fieldErrors(error) {
  /** @type {Record<string, string>} */
  const out = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
