-- 진숲 어린이 마을 — 진숲 장터와 내 가게 (2026-12-25)
-- 목사님: "내 가게를 만들면, 새로운 지역에 건설해야겠네?", "내 가게는 하루 10개로 하자", "내 가게는 내가 직접 차릴 수 있게 해야지. 무조건 있는 게 아니라 투자해야 가게 차리도록. 인테리어도 하고"
-- 1) 장터의 빈터 스물네 곳(lot 1~24). 아이가 열매 30개를 투자해야 한 곳을 얻어 작은 가게(1단계)를 차린다. 한 아이에 한 곳.
-- 2) 2단계 50개, 3단계 80개를 더 투자하면 가게가 넓어지고 놓을 수 있는 물건 종류와 양이 늘어난다.
-- 3) 거둔 채소와 꽃, 곡식으로 물건을 만들어(kids_store_make) 진열한다. 재료가 없으면 도매상에서 열매로 산다(시세와 같은 값).
-- 4) 월요일부터 토요일까지 아침 9시~저녁 7시에 손님이 온다. 단계, 꾸민 정도, 물건 가짓수가 많을수록 더 온다. 친구도 와서 산다.
--    번 열매는 가게 금고(till)에 모이고 주인이 꺼낸다(그때 십일조 셈에도 들어간다). 하루에 버는 열매는 store_cap(처음 값 10)개까지다.
-- 5) 벽지, 바닥, 진열장, 화분 같은 것을 사서(own) 바닥 칸에 놓는다(items). 자리가 겹치거나 가진 것보다 많으면 받지 않는다.
-- 6) 손님이 낸 값에 더해 세금(works_tax)만큼이 마을 살림에 들어간다. 아이가 버는 열매는 줄지 않는다.
-- 지우는 문장이 없다.

create table if not exists public.kids_stores (
  child_id uuid primary key references public.kids_children(id) on delete cascade,
  lot integer not null unique check (lot between 1 and 24),
  kind text not null check (kind in ('veg', 'juice', 'snack', 'flower', 'craft')),
  level integer not null default 1 check (level between 1 and 3),
  look jsonb not null default '{"w": 0, "f": 0, "c": 0}'::jsonb,
  items jsonb not null default '[]'::jsonb,
  own jsonb not null default '{}'::jsonb,
  stock jsonb not null default '{}'::jsonb,
  till integer not null default 0 check (till >= 0),
  day date, day_sum integer not null default 0,
  tick_at timestamptz not null default date_trunc('hour', now()),
  total integer not null default 0,
  spent integer not null default 0,
  opened_at timestamptz not null default now()
);
create table if not exists public.kids_store_log (
  id bigint generated always as identity primary key,
  owner uuid not null references public.kids_children(id) on delete cascade,
  good text not null, price integer not null, buyer uuid references public.kids_children(id) on delete set null, who text,
  at timestamptz not null default now()
);
create index if not exists kids_store_log_owner_at on public.kids_store_log (owner, at desc);
alter table public.kids_stores enable row level security;
alter table public.kids_store_log enable row level security;
revoke all on public.kids_stores, public.kids_store_log from public, anon, authenticated;

create or replace function public.kids__store_conf()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('on', public.kids__conf_int('store_on', 1, 0, 1) = 1, 'cap', public.kids__conf_int('store_cap', 10, 0, 50),
    'cost', jsonb_build_array(30, 50, 80), 'room', jsonb_build_array(12, 20, 32), 'kinds', jsonb_build_array(2, 3, 4), 'grid', jsonb_build_array(jsonb_build_array(4, 3), jsonb_build_array(6, 5), jsonb_build_array(8, 6)),
    'open', 9, 'close', 19, 'batch', 4, 'rekind', 10, 'paper', 6, 'friend_day', 3)
