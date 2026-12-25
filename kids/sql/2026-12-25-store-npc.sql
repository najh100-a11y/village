-- 진숲 어린이 마을 — 장터: 마을 친구들이 눈에 보이게 사 가기, 산 꽃과 소품을 우리 집에 놓기 (2026-12-25)
-- 목사님: "npc들도 구매하고, 그러면 좋겠네."
-- 1) 손님 이름에 마을 친구 다섯(봄이, 튼튼이, 노을이, 하랑, 다온)을 더한다. 모두 열일곱이고 js/store-data.js의 GUESTS와 차례까지 같다.
-- 2) 저절로 온 손님을 그 10분 칸이 끝난 뒤가 아니라, 정해진 때가 되면 바로 셈한다(kids__store_tick). 하루에 오는 수와 하루 한도(store_cap)는 그대로다.
--    가게마다 다음 손님이 누구이고 언제 오는지(next, 20분 안)와 오늘 다녀간 손님(sold, 많아야 넷)을 함께 준다. 화면은 그때 맞춰 손님을 걸어오게 한다.
--    무엇을 살지는 올 때의 진열장을 보고 정하므로 미리 알려 주지 않는다.
-- 3) 친구 가게에서 꽃집과 소품 가게 물건(먹지 않는 여덟 가지)을 사면 집 꾸미기 물건으로 남는다(h_ 뒤에 물건 이름: h_f_rose). 열매 상점에서는 팔지 않고 값도 없다.
--    이미 산 아이에게도 산 만큼 넣어 준다.
-- 지우는 문장이 없다.

create or replace function public.kids__store_who(p_r bigint)
returns text language sql immutable set search_path = '' as $$
  select (array['이웃 마을 할머니', '여행 온 가족', '무역 배 선원', '산 너머 화가', '바닷가 마을 삼촌', '소풍 온 형제', '옆 마을 빵 굽는 분', '자전거 탄 누나', '사진 찍는 아저씨', '꽃을 좋아하는 이모', '우체부 아저씨', '쌍둥이 자매',
    '봄이', '튼튼이', '노을이', '하랑', '다온'])[1 + (p_r % 17)::int]
$$;

-- 10분 칸 하나의 손님 난수와 오는 때
create or replace function public.kids__store_roll(p_child uuid, p_h timestamptz)
returns bigint language sql immutable set search_path = '' as $$
  select abs(hashtext('store10:' || p_child::text || ':' || extract(epoch from p_h)::bigint)::bigint)
$$;
create or replace function public.kids__store_when(p_child uuid, p_h timestamptz)
returns timestamptz language sql immutable set search_path = '' as $$
  select p_h + make_interval(secs => ((public.kids__store_roll(p_child, p_h) / 13) % 590)::int)
$$;

