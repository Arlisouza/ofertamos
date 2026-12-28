-- Seção "Fabricado no Brasil": país de fabricação informado pelo vendedor na lista oficial da Shopee.
-- Não diz de onde o produto é enviado; para isso existe ships_from_brazil.
alter table public.offers add column if not exists made_in_brazil boolean;
create index if not exists offers_made_in_brazil_idx on public.offers (source, id) where active and made_in_brazil;
