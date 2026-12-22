-- 진숲 어린이 마을 — 빵집 새 먹을거리 (2026-12-22)
-- 건의함에 '빵 말고 먹을 수 있는 다른 걸 만들어 주세요'가 세 번 왔다. 진숲 빵집에서 주먹밥, 호박죽, 과일 샌드위치도 판다.
-- 값과 배부름은 빵과 같은 비율이다: 빵이 열매 2개에 배부름 40이므로 주먹밥 1개에 20, 호박죽 2개에 40, 과일 샌드위치 3개에 60.
-- 선생님이 빵 값을 바꾸면 같은 비율로 따라간다(열매 1개 아래로는 내려가지 않는다). 세금, 빵집 매출, 재료 값도 빵과 같은 비율로 적는다.
-- 새 먹을거리는 먹기만 한다(나눠 주기, 배에 팔기는 빵만). 지우는 문장이 없다.

alter table public.kids_food drop constraint if exists kids_food_food_check;
alter table public.kids_food add constraint kids_food_food_check check (food in ('flour', 'bread', 'riceball', 'porridge', 'sandwich'));

create or replace function public.kids__food_menu()
returns jsonb language sql stable security definer set search_path to '' as $function$
  select jsonb_object_agg(id, jsonb_build_object('price', greatest(1, ceil(k * public.kids__conf_int('bread_price', 2, 1, 5) / 2.0)::int), 'eat', k * 20))
    from (values ('riceball', 1), ('porridge', 2), ('sandwich', 3)) m(id, k)
$function$;
revoke all on function public.kids__food_menu() from public, anon, authenticated;

do $patch$
declare d text := pg_get_functiondef('public.kids__food_conf()'::regprocedure); a constant text := $a$'snack', 3, 'snack_day', 10)$a$;
begin
  if position('kids__food_menu' in d) = 0 then
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'PATCH kids__food_conf'; end if;
    execute replace(d, a, $b$'snack', 3, 'snack_day', 10, 'menu', public.kids__food_menu())$b$);
  end if;
  d := pg_get_functiondef('public.kids_food_eat(text,text)'::regprocedure);
  if position('menu' in d) = 0 then
    if (length(d) - length(replace(d, $a$if coalesce(p_food, '') <> 'bread' then$a$, ''))) / length($a$if coalesce(p_food, '') <> 'bread' then$a$) <> 1
       or (length(d) - length(replace(d, $a$kids__food_add(v_id, 'bread', -1)$a$, ''))) / length($a$kids__food_add(v_id, 'bread', -1)$a$) <> 1
       or (length(d) - length(replace(d, $a$(c->>'eat')::numeric$a$, ''))) / length($a$(c->>'eat')::numeric$a$) <> 1
       or (length(d) - length(replace(d, $a$'eat', 'bread', 1)$a$, ''))) / length($a$'eat', 'bread', 1)$a$) <> 1
       or (length(d) - length(replace(d, $a$'ate', 'bread')$a$, ''))) / length($a$'ate', 'bread')$a$) <> 1 then raise exception 'PATCH kids_food_eat'; end if;
    d := replace(d, $a$if coalesce(p_food, '') <> 'bread' then$a$, $b$if coalesce(p_food, '') <> 'bread' and not (c->'menu') ? coalesce(p_food, '') then$b$);
    d := replace(d, $a$kids__food_add(v_id, 'bread', -1)$a$, $b$kids__food_add(v_id, p_food, -1)$b$);
    d := replace(d, $a$(c->>'eat')::numeric$a$, $b$coalesce(c->'menu'->p_food->>'eat', c->>'eat')::numeric$b$);
    d := replace(d, $a$'eat', 'bread', 1)$a$, $b$'eat', p_food, 1)$b$);
    d := replace(d, $a$'ate', 'bread')$a$, $b$'ate', p_food)$b$);
    execute d;
  end if;
end $patch$;

create or replace function public.kids_food_buy(p_token text, p_food text, p_n integer)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__food_conf(); m jsonb := c->'menu'->coalesce(p_food, '');
        v_n int := coalesce(p_n, 0); v_price int; v_tax numeric; v_day date := public.kids__today();
begin
  if m is null or v_n < 1 or v_n > 5 then raise exception 'BAD_ITEM'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_food:' || v_id::text));
  v_price := v_n * (m->>'price')::int;
  update public.kids_children set fruits = fruits - v_price where id = v_id and fruits >= v_price;
  if not found then raise exception 'NO_FRUIT'; end if;
  perform public.kids__food_add(v_id, p_food, v_n);
  v_tax := v_price * (c->>'tax')::int / 100.0;
  if v_tax > 0 then perform public.kids__book('village', v_day, 'tax', v_tax, null, p_food, v_id); end if;
  perform public.kids__book('bake', v_day, 'sale', v_price - v_tax, v_n, p_food, v_id);
  perform public.kids__book('bake', v_day, 'stuff', -(c->>'stuff')::numeric * v_n * (m->>'eat')::numeric / 40.0, v_n, p_food);
  insert into public.kids_food_log (child_id, kind, food, n) values (v_id, 'buy', p_food, v_n);
  return public.kids__food_json(v_id) || jsonb_build_object('bought', v_n);
end $function$;
revoke all on function public.kids_food_buy(text, text, integer) from public;
grant execute on function public.kids_food_buy(text, text, integer) to anon, authenticated;
