-- 2027년 12월 통독 이야기와 묵상 27일 치, 암송 구절 4개 (목사님 말씀: "차근차근 12월까지 쭈욱 진행해. 아이들이 이해하기 쉽게")
-- 이야기 원고 묶음 tools/tongdok/2027-12.json은 2월과 같은 방법으로 넣는다(sql/2026-12-26-tongdok-feb.sql).
-- 암송 본문은 대한성서공회 성경읽기(bskorea.or.kr)의 개역개정에서 한 절씩 확인해 그대로 옮겼다.
insert into public.kids_verses (ref, body, version, sort_order, is_published)
select n.ref, n.body, '개역개정', n.so, true from (values
  ('히브리서 10장 24절', '서로 돌아보아 사랑과 선행을 격려하며', 65),
  ('히브리서 13장 8절', '예수 그리스도는 어제나 오늘이나 영원토록 동일하시니라', 66),
  ('요한일서 4장 9절', '하나님의 사랑이 우리에게 이렇게 나타난 바 되었으니 하나님이 자기의 독생자를 세상에 보내심은 그로 말미암아 우리를 살리려 하심이라', 67),
  ('요한계시록 21장 5절', '보라 내가 만물을 새롭게 하노라', 68)) n(ref, body, so)
 where not exists (select 1 from public.kids_verses v where v.ref = n.ref);
update public.kids_weeks w set theme = t.theme, verse_id = v.id, updated_at = now()
  from (values (date '2027-12-05', '서로 돌아보아요', '히브리서 10장 24절'), ('2027-12-12', '언제나 같으신 예수님', '히브리서 13장 8절'), ('2027-12-19', '아들을 보내신 사랑', '요한일서 4장 9절'), ('2027-12-26', '모든 것이 새로워져요', '요한계시록 21장 5절')) t(week, theme, ref)
  join public.kids_verses v on v.ref = t.ref
 where w.week_start = t.week;
