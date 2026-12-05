-- Ofertamos: banco de ofertas e cliques.
-- Rode este arquivo no SQL Editor do Supabase (ou com `supabase db push`).

create extension if not exists "pgcrypto";

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  -- De onde veio a oferta: shopee, aliexpress, awin, amazon, mercadolivre, magalu
  source text not null,
  -- Id do produto na loja de origem. Evita duplicar a mesma oferta.
  external_id text not null,
  title text not null,
  price numeric(12, 2) not null,
  old_price numeric(12, 2),
  image_url text,
  store_name text not null,
  store_slug text not null,
  category_slug text not null default 'outros',
  affiliate_url text not null,
  product_url text,
  commission_rate numeric(6, 4),
  coupon_code text,
  featured boolean not null default false,
  active boolean not null default true,
  -- true = cadastrada no painel; a sincronização automática não desativa estas.
  manual boolean not null default false,
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, external_id)
);

create index if not exists offers_active_idx on public.offers (active, featured desc, updated_at desc);
create index if not exists offers_store_idx on public.offers (store_slug) where active;
create index if not exists offers_category_idx on public.offers (category_slug) where active;
create index if not exists offers_title_search_idx on public.offers using gin (to_tsvector('portuguese', title));

-- Cliques no link de saída (/ir/:id). Sem IP nem dados pessoais (LGPD).
create table if not exists public.clicks (
  id bigint generated always as identity primary key,
  offer_id uuid not null references public.offers (id) on delete cascade,
  referer text,
  created_at timestamptz not null default now()
);

create index if not exists clicks_offer_idx on public.clicks (offer_id, created_at desc);

-- Segurança: o público só lê ofertas ativas. Escritas usam a service role key no servidor.
alter table public.offers enable row level security;
alter table public.clicks enable row level security;

drop policy if exists "ofertas ativas sao publicas" on public.offers;
create policy "ofertas ativas sao publicas" on public.offers
  for select using (active);

-- Permissões explícitas (projetos novos podem não liberar tabelas novas para a API automaticamente).
grant usage on schema public to anon, authenticated, service_role;
grant select on public.offers to anon, authenticated;
grant all on public.offers, public.clicks to service_role;
grant usage, select on all sequences in schema public to service_role;