$$;
-- 물건: 가게 종류, 재료와 드는 수, 값 (한 번에 네 개를 만든다). 화면(js/store-data.js GOODS)과 같다. n은 그 종류에서 몇 번째로 배우는지
create or replace function public.kids__store_goods()
returns table (good text, kind text, n integer, crop text, need integer, price integer, eat integer) language sql immutable set search_path = '' as $$
  values ('g_tomato', 'veg', 1, 'tomato', 6, 1, 5), ('g_potato', 'veg', 2, 'potato', 4, 1, 5), ('g_strawb', 'veg', 3, 'strawberry', 16, 2, 8), ('g_melon', 'veg', 4, 'watermelon', 4, 2, 10),
         ('j_tomato', 'juice', 1, 'tomato', 6, 1, 6), ('j_carrot', 'juice', 2, 'carrot', 4, 1, 6), ('j_strawb', 'juice', 3, 'strawberry', 12, 2, 10), ('j_melon', 'juice', 4, 'watermelon', 3, 2, 10),
         ('s_potato', 'snack', 1, 'potato', 4, 1, 8), ('s_corn', 'snack', 2, 'corn', 2, 1, 8), ('s_rice', 'snack', 3, 'rice', 6, 2, 14), ('s_pumpkin', 'snack', 4, 'pumpkin', 3, 2, 14),
         ('f_rose', 'flower', 1, 'rose', 4, 1, 0), ('f_sun', 'flower', 2, 'sunflower', 4, 1, 0), ('f_tulip', 'flower', 3, 'tulip', 9, 2, 0), ('f_cosmos', 'flower', 4, 'cosmos', 15, 2, 0),
         ('c_lav', 'craft', 1, 'lavender', 12, 1, 0), ('c_card', 'craft', 2, 'daisy', 10, 1, 0), ('c_basket', 'craft', 3, 'wheat', 9, 2, 0), ('c_wreath', 'craft', 4, 'hydrangea', 3, 2, 0)
$$;
-- 가게 가구: 너비와 깊이(칸), 값, 꾸밈 점수, 놓을 수 있는 단계, 층(0 깔개, 1 바닥). 화면 FIXTURES와 같다
create or replace function public.kids__store_fix()
returns table (fix text, w integer, d integer, price integer, pts integer, lv integer, layer integer) language sql immutable set search_path = '' as $$
  values ('sf_counter', 2, 1, 5, 1, 1, 1), ('sf_crate', 2, 1, 4, 2, 1, 1), ('sf_table', 2, 1, 6, 3, 1, 1), ('sf_shelf', 2, 1, 8, 4, 1, 1), ('sf_glass', 2, 1, 12, 6, 2, 1), ('sf_fridge', 2, 1, 15, 7, 2, 1), ('sf_cart', 2, 2, 14, 7, 2, 1),
         ('sd_menu', 1, 1, 4, 2, 1, 1), ('sd_pot', 1, 1, 3, 2, 1, 1), ('sd_tree', 1, 1, 5, 3, 1, 1), ('sd_stool', 1, 1, 3, 1, 1, 1), ('sd_balloon', 1, 1, 4, 2, 1, 1), ('sd_lamp', 1, 1, 6, 3, 1, 1), ('sd_radio', 1, 1, 6, 3, 1, 1),
         ('sd_bear', 1, 1, 8, 4, 1, 1), ('sd_table', 2, 2, 10, 5, 2, 1), ('sd_bench', 2, 1, 7, 3, 2, 1), ('sd_rug', 2, 2, 5, 2, 1, 0), ('sd_mat', 3, 2, 8, 3, 2, 0), ('sd_fount', 2, 2, 16, 8, 3, 1)
$$;
revoke all on function public.kids__store_conf(), public.kids__store_goods(), public.kids__store_fix() from public, anon, authenticated;

-- 꾸민 정도: 놓은 가구 점수 + 산 벽지와 바닥을 쓰면 3점씩
create or replace function public.kids__store_pts(p_items jsonb, p_look jsonb)
returns integer language sql stable set search_path = '' as $$
  select coalesce((select sum(f.pts) from jsonb_array_elements(p_items) e join public.kids__store_fix() f on f.fix = e->>'k'), 0)::int
       + case when coalesce((p_look->>'w')::int, 0) >= 2 then 3 else 0 end + case when coalesce((p_look->>'f')::int, 0) >= 2 then 3 else 0 end
$$;
revoke all on function public.kids__store_pts(jsonb, jsonb) from public, anon, authenticated;

