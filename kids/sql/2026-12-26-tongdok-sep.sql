-- 2027년 9월 통독 이야기와 묵상 26일 치, 암송 구절 4개 (목사님 말씀: "차근차근 12월까지 쭈욱 진행해. 아이들이 이해하기 쉽게")
-- 이야기 원고 묶음 tools/tongdok/2027-09.json은 2월과 같은 방법으로 넣는다(sql/2026-12-26-tongdok-feb.sql).
-- 암송 본문은 대한성서공회 성경읽기(bskorea.or.kr)의 개역개정에서 한 절씩 확인해 그대로 옮겼다.
insert into public.kids_verses (ref, body, version, sort_order, is_published)
select n.ref, n.body, '개역개정', n.so, true from (values
  ('누가복음 6장 36절', '너희 아버지의 자비로우심 같이 너희도 자비로운 자가 되라', 52),
  ('누가복음 12장 32절', '적은 무리여 무서워 말라 너희 아버지께서 그 나라를 너희에게 주시기를 기뻐하시느니라', 53),
  ('누가복음 19장 10절', '인자가 온 것은 잃어버린 자를 찾아 구원하려 함이니라', 54),
  ('사도행전 1장 8절', '오직 성령이 너희에게 임하시면 너희가 권능을 받고 예루살렘과 온 유대와 사마리아와 땅 끝까지 이르러 내 증인이 되리라', 55)) n(ref, body, so)
 where not exists (select 1 from public.kids_verses v where v.ref = n.ref);
update public.kids_weeks w set theme = t.theme, verse_id = v.id, updated_at = now()
  from (values (date '2027-09-05', '아버지처럼 자비롭게', '누가복음 6장 36절'), ('2027-09-12', '무서워 말라, 적은 무리여', '누가복음 12장 32절'), ('2027-09-19', '잃어버린 사람을 찾으시는 예수님', '누가복음 19장 10절'), ('2027-09-26', '땅 끝까지 가는 증인', '사도행전 1장 8절')) t(week, theme, ref)
  join public.kids_verses v on v.ref = t.ref
 where w.week_start = t.week;
