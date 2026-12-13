-- SMUCT CP Community: core schema
create type public.member_role as enum ('member','mentor','admin');
create type public.member_status as enum ('pending','approved','rejected','suspended');
create type public.judge as enum ('codeforces','atcoder','codechef','leetcode','vjudge');
create type public.handle_status as enum ('unverified','pending','verified','failed','manual_review');
create type public.post_status as enum ('draft','pending','published','rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  full_name text not null default '' check (char_length(full_name) <= 80),
  avatar_url text,
  bio text not null default '' check (char_length(bio) <= 500),
  student_id text check (char_length(student_id) <= 32),
  batch text check (char_length(batch) <= 16),
  section text check (char_length(section) <= 8),
  department text check (department in ('CSE','CSIT','Other')),
  social jsonb not null default '{}'::jsonb,
  role public.member_role not null default 'member',
  status public.member_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profile_private (
  id uuid primary key references public.profiles(id) on delete cascade,
  phone text check (char_length(phone) <= 24),
  updated_at timestamptz not null default now()
);

create table public.admin_emails (email text primary key);
insert into public.admin_emails(email) values ('sakhor@smuct.ac.bd'), ('anik.232071071@smuct.ac.bd');

create table public.judge_accounts (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  judge public.judge not null,
  handle text not null check (handle ~ '^[A-Za-z0-9_.\-]{2,40}$'),
  status public.handle_status not null default 'unverified',
  challenge text,
  challenge_issued_at timestamptz,
  verified_at timestamptz,
  note text,
  rating int,
  max_rating int,
  rank text,
  solved_total int,
  solved_30d int,
  last_synced_at timestamptz,
  sync_error text,
  created_at timestamptz not null default now(),
  unique (profile_id, judge)
);
create unique index judge_accounts_verified_handle on public.judge_accounts (judge, lower(handle)) where status = 'verified';
create index judge_accounts_sync on public.judge_accounts (last_synced_at nulls first) where status = 'verified';

create table public.rating_history (
  id bigint generated always as identity primary key,
  account_id bigint not null references public.judge_accounts(id) on delete cascade,
  contest text not null,
  rating int not null,
  at timestamptz not null,
  unique (account_id, at)
);

create table public.club_contests (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 2 and 140),
  platform text not null default 'other' check (platform in ('codeforces','vjudge','other')),
  external_id text,
  url text,
  held_on date not null default current_date,
  participants int not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (platform, external_id)
);

create table public.club_contest_results (
  id bigint generated always as identity primary key,
  contest_id bigint not null references public.club_contests(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  handle text not null,
  rank int not null,
  solved int not null default 0,
  penalty int not null default 0,
  points numeric(6,2) not null default 0,
  unique (contest_id, handle)
);
create index club_results_profile on public.club_contest_results (profile_id);

create table public.contests_calendar (
  id text primary key,
  platform text not null,
  name text not null,
  url text,
  start_at timestamptz not null,
  duration_seconds int,
  source text not null default 'auto' check (source in ('auto','manual')),
  location text,
  note text,
  created_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index contests_calendar_start on public.contests_calendar (start_at);

create table public.posts (
  id bigint generated always as identity primary key,
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 140),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,120}$'),
  excerpt text not null default '' check (char_length(excerpt) <= 300),
  body text not null default '' check (char_length(body) <= 60000),
  kind text not null default 'blog' check (kind in ('blog','editorial')),
  tags text[] not null default '{}',
  status public.post_status not null default 'draft',
  review_note text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_published on public.posts (published_at desc) where status = 'published';

create table public.events (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 3 and 140),
  description text not null default '',
  kind text not null default 'session' check (kind in ('workshop','contest','session','meetup','other')),
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text,
  cover_url text,
  registration_url text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.announcements (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 3 and 140),
  body text not null default '',
  pinned boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.achievements (
  id bigint generated always as identity primary key,
  title text not null,
  contest text not null,
  year int not null check (year between 2000 and 2100),
  result text not null default '',
  team_name text,
  members text[] not null default '{}',
  description text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.site_settings(key, value) values
('score_weights', '{"codeforces":40,"others":20,"solved":25,"club":15}'),
('about', jsonb_build_object(
  'intro', 'SMUCT Competitive Programming Community is the problem-solving club of the Department of CSE & CSIT at Shanto-Mariam University of Creative Technology. [Placeholder: replace with your own description from the admin panel.]',
  'mission', '[Placeholder: what the club does each semester — weekly practice contests, topic classes, ICPC team selection.]',
  'facebook', '',
  'email', '',
  'committee', jsonb_build_array(
     jsonb_build_object('name','[Name]','role','President'),
     jsonb_build_object('name','[Name]','role','General Secretary'),
     jsonb_build_object('name','[Name]','role','Training Lead')
  )));

-- ===== Helper functions =====
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and status = 'approved');
$$;

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'approved');
$$;

