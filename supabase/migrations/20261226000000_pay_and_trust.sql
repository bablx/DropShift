-- Step 5: where to pay a worker, ratings, past jobs, reports and blocking. The app still never touches the money.

alter table public.workers add column upi_id text
  check (upi_id ~ '^[A-Za-z0-9._-]{2,100}@[A-Za-z][A-Za-z0-9]{1,40}$');

create table public.ratings (
  job_id uuid not null references public.jobs (id) on delete cascade,
  from_id uuid not null,
  to_id uuid not null,
  score integer not null check (score between 1 and 3), -- not great, good, amazing
  created_at timestamptz not null default now(),
  primary key (job_id, from_id)
);
create index ratings_to on public.ratings (to_id);

-- Read these in the Supabase Table Editor. Nobody can read them from the app.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.jobs (id) on delete set null,
  from_id uuid not null,
  about_id uuid not null,
  reason text not null check (char_length(reason) between 1 and 60),
  job_status text not null,
  created_at timestamptz not null default now()
);
create table public.blocks (
  from_id uuid not null,
  about_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (from_id, about_id)
);
alter table public.ratings enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;
revoke all on public.ratings, public.reports, public.blocks from anon, authenticated;

-- A block works both ways, whoever made it.
create function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (select 1 from public.blocks where (from_id = a and about_id = b) or (from_id = b and about_id = a))
$$;

-- Once the owner says they have paid, they can hire again without waiting for the worker's answer.
drop index public.one_job_per_shop;
create unique index one_job_per_shop on public.jobs (business_id) where status in ('open', 'accepted', 'arrived', 'working', 'finished');

-- The last line of defence: blocked people can never be matched, whichever way it happens.
create function public.refuse_blocked_job() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.status = 'accepted' and old.status = 'open' and public.is_blocked(new.business_id, new.worker_id) then raise exception 'job_gone'; end if;
  return new;
end $$;
create trigger refuse_blocked before update on public.jobs for each row execute function public.refuse_blocked_job();
create function public.refuse_blocked_offer() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if public.is_blocked((select business_id from public.jobs where id = new.job_id), new.worker_id) then raise exception 'not_free'; end if;
  return new;
end $$;
create trigger refuse_blocked before insert on public.offers for each row execute function public.refuse_blocked_offer();

-- As before, plus how shops rated them.
create or replace function public.person(p_worker uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'id', w.id, 'name', w.name,
    'age', extract(year from age((now() at time zone 'Asia/Kolkata')::date, w.date_of_birth))::integer,
    'shifts', (select count(*) from public.jobs j where j.worker_id = w.id and j.status = 'paid'),
    'rated', (select count(*) from public.ratings r where r.to_id = w.id and r.from_id <> w.id
              and exists (select 1 from public.jobs j where j.id = r.job_id and j.worker_id = w.id)),
    'good', (select count(*) from public.ratings r where r.to_id = w.id and r.score >= 2
             and exists (select 1 from public.jobs j where j.id = r.job_id and j.worker_id = w.id)),
    'skills', (select coalesce(jsonb_agg(s.name order by ws.position), '[]'::jsonb)
               from public.worker_skills ws join public.skills s on s.id = ws.skill_id where ws.worker_id = w.id))
  from public.workers w where w.id = p_worker
$$;

-- As before, but skips blocked people.
create or replace function public.advance_job(p_job uuid) returns void
language plpgsql set search_path = ''
as $$
declare
  j public.jobs;
  next_id uuid;
begin
  select * into j from public.jobs where id = p_job for update;
  if j.status is distinct from 'open' then return; end if;
  update public.offers set status = 'expired' where job_id = j.id and status = 'pending' and expires_at <= now();
  if exists (select 1 from public.offers where job_id = j.id and status = 'pending') then return; end if;
  if j.mode = 'pick' or j.created_at < now() - interval '2 hours' then
    update public.jobs set status = 'failed' where id = j.id;
    return;
  end if;
  select f.id into next_id
  from public.free_workers(j.lat, j.lng) f
  join public.worker_skills ws on ws.worker_id = f.id and ws.skill_id = j.skill_id
  where f.id <> j.business_id and not public.is_blocked(j.business_id, f.id)
    and not exists (select 1 from public.offers o where o.job_id = j.id and o.worker_id = f.id)
    and not exists (select 1 from public.offers o where o.worker_id = f.id and o.status = 'pending' and o.expires_at > now())
  order by f.km, f.id limit 1;
  if next_id is null then return; end if; -- it stays on the map for anyone nearby to take
  update public.offers set status = 'expired' where worker_id = next_id and status = 'pending' and expires_at <= now();
  insert into public.offers (job_id, worker_id) values (j.id, next_id) on conflict do nothing;
end $$;

create or replace function public.nearby_workers(p_lat double precision, p_lng double precision) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.businesses where id = auth.uid()) then raise exception 'no_shop'; end if;
  return (select coalesce(jsonb_agg(public.person(f.id) || jsonb_build_object('km', f.km) order by f.km, f.id), '[]'::jsonb)
          from public.free_workers(p_lat, p_lng) f where f.id <> auth.uid() and not public.is_blocked(auth.uid(), f.id));
