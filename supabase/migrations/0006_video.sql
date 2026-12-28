-- Vídeo do produto, quando a API da loja traz um. Usado nos stories da página inicial.
alter table public.offers add column if not exists video_url text;
create index if not exists offers_video_idx on public.offers (source, updated_at desc) where active and video_url is not null;