-- ===== New user / confirmation triggers =====
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  uname text := lower(regexp_replace(coalesce(nullif(m->>'username',''), split_part(new.email, '@', 1)), '[^a-zA-Z0-9_]', '', 'g'));
  is_adm boolean := exists (select 1 from public.admin_emails a where a.email = lower(new.email));
  confirmed boolean := new.email_confirmed_at is not null;
begin
  if char_length(uname) < 3 then uname := uname || substr(md5(new.id::text), 1, 6); end if;
  uname := left(uname, 24);
  while exists (select 1 from public.profiles where username = uname) loop
    uname := left(uname, 18) || substr(md5(random()::text), 1, 6);
  end loop;
  insert into public.profiles (id, username, full_name, student_id, batch, section, department, role, status)
  values (
    new.id, uname,
    left(coalesce(m->>'full_name', ''), 80),
    nullif(left(coalesce(m->>'student_id', ''), 32), ''),
    nullif(left(coalesce(m->>'batch', ''), 16), ''),
    nullif(left(coalesce(m->>'section', ''), 8), ''),
    case when m->>'department' in ('CSE','CSIT','Other') then m->>'department' end,
    case when is_adm and confirmed then 'admin'::public.member_role else 'member'::public.member_role end,
    case when confirmed and (is_adm or lower(new.email) like '%@smuct.ac.bd') then 'approved'::public.member_status else 'pending'::public.member_status end
  );
  insert into public.profile_private (id, phone) values (new.id, nullif(left(coalesce(m->>'phone', ''), 24), ''));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.handle_user_confirmed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    if exists (select 1 from public.admin_emails a where a.email = lower(new.email)) then
      update public.profiles set role = 'admin', status = 'approved' where id = new.id;
    elsif lower(new.email) like '%@smuct.ac.bd' then
      update public.profiles set status = 'approved' where id = new.id and status = 'pending';
    end if;
  end if;
  return new;
end $$;

create trigger on_auth_user_confirmed after update of email_confirmed_at on auth.users
for each row execute function public.handle_user_confirmed();

-- Members cannot change their own role or status
create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.status := old.status;
  end if;
  new.id := old.id;
  new.updated_at := now();
  return new;
end $$;
create trigger protect_profile before update on public.profiles
for each row execute function public.protect_profile();

-- Changing a handle resets its verification and stats
create or replace function public.reset_judge_account() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if lower(new.handle) is distinct from lower(old.handle) then
    new.status := 'unverified'; new.challenge := null; new.challenge_issued_at := null; new.verified_at := null;
    new.rating := null; new.max_rating := null; new.rank := null; new.solved_total := null; new.solved_30d := null;
    new.last_synced_at := null; new.sync_error := null; new.note := null;
    delete from public.rating_history where account_id = old.id;
  end if;
  return new;
end $$;
create trigger reset_judge_account before update on public.judge_accounts
for each row execute function public.reset_judge_account();

-- Post review rules: members write, admins publish
create or replace function public.guard_post() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if public.is_admin() then
    if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
  else
    if tg_op = 'UPDATE' then
      new.author_id := old.author_id;
      new.review_note := old.review_note;
      new.published_at := old.published_at;
    else
      new.review_note := null;
      new.published_at := null;
    end if;
    if new.status not in ('draft','pending') then new.status := 'pending'; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger guard_post before insert or update on public.posts
for each row execute function public.guard_post();

-- ===== Row level security =====
alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.admin_emails enable row level security;
alter table public.judge_accounts enable row level security;
alter table public.rating_history enable row level security;
alter table public.club_contests enable row level security;
alter table public.club_contest_results enable row level security;
alter table public.contests_calendar enable row level security;
alter table public.posts enable row level security;
alter table public.events enable row level security;
alter table public.announcements enable row level security;
alter table public.achievements enable row level security;
alter table public.site_settings enable row level security;

