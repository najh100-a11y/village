-- 진숲 어린이 마을 — 무역 항구 빵 값: 빵집에서 사는 값보다 비싸게 (2026-12-09)
-- 목사님: "다른 마을에 빵을 팔면 적자야".
-- 그동안 넷째 배(빵)는 빵 하나에 열매 1개를 줬는데, 진숲 빵집에서 빵을 사면 하나에 열매 2개(bread_price)라서 사서 보내면 밑졌다.
-- 이제 배 주문마다 '하나(묶음)에 주는 열매'(price)를 두고, 빵 배는 빵집 값보다 1개 더(처음 값으로 빵 하나에 열매 3개) 준다.
-- 채소와 꽃 배는 그대로 묶음마다 열매 1개다. 하루에 팔아서 받는 열매 한도(kids__sell_day)는 받는 열매 수로 그대로 센다.
-- 빵 배가 원하는 빵 수는 주문 하나의 값어치가 다른 배와 비슷하도록 trade_need를 빵 값으로 나눈 만큼(처음 값으로 10 ÷ 3, 올림 4개)이다.

alter table public.kids_trade_orders add column if not exists price int not null default 1;
alter table public.kids_trade_orders drop constraint if exists kids_trade_orders_price_check;
alter table public.kids_trade_orders add constraint kids_trade_orders_price_check check (price between 1 and 10);

-- 오늘 이미 만들어진 빵 배 주문도 새 값으로
update public.kids_trade_orders set price = public.kids__conf_int('bread_price', 2, 1, 5) + 1,
       need = greatest(ceil(need::numeric / (public.kids__conf_int('bread_price', 2, 1, 5) + 1))::int, got + 1)
 where item = 'bread' and day >= public.kids__today() and done_at is null and price = 1;

create or replace function public.kids__trade_make(p_day date)
returns void language plpgsql security definer set search_path to '' as $function$
declare veg text[] := public.kids__veg_ids(); fl text[] := public.kids__flower_ids(); allc text[] := public.kids__crop_ids();
        towns text[] := array['바람골 마을', '등대섬 마을', '솔숲 마을', '은빛강 마을', '해오름 마을', '구름언덕 마을', '별빛 마을'];
        h bigint := abs(hashtext('kids_trade:' || p_day::text)::bigint); i1 text; i2 text; i3 text; k int; t int;
        v_need int := public.kids__conf_int('trade_need', 10, 2, 50); v_bonus int := public.kids__conf_int('trade_bonus', 2, 0, 10);
        v_bread int := public.kids__conf_int('bread_price', 2, 1, 5) + 1;
begin
  if exists (select 1 from public.kids_trade_orders where day = p_day and slot = 4) then return; end if;
  i1 := veg[1 + (h % array_length(veg, 1))::int];
  i2 := fl[1 + ((h / 8) % array_length(fl, 1))::int];
  k := ((h / 80) % array_length(allc, 1))::int;
  i3 := allc[1 + k];
  while i3 = i1 or i3 = i2 loop k := (k + 1) % array_length(allc, 1); i3 := allc[1 + k]; end loop;
  t := ((h / 1440) % 7)::int;
  insert into public.kids_trade_orders (day, slot, town, item, size, need, bonus, price) values
    (p_day, 1, towns[1 + t], i1, public.kids__crop_base(i1), public.kids__crop_base(i1) * v_need, v_bonus, 1),
    (p_day, 2, towns[1 + (t + 2) % 7], i2, public.kids__crop_base(i2), public.kids__crop_base(i2) * v_need, v_bonus, 1),
    (p_day, 3, towns[1 + (t + 4) % 7], i3, public.kids__crop_base(i3), public.kids__crop_base(i3) * v_need, v_bonus, 1),
    (p_day, 4, towns[1 + (t + 6) % 7], 'bread', 1, greatest(2, ceil(v_need::numeric / v_bread)::int), v_bonus, v_bread)
  on conflict (day, slot) do nothing;
end $function$;

create or replace function public.kids_trade_give(p_token text, p_order bigint, p_bundles integer)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_id uuid := public.kids__auth(p_token, 'child'); o public.kids_trade_orders; v_k int := coalesce(p_bundles, 1); v_cap int := public.kids__sell_day();
        v_today int; v_n int; v_left int; v_done boolean := false; v_start timestamptz := public.kids__today()::timestamp at time zone 'Asia/Seoul'; v_pay int;
begin
  if v_k < 1 or v_k > 30 then raise exception 'BAD_ITEM'; end if;
  if v_cap <= 0 then raise exception 'SELL_CLOSED'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_sell:' || v_id::text));
  select * into o from public.kids_trade_orders where id = p_order for update;
  if not found or o.day <> public.kids__today() then raise exception 'NO_ORDER'; end if;
  if o.done_at is not null then raise exception 'ORDER_DONE'; end if;
  v_left := (o.need - o.got + o.size - 1) / o.size;
  v_k := least(v_k, v_left);
  v_pay := v_k * greatest(1, coalesce(o.price, 1));
  select coalesce(sum(fruits), 0) into v_today from public.kids_sell_log where child_id = v_id and kind <> 'pet' and created_at >= v_start;
  if v_today + v_pay > v_cap then raise exception 'SELL_DAY'; end if;
  v_n := o.size * v_k;
  if o.item = 'bread' then
    update public.kids_food set count = count - v_n where child_id = v_id and food = 'bread' and count >= v_n;
    if not found then raise exception 'NO_ITEM'; end if;
    insert into public.kids_food_log (child_id, kind, food, n) values (v_id, 'trade', 'bread', v_n);
  else
    update public.kids_crops set count = count - v_n where child_id = v_id and crop = o.item and count >= v_n;
    if not found then raise exception 'NO_ITEM'; end if;
  end if;
  update public.kids_children set fruits = fruits + v_pay where id = v_id;
  insert into public.kids_sell_log (child_id, kind, item, n, fruits) values (v_id, 'trade', o.item, v_n, v_pay);
  insert into public.kids_trade_gives (order_id, child_id, n, fruits) values (o.id, v_id, v_n, v_pay);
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
  return public.kids__trade_json(v_id) || jsonb_build_object('got', v_pay, 'gave', v_n, 'item', o.item, 'done', v_done, 'bonus', case when v_done then o.bonus else 0 end);
end $function$;

create or replace function public.kids__trade_json(p_child uuid)
returns jsonb language sql stable security definer set search_path to '' as $function$
  select jsonb_build_object(
    'day', public.kids__today(),
    'orders', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'slot', o.slot, 'town', o.town, 'item', o.item, 'size', o.size, 'price', o.price,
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
$function$;
