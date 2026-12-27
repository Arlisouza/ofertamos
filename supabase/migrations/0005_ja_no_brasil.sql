-- Seção "Já no Brasil": só entra oferta com origem do envio confirmada.
-- true = enviada do Brasil; false = vem de fora; null = a loja não informa ou ainda não foi conferida.
alter table public.offers add column if not exists ships_from_brazil boolean;
-- Quando a origem foi conferida pela última vez (pela API ou no painel).
alter table public.offers add column if not exists origin_checked_at timestamptz;
create index if not exists offers_brazil_idx on public.offers (source, id) where active and ships_from_brazil;
create index if not exists offers_origin_check_idx on public.offers (source, origin_checked_at nulls first) where active;