create policy "profiles readable" on public.profiles for select
  using (status = 'approved' or id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles self or admin update" on public.profiles for update
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles admin delete" on public.profiles for delete using ((select public.is_admin()));

create policy "private self or admin read" on public.profile_private for select
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "private self insert" on public.profile_private for insert with check (id = (select auth.uid()));
create policy "private self update" on public.profile_private for update
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "accounts readable" on public.judge_accounts for select
  using (profile_id = (select auth.uid()) or (select public.is_admin())
         or exists (select 1 from public.profiles p where p.id = profile_id and p.status = 'approved'));
create policy "accounts self insert" on public.judge_accounts for insert with check (profile_id = (select auth.uid()));
create policy "accounts self update" on public.judge_accounts for update
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
create policy "accounts self or admin delete" on public.judge_accounts for delete
  using (profile_id = (select auth.uid()) or (select public.is_admin()));
revoke insert, update on public.judge_accounts from anon, authenticated;
grant insert (profile_id, judge, handle) on public.judge_accounts to authenticated;
grant update (handle) on public.judge_accounts to authenticated;

create policy "history readable" on public.rating_history for select using (true);

create policy "club contests readable" on public.club_contests for select using (true);
create policy "club contests admin write" on public.club_contests for all
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "club results readable" on public.club_contest_results for select using (true);
create policy "club results admin write" on public.club_contest_results for all
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "calendar readable" on public.contests_calendar for select using (true);
create policy "calendar admin write" on public.contests_calendar for all
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "posts readable" on public.posts for select
  using (status = 'published' or author_id = (select auth.uid()) or (select public.is_admin()));
create policy "posts member insert" on public.posts for insert
  with check (author_id = (select auth.uid()) and (select public.is_member()));
create policy "posts author or admin update" on public.posts for update
  using (author_id = (select auth.uid()) or (select public.is_admin()))
  with check (author_id = (select auth.uid()) or (select public.is_admin()));
create policy "posts author or admin delete" on public.posts for delete
  using (author_id = (select auth.uid()) or (select public.is_admin()));

create policy "events readable" on public.events for select using (true);
create policy "events admin write" on public.events for all
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "announcements readable" on public.announcements for select using (true);
create policy "announcements admin write" on public.announcements for all
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "achievements readable" on public.achievements for select using (true);
create policy "achievements admin write" on public.achievements for all
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "settings readable" on public.site_settings for select using (true);
create policy "settings admin write" on public.site_settings for all
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ===== Leaderboard =====
create or replace function public.leaderboard()
returns table (
  id uuid, username text, full_name text, avatar_url text, batch text, section text, department text,
  cf_handle text, cf_rating int, cf_max int, cf_rank text,
  ac_rating int, cc_rating int, lc_rating int,
  solved_30d int, club_points numeric, score numeric
)
language sql stable security definer set search_path = '' as $$
with w as (
  select coalesce((v->>'codeforces')::numeric, 40) cf, coalesce((v->>'others')::numeric, 20) oth,
         coalesce((v->>'solved')::numeric, 25) sol, coalesce((v->>'club')::numeric, 15) club
  from (select coalesce((select value from public.site_settings where key = 'score_weights'), '{}'::jsonb) v) s
),
acc as (
  select p.id, p.username, p.full_name, p.avatar_url, p.batch, p.section, p.department,
    max(j.handle) filter (where j.judge = 'codeforces') cf_handle,
    max(j.rating) filter (where j.judge = 'codeforces') cf_rating,
    max(j.max_rating) filter (where j.judge = 'codeforces') cf_max,
    max(j.rank) filter (where j.judge = 'codeforces') cf_rank,
    max(j.rating) filter (where j.judge = 'atcoder') ac_rating,
    max(j.rating) filter (where j.judge = 'codechef') cc_rating,
    max(j.rating) filter (where j.judge = 'leetcode') lc_rating,
    coalesce(sum(j.solved_30d), 0)::int solved_30d
  from public.profiles p
  left join public.judge_accounts j on j.profile_id = p.id and j.status = 'verified'
  where p.status = 'approved'
  group by p.id
),
club as (
  select r.profile_id, sum(r.points) pts
  from public.club_contest_results r join public.club_contests c on c.id = r.contest_id
  where r.profile_id is not null and c.held_on > current_date - 365
  group by r.profile_id
),
b as (select a.*, coalesce(c.pts, 0)::numeric club_points from acc a left join club c on c.profile_id = a.id),
mx as (
  select nullif(max(cf_rating), 0)::numeric mcf, nullif(max(ac_rating), 0)::numeric mac,
         nullif(max(cc_rating), 0)::numeric mcc, nullif(max(lc_rating), 0)::numeric mlc,
         nullif(max(solved_30d), 0)::numeric msol, nullif(max(club_points), 0)::numeric mclub
  from b
)
select b.id, b.username, b.full_name, b.avatar_url, b.batch, b.section, b.department,
  b.cf_handle, b.cf_rating, b.cf_max, b.cf_rank, b.ac_rating, b.cc_rating, b.lc_rating,
  b.solved_30d, b.club_points,
  round((
      w.cf * coalesce(greatest(b.cf_rating, 0) / mx.mcf, 0)
    + w.oth * coalesce((coalesce(greatest(b.ac_rating, 0) / mx.mac, 0) + coalesce(greatest(b.cc_rating, 0) / mx.mcc, 0) + coalesce(greatest(b.lc_rating, 0) / mx.mlc, 0))
        / nullif((b.ac_rating is not null)::int + (b.cc_rating is not null)::int + (b.lc_rating is not null)::int, 0), 0)
    + w.sol * coalesce(b.solved_30d / mx.msol, 0)
    + w.club * coalesce(b.club_points / mx.mclub, 0)
  ) * 100 / nullif(w.cf + w.oth + w.sol + w.club, 0), 1) as score
from b cross join w cross join mx
order by score desc nulls last, b.cf_rating desc nulls last, b.username;
$$;
grant execute on function public.leaderboard() to anon, authenticated;

-- ===== Admin RPCs =====
create or replace function public.admin_members()
returns table (id uuid, username text, full_name text, email text, phone text, student_id text, batch text, section text,
  department text, role public.member_role, status public.member_status, created_at timestamptz, email_confirmed boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only admins can list members'; end if;
  return query
    select p.id, p.username, p.full_name, u.email::text, pp.phone, p.student_id, p.batch, p.section, p.department,
           p.role, p.status, p.created_at, u.email_confirmed_at is not null
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.profile_private pp on pp.id = p.id
    order by (p.status = 'pending') desc, p.created_at desc;
end $$;
grant execute on function public.admin_members() to authenticated;

create or replace function public.admin_set_handle_status(p_id bigint, p_status public.handle_status, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only admins can change verification'; end if;
  update public.judge_accounts
     set status = p_status, note = p_note,
         verified_at = case when p_status = 'verified' then now() else null end,
         last_synced_at = case when p_status = 'verified' then null else last_synced_at end
   where id = p_id;
end $$;
grant execute on function public.admin_set_handle_status(bigint, public.handle_status, text) to authenticated;

create or replace function public.admin_import_results(p_contest jsonb, p_rows jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  cid bigint;
  n int := jsonb_array_length(coalesce(p_rows, '[]'::jsonb));
  plat text := coalesce(nullif(p_contest->>'platform', ''), 'other');
begin
  if not (public.is_admin() or coalesce(auth.role(), '') = 'service_role') then
    raise exception 'Only admins can import results';
  end if;
  if n = 0 then raise exception 'No result rows to import'; end if;
  insert into public.club_contests (title, platform, external_id, url, held_on, participants, created_by)
  values (p_contest->>'title', plat, nullif(p_contest->>'external_id', ''), nullif(p_contest->>'url', ''),
          coalesce(nullif(p_contest->>'held_on', '')::date, current_date), n, auth.uid())
  on conflict (platform, external_id) do update
    set title = excluded.title, url = excluded.url, held_on = excluded.held_on, participants = excluded.participants
  returning id into cid;
  delete from public.club_contest_results where contest_id = cid;
  insert into public.club_contest_results (contest_id, profile_id, handle, rank, solved, penalty, points)
  select cid,
    coalesce(
      (select ja.profile_id from public.judge_accounts ja
        where ja.status = 'verified' and lower(ja.handle) = lower(r->>'handle')
          and (plat = 'other' or ja.judge::text = plat)
        limit 1),
      (select p.id from public.profiles p where p.username = lower(r->>'handle') limit 1)),
    r->>'handle',
    (r->>'rank')::int,
    coalesce((r->>'solved')::int, 0),
    coalesce((r->>'penalty')::int, 0),
    case when coalesce((r->>'solved')::int, 0) > 0
         then round(100.0 * (n - (r->>'rank')::int + 1) / n, 2) else 0 end
  from jsonb_array_elements(p_rows) r
  where coalesce(r->>'handle', '') <> ''
  on conflict (contest_id, handle) do nothing;
  return cid;
end $$;
grant execute on function public.admin_import_results(jsonb, jsonb) to authenticated, service_role;

-- ===== Storage =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 2097152, array['image/png','image/jpeg','image/webp']),
  ('media', 'media', true, 5242880, array['image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do nothing;

create policy "avatar owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatar owner update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatar owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "media member insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_member()));
create policy "media owner or admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
