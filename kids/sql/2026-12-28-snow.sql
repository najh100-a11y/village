-- 진숲 어린이 마을: 진숲 스키장 (2026-12-28)
-- 목사님이 바란 것: 스키장과 썰매장을 만들어 썰매, 스키, 스노보드를 다채롭게 타는 겨울 스포츠.
-- 1) 장비는 모두 값 없이 빌려 탄다. 내 장비를 사면 색(0~7)과 무늬(0~5)를 꾸며 탈 뿐 빠르기는 같다: 눈썰매 40, 튜브 40, 스키 90, 스노보드 110, 봅슬레이 130 열매.
-- 2) 돈의 흐름: 장비 값의 10%(일터 세율)는 마을 살림 세금, 나머지는 진숲 목공소(wood) 통장 매출이다.
-- 3) 기록: 한 번 탈 때마다 한 줄. val은 시간 종목이면 1000분의 1초(작을수록 좋다), 점수 종목이면 열 배 한 점수(1~1000), 자유롭게 타기는 비운다.
--    화면이 셈해 알리므로 종목마다 나올 수 없는 빠른 시간은 받지 않는다. 앞 기록 뒤 6초가 지나야, 하루 300번까지 적는다.
-- 4) 배지 아홉 가지는 서버가 준다. 기록판은 종목마다 이번 주(주일부터)와 지금까지, 한 아이에 가장 좋은 기록 하나씩 열 명.
-- 5) 놀이 마당처럼 그날 말씀 활동을 한 뒤에 탄다(kids__cleared_today). 탔다고 열매를 주지는 않는다.
-- 6) 선생님: kids_t_snow(장비 주인, 이번 주에 탄 아이와 횟수, 종목별 횟수, 기록판).
-- 다시 실행해도 된다. 지우는 문장이 없다.

create table if not exists public.kids_snow_gear (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  gear text not null check (gear in ('sled', 'tube', 'ski', 'board', 'bob')),
  color int not null default 0 check (color between 0 and 7),
  pat int not null default 1 check (pat between 0 and 5),
  paid int not null,
  bought_at timestamptz not null default now(),
  primary key (child_id, gear)
);
create table if not exists public.kids_snow_runs (
  id bigserial primary key,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  at timestamptz not null default now(),
  event text not null check (event in ('sled', 'tube', 'bob', 'free', 'slalom', 'down', 'park', 'pipe', 'jump')),
  gear text not null check (gear in ('sled', 'tube', 'ski', 'board', 'bob', 'luge', 'skel')),
  val int check (val between 1 and 300000),
  easy boolean not null default true,
  secs numeric(5,1) not null default 0,
  vmax int not null default 0,
  slope text check (slope in ('easy', 'mid', 'steep')),
  dist numeric(5,1),
  check ((event = 'free') = (val is null))
);
create index if not exists kids_snow_runs_child on public.kids_snow_runs (child_id, at);
create index if not exists kids_snow_runs_event on public.kids_snow_runs (event, at);
create table if not exists public.kids_snow_badges (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  badge text not null check (badge in ('all', 'sled', 'flake', 'gates', 'fast', 'spin', 'flip', 'bird', 'ice')),
  at timestamptz not null default now(),
  primary key (child_id, badge)
);
alter table public.kids_snow_gear enable row level security;
alter table public.kids_snow_runs enable row level security;
alter table public.kids_snow_badges enable row level security;
revoke all on table public.kids_snow_gear, public.kids_snow_runs, public.kids_snow_badges from anon, authenticated;
revoke all on sequence public.kids_snow_runs_id_seq from anon, authenticated;

create or replace function public.kids__snow_prices()
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('sled', 40, 'tube', 40, 'ski', 90, 'board', 110, 'bob', 130)
$$;
-- 기록의 앞뒤: 작을수록 앞. 점수 종목은 높을수록 앞이라 뒤집는다
create or replace function public.kids__snow_ord(p_event text, p_val integer)
returns integer language sql immutable set search_path = '' as $$
  select case when p_event in ('sled', 'bob', 'slalom', 'down') then p_val else -p_val end
