-- 2027년 7월 통독 이야기와 묵상 27일 치, 암송 구절 4개 (목사님 말씀: "차근차근 12월까지 쭈욱 진행해. 아이들이 이해하기 쉽게")
-- 이야기 원고 묶음 tools/tongdok/2027-07.json은 2월과 같은 방법으로 넣는다(sql/2026-12-26-tongdok-feb.sql).
-- 암송 본문은 대한성서공회 성경읽기(bskorea.or.kr)의 개역개정에서 한 절씩 확인해 그대로 옮겼다.
insert into public.kids_verses (ref, body, version, sort_order, is_published)
select n.ref, n.body, '개역개정', n.so, true from (values
  ('예레미야애가 3장 22-23절', '여호와의 인자와 긍휼이 무궁하시므로 우리가 진멸되지 아니함이니이다 이것들이 아침마다 새로우니 주의 성실하심이 크시도소이다', 43),
  ('에스겔 36장 26절', '또 새 영을 너희 속에 두고 새 마음을 너희에게 주되 너희 육신에서 굳은 마음을 제거하고 부드러운 마음을 줄 것이며', 44),
  ('이사야 53장 5절', '그가 찔림은 우리의 허물 때문이요 그가 상함은 우리의 죄악 때문이라 그가 징계를 받으므로 우리는 평화를 누리고 그가 채찍에 맞으므로 우리는 나음을 받았도다', 45),
  ('시편 126편 5절', '눈물을 흘리며 씨를 뿌리는 자는 기쁨으로 거두리로다', 46)) n(ref, body, so)
 where not exists (select 1 from public.kids_verses v where v.ref = n.ref);
update public.kids_weeks w set theme = t.theme, verse_id = v.id, updated_at = now()
  from (values (date '2027-07-04', '아침마다 새로운 사랑', '예레미야애가 3장 22-23절'), ('2027-07-11', '부드러운 새 마음', '에스겔 36장 26절'), ('2027-07-18', '우리를 낫게 하신 상처', '이사야 53장 5절'), ('2027-07-25', '눈물로 뿌리고 기쁨으로 거두고', '시편 126편 5절')) t(week, theme, ref)
  join public.kids_verses v on v.ref = t.ref
 where w.week_start = t.week;
