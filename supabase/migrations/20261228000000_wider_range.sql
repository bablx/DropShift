-- People and jobs are matched up to 10 km apart. The closest person is still always asked first.
-- To change it later: update public.settings set max_km = 5;
alter table public.settings add column max_km double precision not null default 10 check (max_km between 1 and 25);
create function public.max_km() returns double precision
language sql stable set search_path = '' as $$ select max_km from public.settings $$;

create or replace function public.free_workers(p_lat double precision, p_lng double precision) returns table (id uuid, km numeric)
language sql stable set search_path = ''
as $$
  select f.id, f.km from (
    select w.id, greatest(0.1, round(public.km_between(p_lat, p_lng, round(w.lat / 0.002) * 0.002, round(w.lng / 0.002) * 0.002)::numeric, 1)) km
    from public.workers w
    where w.is_live and w.lat between p_lat - public.max_km() / 110 and p_lat + public.max_km() / 110 and w.seen_at > now() - interval '60 seconds'
      and not exists (select 1 from public.jobs j where j.worker_id = w.id and j.status in ('accepted', 'arrived', 'working'))
  ) f where f.km <= public.max_km()
$$;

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
                select coalesce(jsonb_agg(public.gig(j) order by j.worker_pay desc), '[]'::jsonb) from (select o.* from public.jobs o
                where o.status = 'open' and o.lat between w.lat - public.max_km() / 110 and w.lat + public.max_km() / 110 and o.mode = 'nearest' and o.business_id <> me
                  and o.created_at > now() - interval '2 hours'
                  and public.km_between(o.lat, o.lng, w.lat, w.lng) <= public.max_km()
                  and not exists (select 1 from public.offers f where f.job_id = o.id and f.status = 'pending' and f.expires_at > now())
                order by public.km_between(o.lat, o.lng, w.lat, w.lng) limit 60) j -- the closest 60 are plenty for one map
              ) else '[]'::jsonb end);
  end if;

  return jsonb_build_object('now', now(), 'owner', owner_part, 'worker', worker_part);
end $$;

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
  return s || jsonb_build_object('fee_percent', public.fee_percent(), 'max_km', public.max_km());
end $$;

revoke execute on function public.max_km() from public, anon, authenticated;
