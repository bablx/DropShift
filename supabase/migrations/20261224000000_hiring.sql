-- Step 3: real hiring. The app calls my_state() every few seconds while it is open, and gets back everything
-- it should show. Nobody can read or write these tables directly: only the functions here can.

alter table public.workers
  add column is_live boolean not null default false,
  add column lat double precision check (lat between -90 and 90),
  add column lng double precision check (lng between -180 and 180),
  add column seen_at timestamptz;

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  worker_id uuid references public.workers (id) on delete set null,
  skill_id bigint not null references public.skills (id),
  mode text not null check (mode in ('nearest', 'pick')),
  starts text not null check (starts in ('Right now', 'Tonight', 'Tomorrow')),
  hours integer not null check (hours between 1 and 12),
  hourly_rate integer not null,
  total integer generated always as (hours * hourly_rate) stored,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  status text not null default 'open'
    check (status in ('open', 'accepted', 'arrived', 'working', 'finished', 'sent', 'paid', 'cancelled', 'failed')),
  start_code text,
  km numeric,
  cancelled_by text check (cancelled_by in ('owner', 'worker')),
  owner_done boolean not null default false,  -- the owner has closed this job on their screen
  worker_done boolean not null default false, -- the worker has closed it on theirs
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  paid_at timestamptz,
  cancelled_at timestamptz
);
-- The database itself refuses a second job at the same time, for the shop and for the worker.
create unique index one_job_per_shop on public.jobs (business_id) where status in ('open', 'accepted', 'arrived', 'working', 'finished', 'sent');
create unique index one_job_per_worker on public.jobs (worker_id) where status in ('accepted', 'arrived', 'working');
create index jobs_worker on public.jobs (worker_id);

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  worker_id uuid not null references public.workers (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'expired')),
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default now() + interval '30 seconds'
);
create unique index one_offer_per_job on public.offers (job_id) where status = 'pending';
create unique index one_offer_per_worker on public.offers (worker_id) where status = 'pending';

alter table public.jobs enable row level security;
alter table public.offers enable row level security;
revoke all on public.jobs, public.offers from anon, authenticated;

-- Straight-line distance.
create function public.km_between(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) returns double precision
language sql immutable set search_path = ''
as $$
  select 12742 * asin(least(1, sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2))))
$$;

-- Workers who are live, seen in the last minute, not on a job and within 3 km. Distances use a spot rounded to
-- about 200 metres, so a shop can never work out exactly where someone is.
create function public.free_workers(p_lat double precision, p_lng double precision) returns table (id uuid, km numeric)
language sql stable set search_path = ''
as $$
  select f.id, f.km from (
    select w.id, greatest(0.1, round(public.km_between(p_lat, p_lng, round(w.lat / 0.002) * 0.002, round(w.lng / 0.002) * 0.002)::numeric, 1)) km
    from public.workers w
    where w.is_live and w.seen_at > now() - interval '60 seconds'
      and not exists (select 1 from public.jobs j where j.worker_id = w.id and j.status in ('accepted', 'arrived', 'working'))
  ) f where f.km <= 3
$$;

create function public.person(p_worker uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'id', w.id, 'name', w.name,
    'age', extract(year from age((now() at time zone 'Asia/Kolkata')::date, w.date_of_birth))::integer,
    'shifts', (select count(*) from public.jobs j where j.worker_id = w.id and j.status = 'paid'),
    'skills', (select coalesce(jsonb_agg(s.name order by ws.position), '[]'::jsonb)
               from public.worker_skills ws join public.skills s on s.id = ws.skill_id where ws.worker_id = w.id))
  from public.workers w where w.id = p_worker
$$;

-- "Tomorrow" becomes "Today" once the day has changed.
create function public.start_label(j public.jobs) returns text
language sql stable set search_path = ''
as $$
  select case when j.starts = 'Tomorrow' and (now() at time zone 'Asia/Kolkata')::date > (j.created_at at time zone 'Asia/Kolkata')::date
    then 'Today' else j.starts end
$$;

