-- Ordenar as categorias por preço ou desconto, e faixa de preço da Shopee ("a partir de").
-- Rode ANTES de publicar o código que usa estas colunas. Pode levar alguns segundos: o banco reescreve a tabela.
set statement_timeout = '5min';

-- Preço da opção mais cara do anúncio. Vazio = preço único ou a loja não informa.
alter table public.offers add column if not exists price_max numeric(12, 2);

-- Desconto em %, com a mesma conta de discountPercent (src/lib/format.ts).
alter table public.offers add column if not exists discount smallint generated always as (
  case when old_price > price and price > 0 then round((old_price - price) / old_price * 100)::smallint end
) stored;

create index if not exists offers_category_price_idx on public.offers (category_slug, price, id) where active;
create index if not exists offers_category_discount_idx on public.offers (category_slug, discount desc, id)
  where active and discount is not null;

reset statement_timeout;
notify pgrst, 'reload schema';