$$;
-- 화면이 보낸 숫자 하나를 꺼내 범위 안으로 자른다. 숫자가 아니면 비운다
create or replace function public.kids__snow_num(p_info jsonb, p_key text, p_lo numeric, p_hi numeric)
returns numeric language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(p_info->p_key) = 'number' then least(greatest((p_info->>p_key)::numeric, p_lo), p_hi) end
$$;

-- 기록판: 종목마다 한 아이에 가장 좋은 기록 하나씩 열 명 (같으면 먼저 탄 아이가 앞)
create or replace function public.kids__snow_board(p_from timestamptz)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(e.event, e.list), '{}'::jsonb)
    from (select r.event, jsonb_agg(jsonb_build_object('name', r.name, 'val', r.val, 'gear', r.gear, 'easy', r.easy) order by r.n) list
            from (select b.event, b.val, b.gear, b.easy, k.village_name name, row_number() over (partition by b.event order by b.ord, b.at) n
                    from (select distinct on (x.child_id, x.event) x.child_id, x.event, x.val, x.gear, x.easy, x.at, public.kids__snow_ord(x.event, x.val) ord
                            from public.kids_snow_runs x where x.val is not null and (p_from is null or x.at >= p_from)
                           order by x.child_id, x.event, public.kids__snow_ord(x.event, x.val), x.at) b
                    join public.kids_children k on k.id = b.child_id) r
           where r.n <= 10 group by r.event) e
$$;
-- 한 아이의 종목별 가장 좋은 기록
create or replace function public.kids__snow_best(p_child uuid, p_from timestamptz)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(b.event, b.val), '{}'::jsonb)
    from (select distinct on (x.event) x.event, x.val from public.kids_snow_runs x
           where x.child_id = p_child and x.val is not null and (p_from is null or x.at >= p_from)
           order by x.event, public.kids__snow_ord(x.event, x.val), x.at) b
$$;