end $$;

-- As in step 4, plus where to pay, ratings and the days worked.
create or replace function public.my_state(p_live boolean default null, p_lat double precision default null, p_lng double precision default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  s jsonb := public.base_state(p_live, p_lat, p_lng);
  j public.jobs;
begin
  if s -> 'owner' ->> 'id' is not null then
    select * into j from public.jobs where id = (s -> 'owner' ->> 'id')::uuid and business_id = me;
    s := jsonb_set(s, '{owner}', (s -> 'owner') || jsonb_build_object('lat', j.lat, 'lng', j.lng,
      'walk', case when j.status = 'accepted' and j.walk_at > now() - interval '15 minutes'
              then jsonb_build_object('lat', j.walk_lat, 'lng', j.walk_lng, 'at', j.walk_at) end,
      -- Where to pay is shown only when there is something to pay.
      'upi', case when j.status in ('finished', 'sent') then (select upi_id from public.workers where id = j.worker_id) end,
      'score', (select score from public.ratings where job_id = j.id and from_id = me)));
  end if;
  if s -> 'worker' ->> 'earned' is not null then
    s := jsonb_set(s, '{worker}', (s -> 'worker') || jsonb_build_object(
      'upi', (select upi_id from public.workers where id = me),
      'days', (select coalesce(jsonb_agg(d.day order by d.day desc), '[]'::jsonb) from (
                 select distinct (started_at at time zone 'Asia/Kolkata')::date as day from public.jobs
                 where worker_id = me and status = 'paid' order by 1 desc limit 60) d),
      'score', (select r.score from public.ratings r where r.from_id = me and r.job_id = (s -> 'worker' -> 'shift' ->> 'id')::uuid),
      'gigs', (select coalesce(jsonb_agg(g.gig order by g.n), '[]'::jsonb)
               from jsonb_array_elements(s -> 'worker' -> 'gigs') with ordinality g (gig, n)
               join public.jobs b on b.id = (g.gig ->> 'id')::uuid
               where not public.is_blocked(b.business_id, me))));
  end if;
  return s;
end $$;

create function public.save_upi(p_upi text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  update public.workers set upi_id = nullif(btrim(p_upi), '') where id = auth.uid();
  return public.my_state();
exception when check_violation then raise exception 'bad_upi';
end $$;

-- Each side can rate the other once the money has arrived. Tapping again changes the answer.
create function public.rate_job(p_job uuid, p_score integer) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  j public.jobs;
begin
  select * into j from public.jobs where id = p_job and me in (business_id, worker_id) and status = 'paid';
  if j.id is null then raise exception 'too_late'; end if;
  insert into public.ratings (job_id, from_id, to_id, score)
  values (j.id, me, case when me = j.business_id then j.worker_id else j.business_id end, p_score)
  on conflict (job_id, from_id) do update set score = excluded.score;
  return public.my_state();
end $$;

-- Says something was wrong with a job you were part of, and can also block the other person.
create function public.report_job(p_job uuid, p_reason text, p_block boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  j public.jobs;
  other uuid;
begin
  select * into j from public.jobs where id = p_job and me in (business_id, worker_id);
  other := case when me = j.business_id then j.worker_id else j.business_id end;
  if other is null then raise exception 'job_gone'; end if;
  if (select count(*) from public.reports where from_id = me and created_at > now() - interval '1 day') >= 20 then raise exception 'too_many'; end if;
  insert into public.reports (job_id, from_id, about_id, reason, job_status) values (j.id, me, other, btrim(p_reason), j.status);
  if p_block then insert into public.blocks (from_id, about_id) values (me, other) on conflict do nothing; end if;
  return public.my_state();
end $$;

-- The last 30 finished jobs on each side.
create function public.my_history() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'shop', (select coalesce(jsonb_agg(to_jsonb(x) order by x.at desc), '[]'::jsonb) from (
      select j.id, s.name skill, w.name who, j.total pay, j.hours, j.status, j.finished_at at
      from public.jobs j join public.skills s on s.id = j.skill_id left join public.workers w on w.id = j.worker_id
      where j.business_id = auth.uid() and j.status in ('finished', 'sent', 'paid') order by j.finished_at desc limit 30) x),
    'work', (select coalesce(jsonb_agg(to_jsonb(x) order by x.at desc), '[]'::jsonb) from (
      select j.id, s.name skill, b.shop_name who, j.total pay, j.hours, j.status, j.finished_at at
      from public.jobs j join public.skills s on s.id = j.skill_id join public.businesses b on b.id = j.business_id
      where j.worker_id = auth.uid() and j.status in ('finished', 'sent', 'paid') order by j.finished_at desc limit 30) x))
$$;

revoke execute on function public.is_blocked(uuid, uuid), public.refuse_blocked_job(), public.refuse_blocked_offer(),
  public.save_upi(text), public.rate_job(uuid, integer), public.report_job(uuid, text, boolean), public.my_history()
  from public, anon, authenticated;
grant execute on function public.save_upi(text), public.rate_job(uuid, integer), public.report_job(uuid, text, boolean),
  public.my_history() to authenticated;
