-- 2027년 10월 통독 이야기와 묵상 26일 치, 암송 구절 4개 (목사님 말씀: "차근차근 12월까지 쭈욱 진행해. 아이들이 이해하기 쉽게")
-- 이야기 원고 묶음 tools/tongdok/2027-10.json은 2월과 같은 방법으로 넣는다(sql/2026-12-26-tongdok-feb.sql).
-- 암송 본문은 대한성서공회 성경읽기(bskorea.or.kr)의 개역개정에서 한 절씩 확인해 그대로 옮겼다.
insert into public.kids_verses (ref, body, version, sort_order, is_published)
select n.ref, n.body, '개역개정', n.so, true from (values
  ('시편 100편 5절', '여호와는 선하시니 그의 인자하심이 영원하고 그의 성실하심이 대대에 이르리로다', 56),
  ('사도행전 16장 31절', '주 예수를 믿으라 그리하면 너와 네 집이 구원을 받으리라', 57),
  ('로마서 5장 8절', '우리가 아직 죄인 되었을 때에 그리스도께서 우리를 위하여 죽으심으로 하나님께서 우리에 대한 자기의 사랑을 확증하셨느니라', 58),
  ('로마서 12장 21절', '악에게 지지 말고 선으로 악을 이기라', 59)) n(ref, body, so)
 where not exists (select 1 from public.kids_verses v where v.ref = n.ref);
update public.kids_weeks w set theme = t.theme, verse_id = v.id, updated_at = now()
  from (values (date '2027-10-03', '대대에 이르는 하나님 사랑', '시편 100편 5절'), ('2027-10-10', '우리 집을 구원하시는 예수님', '사도행전 16장 31절'), ('2027-10-17', '먼저 사랑해 주신 하나님', '로마서 5장 8절'), ('2027-10-24', '선으로 악을 이겨요', '로마서 12장 21절')) t(week, theme, ref)
  join public.kids_verses v on v.ref = t.ref
 where w.week_start = t.week;
