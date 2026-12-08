-- 진숲 어린이 마을: 진숲 방앗간·빵집과 배고픔 (2026-12-08)
-- 목사님과 정한 규칙:
-- 1) 배고픔(kids_hunger.belly, 0~100): 마을에서 논 시간만큼만 줄어든다. 앱이 1분마다 kids_hunger_tick을 부르고,
--    서버는 지난번 뒤로 지난 시간(한 번에 90초까지)만큼 줄인다. 3분 넘게 소식이 없었으면 새로 들어온 것으로 보고 줄이지 않는다
--    (며칠 안 들어온 아이도 배고픈 채로 시작하지 않는다). 처음은 100, 'hunger_min'분(기본 40분, 20~120) 놀면 30까지 내려온다.
--    30보다 낮으면 '배고파요': 화면에서 천천히 걷고 달리기를 못 한다(열매와 놀이는 그대로). 60보다 낮으면 '출출해요'(알림만).
--    선생님이 끄면(hunger_on = 0) 줄지 않는다.
-- 2) 먹기: 빵 하나에 +40(배가 95 넘게 부르면 먹지 않는다), 마을 식탁에서 친구 요리를 처음 먹으면 +20.
-- 3) 진숲 방앗간: 들판에서 거둔 밀 3개를 빻아 밀가루 한 봉지. 진숲 빵집: 밀가루 한 봉지로 빵 2개를 굽는다(값 없음).
--    빵집에서 열매로 사면 빵 하나에 'bread_price'(기본 2, 1~5). 세금(일터 세율)은 마을 살림, 나머지는 '진숲 빵집'(bake) 매출이고,
--    빵 하나마다 재료 값 열매 1개를 낸다(kind 'stuff'. 빵집이 밀가루와 재료를 사 오는 값).
-- 4) 빵 나눔: 친구에게 빵을 하루 5개까지 선물한다(kids_gifts의 item 'bread'). 열매 선물 한도에는 넣지 않는다.
-- 5) 무역 항구: 날마다 넷째 배가 빵을 주문한다(빵 하나에 열매 1개, 하루 팔기 한도 안에서). 다 채우면 보너스와 조선소 운임은 다른 주문과 같다.
-- 지우는 문장이 없다. 다시 실행해도 된다.

-- ---------- 표 ----------
create table if not exists public.kids_food (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  food text not null check (food in ('flour', 'bread')),
  count integer not null default 0 check (count between 0 and 99),
  primary key (child_id, food)
);
create table if not exists public.kids_hunger (
  child_id uuid primary key references public.kids_children(id) on delete cascade,
  belly numeric(5, 2) not null default 100 check (belly between 0 and 100),
  tick_at timestamptz not null default now(),
  ate_at timestamptz
);
create table if not exists public.kids_food_log (
  id bigserial primary key,
  child_id uuid references public.kids_children(id) on delete set null,
  kind text not null check (kind in ('mill', 'bake', 'buy', 'eat', 'give', 'got', 'dish', 'trade')),
  food text not null,
  n integer not null check (n between 0 and 999),
  created_at timestamptz not null default now()
);
create index if not exists kids_food_log_at on public.kids_food_log (created_at);
alter table public.kids_food enable row level security;
alter table public.kids_hunger enable row level security;
alter table public.kids_food_log enable row level security;
revoke all on public.kids_food, public.kids_hunger, public.kids_food_log from anon, authenticated;
revoke all on sequence public.kids_food_log_id_seq from anon, authenticated;

-- 장부: 진숲 빵집 통장과 재료 값
alter table public.kids_ledger drop constraint if exists kids_ledger_account_check;
alter table public.kids_ledger add constraint kids_ledger_account_check check (account in ('village', 'wood', 'power', 'air', 'car', 'build', 'ship', 'bake'));
alter table public.kids_ledger drop constraint if exists kids_ledger_kind_check;
alter table public.kids_ledger add constraint kids_ledger_kind_check check (kind in ('seed', 'tax', 'sale', 'fee', 'power', 'wage', 'give', 'fix', 'rent', 'stuff'));
do $seed$
begin
  if not exists (select 1 from public.kids_ledger where account = 'bake' and kind = 'seed') then
    perform public.kids__book('bake', public.kids__today(), 'seed', 30);
  end if;
  update public.kids_works_state set value = jsonb_set(value, array['owed', 'bake'], '0') where key = 'tick' and value->'owed'->'bake' is null;
