-- 진숲 어린이 마을 — 탈것 종류, 색, 부품
-- 1) 탈것 종류 열 가지를 더한다 (js/vehicles-data.js와 같다). 같은 칸(자전거·오토바이·자동차) 안의 종류는 모양만 다르다.
--    자전거 칸: 산악자전거 vh_bike_mtb(70), 세발자전거 vh_bike_tri(60)
--    오토바이 칸: 경주용 오토바이 vh_moto_race(140), 산악 오토바이 vh_moto_dirt(130)
--    자동차 칸: 스포츠카 vh_car_sport(220), 지프 vh_car_jeep(200), 경찰차 vh_car_police(200), 소방차 vh_car_fire(220),
--              꼬마 트럭 vh_car_truck(180), 경주용 자동차 vh_car_racer(260)
-- 2) 부품 스물다섯 가지 (vp_칸_이름). 한 번 사면 산 탈것 어디에나 단다.
--    바퀴 w: 별 20, 꽃 20, 무지개 30, 불꽃 40, 황금 60 / 무늬 s: 줄무늬 8, 하트 10, 별 10, 번호 7 10, 불꽃 12, 번개 12
--    꾸미개 d: 날개 50, 깃발 15, 안테나 공 10, 짐상자 15, 꽃바구니 15 / 부스터 불꽃 f: 파랑·초록·보라·분홍 15, 무지개 30
--    경적 h: 뿌우 12, 삐뽀 15, 꽥꽥 12, 노래 20
--    바퀴(2~5%)와 날개(3%)는 레이싱 섬 경주 빠르기를 조금 올린다(합쳐 8%까지). 경주는 아이 화면에서 하므로 서버는 시간만 살핀다.
--    부스터는 1.3배 2.5초에서 1.2배 3초로 바꿨다(화면). 부품을 다 달고 부스터를 다 써도 평균 빠르기는 가장 빠른 빠르기의 약 1.139배라
--    세 바퀴 가장 짧은 길(약 517.5)로도 자전거 50.5초, 오토바이 37.9초, 자동차 28.4초보다 빠를 수 없다.
--    지금 칸마다 가장 빠를 수 있는 시간(45초, 34초, 25초)이 이보다 짧아서 그대로 둔다.
-- 3) 물건 목록이 들어 있는 곳(kids_items 검사, kids__item_price, kids_shop의 값 목록 두 곳)은 지금 서버에 있는 정의를 읽어서
--    '자동차(vh_car)' 바로 뒤에 끼워 넣는다. 끼울 자리를 못 찾으면 멈춘다. 다시 실행해도 된다.
-- 4) 탈것 모양(색과 단 부품)을 탈것마다 남긴다: kids_vehicle_looks, kids_vehicle_look_set. 상점(kids_shop)이 looks로 돌려준다.
-- 5) 경주 기록(kids_race_end)은 그 칸의 탈것을 하나라도 샀으면 남긴다 (p_veh 1 자전거 칸, 2 오토바이 칸, 3 자동차 칸, 4 빌린 자전거).
-- sql/2026-11-29-race-track2.sql 다음에 실행한다.

-- 탈것 칸 번호: 1 자전거, 2 오토바이, 3 자동차 (탈것이 아니면 null)
create or replace function public.kids__veh_class(p_item text)
returns int language sql immutable set search_path = '' as $$
  select case when p_item in ('vh_bike', 'vh_bike_mtb', 'vh_bike_tri') then 1
              when p_item in ('vh_moto', 'vh_moto_race', 'vh_moto_dirt') then 2
              when p_item in ('vh_car', 'vh_car_sport', 'vh_car_jeep', 'vh_car_police', 'vh_car_fire', 'vh_car_truck', 'vh_car_racer') then 3
              else null end
$$;
revoke all on function public.kids__veh_class(text) from public, anon, authenticated;

-- 탈것 모양: 탈것마다 { c: 색 번호 0~11, w·s·d·f·h: 그 칸에 단 부품 id 또는 '' }
create table if not exists public.kids_vehicle_looks (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  item text not null,
  look jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (child_id, item));
alter table public.kids_vehicle_looks enable row level security;
revoke all on public.kids_vehicle_looks from public, anon, authenticated;

create or replace function public.kids__veh_looks(p_child uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_object_agg(item, look) from public.kids_vehicle_looks where child_id = p_child), '{}'::jsonb)
$$;
revoke all on function public.kids__veh_looks(uuid) from public, anon, authenticated;

