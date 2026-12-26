-- 진숲 어린이 마을 — 주일 쉼 풀기 (2026-12-27)
-- 목사님: "주일에 쉬는 거 풀어줘"
-- 회사 일, 직업학교와 작업실, 장터 가게, 주식 창구, 수출 주문이 주일에도 다른 날과 똑같이 돌아간다.
-- 1) 주일이면 막던 줄('SUNDAY', 주식의 'sunday')을 뺀다.
-- 2) 화면에 주는 sunday 값은 늘 false다. 새로 열지 않은 예전 화면도 바로 풀린다.
-- 3) 서버가 시간마다 하는 일(아침 6시 낡은 곳·먼지·직업학교 일감, 수출 주문, 다른 마을의 주식 거래, 저절로 오는 손님)을 주일에도 한다.
-- 바꾸지 않은 것: 하루 한도와 값, 수출 주문 기한(주일은 세지 않아 하루 넉넉하다), 통독과 묵상 일정, 한 주를 주일부터 세는 셈.
-- 지금 서버 정의에서 바꿀 자리가 정해진 수만큼 나올 때만 바꾼다. 지우는 문장이 없다.

do $do$
declare r record; d text; n int;
begin
  for r in select * from (values
    ('public.kids_career_join(text,text)',            $a$  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;$a$ || E'\n', '', 1),
    ('public.kids_career_lesson(text,integer)',       $a$  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;$a$ || E'\n', '', 1),
    ('public.kids_craft_make(text,text)',             $a$  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;$a$ || E'\n', '', 1),
    ('public.kids_job_done(text,bigint,integer)',     $a$  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;$a$ || E'\n', '', 1),
    ('public.kids_store_buy(text,uuid,text)',         $a$  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;$a$ || E'\n', '', 1),
    ('public.kids_store_make(text,text)',             $a$  if extract(dow from public.kids__today()) = 0 then raise exception 'SUNDAY'; end if;$a$ || E'\n', '', 1),
    ('public.kids_store_serve(text,integer,jsonb)',   $a$  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;$a$ || E'\n', '', 1),
    ('public.kids__stock_why(timestamptz)',           $a$  if extract(dow from k)::int = 0 then return 'sunday'; end if;$a$ || E'\n', '', 1),
    ('public.kids__career_json(uuid)',                $a$'sunday', extract(dow from v_today) = 0$a$, $a$'sunday', false$a$, 1),
    ('public.kids__store_json(uuid)',                 $a$'sunday', extract(dow from v_today) = 0$a$, $a$'sunday', false$a$, 1),
    ('public.kids__works_json(uuid)',                 $a$'sunday', extract(dow from v_today) = 0$a$, $a$'sunday', false$a$, 1),
    ('public.kids__store_guest(uuid)',                $a$ or extract(dow from v_today) = 0 then$a$, ' then', 1),
    ('public.kids__store_next(uuid)',                 $a$ or extract(dow from k) = 0 or$a$, ' or', 1),
    ('public.kids__store_tick(uuid)',                 $a$ and extract(dow from k) <> 0 and$a$, ' and', 1),
    ('public.kids__works_tick()',                     $a$v_hr = 6 and v_dow <> 0 then$a$, 'v_hr = 6 then', 2),
    ('public.kids__works_tick()',                     $a$if v_dow <> 0 and v_hr between$a$, 'if v_hr between', 2)
  ) t(f, a, b, want) loop
    d := pg_get_functiondef(r.f::regprocedure);
    n := (length(d) - length(replace(d, r.a, ''))) / length(r.a);
    if n <> r.want then raise exception 'PLACE_CHANGED % %', r.f, n; end if;
    execute replace(d, r.a, r.b);
  end loop;
end $do$;
