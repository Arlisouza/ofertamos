-- Campanha sazonal da oferta (ex.: 'natal'). Usada para montar seções especiais na home.
alter table public.offers add column if not exists campaign text;
create index if not exists offers_campaign_idx on public.offers (campaign) where active;
