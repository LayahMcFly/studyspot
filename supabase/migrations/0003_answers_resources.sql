create table public.answers (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 10000),
  is_accepted boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.answers (post_id, created_at);

create table public.saves (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (post_id, user_id)
);

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('link','video','pdf')),
  title text not null check (char_length(title) between 1 and 140),
  url text,
  storage_path text,
  created_at timestamptz not null default now(),
  check ((kind = 'pdf' and storage_path is not null) or (kind <> 'pdf' and url ~ '^https?://'))
);
create index on public.resources (post_id);

alter table public.answers enable row level security;
alter table public.saves enable row level security;
alter table public.resources enable row level security;

create policy "read answers of visible posts" on public.answers
  for select to authenticated using (exists (select 1 from public.posts p where p.id = post_id));
create policy "insert own answers" on public.answers
  for insert to authenticated with check (author_id = auth.uid() and is_accepted = false and exists (select 1 from public.posts p where p.id = post_id));
create policy "edit own answers" on public.answers
  for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid() and is_accepted = false);
create policy "delete own answers" on public.answers
  for delete to authenticated using (author_id = auth.uid());

create policy "manage own saves" on public.saves
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "read resources of visible posts" on public.resources
  for select to authenticated using (exists (select 1 from public.posts p where p.id = post_id));
create policy "add resources to own posts" on public.resources
  for insert to authenticated with check (owner_id = auth.uid() and exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()));
create policy "delete own resources" on public.resources
  for delete to authenticated using (owner_id = auth.uid());

create or replace function public.accept_answer(answer_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  select a.post_id into pid from public.answers a
    join public.posts p on p.id = a.post_id
    where a.id = answer_id and p.author_id = auth.uid() and p.type = 'question';
  if pid is null then
    raise exception 'Only the question author can accept an answer';
  end if;
  update public.answers set is_accepted = false where post_id = pid;
  update public.answers set is_accepted = true where id = answer_id;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pdfs', 'pdfs', false, 20971520, array['application/pdf'])
on conflict (id) do nothing;

create policy "upload own pdfs" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'pdfs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "read pdfs when signed in" on storage.objects
  for select to authenticated using (bucket_id = 'pdfs');
create policy "delete own pdfs" on storage.objects
  for delete to authenticated using (bucket_id = 'pdfs' and (storage.foldername(name))[1] = auth.uid()::text);
