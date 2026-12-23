-- Step 2: real accounts.
-- Supabase keeps the login (phone number and one-time codes) in its own private table, auth.users.
-- The phone number is deliberately not copied here, so nothing in this file can leak it.
-- A person can have a shop, a worker profile, or both.

create table public.businesses (
  id uuid primary key references auth.users (id) on delete cascade,
  shop_name text not null check (char_length(shop_name) between 1 and 40),
  address text not null check (char_length(address) between 1 and 200),
  hourly_rate integer not null check (hourly_rate between 80 and 600),
  created_at timestamptz not null default now()
);

create table public.workers (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  date_of_birth date not null,
  created_at timestamptz not null default now()
);

-- "Tailor", "tailoring" and "TAILORING " all become "tailor", so they count as one skill.
create function public.skill_key(skill text) returns text
language sql immutable set search_path = ''
as $$
  select regexp_replace(
    regexp_replace(lower(skill), '[[:space:][:punct:]]', '', 'g'),
    '^(.{3,}?)(ing|ers|er|s)$', '\1')
$$;

create table public.skills (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 22),
  key text generated always as (public.skill_key(name)) stored unique check (key <> ''),
  is_custom boolean not null default true
);

create table public.worker_skills (
  worker_id uuid not null references public.workers (id) on delete cascade,
  skill_id bigint not null references public.skills (id),
  position integer not null,
  primary key (worker_id, skill_id)
);
create index worker_skills_skill on public.worker_skills (skill_id);

insert into public.skills (name, is_custom)
select unnest(array[
  'Shop helper', 'Tailoring', 'Painting', 'Wiring', 'Cooking', 'Mehendi', 'Packing', 'Photos', 'Cleaning',
  'Tutoring', 'Gardening', 'DJ', 'Data entry', 'Pet care', 'Plumbing', 'Haircuts', 'Baking', 'Delivery',
  'Event setup', 'Billing', 'Moving', 'Video editing']), false;

-- Who can see what. Everyone sees only their own rows. Nobody can write to a table directly:
-- all changes go through the functions below, which check them first.
alter table public.businesses enable row level security;
alter table public.workers enable row level security;
alter table public.skills enable row level security;
alter table public.worker_skills enable row level security;

revoke all on public.businesses, public.workers, public.skills, public.worker_skills from anon, authenticated;
grant select on public.businesses, public.workers, public.skills, public.worker_skills to authenticated;

create policy "own shop" on public.businesses for select to authenticated using (id = (select auth.uid()));
create policy "own worker profile" on public.workers for select to authenticated using (id = (select auth.uid()));
create policy "own skill list" on public.worker_skills for select to authenticated using (worker_id = (select auth.uid()));
create policy "standard skills and own skills" on public.skills for select to authenticated
  using (not is_custom or id in (select skill_id from public.worker_skills where worker_id = (select auth.uid())));

-- Everything the app needs when it opens. Runs with the user's own permissions.
create function public.my_account() returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'shop', (select jsonb_build_object('name', b.shop_name, 'address', b.address, 'rate', b.hourly_rate)
             from public.businesses b where b.id = auth.uid()),
    'worker', (select jsonb_build_object('name', w.name, 'dob', w.date_of_birth, 'skills', coalesce(
                 (select jsonb_agg(s.name order by ws.position)
                  from public.worker_skills ws join public.skills s on s.id = ws.skill_id
                  where ws.worker_id = w.id), '[]'::jsonb))
               from public.workers w where w.id = auth.uid()))
$$;

create function public.save_shop(shop_name text, address text, hourly_rate integer) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in'; end if;
  insert into public.businesses as b (id, shop_name, address, hourly_rate)
  values (me, btrim(save_shop.shop_name), btrim(save_shop.address), save_shop.hourly_rate)
  on conflict (id) do update
    set shop_name = excluded.shop_name, address = excluded.address, hourly_rate = excluded.hourly_rate;
  return public.my_account();
end $$;

create function public.save_worker(name text, date_of_birth date, skills text[]) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  years integer := extract(year from age((now() at time zone 'Asia/Kolkata')::date, save_worker.date_of_birth));
begin
  if me is null then raise exception 'not_signed_in'; end if;
  -- The 18-or-over rule. The form checks too, but this is the check that counts.
  if years is null or years > 100 then raise exception 'bad_date_of_birth'; end if;
  if years < 18 then raise exception 'under_18'; end if;
  if coalesce(cardinality(save_worker.skills), 0) not between 1 and 20 then raise exception 'bad_skills'; end if;

  insert into public.workers as w (id, name, date_of_birth)
  values (me, btrim(save_worker.name), save_worker.date_of_birth)
  on conflict (id) do update set name = excluded.name, date_of_birth = excluded.date_of_birth;

  insert into public.skills (name)
  select btrim(s) from unnest(save_worker.skills) s
  on conflict (key) do nothing;

  delete from public.worker_skills where worker_id = me;
  insert into public.worker_skills (worker_id, skill_id, position)
  select me, k.id, min(s.n)
  from unnest(save_worker.skills) with ordinality s (name, n)
  join public.skills k on k.key = public.skill_key(s.name)
  group by k.id;
  return public.my_account();
end $$;

revoke execute on function public.skill_key(text), public.my_account(), public.save_shop(text, text, integer),
  public.save_worker(text, date, text[]) from public, anon, authenticated;
grant execute on function public.my_account(), public.save_shop(text, text, integer),
  public.save_worker(text, date, text[]) to authenticated;
