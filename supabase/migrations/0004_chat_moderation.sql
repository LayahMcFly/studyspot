alter table public.profiles add column is_moderator boolean not null default false;

create or replace function public.protect_moderator_flag() returns trigger
language plpgsql as $$
begin
  if new.is_moderator is distinct from old.is_moderator and auth.uid() is not null then
    raise exception 'Not allowed to change moderator status';
  end if;
  return new;
end $$;
create trigger protect_moderator_flag before update on public.profiles
  for each row execute function public.protect_moderator_flag();

create or replace function public.is_moderator() returns boolean
language sql security definer stable set search_path = public as $$
  select coalesce((select is_moderator from public.profiles where id = auth.uid()), false)
$$;

create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.blocks enable row level security;
create policy "manage own blocks" on public.blocks
  for all to authenticated using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (conversation_id, user_id)
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on public.messages (conversation_id, created_at);

create or replace function public.is_member(cid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.conversation_members where conversation_id = cid and user_id = auth.uid())
$$;

create or replace function public.can_send(cid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select public.is_member(cid) and not exists (
    select 1 from public.blocks b
    join public.conversation_members m on m.conversation_id = cid
    where (b.blocker_id = auth.uid() and b.blocked_id = m.user_id)
       or (b.blocked_id = auth.uid() and b.blocker_id = m.user_id)
  )
$$;

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

create policy "members read conversations" on public.conversations
  for select to authenticated using (public.is_member(id));
create policy "members read members" on public.conversation_members
  for select to authenticated using (public.is_member(conversation_id));
create policy "members read messages" on public.messages
  for select to authenticated using (public.is_member(conversation_id));
create policy "members send messages" on public.messages
  for insert to authenticated with check (sender_id = auth.uid() and public.can_send(conversation_id));

create or replace function public.start_dm(other uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); cid uuid;
begin
  if me is null or other is null or other = me then raise exception 'Invalid chat partner'; end if;
  if exists (select 1 from public.blocks where (blocker_id = me and blocked_id = other) or (blocker_id = other and blocked_id = me)) then
    raise exception 'You cannot message this user';
  end if;
  select c.id into cid from public.conversations c
    where exists (select 1 from public.conversation_members where conversation_id = c.id and user_id = me)
      and exists (select 1 from public.conversation_members where conversation_id = c.id and user_id = other)
      and (select count(*) from public.conversation_members where conversation_id = c.id) = 2
    limit 1;
  if cid is null then
    insert into public.conversations (created_by) values (me) returning id into cid;
    insert into public.conversation_members (conversation_id, user_id) values (cid, me), (cid, other);
  end if;
  return cid;
end $$;

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post','answer','message','profile')),
  target_id uuid not null,
  reason text not null check (reason in ('spam','harassment','inappropriate','cheating','other')),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','resolved')),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create policy "file reports" on public.reports
  for insert to authenticated with check (reporter_id = auth.uid());
create policy "read own or moderator" on public.reports
  for select to authenticated using (reporter_id = auth.uid() or public.is_moderator());
create policy "moderators resolve" on public.reports
  for update to authenticated using (public.is_moderator()) with check (public.is_moderator());

create or replace function public.rate_limit() returns trigger
language plpgsql as $$
declare n int;
begin
  execute format('select count(*) from %I.%I where %I = $1 and created_at > now() - interval ''1 minute''', TG_TABLE_SCHEMA, TG_TABLE_NAME, TG_ARGV[0])
    into n using (to_jsonb(new) ->> TG_ARGV[0])::uuid;
  if n >= TG_ARGV[1]::int then
    raise exception 'Slow down! Please wait a moment before posting again.';
  end if;
  return new;
end $$;

create trigger rate_limit_messages before insert on public.messages for each row execute function public.rate_limit('sender_id', '20');
create trigger rate_limit_posts before insert on public.posts for each row execute function public.rate_limit('author_id', '5');
create trigger rate_limit_answers before insert on public.answers for each row execute function public.rate_limit('author_id', '10');
create trigger rate_limit_reports before insert on public.reports for each row execute function public.rate_limit('reporter_id', '10');

alter publication supabase_realtime add table public.messages;
