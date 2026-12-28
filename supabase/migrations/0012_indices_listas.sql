-- Com 77 mil ofertas ativas, as listas por loja e categoria passavam do tempo limite e a publicação do site falhava.
create index if not exists offers_source_category_recent_idx on public.offers (source, category_slug, featured desc, updated_at desc) where active;
create index if not exists offers_source_recent_idx on public.offers (source, featured desc, updated_at desc) where active;
create index if not exists offers_source_id_idx on public.offers (source, id) where active;
