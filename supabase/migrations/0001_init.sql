create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 24),
  display_name text,
  school text,
  grade smallint check (grade between 6 and 12),
  icon text,
  cover_url text,
  created_at timestamptz not null default now()
);

create table public.profile_blocks (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('text','heading','todo','image','gallery','notes','answers','resources','tags','goals','embed','table')),
  content jsonb not null default '{}'::jsonb,
  position integer not null default 0,
  visibility text not null default 'public' check (visibility in ('public','school','private')),
  created_at timestamptz not null default now()
);

create index on public.profile_blocks (profile_id, position);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  bd date := (new.raw_user_meta_data->>'birthdate')::date;
begin
  if bd is null or age(bd) < interval '13 years' then
    raise exception 'Users must be at least 13';
  end if;
  insert into public.profiles (id, username)
  values (new.id, new.raw_user_meta_data->>'username');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.profile_blocks enable row level security;

create policy "profiles readable by signed-in users" on public.profiles
  for select to authenticated using (true);
create policy "users update own profile" on public.profiles
  for update to authenticated using (auth.uid() = id);

create policy "public blocks readable" on public.profile_blocks
  for select to authenticated using (visibility = 'public' or profile_id = auth.uid());
create policy "users manage own blocks" on public.profile_blocks
  for all to authenticated using (profile_id = auth.uid()) with check (profile_id = auth.uid());