do $patch$
declare d text; n int;
  v_ids constant text[] := array['vh_bike_mtb', 'vh_bike_tri', 'vh_moto_race', 'vh_moto_dirt', 'vh_car_sport', 'vh_car_jeep', 'vh_car_police', 'vh_car_fire', 'vh_car_truck', 'vh_car_racer',
    'vp_w_star', 'vp_w_flower', 'vp_w_rainbow', 'vp_w_fire', 'vp_w_gold', 'vp_s_stripe', 'vp_s_heart', 'vp_s_star', 'vp_s_num', 'vp_s_fire', 'vp_s_bolt',
    'vp_d_wing', 'vp_d_flag', 'vp_d_ball', 'vp_d_box', 'vp_d_flower', 'vp_f_blue', 'vp_f_green', 'vp_f_purple', 'vp_f_pink', 'vp_f_rainbow',
    'vp_h_truck', 'vp_h_siren', 'vp_h_duck', 'vp_h_music'];
  v_prices constant int[] := array[70, 60, 140, 130, 220, 200, 200, 220, 180, 260,
    20, 20, 30, 40, 60, 8, 10, 10, 10, 12, 12,
    50, 15, 10, 15, 15, 15, 15, 15, 15, 30,
    12, 15, 12, 20];
  v_txt text := '''vh_car''::text'; v_price text := 'when ''vh_car'' then 150'; v_pair text := '(''vh_car'', 150)';
begin
  if array_length(v_ids, 1) <> array_length(v_prices, 1) then raise exception 'PATCH lists %', array_length(v_ids, 1); end if;
  for n in 1 .. array_length(v_ids, 1) loop
    v_txt := v_txt || ', ''' || v_ids[n] || '''::text';
    v_price := v_price || ' when ''' || v_ids[n] || ''' then ' || v_prices[n];
    v_pair := v_pair || ', (''' || v_ids[n] || ''', ' || v_prices[n] || ')';
  end loop;
  -- 가진 물건 표의 물건 이름 검사
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_items_item_check' and conrelid = 'public.kids_items'::regclass;
  if position('vh_car_racer' in d) = 0 then
    n := (length(d) - length(replace(d, '''vh_car''::text', ''))) / length('''vh_car''::text');
    if n <> 1 then raise exception 'PATCH kids_items_item_check %', n; end if;
    d := replace(d, '''vh_car''::text', v_txt);
    execute 'alter table public.kids_items drop constraint kids_items_item_check';
    execute 'alter table public.kids_items add constraint kids_items_item_check ' || d;
  end if;
  -- 값
  d := pg_get_functiondef('public.kids__item_price(text)'::regprocedure);
  if position('vh_car_racer' in d) = 0 then
    n := (length(d) - length(replace(d, 'when ''vh_car'' then 150', ''))) / length('when ''vh_car'' then 150');
    if n <> 1 then raise exception 'PATCH kids__item_price %', n; end if;
    execute replace(d, 'when ''vh_car'' then 150', v_price);
  end if;
  -- 상점 값 목록 (할인 값과 원래 값 두 곳)
  d := pg_get_functiondef('public.kids_shop(text)'::regprocedure);
  if position('vh_car_racer' in d) = 0 then
    n := (length(d) - length(replace(d, '(''vh_car'', 150)', ''))) / length('(''vh_car'', 150)');
    if n <> 2 then raise exception 'PATCH kids_shop %', n; end if;
    d := replace(d, '(''vh_car'', 150)', v_pair);
    -- 탈것 모양도 돌려준다
    n := (length(d) - length(replace(d, '''sell'', public.kids__sell_info(v_id))', ''))) / length('''sell'', public.kids__sell_info(v_id))');
    if n <> 1 then raise exception 'PATCH kids_shop looks %', n; end if;
    d := replace(d, '''sell'', public.kids__sell_info(v_id))', '''sell'', public.kids__sell_info(v_id), ''looks'', public.kids__veh_looks(v_id))');
    execute d;
  end if;
end $patch$;