end $seed$;

-- 선물: 빵 (하루 5개까지, 열매 선물 한도와 따로)
alter table public.kids_gifts drop constraint if exists kids_gifts_item_check;
alter table public.kids_gifts add constraint kids_gifts_item_check check ((item is null) or (item = any (array['pet_dog', 'pet_cat', 'pet_rabbit', 'pet_chick', 'pet_parrot', 'pet_maltese', 'pet_yorkie', 'pet_poodle', 'pet_pom', 'pet_bichon', 'pet_corgi', 'pet_jindo', 'pet_golden', 'pet_dachs', 'pet_beagle', 'pet_cheese', 'pet_mackerel', 'pet_tuxedo', 'pet_russian', 'pet_persian', 'pet_siamese', 'pet_ragdoll', 'pet_budgie', 'pet_budblue', 'pet_lovebird', 'pet_tiel', 'pet_macaw', 'pet_grey', 'pet_conure', 'pet_cockatoo', 'pet_lion', 'pet_tiger', 'pet_bear', 'pet_trex', 'pet_giraffe', 'pet_turtle', 'bread'])));
alter table public.kids_gifts drop constraint if exists kids_gifts_n_check;
alter table public.kids_gifts add constraint kids_gifts_n_check check (((item is null) and n between 1 and 10) or (item = 'bread' and n between 1 and 5) or (item is not null and item <> 'bread' and n = 0));
create or replace function public.kids__gift_left(p_child uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select greatest(0, 10 - coalesce((select sum(n) from public.kids_gifts
    where from_child = p_child and item is null and created_at >= public.kids__today()::timestamp at time zone 'Asia/Seoul'), 0))::int
$$;
-- 빵 나눠 주기는 동물 선물 하루 3번에 세지 않는다 (서버에는 kids_pet_gift_left_skip_bread로 넣었다)
create or replace function public.kids__pet_gift_left(p_child uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select greatest(0, 3 - (select count(*) from public.kids_gifts
    where from_child = p_child and item is not null and item <> 'bread' and created_at >= public.kids__today()::timestamp at time zone 'Asia/Seoul'))::int
$$;
revoke all on function public.kids__pet_gift_left(uuid) from public, anon, authenticated;
create or replace function public.kids__bread_gift_left(p_child uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select greatest(0, 5 - coalesce((select sum(n) from public.kids_gifts
    where from_child = p_child and item = 'bread' and created_at >= public.kids__today()::timestamp at time zone 'Asia/Seoul'), 0))::int
$$;

-- 무역 항구: 넷째 배(빵)
alter table public.kids_trade_orders drop constraint if exists kids_trade_orders_slot_check;
alter table public.kids_trade_orders add constraint kids_trade_orders_slot_check check (slot between 1 and 4);

-- ---------- 숫자와 모습 ----------
create or replace function public.kids__food_conf()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('price', public.kids__conf_int('bread_price', 2, 1, 5), 'hunger', public.kids__conf_int('hunger_on', 1, 0, 1) = 1,
    'minutes', public.kids__conf_int('hunger_min', 40, 20, 120), 'mill', 3, 'bake', 2, 'eat', 40, 'dish', 20, 'hungry', 30, 'peckish', 60, 'full', 95,
    'stuff', 1, 'give_day', 5, 'tax', public.kids__conf_int('works_tax', 10, 0, 20))
$$;
create or replace function public.kids__foods(p_child uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(food, count), '{}'::jsonb) from public.kids_food where child_id = p_child and count > 0
$$;
create or replace function public.kids__food_json(p_child uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('full', coalesce((select belly from public.kids_hunger where child_id = p_child), 100),
    'foods', public.kids__foods(p_child),
    'wheat', coalesce((select count from public.kids_crops where child_id = p_child and crop = 'wheat'), 0),
    'conf', public.kids__food_conf(), 'give_left', public.kids__bread_gift_left(p_child),
    'fruits', (select fruits from public.kids_children where id = p_child))
$$;
create or replace function public.kids__food_add(p_child uuid, p_food text, p_n integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_n >= 0 then
    insert into public.kids_food (child_id, food, count) values (p_child, p_food, p_n)
      on conflict (child_id, food) do update set count = public.kids_food.count + excluded.count;
  else
    update public.kids_food set count = count + p_n where child_id = p_child and food = p_food and count >= -p_n;
    if not found then raise exception 'NO_FOOD'; end if;
  end if;
exception when check_violation then raise exception 'BAG_FULL';
end $$;
create or replace function public.kids__hunger_add(p_child uuid, p_n numeric)
returns numeric language plpgsql security definer set search_path = '' as $$
declare v numeric;
begin
  insert into public.kids_hunger as h (child_id, belly, tick_at, ate_at) values (p_child, least(100, 100), now(), now())
    on conflict (child_id) do update set belly = least(100, h.belly + p_n), ate_at = now()
    returning belly into v;
  return v;
end $$;

-- ---------- 배고픔 ----------
create or replace function public.kids_hunger_tick(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); h public.kids_hunger; c jsonb := public.kids__food_conf(); dt numeric; v_full numeric;
begin
  perform pg_advisory_xact_lock(hashtext('kids_hunger:' || v_id::text));
  select * into h from public.kids_hunger where child_id = v_id;
  if not found then
    insert into public.kids_hunger (child_id, belly, tick_at) values (v_id, 100, now());
    return public.kids__food_json(v_id);
  end if;
  dt := extract(epoch from now() - h.tick_at);
  if dt < 20 then return public.kids__food_json(v_id); end if;
  v_full := h.belly;
  if dt <= 180 and (c->>'hunger')::boolean then
    v_full := greatest(0, h.belly - least(dt, 90) / 60.0 * (100 - (c->>'hungry')::numeric) / (c->>'minutes')::numeric);
  end if;
  update public.kids_hunger set belly = round(v_full, 2), tick_at = now() where child_id = v_id;
  return public.kids__food_json(v_id);
end $$;
create or replace function public.kids_food(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  return public.kids__food_json(v_id);
end $$;
create or replace function public.kids_food_eat(p_token text, p_food text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__food_conf();
begin
  if coalesce(p_food, '') <> 'bread' then raise exception 'BAD_ITEM'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_food:' || v_id::text));
  if coalesce((select belly from public.kids_hunger where child_id = v_id), 100) > (c->>'full')::numeric then raise exception 'FULL'; end if;
  perform public.kids__food_add(v_id, 'bread', -1);
  perform public.kids__hunger_add(v_id, (c->>'eat')::numeric);
  insert into public.kids_food_log (child_id, kind, food, n) values (v_id, 'eat', 'bread', 1);
  return public.kids__food_json(v_id) || jsonb_build_object('ate', 'bread');
end $$;

-- ---------- 방앗간과 빵집 ----------
create or replace function public.kids_mill(p_token text, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__food_conf(); v_n int := coalesce(p_n, 0); v_w int;
begin
  if v_n < 1 or v_n > 10 then raise exception 'BAD_ITEM'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_food:' || v_id::text));
  v_w := v_n * (c->>'mill')::int;
  update public.kids_crops set count = count - v_w where child_id = v_id and crop = 'wheat' and count >= v_w;
  if not found then raise exception 'NO_WHEAT'; end if;
  perform public.kids__food_add(v_id, 'flour', v_n);
  insert into public.kids_food_log (child_id, kind, food, n) values (v_id, 'mill', 'flour', v_n);
  return public.kids__food_json(v_id) || jsonb_build_object('crops', public.kids__crops(v_id), 'made', v_n);
end $$;
create or replace function public.kids_bake(p_token text, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__food_conf(); v_n int := coalesce(p_n, 0);
begin
  if v_n < 1 or v_n > 5 then raise exception 'BAD_ITEM'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_food:' || v_id::text));
  perform public.kids__food_add(v_id, 'flour', -v_n);
  perform public.kids__food_add(v_id, 'bread', v_n * (c->>'bake')::int);
  insert into public.kids_food_log (child_id, kind, food, n) values (v_id, 'bake', 'bread', v_n * (c->>'bake')::int);
  return public.kids__food_json(v_id) || jsonb_build_object('made', v_n * (c->>'bake')::int);
end $$;
create or replace function public.kids_bread_buy(p_token text, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__food_conf(); v_n int := coalesce(p_n, 0);
        v_price int; v_tax numeric; v_day date := public.kids__today();
begin
  if v_n < 1 or v_n > 5 then raise exception 'BAD_ITEM'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_food:' || v_id::text));
  v_price := v_n * (c->>'price')::int;
  update public.kids_children set fruits = fruits - v_price where id = v_id and fruits >= v_price;
  if not found then raise exception 'NO_FRUIT'; end if;
  perform public.kids__food_add(v_id, 'bread', v_n);
  v_tax := v_price * (c->>'tax')::int / 100.0;
  if v_tax > 0 then perform public.kids__book('village', v_day, 'tax', v_tax, null, 'bread', v_id); end if;
  perform public.kids__book('bake', v_day, 'sale', v_price - v_tax, v_n, 'bread', v_id);
  perform public.kids__book('bake', v_day, 'stuff', -(c->>'stuff')::numeric * v_n, v_n, 'bread');
  insert into public.kids_food_log (child_id, kind, food, n) values (v_id, 'buy', 'bread', v_n);
  return public.kids__food_json(v_id) || jsonb_build_object('bought', v_n);
end $$;
create or replace function public.kids_food_give(p_token text, p_to uuid, p_n integer, p_msg text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_n int := coalesce(p_n, 0);
begin
  if p_to is null or p_to = v_id or not exists (select 1 from public.kids_children where id = p_to and village_name is not null) then raise exception 'NOT_FOUND'; end if;
  if v_n < 1 or v_n > 5 or coalesce(p_msg, '') not in ('thanks', 'bday', 'cheer', 'play', 'bless', 'best') then raise exception 'BAD_GIFT'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_gift:' || v_id::text));
  if exists (select 1 from public.kids_gifts where from_child = v_id and created_at > now() - interval '3 seconds') then raise exception 'TOO_FAST'; end if;
  if public.kids__bread_gift_left(v_id) < v_n then raise exception 'BREAD_GIFT_DAY'; end if;
  perform public.kids__food_add(v_id, 'bread', -v_n);
  begin
    perform public.kids__food_add(p_to, 'bread', v_n);
  exception when others then raise exception 'BAG_FULL_TO';
  end;
  insert into public.kids_gifts (from_child, to_child, n, msg, item) values (v_id, p_to, v_n, p_msg, 'bread');
  insert into public.kids_food_log (child_id, kind, food, n) values (v_id, 'give', 'bread', v_n), (p_to, 'got', 'bread', v_n);
  return public.kids__food_json(v_id) || jsonb_build_object('gave', v_n);
end $$;

-- 마을 식탁: 친구 요리를 처음 먹으면 배가 찬다
create or replace function public.kids_dish_eat(p_token text, p_dish bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); d public.kids_dishes; v_rows int; v_full numeric;
begin
  select * into d from public.kids_dishes where id = p_dish and not hidden;
  if d.id is null then raise exception 'NOT_FOUND'; end if;
  if d.child_id = v_id then raise exception 'OWN_DISH'; end if;
  insert into public.kids_dish_eats (dish_id, child_id) values (p_dish, v_id) on conflict do nothing;
  get diagnostics v_rows = row_count;
  if v_rows > 0 then
    v_full := public.kids__hunger_add(v_id, (public.kids__food_conf()->>'dish')::numeric);
    insert into public.kids_food_log (child_id, kind, food, n) values (v_id, 'dish', 'dish', 1);
  end if;
  return jsonb_build_object('id', d.id, 'name', d.name, 'eaters', public.kids__dish_eaters(d.id),
    'eaten', (select count(*) from public.kids_dish_eats e where e.dish_id = d.id),
    'full', coalesce(v_full, (select belly from public.kids_hunger where child_id = v_id)), 'filled', v_rows > 0);
end $$;

-- ---------- 무역 항구: 빵 주문 ----------
create or replace function public.kids__trade_make(p_day date)
returns void language plpgsql security definer set search_path = '' as $$
declare veg text[] := public.kids__veg_ids(); fl text[] := public.kids__flower_ids(); allc text[] := public.kids__crop_ids();
        towns text[] := array['바람골 마을', '등대섬 마을', '솔숲 마을', '은빛강 마을', '해오름 마을', '구름언덕 마을', '별빛 마을'];
        h bigint := abs(hashtext('kids_trade:' || p_day::text)::bigint); i1 text; i2 text; i3 text; k int; t int;
        v_need int := public.kids__conf_int('trade_need', 10, 2, 50); v_bonus int := public.kids__conf_int('trade_bonus', 2, 0, 10);
begin
  if exists (select 1 from public.kids_trade_orders where day = p_day and slot = 4) then return; end if;
  i1 := veg[1 + (h % array_length(veg, 1))::int];
  i2 := fl[1 + ((h / 8) % array_length(fl, 1))::int];
  k := ((h / 80) % array_length(allc, 1))::int;
  i3 := allc[1 + k];
  while i3 = i1 or i3 = i2 loop k := (k + 1) % array_length(allc, 1); i3 := allc[1 + k]; end loop;
  t := ((h / 1440) % 7)::int;
  insert into public.kids_trade_orders (day, slot, town, item, size, need, bonus) values
    (p_day, 1, towns[1 + t], i1, public.kids__crop_base(i1), public.kids__crop_base(i1) * v_need, v_bonus),
    (p_day, 2, towns[1 + (t + 2) % 7], i2, public.kids__crop_base(i2), public.kids__crop_base(i2) * v_need, v_bonus),
    (p_day, 3, towns[1 + (t + 4) % 7], i3, public.kids__crop_base(i3), public.kids__crop_base(i3) * v_need, v_bonus),
    (p_day, 4, towns[1 + (t + 6) % 7], 'bread', 1, v_need, v_bonus)
  on conflict (day, slot) do nothing;
end $$;
create or replace function public.kids__trade_json(p_child uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'day', public.kids__today(),
    'orders', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'slot', o.slot, 'town', o.town, 'item', o.item, 'size', o.size,
        'need', o.need, 'got', o.got, 'bonus', o.bonus, 'done', o.done_at is not null,
        'mine', coalesce((select sum(g.n) from public.kids_trade_gives g where g.order_id = o.id and g.child_id = p_child), 0),
        'helpers', coalesce((select jsonb_agg(c.village_name order by x.first) from (select g.child_id, min(g.id) first from public.kids_trade_gives g where g.order_id = o.id group by g.child_id) x
                             join public.kids_children c on c.id = x.child_id), '[]'::jsonb),
        'paid', exists (select 1 from public.kids_trade_bonus b where b.order_id = o.id and b.child_id = p_child)) order by o.slot)
      from public.kids_trade_orders o where o.day = public.kids__today()), '[]'::jsonb),
    'filled', (select count(*) from public.kids_trade_orders where done_at is not null),
    'crops', public.kids__crops(p_child), 'foods', public.kids__foods(p_child), 'market', public.kids__market(),
    'today', coalesce((select sum(fruits) from public.kids_sell_log
        where child_id = p_child and kind <> 'pet' and created_at >= public.kids__today()::timestamp at time zone 'Asia/Seoul'), 0),
    'cap', public.kids__sell_day(), 'fruits', (select fruits from public.kids_children where id = p_child))
$$;
create or replace function public.kids_trade_give(p_token text, p_order bigint, p_bundles integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); o public.kids_trade_orders; v_k int := coalesce(p_bundles, 1); v_cap int := public.kids__sell_day();
        v_today int; v_n int; v_left int; v_done boolean := false; v_start timestamptz := public.kids__today()::timestamp at time zone 'Asia/Seoul';
begin
  if v_k < 1 or v_k > 30 then raise exception 'BAD_ITEM'; end if;
  if v_cap <= 0 then raise exception 'SELL_CLOSED'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_sell:' || v_id::text));
  select * into o from public.kids_trade_orders where id = p_order for update;
  if not found or o.day <> public.kids__today() then raise exception 'NO_ORDER'; end if;
  if o.done_at is not null then raise exception 'ORDER_DONE'; end if;
  v_left := (o.need - o.got + o.size - 1) / o.size;
  v_k := least(v_k, v_left);
  select coalesce(sum(fruits), 0) into v_today from public.kids_sell_log where child_id = v_id and kind <> 'pet' and created_at >= v_start;
  if v_today + v_k > v_cap then raise exception 'SELL_DAY'; end if;
  v_n := o.size * v_k;
  if o.item = 'bread' then
    update public.kids_food set count = count - v_n where child_id = v_id and food = 'bread' and count >= v_n;
    if not found then raise exception 'NO_ITEM'; end if;
    insert into public.kids_food_log (child_id, kind, food, n) values (v_id, 'trade', 'bread', v_n);
  else
    update public.kids_crops set count = count - v_n where child_id = v_id and crop = o.item and count >= v_n;
    if not found then raise exception 'NO_ITEM'; end if;
  end if;
  update public.kids_children set fruits = fruits + v_k where id = v_id;
  insert into public.kids_sell_log (child_id, kind, item, n, fruits) values (v_id, 'trade', o.item, v_n, v_k);
  insert into public.kids_trade_gives (order_id, child_id, n, fruits) values (o.id, v_id, v_n, v_k);
  update public.kids_trade_orders set got = got + v_n, done_at = case when got + v_n >= need then now() else null end where id = o.id;
  if o.got + v_n >= o.need then
    v_done := true;
    if o.bonus > 0 then
      insert into public.kids_trade_bonus (order_id, child_id, fruits)
        select o.id, s.child_id, o.bonus from (select distinct child_id from public.kids_trade_gives where order_id = o.id) s
        on conflict (order_id, child_id) do nothing;
      update public.kids_children c set fruits = c.fruits + o.bonus where c.id in (select b.child_id from public.kids_trade_bonus b where b.order_id = o.id);
    end if;
  end if;
  return public.kids__trade_json(v_id) || jsonb_build_object('got', v_k, 'gave', v_n, 'item', o.item, 'done', v_done, 'bonus', case when v_done then o.bonus else 0 end);
end $$;

-- ---------- 선생님 ----------
create or replace function public.kids_t_food(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); w0 date := public.kids__week_of(public.kids__today());
        v_start timestamptz := public.kids__week_of(public.kids__today())::timestamp at time zone 'Asia/Seoul';
begin
  return jsonb_build_object(
    'conf', public.kids__food_conf(),
    'week', (select coalesce(jsonb_object_agg(kind, n), '{}'::jsonb) from (select kind, sum(n)::int n from public.kids_food_log where created_at >= v_start group by kind) x),
    'now', (select jsonb_build_object('playing', count(*), 'hungry', count(*) filter (where belly < 30), 'peckish', count(*) filter (where belly >= 30 and belly < 60))
              from public.kids_hunger where tick_at > now() - interval '10 minutes'),
    'bakers', (select coalesce(jsonb_agg(jsonb_build_object('name', k.village_name, 'n', x.n) order by x.n desc, k.village_name), '[]'::jsonb)
                 from (select child_id, sum(n)::int n from public.kids_food_log where kind = 'bake' and created_at >= v_start group by child_id order by sum(n) desc limit 10) x
                 join public.kids_children k on k.id = x.child_id),
    'sharers', (select coalesce(jsonb_agg(jsonb_build_object('name', k.village_name, 'n', x.n) order by x.n desc, k.village_name), '[]'::jsonb)
                 from (select child_id, sum(n)::int n from public.kids_food_log where kind = 'give' and created_at >= v_start group by child_id order by sum(n) desc limit 10) x
                 join public.kids_children k on k.id = x.child_id),
    'cash', (select coalesce(sum(amount), 0) from public.kids_ledger where account = 'bake'));
end $$;
create or replace function public.kids_t_food_set(p_token text, p_price integer default null, p_on integer default null, p_minutes integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  if (p_price is not null and p_price not between 1 and 5) or (p_on is not null and p_on not in (0, 1))
     or (p_minutes is not null and p_minutes not between 20 and 120) then raise exception 'BAD_FOOD'; end if;
  insert into public.kids_config (key, value)
  select k, v::text from (values ('bread_price', p_price), ('hunger_on', p_on), ('hunger_min', p_minutes)) s(k, v) where v is not null
  on conflict (key) do update set value = excluded.value;
  return public.kids_t_food(p_token);
end $$;

-- ---------- 권한 ----------
revoke all on function public.kids__food_conf(), public.kids__foods(uuid), public.kids__food_json(uuid), public.kids__food_add(uuid, text, integer),
  public.kids__hunger_add(uuid, numeric), public.kids__bread_gift_left(uuid) from public, anon, authenticated;
revoke all on function public.kids_hunger_tick(text), public.kids_food(text), public.kids_food_eat(text, text), public.kids_mill(text, integer),
  public.kids_bake(text, integer), public.kids_bread_buy(text, integer), public.kids_food_give(text, uuid, integer, text),
  public.kids_t_food(text), public.kids_t_food_set(text, integer, integer, integer) from public;
grant execute on function public.kids_hunger_tick(text), public.kids_food(text), public.kids_food_eat(text, text), public.kids_mill(text, integer),
  public.kids_bake(text, integer), public.kids_bread_buy(text, integer), public.kids_food_give(text, uuid, integer, text),
  public.kids_t_food(text), public.kids_t_food_set(text, integer, integer, integer) to anon, authenticated;

-- ---------- 회사 통장 목록, 하루 마감, 기능 목록 ----------
do $patch$
declare d text;
begin
  d := pg_get_functiondef('public.kids__works_json(uuid)'::regprocedure);
  if position('''bake''' in d) = 0 then
    if (length(d) - length(replace(d, '''build'', ''ship''])', ''))) / length('''build'', ''ship''])') <> 1 then raise exception 'works_json anchor'; end if;
    execute replace(d, '''build'', ''ship''])', '''build'', ''ship'', ''bake''])');
  end if;
  d := pg_get_functiondef('public.kids__works_close(date)'::regprocedure);
  if position('''bake''' in d) = 0 then
    if (length(d) - length(replace(d, '''build'', ''ship''])', ''))) / length('''build'', ''ship''])') <> 1 then raise exception 'works_close anchor'; end if;
    execute replace(d, '''build'', ''ship''])', '''build'', ''ship'', ''bake''])');
  end if;
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position('''bakery''' in d) = 0 then
    if (length(d) - length(replace(d, '''firms'', true)', ''))) / length('''firms'', true)') <> 1 then raise exception 'kids_features anchor'; end if;
    execute replace(d, '''firms'', true)', '''firms'', true, ''bakery'', true)');
  end if;
end $patch$;
-- 오늘 주문이 이미 있으면 넷째 배(빵)만 더한다
select public.kids__trade_make(public.kids__today());
