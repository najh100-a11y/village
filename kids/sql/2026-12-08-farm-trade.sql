-- 진숲 어린이 마을: 밭에 꽃과 작물 더하기, 무역 항구(다른 마을 주문), 오늘 시세, 알림판 공지 (2026-12-08)
-- 목사님이 아이들이 경제를 배우며 '모든 것이 여전히 하나님의 선물'임을 곳곳에서 배우면 좋겠다고 했다. 1단계로 밭과 항구를 넓힌다.
--
-- 1) 씨앗 열두 가지를 더한다 (js/homeitems.js의 HOME_ITEMS, CROPS, HARVEST와 같다):
--    작물: 씨감자 s_potato(1), 옥수수 씨앗 s_corn(1), 호박 씨앗 s_pumpkin(1), 수박 모종 s_watermelon(2)
--    꽃: 장미 모종 s_rose(2), 국화 모종 s_mum(1), 코스모스 씨앗 s_cosmos(1), 수국 모종 s_hydrangea(2),
--        라벤더 모종 s_lavender(1), 백합 알뿌리 s_lily(2), 데이지 씨앗 s_daisy(1), 카네이션 모종 s_carnation(1)
--    물건 목록이 들어 있는 곳(kids_items 검사, kids__item_price, kids_shop의 값 목록 두 곳, kids__home_items, kids_home_save)은
--    지금 서버 정의를 읽어 '튤립 알뿌리(s_tulip)' 바로 뒤에 끼워 넣는다. 끼울 자리를 못 찾으면 멈춘다.
-- 2) 꽃도 딸 수 있다: 피면 '꽃 따기'로 수확 바구니에 담고, 꽃은 밭에 남아 again시간 뒤 다시 핀다(picks 0 = 끝없이).
--    해바라기와 튤립도 이제 딸 수 있다. 꽃은 팔거나 항구 주문에 보낸다 (나눔 수레는 먹는 것만: 작물 여덟 가지).
-- 3) 오늘 시세: 작물과 꽃은 그날(서울 시각) 마을 모두가 열매 상점에 판 수가 많을수록 열매 1개에 내야 하는 수(묶음)가 늘어난다.
--    묶음 = 처음 묶음 + 최소(처음 묶음, 오늘 판 수 ÷ (처음 묶음 × market_step)). market_step 처음 값 10 (열매 10개어치마다 한 개씩), 0이면 시세가 변하지 않는다.
--    다음 날이 되면 처음 값으로 돌아간다. 물고기, 곤충, 보물은 그대로다.
--    kids_market_sell은 화면이 본 묶음(p_size)과 지금 묶음이 다르면 PRICE_CHANGED로 멈춘다 (아이가 모르는 값에 팔지 않게).
-- 4) 무역 항구: 날마다 다른 마을 배 세 척이 주문을 낸다(작물 하나, 꽃 하나, 아무거나 하나. 날짜로 정해진다).
--    아이들이 함께 채운다. 보낼 때마다 '처음 값'으로 열매를 받는다(시세가 내려가도 그대로). 그 열매는 하루 팔기 한도에 들어간다.
--    주문을 다 채우면 보낸 아이 모두가 보너스 열매(trade_bonus, 처음 2개)를 받는다 (한도와 따로). 주문 크기는 처음 묶음 × trade_need(처음 10).
-- 5) 공지: 선생님이 쓴 짧은 글(300자까지)을 아이 화면의 알림판에 보인다. 지우지 않고 숨긴다(hidden_at).
-- 6) 팔기 기록(kids_sell_log)에 'trade'를 더하고, 한 줄의 수 n은 999까지 (예전 99: 흔한 물고기 100마리를 한 번에 팔면 걸렸다).
-- 7) 기능 목록에 trade, notice를 더한다 (jsonb_build_object가 50쌍으로 꽉 차서 뒤에 || 로 붙인다).
-- 다시 실행해도 된다. 지우는 문장이 없다.