-- What a worker may see about a job.
create function public.gig(j public.jobs) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object('id', j.id, 'skill', s.name, 'shop', b.shop_name, 'address', b.address, 'pay', j.total,
    'hours', j.hours, 'start', public.start_label(j), 'lat', j.lat, 'lng', j.lng)
  from public.businesses b, public.skills s where b.id = j.business_id and s.id = j.skill_id
$$;

-- Moves an open job along: ends offers that ran out, then asks the next closest person.
create function public.advance_job(p_job uuid) returns void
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
  where f.id <> j.business_id
    and not exists (select 1 from public.offers o where o.job_id = j.id and o.worker_id = f.id)
    and not exists (select 1 from public.offers o where o.worker_id = f.id and o.status = 'pending' and o.expires_at > now())
  order by f.km, f.id limit 1;
  if next_id is null then return; end if; -- it stays on the map for anyone nearby to take
  update public.offers set status = 'expired' where worker_id = next_id and status = 'pending' and expires_at <= now();
  insert into public.offers (job_id, worker_id) values (j.id, next_id) on conflict do nothing;
end $$;

-- Gives an open job to one worker. The caller has already locked the job.
create function public.take_job(p_job uuid, p_worker uuid) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.jobs j set status = 'accepted', worker_id = p_worker, accepted_at = now(),
    start_code = lpad(floor(random() * 10000)::integer::text, 4, '0'),
    km = (select greatest(0.1, round(public.km_between(j.lat, j.lng, w.lat, w.lng)::numeric, 1)) from public.workers w where w.id = p_worker)
  where j.id = p_job and j.status = 'open';
  if not found then raise exception 'job_gone'; end if;
  update public.offers set status = 'declined' where worker_id = p_worker and status = 'pending' and job_id <> p_job;
exception when unique_violation then raise exception 'already_busy';
end $$;

-- Everything one person's app should show right now. It also reports the worker's switch and location.
create function public.my_state(p_live boolean default null, p_lat double precision default null, p_lng double precision default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  w public.workers;
  own public.jobs;
  shift public.jobs;
  owner_part jsonb;
  worker_part jsonb;
begin
  if me is null then raise exception 'not_signed_in'; end if;

  if p_live is not null then
    -- Going off also forgets the last location.
    update public.workers set is_live = p_live and p_lat is not null and p_lng is not null,
      lat = case when p_live then p_lat end, lng = case when p_live then p_lng end,
      seen_at = case when p_live and p_lat is not null then now() end
    where id = me;
  end if;

  select * into own from public.jobs where business_id = me and not owner_done order by created_at desc limit 1;
  if own.status = 'open' then
    perform public.advance_job(own.id);
    select * into own from public.jobs where id = own.id;
  end if;
  if own.id is not null then
    owner_part := jsonb_build_object(
      'id', own.id, 'skill', (select name from public.skills where id = own.skill_id), 'mode', own.mode, 'status', own.status,
      'start', public.start_label(own), 'hours', own.hours, 'rate', own.hourly_rate, 'total', own.total, 'km', own.km,
      'accepted_at', own.accepted_at, 'started_at', own.started_at, 'cancelled_by', own.cancelled_by,
      'asked', (select count(*) from public.offers where job_id = own.id),
      'asking', (select jsonb_build_object('name', x.name, 'expires_at', o.expires_at, 'km', f.km)
                 from public.offers o join public.workers x on x.id = o.worker_id
                 left join public.free_workers(own.lat, own.lng) f on f.id = o.worker_id
                 where o.job_id = own.id and o.status = 'pending'),
      'last', (select jsonb_build_object('name', x.name, 'status', o.status)
               from public.offers o join public.workers x on x.id = o.worker_id
               where o.job_id = own.id and o.status <> 'pending' order by o.created_at desc limit 1),
      'worker', public.person(own.worker_id),
      -- Phone numbers appear only after both sides agreed, and go away when the job is over.
      'phone', case when own.status in ('accepted', 'arrived', 'working', 'finished', 'sent')
               then (select phone from auth.users where id = own.worker_id) end);
  end if;

  select * into w from public.workers where id = me;
  if w.id is not null then
    select * into shift from public.jobs where worker_id = me and not worker_done order by accepted_at desc limit 1;
    worker_part := jsonb_build_object(
      'earned', (select coalesce(sum(total), 0) from public.jobs where worker_id = me and status = 'paid'),
      'done', (select coalesce(jsonb_object_agg(d.name, d.n), '{}'::jsonb) from (
                 select s.name, count(*) n from public.jobs j join public.skills s on s.id = j.skill_id
                 where j.worker_id = me and j.status = 'paid' group by s.name) d),
      'offer', (select public.gig(j) || jsonb_build_object('offer', o.id, 'expires_at', o.expires_at)
                from public.offers o join public.jobs j on j.id = o.job_id
                where o.worker_id = me and o.status = 'pending' and o.expires_at > now() and j.status = 'open'),
      'shift', case when shift.id is not null then public.gig(shift) || jsonb_build_object(
                 'status', shift.status, 'started_at', shift.started_at, 'cancelled_by', shift.cancelled_by,
                 'code', case when shift.status = 'arrived' then shift.start_code end,
                 'phone', case when shift.status in ('accepted', 'arrived', 'working', 'finished', 'sent')
                          then (select phone from auth.users where id = shift.business_id) end) end,
      'gigs', case when w.is_live then (
                select coalesce(jsonb_agg(public.gig(j) order by j.total desc), '[]'::jsonb) from public.jobs j
                where j.status = 'open' and j.mode = 'nearest' and j.business_id <> me
                  and j.created_at > now() - interval '2 hours'
                  and public.km_between(j.lat, j.lng, w.lat, w.lng) <= 3
                  and not exists (select 1 from public.offers f where f.job_id = j.id and f.status = 'pending' and f.expires_at > now())
              ) else '[]'::jsonb end);
  end if;

  return jsonb_build_object('now', now(), 'owner', owner_part, 'worker', worker_part);
end $$;

-- People an owner can swipe through, closest first.
create function public.nearby_workers(p_lat double precision, p_lng double precision) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.businesses where id = auth.uid()) then raise exception 'no_shop'; end if;
  return (select coalesce(jsonb_agg(public.person(f.id) || jsonb_build_object('km', f.km) order by f.km, f.id), '[]'::jsonb)
          from public.free_workers(p_lat, p_lng) f where f.id <> auth.uid());
