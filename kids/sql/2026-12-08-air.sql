-- 진숲 어린이 마을: 진숲 비행장 (2026-12-08)
-- 목사님이 바란 것: 비행장에서 비행기를 타고 섬을 마음껏 날며 곡예도 하고, 비행기는 빌려 타면 값을 내고 사려면 꽤 비싸게 사서 모으는 것.
-- 1) 비행기 네 종류(js/air-data.js와 같다): 연습용 경비행기 120, 글라이더 150, 곡예 복엽기 200, 수상비행기 250 열매.
--    산 비행기는 kids_planes에 남고 언제든 값 없이 탄다. 색은 여덟 가지(0~7) 가운데 고른다.
-- 2) 빌리기: 한 번에 열매 3개(선생님이 1~10), 5분(3~15). 비행장을 쉬게 할 수도 있다(air_open).
--    비행은 놀이 마당처럼 그날 말씀 활동을 한 뒤에 한다(kids__cleared_today).
-- 3) 돈의 흐름: 비행기를 사거나 빌린 값의 10%(일터 세율)는 마을 살림 세금, 나머지는 진숲 비행장(air) 통장 매출이다.
--    비행장도 하루 이익의 10%를 나눔 통장에 낸다(kids__works_close에 air를 더한다). 처음 밑천 30.
-- 4) 비행 기록: 비행 시간, 가장 높이, 공중제비·옆으로 돌기 수, 부딪힌 수(화면이 셈해 알린다. 범위를 잘라 둔다), 배지 여덟 가지.
--    빌린 시간이 20초 넘게 남았을 때 내리면 비행을 닫지 않아 격납고에서 이어서 날고, 내릴 때마다 기록을 더한다
--    (처음 넣은 뒤 같은 날 마이그레이션 kids_air_land_resume_2026_12_08로 kids_air_land만 바꿔 넣었다. 이 파일은 바꾼 뒤 모습이다).
-- 5) 고리 코스 기록: 고리 열 개(곧게 이으면 471m)를 지난 시간. 9초보다 빠르거나 30분보다 느린 기록, 비행을 시작하고 지난 시간보다
--    2초 넘게 긴 기록은 받지 않는다.
--    기록판은 이번 주(주일부터)와 지금까지 가장 빠른 열 명.
-- 6) 선생님: kids_t_air(비행기 주인, 이번 주 비행, 빌린 수와 비행장 매출, 기록), kids_t_air_set(빌리는 값, 시간, 열기·쉬기).
-- 다시 실행해도 된다. 지우는 문장이 없다.

create table if not exists public.kids_planes (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  plane text not null check (plane in ('trainer', 'glider', 'biplane', 'seaplane')),
  color int not null default 1 check (color between 0 and 7),
  paid int not null,
  bought_at timestamptz not null default now(),
  primary key (child_id, plane)
);
create table if not exists public.kids_flights (
  id bigserial primary key,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  plane text not null check (plane in ('trainer', 'glider', 'biplane', 'seaplane')),
  how text not null check (how in ('rent', 'own')),
  paid int not null default 0,
  started_at timestamptz not null default now(),
  ends_at timestamptz,
  ended_at timestamptz,
  air_s int, max_alt int, loops int, rolls int, crashes int
);
create index if not exists kids_flights_child on public.kids_flights (child_id, started_at);
create index if not exists kids_flights_started on public.kids_flights (started_at);
create table if not exists public.kids_air_badges (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  badge text not null check (badge in ('first_flight', 'landing', 'loop', 'roll', 'inverted', 'rings', 'thermal', 'sea')),
  at timestamptz not null default now(),
  primary key (child_id, badge)
);
create table if not exists public.kids_air_rings (
  id bigserial primary key,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  plane text not null,
  ms int not null check (ms between 9000 and 1800000),
  at timestamptz not null default now()
);
create index if not exists kids_air_rings_ms on public.kids_air_rings (ms);
alter table public.kids_planes enable row level security;
alter table public.kids_flights enable row level security;
alter table public.kids_air_badges enable row level security;
alter table public.kids_air_rings enable row level security;
revoke all on table public.kids_planes, public.kids_flights, public.kids_air_badges, public.kids_air_rings from anon, authenticated;
revoke all on sequence public.kids_flights_id_seq, public.kids_air_rings_id_seq from anon, authenticated;

