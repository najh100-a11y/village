-- 진숲 어린이 마을 — 애완동물 '특별한 친구' 다섯 (아기 사자, 호랑이, 반달가슴곰, 티라노사우루스, 기린)
-- 값은 다른 동물과 같이 열매 30개이고, 팔면 반(15개)을 받는다. 데려오기, 데리고 다니기(세 마리까지), 이름 짓기, 팔기, 선물하기는 다른 동물과 똑같다.
--   pet_lion 사자, pet_tiger 호랑이, pet_bear 반달가슴곰, pet_trex 티라노사우루스, pet_giraffe 기린 (js/pets-data.js와 같다)
-- 동물 목록이 들어 있는 다섯 곳(kids_items 검사, kids_gifts 검사, kids__item_price, kids_shop의 값 목록 두 곳, kids_pet_gift)은
-- 지금 서버에 있는 정의를 읽어 '큰유황앵무(pet_cockatoo)' 바로 뒤에 끼워 넣는다. 끼울 자리를 못 찾으면 멈춘다. 다시 실행해도 된다.
-- 집에서 쉬는 동물(kids__rest_pets), 데리고 다니기(kids_pets_set), 팔기(kids_pet_sell), 이름 짓기는 'pet_'으로 시작하는 가진 물건을 보므로 그대로 둔다.

do $patch$
declare d text; n int;
  v_ids constant text[] := array['pet_lion', 'pet_tiger', 'pet_bear', 'pet_trex', 'pet_giraffe'];
  v_txt text := '''pet_cockatoo''::text'; v_price text := 'when ''pet_cockatoo'' then 30'; v_pair text := '(''pet_cockatoo'', 30)'; v_list text := '''pet_cockatoo''';
  k text;
begin
  foreach k in array v_ids loop
    v_txt := v_txt || ', ''' || k || '''::text';
    v_price := v_price || ' when ''' || k || ''' then 30';
    v_pair := v_pair || ', (''' || k || ''', 30)';
    v_list := v_list || ', ''' || k || '''';
  end loop;
  -- 가진 물건 표와 선물 표의 물건 이름 검사
  foreach k in array array['kids_items', 'kids_gifts'] loop
    select pg_get_constraintdef(oid) into d from pg_constraint where conname = k || '_item_check' and conrelid = ('public.' || k)::regclass;
    if d is null then raise exception 'PATCH % check missing', k; end if;
    if position('pet_giraffe' in d) = 0 then
      n := (length(d) - length(replace(d, '''pet_cockatoo''::text', ''))) / length('''pet_cockatoo''::text');
      if n <> 1 then raise exception 'PATCH % check %', k, n; end if;
      execute format('alter table public.%I drop constraint %I', k, k || '_item_check');
      execute format('alter table public.%I add constraint %I ', k, k || '_item_check') || replace(d, '''pet_cockatoo''::text', v_txt);
    end if;
  end loop;
  -- 값
  d := pg_get_functiondef('public.kids__item_price(text)'::regprocedure);
  if position('pet_giraffe' in d) = 0 then
    n := (length(d) - length(replace(d, 'when ''pet_cockatoo'' then 30', ''))) / length('when ''pet_cockatoo'' then 30');
    if n <> 1 then raise exception 'PATCH kids__item_price %', n; end if;
    execute replace(d, 'when ''pet_cockatoo'' then 30', v_price);
  end if;
  -- 상점 값 목록 (할인 값과 원래 값 두 곳)
  d := pg_get_functiondef('public.kids_shop(text)'::regprocedure);
  if position('pet_giraffe' in d) = 0 then
    n := (length(d) - length(replace(d, '(''pet_cockatoo'', 30)', ''))) / length('(''pet_cockatoo'', 30)');
    if n <> 2 then raise exception 'PATCH kids_shop %', n; end if;
    execute replace(d, '(''pet_cockatoo'', 30)', v_pair);
  end if;
  -- 동물 선물하기의 동물 목록
  d := pg_get_functiondef('public.kids_pet_gift(text,uuid,text,text)'::regprocedure);
  if position('pet_giraffe' in d) = 0 then
    n := (length(d) - length(replace(d, '''pet_cockatoo''', ''))) / length('''pet_cockatoo''');
    if n <> 1 then raise exception 'PATCH kids_pet_gift %', n; end if;
    execute replace(d, '''pet_cockatoo''', v_list);
  end if;
end $patch$;
