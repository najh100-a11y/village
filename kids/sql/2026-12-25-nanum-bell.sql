-- 진숲 어린이 마을 — 나눔 통장의 다음 목표: 나눔 종탑 (2026-12-25)
-- 12월 24일에 첫 목표 '나눔 분수'(fountain)를 다 채웠다. 목사님이 '너의 추천대로 진행해' 하셔서 다음 목표를 '나눔 종탑'(belltower)으로 한다.
-- 목표 차례를 적은 kids__nanum_goal의 목록에 하나를 더하기만 한다. 목표 수(nanum_target, 지금 300개), 내는 법, 회사 몫은 그대로다.
-- 다 채우면 kids_nanum_done에 belltower가 적히고, 마을 화면(js/world.js setNanum)이 종탑을 세운다.
do $patch$
declare d text; a constant text := $a$array['fountain']$a$;
begin
  d := pg_get_functiondef('public.kids__nanum_goal()'::regprocedure);
  if position('belltower' in d) = 0 then
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'PATCH nanum_goal'; end if;
    execute replace(d, a, $b$array['fountain', 'belltower']$b$);
  end if;
end $patch$;
