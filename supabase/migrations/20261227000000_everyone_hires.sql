-- Step 6: anyone can hire (homes too), prices are ready for a later service fee, searches stay fast across
-- the whole country, and people can delete their account.

-- Who is hiring ------------------------------------------------------------------------------------------
alter table public.businesses add column kind text not null default 'business' check (kind in ('business', 'home'));

create or replace function public.my_account() returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'shop', (select jsonb_build_object('name', b.shop_name, 'address', b.address, 'rate', b.hourly_rate, 'home', b.kind = 'home')
             from public.businesses b where b.id = auth.uid()),
    'worker', (select jsonb_build_object('name', w.name, 'dob', w.date_of_birth, 'skills', coalesce(
                 (select jsonb_agg(s.name order by ws.position)
                  from public.worker_skills ws join public.skills s on s.id = ws.skill_id
                  where ws.worker_id = w.id), '[]'::jsonb))
               from public.workers w where w.id = auth.uid()))
$$;

drop function public.save_shop(text, text, integer);
create function public.save_shop(shop_name text, address text, hourly_rate integer, kind text default 'business') returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in'; end if;
  insert into public.businesses as b (id, shop_name, address, hourly_rate, kind)
  values (me, btrim(save_shop.shop_name), btrim(save_shop.address), save_shop.hourly_rate, save_shop.kind)
  on conflict (id) do update
    set shop_name = excluded.shop_name, address = excluded.address, hourly_rate = excluded.hourly_rate, kind = excluded.kind;
  return public.my_account();
end $$;

-- Price --------------------------------------------------------------------------------------------------
-- The fee is a percentage of the worker's pay, added on top and paid by the owner. Workers always keep all of
-- worker_pay. It is copied onto each job when it is posted, so changing it never changes an older job.
-- To change it later: update public.settings set service_fee_percent = 5;
create table public.settings (
  id boolean primary key default true check (id),
  service_fee_percent numeric not null default 0 check (service_fee_percent between 0 and 30)
);
insert into public.settings default values;
alter table public.settings enable row level security;
revoke all on public.settings from anon, authenticated;
create function public.fee_percent() returns numeric
language sql stable set search_path = '' as $$ select service_fee_percent from public.settings $$;

alter table public.jobs rename column total to worker_pay;
alter table public.jobs
  add column service_fee integer not null default 0 check (service_fee >= 0),
  add column total integer generated always as (hours * hourly_rate + service_fee) stored;

-- A closed account keeps the other person's records, without the name.
alter table public.jobs alter column business_id drop not null;
alter table public.jobs drop constraint jobs_business_id_fkey,
  add constraint jobs_business_id_fkey foreign key (business_id) references public.businesses (id) on delete set null;

-- What a worker may see about a job. For a home, the exact address and spot come only after they accept.
create or replace function public.gig(j public.jobs) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object('id', j.id, 'skill', s.name, 'shop', coalesce(b.shop_name, 'Closed account'), 'home', coalesce(b.kind = 'home', false),
    'address', case when b.kind = 'home' and j.status = 'open' then 'Exact address after you accept' else coalesce(b.address, '') end,
    'pay', j.worker_pay, 'hours', j.hours, 'start', public.start_label(j),
    'lat', case when b.kind = 'home' and j.status = 'open' then round(j.lat / 0.002) * 0.002 else j.lat end,
    'lng', case when b.kind = 'home' and j.status = 'open' then round(j.lng / 0.002) * 0.002 else j.lng end)
  from public.skills s left join public.businesses b on b.id = j.business_id where s.id = j.skill_id
$$;

-- Search only a strip about 3 km either side first, so it stays fast with workers in every city.
create index workers_live on public.workers (lat) where is_live;
create index jobs_open on public.jobs (lat) where status = 'open';
create index jobs_business on public.jobs (business_id);
create or replace function public.free_workers(p_lat double precision, p_lng double precision) returns table (id uuid, km numeric)
language sql stable set search_path = ''
as $$
  select f.id, f.km from (
    select w.id, greatest(0.1, round(public.km_between(p_lat, p_lng, round(w.lat / 0.002) * 0.002, round(w.lng / 0.002) * 0.002)::numeric, 1)) km
    from public.workers w
    where w.is_live and w.lat between p_lat - 0.03 and p_lat + 0.03 and w.seen_at > now() - interval '60 seconds'
      and not exists (select 1 from public.jobs j where j.worker_id = w.id and j.status in ('accepted', 'arrived', 'working'))
  ) f where f.km <= 3
$$;

-- As in step 3, but a worker's earnings count only their own pay.
create or replace function public.base_state(p_live boolean default null, p_lat double precision default null, p_lng double precision default null) returns jsonb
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
      'earned', (select coalesce(sum(worker_pay), 0) from public.jobs where worker_id = me and status = 'paid'),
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
                select coalesce(jsonb_agg(public.gig(j) order by j.worker_pay desc), '[]'::jsonb) from public.jobs j
                where j.status = 'open' and j.lat between w.lat - 0.03 and w.lat + 0.03 and j.mode = 'nearest' and j.business_id <> me
                  and j.created_at > now() - interval '2 hours'
                  and public.km_between(j.lat, j.lng, w.lat, w.lng) <= 3
                  and not exists (select 1 from public.offers f where f.job_id = j.id and f.status = 'pending' and f.expires_at > now())
              ) else '[]'::jsonb end);
  end if;

  return jsonb_build_object('now', now(), 'owner', owner_part, 'worker', worker_part);