-- 지난번부터 지금까지 온 손님을 셈한다 (한 시간씩, 많아야 열흘 치)
create or replace function public.kids__store_tick(p_child uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.kids_stores; c jsonb := public.kids__store_conf(); h timestamptz; v_to timestamptz := date_trunc('hour', now()); k timestamp; v_day date; v_hr int; v_cap int := (c->>'cap')::int; v_tax numeric := (public.kids__works_conf()->>'tax')::int / 100.0;
        v_vis numeric; i int; r bigint; g record; v_goods int; n int := 0;
        whos constant text[] := array['이웃 마을 할머니', '여행 온 가족', '무역 배 선원', '산 너머 화가', '바닷가 마을 삼촌', '소풍 온 형제', '옆 마을 빵 굽는 분', '자전거 탄 누나', '사진 찍는 아저씨', '꽃을 좋아하는 이모', '우체부 아저씨', '쌍둥이 자매'];
begin
  select * into s from public.kids_stores where child_id = p_child for update;
  if not found then return; end if;
  h := greatest(s.tick_at, v_to - interval '240 hours');
  if not (c->>'on')::boolean then update public.kids_stores set tick_at = v_to where child_id = p_child; return; end if;
  while h < v_to and n < 240 loop
    k := h at time zone 'Asia/Seoul'; v_day := k::date; v_hr := extract(hour from k)::int;
    if s.day is distinct from v_day then s.day := v_day; s.day_sum := 0; end if;
    if extract(dow from k) <> 0 and v_hr >= (c->>'open')::int and v_hr < (c->>'close')::int then
      select count(*) into v_goods from jsonb_each_text(s.stock) where value::int > 0;
      if v_goods > 0 then
        v_vis := 3 + s.level + least(4, public.kids__store_pts(s.items, s.look) / 12) + least(3, v_goods);
        for i in 1 .. 2 loop
          r := abs(hashtext('store:' || p_child::text || ':' || h::text || ':' || i)::bigint);
          continue when (r % 1000) >= v_vis * 50; -- 하루 열 시간에 두 번씩, 하루에 v_vis명쯤
          select x.good, x.price into g from public.kids__store_goods() x where coalesce((s.stock->>x.good)::int, 0) > 0 and s.day_sum + x.price <= v_cap
            order by abs(hashtext(x.good || ':' || r)::bigint) limit 1;
          exit when not found;
          s.stock := jsonb_set(s.stock, array[g.good], to_jsonb((s.stock->>g.good)::int - 1));
          s.till := s.till + g.price; s.day_sum := s.day_sum + g.price; s.total := s.total + g.price;
          insert into public.kids_store_log (owner, good, price, who, at) values (p_child, g.good, g.price, whos[1 + ((r / 1000) % array_length(whos, 1))::int], h + make_interval(mins => (5 + (r / 13) % 50)::int));
          if v_tax > 0 then perform public.kids__book('village', v_day, 'tax', g.price * v_tax, 1, 'store', p_child); end if;
        end loop;
      end if;
    end if;
    h := h + interval '1 hour'; n := n + 1;
  end loop;
  update public.kids_stores set stock = s.stock, till = s.till, day = s.day, day_sum = s.day_sum, total = s.total, tick_at = v_to where child_id = p_child;
end $$;
revoke all on function public.kids__store_tick(uuid) from public, anon, authenticated;

create or replace function public.kids__store_json(p_me uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c jsonb := public.kids__store_conf(); s public.kids_stores; v_today date := public.kids__today();
begin
  select * into s from public.kids_stores where child_id = p_me;
  return jsonb_build_object('conf', c, 'now', public.kids__now_ms(), 'sunday', extract(dow from v_today) = 0, 'fruits', (select fruits from public.kids_children where id = p_me), 'crops', public.kids__crops(p_me),
    'stores', (select coalesce(jsonb_agg(jsonb_build_object('lot', x.lot, 'id', x.child_id, 'name', k.village_name, 'kind', x.kind, 'level', x.level, 'look', x.look, 'items', x.items,
        'stock', (select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from jsonb_each(x.stock) where value::text::int > 0),
        'full', x.day = v_today and x.day_sum >= (c->>'cap')::int) order by x.lot), '[]'::jsonb) from public.kids_stores x join public.kids_children k on k.id = x.child_id),
    'mine', case when s.child_id is null then null else jsonb_build_object('lot', s.lot, 'own', s.own, 'till', s.till, 'today', case when s.day = v_today then s.day_sum else 0 end, 'total', s.total, 'spent', s.spent,
        'pts', public.kids__store_pts(s.items, s.look), 'visits', 3 + s.level + least(4, public.kids__store_pts(s.items, s.look) / 12) + least(3, (select count(*) from jsonb_each_text(s.stock) where value::int > 0)),
        'log', (select coalesce(jsonb_agg(jsonb_build_object('good', l.good, 'price', l.price, 'who', coalesce(b.village_name, l.who), 'kid', l.buyer is not null, 'at', floor(extract(epoch from l.at) * 1000)::bigint) order by l.at desc), '[]'::jsonb)
                  from (select * from public.kids_store_log where owner = p_me order by at desc limit 12) l left join public.kids_children b on b.id = l.buyer)) end);
end $$;
revoke all on function public.kids__store_json(uuid) from public, anon, authenticated;

create or replace function public.kids_stores(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); r record;
begin
  for r in select child_id from public.kids_stores where tick_at < date_trunc('hour', now()) order by child_id loop perform public.kids__store_tick(r.child_id); end loop;
  return public.kids__store_json(v_id);
end $$;

-- 가게 차리기: 빈터를 고르고 투자한다. 계산대 하나와 나무 상자 매대 하나는 함께 받는다
create or replace function public.kids_store_open(p_token text, p_lot integer, p_kind text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__store_conf(); v_cost int := (c->'cost'->>0)::int;
begin
  if not (c->>'on')::boolean then raise exception 'STORE_OFF'; end if;
  if p_lot is null or p_lot not between 1 and 24 or p_kind is null or p_kind not in ('veg', 'juice', 'snack', 'flower', 'craft') then raise exception 'BAD_ITEM'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_store_open'));
  if exists (select 1 from public.kids_stores where child_id = v_id) then raise exception 'STORE_HAVE'; end if;
  if exists (select 1 from public.kids_stores where lot = p_lot) then raise exception 'LOT_TAKEN'; end if;
  update public.kids_children set fruits = fruits - v_cost where id = v_id and fruits >= v_cost;
  if not found then raise exception 'NO_FRUIT'; end if;
  insert into public.kids_stores (child_id, lot, kind, own, items, spent) values (v_id, p_lot, p_kind, '{"sf_counter": 1, "sf_crate": 1}'::jsonb,
    '[{"k": "sf_crate", "x": 0, "y": 0, "r": 0}, {"k": "sf_counter", "x": 2, "y": 1, "r": 0}]'::jsonb, v_cost);
  return public.kids__store_json(v_id);
end $$;

-- 가게 넓히기
create or replace function public.kids_store_up(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__store_conf(); s public.kids_stores; v_cost int;
begin
  perform public.kids__store_tick(v_id);
  select * into s from public.kids_stores where child_id = v_id for update;
  if not found then raise exception 'NO_STORE'; end if;
  if s.level >= 3 then raise exception 'STORE_MAX'; end if;
  v_cost := (c->'cost'->>s.level)::int;
  update public.kids_children set fruits = fruits - v_cost where id = v_id and fruits >= v_cost;
  if not found then raise exception 'NO_FRUIT'; end if;
  update public.kids_stores set level = level + 1, spent = spent + v_cost where child_id = v_id;
  return public.kids__store_json(v_id);
end $$;

-- 가게 종류 바꾸기 (진열한 물건을 다 판 다음에)
create or replace function public.kids_store_kind(p_token text, p_kind text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__store_conf(); s public.kids_stores; v_cost int := (c->>'rekind')::int;
begin
  if p_kind is null or p_kind not in ('veg', 'juice', 'snack', 'flower', 'craft') then raise exception 'BAD_ITEM'; end if;
  perform public.kids__store_tick(v_id);
  select * into s from public.kids_stores where child_id = v_id for update;
  if not found then raise exception 'NO_STORE'; end if;
  if s.kind = p_kind then return public.kids__store_json(v_id); end if;
  if exists (select 1 from jsonb_each_text(s.stock) where value::int > 0) then raise exception 'STOCK_LEFT'; end if;
  update public.kids_children set fruits = fruits - v_cost where id = v_id and fruits >= v_cost;
  if not found then raise exception 'NO_FRUIT'; end if;
  update public.kids_stores set kind = p_kind, stock = '{}'::jsonb, spent = spent + v_cost where child_id = v_id;
  return public.kids__store_json(v_id);
end $$;

-- 재료 사기 (도매상): 열매 p_n개어치. 열매 하나에 상점이 사 주는 묶음과 같은 수
create or replace function public.kids_store_mat(p_token text, p_good text, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); s public.kids_stores; g record; v_per int; v_n int := coalesce(p_n, 0);
begin
  select * into s from public.kids_stores where child_id = v_id;
  if not found then raise exception 'NO_STORE'; end if;
  select * into g from public.kids__store_goods() x where x.good = p_good and x.kind = s.kind;
  if not found or v_n < 1 or v_n > 10 then raise exception 'BAD_ITEM'; end if;
  v_per := case g.crop when 'carrot' then 2 when 'tomato' then 3 when 'cabbage' then 1 when 'strawberry' then 4 when 'potato' then 2 when 'corn' then 1 when 'pumpkin' then 1 when 'watermelon' then 1 when 'rice' then 2 when 'wheat' then 3
    when 'sunflower' then 2 when 'tulip' then 3 when 'rose' then 2 when 'mum' then 4 when 'cosmos' then 5 when 'hydrangea' then 1 when 'lavender' then 6 when 'lily' then 2 when 'daisy' then 5 when 'carnation' then 3 end;
  update public.kids_children set fruits = fruits - v_n where id = v_id and fruits >= v_n;
  if not found then raise exception 'NO_FRUIT'; end if;
  begin
    insert into public.kids_crops as k (child_id, crop, count) values (v_id, g.crop, v_n * v_per) on conflict (child_id, crop) do update set count = k.count + excluded.count;
  exception when check_violation then raise exception 'BAG_FULL'; end;
  return public.kids__store_json(v_id) || jsonb_build_object('got', v_n * v_per, 'crop', g.crop);
end $$;

-- 물건 만들기: 재료를 쓰고 네 개를 진열한다. 배운 것(단계마다 하나씩)만 만들고, 단계마다 놓을 수 있는 양이 있다
create or replace function public.kids_store_make(p_token text, p_good text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__store_conf(); s public.kids_stores; g record; v_have int; v_out int := (c->>'batch')::int;
begin
  if not (c->>'on')::boolean then raise exception 'STORE_OFF'; end if;
  if extract(dow from public.kids__today()) = 0 then raise exception 'SUNDAY'; end if;
  perform public.kids__store_tick(v_id);
  select * into s from public.kids_stores where child_id = v_id for update;
  if not found then raise exception 'NO_STORE'; end if;
  select * into g from public.kids__store_goods() x where x.good = p_good and x.kind = s.kind;
  if not found then raise exception 'BAD_ITEM'; end if;
  if g.n > (c->'kinds'->>(s.level - 1))::int then raise exception 'NEED_LEVEL'; end if;
  select coalesce(sum(value::int), 0) into v_have from jsonb_each_text(s.stock);
  if v_have + v_out > (c->'room'->>(s.level - 1))::int then raise exception 'SHELF_FULL'; end if;
  update public.kids_crops set count = count - g.need where child_id = v_id and crop = g.crop and count >= g.need;
  if not found then raise exception 'NO_CROP'; end if;
  update public.kids_stores set stock = jsonb_set(stock, array[p_good], to_jsonb(coalesce((stock->>p_good)::int, 0) + v_out)) where child_id = v_id;
  return public.kids__store_json(v_id) || jsonb_build_object('made', v_out, 'good', p_good);
end $$;

-- 금고 열기
create or replace function public.kids_store_take(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_n int;
begin
  perform public.kids__store_tick(v_id);
  select till into v_n from public.kids_stores where child_id = v_id for update;
  if not found then raise exception 'NO_STORE'; end if;
  if v_n > 0 then
    update public.kids_stores set till = 0 where child_id = v_id;
    update public.kids_children set fruits = fruits + v_n where id = v_id;
  end if;
  return public.kids__store_json(v_id) || jsonb_build_object('took', v_n);
end $$;

-- 가구, 벽지(w2~w7), 바닥(f2~f7) 사기
create or replace function public.kids_store_fix(p_token text, p_fix text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__store_conf(); s public.kids_stores; f record; v_price int; v_have int;
begin
  select * into s from public.kids_stores where child_id = v_id for update;
  if not found then raise exception 'NO_STORE'; end if;
  v_have := coalesce((s.own->>coalesce(p_fix, ''))::int, 0);
  if coalesce(p_fix, '') ~ '^[wf][2-7]$' then
    if v_have > 0 then raise exception 'HAVE_ITEM'; end if;
    v_price := (c->>'paper')::int;
  else
    select * into f from public.kids__store_fix() x where x.fix = p_fix;
    if not found then raise exception 'BAD_ITEM'; end if;
    if f.lv > s.level then raise exception 'NEED_LEVEL'; end if;
    if v_have >= 6 then raise exception 'HAVE_MAX'; end if;
    v_price := f.price;
  end if;
  update public.kids_children set fruits = fruits - v_price where id = v_id and fruits >= v_price;
  if not found then raise exception 'NO_FRUIT'; end if;
  update public.kids_stores set own = jsonb_set(own, array[p_fix], to_jsonb(v_have + 1)), spent = spent + v_price where child_id = v_id;
  return public.kids__store_json(v_id) || jsonb_build_object('bought', p_fix);
end $$;

-- 꾸민 모습 남기기
create or replace function public.kids_store_save(p_token text, p_look jsonb, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__store_conf(); s public.kids_stores; e jsonb; f record; gx int; gy int; w int; d int; x int; y int; r int; i int; j int; ce text;
        used jsonb := '{}'::jsonb; cells text[] := '{}'; out jsonb := '[]'::jsonb; lw int; lf int; lc int;
begin
  select * into s from public.kids_stores where child_id = v_id for update;
  if not found then raise exception 'NO_STORE'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) > 40 or jsonb_typeof(p_look) is distinct from 'object' then raise exception 'BAD_LAYOUT'; end if;
  lw := coalesce((p_look->>'w')::int, 0); lf := coalesce((p_look->>'f')::int, 0); lc := coalesce((p_look->>'c')::int, 0);
  if lw not between 0 and 7 or lf not between 0 and 7 or lc not between 0 and 7 then raise exception 'BAD_LAYOUT'; end if;
  if (lw >= 2 and not s.own ? ('w' || lw)) or (lf >= 2 and not s.own ? ('f' || lf)) then raise exception 'BAD_LAYOUT'; end if;
  gx := (c->'grid'->(s.level - 1)->>0)::int; gy := (c->'grid'->(s.level - 1)->>1)::int;
  for e in select * from jsonb_array_elements(p_items) loop
    select * into f from public.kids__store_fix() q where q.fix = e->>'k';
    if not found then raise exception 'BAD_LAYOUT'; end if;
    x := (e->>'x')::int; y := (e->>'y')::int; r := coalesce((e->>'r')::int, 0);
    if x is null or y is null or r not between 0 and 3 then raise exception 'BAD_LAYOUT'; end if;
    w := case when r % 2 = 1 then f.d else f.w end; d := case when r % 2 = 1 then f.w else f.d end;
    if x < 0 or y < 0 or x + w > gx or y + d > gy then raise exception 'BAD_LAYOUT'; end if;
    for i in x .. x + w - 1 loop for j in y .. y + d - 1 loop
      ce := f.layer || ':' || i || ',' || j;
      if ce = any(cells) then raise exception 'BAD_LAYOUT'; end if;
      cells := cells || ce;
    end loop; end loop;
    used := jsonb_set(used, array[f.fix], to_jsonb(coalesce((used->>f.fix)::int, 0) + 1));
    if (used->>f.fix)::int > coalesce((s.own->>f.fix)::int, 0) then raise exception 'BAD_LAYOUT'; end if;
    out := out || jsonb_build_object('k', f.fix, 'x', x, 'y', y, 'r', r);
  end loop;
  update public.kids_stores set look = jsonb_build_object('w', lw, 'f', lf, 'c', lc), items = out where child_id = v_id;
  return public.kids__store_json(v_id);
exception when invalid_text_representation or numeric_value_out_of_range then raise exception 'BAD_LAYOUT';
end $$;

-- 친구 가게에서 사기: 값은 친구 금고로 간다. 먹는 것은 배가 부르고, 한 가게에서 하루 세 개까지
create or replace function public.kids_store_buy(p_token text, p_owner uuid, p_good text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__store_conf(); s public.kids_stores; g record; v_today date := public.kids__today(); v_sum int; v_tax numeric := (public.kids__works_conf()->>'tax')::int / 100.0; v_full numeric := null;
begin
  if not (c->>'on')::boolean then raise exception 'STORE_OFF'; end if;
  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;
  if p_owner = v_id then raise exception 'BAD_ITEM'; end if;
  perform public.kids__store_tick(p_owner);
  select * into s from public.kids_stores where child_id = p_owner for update;
  if not found then raise exception 'NO_STORE'; end if;
  select * into g from public.kids__store_goods() x where x.good = p_good;
  if not found then raise exception 'BAD_ITEM'; end if;
  if coalesce((s.stock->>p_good)::int, 0) < 1 then raise exception 'SOLD_OUT'; end if;
  v_sum := case when s.day = v_today then s.day_sum else 0 end;
  if v_sum + g.price > (c->>'cap')::int then raise exception 'STORE_FULL'; end if;
  if (select count(*) from public.kids_store_log where owner = p_owner and buyer = v_id and public.kids__kst_day(at) = v_today) >= (c->>'friend_day')::int then raise exception 'STORE_DAY'; end if;
  update public.kids_children set fruits = fruits - g.price where id = v_id and fruits >= g.price;
  if not found then raise exception 'NO_FRUIT'; end if;
  update public.kids_stores set stock = jsonb_set(stock, array[p_good], to_jsonb((stock->>p_good)::int - 1)), till = till + g.price, day = v_today, day_sum = v_sum + g.price, total = total + g.price where child_id = p_owner;
  insert into public.kids_store_log (owner, good, price, buyer) values (p_owner, p_good, g.price, v_id);
  if v_tax > 0 then perform public.kids__book('village', v_today, 'tax', g.price * v_tax, 1, 'store', p_owner); end if;
  if g.eat > 0 then v_full := public.kids__hunger_add(v_id, g.eat); end if;
  return public.kids__store_json(v_id) || jsonb_build_object('bought', p_good, 'price', g.price, 'full', v_full, 'owner', p_owner);
end $$;

create or replace function public.kids_t_store(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); r record; v_today date := public.kids__today();
begin
  for r in select child_id from public.kids_stores where tick_at < date_trunc('hour', now()) order by child_id loop perform public.kids__store_tick(r.child_id); end loop;
  return jsonb_build_object('conf', public.kids__store_conf(), 'stores', (select coalesce(jsonb_agg(jsonb_build_object('name', k.village_name, 'lot', s.lot, 'kind', s.kind, 'level', s.level, 'spent', s.spent, 'total', s.total, 'till', s.till,
      'today', case when s.day = v_today then s.day_sum else 0 end, 'week', (select coalesce(sum(price), 0) from public.kids_store_log l where l.owner = s.child_id and l.at > now() - interval '7 days'),
      'stock', (select coalesce(sum(value::int), 0) from jsonb_each_text(s.stock)), 'pts', public.kids__store_pts(s.items, s.look)) order by s.lot), '[]'::jsonb)
    from public.kids_stores s join public.kids_children k on k.id = s.child_id));
end $$;
create or replace function public.kids_t_store_set(p_token text, p_on integer default null, p_cap integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  if (p_on is not null and p_on not between 0 and 1) or (p_cap is not null and p_cap not between 0 and 50) then raise exception 'BAD_WORKS'; end if;
  insert into public.kids_config (key, value) select k, v::text from (values ('store_on', p_on), ('store_cap', p_cap)) x(k, v) where v is not null
    on conflict (key) do update set value = excluded.value;
  return public.kids_t_store(p_token);
end $$;

do $g$
declare f text;
begin
  foreach f in array array['kids_stores(text)', 'kids_store_open(text, integer, text)', 'kids_store_up(text)', 'kids_store_kind(text, text)', 'kids_store_mat(text, text, integer)', 'kids_store_make(text, text)', 'kids_store_take(text)',
    'kids_store_fix(text, text)', 'kids_store_save(text, jsonb, jsonb)', 'kids_store_buy(text, uuid, text)', 'kids_t_store(text)', 'kids_t_store_set(text, integer, integer)'] loop
    execute 'revoke all on function public.' || f || ' from public';
    execute 'grant execute on function public.' || f || ' to anon, authenticated';
  end loop;
end $g$;

do $patch$
declare d text; a constant text := $a$'oil', true$a$;
begin
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position($c$'store', true$c$ in d) = 0 then
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'PATCH features'; end if;
    execute replace(d, a, $b$'oil', true, 'store', true$b$);
  end if;
end $patch$;
