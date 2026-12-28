-- Reel com voz: fala de abertura (com {teto}), vídeo pronto ({key, url} ou {key, error}) e número da gravação.
alter table public.instagram_posts
  add column if not exists narration text,
  add column if not exists video jsonb,
  add column if not exists take integer not null default 0;

-- Vídeos dos reels. Públicos porque o Instagram baixa o arquivo pelo endereço; só o site grava.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('instagram', 'instagram', true, 31457280, '{video/mp4}')
on conflict (id) do nothing;
