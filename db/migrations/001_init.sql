-- Esquema do site WZY Advogados (Postgres / Supabase).
-- Segurança em camadas (SEG-08):
--  1. Schema "app" privado: não fica exposto pela API REST pública do Supabase.
--  2. RLS ligado em todas as tabelas; só o papel wzy_app tem política de acesso.
--  3. Papel wzy_app com privilégio mínimo (sem DDL, UPDATE só nas colunas da fila de e-mail).

create schema if not exists app;
revoke all on schema app from public;

create table if not exists app.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 120),
  email text check (email is null or char_length(email) <= 254),
  phone text check (phone is null or phone ~ '^[0-9]{10,11}$'),
  area text not null check (area in ('trabalhista', 'civil', 'outro', 'privacidade')),
  message text not null check (char_length(message) between 10 and 2000),
  privacy_version text not null,
  privacy_ack_at timestamptz not null,
  mail_status text not null default 'pending' check (mail_status in ('pending', 'sent', 'failed')),
  mail_attempts integer not null default 0,
  constraint leads_contact_present check (email is not null or phone is not null)
);
create index if not exists idx_leads_created_at on app.leads (created_at);
create index if not exists idx_leads_mail_status on app.leads (mail_status, created_at);

-- Contadores do limite de requisições (SEG-22). A chave é um HMAC do IP: o IP não é guardado.
create table if not exists app.rate_limits (
  key text primary key,
  hits integer not null,
  reset_at timestamptz not null
);
create index if not exists idx_rate_limits_reset on app.rate_limits (reset_at);

-- Sal aleatório para o HMAC dos IPs, gerado no próprio banco (nenhum segredo extra para configurar).
create table if not exists app.settings (
  name text primary key,
  value text not null
);
insert into app.settings (name, value)
values ('ip_hash_salt', md5(random()::text || clock_timestamp()::text) || md5(random()::text || clock_timestamp()::text))
on conflict (name) do nothing;

alter table app.leads enable row level security;
alter table app.rate_limits enable row level security;
alter table app.settings enable row level security;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'wzy_app') then
    create role wzy_app nologin noinherit;
  end if;
end
$$;

grant usage on schema app to wzy_app;
grant select, insert, delete on app.leads to wzy_app;
grant update (mail_status, mail_attempts) on app.leads to wzy_app;
grant select, insert, update, delete on app.rate_limits to wzy_app;
grant select on app.settings to wzy_app;

drop policy if exists wzy_app_leads on app.leads;
create policy wzy_app_leads on app.leads for all to wzy_app using (true) with check (true);
drop policy if exists wzy_app_rate on app.rate_limits;
create policy wzy_app_rate on app.rate_limits for all to wzy_app using (true) with check (true);
drop policy if exists wzy_app_settings on app.settings;
create policy wzy_app_settings on app.settings for select to wzy_app using (true);
