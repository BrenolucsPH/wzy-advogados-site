import nodemailer from 'nodemailer';
import { log } from './logger.js';
import { AREAS, formatBrPhone } from './validation.js';

/**
 * @typedef {object} Mailer
 * @property {boolean} enabled
 * @property {(lead: {id: string, created_at: string, name: string, email: string | null, phone: string | null, area: string, message: string}) => Promise<void>} sendLeadNotice
 */

/**
 * Cria o envio de e-mail com tempo limite (PERF-17).
 * Sem SMTP configurado (desenvolvimento), o envio fica desativado e os contatos permanecem na fila.
 * @param {import('./config.js').Config} config
 * @returns {Mailer}
 */
export function createMailer(config) {
  if (!config.SMTP_ENABLED || !config.SMTP_HOST || !config.LEADS_INBOX || !config.SMTP_FROM) {
    return {
      enabled: false,
      async sendLeadNotice() {
        throw new Error('SMTP não configurado');
      },
    };
  }
  const transport = nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_PORT === 465,
    requireTLS: config.SMTP_PORT !== 465,
    auth: config.SMTP_USER ? { user: config.SMTP_USER, pass: config.SMTP_PASS } : undefined,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });
  const inbox = config.LEADS_INBOX;
  const from = config.SMTP_FROM;
  return {
    enabled: true,
    async sendLeadNotice(lead) {
      const when = new Date(lead.created_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
      const area = AREAS[/** @type {keyof typeof AREAS} */ (lead.area)] ?? lead.area;
      // Somente texto puro: nada do visitante é interpretado como HTML (SEG-11).
      const text = [
        `Novo contato recebido pelo site em ${when}.`,
        '',
        `Nome: ${lead.name}`,
        `E-mail: ${lead.email ?? '(não informado)'}`,
        `Telefone: ${lead.phone ? formatBrPhone(lead.phone) : '(não informado)'}`,
        `Assunto: ${area}`,
        '',
        'Mensagem:',
        lead.message,
        '',
        `Protocolo: ${lead.id}`,
        'A pessoa declarou ciência da Política de Privacidade no envio.',
      ].join('\n');
      await transport.sendMail({
        from,
        to: inbox,
        replyTo: lead.email ?? undefined,
        subject: `Novo contato pelo site: ${area}`,
        text,
      });
    },
  };
}

/**
 * Processa a fila de envio guardada no banco (PERF-18).
 * Cada contato tem no máximo 2 tentativas (uma nova tentativa com espera crescente, PERF-17).
 * @param {Pick<import('./db.js').Database, 'pendingLeads' | 'markMail'>} db
 * @param {Mailer} mailer
 */
export async function processMailQueue(db, mailer) {
  if (!mailer.enabled) return { sent: 0, failed: 0 };
  let sent = 0;
  let failed = 0;
  for (const lead of await db.pendingLeads(10)) {
    try {
      await mailer.sendLeadNotice(lead);
      await db.markMail(lead.id, 'sent');
      sent++;
    } catch (err) {
      const giveUp = lead.mail_attempts + 1 >= 2;
      await db.markMail(lead.id, giveUp ? 'failed' : 'pending');
      failed++;
      log('error', 'mail.send_failed', {
        leadId: lead.id,
        attempt: lead.mail_attempts + 1,
        gaveUp: giveUp,
        reason: err instanceof Error ? err.message.slice(0, 200) : 'unknown',
      });
    }
  }
  return { sent, failed };
}