create or replace function public.kids__store_tick(p_child uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.kids_stores; c jsonb := public.kids__store_conf(); h timestamptz; v_to timestamptz := public.kids__store_slot(); k timestamp; v_day date; v_hr int; v_cap int := (c->>'cap')::int; v_tax numeric := (public.kids__works_conf()->>'tax')::int / 100.0;
        v_vis numeric; r bigint; g record; v_goods int; v_base int;
begin
  if now() >= public.kids__store_when(p_child, v_to) then v_to := v_to + interval '10 minutes'; end if; -- 이번 칸의 손님이 올 때가 지났으면 이번 칸까지 셈한다
  if exists (select 1 from public.kids_stores where child_id = p_child and tick_at >= v_to) then return; end if;
  select * into s from public.kids_stores where child_id = p_child and lot is not null for update;
  if not found or s.tick_at >= v_to then return; end if;
  if not (c->>'on')::boolean then update public.kids_stores set tick_at = v_to where child_id = p_child; return; end if;
  h := greatest(s.tick_at, v_to - interval '240 hours');
  v_base := 3 + s.level + least(4, public.kids__store_pts(s.items, s.look) / 12);
  select count(*) into v_goods from jsonb_each_text(s.stock) where value::int > 0;
  while h < v_to loop
    k := h at time zone 'Asia/Seoul'; v_day := k::date; v_hr := extract(hour from k)::int;
    if s.day is distinct from v_day then s.day := v_day; s.day_sum := 0; end if;
    exit when v_goods = 0; -- 팔 물건이 없으면 더 볼 것이 없다 (날이 바뀐 것은 다음에 셈할 때 맞춘다)
    if v_goods > 0 and extract(dow from k) <> 0 and v_hr >= (c->>'open')::int and v_hr < (c->>'close')::int then
      v_vis := v_base + least(3, v_goods);
      r := public.kids__store_roll(p_child, h);
      if (r % 6000) < v_vis * 100 then -- 하루 예순 칸에 한 번씩, 하루에 v_vis명쯤
        select x.good, x.price into g from public.kids__store_goods() x where coalesce((s.stock->>x.good)::int, 0) > 0 and s.day_sum + x.price <= v_cap
          order by abs(hashtext(x.good || ':' || r)::bigint) limit 1;
        if found then
          s.stock := jsonb_set(s.stock, array[g.good], to_jsonb((s.stock->>g.good)::int - 1));
          s.till := s.till + g.price; s.day_sum := s.day_sum + g.price; s.total := s.total + g.price;
          insert into public.kids_store_log (owner, good, price, who, at) values (p_child, g.good, g.price, public.kids__store_who(r / 6000), public.kids__store_when(p_child, h));
          if v_tax > 0 then perform public.kids__book('village', v_day, 'tax', g.price * v_tax, 1, 'store', p_child); end if;
          select count(*) into v_goods from jsonb_each_text(s.stock) where value::int > 0;
        end if;
      end if;
    end if;
    h := h + interval '10 minutes';
  end loop;
  update public.kids_stores set stock = s.stock, till = s.till, day = s.day, day_sum = s.day_sum, total = s.total, tick_at = v_to where child_id = p_child;
end $$;

-- 다음 손님: 이번 칸과 다음 칸 안에서 누가 언제 오는지 (없으면 null)
create or replace function public.kids__store_next(p_child uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare s public.kids_stores; c jsonb := public.kids__store_conf(); h timestamptz; k timestamp; r bigint; v_vis int; v_goods int; v_min int; j int;
begin
  select * into s from public.kids_stores where child_id = p_child and lot is not null;
  if not found or not (c->>'on')::boolean then return null; end if;
  select count(*), min(x.price) into v_goods, v_min from public.kids__store_goods() x where coalesce((s.stock->>x.good)::int, 0) > 0;
  if v_goods = 0 then return null; end if;
  v_vis := 3 + s.level + least(4, public.kids__store_pts(s.items, s.look) / 12) + least(3, v_goods);
  for j in 0 .. 1 loop
    h := public.kids__store_slot() + j * interval '10 minutes'; k := h at time zone 'Asia/Seoul';
    continue when h < s.tick_at or extract(dow from k) = 0 or extract(hour from k)::int < (c->>'open')::int or extract(hour from k)::int >= (c->>'close')::int;
    continue when (c->>'cap')::int - case when s.day = k::date then s.day_sum else 0 end < v_min;
    r := public.kids__store_roll(p_child, h);
    if (r % 6000) < v_vis * 100 then return jsonb_build_object('w', public.kids__store_who(r / 6000), 't', floor(extract(epoch from public.kids__store_when(p_child, h)) * 1000)::bigint); end if;
  end loop;
  return null;
end $$;

create or replace function public.kids__store_json(p_me uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c jsonb := public.kids__store_conf(); s public.kids_stores; v_today date := public.kids__today();
begin
  select * into s from public.kids_stores where child_id = p_me and lot is not null;
  return jsonb_build_object('conf', c, 'now', public.kids__now_ms(), 'sunday', extract(dow from v_today) = 0, 'fruits', (select fruits from public.kids_children where id = p_me), 'crops', public.kids__crops(p_me),
    'stores', (select coalesce(jsonb_agg(jsonb_build_object('lot', x.lot, 'id', x.child_id, 'name', k.village_name, 'kind', x.kind, 'level', x.level, 'look', x.look, 'items', x.items,
        'stock', (select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from jsonb_each(x.stock) where value::text::int > 0),
        'full', x.day = v_today and x.day_sum >= (c->>'cap')::int, 'next', public.kids__store_next(x.child_id),
        'sold', (select coalesce(jsonb_agg(jsonb_build_object('n', l.id, 'w', l.who, 'g', l.good, 'p', l.price, 't', floor(extract(epoch from l.at) * 1000)::bigint) order by l.at desc), '[]'::jsonb)
                 from (select * from public.kids_store_log q where q.owner = x.child_id and q.at >= greatest(x.opened_at, v_today::timestamp at time zone 'Asia/Seoul') and q.buyer is null order by q.at desc limit 4) l)) order by x.lot), '[]'::jsonb)
      from public.kids_stores x join public.kids_children k on k.id = x.child_id where x.lot is not null),
    'dex', (select coalesce(jsonb_agg(distinct l.good), '[]'::jsonb) from public.kids_store_log l where l.buyer = p_me),
    'mine', case when s.child_id is null then null else jsonb_build_object('lot', s.lot, 'own', s.own, 'till', s.till, 'today', case when s.day = v_today then s.day_sum else 0 end, 'total', s.total, 'spent', s.spent,
        'back', s.spent * (c->>'back')::int / 100, 'served', case when s.serve_day = v_today then s.serve_n else 0 end, 'guest', public.kids__store_guest(p_me),
        'pts', public.kids__store_pts(s.items, s.look), 'visits', 3 + s.level + least(4, public.kids__store_pts(s.items, s.look) / 12) + least(3, (select count(*) from jsonb_each_text(s.stock) where value::int > 0)),
        'log', (select coalesce(jsonb_agg(jsonb_build_object('good', l.good, 'price', l.price, 'who', coalesce(b.village_name, l.who), 'kid', l.buyer is not null, 'at', floor(extract(epoch from l.at) * 1000)::bigint) order by l.at desc), '[]'::jsonb)
                  from (select * from public.kids_store_log where owner = p_me and at >= s.opened_at order by at desc limit 12) l left join public.kids_children b on b.id = l.buyer)) end);
end $$;

-- 이번 칸의 손님이 올 때가 지났는지는 kids__store_tick이 본다 (이번 칸까지 아직 셈하지 않은 가게를 모두 부른다)
create or replace function public.kids_stores(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); r record;
begin
  for r in select child_id from public.kids_stores where lot is not null and tick_at <= public.kids__store_slot() order by child_id loop perform public.kids__store_tick(r.child_id); end loop;
  return public.kids__store_json(v_id);
end $$;

-- 산 꽃과 소품은 집 꾸미기 물건으로 남는다
create or replace function public.kids_store_buy(p_token text, p_owner uuid, p_good text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__store_conf(); s public.kids_stores; g record; v_today date := public.kids__today(); v_sum int; v_tax numeric := (public.kids__works_conf()->>'tax')::int / 100.0; v_full numeric := null;
begin
  if not (c->>'on')::boolean then raise exception 'STORE_OFF'; end if;
  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;
  if p_owner = v_id then raise exception 'BAD_ITEM'; end if;
  perform public.kids__store_tick(p_owner);
  select * into s from public.kids_stores where child_id = p_owner and lot is not null for update;
  if not found then raise exception 'NO_STORE'; end if;
  select * into g from public.kids__store_goods() x where x.good = p_good;
  if not found then raise exception 'BAD_ITEM'; end if;
  if coalesce((s.stock->>p_good)::int, 0) < 1 then raise exception 'SOLD_OUT'; end if;
  v_sum := case when s.day = v_today then s.day_sum else 0 end;
  if v_sum + g.price > (c->>'cap')::int then raise exception 'STORE_FULL'; end if;
  if (select count(*) from public.kids_store_log where owner = p_owner and buyer = v_id and public.kids__kst_day(at) = v_today) >= (c->>'friend_day')::int then raise exception 'STORE_DAY'; end if;
  if g.eat = 0 and coalesce((select count from public.kids_items where child_id = v_id and item = 'h_' || p_good), 0) >= 99 then raise exception 'BAG_FULL'; end if;
  update public.kids_children set fruits = fruits - g.price where id = v_id and fruits >= g.price;
  if not found then raise exception 'NO_FRUIT'; end if;
  update public.kids_stores set stock = jsonb_set(stock, array[p_good], to_jsonb((stock->>p_good)::int - 1)), till = till + g.price, day = v_today, day_sum = v_sum + g.price, total = total + g.price where child_id = p_owner;
  insert into public.kids_store_log (owner, good, price, buyer) values (p_owner, p_good, g.price, v_id);
  if v_tax > 0 then perform public.kids__book('village', v_today, 'tax', g.price * v_tax, 1, 'store', p_owner); end if;
  if g.eat > 0 then v_full := public.kids__hunger_add(v_id, g.eat);
  else insert into public.kids_items (child_id, item, count) values (v_id, 'h_' || p_good, 1) on conflict (child_id, item) do update set count = public.kids_items.count + 1; end if;
  return public.kids__store_json(v_id) || jsonb_build_object('bought', p_good, 'price', g.price, 'full', v_full, 'owner', p_owner, 'item', case when g.eat = 0 then 'h_' || p_good end);
end $$;

-- 집 꾸미기 물건 목록 세 곳에 여덟 가지를 더한다: kids_items의 검사, kids__home_items, kids_home_save (다른 작업이 목록을 늘렸어도 그대로 두고 끝에 붙인다)
do $$
declare d text; f text; v_ids constant text := '''h_f_rose'', ''h_f_sun'', ''h_f_tulip'', ''h_f_cosmos'', ''h_c_lav'', ''h_c_card'', ''h_c_basket'', ''h_c_wreath''';
begin
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_items_item_check' and conrelid = 'public.kids_items'::regclass;
  if d is null or d not like '%''y_gbed''::text%' then raise exception 'NO_CHECK'; end if;
  if d not like '%h_c_wreath%' then
    execute 'alter table public.kids_items drop constraint kids_items_item_check, add constraint kids_items_item_check ' || replace(d, '''y_gbed''::text', '''y_gbed''::text, ' || v_ids);
  end if;
  foreach f in array array['public.kids__home_items(uuid)', 'public.kids_home_save(text, jsonb, jsonb, integer)'] loop
    d := pg_get_functiondef(f::regprocedure);
    if d like '%h_c_wreath%' then continue; end if;
    if (length(d) - length(replace(d, '''y_gbed'',', ''))) <> length('''y_gbed'',') then raise exception 'LIST_CHANGED %', f; end if;
    execute replace(d, '''y_gbed'',', '''y_gbed'', ' || v_ids || ',');
  end loop;
end $$;

-- 이미 친구 가게에서 꽃과 소품을 산 아이에게 산 만큼 넣어 준다
insert into public.kids_items (child_id, item, count)
select l.buyer, 'h_' || l.good, least(99, count(*)) from public.kids_store_log l join public.kids__store_goods() g on g.good = l.good
 where l.buyer is not null and g.eat = 0 group by 1, 2
on conflict (child_id, item) do nothing;

revoke all on function public.kids__store_roll(uuid, timestamptz), public.kids__store_when(uuid, timestamptz), public.kids__store_next(uuid), public.kids__store_tick(uuid), public.kids__store_json(uuid), public.kids__store_who(bigint) from public, anon, authenticated;
