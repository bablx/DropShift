-- Step 4: the owner sees the hired worker walk over. A worker's exact spot is kept only between accepting and
-- arriving, on that one job, and only the owner of that job is ever sent it.

alter table public.jobs
  add column walk_lat double precision check (walk_lat between -90 and 90),
  add column walk_lng double precision check (walk_lng between -180 and 180),
  add column walk_at timestamptz;

-- The moment a job is anything but "accepted" (arrived, cancelled, ...), the spot is wiped, whatever changed it.
create function public.forget_walk() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.status <> 'accepted' then
    new.walk_lat := null; new.walk_lng := null; new.walk_at := null;
  end if;
  return new;
end $$;
create trigger forget_walk before insert or update on public.jobs for each row execute function public.forget_walk();

-- my_state() stays as it was, plus the job's place and the worker's spot for the owner.
alter function public.my_state(boolean, double precision, double precision) rename to base_state;

create function public.my_state(p_live boolean default null, p_lat double precision default null, p_lng double precision default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s jsonb := public.base_state(p_live, p_lat, p_lng);
  j public.jobs;
begin
  if s -> 'owner' ->> 'id' is null then return s; end if;
  select * into j from public.jobs where id = (s -> 'owner' ->> 'id')::uuid and business_id = auth.uid();
  return jsonb_set(s, '{owner}', (s -> 'owner') || jsonb_build_object('lat', j.lat, 'lng', j.lng,
    'walk', case when j.status = 'accepted' and j.walk_at > now() - interval '15 minutes'
            then jsonb_build_object('lat', j.walk_lat, 'lng', j.walk_lng, 'at', j.walk_at) end));
end $$;

-- The hired worker's phone calls this instead of my_state() while they are on the way.
create function public.on_my_way(p_lat double precision, p_lng double precision) returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  update public.jobs set walk_lat = p_lat, walk_lng = p_lng, walk_at = now()
  where worker_id = auth.uid() and status = 'accepted' and p_lat is not null and p_lng is not null;
  return public.my_state(false);
end $$;

revoke execute on function public.forget_walk(), public.base_state(boolean, double precision, double precision),
  public.my_state(boolean, double precision, double precision), public.on_my_way(double precision, double precision)
  from public, anon, authenticated;
grant execute on function public.my_state(boolean, double precision, double precision),
  public.on_my_way(double precision, double precision) to authenticated;