-- 탈것 모양 바꾸기: 산 탈것에, 산 부품만 단다. 색은 공짜
create or replace function public.kids_vehicle_look_set(p_token text, p_item text, p_look jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_c int; v_out jsonb; k text; v text;
begin
  if public.kids__veh_class(p_item) is null then raise exception 'BAD_ITEM'; end if;
  if not exists (select 1 from public.kids_items where child_id = v_id and item = p_item and count > 0) then raise exception 'NO_VEH'; end if;
  if p_look is null or jsonb_typeof(p_look) <> 'object' or coalesce(p_look->>'c', '') !~ '^[0-9]{1,2}$' then raise exception 'BAD_LOOK'; end if;
  v_c := (p_look->>'c')::int;
  if v_c > 11 then raise exception 'BAD_LOOK'; end if;
  v_out := jsonb_build_object('c', v_c);
  foreach k in array array['w', 's', 'd', 'f', 'h'] loop
    if p_look ? k and jsonb_typeof(p_look->k) not in ('string', 'null') then raise exception 'BAD_LOOK'; end if;
    v := coalesce(p_look->>k, '');
    if v <> '' then
      if left(v, 5) <> 'vp_' || k || '_' then raise exception 'BAD_LOOK'; end if;
      if not exists (select 1 from public.kids_items where child_id = v_id and item = v and count > 0) then raise exception 'NO_PART'; end if;
    end if;
    v_out := v_out || jsonb_build_object(k, v);
  end loop;
  insert into public.kids_vehicle_looks (child_id, item, look, updated_at) values (v_id, p_item, v_out, now())
    on conflict (child_id, item) do update set look = excluded.look, updated_at = now();
  return jsonb_build_object('looks', public.kids__veh_looks(v_id));
end $$;
revoke all on function public.kids_vehicle_look_set(text, text, jsonb) from public;
grant execute on function public.kids_vehicle_look_set(text, text, jsonb) to anon, authenticated;

-- 사기: 탈것(vh_)과 부품(vp_)도 한 가지는 한 번만 산다 (나머지는 그대로)
create or replace function public.kids_shop_buy(p_token text, p_item text, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_price int := public.kids__sale_price(p_item); v_n int := coalesce(p_n, 1); v_have int;
        v_one boolean := left(coalesce(p_item, ''), 4) = 'pet_' or left(coalesce(p_item, ''), 3) in ('av_', 'hs_', 'jr_', 'vh_', 'vp_');
begin
  if v_one then v_n := 1; end if;
  if v_price is null or v_n < 1 or v_n > 5 then raise exception 'BAD_ITEM'; end if;
  select coalesce((select count from public.kids_items where child_id = v_id and item = p_item), 0) into v_have;
  if left(p_item, 4) = 'pet_' and v_have >= 1 then raise exception 'HAVE_PET'; end if;
  if left(p_item, 3) in ('av_', 'vh_', 'vp_') and v_have >= 1 then raise exception 'HAVE_ITEM'; end if;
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
revoke all on function public.kids_shop_buy(text, text, integer) from public;
grant execute on function public.kids_shop_buy(text, text, integer) to anon, authenticated;

-- 경주 한 번이 끝났다 (지금 경주로). p_veh: 1 자전거 칸, 2 오토바이 칸, 3 자동차 칸, 4 빌린 자전거. 그 칸 탈것을 하나라도 샀어야 한다
create or replace function public.kids_race_end(p_token text, p_veh int, p_ms int, p_party int default 1, p_place int default 1)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
        v_week date := public.kids__week_of(public.kids__today());
        v_start timestamptz := public.kids__today()::timestamp at time zone 'Asia/Seoul';
        v_party int := coalesce(p_party, 1); v_place int := coalesce(p_place, 1);
        v_cls int := case p_veh when 2 then 1 when 3 then 2 else 0 end;
        v_track int := public.kids__race_track();
        v_best int; v_week_best int; v_rank bigint;
begin
  if p_veh is null or p_veh < 1 or p_veh > 4 or p_ms is null or p_ms < public.kids__race_min(v_cls) or p_ms > 600000
     or v_party < 1 or v_party > 4 or v_place < 1 or v_place > v_party then
    raise exception 'BAD_RACE';
  end if;
  if p_veh <= 3 and not exists (select 1 from public.kids_items where child_id = v_id and count > 0 and public.kids__veh_class(item) = p_veh) then
    raise exception 'NO_VEH';
  end if;
  if not public.kids__cleared_today(v_id) then raise exception 'PLAY_LOCKED'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_race:' || v_id::text));
  if exists (select 1 from public.kids_race_runs where child_id = v_id and done_at > now() - interval '10 seconds') then
    raise exception 'TOO_FAST';
  end if;
  if (select count(*) from public.kids_race_runs where child_id = v_id and done_at >= v_start) >= 200 then raise exception 'RACE_DAY'; end if;
  select min(ms) into v_best from public.kids_race_runs where child_id = v_id and track = v_track and cls = v_cls;
  select min(ms) into v_week_best from public.kids_race_runs where child_id = v_id and track = v_track and cls = v_cls and week_start = v_week;
  insert into public.kids_race_runs (child_id, veh, cls, ms, party, place, week_start, track) values (v_id, p_veh, v_cls, p_ms, v_party, v_place, v_week, v_track);
  select b.rank into v_rank from public.kids__race_best(v_week, v_cls) b where b.child_id = v_id;
  return jsonb_build_object('cls', v_cls, 'ms', p_ms,
    'best', least(coalesce(v_best, p_ms), p_ms), 'week_best', least(coalesce(v_week_best, p_ms), p_ms),
    'new_best', v_best is null or p_ms < v_best, 'new_week', v_week_best is null or p_ms < v_week_best,
    'rank', v_rank);
end $$;
revoke all on function public.kids_race_end(text, int, int, int, int) from public;
grant execute on function public.kids_race_end(text, int, int, int, int) to anon, authenticated;
