create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('note','question','resource')),
  subject text not null check (subject in ('math','science','english','history','cs','languages','other')),
  title text not null check (char_length(title) between 3 and 140),
  body text not null default '' check (char_length(body) <= 20000),
  visibility text not null default 'public' check (visibility in ('public','school','private')),
  created_at timestamptz not null default now()
);

create index on public.posts (created_at desc);
create index on public.posts (subject, created_at desc);

create table public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (post_id, user_id)
);

alter table public.posts enable row level security;
alter table public.post_likes enable row level security;

create policy "read public posts or own" on public.posts
  for select to authenticated using (visibility = 'public' or author_id = auth.uid());
create policy "insert own posts" on public.posts
  for insert to authenticated with check (author_id = auth.uid());
create policy "update own posts" on public.posts
  for update to authenticated using (author_id = auth.uid());
create policy "delete own posts" on public.posts
  for delete to authenticated using (author_id = auth.uid());

create policy "read likes" on public.post_likes
  for select to authenticated using (true);
create policy "manage own likes" on public.post_likes
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
