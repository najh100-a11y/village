-- 2027년 11월 통독 이야기와 묵상 26일 치, 암송 구절 5개 (목사님 말씀: "차근차근 12월까지 쭈욱 진행해. 아이들이 이해하기 쉽게")
-- 이야기 원고 묶음 tools/tongdok/2027-11.json은 2월과 같은 방법으로 넣는다(sql/2026-12-26-tongdok-feb.sql).
-- 암송 본문은 대한성서공회 성경읽기(bskorea.or.kr)의 개역개정에서 한 절씩 확인해 그대로 옮겼다.
insert into public.kids_verses (ref, body, version, sort_order, is_published)
select n.ref, n.body, '개역개정', n.so, true from (values
  ('고린도전서 13장 13절', '그런즉 믿음, 소망, 사랑, 이 세 가지는 항상 있을 것인데 그 중의 제일은 사랑이라', 60),
  ('고린도후서 5장 17절', '그런즉 누구든지 그리스도 안에 있으면 새로운 피조물이라 이전 것은 지나갔으니 보라 새 것이 되었도다', 61),
  ('갈라디아서 5장 22-23절', '오직 성령의 열매는 사랑과 희락과 화평과 오래 참음과 자비와 양선과 충성과 온유와 절제니 이같은 것을 금지할 법이 없느니라', 62),
  ('시편 4편 8절', '내가 평안히 눕고 자기도 하리니 나를 안전히 살게 하시는 이는 오직 여호와이시니이다', 63),
  ('데살로니가후서 3장 13절', '형제들아 너희는 선을 행하다가 낙심하지 말라', 64)) n(ref, body, so)
 where not exists (select 1 from public.kids_verses v where v.ref = n.ref);
update public.kids_weeks w set theme = t.theme, verse_id = v.id, updated_at = now()
  from (values (date '2027-10-31', '가장 큰 것은 사랑', '고린도전서 13장 13절'), ('2027-11-07', '새로 지으신 사람', '고린도후서 5장 17절'), ('2027-11-14', '성령님이 맺으시는 열매', '갈라디아서 5장 22-23절'), ('2027-11-21', '편안히 누워 자요', '시편 4편 8절'), ('2027-11-28', '착한 일을 하다 지치지 말아요', '데살로니가후서 3장 13절')) t(week, theme, ref)
  join public.kids_verses v on v.ref = t.ref
 where w.week_start = t.week;
