-- 진숲 어린이 마을 — 성탄 꾸미기 집 물건과 세트
-- 1) 집 꾸미기 물건 여덟 가지를 상점에 더한다 (js/homeitems.js와 같다. 값이 싸다):
--    집 안: 크리스마스 트리 h_xtree(3), 선물 상자 h_xgifts(1), 대림절 초 h_xadvent(2), 성탄 구유 h_xcrib(3), 화환 받침 h_xwreath(1)
--    마당: 눈사람 y_xsnowman(2), 마당 트리 y_xtree(3), 전구 아치 y_xarch(2)
--    물건 목록이 들어 있는 곳(kids_items 검사, kids__item_price, kids_shop의 값 목록 두 곳, kids__home_items, kids_home_save)은
--    지금 서버에 있는 정의를 읽어서 '병아리 둥지(y_nest)' 바로 뒤에 새 물건을 끼워 넣는다. 끼울 자리를 못 찾으면 멈춘다.
-- 2) 성탄 꾸미기 세트 hx_set (열매 10개, 따로 사면 17개): 한 번 사면 여덟 가지를 하나씩 가방에 넣는다. 세트 자체는 가방에 남지 않는다.
--    값(kids__item_price)과 상점 값 목록에 넣어 할인도 똑같이 받고, kids_shop_buy가 세트를 풀어 넣는다
--    (한 번에 하나, 여덟 가지 가운데 하나라도 이미 99개면 BAG_FULL). 산 기록은 kids_shop_log에 hx_set 한 줄로 남는다.
-- 3) 기능 목록에 xmashome을 더한다. 화면은 크리스마스 기간(대림절 첫째 주일~1월 6일)에만 상점에 '🎄 성탄' 칸을 보인다.
-- 다시 실행해도 된다.

do $patch$
declare d text; n int;
  v_ids constant text[] := array['h_xtree', 'h_xgifts', 'h_xadvent', 'h_xcrib', 'h_xwreath', 'y_xsnowman', 'y_xtree', 'y_xarch'];
  v_prices constant int[] := array[3, 1, 2, 3, 1, 2, 3, 2];
  v_txt text := '''y_nest''::text'; v_list text := '''y_nest'', '; v_price text := 'when ''y_nest'' then 4'; v_pair text := '(''y_nest'', 4)';
  i int;
begin
  for i in 1 .. array_length(v_ids, 1) loop
    v_txt := v_txt || ', ''' || v_ids[i] || '''::text';
    v_list := v_list || '''' || v_ids[i] || ''', ';
    v_price := v_price || ' when ''' || v_ids[i] || ''' then ' || v_prices[i];
    v_pair := v_pair || ', (''' || v_ids[i] || ''', ' || v_prices[i] || ')';
  end loop;
  v_price := v_price || ' when ''hx_set'' then 10';
  v_pair := v_pair || ', (''hx_set'', 10)';
  -- 가진 물건 표의 물건 이름 검사 (세트는 가방에 들어가지 않으므로 넣지 않는다)
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_items_item_check' and conrelid = 'public.kids_items'::regclass;
  if position('h_xtree' in d) = 0 then
    n := (length(d) - length(replace(d, '''y_nest''::text', ''))) / length('''y_nest''::text');
    if n <> 1 then raise exception 'PATCH kids_items_item_check %', n; end if;
    execute 'alter table public.kids_items drop constraint kids_items_item_check';
    execute 'alter table public.kids_items add constraint kids_items_item_check ' || replace(d, '''y_nest''::text', v_txt);
  end if;
  -- 값
  d := pg_get_functiondef('public.kids__item_price(text)'::regprocedure);
  if position('h_xtree' in d) = 0 then
    n := (length(d) - length(replace(d, 'when ''y_nest'' then 4', ''))) / length('when ''y_nest'' then 4');
    if n <> 1 then raise exception 'PATCH kids__item_price %', n; end if;
    execute replace(d, 'when ''y_nest'' then 4', v_price);
  end if;
  -- 상점 값 목록 (할인 값과 원래 값 두 곳)
  d := pg_get_functiondef('public.kids_shop(text)'::regprocedure);
  if position('h_xtree' in d) = 0 then
    n := (length(d) - length(replace(d, '(''y_nest'', 4)', ''))) / length('(''y_nest'', 4)');
    if n <> 2 then raise exception 'PATCH kids_shop %', n; end if;
    execute replace(d, '(''y_nest'', 4)', v_pair);
  end if;
  -- 집에 놓을 수 있는 물건 (가방 목록과 집 저장)
  d := pg_get_functiondef('public.kids__home_items(uuid)'::regprocedure);
  if position('h_xtree' in d) = 0 then
    n := (length(d) - length(replace(d, '''y_nest'', ', ''))) / length('''y_nest'', ');
    if n <> 1 then raise exception 'PATCH kids__home_items %', n; end if;
    execute replace(d, '''y_nest'', ', v_list);
  end if;
  d := pg_get_functiondef('public.kids_home_save(text, jsonb, jsonb, integer)'::regprocedure);
  if position('h_xtree' in d) = 0 then
    n := (length(d) - length(replace(d, '''y_nest'', ', ''))) / length('''y_nest'', ');
    if n <> 1 then raise exception 'PATCH kids_home_save %', n; end if;
    execute replace(d, '''y_nest'', ', v_list);
  end if;
  -- 기능 목록
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position('xmashome' in d) = 0 then
    n := (length(d) - length(replace(d, '''race'', true)', ''))) / length('''race'', true)');
    if n <> 1 then raise exception 'PATCH kids_features %', n; end if;
    execute replace(d, '''race'', true)', '''race'', true, ''xmashome'', true)');
  end if;
end $patch$;

-- 사기: 성탄 꾸미기 세트(hx_set)를 풀어 넣는 것만 더했다 (나머지는 그대로)
create or replace function public.kids_shop_buy(p_token text, p_item text, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_price int := public.kids__sale_price(p_item); v_n int := coalesce(p_n, 1); v_have int;
        v_one boolean := left(coalesce(p_item, ''), 4) = 'pet_' or left(coalesce(p_item, ''), 3) in ('av_', 'hs_', 'jr_', 'vh_', 'vp_', 'hx_');
        v_set constant text[] := array['h_xtree', 'h_xgifts', 'h_xadvent', 'h_xcrib', 'h_xwreath', 'y_xsnowman', 'y_xtree', 'y_xarch'];
begin
  if v_one then v_n := 1; end if;
  if v_price is null or v_n < 1 or v_n > 5 then raise exception 'BAD_ITEM'; end if;
  if p_item = 'hx_set' then
    if exists (select 1 from public.kids_items where child_id = v_id and item = any(v_set) and count >= 99) then raise exception 'BAG_FULL'; end if;
    update public.kids_children set fruits = fruits - v_price where id = v_id and fruits >= v_price;
    if not found then raise exception 'NO_FRUIT'; end if;
    insert into public.kids_items (child_id, item, count) select v_id, s, 1 from unnest(v_set) s
      on conflict (child_id, item) do update set count = public.kids_items.count + 1;
    insert into public.kids_shop_log (child_id, item, n, price) values (v_id, p_item, 1, v_price);
    return public.kids_shop(p_token);
  end if;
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