-- ---------- 표 ----------
create table if not exists public.kids_trade_orders (
  id bigserial primary key,
  day date not null,
  slot int not null check (slot between 1 and 3),
  town text not null,
  item text not null,
  size int not null check (size between 1 and 20),
  need int not null check (need between 1 and 2000),
  got int not null default 0 check (got >= 0),
  bonus int not null default 0 check (bonus between 0 and 10),
  done_at timestamptz,
  created_at timestamptz not null default now(),
  unique (day, slot)
);
create table if not exists public.kids_trade_gives (
  id bigserial primary key,
  order_id bigint not null references public.kids_trade_orders(id) on delete cascade,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  n int not null check (n between 1 and 999),
  fruits int not null check (fruits >= 0),
  created_at timestamptz not null default now()
);
create index if not exists kids_trade_gives_order on public.kids_trade_gives (order_id);
create index if not exists kids_trade_gives_child on public.kids_trade_gives (child_id, created_at);
create table if not exists public.kids_trade_bonus (
  order_id bigint not null references public.kids_trade_orders(id) on delete cascade,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  fruits int not null check (fruits >= 0),
  created_at timestamptz not null default now(),
  primary key (order_id, child_id)
);
create table if not exists public.kids_notices (
  id bigserial primary key,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now(),
  hidden_at timestamptz
);
alter table public.kids_trade_orders enable row level security;
alter table public.kids_trade_gives enable row level security;
alter table public.kids_trade_bonus enable row level security;
alter table public.kids_notices enable row level security;
revoke all on table public.kids_trade_orders, public.kids_trade_gives, public.kids_trade_bonus, public.kids_notices from anon, authenticated;
revoke all on sequence public.kids_trade_orders_id_seq, public.kids_trade_gives_id_seq, public.kids_notices_id_seq from anon, authenticated;
create index if not exists kids_sell_log_market on public.kids_sell_log (kind, item, created_at);

-- ---------- 작물과 꽃 ----------
-- 씨앗마다 자라는 시간 (시간 단위). need: 다 자라기까지, again: 딴 뒤 다시 열리기(피기)까지, picks: 거두는 횟수(0은 끝없이), yield: 한 번에 거두는 수
create or replace function public.kids__crop(p_seed text)
returns jsonb language sql immutable set search_path = '' as $$
  select case p_seed
    when 's_carrot' then '{"crop": "carrot", "need": 48, "again": 0, "picks": 1, "yield": 3}'::jsonb
    when 's_tomato' then '{"crop": "tomato", "need": 72, "again": 36, "picks": 3, "yield": 3}'::jsonb
    when 's_cabbage' then '{"crop": "cabbage", "need": 96, "again": 0, "picks": 1, "yield": 2}'::jsonb
    when 's_strawberry' then '{"crop": "strawberry", "need": 120, "again": 48, "picks": 3, "yield": 4}'::jsonb
    when 's_potato' then '{"crop": "potato", "need": 72, "again": 0, "picks": 1, "yield": 4}'::jsonb
    when 's_corn' then '{"crop": "corn", "need": 96, "again": 0, "picks": 1, "yield": 2}'::jsonb
    when 's_pumpkin' then '{"crop": "pumpkin", "need": 120, "again": 48, "picks": 2, "yield": 2}'::jsonb
    when 's_watermelon' then '{"crop": "watermelon", "need": 144, "again": 0, "picks": 1, "yield": 3}'::jsonb
    when 's_sunflower' then '{"crop": "sunflower", "need": 72, "again": 48, "picks": 0, "yield": 1}'::jsonb
    when 's_tulip' then '{"crop": "tulip", "need": 48, "again": 48, "picks": 0, "yield": 2}'::jsonb
    when 's_rose' then '{"crop": "rose", "need": 96, "again": 48, "picks": 0, "yield": 2}'::jsonb
    when 's_mum' then '{"crop": "mum", "need": 72, "again": 48, "picks": 0, "yield": 3}'::jsonb
    when 's_cosmos' then '{"crop": "cosmos", "need": 48, "again": 36, "picks": 0, "yield": 3}'::jsonb
    when 's_hydrangea' then '{"crop": "hydrangea", "need": 120, "again": 72, "picks": 0, "yield": 1}'::jsonb
    when 's_lavender' then '{"crop": "lavender", "need": 72, "again": 48, "picks": 0, "yield": 4}'::jsonb
    when 's_lily' then '{"crop": "lily", "need": 96, "again": 72, "picks": 0, "yield": 2}'::jsonb
    when 's_daisy' then '{"crop": "daisy", "need": 36, "again": 36, "picks": 0, "yield": 2}'::jsonb
    when 's_carnation' then '{"crop": "carnation", "need": 72, "again": 48, "picks": 0, "yield": 2}'::jsonb
    else null end
