-- Tokens de integrações (ex.: Mercado Livre). Só o servidor (service_role) lê e escreve.
create table if not exists public.integration_tokens (
  provider text primary key,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

alter table public.integration_tokens enable row level security;
-- Sem políticas: anon e authenticated não enxergam nada.
revoke all on public.integration_tokens from anon, authenticated;
grant all on public.integration_tokens to service_role;
