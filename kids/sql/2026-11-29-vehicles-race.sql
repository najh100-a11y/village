-- 진숲 어린이 마을 — 탈것과 레이싱 섬
-- 1) 탈것 세 가지를 열매 상점에 더한다 (js/vehicles.js와 같다): 자전거 vh_bike(50), 오토바이 vh_moto(100), 자동차 vh_car(150).
--    애완동물·꾸미기처럼 한 가지는 한 번만 산다. 물건 목록이 들어 있는 곳(kids_items 검사, kids__item_price, kids_shop의 값 목록 두 곳)은
--    지금 서버에 있는 정의를 읽어서 줄넘기 '별빛 줄(jr_star)' 바로 뒤에 끼워 넣는다. 끼울 자리를 못 찾으면 멈춘다.
-- 2) 레이싱 섬 경주 기록: 세 바퀴를 돈 시간(ms)을 탈것 칸마다(0 자전거와 빌린 자전거, 1 오토바이, 2 자동차) 남긴다.
--    kids_race_end: 경주 한 번이 끝났다 (p_veh 1 자전거, 2 오토바이, 3 자동차, 4 빌린 자전거). 산 탈것만, 그날 말씀 활동을 한 뒤에만.
--    놀이는 아이 화면에서 하므로, 서버는 말이 안 되는 기록(칸마다 가장 빠를 수 있는 시간보다 빠름)과 너무 잦은 기록만 살핀다. 열매는 주지 않는다.
--    kids_race_book: 칸마다 이번 주와 지금까지 가장 빠른 열 명, 내 기록.
-- 3) 기능 목록에 race를 더한다. sql/2026-11-25-arcade-level.sql 다음에 실행한다. 다시 실행해도 된다.

