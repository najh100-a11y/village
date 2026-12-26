-- 2027년 5월 통독 이야기와 묵상 26일 치, 암송 구절 5개 (목사님 말씀: "차근차근 12월까지 쭈욱 진행해. 아이들이 이해하기 쉽게")
-- 이야기 원고 묶음 tools/tongdok/2027-05.json은 2월과 같은 방법으로 넣는다(sql/2026-12-26-tongdok-feb.sql).
-- 암송 본문은 대한성서공회 성경읽기(bskorea.or.kr)의 개역개정에서 한 절씩 확인해 그대로 옮겼다.
insert into public.kids_verses (ref, body, version, sort_order, is_published)
select n.ref, n.body, '개역개정', n.so, true from (values
  ('사무엘상 16장 7절', '사람은 외모를 보거니와 나 여호와는 중심을 보느니라', 34),
  ('시편 63편 3절', '주의 인자하심이 생명보다 나으므로 내 입술이 주를 찬양할 것이라', 35),
  ('시편 51편 10절', '하나님이여 내 속에 정한 마음을 창조하시고 내 안에 정직한 영을 새롭게 하소서', 36),
  ('열왕기상 3장 9절', '듣는 마음을 종에게 주사 주의 백성을 재판하여 선악을 분별하게 하옵소서', 37),
  ('잠언 1장 7절', '여호와를 경외하는 것이 지식의 근본이거늘 미련한 자는 지혜와 훈계를 멸시하느니라', 38)) n(ref, body, so)
 where not exists (select 1 from public.kids_verses v where v.ref = n.ref);
update public.kids_weeks w set theme = t.theme, verse_id = v.id, updated_at = now()
  from (values (date '2027-05-02', '마음을 보시는 하나님', '사무엘상 16장 7절'), ('2027-05-09', '생명보다 좋은 하나님의 사랑', '시편 63편 3절'), ('2027-05-16', '깨끗한 마음을 주세요', '시편 51편 10절'), ('2027-05-23', '듣는 마음을 주세요', '열왕기상 3장 9절'), ('2027-05-30', '하나님을 높이는 지혜', '잠언 1장 7절')) t(week, theme, ref)
  join public.kids_verses v on v.ref = t.ref
 where w.week_start = t.week;
