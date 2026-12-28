-- Fila de posts do Instagram: o site prepara, o Arli aprova no painel e só então o post é publicado.
create table if not exists public.instagram_posts (
  id uuid primary key default gen_random_uuid(),
  -- Dia (horário de Brasília) e vaga do dia: feed, story-1 ou story-2. Uma vaga só recebe um post.
  day date not null,
  slot text not null,
  template text not null,
  status text not null default 'rascunho'
    check (status in ('rascunho', 'aprovado', 'publicando', 'publicado', 'recusado', 'erro')),
  scheduled_at timestamptz not null,
  headline text not null,
  caption text not null default '',
  -- Cópia das ofertas usadas na arte: id, título, preço, foto e enquadramento.
  offers jsonb not null default '[]',
  -- Ofertas já trocadas nesta vaga, para não voltarem.
  rejected uuid[] not null default '{}',
  -- Aviso para quem aprova (ex.: preço mudou) ou erro da publicação.
  note text,
  media_id text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (day, slot)
);

create index if not exists instagram_posts_due_idx on public.instagram_posts (scheduled_at) where status = 'aprovado';
create index if not exists instagram_posts_published_idx on public.instagram_posts (published_at desc) where status = 'publicado';

-- O público só vê o que já foi publicado (página /instagram), e só as colunas que ela usa.
alter table public.instagram_posts enable row level security;
drop policy if exists "posts publicados sao publicos" on public.instagram_posts;
create policy "posts publicados sao publicos" on public.instagram_posts
  for select using (status = 'publicado');
revoke all on public.instagram_posts from anon, authenticated;
grant select (id, status, headline, offers, published_at) on public.instagram_posts to anon, authenticated;
grant all on public.instagram_posts to service_role;
