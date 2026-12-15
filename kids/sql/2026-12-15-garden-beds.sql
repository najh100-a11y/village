-- 진숲 어린이 마을 — 내 집 마당에 상자 텃밭 놓기 (2026-12-15)
-- 목사님이 아이들이 자기 집 마당에 열매를 내고 밭을 더 만들 수 있게 해 달라고 했다.
-- 1) 마당 물건 '상자 텃밭' y_gbed(열매 10개, 가로 3칸 세로 2칸)를 더한다 (js/homeitems.js의 HOME_ITEMS와 같다).
--    마당 어디에나 놓고, 그 여섯 칸에 씨앗을 심는다. 씨앗을 어느 칸에 심었는지는 지금처럼 아이 화면이 정하고
--    서버는 집 땅 안인지(x -44~12, z -17~12)와 가진 씨앗 수만 본다(kids_home_save). 물 주기와 거두기도 그대로다.
--    물건 목록이 들어 있는 곳(kids_items 검사, kids__item_price, kids_shop의 값 목록 두 곳, kids__home_items, kids_home_save)은
--    지금 서버에 있는 정의를 읽어서 '우체통(y_mailbox)' 바로 뒤에 끼워 넣는다. 끼울 자리가 꼭 하나(상점은 둘)가 아니면 멈춘다.
--    이미 들어 있으면 건너뛴다 (다시 실행해도 된다).
-- 2) 한 아이가 여섯 개까지 가진다 (kids_shop_buy: 넘으면 BED_MAX). 들판 땅(열매 40개에 24포기)과 한 포기 값이 같다.
-- 할인(kids__sale_price)은 그대로 받는다. 지우는 문장이 없다.

do $patch$
declare d text; n int;
  a_check constant text := '''y_mailbox''::text';
  a_price constant text := 'when ''y_mailbox'' then 2';
  a_pair constant text := '(''y_mailbox'', 2)';
  a_list constant text := '''y_mailbox'', ''s_carrot''';
  a_buy constant text := 'if left(p_item, 3) = ''jr_'' and v_have >= 1 then raise exception ''HAVE_ROPE''; end if;';
begin
  -- 가진 물건 표의 물건 이름 검사
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_items_item_check' and conrelid = 'public.kids_items'::regclass;
  if position('y_gbed' in d) = 0 then
    n := (length(d) - length(replace(d, a_check, ''))) / length(a_check);
    if n <> 1 then raise exception 'PATCH kids_items_item_check %', n; end if;
    d := replace(d, a_check, a_check || ', ''y_gbed''::text');
    execute 'alter table public.kids_items drop constraint kids_items_item_check';
    execute 'alter table public.kids_items add constraint kids_items_item_check ' || d;
  end if;
  -- 값
  d := pg_get_functiondef('public.kids__item_price(text)'::regprocedure);
  if position('y_gbed' in d) = 0 then
    n := (length(d) - length(replace(d, a_price, ''))) / length(a_price);
    if n <> 1 then raise exception 'PATCH kids__item_price %', n; end if;
    execute replace(d, a_price, a_price || ' when ''y_gbed'' then 10');
  end if;
  -- 상점 값 목록 (할인 값과 원래 값 두 곳)
  d := pg_get_functiondef('public.kids_shop(text)'::regprocedure);
  if position('y_gbed' in d) = 0 then
    n := (length(d) - length(replace(d, a_pair, ''))) / length(a_pair);
    if n <> 2 then raise exception 'PATCH kids_shop %', n; end if;
    execute replace(d, a_pair, a_pair || ', (''y_gbed'', 10)');
  end if;
  -- 내 집 물건 목록과 집 저장 검사
  d := pg_get_functiondef('public.kids__home_items(uuid)'::regprocedure);
  if position('y_gbed' in d) = 0 then
    n := (length(d) - length(replace(d, a_list, ''))) / length(a_list);
    if n <> 1 then raise exception 'PATCH kids__home_items %', n; end if;
    execute replace(d, a_list, '''y_mailbox'', ''y_gbed'', ''s_carrot''');
  end if;
  d := pg_get_functiondef('public.kids_home_save(text,jsonb,jsonb,integer)'::regprocedure);
  if position('y_gbed' in d) = 0 then
    n := (length(d) - length(replace(d, a_list, ''))) / length(a_list);
    if n <> 1 then raise exception 'PATCH kids_home_save %', n; end if;
    execute replace(d, a_list, '''y_mailbox'', ''y_gbed'', ''s_carrot''');
  end if;
  -- 사기: 상자 텃밭은 여섯 개까지
  d := pg_get_functiondef('public.kids_shop_buy(text,text,integer)'::regprocedure);
  if position('y_gbed' in d) = 0 then
    n := (length(d) - length(replace(d, a_buy, ''))) / length(a_buy);
    if n <> 1 then raise exception 'PATCH kids_shop_buy %', n; end if;
    execute replace(d, a_buy, a_buy || E'\n  if p_item = ''y_gbed'' and v_have + v_n > 6 then raise exception ''BED_MAX''; end if;');
  end if;
end $patch$;
