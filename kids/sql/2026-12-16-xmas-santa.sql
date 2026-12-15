-- 진숲 어린이 마을 — 성탄 꾸미기에 '산타 할아버지' 더하기 (2026-12-16)
-- 건의함에 "산타할아버지 장식 만들어 주지"라는 글이 왔다. 크리스마스 기간이 지나면 쓸모가 줄어드는 바람이라 먼저 했다.
-- 1) 마당 물건 y_xsanta(열매 2개, 1칸×1칸)를 더한다 (js/homeitems.js의 HOME_ITEMS와 같다). 값은 마당 눈사람과 같다.
--    물건 목록이 들어 있는 곳(kids_items 검사, kids__item_price, kids_shop의 값 목록 두 곳, kids__home_items, kids_home_save)은
--    지금 서버에 있는 정의를 읽어서 '전구 아치(y_xarch)' 바로 뒤에 끼워 넣는다. 끼울 자리가 꼭 하나(상점은 둘)가 아니면 멈춘다.
--    이미 들어 있으면 건너뛴다 (다시 실행해도 된다).
-- 2) '성탄 꾸미기 세트'(hx_set, kids_shop_buy의 v_set 여덟 가지)는 바꾸지 않는다. 산타 할아버지는 따로 산다.
-- 할인(kids__sale_price)은 그대로 받는다. 지우는 문장이 없다.

do $patch$
declare d text; n int;
  a_check constant text := '''y_xarch''::text';
  a_price constant text := 'when ''y_xarch'' then 2';
  a_pair constant text := '(''y_xarch'', 2)';
  a_list constant text := '''y_xarch'', ''y_bench''';
begin
  -- 가진 물건 표의 물건 이름 검사
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_items_item_check' and conrelid = 'public.kids_items'::regclass;
  if position('y_xsanta' in d) = 0 then
    n := (length(d) - length(replace(d, a_check, ''))) / length(a_check);
    if n <> 1 then raise exception 'PATCH kids_items_item_check %', n; end if;
    d := replace(d, a_check, a_check || ', ''y_xsanta''::text');
    execute 'alter table public.kids_items drop constraint kids_items_item_check';
    execute 'alter table public.kids_items add constraint kids_items_item_check ' || d;
  end if;
  -- 값
  d := pg_get_functiondef('public.kids__item_price(text)'::regprocedure);
  if position('y_xsanta' in d) = 0 then
    n := (length(d) - length(replace(d, a_price, ''))) / length(a_price);
    if n <> 1 then raise exception 'PATCH kids__item_price %', n; end if;
    execute replace(d, a_price, a_price || ' when ''y_xsanta'' then 2');
  end if;
  -- 상점 값 목록 (할인 값과 원래 값 두 곳)
  d := pg_get_functiondef('public.kids_shop(text)'::regprocedure);
  if position('y_xsanta' in d) = 0 then
    n := (length(d) - length(replace(d, a_pair, ''))) / length(a_pair);
    if n <> 2 then raise exception 'PATCH kids_shop %', n; end if;
    execute replace(d, a_pair, a_pair || ', (''y_xsanta'', 2)');
  end if;
  -- 내 집 물건 목록과 집 저장 검사
  d := pg_get_functiondef('public.kids__home_items(uuid)'::regprocedure);
  if position('y_xsanta' in d) = 0 then
    n := (length(d) - length(replace(d, a_list, ''))) / length(a_list);
    if n <> 1 then raise exception 'PATCH kids__home_items %', n; end if;
    execute replace(d, a_list, '''y_xarch'', ''y_xsanta'', ''y_bench''');
  end if;
  d := pg_get_functiondef('public.kids_home_save(text,jsonb,jsonb,integer)'::regprocedure);
  if position('y_xsanta' in d) = 0 then
    n := (length(d) - length(replace(d, a_list, ''))) / length(a_list);
    if n <> 1 then raise exception 'PATCH kids_home_save %', n; end if;
    execute replace(d, a_list, '''y_xarch'', ''y_xsanta'', ''y_bench''');
  end if;
end $patch$;