$$;
-- 처음 묶음: 이만큼 팔면 열매 1개 (js/homeitems.js HARVEST의 sell과 같다)
create or replace function public.kids__crop_base(p_crop text)
returns int language sql immutable set search_path = '' as $$
  select case p_crop
    when 'carrot' then 2 when 'tomato' then 3 when 'cabbage' then 1 when 'strawberry' then 4
    when 'potato' then 2 when 'corn' then 1 when 'pumpkin' then 1 when 'watermelon' then 1
    when 'sunflower' then 2 when 'tulip' then 3 when 'rose' then 2 when 'mum' then 4 when 'cosmos' then 5
    when 'hydrangea' then 1 when 'lavender' then 6 when 'lily' then 2 when 'daisy' then 5 when 'carnation' then 3
    else null end
$$;
create or replace function public.kids__veg_ids()
returns text[] language sql immutable set search_path = '' as $$
  select array['carrot', 'tomato', 'cabbage', 'strawberry', 'potato', 'corn', 'pumpkin', 'watermelon']
$$;
create or replace function public.kids__flower_ids()
returns text[] language sql immutable set search_path = '' as $$
  select array['sunflower', 'tulip', 'rose', 'mum', 'cosmos', 'hydrangea', 'lavender', 'lily', 'daisy', 'carnation']
$$;
create or replace function public.kids__crop_ids()
returns text[] language sql immutable set search_path = '' as $$
  select public.kids__veg_ids() || public.kids__flower_ids()
$$;

-- ---------- 오늘 시세 ----------
-- 오늘 마을 모두가 판 수에 따른 묶음
create or replace function public.kids__bundle_at(p_crop text, p_sold int)
returns int language sql stable security definer set search_path = '' as $$
  select case when b is null then null when s = 0 then b else b + least(b, greatest(0, coalesce(p_sold, 0)) / (b * s)) end
  from (select public.kids__crop_base(p_crop) b, public.kids__conf_int('market_step', 10, 0, 100) s) x
$$;
create or replace function public.kids__market_sold(p_crop text)
returns int language sql stable security definer set search_path = '' as $$
  select coalesce(sum(n), 0)::int from public.kids_sell_log
   where kind = 'crop' and item = p_crop and created_at >= public.kids__today()::timestamp at time zone 'Asia/Seoul'
$$;
create or replace function public.kids__market_bundle(p_crop text)
returns int language sql stable security definer set search_path = '' as $$
  select public.kids__bundle_at(p_crop, public.kids__market_sold(p_crop))
$$;
-- 시세판: 작물마다 처음 묶음, 지금 묶음, 오늘 판 수
create or replace function public.kids__market()
returns jsonb language sql stable security definer set search_path = '' as $$
  with s as (select item, sum(n)::int sold from public.kids_sell_log
              where kind = 'crop' and created_at >= public.kids__today()::timestamp at time zone 'Asia/Seoul' group by item)
  select jsonb_object_agg(c, jsonb_build_object('base', public.kids__crop_base(c), 'now', public.kids__bundle_at(c, coalesce(s.sold, 0)), 'sold', coalesce(s.sold, 0)))
    from unnest(public.kids__crop_ids()) c left join s on s.item = c