create or replace function public.kids__snow_json(p_me uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare w0 timestamptz := public.kids__week_of(public.kids__today())::timestamp at time zone 'Asia/Seoul';
begin
  return jsonb_build_object('prices', public.kids__snow_prices(),
    'owned', (select coalesce(jsonb_agg(jsonb_build_object('gear', gear, 'color', color, 'pat', pat) order by bought_at), '[]'::jsonb) from public.kids_snow_gear where child_id = p_me),
    'badges', (select coalesce(jsonb_agg(badge order by at), '[]'::jsonb) from public.kids_snow_badges where child_id = p_me),
    'mine', jsonb_build_object('runs', (select count(*) from public.kids_snow_runs where child_id = p_me), 'best', public.kids__snow_best(p_me, null), 'week', public.kids__snow_best(p_me, w0)),
    'week', public.kids__snow_board(w0), 'all', public.kids__snow_board(null),
    'cleared', public.kids__cleared_today(p_me),
    'fruits', (select fruits from public.kids_children where id = p_me));
end $$;

create or replace function public.kids_snow(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  return public.kids__snow_json(v_id);
end $$;

-- 장비 사기 (색과 무늬를 골라서)
create or replace function public.kids_snow_buy(p_token text, p_gear text, p_color integer, p_pat integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_price int := (public.kids__snow_prices()->>p_gear)::int; v_fruits int; v_tax numeric;
begin
  if v_price is null then raise exception 'BAD_GEAR'; end if;
  if p_color is null or p_color not between 0 and 7 or p_pat is null or p_pat not between 0 and 5 then raise exception 'BAD_COLOR'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_snow:' || v_id::text));
  if exists (select 1 from public.kids_snow_gear where child_id = v_id and gear = p_gear) then raise exception 'OWNED_GEAR'; end if;
  select fruits into v_fruits from public.kids_children where id = v_id for update;
  if v_fruits < v_price then raise exception 'NO_FRUIT'; end if;
  update public.kids_children set fruits = fruits - v_price where id = v_id;
  insert into public.kids_snow_gear (child_id, gear, color, pat, paid) values (v_id, p_gear, p_color, p_pat, v_price);
  v_tax := v_price * (public.kids__works_conf()->>'tax')::int / 100.0;
  if v_tax > 0 then perform public.kids__book('village', public.kids__today(), 'tax', v_tax, null, 'snow_' || p_gear, v_id); end if;
  perform public.kids__book('wood', public.kids__today(), 'sale', v_price - v_tax, 1, 'snow_' || p_gear, v_id);
  return public.kids__snow_json(v_id) || jsonb_build_object('bought', p_gear);
end $$;

-- 산 장비 색과 무늬 바꾸기
create or replace function public.kids_snow_look(p_token text, p_gear text, p_color integer, p_pat integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  if p_color is null or p_color not between 0 and 7 or p_pat is null or p_pat not between 0 and 5 then raise exception 'BAD_COLOR'; end if;
  update public.kids_snow_gear set color = p_color, pat = p_pat where child_id = v_id and gear = p_gear;
  if not found then raise exception 'NOT_MY_GEAR'; end if;
  return public.kids__snow_json(v_id);
end $$;

-- 한 번 탄 기록을 적는다. 새로 받은 배지와 내 새 기록인지 알려 준다
create or replace function public.kids_snow_run(p_token text, p_event text, p_gear text, p_val integer default null, p_easy boolean default true, p_info jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_min int; v_val int; v_info jsonb := '{}'::jsonb; v_best int; v_new text[] := '{}'; b text;
  v_vmax int; v_spin int; v_flip int; v_rank int; v_miss int; v_dist numeric; v_slope text;
begin
  if not coalesce(case p_event when 'sled' then p_gear = 'sled' when 'tube' then p_gear = 'tube' when 'bob' then p_gear in ('bob', 'luge', 'skel') when 'free' then p_gear in ('ski', 'board', 'sled')
                               when 'jump' then p_gear = 'ski' when 'slalom' then p_gear in ('ski', 'board') when 'down' then p_gear in ('ski', 'board') when 'park' then p_gear in ('ski', 'board') when 'pipe' then p_gear in ('ski', 'board') end, false) then raise exception 'BAD_RUN'; end if;
  if jsonb_typeof(p_info) = 'object' and length(p_info::text) < 1000 then v_info := p_info; end if;
  v_min := case p_event when 'sled' then 14000 when 'slalom' then 20000 when 'down' then 13000 when 'bob' then 12000 end;
  if p_event = 'free' then v_val := null;
  elsif p_val is null then raise exception 'BAD_RUN';
  elsif v_min is not null then
    if p_val < v_min then raise exception 'BAD_RUN'; end if;
    v_val := least(p_val, 300000);
  else v_val := least(greatest(p_val, 1), 1000); end if;
  if not public.kids__cleared_today(v_id) then raise exception 'PLAY_LOCKED'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_snow:' || v_id::text));
  if exists (select 1 from public.kids_snow_runs where child_id = v_id and at > now() - interval '6 seconds')
     or (select count(*) from public.kids_snow_runs where child_id = v_id and at > now() - interval '1 day') >= 300 then
    return public.kids__snow_json(v_id) || jsonb_build_object('new', '[]'::jsonb, 'record', false, 'skipped', true);
  end if;
  v_vmax := coalesce(public.kids__snow_num(v_info, 'vmax', 0, 200), 0); v_spin := coalesce(public.kids__snow_num(v_info, 'spin', 0, 3600), 0); v_flip := coalesce(public.kids__snow_num(v_info, 'flip', 0, 10), 0);
  v_rank := public.kids__snow_num(v_info, 'rank', 1, 9); v_miss := public.kids__snow_num(v_info, 'miss', 0, 99); v_dist := public.kids__snow_num(v_info, 'dist', 0, 90);
  v_slope := case when p_event = 'free' and v_info->>'slope' in ('easy', 'mid', 'steep') then v_info->>'slope' end;
  v_best := (public.kids__snow_best(v_id, null)->>p_event)::int;
  insert into public.kids_snow_runs (child_id, event, gear, val, easy, secs, vmax, slope, dist)
    values (v_id, p_event, p_gear, v_val, coalesce(p_easy, true), coalesce(public.kids__snow_num(v_info, 'secs', 0, 900), 0), v_vmax, v_slope, case when p_event = 'jump' then v_dist end);
  for b in select x.k from (values
      ('sled', p_event = 'sled' and v_rank = 1), ('flake', p_event = 'tube' and v_val >= 900), ('gates', p_event = 'slalom' and v_miss = 0),
      ('fast', p_event in ('down', 'free') and v_vmax >= 80), ('spin', p_event in ('park', 'pipe', 'free') and v_spin >= 540), ('flip', p_event in ('park', 'pipe', 'free') and v_flip >= 1),
      ('bird', p_event = 'jump' and v_dist > 50),
      ('ice', p_event = 'bob' and (select count(distinct gear) from public.kids_snow_runs where child_id = v_id and event = 'bob') = 3),
      ('all', (select count(distinct event) from public.kids_snow_runs where child_id = v_id) = 9)) x(k, ok) where x.ok loop
    insert into public.kids_snow_badges (child_id, badge) values (v_id, b) on conflict do nothing;
    if found then v_new := v_new || b; end if;
  end loop;
  return public.kids__snow_json(v_id) || jsonb_build_object('new', to_jsonb(v_new), 'val', v_val,
    'record', v_val is not null and (v_best is null or public.kids__snow_ord(p_event, v_val) < public.kids__snow_ord(p_event, v_best)));
end $$;

-- ---------- 선생님 ----------
create or replace function public.kids_t_snow(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); w0 timestamptz := public.kids__week_of(public.kids__today())::timestamp at time zone 'Asia/Seoul';
begin
  return jsonb_build_object('prices', public.kids__snow_prices(),
    'owners', (select coalesce(jsonb_agg(jsonb_build_object('name', k.village_name, 'gears', x.gears) order by k.village_name), '[]'::jsonb)
                 from (select child_id, jsonb_agg(gear order by bought_at) gears from public.kids_snow_gear group by child_id) x join public.kids_children k on k.id = x.child_id),
    'week', (select jsonb_build_object('runs', count(*), 'kids', count(distinct child_id), 'minutes', coalesce(round(sum(secs) / 60.0), 0)) from public.kids_snow_runs where at >= w0),
    'events', (select coalesce(jsonb_object_agg(event, n), '{}'::jsonb) from (select event, count(*) n from public.kids_snow_runs where at >= w0 group by event) y),
    'week_board', public.kids__snow_board(w0), 'all_board', public.kids__snow_board(null),
    'badges', (select coalesce(jsonb_object_agg(badge, n), '{}'::jsonb) from (select badge, count(*) n from public.kids_snow_badges group by badge) y));
end $$;

do $g$
declare f text;
begin
  foreach f in array array['kids__snow_prices()', 'kids__snow_ord(text, integer)', 'kids__snow_num(jsonb, text, numeric, numeric)', 'kids__snow_board(timestamptz)', 'kids__snow_best(uuid, timestamptz)', 'kids__snow_json(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['kids_snow(text)', 'kids_snow_buy(text, text, integer, integer)', 'kids_snow_look(text, text, integer, integer)',
                           'kids_snow_run(text, text, text, integer, boolean, jsonb)', 'kids_t_snow(text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $g$;

-- 화면에 스키장을 연다
do $f$
declare d text := pg_get_functiondef('public.kids_features()'::regprocedure);
begin
  if position('''snow'', true' in d) = 0 then
    if position('''surf'', true' in d) = 0 then raise exception 'kids_features에서 surf 자리를 찾지 못했다'; end if;
    execute replace(d, '''surf'', true', '''surf'', true, ''snow'', true');
  end if;
end $f$;
