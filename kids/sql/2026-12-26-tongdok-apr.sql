-- 2027년 4월 통독 이야기와 묵상 26일 치, 암송 구절 4개 (목사님 말씀: "차근차근 12월까지 쭈욱 진행해. 아이들이 이해하기 쉽게")
-- 이야기 원고 묶음 tools/tongdok/2027-04.json은 2월과 같은 방법으로 넣는다(sql/2026-12-26-tongdok-feb.sql).
-- 암송 본문은 대한성서공회 성경읽기(bskorea.or.kr)의 개역개정에서 한 절씩 확인해 그대로 옮겼다.
insert into public.kids_verses (ref, body, version, sort_order, is_published)
select n.ref, n.body, '개역개정', n.so, true from (values
  ('신명기 31장 8절', '그리하면 여호와 그가 네 앞에서 가시며 너와 함께 하사 너를 떠나지 아니하시며 버리지 아니하시리니 너는 두려워하지 말라 놀라지 말라', 30),
  ('여호수아 24장 15절', '너희가 섬길 자를 오늘 택하라 오직 나와 내 집은 여호와를 섬기겠노라', 31),
  ('시편 107편 1절', '여호와께 감사하라 그는 선하시며 그 인자하심이 영원함이로다', 32),
  ('사무엘상 2장 2절', '여호와와 같이 거룩하신 이가 없으시니 이는 주 밖에 다른 이가 없고 우리 하나님 같은 반석도 없으심이니이다', 33)) n(ref, body, so)
 where not exists (select 1 from public.kids_verses v where v.ref = n.ref);
update public.kids_weeks w set theme = t.theme, verse_id = v.id, updated_at = now()
  from (values (date '2027-04-04', '떠나지 않으시는 하나님', '신명기 31장 8절'), ('2027-04-11', '우리 집은 하나님을 섬겨요', '여호수아 24장 15절'), ('2027-04-18', '부르짖으면 들으시는 하나님', '시편 107편 1절'), ('2027-04-25', '반석이신 하나님', '사무엘상 2장 2절')) t(week, theme, ref)
  join public.kids_verses v on v.ref = t.ref
 where w.week_start = t.week;