do $patch$
declare d text; n int;
  v_new_txt constant text := '''jr_star''::text, ''vh_bike''::text, ''vh_moto''::text, ''vh_car''::text';
  v_new_price constant text := 'when ''jr_star'' then 8 when ''vh_bike'' then 50 when ''vh_moto'' then 100 when ''vh_car'' then 150';
  v_new_pair constant text := '(''jr_star'', 8), (''vh_bike'', 50), (''vh_moto'', 100), (''vh_car'', 150)';
begin
  -- 가진 물건 표의 물건 이름 검사
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_items_item_check' and conrelid = 'public.kids_items'::regclass;
  if position('vh_bike' in d) = 0 then
    n := (length(d) - length(replace(d, '''jr_star''::text', ''))) / length('''jr_star''::text');
    if n <> 1 then raise exception 'PATCH kids_items_item_check %', n; end if;
    d := replace(d, '''jr_star''::text', v_new_txt);
    execute 'alter table public.kids_items drop constraint kids_items_item_check';
    execute 'alter table public.kids_items add constraint kids_items_item_check ' || d;
  end if;
  -- 값
  d := pg_get_functiondef('public.kids__item_price(text)'::regprocedure);
  if position('vh_bike' in d) = 0 then
    n := (length(d) - length(replace(d, 'when ''jr_star'' then 8', ''))) / length('when ''jr_star'' then 8');
    if n <> 1 then raise exception 'PATCH kids__item_price %', n; end if;
    execute replace(d, 'when ''jr_star'' then 8', v_new_price);
  end if;
  -- 상점 값 목록 (할인 값과 원래 값 두 곳)
  d := pg_get_functiondef('public.kids_shop(text)'::regprocedure);
  if position('vh_bike' in d) = 0 then
    n := (length(d) - length(replace(d, '(''jr_star'', 8)', ''))) / length('(''jr_star'', 8)');
    if n <> 2 then raise exception 'PATCH kids_shop %', n; end if;
    execute replace(d, '(''jr_star'', 8)', v_new_pair);
  end if;
end $patch$;

-- 사기: 탈것(vh_)도 애완동물, 꾸미기, 집 모양, 줄넘기처럼 한 가지는 한 번만 산다 (나머지는 그대로)
create or replace function public.kids_shop_buy(p_token text, p_item text, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_price int := public.kids__sale_price(p_item); v_n int := coalesce(p_n, 1); v_have int;
        v_one boolean := left(coalesce(p_item, ''), 4) = 'pet_' or left(coalesce(p_item, ''), 3) in ('av_', 'hs_', 'jr_', 'vh_');
begin
  if v_one then v_n := 1; end if;
  if v_price is null or v_n < 1 or v_n > 5 then raise exception 'BAD_ITEM'; end if;
  select coalesce((select count from public.kids_items where child_id = v_id and item = p_item), 0) into v_have;
  if left(p_item, 4) = 'pet_' and v_have >= 1 then raise exception 'HAVE_PET'; end if;
  if left(p_item, 3) in ('av_', 'vh_') and v_have >= 1 then raise exception 'HAVE_ITEM'; end if;
  if left(p_item, 3) = 'hs_' and v_have >= 1 then raise exception 'HAVE_HOUSE'; end if;
  if left(p_item, 3) = 'jr_' and v_have >= 1 then raise exception 'HAVE_ROPE'; end if;
  if v_have + v_n > 99 then raise exception 'BAG_FULL'; end if;
  update public.kids_children set fruits = fruits - v_price * v_n where id = v_id and fruits >= v_price * v_n;
  if not found then raise exception 'NO_FRUIT'; end if;
  insert into public.kids_items (child_id, item, count) values (v_id, p_item, v_n)
    on conflict (child_id, item) do update set count = public.kids_items.count + excluded.count;
  insert into public.kids_shop_log (child_id, item, n, price) values (v_id, p_item, v_n, v_price * v_n);
  return public.kids_shop(p_token);
end $$;

-- 경주 기록 (한 번에 한 줄). veh: 탄 것 (1 자전거, 2 오토바이, 3 자동차, 4 빌린 자전거), cls: 기록 칸 (0 자전거, 1 오토바이, 2 자동차),
-- ms: 세 바퀴 시간, party: 함께 달린 사람 수, place: 등수, week_start: 그 주 일요일
create table if not exists public.kids_race_runs (
  id bigint generated always as identity primary key,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  veh smallint not null check (veh between 1 and 4),
  cls smallint not null check (cls between 0 and 2),
  ms int not null check (ms between 1000 and 600000),
  party smallint not null default 1 check (party between 1 and 4),
  place smallint not null default 1 check (place between 1 and 4),
  week_start date not null,
  done_at timestamptz not null default now());
create index if not exists kids_race_runs_child_idx on public.kids_race_runs (child_id, done_at);
create index if not exists kids_race_runs_week_idx on public.kids_race_runs (week_start, cls, ms);
alter table public.kids_race_runs enable row level security;
revoke all on public.kids_race_runs from public, anon, authenticated;

-- 칸마다 가장 빠를 수 있는 시간 (세 바퀴, 경주로 안쪽으로 붙어 가장 빠르게 달려도 이보다는 걸린다)
create or replace function public.kids__race_min(p_cls int)
returns int language sql immutable set search_path = '' as $$
  select case p_cls when 0 then 24000 when 1 then 18000 when 2 then 15000 else null end
$$;
revoke all on function public.kids__race_min(int) from public, anon, authenticated;

-- 기록판: 칸 하나에서 아이마다 가장 빠른 기록 한 줄 (같은 시간이면 먼저 세운 기록). p_week가 null이면 지금까지 모두
create or replace function public.kids__race_best(p_week date, p_cls int)
returns table (child_id uuid, ms int, veh smallint, party smallint, done_at timestamptz, rank bigint)
language sql stable security definer set search_path = '' as $$
  select b.child_id, b.ms, b.veh, b.party, b.done_at, row_number() over (order by b.ms asc, b.done_at asc)
    from (select distinct on (r.child_id) r.child_id, r.ms, r.veh, r.party, r.done_at
            from public.kids_race_runs r join public.kids_children c on c.id = r.child_id
           where r.cls = p_cls and (p_week is null or r.week_start = p_week) and c.village_name is not null and c.avatar is not null
           order by r.child_id, r.ms asc, r.done_at asc) b
$$;
revoke all on function public.kids__race_best(date, int) from public, anon, authenticated;

create or replace function public.kids__race_rows(p_week date, p_cls int, p_me uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', c.village_name, 'avatar', c.avatar, 'ms', b.ms, 'veh', b.veh, 'party', b.party,
           'me', c.id = p_me, 'teacher', c.teacher_id is not null) order by b.rank), '[]'::jsonb)
    from public.kids__race_best(p_week, p_cls) b join public.kids_children c on c.id = b.child_id
   where b.rank <= 10
$$;
revoke all on function public.kids__race_rows(date, int, uuid) from public, anon, authenticated;

-- 내 기록 (칸마다 지금까지와 이번 주 가장 빠른 시간)
create or replace function public.kids__race_mine(p_child uuid, p_week date)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object(
           'best', (select min(ms) from public.kids_race_runs where child_id = p_child and cls = k),
           'week_best', (select min(ms) from public.kids_race_runs where child_id = p_child and cls = k and week_start = p_week),
           'runs', (select count(*) from public.kids_race_runs where child_id = p_child and cls = k)) order by k)
    from generate_series(0, 2) k
$$;
revoke all on function public.kids__race_mine(uuid, date) from public, anon, authenticated;

-- 기록판 (칸마다 이번 주, 지금까지 열 명)과 내 기록
create or replace function public.kids_race_book(p_token text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_week date := public.kids__week_of(public.kids__today());
begin
  return jsonb_build_object(
    'week', jsonb_build_array(public.kids__race_rows(v_week, 0, v_id), public.kids__race_rows(v_week, 1, v_id), public.kids__race_rows(v_week, 2, v_id)),
    'all', jsonb_build_array(public.kids__race_rows(null, 0, v_id), public.kids__race_rows(null, 1, v_id), public.kids__race_rows(null, 2, v_id)),
    'mine', public.kids__race_mine(v_id, v_week));
end $$;
revoke all on function public.kids_race_book(text) from public;
grant execute on function public.kids_race_book(text) to anon, authenticated;

-- 경주 한 번이 끝났다. p_veh: 1 자전거, 2 오토바이, 3 자동차, 4 빌린 자전거. p_ms: 세 바퀴 시간, p_party: 함께 달린 사람 수, p_place: 등수
create or replace function public.kids_race_end(p_token text, p_veh int, p_ms int, p_party int default 1, p_place int default 1)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
        v_week date := public.kids__week_of(public.kids__today());
        v_start timestamptz := public.kids__today()::timestamp at time zone 'Asia/Seoul';
        v_party int := coalesce(p_party, 1); v_place int := coalesce(p_place, 1);
        v_cls int := case p_veh when 2 then 1 when 3 then 2 else 0 end;
        v_best int; v_week_best int; v_rank bigint;
begin
  if p_veh is null or p_veh < 1 or p_veh > 4 or p_ms is null or p_ms < public.kids__race_min(v_cls) or p_ms > 600000
     or v_party < 1 or v_party > 4 or v_place < 1 or v_place > v_party then
    raise exception 'BAD_RACE';
  end if;
  if p_veh <= 3 and not exists (select 1 from public.kids_items where child_id = v_id and count > 0
       and item = case p_veh when 1 then 'vh_bike' when 2 then 'vh_moto' else 'vh_car' end) then
    raise exception 'NO_VEH';
  end if;
  if not public.kids__cleared_today(v_id) then raise exception 'PLAY_LOCKED'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_race:' || v_id::text));
  if exists (select 1 from public.kids_race_runs where child_id = v_id and done_at > now() - interval '10 seconds') then
    raise exception 'TOO_FAST';
  end if;
  if (select count(*) from public.kids_race_runs where child_id = v_id and done_at >= v_start) >= 200 then raise exception 'RACE_DAY'; end if;
  select min(ms) into v_best from public.kids_race_runs where child_id = v_id and cls = v_cls;
  select min(ms) into v_week_best from public.kids_race_runs where child_id = v_id and cls = v_cls and week_start = v_week;
  insert into public.kids_race_runs (child_id, veh, cls, ms, party, place, week_start) values (v_id, p_veh, v_cls, p_ms, v_party, v_place, v_week);
  select b.rank into v_rank from public.kids__race_best(v_week, v_cls) b where b.child_id = v_id;
  return jsonb_build_object('cls', v_cls, 'ms', p_ms,
    'best', least(coalesce(v_best, p_ms), p_ms), 'week_best', least(coalesce(v_week_best, p_ms), p_ms),
    'new_best', v_best is null or p_ms < v_best, 'new_week', v_week_best is null or p_ms < v_week_best,
    'rank', v_rank);
end $$;
revoke all on function public.kids_race_end(text, int, int, int, int) from public;
grant execute on function public.kids_race_end(text, int, int, int, int) to anon, authenticated;

-- 기능 목록: race(탈것과 레이싱 섬)를 더한다
create or replace function public.kids_features()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('dish', true, 'comments', true, 'dm', true, 'eat', true, 'bugs', true, 'shop', true,
    'lectio', true, 'photo10', true, 'pets', true, 'home', true, 'feedback', true, 'gift', true, 'sell', true, 'wardrobe', true, 'sea', true,
    'visit', true, 'mail', true, 'qtgate', true, 'teachervillage', true, 'beach', true, 'skip', true, 'ark', true,
    'petname', true, 'farm', true, 'arkboard', true, 'pets3', true, 'hair', true, 'breeds', true, 'skip2', true, 'volley', true, 'expand', true, 'houses', true,
    'hide', true, 'nbr', true, 'rewards', public.kids__rewards(), 'jrope', true, 'jr2', true, 'bath', true, 'hlock', true, 'ropes', true, 'dungeon', true, 'arcade', true,
    'pethouse', true, 'arcoop', true, 'arclevel', true, 'race', true)
$$;
