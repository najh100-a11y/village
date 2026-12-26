-- 2027년 6월 통독 이야기와 묵상 26일 치, 암송 구절 4개 (목사님 말씀: "차근차근 12월까지 쭈욱 진행해. 아이들이 이해하기 쉽게")
-- 이야기 원고 묶음 tools/tongdok/2027-06.json은 2월과 같은 방법으로 넣는다(sql/2026-12-26-tongdok-feb.sql).
-- 암송 본문은 대한성서공회 성경읽기(bskorea.or.kr)의 개역개정에서 한 절씩 확인해 그대로 옮겼다.
insert into public.kids_verses (ref, body, version, sort_order, is_published)
select n.ref, n.body, '개역개정', n.so, true from (values
  ('아모스 5장 24절', '오직 정의를 물 같이, 공의를 마르지 않는 강 같이 흐르게 할지어다', 39),
  ('이사야 6장 8절', '내가 여기 있나이다 나를 보내소서', 40),
  ('미가 7장 7절', '오직 나는 여호와를 우러러보며 나를 구원하시는 하나님을 바라보나니 나의 하나님이 나에게 귀를 기울이시리로다', 41),
  ('예레미야 29장 11절', '여호와의 말씀이니라 너희를 향한 나의 생각을 내가 아나니 평안이요 재앙이 아니니라 너희에게 미래와 희망을 주는 것이니라', 42)) n(ref, body, so)
 where not exists (select 1 from public.kids_verses v where v.ref = n.ref);
update public.kids_weeks w set theme = t.theme, verse_id = v.id, updated_at = now()
  from (values (date '2027-06-06', '강물처럼 흐르는 정의', '아모스 5장 24절'), ('2027-06-13', '저를 보내 주세요', '이사야 6장 8절'), ('2027-06-20', '하나님을 바라보아요', '미가 7장 7절'), ('2027-06-27', '평안과 희망을 주시는 하나님', '예레미야 29장 11절')) t(week, theme, ref)
  join public.kids_verses v on v.ref = t.ref
 where w.week_start = t.week;
