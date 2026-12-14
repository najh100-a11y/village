-- 진숲 어린이 마을 — 탈것 여섯 가지 더하기 (2026-12-14)
-- 1) 탈것 종류 여섯 가지를 더한다 (js/vehicles-data.js와 같다). 같은 칸(자전거·오토바이·자동차) 안의 종류는 모양만 다르다.
--    오토바이 칸: 사이드카 vh_moto_side(170)
--    자동차 칸: 슈퍼카 vh_car_super(300), SUV vh_car_suv(240), 큰 트럭 vh_car_cargo(250), 몬스터 트럭 vh_car_monster(280), 관광버스 vh_car_bus(260)
-- 2) 물건 목록이 들어 있는 곳(kids_items 검사, kids__item_price, kids_shop의 값 목록 두 곳)은 지금 서버에 있는 정의를 읽어서
--    '경주용 자동차(vh_car_racer)' 바로 뒤에 끼워 넣는다. 끼울 자리가 꼭 하나(상점은 둘)가 아니면 멈춘다. 이미 들어 있으면 건너뛴다 (다시 실행해도 된다).
-- 3) 탈것 칸 번호(kids__veh_class)에 새 종류를 더한다 (탈것 꾸미기 저장 kids_vehicle_look_set과 경주 기록 kids_race_end가 이 칸 번호를 쓴다).
-- 4) 애완동물이 탈것에 함께 타는 것은 아이 화면에서만 그린다. 데리고 다니는 동물 목록과 탈것 모양 글자로 자리를 정하므로 서버와 새로 주고받는 것이 없다.
-- 할인(kids__sale_price)과 사기(kids_shop_buy: vh_는 한 가지를 한 번만)는 그대로 쓴다.
-- sql/2026-11-29-vehicle-parts.sql 다음에 실행한다.

-- 탈것 칸 번호: 1 자전거, 2 오토바이, 3 자동차 (탈것이 아니면 null)
create or replace function public.kids__veh_class(p_item text)
returns int language sql immutable set search_path = '' as $$
  select case when p_item in ('vh_bike', 'vh_bike_mtb', 'vh_bike_tri') then 1
              when p_item in ('vh_moto', 'vh_moto_race', 'vh_moto_dirt', 'vh_moto_side') then 2
              when p_item in ('vh_car', 'vh_car_sport', 'vh_car_jeep', 'vh_car_police', 'vh_car_fire', 'vh_car_truck', 'vh_car_racer',
                              'vh_car_super', 'vh_car_suv', 'vh_car_cargo', 'vh_car_monster', 'vh_car_bus') then 3
              else null end
$$;
revoke all on function public.kids__veh_class(text) from public, anon, authenticated;

do $patch$
declare d text; n int;
  v_ids constant text[] := array['vh_moto_side', 'vh_car_super', 'vh_car_suv', 'vh_car_cargo', 'vh_car_monster', 'vh_car_bus'];
  v_prices constant int[] := array[170, 300, 240, 250, 280, 260];
  v_txt text := '''vh_car_racer''::text'; v_price text := 'when ''vh_car_racer'' then 260'; v_pair text := '(''vh_car_racer'', 260)';
  a_txt constant text := '''vh_car_racer''::text'; a_price constant text := 'when ''vh_car_racer'' then 260'; a_pair constant text := '(''vh_car_racer'', 260)';
begin
  if array_length(v_ids, 1) <> array_length(v_prices, 1) then raise exception 'PATCH lists %', array_length(v_ids, 1); end if;
  for n in 1 .. array_length(v_ids, 1) loop
    v_txt := v_txt || ', ''' || v_ids[n] || '''::text';
    v_price := v_price || ' when ''' || v_ids[n] || ''' then ' || v_prices[n];
    v_pair := v_pair || ', (''' || v_ids[n] || ''', ' || v_prices[n] || ')';
  end loop;
  -- 가진 물건 표의 물건 이름 검사
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_items_item_check' and conrelid = 'public.kids_items'::regclass;
  if position('vh_car_bus' in d) = 0 then
    n := (length(d) - length(replace(d, a_txt, ''))) / length(a_txt);
    if n <> 1 then raise exception 'PATCH kids_items_item_check %', n; end if;
    d := replace(d, a_txt, v_txt);
    execute 'alter table public.kids_items drop constraint kids_items_item_check';
    execute 'alter table public.kids_items add constraint kids_items_item_check ' || d;
  end if;
  -- 값
  d := pg_get_functiondef('public.kids__item_price(text)'::regprocedure);
  if position('vh_car_bus' in d) = 0 then
    n := (length(d) - length(replace(d, a_price, ''))) / length(a_price);
    if n <> 1 then raise exception 'PATCH kids__item_price %', n; end if;
    execute replace(d, a_price, v_price);
  end if;
  -- 상점 값 목록 (할인 값과 원래 값 두 곳)
  d := pg_get_functiondef('public.kids_shop(text)'::regprocedure);
  if position('vh_car_bus' in d) = 0 then
    n := (length(d) - length(replace(d, a_pair, ''))) / length(a_pair);
    if n <> 2 then raise exception 'PATCH kids_shop %', n; end if;
    execute replace(d, a_pair, v_pair);
  end if;
end $patch$;