$$;

-- 묶음 수: 작물은 오늘 시세를 따른다 (나머지는 그대로)
create or replace function public.kids__sell_bundle(p_kind text, p_item text)
returns integer language sql stable security definer set search_path = '' as $$
  select case
    when p_kind = 'fish' then (select case k.rarity when 0 then 10 when 1 then 5 when 2 then 2 when 3 then 1 else null end from public.kids_fish_kinds k where k.id = p_item)
    when p_kind = 'bug' then case public.kids__bug_rarity(p_item) when 0 then 10 when 1 then 5 when 2 then 2 else null end
    when p_kind = 'treasure' then (select case k.rarity when 0 then 10 when 1 then 5 when 2 then 2 when 3 then 1 else null end from public.kids_treasure_kinds k where k.id = p_item)
    when p_kind = 'crop' then public.kids__market_bundle(p_item)
    else null end
$$;
-- 팔기 칸 정보: 작물 묶음은 오늘 시세, market(시세판)을 더했다
create or replace function public.kids__sell_info(p_child uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'fish', coalesce((select jsonb_object_agg(s.fish, s.n) from (select x.fish, count(*) n from public.kids_fish x join public.kids_fish_kinds k on k.id = x.fish
        where x.child_id = p_child and x.sold_at is null and k.rarity >= 0 group by x.fish) s), '{}'::jsonb),
    'bugs', coalesce((select jsonb_object_agg(s.bug, s.n) from (select bug, count(*) n from public.kids_bugs
        where child_id = p_child and sold_at is null group by bug) s), '{}'::jsonb),
    'treasures', coalesce((select jsonb_object_agg(s.item, s.n) from (select t.item, count(*) n from public.kids_treasures t join public.kids_treasure_kinds k on k.id = t.item
        where t.child_id = p_child and t.sold_at is null and k.rarity >= 0 group by t.item) s), '{}'::jsonb),
    'crops', public.kids__crops(p_child),
    'bundle', jsonb_build_object(
      'fish', coalesce((select jsonb_object_agg(k.id, public.kids__sell_bundle('fish', k.id)) from public.kids_fish_kinds k where k.rarity >= 0), '{}'::jsonb),
      'bug', (select jsonb_object_agg(b, public.kids__sell_bundle('bug', b)) from unnest(public.kids__bug_ids()) b),
      'treasure', coalesce((select jsonb_object_agg(k.id, public.kids__sell_bundle('treasure', k.id)) from public.kids_treasure_kinds k where k.rarity >= 0), '{}'::jsonb),
      'crop', (select jsonb_object_agg(k, v->'now') from jsonb_each(public.kids__market()) e(k, v))),
    'market', public.kids__market(),
    'today', coalesce((select sum(fruits) from public.kids_sell_log
        where child_id = p_child and kind <> 'pet' and created_at >= public.kids__today()::timestamp at time zone 'Asia/Seoul'), 0),
    'cap', public.kids__sell_day(),
    'pet', 15)
$$;