-- 장부에 비행장 통장(air)과 빌린 값(rent)을 더한다
alter table public.kids_ledger drop constraint if exists kids_ledger_account_check;
alter table public.kids_ledger add constraint kids_ledger_account_check check (account in ('village', 'wood', 'power', 'air'));
alter table public.kids_ledger drop constraint if exists kids_ledger_kind_check;
alter table public.kids_ledger add constraint kids_ledger_kind_check check (kind in ('seed', 'tax', 'sale', 'fee', 'power', 'wage', 'give', 'fix', 'rent'));
do $seed$
begin
  if not exists (select 1 from public.kids_ledger where account = 'air' and kind = 'seed') then
    perform public.kids__book('air', public.kids__today(), 'seed', 30);
  end if;
  update public.kids_works_state set value = jsonb_set(value, '{owed,air}', '0') where key = 'tick' and value->'owed'->'air' is null;
end $seed$;

-- ---------- 숫자 ----------
create or replace function public.kids__air_conf()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('rent', public.kids__conf_int('air_rent', 3, 1, 10), 'minutes', public.kids__conf_int('air_minutes', 5, 3, 15),
    'open', public.kids__conf_int('air_open', 1, 0, 1) = 1, 'prices', jsonb_build_object('trainer', 120, 'glider', 150, 'biplane', 200, 'seaplane', 250))
$$;

