import postgres from 'postgres';
import { createHmac } from 'node:crypto';

/**
 * Banco Postgres (Supabase) para o deploy no Vercel.
 * - Conecta com o papel wzy_app (privilégio mínimo) pelo pooler do Supabase (PERF-16).
 * - Todas as consultas usam template com parâmetros do driver: nunca concatenação (SEG-09).
 * @param {string} url DATABASE_URL
 * @param {{ max?: number }} [opts]
 * @returns {import('./db.js').Database & { sql: import('postgres').Sql }}
 */
export function openPostgres(url, opts = {}) {
  const sql = postgres(url, {
    max: opts.max ?? 3,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false, // pooler em modo transação não suporta prepared statements nomeados
    onnotice: () => {},
  });

  /** @type {Promise<string> | null} */
  let saltPromise = null;
  const salt = () => {
    saltPromise ??= sql`select value from app.settings where name = 'ip_hash_salt'`.then((rows) => {
      if (!rows[0]) throw new Error('Sal de hash ausente: aplique db/migrations/001_init.sql');
      return String(rows[0].value);
    });
    return saltPromise;
  };
  // O IP nunca é gravado: só um HMAC com sal guardado no banco.
  const hashKey = async (/** @type {string} */ prefix, /** @type {string} */ key) =>
    `${prefix}:${createHmac('sha256', await salt()).update(key).digest('hex').slice(0, 32)}`;

  return {
    sql,
    async insertLead(lead, now = new Date()) {
      const [row] = await sql`
        insert into app.leads (created_at, name, email, phone, area, message, privacy_version, privacy_ack_at)
        values (${now}, ${lead.name}, ${lead.email}, ${lead.phone}, ${lead.area}, ${lead.message}, ${lead.privacyVersion}, ${now})
        returning id, created_at`;
      return { id: String(row.id), createdAt: new Date(row.created_at).toISOString() };
    },
    async pendingLeads(limit = 10) {
      const rows = await sql`
        select id, created_at, name, email, phone, area, message, mail_attempts
        from app.leads where mail_status = 'pending' order by created_at limit ${limit}`;
      return rows.map((r) => ({
        id: String(r.id),
        created_at: new Date(r.created_at).toISOString(),
        name: r.name,
        email: r.email,
        phone: r.phone,
        area: r.area,
        message: r.message,
        mail_attempts: Number(r.mail_attempts),
      }));
    },
    async markMail(id, status) {
      await sql`update app.leads set mail_status = ${status}, mail_attempts = mail_attempts + 1 where id = ${id}`;
    },
    async purgeExpired(retentionDays, now = new Date()) {
      const cutoff = new Date(now.getTime() - retentionDays * 86_400_000);
      const result = await sql`delete from app.leads where created_at < ${cutoff}`;
      return result.count;
    },
    async count() {
      const [row] = await sql`select count(*)::int as total from app.leads`;
      return Number(row.total);
    },
    /**
     * Limite de requisições compartilhado entre todas as instâncias serverless (SEG-22).
     * @param {string} prefix @param {number} windowMs
     * @returns {import('express-rate-limit').Store}
     */
    rateLimitStore(prefix, windowMs) {
      return {
        prefix,
        localKeys: false,
        async increment(key) {
          const k = await hashKey(prefix, key);
          const [row] = await sql`
            insert into app.rate_limits as r (key, hits, reset_at)
            values (${k}, 1, now() + ${windowMs} * interval '1 millisecond')
            on conflict (key) do update set
              hits = case when r.reset_at <= now() then 1 else r.hits + 1 end,
              reset_at = case when r.reset_at <= now() then excluded.reset_at else r.reset_at end
            returning hits, reset_at`;
          return { totalHits: Number(row.hits), resetTime: new Date(row.reset_at) };
        },
        async decrement(key) {
          const k = await hashKey(prefix, key);
          await sql`update app.rate_limits set hits = greatest(hits - 1, 0) where key = ${k}`;
        },
        async resetKey(key) {
          const k = await hashKey(prefix, key);
          await sql`delete from app.rate_limits where key = ${k}`;
        },
      };
    },
    async close() {
      await sql.end({ timeout: 5 });
    },
  };
}