-- 시세대로 작물과 꽃 팔기. p_size: 화면이 본 묶음 (다르면 PRICE_CHANGED)
create or replace function public.kids_market_sell(p_token text, p_item text, p_bundles integer, p_size integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_k int := coalesce(p_bundles, 1); v_cap int := public.kids__sell_day();
        v_today int; v_size int; v_n int; v_start timestamptz := public.kids__today()::timestamp at time zone 'Asia/Seoul';
begin
  if p_item is null or public.kids__crop_base(p_item) is null or v_k < 1 or v_k > 30 then raise exception 'BAD_ITEM'; end if;
  if v_cap <= 0 then raise exception 'SELL_CLOSED'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_sell:' || v_id::text));
  perform pg_advisory_xact_lock(hashtext('kids_market:' || p_item));
  v_size := public.kids__market_bundle(p_item);
  if p_size is not null and p_size <> v_size then raise exception 'PRICE_CHANGED'; end if;
  select coalesce(sum(fruits), 0) into v_today from public.kids_sell_log where child_id = v_id and kind <> 'pet' and created_at >= v_start;
  if v_today + v_k > v_cap then raise exception 'SELL_DAY'; end if;
  v_n := v_size * v_k;
  update public.kids_crops set count = count - v_n where child_id = v_id and crop = p_item and count >= v_n;
  if not found then raise exception 'NO_ITEM'; end if;
  update public.kids_children set fruits = fruits + v_k where id = v_id;
  insert into public.kids_sell_log (child_id, kind, item, n, fruits) values (v_id, 'crop', p_item, v_n, v_k);
  return public.kids_shop(p_token);
end $$;

-- 나눔 수레: 먹는 작물 여덟 가지만
create or replace function public.kids_crop_share(p_token text, p_crop text, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_n int := coalesce(p_n, 0); v_share bigint;
        v_start timestamptz := public.kids__today()::timestamp at time zone 'Asia/Seoul';
begin
  if p_crop is null or not (p_crop = any(public.kids__veg_ids())) or v_n < 1 or v_n > 10 then raise exception 'BAD_ITEM'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_share:' || v_id::text));
  if exists (select 1 from public.kids_shares where child_id = v_id and created_at > now() - interval '3 seconds') then raise exception 'TOO_FAST'; end if;
  if (select count(*) from public.kids_shares where child_id = v_id and created_at >= v_start) >= 10 then raise exception 'SHARE_DAY'; end if;
  update public.kids_crops set count = count - v_n where child_id = v_id and crop = p_crop and count >= v_n;
  if not found then raise exception 'NO_CROP'; end if;
  insert into public.kids_shares (child_id, crop, n) values (v_id, p_crop, v_n) returning id into v_share;
  return jsonb_build_object('id', v_share, 'crops', public.kids__crops(v_id));
end $$;

-- ---------- 무역 항구 ----------
-- 그날 주문 세 개를 날짜로 정해 만든다 (이미 있으면 그대로)
create or replace function public.kids__trade_make(p_day date)
returns void language plpgsql security definer set search_path = '' as $$
declare veg text[] := public.kids__veg_ids(); fl text[] := public.kids__flower_ids(); allc text[] := public.kids__crop_ids();
        towns text[] := array['바람골 마을', '등대섬 마을', '솔숲 마을', '은빛강 마을', '해오름 마을', '구름언덕 마을', '별빛 마을'];
        h bigint := abs(hashtext('kids_trade:' || p_day::text)::bigint); i1 text; i2 text; i3 text; k int; t int;
        v_need int := public.kids__conf_int('trade_need', 10, 2, 50); v_bonus int := public.kids__conf_int('trade_bonus', 2, 0, 10);
begin
  if exists (select 1 from public.kids_trade_orders where day = p_day) then return; end if;
  i1 := veg[1 + (h % array_length(veg, 1))::int];
  i2 := fl[1 + ((h / 8) % array_length(fl, 1))::int];
  k := ((h / 80) % array_length(allc, 1))::int;
  i3 := allc[1 + k];
  while i3 = i1 or i3 = i2 loop k := (k + 1) % array_length(allc, 1); i3 := allc[1 + k]; end loop;
  t := ((h / 1440) % 7)::int;
  insert into public.kids_trade_orders (day, slot, town, item, size, need, bonus) values
    (p_day, 1, towns[1 + t], i1, public.kids__crop_base(i1), public.kids__crop_base(i1) * v_need, v_bonus),
    (p_day, 2, towns[1 + (t + 2) % 7], i2, public.kids__crop_base(i2), public.kids__crop_base(i2) * v_need, v_bonus),
    (p_day, 3, towns[1 + (t + 4) % 7], i3, public.kids__crop_base(i3), public.kids__crop_base(i3) * v_need, v_bonus)
  on conflict (day, slot) do nothing;
end $$;
revoke all on function public.kids__trade_make(date) from public, anon, authenticated;

-- 항구 보기: 오늘 주문 (함께 채운 친구 이름, 내가 보낸 수), 수확 바구니, 시세판, 오늘 팔기 한도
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
    'crops', public.kids__crops(p_child),
    'market', public.kids__market(),
    'today', coalesce((select sum(fruits) from public.kids_sell_log
        where child_id = p_child and kind <> 'pet' and created_at >= public.kids__today()::timestamp at time zone 'Asia/Seoul'), 0),
    'cap', public.kids__sell_day(),
    'fruits', (select fruits from public.kids_children where id = p_child))
$$;
revoke all on function public.kids__trade_json(uuid) from public, anon, authenticated;
create or replace function public.kids_trade(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  perform public.kids__trade_make(public.kids__today());
  return public.kids__trade_json(v_id);
end $$;
-- 주문에 보내기: p_bundles 묶음(묶음 하나 = 주문의 size개, 열매 1개). 남은 것보다 많으면 남은 만큼만 보낸다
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
  update public.kids_crops set count = count - v_n where child_id = v_id and crop = o.item and count >= v_n;
  if not found then raise exception 'NO_ITEM'; end if;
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

-- ---------- 공지 ----------
create or replace function public.kids__notices(p_all boolean)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'body', n.body, 'at', n.created_at, 'hidden', n.hidden_at is not null) order by n.id desc), '[]'::jsonb)
    from (select * from public.kids_notices
           where p_all or (hidden_at is null and created_at > now() - interval '60 days')
           order by id desc limit case when p_all then 50 else 20 end) n
