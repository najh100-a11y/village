-- 진숲 어린이 마을 — 애완동물 '특별한 친구'를 크게 만들어 등에 타고 다니게 하면서 값을 열매 30개에서 100개로 올린다
--   pet_lion 사자, pet_tiger 호랑이, pet_bear 반달가슴곰, pet_trex 티라노사우루스, pet_giraffe 기린 (js/pets-data.js와 같다)
-- 팔면 반(50개)을 받는다 (kids_pet_sell은 kids__item_price의 반을 준다). 이미 30개에 데려온 아이는 그대로 가진다.
-- 타고 다니기는 아이 화면과 실시간 메시지(v 5, vl 동물 id)만 쓰고 서버는 쓰지 않는다.
-- 값이 들어 있는 곳(kids__item_price, kids_shop의 값 목록 두 곳)은 지금 서버에 있는 정의를 읽어 바꾼다. 다시 실행해도 된다.
-- sql/2026-11-29-wild-pets.sql 다음에 실행한다.

do $patch$
declare d text; n int; k text;
  v_ids constant text[] := array['pet_lion', 'pet_tiger', 'pet_bear', 'pet_trex', 'pet_giraffe'];
begin
  d := pg_get_functiondef('public.kids__item_price(text)'::regprocedure);
  if position('when ''pet_giraffe'' then 100' in d) = 0 then
    foreach k in array v_ids loop
      n := (length(d) - length(replace(d, 'when ''' || k || ''' then 30', ''))) / length('when ''' || k || ''' then 30');
      if n <> 1 then raise exception 'PATCH kids__item_price % %', k, n; end if;
      d := replace(d, 'when ''' || k || ''' then 30', 'when ''' || k || ''' then 100');
    end loop;
    execute d;
  end if;
  d := pg_get_functiondef('public.kids_shop(text)'::regprocedure);
  if position('(''pet_giraffe'', 100)' in d) = 0 then
    foreach k in array v_ids loop
      n := (length(d) - length(replace(d, '(''' || k || ''', 30)', ''))) / length('(''' || k || ''', 30)');
      if n <> 2 then raise exception 'PATCH kids_shop % %', k, n; end if;
      d := replace(d, '(''' || k || ''', 30)', '(''' || k || ''', 100)');
    end loop;
    execute d;
  end if;
end $patch$;
