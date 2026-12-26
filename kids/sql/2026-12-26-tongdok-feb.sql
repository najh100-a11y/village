-- 2027년 2월 통독 이야기와 묵상 24일 치 (목사님 말씀: "응 2월도 진행해")
-- 1) 원고 묶음 tools/tongdok/2027-02.json을 서버가 공개 저장소에서 받아 온다 (pg_net). 받은 글의 sha256이 저장소 파일과 같은지 본 뒤에만 넣는다.
--      select net.http_get('https://raw.githubusercontent.com/najh100-a11y/village/<커밋>/kids/tools/tongdok/2027-02.json');
-- 2) kids__td_load로 넣고, 새로 생긴 네 주에 제목과 암송 구절을 단다.
--      select public.kids__td_load((select content::jsonb from net._http_response where id = <요청 번호>));
update public.kids_weeks w set theme = t.theme, verse_id = v.id, updated_at = now()
  from (values (date '2027-01-31', '처음 세상과 무지개 약속', '요한일서 4장 19절'), ('2027-02-07', '별을 세어 보라', '마태복음 6장 33절'),
               ('2027-02-14', '야곱과 함께하신 하나님', '빌립보서 4장 13절'), ('2027-02-21', '요셉과 함께하신 하나님', '에베소서 4장 32절')) t(week, theme, ref)
  join public.kids_verses v on v.ref = t.ref
 where w.week_start = t.week;
