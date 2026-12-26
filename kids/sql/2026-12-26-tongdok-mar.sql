-- 2027년 3월 통독 이야기와 묵상 27일 치, 암송 구절 다섯 (목사님 말씀: "3월도 작성 해보자")
-- 이야기 원고 묶음 tools/tongdok/2027-03.json은 2월과 같은 방법으로 넣는다(sql/2026-12-26-tongdok-feb.sql).
-- 암송 본문은 대한성서공회 성경읽기(bskorea.or.kr)의 개역개정에서 한 절씩 확인해 그대로 옮겼다.
insert into public.kids_verses (ref, body, version, sort_order, is_published)
select n.ref, n.body, '개역개정', n.so, true from (values
  ('시편 90편 12절', '우리에게 우리 날 계수함을 가르치사 지혜로운 마음을 얻게 하소서', 25),
  ('출애굽기 14장 14절', '여호와께서 너희를 위하여 싸우시리니 너희는 가만히 있을지니라', 26),
  ('레위기 19장 18절', '원수를 갚지 말며 동포를 원망하지 말며 네 이웃 사랑하기를 네 자신과 같이 사랑하라 나는 여호와이니라', 27),
  ('요한복음 3장 14-15절', '모세가 광야에서 뱀을 든 것 같이 인자도 들려야 하리니 이는 그를 믿는 자마다 영생을 얻게 하려 하심이니라', 28),
  ('신명기 6장 5절', '너는 마음을 다하고 뜻을 다하고 힘을 다하여 네 하나님 여호와를 사랑하라', 29)) n(ref, body, so)
 where not exists (select 1 from public.kids_verses v where v.ref = n.ref);
update public.kids_weeks w set theme = t.theme, verse_id = v.id, updated_at = now()
  from (values (date '2027-02-28', '우리 소리를 들으시는 하나님', '시편 90편 12절'), ('2027-03-07', '바다를 여신 하나님', '출애굽기 14장 14절'), ('2027-03-14', '거룩한 백성으로 부르신 하나님', '레위기 19장 18절'), ('2027-03-21', '쳐다보면 살아요', '요한복음 3장 14-15절'), ('2027-03-28', '마음을 다해 사랑하여라', '신명기 6장 5절')) t(week, theme, ref)
  join public.kids_verses v on v.ref = t.ref
 where w.week_start = t.week;