end $$;

-- Posts a job. With p_worker it asks that one person; without, it asks the closest and moves on.
-- The pay comes from the shop's saved rate, never from the phone.
create function public.create_job(p_skill text, p_starts text, p_hours integer, p_lat double precision, p_lng double precision, p_worker uuid default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  shop public.businesses;
  job uuid;
begin
  select * into shop from public.businesses where id = me for update;
  if shop.id is null then raise exception 'no_shop'; end if;
  if p_lat is null or p_lng is null then raise exception 'no_place'; end if;
  if p_worker is not null and (p_worker = me
    or not exists (select 1 from public.free_workers(p_lat, p_lng) f where f.id = p_worker)
    or exists (select 1 from public.offers where worker_id = p_worker and status = 'pending' and expires_at > now()))
  then raise exception 'not_free'; end if;

  update public.jobs set owner_done = true where business_id = me and status in ('paid', 'cancelled', 'failed');
  insert into public.skills (name) values (btrim(p_skill)) on conflict (key) do nothing;
  begin
    insert into public.jobs (business_id, skill_id, mode, starts, hours, hourly_rate, lat, lng)
    values (me, (select id from public.skills where key = public.skill_key(p_skill)),
      case when p_worker is null then 'nearest' else 'pick' end, p_starts, p_hours, shop.hourly_rate, p_lat, p_lng)
    returning id into job;
  exception when unique_violation then raise exception 'already_hiring';
  end;
  if p_worker is not null then
    update public.offers set status = 'expired' where worker_id = p_worker and status = 'pending' and expires_at <= now();
    begin
      insert into public.offers (job_id, worker_id) values (job, p_worker);
    exception when unique_violation then raise exception 'not_free';
    end;
  end if;
  return public.my_state();
end $$;

-- A worker answers an offer.
create function public.answer_offer(p_offer uuid, p_yes boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  job uuid;
begin
  select job_id into job from public.offers where id = p_offer and worker_id = me;
  perform 1 from public.jobs where id = job for update; -- one at a time from here
  update public.offers set status = case when p_yes then 'accepted' else 'declined' end
  where id = p_offer and worker_id = me and status = 'pending' and expires_at > clock_timestamp();
  if not found then raise exception 'job_gone'; end if;
  if p_yes then perform public.take_job(job, me); else perform public.advance_job(job); end if;
  return public.my_state();
end $$;

-- A worker takes a job from the map. The first one wins.
create function public.claim_job(p_job uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  j public.jobs;
begin
  select * into j from public.jobs where id = p_job for update; -- a second worker waits here, then finds it taken
  if j.id is null or j.status <> 'open' or j.mode <> 'nearest' or j.business_id = me
    or exists (select 1 from public.offers where job_id = j.id and status = 'pending' and expires_at > now() and worker_id <> me)
  then raise exception 'job_gone'; end if;
  if not exists (select 1 from public.free_workers(j.lat, j.lng) f where f.id = me) then raise exception 'go_live_first'; end if;
  update public.offers set status = case when worker_id = me and expires_at > now() then 'accepted' else 'expired' end
  where job_id = j.id and status = 'pending';
  perform public.take_job(j.id, me);
  return public.my_state();
end $$;

-- Every later step of a job. Each side can only do its own steps, in order.
create function public.job_step(p_job uuid, p_step text, p_code text default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  j public.jobs;
  side text;
begin
  select * into j from public.jobs where id = p_job and me in (business_id, worker_id) for update;
  if j.id is null then raise exception 'job_gone'; end if;
  side := case when j.business_id = me then 'owner' else 'worker' end;

  if p_step = 'cancel' and (j.status in ('accepted', 'arrived') or (j.status = 'open' and side = 'owner')) then
    update public.offers set status = 'expired' where job_id = j.id and status = 'pending';
    update public.jobs set status = 'cancelled', cancelled_by = side, cancelled_at = now(),
      owner_done = (side = 'owner'), worker_done = (side = 'worker') where id = j.id;
  elsif p_step = 'arrive' and side = 'worker' and j.status = 'accepted' then
    update public.jobs set status = 'arrived' where id = j.id;
  elsif p_step = 'start' and side = 'owner' and j.status = 'arrived' then -- only the owner can start the shift
    if p_code is distinct from j.start_code then raise exception 'wrong_code'; end if;
    update public.jobs set status = 'working', started_at = now() where id = j.id;
  elsif p_step = 'finish' and j.status = 'working' then
    update public.jobs set status = 'finished', finished_at = now() where id = j.id;
  elsif p_step = 'sent' and side = 'owner' and j.status = 'finished' then
    update public.jobs set status = 'sent' where id = j.id;
  elsif p_step = 'got_money' and side = 'worker' and j.status in ('finished', 'sent') then -- the only way to "paid"
    update public.jobs set status = 'paid', paid_at = now() where id = j.id;
  elsif p_step = 'close' and j.status in ('paid', 'cancelled', 'failed') then
    update public.jobs set owner_done = owner_done or side = 'owner', worker_done = worker_done or side = 'worker' where id = j.id;
  else
    raise exception 'too_late';
  end if;
  return public.my_state();
end $$;

revoke execute on function public.km_between(double precision, double precision, double precision, double precision),
  public.free_workers(double precision, double precision), public.person(uuid), public.start_label(public.jobs), public.gig(public.jobs),
  public.advance_job(uuid), public.take_job(uuid, uuid), public.my_state(boolean, double precision, double precision),
  public.nearby_workers(double precision, double precision), public.create_job(text, text, integer, double precision, double precision, uuid),
  public.answer_offer(uuid, boolean), public.claim_job(uuid), public.job_step(uuid, text, text) from public, anon, authenticated;
grant execute on function public.my_state(boolean, double precision, double precision), public.nearby_workers(double precision, double precision),
  public.create_job(text, text, integer, double precision, double precision, uuid), public.answer_offer(uuid, boolean),
  public.claim_job(uuid), public.job_step(uuid, text, text) to authenticated;