-- 비행기 값과 빌린 값을 장부에: 세금(일터 세율)은 마을 살림, 나머지는 비행장
create or replace function public.kids__air_book(p_kind text, p_price int, p_item text, p_child uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_day date := public.kids__today(); v_tax numeric := p_price * (public.kids__works_conf()->>'tax')::int / 100.0;
begin
  if v_tax > 0 then perform public.kids__book('village', v_day, 'tax', v_tax, null, p_item, p_child); end if;
  perform public.kids__book('air', v_day, p_kind, p_price - v_tax, 1, p_item, p_child);
end $$;

-- 기록판: 이번 주와 지금까지, 한 아이에 가장 빠른 기록 하나씩 열 명
create or replace function public.kids__air_board(p_from timestamptz)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', t.name, 'ms', t.ms, 'plane', t.plane) order by t.ms, t.at), '[]'::jsonb)
    from (select k.village_name name, b.ms, b.plane, b.at
            from (select distinct on (r.child_id) r.child_id, r.ms, r.plane, r.at from public.kids_air_rings r
                   where p_from is null or r.at >= p_from order by r.child_id, r.ms, r.at) b
            join public.kids_children k on k.id = b.child_id
           order by b.ms, b.at limit 10) t
$$;

create or replace function public.kids__air_json(p_me uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare w0 timestamptz := public.kids__week_of(public.kids__today())::timestamp at time zone 'Asia/Seoul'; f record;
begin
  select * into f from public.kids_flights where child_id = p_me and ended_at is null and (ends_at is null or ends_at > now() - interval '1 minute')
   order by id desc limit 1;
  return jsonb_build_object('now', public.kids__now_ms(), 'conf', public.kids__air_conf(),
    'owned', (select coalesce(jsonb_agg(jsonb_build_object('plane', plane, 'color', color) order by bought_at), '[]'::jsonb) from public.kids_planes where child_id = p_me),
    'badges', (select coalesce(jsonb_agg(badge order by at), '[]'::jsonb) from public.kids_air_badges where child_id = p_me),
    'flight', case when f.id is null then null else jsonb_build_object('id', f.id, 'plane', f.plane, 'how', f.how,
      'ends', case when f.ends_at is null then null else floor(extract(epoch from f.ends_at) * 1000)::bigint end) end,
    'flights', (select count(*) from public.kids_flights where child_id = p_me),
    'best', (select min(ms) from public.kids_air_rings where child_id = p_me),
    'week', public.kids__air_board(w0), 'all', public.kids__air_board(null),
    'cleared', public.kids__cleared_today(p_me),
    'fruits', (select fruits from public.kids_children where id = p_me));
end $$;
revoke all on function public.kids__air_json(uuid) from public, anon, authenticated;

create or replace function public.kids_air(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  return public.kids__air_json(v_id);
end $$;

-- 비행기 사기 (색 하나 골라서)
create or replace function public.kids_air_buy(p_token text, p_plane text, p_color integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__air_conf(); v_price int; v_fruits int;
begin
  v_price := (c->'prices'->>p_plane)::int;
  if v_price is null then raise exception 'BAD_PLANE'; end if;
  if p_color is null or p_color not between 0 and 7 then raise exception 'BAD_COLOR'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_air:' || v_id::text));
  if exists (select 1 from public.kids_planes where child_id = v_id and plane = p_plane) then raise exception 'OWNED_PLANE'; end if;
  select fruits into v_fruits from public.kids_children where id = v_id for update;
  if v_fruits < v_price then raise exception 'NO_FRUIT'; end if;
  update public.kids_children set fruits = fruits - v_price where id = v_id;
  insert into public.kids_planes (child_id, plane, color, paid) values (v_id, p_plane, p_color, v_price);
  perform public.kids__air_book('sale', v_price, 'plane_' || p_plane, v_id);
  return public.kids__air_json(v_id) || jsonb_build_object('bought', p_plane);
end $$;

-- 산 비행기 색 바꾸기
create or replace function public.kids_air_color(p_token text, p_plane text, p_color integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  if p_color is null or p_color not between 0 and 7 then raise exception 'BAD_COLOR'; end if;
  update public.kids_planes set color = p_color where child_id = v_id and plane = p_plane;
  if not found then raise exception 'NOT_MY_PLANE'; end if;
  return public.kids__air_json(v_id);
end $$;

-- 날기 시작: 산 비행기면 값 없이, 아니면 빌린다 (지난 비행이 열려 있으면 닫는다)
create or replace function public.kids_air_fly(p_token text, p_plane text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__air_conf(); v_own boolean; v_rent int := (c->>'rent')::int;
        v_fruits int; v_fid bigint; v_ends timestamptz;
begin
  if (c->'prices'->>p_plane) is null then raise exception 'BAD_PLANE'; end if;
  if not (c->>'open')::boolean then raise exception 'AIR_CLOSED'; end if;
  if not public.kids__cleared_today(v_id) then raise exception 'PLAY_LOCKED'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_air:' || v_id::text));
  update public.kids_flights set ended_at = now() where child_id = v_id and ended_at is null;
  v_own := exists (select 1 from public.kids_planes where child_id = v_id and plane = p_plane);
  if not v_own then
    select fruits into v_fruits from public.kids_children where id = v_id for update;
    if v_fruits < v_rent then raise exception 'NO_FRUIT'; end if;
    update public.kids_children set fruits = fruits - v_rent where id = v_id;
    perform public.kids__air_book('rent', v_rent, 'rent_' || p_plane, v_id);
    v_ends := now() + make_interval(mins => (c->>'minutes')::int);
  end if;
  insert into public.kids_flights (child_id, plane, how, paid, ends_at) values (v_id, p_plane, case when v_own then 'own' else 'rent' end, case when v_own then 0 else v_rent end, v_ends)
  returning id into v_fid;
  return public.kids__air_json(v_id);
end $$;

-- 내리기: 비행 기록과 새로 받은 배지. 빌린 시간이 20초 넘게 남았으면 비행을 닫지 않아 격납고에서 이어서 난다(내릴 때마다 기록을 더한다)
create or replace function public.kids_air_land(p_token text, p_flight bigint, p_badges text[] default '{}', p_air integer default 0, p_alt integer default 0,
  p_loops integer default 0, p_rolls integer default 0, p_crashes integer default 0)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); f public.kids_flights; v_new text[] := '{}'; b text;
begin
  select * into f from public.kids_flights where id = p_flight and child_id = v_id for update;
  if not found then raise exception 'NO_FLIGHT'; end if;
  if f.ended_at is null or f.ended_at > now() - interval '10 minutes' then
    update public.kids_flights set
      ended_at = case when ended_at is not null then ended_at when ends_at is not null and ends_at > now() + interval '20 seconds' then null else now() end,
      air_s = least(coalesce(air_s, 0) + least(greatest(coalesce(p_air, 0), 0), 7200), 7200),
      max_alt = greatest(coalesce(max_alt, 0), least(greatest(coalesce(p_alt, 0), 0), 200)),
      loops = least(coalesce(loops, 0) + least(greatest(coalesce(p_loops, 0), 0), 500), 500),
      rolls = least(coalesce(rolls, 0) + least(greatest(coalesce(p_rolls, 0), 0), 500), 500),
      crashes = least(coalesce(crashes, 0) + least(greatest(coalesce(p_crashes, 0), 0), 500), 500)
     where id = f.id;
    foreach b in array coalesce(p_badges, '{}') loop
      if b = any(array['first_flight', 'landing', 'loop', 'roll', 'inverted', 'rings', 'thermal', 'sea']) then
        insert into public.kids_air_badges (child_id, badge) values (v_id, b) on conflict do nothing;
        if found then v_new := v_new || b; end if;
      end if;
    end loop;
  end if;
  return public.kids__air_json(v_id) || jsonb_build_object('new', to_jsonb(v_new));
end $$;

-- 고리 코스 기록 (그 비행 안에서, 비행을 시작하고 3시간 안)
create or replace function public.kids_air_ring(p_token text, p_flight bigint, p_ms integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); f public.kids_flights; v_best int;
begin
  select * into f from public.kids_flights where id = p_flight and child_id = v_id;
  if not found or f.started_at < now() - interval '3 hours' then raise exception 'NO_FLIGHT'; end if;
  if p_ms is null or p_ms not between 9000 and 1800000 then raise exception 'BAD_RING'; end if;
  if extract(epoch from (now() - f.started_at)) * 1000 < p_ms - 2000 then raise exception 'BAD_RING'; end if;
  select min(ms) into v_best from public.kids_air_rings where child_id = v_id;
  insert into public.kids_air_rings (child_id, plane, ms) values (v_id, f.plane, p_ms);
  return public.kids__air_json(v_id) || jsonb_build_object('record', v_best is null or p_ms < v_best, 'ms', p_ms);
end $$;

-- ---------- 선생님 ----------
create or replace function public.kids_t_air(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); w0 timestamptz := public.kids__week_of(public.kids__today())::timestamp at time zone 'Asia/Seoul';
begin
  return jsonb_build_object('conf', public.kids__air_conf(),
    'owners', (select coalesce(jsonb_agg(jsonb_build_object('name', k.village_name, 'planes', x.planes) order by k.village_name), '[]'::jsonb)
                 from (select child_id, jsonb_agg(plane order by bought_at) planes from public.kids_planes group by child_id) x join public.kids_children k on k.id = x.child_id),
    'week', (select jsonb_build_object('flights', count(*), 'rents', count(*) filter (where how = 'rent'), 'paid', coalesce(sum(paid), 0), 'pilots', count(distinct child_id),
               'minutes', coalesce(round(sum(air_s) / 60.0), 0)) from public.kids_flights where started_at >= w0),
    'pilots', (select coalesce(jsonb_agg(jsonb_build_object('name', k.village_name, 'flights', x.n, 'paid', x.p) order by x.n desc, k.village_name), '[]'::jsonb)
                 from (select child_id, count(*) n, sum(paid) p from public.kids_flights where started_at >= w0 group by child_id) x join public.kids_children k on k.id = x.child_id),
    'cash', (select coalesce(sum(amount), 0) from public.kids_ledger where account = 'air'),
    'week_rings', public.kids__air_board(w0), 'all_rings', public.kids__air_board(null),
    'badges', (select coalesce(jsonb_object_agg(badge, n), '{}'::jsonb) from (select badge, count(*) n from public.kids_air_badges group by badge) y));
end $$;

create or replace function public.kids_t_air_set(p_token text, p_rent integer default null, p_minutes integer default null, p_open boolean default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  if (p_rent is not null and p_rent not between 1 and 10) or (p_minutes is not null and p_minutes not between 3 and 15) then raise exception 'BAD_AIR'; end if;
  insert into public.kids_config (key, value)
  select k, v from (values ('air_rent', p_rent::text), ('air_minutes', p_minutes::text), ('air_open', case when p_open is null then null when p_open then '1' else '0' end)) s(k, v)
   where v is not null
  on conflict (key) do update set value = excluded.value;
  return public.kids_t_air(p_token);
end $$;

do $g$
declare f text;
begin
  foreach f in array array['kids__air_conf()', 'kids__air_book(text, integer, text, uuid)', 'kids__air_board(timestamptz)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['kids_air(text)', 'kids_air_buy(text, text, integer)', 'kids_air_color(text, text, integer)', 'kids_air_fly(text, text)',
                           'kids_air_land(text, bigint, text[], integer, integer, integer, integer, integer)', 'kids_air_ring(text, bigint, integer)',
                           'kids_t_air(text)', 'kids_t_air_set(text, integer, integer, boolean)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $g$;

-- 일터 화면과 하루 마감에 비행장 통장을 더하고, 기능 목록에 air를 켠다
do $patch$
declare d text;
begin
  d := pg_get_functiondef('public.kids__works_json(uuid)'::regprocedure);
  if position('''air''' in d) = 0 then
    if (length(d) - length(replace(d, 'unnest(array[''village'', ''wood'', ''power''])', ''))) / length('unnest(array[''village'', ''wood'', ''power''])') <> 1 then raise exception 'works_json anchor'; end if;
    execute replace(d, 'unnest(array[''village'', ''wood'', ''power''])', 'unnest(array[''village'', ''wood'', ''power'', ''air''])');
  end if;
  d := pg_get_functiondef('public.kids__works_close(date)'::regprocedure);
  if position('''air''' in d) = 0 then
    if (length(d) - length(replace(d, 'unnest(array[''wood'', ''power''])', ''))) / length('unnest(array[''wood'', ''power''])') <> 1 then raise exception 'works_close anchor'; end if;
    execute replace(d, 'unnest(array[''wood'', ''power''])', 'unnest(array[''wood'', ''power'', ''air''])');
  end if;
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position('''air''' in d) = 0 then
    if (length(d) - length(replace(d, '''works'', true)', ''))) / length('''works'', true)') <> 1 then raise exception 'kids_features anchor'; end if;
    execute replace(d, '''works'', true)', '''works'', true, ''air'', true)');
  end if;
end $patch$;