end $$;

-- As in step 5, plus the parts of the price.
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
    s := jsonb_set(s, '{owner}', (s -> 'owner') || jsonb_build_object('lat', j.lat, 'lng', j.lng, 'pay', j.worker_pay, 'fee', j.service_fee,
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
  return s || jsonb_build_object('fee_percent', public.fee_percent());
end $$;

create or replace function public.my_history() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'shop', (select coalesce(jsonb_agg(to_jsonb(x) order by x.at desc), '[]'::jsonb) from (
      select j.id, s.name skill, w.name who, j.total pay, j.hours, j.status, j.finished_at at
      from public.jobs j join public.skills s on s.id = j.skill_id left join public.workers w on w.id = j.worker_id
      where j.business_id = auth.uid() and j.status in ('finished', 'sent', 'paid') order by j.finished_at desc limit 30) x),
    'work', (select coalesce(jsonb_agg(to_jsonb(x) order by x.at desc), '[]'::jsonb) from (
      select j.id, s.name skill, coalesce(b.shop_name, 'Closed account') who, j.worker_pay pay, j.hours, j.status, j.finished_at at
      from public.jobs j join public.skills s on s.id = j.skill_id left join public.businesses b on b.id = j.business_id
      where j.worker_id = auth.uid() and j.status in ('finished', 'sent', 'paid') order by j.finished_at desc limit 30) x))
$$;

create or replace function public.rate_job(p_job uuid, p_score integer) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  j public.jobs;
begin
  select * into j from public.jobs where id = p_job and me in (business_id, worker_id) and status = 'paid';
  if j.business_id is null or j.worker_id is null then raise exception 'too_late'; end if;
  insert into public.ratings (job_id, from_id, to_id, score)
  values (j.id, me, case when me = j.business_id then j.worker_id else j.business_id end, p_score)
  on conflict (job_id, from_id) do update set score = excluded.score;
  return public.my_state();
end $$;

drop function public.create_job(text, text, integer, double precision, double precision, uuid);
-- As in step 3, plus the price: worker pay, fee and total are saved on the job.
create function public.create_job(p_skill text, p_starts text, p_hours integer, p_lat double precision, p_lng double precision, p_worker uuid default null, p_total integer default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  shop public.businesses;
  job uuid;
  pay integer;
  fee integer;
begin
  select * into shop from public.businesses where id = me for update;
  if shop.id is null then raise exception 'no_shop'; end if;
  if p_lat is null or p_lng is null then raise exception 'no_place'; end if;
  pay := p_hours * shop.hourly_rate;
  fee := round(pay * public.fee_percent() / 100);
  -- The owner always agrees to the full price they were shown.
  if p_total is not null and p_total <> pay + fee then raise exception 'price_changed'; end if;
  if p_worker is not null and (p_worker = me
    or not exists (select 1 from public.free_workers(p_lat, p_lng) f where f.id = p_worker)
    or exists (select 1 from public.offers where worker_id = p_worker and status = 'pending' and expires_at > now()))
  then raise exception 'not_free'; end if;

  update public.jobs set owner_done = true where business_id = me and status in ('paid', 'cancelled', 'failed');
  insert into public.skills (name) values (btrim(p_skill)) on conflict (key) do nothing;
  begin
    insert into public.jobs (business_id, skill_id, mode, starts, hours, hourly_rate, service_fee, lat, lng)
    values (me, (select id from public.skills where key = public.skill_key(p_skill)),
      case when p_worker is null then 'nearest' else 'pick' end, p_starts, p_hours, shop.hourly_rate, fee, p_lat, p_lng)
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

-- Delete my account --------------------------------------------------------------------------------------
create function public.delete_account() returns void
language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in'; end if;
  perform 1 from public.jobs where me in (business_id, worker_id) for update;
  if exists (select 1 from public.jobs where me in (business_id, worker_id) and status in ('accepted', 'arrived', 'working', 'finished'))
  then raise exception 'finish_first'; end if;
  update public.jobs set status = 'cancelled', cancelled_by = 'owner', cancelled_at = now() where business_id = me and status = 'open';
  update public.jobs set lat = round(lat::numeric, 1), lng = round(lng::numeric, 1), start_code = null where business_id = me;
  update public.jobs set owner_done = true where worker_id = me;
  delete from auth.users where id = me; -- takes the phone number, shop, worker profile, skills, UPI ID and offers with it
end $$;

revoke execute on function public.fee_percent(), public.save_shop(text, text, integer, text), public.delete_account(),
  public.create_job(text, text, integer, double precision, double precision, uuid, integer) from public, anon, authenticated;
grant execute on function public.save_shop(text, text, integer, text), public.delete_account(),
  public.create_job(text, text, integer, double precision, double precision, uuid, integer) to authenticated;
