-- Rotinas diárias no próprio banco (Supabase pg_cron). Não roda nos testes locais.
-- LGPD-08: exclui contatos com mais de 180 dias. Ajuste junto com LEAD_RETENTION_DAYS.
create extension if not exists pg_cron;

select cron.schedule(
  'wzy-purge-leads',
  '0 6 * * *', -- 03:00 em Brasília
  $$delete from app.leads where created_at < now() - interval '180 days'$$
);
select cron.schedule(
  'wzy-purge-rate-limits',
  '15 * * * *',
  $$delete from app.rate_limits where reset_at < now()$$
);
