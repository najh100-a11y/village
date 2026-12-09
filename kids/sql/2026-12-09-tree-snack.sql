-- 진숲 어린이 마을 — 길가 나무 열매로 배를 아주 살짝 채우기 (2026-12-09)
-- 목사님: "길에 있는 열매 따먹으면 아주 살짝 배를 채울 수 있다고 해야 하나".
-- 길가 나무(사과, 감, 복숭아) 열매는 화면에서만 열리고 다시 열려서 서버가 몇 개인지 셀 수 없다.
-- 그래서 한 번 먹을 때마다 조금만(snack 3) 채우고, 하루에 열 번까지만(snack_day 10) 채우며, 20초 안에 또 먹으면 채우지 않는다.
-- 빵 하나는 40, 친구 요리는 처음 먹을 때 20을 채우므로 나무 열매는 하루를 다 모아도 빵 하나보다 조금 적다(30).

-- 먹은 기록에 'snack'(나무 열매)을 더한다
alter table public.kids_food_log drop constraint if exists kids_food_log_kind_check;
alter table public.kids_food_log add constraint kids_food_log_kind_check
  check (kind = any (array['mill', 'bake', 'buy', 'eat', 'give', 'got', 'dish', 'trade', 'snack']));

create or replace function public.kids__food_conf() returns jsonb
language sql stable security definer set search_path to '' as $function$
  select jsonb_build_object('price', public.kids__conf_int('bread_price', 2, 1, 5), 'hunger', public.kids__conf_int('hunger_on', 1, 0, 1) = 1,
    'minutes', public.kids__conf_int('hunger_min', 40, 20, 120), 'mill', 3, 'bake', 2, 'eat', 40, 'dish', 20, 'hungry', 30, 'peckish', 60, 'full', 95,
    'stuff', 1, 'give_day', 5, 'tax', public.kids__conf_int('works_tax', 10, 0, 20), 'snack', 3, 'snack_day', 10)
$function$;

-- 길가 나무 열매를 다 먹었을 때 (화면이 먹는 몸짓을 마친 뒤 부른다)
create or replace function public.kids_food_snack(p_token text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__food_conf(); v_n int; v_full numeric;
        v_start timestamptz := public.kids__today()::timestamp at time zone 'Asia/Seoul';
        v_add int := (c->>'snack')::int; v_day int := (c->>'snack_day')::int;
begin
  if not (c->>'hunger')::boolean then return jsonb_build_object('filled', false, 'off', true); end if;
  select belly into v_full from public.kids_hunger where child_id = v_id;
  if exists (select 1 from public.kids_food_log where child_id = v_id and kind = 'snack' and created_at > now() - interval '20 seconds') then
    return jsonb_build_object('filled', false, 'fast', true, 'full', v_full);
  end if;
  select count(*) into v_n from public.kids_food_log where child_id = v_id and kind = 'snack' and created_at >= v_start;
  if v_n >= v_day then return jsonb_build_object('filled', false, 'left', 0, 'full', v_full); end if;
  v_full := public.kids__hunger_add(v_id, v_add);
  insert into public.kids_food_log (child_id, kind, food, n) values (v_id, 'snack', 'tree', 1);
  return jsonb_build_object('filled', true, 'add', v_add, 'left', v_day - v_n - 1, 'full', v_full);
end $$;

revoke all on function public.kids_food_snack(text) from public;
grant execute on function public.kids_food_snack(text) to anon, authenticated;