$$;
revoke all on function public.kids__notices(boolean) from public, anon, authenticated;
create or replace function public.kids_notices(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  return public.kids__notices(false);
end $$;
create or replace function public.kids_t_notices(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  return public.kids__notices(true);
end $$;
create or replace function public.kids_t_notice_add(p_token text, p_body text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); b text := btrim(coalesce(p_body, ''));
begin
  if char_length(b) < 1 or char_length(b) > 300 then raise exception 'BAD_NOTICE'; end if;
  insert into public.kids_notices (body) values (b);
  return public.kids__notices(true);
end $$;
create or replace function public.kids_t_notice_hide(p_token text, p_id bigint, p_hide boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  update public.kids_notices set hidden_at = case when coalesce(p_hide, true) then now() else null end where id = p_id;
  return public.kids__notices(true);
end $$;

-- 선생님: 무역 항구 보기 (최근 7일 주문, 함께 채운 아이, 숫자)와 숫자 바꾸기
create or replace function public.kids_t_trade(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  perform public.kids__trade_make(public.kids__today());
  return jsonb_build_object(
    'conf', jsonb_build_object('trade_need', public.kids__conf_int('trade_need', 10, 2, 50), 'trade_bonus', public.kids__conf_int('trade_bonus', 2, 0, 10),
                               'market_step', public.kids__conf_int('market_step', 10, 0, 100)),
    'market', public.kids__market(),
    'orders', coalesce((select jsonb_agg(jsonb_build_object('day', o.day, 'slot', o.slot, 'town', o.town, 'item', o.item, 'need', o.need, 'got', o.got,
        'bonus', o.bonus, 'done', o.done_at is not null,
        'kids', coalesce((select jsonb_agg(jsonb_build_object('name', c.village_name, 'n', x.n) order by x.n desc) from
                           (select g.child_id, sum(g.n) n from public.kids_trade_gives g where g.order_id = o.id group by g.child_id) x
                           join public.kids_children c on c.id = x.child_id), '[]'::jsonb)) order by o.day desc, o.slot)
      from public.kids_trade_orders o where o.day > public.kids__today() - 7), '[]'::jsonb));
end $$;
create or replace function public.kids_t_set_trade(p_token text, p_need integer default null, p_bonus integer default null, p_step integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  if (p_need is not null and p_need not between 2 and 50) or (p_bonus is not null and p_bonus not between 0 and 10)
     or (p_step is not null and p_step not between 0 and 100) then
    raise exception 'BAD_TRADE';
  end if;
  insert into public.kids_config (key, value)
  select k, v::text from (values ('trade_need', p_need), ('trade_bonus', p_bonus), ('market_step', p_step)) s(k, v)
   where v is not null
  on conflict (key) do update set value = excluded.value;
  return public.kids_t_trade(p_token);
end $$;

do $g$
declare f text;
begin
  foreach f in array array['kids_market_sell(text, text, integer, integer)', 'kids_crop_share(text, text, integer)', 'kids_trade(text)',
                           'kids_trade_give(text, bigint, integer)', 'kids_notices(text)', 'kids_t_notices(text)', 'kids_t_notice_add(text, text)',
                           'kids_t_notice_hide(text, bigint, boolean)', 'kids_t_trade(text)', 'kids_t_set_trade(text, integer, integer, integer)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $g$;

-- ---------- 기존 정의 고치기 ----------
do $patch$
declare d text; n int;
  v_ids constant text[] := array['s_potato', 's_corn', 's_pumpkin', 's_watermelon', 's_rose', 's_mum', 's_cosmos', 's_hydrangea', 's_lavender', 's_lily', 's_daisy', 's_carnation'];
  v_prices constant int[] := array[1, 1, 1, 2, 2, 1, 1, 2, 1, 2, 1, 1];
  v_txt text := '''s_tulip''::text'; v_list text := '''s_tulip'''; v_price text := 'when ''s_tulip'' then 2'; v_pair text := '(''s_tulip'', 2)';
  i int;
begin
  for i in 1 .. array_length(v_ids, 1) loop
    v_txt := v_txt || ', ''' || v_ids[i] || '''::text';
    v_list := v_list || ', ''' || v_ids[i] || '''';
    v_price := v_price || ' when ''' || v_ids[i] || ''' then ' || v_prices[i];
    v_pair := v_pair || ', (''' || v_ids[i] || ''', ' || v_prices[i] || ')';
  end loop;
  -- 가진 물건 표의 물건 이름 검사
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_items_item_check' and conrelid = 'public.kids_items'::regclass;
  if position('s_potato' in d) = 0 then
    n := (length(d) - length(replace(d, '''s_tulip''::text', ''))) / length('''s_tulip''::text');
    if n <> 1 then raise exception 'PATCH kids_items_item_check %', n; end if;
    execute 'alter table public.kids_items drop constraint kids_items_item_check';
    execute 'alter table public.kids_items add constraint kids_items_item_check ' || replace(d, '''s_tulip''::text', v_txt);
  end if;
  -- 값
  d := pg_get_functiondef('public.kids__item_price(text)'::regprocedure);
  if position('s_potato' in d) = 0 then
    n := (length(d) - length(replace(d, 'when ''s_tulip'' then 2', ''))) / length('when ''s_tulip'' then 2');
    if n <> 1 then raise exception 'PATCH kids__item_price %', n; end if;
    execute replace(d, 'when ''s_tulip'' then 2', v_price);
  end if;
  -- 상점 값 목록 (할인 값과 원래 값 두 곳)
  d := pg_get_functiondef('public.kids_shop(text)'::regprocedure);
  if position('s_potato' in d) = 0 then
    n := (length(d) - length(replace(d, '(''s_tulip'', 2)', ''))) / length('(''s_tulip'', 2)');
    if n <> 2 then raise exception 'PATCH kids_shop %', n; end if;
    execute replace(d, '(''s_tulip'', 2)', v_pair);
  end if;
  -- 집에 놓을 수 있는 물건 (가방 목록과 집 저장). 두 곳 모두 목록이 's_tulip')으로 끝난다
  d := pg_get_functiondef('public.kids__home_items(uuid)'::regprocedure);
  if position('s_potato' in d) = 0 then
    n := (length(d) - length(replace(d, '''s_tulip'')', ''))) / length('''s_tulip'')');
    if n <> 1 then raise exception 'PATCH kids__home_items %', n; end if;
    execute replace(d, '''s_tulip'')', v_list || ')');
  end if;
  d := pg_get_functiondef('public.kids_home_save(text, jsonb, jsonb, integer)'::regprocedure);
  if position('s_potato' in d) = 0 then
    n := (length(d) - length(replace(d, '''s_tulip'')', ''))) / length('''s_tulip'')');
    if n <> 1 then raise exception 'PATCH kids_home_save %', n; end if;
    execute replace(d, '''s_tulip'')', v_list || ')');
  end if;
  -- 꽃은 끝없이 딴다 (picks 0)
  d := pg_get_functiondef('public.kids_garden_harvest(text, text)'::regprocedure);
  if position('> 0 and v_n >=' in d) = 0 then
    n := (length(d) - length(replace(d, 'v_done := v_n >= (c->>''picks'')::int;', ''))) / length('v_done := v_n >= (c->>''picks'')::int;');
    if n <> 1 then raise exception 'PATCH kids_garden_harvest %', n; end if;
    execute replace(d, 'v_done := v_n >= (c->>''picks'')::int;', 'v_done := (c->>''picks'')::int > 0 and v_n >= (c->>''picks'')::int;');
  end if;
  -- 수확 바구니와 나눔 수레에 담을 수 있는 것
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_crops_crop_check' and conrelid = 'public.kids_crops'::regclass;
  if position('potato' in coalesce(d, '')) = 0 then
    execute 'alter table public.kids_crops drop constraint if exists kids_crops_crop_check';
    execute 'alter table public.kids_crops add constraint kids_crops_crop_check check (crop = any (array[''carrot'', ''tomato'', ''cabbage'', ''strawberry'', ''potato'', ''corn'', ''pumpkin'', ''watermelon'', '
      || '''sunflower'', ''tulip'', ''rose'', ''mum'', ''cosmos'', ''hydrangea'', ''lavender'', ''lily'', ''daisy'', ''carnation'']))';
  end if;
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_shares_crop_check' and conrelid = 'public.kids_shares'::regclass;
  if position('potato' in coalesce(d, '')) = 0 then
    execute 'alter table public.kids_shares drop constraint if exists kids_shares_crop_check';
    execute 'alter table public.kids_shares add constraint kids_shares_crop_check check (crop = any (array[''carrot'', ''tomato'', ''cabbage'', ''strawberry'', ''potato'', ''corn'', ''pumpkin'', ''watermelon'']))';
  end if;
  -- 팔기 기록: 항구 주문(trade), 한 줄 999개까지
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_sell_log_kind_check' and conrelid = 'public.kids_sell_log'::regclass;
  if position('trade' in coalesce(d, '')) = 0 then
    execute 'alter table public.kids_sell_log drop constraint if exists kids_sell_log_kind_check';
    execute 'alter table public.kids_sell_log add constraint kids_sell_log_kind_check check (kind = any (array[''fish'', ''bug'', ''treasure'', ''crop'', ''pet'', ''trade'']))';
  end if;
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_sell_log_n_check' and conrelid = 'public.kids_sell_log'::regclass;
  if position('999' in coalesce(d, '')) = 0 then
    execute 'alter table public.kids_sell_log drop constraint if exists kids_sell_log_n_check';
    execute 'alter table public.kids_sell_log add constraint kids_sell_log_n_check check (n between 1 and 999)';
  end if;
  -- 기능 목록
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position('''trade''' in d) = 0 then
    -- jsonb_build_object는 값 50쌍까지라 새 기능은 뒤에 따로 붙인다
    n := (length(d) - length(replace(d, '''nanum'', public.kids__nanum_done())', ''))) / length('''nanum'', public.kids__nanum_done())');
    if n <> 1 then raise exception 'PATCH kids_features %', n; end if;
    execute replace(d, '''nanum'', public.kids__nanum_done())', '''nanum'', public.kids__nanum_done()) || jsonb_build_object(''trade'', true, ''notice'', true)');
  end if;
end $patch$;

notify pgrst, 'reload schema';
