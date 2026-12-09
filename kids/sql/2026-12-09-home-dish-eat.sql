-- 진숲 어린이 마을 — 우리 집 식탁 요리 먹기 (2026-12-09)
-- 목사님: "집에서 먹는 음식도 나무열매 수준으로 허기를 채우게 해줘".
-- 내 집 식탁에 차린 요리를 먹으면 길가 나무 열매처럼 배가 아주 살짝(snack 3) 찬다.
-- 집 요리 재료는 공짜라서 계속 만들어 먹을 수 있으므로, 나무 열매와 같은 간식 몫(하루 snack_day 10번, 20초 쉬기)을 함께 쓴다.
-- 먹은 요리는 식탁에서 내려간다(on_table false, 줄을 지우지 않는다). 20초 안에 또 먹으려 하면 먹지 않고 TOO_FAST.

-- 간식 몫 채우기: 길가 나무 열매(tree)와 집 식탁 요리(home)가 함께 쓴다
create or replace function public.kids__snack_fill(p_child uuid, p_food text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare c jsonb := public.kids__food_conf(); v_n int; v_full numeric;
        v_start timestamptz := public.kids__today()::timestamp at time zone 'Asia/Seoul';
        v_add int := (c->>'snack')::int; v_day int := (c->>'snack_day')::int;
begin
  if not (c->>'hunger')::boolean then return jsonb_build_object('filled', false, 'off', true); end if;
  select belly into v_full from public.kids_hunger where child_id = p_child;
  if exists (select 1 from public.kids_food_log where child_id = p_child and kind = 'snack' and created_at > now() - interval '20 seconds') then
    return jsonb_build_object('filled', false, 'fast', true, 'full', v_full);
  end if;
  select count(*) into v_n from public.kids_food_log where child_id = p_child and kind = 'snack' and created_at >= v_start;
  if v_n >= v_day then return jsonb_build_object('filled', false, 'left', 0, 'full', v_full); end if;
  v_full := public.kids__hunger_add(p_child, v_add);
  insert into public.kids_food_log (child_id, kind, food, n) values (p_child, 'snack', p_food, 1);
  return jsonb_build_object('filled', true, 'add', v_add, 'left', v_day - v_n - 1, 'full', v_full);
end $$;

create or replace function public.kids_food_snack(p_token text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  return public.kids__snack_fill(v_id, 'tree');
end $$;

-- 내 식탁의 요리 먹기
create or replace function public.kids_home_dish_eat(p_token text, p_table text, p_slot integer)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); d public.kids_home_dishes; r jsonb;
begin
  select * into d from public.kids_home_dishes where child_id = v_id and table_id = p_table and slot = p_slot and on_table for update;
  if d.child_id is null then raise exception 'NOT_FOUND'; end if;
  r := public.kids__snack_fill(v_id, 'home');
  if coalesce((r->>'fast')::boolean, false) then raise exception 'TOO_FAST'; end if;
  update public.kids_home_dishes set on_table = false where child_id = v_id and table_id = p_table and slot = p_slot;
  return r || jsonb_build_object('name', d.name, 'table', p_table, 'slot', p_slot);
end $$;

revoke all on function public.kids__snack_fill(uuid, text) from public, anon, authenticated;
revoke all on function public.kids_home_dish_eat(text, text, integer) from public;
grant execute on function public.kids_home_dish_eat(text, text, integer) to anon, authenticated;
