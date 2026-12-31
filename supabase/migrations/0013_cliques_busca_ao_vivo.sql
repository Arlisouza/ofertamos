-- Cliques em produtos da busca ao vivo, que não estão no banco: guarda a loja e o código do produto nela.
alter table public.clicks alter column offer_id drop not null;
alter table public.clicks add column if not exists source text;
alter table public.clicks add column if not exists external_id text;

alter table public.clicks drop constraint if exists clicks_produto_check;
alter table public.clicks add constraint clicks_produto_check
  check (offer_id is not null or (source is not null and external_id is not null));
