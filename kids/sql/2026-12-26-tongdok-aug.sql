-- 2027년 8월 통독 이야기와 묵상 26일 치, 암송 구절 5개 (목사님 말씀: "차근차근 12월까지 쭈욱 진행해. 아이들이 이해하기 쉽게")
-- 이야기 원고 묶음 tools/tongdok/2027-08.json은 2월과 같은 방법으로 넣는다(sql/2026-12-26-tongdok-feb.sql).
-- 암송 본문은 대한성서공회 성경읽기(bskorea.or.kr)의 개역개정에서 한 절씩 확인해 그대로 옮겼다.
insert into public.kids_verses (ref, body, version, sort_order, is_published)
select n.ref, n.body, '개역개정', n.so, true from (values
  ('시편 124편 8절', '우리의 도움은 천지를 지으신 여호와의 이름에 있도다', 47),
  ('느헤미야 8장 10절', '여호와로 인하여 기뻐하는 것이 너희의 힘이니라', 48),
  ('마태복음 5장 16절', '이같이 너희 빛이 사람 앞에 비치게 하여 그들로 너희 착한 행실을 보고 하늘에 계신 너희 아버지께 영광을 돌리게 하라', 49),
  ('마태복음 11장 28절', '수고하고 무거운 짐 진 자들아 다 내게로 오라 내가 너희를 쉬게 하리라', 50),
  ('마태복음 28장 20절', '볼지어다 내가 세상 끝날까지 너희와 항상 함께 있으리라', 51)) n(ref, body, so)
 where not exists (select 1 from public.kids_verses v where v.ref = n.ref);
update public.kids_weeks w set theme = t.theme, verse_id = v.id, updated_at = now()
  from (values (date '2027-08-01', '하늘과 땅을 지으신 분이 도우세요', '시편 124편 8절'), ('2027-08-08', '하나님을 기뻐하는 힘', '느헤미야 8장 10절'), ('2027-08-15', '세상을 비추는 빛', '마태복음 5장 16절'), ('2027-08-22', '다 내게로 오라', '마태복음 11장 28절'), ('2027-08-29', '언제나 함께 계시는 예수님', '마태복음 28장 20절')) t(week, theme, ref)
  join public.kids_verses v on v.ref = t.ref
 where w.week_start = t.week;
