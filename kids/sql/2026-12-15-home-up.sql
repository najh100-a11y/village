-- 2026-12-15 2층 집: 내 방 위에 2층 방을 짓는다 (열매 25개, 선생님 할인을 받는다)
-- 1) kids__build_price에 'up'(25)을 더한다.
-- 2) kids_home_build: 지을 수 있는 방이 여섯(거실, 주방, 방 2, 방 3, 화장실, 2층 방)이 되어 '다 지었어요' 기준을 5에서 6으로.
-- 3) kids_home: 공사비 목록(build, build_base)에 'up'을 더한다.
-- 4) kids_home_save: 2층에 놓은 물건은 f: 1을 단다. f는 없거나 0이나 1만 받는다.
-- 5) 기능 목록(kids_features)에 up2를 더한다.
-- 2층 방은 rooms에 'up'으로 들어가므로 벽지·바닥(kids_home_style)과 친구 집 구경(kids_home_visit)은 그대로 된다.
-- 고칠 문장은 함수 정의에서 글자 그대로 찾아 바꾼다. 찾는 글이 꼭 한 번이 아니면 멈춘다. 이미 고쳤으면 건너뛴다.
-- 다시 실행해도 된다. 지우는 문장이 없다.

do $patch$
declare d text; n int;
  -- 찾을 글, 바꿀 글
  a1 constant text := 'when ''bath'' then 15 else null end';
  b1 constant text := 'when ''bath'' then 15 when ''up'' then 25 else null end';
  a2 constant text := 'jsonb_array_length(v_rooms) >= 5 then';
  b2 constant text := 'jsonb_array_length(v_rooms) >= 6 then';
  a3 constant text := 'unnest(array[''living'', ''kitchen'', ''room2'', ''room3'', ''bath''])';
  b3 constant text := 'unnest(array[''living'', ''kitchen'', ''room2'', ''room3'', ''bath'', ''up''])';
  a4 constant text := 'or (e->''r'' is not null and (jsonb_typeof(e->''r'') <> ''number'' or (e->>''r'')::numeric not in (0, 1, 2, 3))) then';
  b4 constant text := 'or (e->''r'' is not null and (jsonb_typeof(e->''r'') <> ''number'' or (e->>''r'')::numeric not in (0, 1, 2, 3)))'
    || E'\n       or (e->''f'' is not null and (jsonb_typeof(e->''f'') <> ''number'' or (e->>''f'')::numeric not in (0, 1))) then';
  a5 constant text := '''getbol'', true)';
  b5 constant text := '''getbol'', true, ''up2'', true)';
begin
  d := pg_get_functiondef('public.kids__build_price(text)'::regprocedure);
  if position('''up''' in d) = 0 then
    n := (length(d) - length(replace(d, a1, ''))) / length(a1);
    if n <> 1 then raise exception 'PATCH kids__build_price %', n; end if;
    execute replace(d, a1, b1);
  end if;

  d := pg_get_functiondef('public.kids_home_build(text, text)'::regprocedure);
  if position(b2 in d) = 0 then
    n := (length(d) - length(replace(d, a2, ''))) / length(a2);
    if n <> 1 then raise exception 'PATCH kids_home_build %', n; end if;
    execute replace(d, a2, b2);
  end if;

  d := pg_get_functiondef('public.kids_home(text)'::regprocedure);
  if position(b3 in d) = 0 then
    n := (length(d) - length(replace(d, a3, ''))) / length(a3);
    if n <> 2 then raise exception 'PATCH kids_home %', n; end if;
    execute replace(d, a3, b3);
  end if;

  d := pg_get_functiondef('public.kids_home_save(text, jsonb, jsonb, integer)'::regprocedure);
  if position('e->''f''' in d) = 0 then
    n := (length(d) - length(replace(d, a4, ''))) / length(a4);
    if n <> 1 then raise exception 'PATCH kids_home_save %', n; end if;
    execute replace(d, a4, b4);
  end if;

  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position('up2' in d) = 0 then
    n := (length(d) - length(replace(d, a5, ''))) / length(a5);
    if n <> 1 then raise exception 'PATCH kids_features %', n; end if;
    execute replace(d, a5, b5);
  end if;
end $patch$;
