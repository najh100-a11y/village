-- 진숲 어린이 마을 — 크리스마스 선물 뒤에 가입한 아이에게도 열매 300개 (2026-12-20)
-- 목사님: "마을에 오늘 가입한 사람에게도 열매 300개 줘".
-- 12월 20일 10:00 선물(sql/2026-12-10-xmas-gift-sale.sql, 22명) 뒤에 가입해 선물을 받지 못한 아이에게 같은 방식으로 준다.
-- 오늘(서울 날짜) 가입했고 'xmas' 선물이 아직 없는 아이만 받는다. 보낸 사람은 목사님 주민(나목사), 인사 'xmas',
-- 번 열매(십일조 계산)로 세지 않는다. kids_config 'xmas_gift_2026_late'에 준 시각과 아이 수를 남긴다(다시 부르면 이어 적는다).
-- 서울 15:12에 롤백 시험(1명, 0개에서 300개, 선물함 한 줄, 빠진 아이 0명) 뒤 적용했다. 그때 받은 아이는 1명이다.
-- 지우는 문장이 없다.
do $g$
declare v_from uuid; v_n int;
begin
  perform set_config('kids.no_income', '1', true);
  select id into v_from from public.kids_children where teacher_id is not null order by created_at, id limit 1;
  if v_from is null then raise exception 'NO_RESIDENT'; end if;
  with t as (update public.kids_children c set fruits = fruits + 300
      where c.teacher_id is null and c.created_at >= timestamptz '2026-12-20 00:00:00+09'
        and not exists (select 1 from public.kids_gifts g where g.to_child = c.id and g.msg = 'xmas')
      returning id)
  insert into public.kids_gifts (from_child, to_child, n, msg) select v_from, t.id, 300, 'xmas' from t;
  get diagnostics v_n = row_count;
  insert into public.kids_config (key, value)
    values ('xmas_gift_2026_late', to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM-DD HH24:MI') || ' ' || v_n || '명 (12월 20일 선물 뒤 가입)')
    on conflict (key) do update set value = public.kids_config.value || ', ' || excluded.value;
end $g$;
