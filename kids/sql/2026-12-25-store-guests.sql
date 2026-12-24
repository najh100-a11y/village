-- 진숲 어린이 마을 — 내 가게: 되팔기, 손님맞이, 장터 도감, 손님 셈을 10분마다 (2026-12-25)
-- 목사님: "건의 두개 진행하고, 가게를 열어도 살 사람이 없을 거 같은데 대책을 세워야 할 듯"
-- 1) 되팔기(kids_store_close): 건의함 160번. 투자한 열매(차리기, 넓히기, 가구, 종류 바꾸기를 모두 더한 spent)의 절반(버림)과 금고의 열매를 받는다.
--    탈것 되팔기처럼 절반이라 되풀이해도 늘 손해다. 절반은 번 열매(십일조 셈)로 세지 않고, 금고의 열매는 여느 때처럼 센다. 물건과 가구는 가게와 함께 넘긴다.
--    줄을 지우지 않고 lot을 비워 둔다. 오늘 번 열매와 맞은 손님 수는 남아서, 접고 다시 차려도 하루 한도가 새로 생기지 않는다. 접은 기록은 past에 남긴다.
-- 2) 손님맞이(kids_store_serve): 주인이 가게에서 직접 손님을 맞는다. 하루에 단계마다 3, 4, 5명. 손님이 달라는 물건(진열한 것 가운데 1~2가지, 모두 3개까지)과 낸 열매는
--    서버가 정한다(kids__store_guest, 아이와 날과 차례로 정해져 새로 고쳐도 같다). 저절로 오는 손님과 합쳐 하루 store_cap(10)개까지인 것은 그대로다.
-- 3) 장터 도감: 친구 가게에서 산 적이 있는 물건(kids_store_log의 buyer). 따로 표를 두지 않는다. 열매는 주지 않는다.
-- 4) 저절로 오는 손님을 한 시간마다 두 번 대신 10분마다 한 번 본다. 하루에 오는 수(v_vis)는 그대로이고, 아이 눈에 더 빨리 보인다.
-- 지우는 문장이 없다.

alter table public.kids_stores alter column lot drop not null;
alter table public.kids_stores add column if not exists serve_day date;
alter table public.kids_stores add column if not exists serve_n integer not null default 0;
alter table public.kids_stores add column if not exists closed_at timestamptz;
alter table public.kids_stores add column if not exists past jsonb not null default '[]'::jsonb;

create or replace function public.kids__store_conf()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('on', public.kids__conf_int('store_on', 1, 0, 1) = 1, 'cap', public.kids__conf_int('store_cap', 10, 0, 50),
    'cost', jsonb_build_array(30, 50, 80), 'room', jsonb_build_array(12, 20, 32), 'kinds', jsonb_build_array(2, 3, 4), 'grid', jsonb_build_array(jsonb_build_array(4, 3), jsonb_build_array(6, 5), jsonb_build_array(8, 6)),
    'open', 9, 'close', 19, 'batch', 4, 'rekind', 10, 'paper', 6, 'friend_day', 3, 'serve', jsonb_build_array(3, 4, 5), 'back', 50)
$$;
-- 손님을 셈하는 10분 칸의 시작
create or replace function public.kids__store_slot()
returns timestamptz language sql stable set search_path = '' as $$ select to_timestamp(floor(extract(epoch from now()) / 600) * 600) $$;
create or replace function public.kids__store_who(p_r bigint)
returns text language sql immutable set search_path = '' as $$
  select (array['이웃 마을 할머니', '여행 온 가족', '무역 배 선원', '산 너머 화가', '바닷가 마을 삼촌', '소풍 온 형제', '옆 마을 빵 굽는 분', '자전거 탄 누나', '사진 찍는 아저씨', '꽃을 좋아하는 이모', '우체부 아저씨', '쌍둥이 자매'])[1 + (p_r % 12)::int]
$$;

-- 지난번부터 지금까지 저절로 온 손님을 셈한다 (10분씩, 많아야 열흘 치)
create or replace function public.kids__store_tick(p_child uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.kids_stores; c jsonb := public.kids__store_conf(); h timestamptz; v_to timestamptz := public.kids__store_slot(); k timestamp; v_day date; v_hr int; v_cap int := (c->>'cap')::int; v_tax numeric := (public.kids__works_conf()->>'tax')::int / 100.0;
        v_vis numeric; r bigint; g record; v_goods int; v_base int;
begin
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
      r := abs(hashtext('store10:' || p_child::text || ':' || extract(epoch from h)::bigint)::bigint);
      if (r % 6000) < v_vis * 100 then -- 하루 예순 칸에 한 번씩, 하루에 v_vis명쯤
        select x.good, x.price into g from public.kids__store_goods() x where coalesce((s.stock->>x.good)::int, 0) > 0 and s.day_sum + x.price <= v_cap
          order by abs(hashtext(x.good || ':' || r)::bigint) limit 1;
        if found then
          s.stock := jsonb_set(s.stock, array[g.good], to_jsonb((s.stock->>g.good)::int - 1));
          s.till := s.till + g.price; s.day_sum := s.day_sum + g.price; s.total := s.total + g.price;
          insert into public.kids_store_log (owner, good, price, who, at) values (p_child, g.good, g.price, public.kids__store_who(r / 6000), h + make_interval(secs => (r / 13) % 590));
          if v_tax > 0 then perform public.kids__book('village', v_day, 'tax', g.price * v_tax, 1, 'store', p_child); end if;
          select count(*) into v_goods from jsonb_each_text(s.stock) where value::int > 0;
        end if;
      end if;
    end if;
    h := h + interval '10 minutes';
  end loop;
  update public.kids_stores set stock = s.stock, till = s.till, day = s.day, day_sum = s.day_sum, total = s.total, tick_at = v_to where child_id = p_child;
end $$;

-- 지금 가게 앞에서 주인을 기다리는 손님: 몇 번째인지(i), 누구인지, 달라는 물건(want), 모두 얼마(sum), 낸 열매(pay). 없으면 null
create or replace function public.kids__store_guest(p_child uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare s public.kids_stores; c jsonb := public.kids__store_conf(); v_today date := public.kids__today(); v_i int; v_left int; r bigint; a record; b record; na int; nb int := 0; v_sum int; v_pay int; w jsonb;
begin
  select * into s from public.kids_stores where child_id = p_child and lot is not null;
  if not found or not (c->>'on')::boolean or extract(dow from v_today) = 0 then return null; end if;
  v_i := case when s.serve_day = v_today then s.serve_n else 0 end;
  if v_i >= (c->'serve'->>(s.level - 1))::int then return null; end if;
  v_left := (c->>'cap')::int - case when s.day = v_today then s.day_sum else 0 end;
  r := abs(hashtext('guest:' || p_child::text || ':' || v_today || ':' || v_i)::bigint);
  select x.good, x.price, (s.stock->>x.good)::int as have into a from public.kids__store_goods() x where coalesce((s.stock->>x.good)::int, 0) > 0 and x.price <= v_left order by abs(hashtext(x.good || ':g' || r)::bigint) limit 1;
  if not found then return null; end if;
  na := least(1 + (r % 2)::int, a.have, v_left / a.price); v_sum := na * a.price;
  w := jsonb_build_array(jsonb_build_object('good', a.good, 'n', na));
  if (r / 2) % 5 < 2 then
    select x.good, x.price into b from public.kids__store_goods() x where x.good <> a.good and coalesce((s.stock->>x.good)::int, 0) > 0 and x.price <= v_left - v_sum order by abs(hashtext(x.good || ':g' || r)::bigint) limit 1;
    if found then nb := 1; v_sum := v_sum + b.price; w := w || jsonb_build_object('good', b.good, 'n', nb); end if;
  end if;
  v_pay := case when (r / 11) % 4 = 0 then v_sum when v_sum <= 5 then 5 else 10 end;
  return jsonb_build_object('i', v_i, 'who', public.kids__store_who(abs(hashtext('who:' || p_child::text || ':' || v_today)::bigint) + v_i * 5), -- 같은 날에는 손님이 겹치지 않는다
    'want', w, 'sum', v_sum, 'pay', v_pay);
end $$;
revoke all on function public.kids__store_conf(), public.kids__store_slot(), public.kids__store_who(bigint), public.kids__store_tick(uuid), public.kids__store_guest(uuid) from public, anon, authenticated;

create or replace function public.kids__store_json(p_me uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c jsonb := public.kids__store_conf(); s public.kids_stores; v_today date := public.kids__today();
begin
  select * into s from public.kids_stores where child_id = p_me and lot is not null;
  return jsonb_build_object('conf', c, 'now', public.kids__now_ms(), 'sunday', extract(dow from v_today) = 0, 'fruits', (select fruits from public.kids_children where id = p_me), 'crops', public.kids__crops(p_me),
    'stores', (select coalesce(jsonb_agg(jsonb_build_object('lot', x.lot, 'id', x.child_id, 'name', k.village_name, 'kind', x.kind, 'level', x.level, 'look', x.look, 'items', x.items,
        'stock', (select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from jsonb_each(x.stock) where value::text::int > 0),
        'full', x.day = v_today and x.day_sum >= (c->>'cap')::int) order by x.lot), '[]'::jsonb) from public.kids_stores x join public.kids_children k on k.id = x.child_id where x.lot is not null),
    'dex', (select coalesce(jsonb_agg(distinct l.good), '[]'::jsonb) from public.kids_store_log l where l.buyer = p_me),
    'mine', case when s.child_id is null then null else jsonb_build_object('lot', s.lot, 'own', s.own, 'till', s.till, 'today', case when s.day = v_today then s.day_sum else 0 end, 'total', s.total, 'spent', s.spent,
        'back', s.spent * (c->>'back')::int / 100, 'served', case when s.serve_day = v_today then s.serve_n else 0 end, 'guest', public.kids__store_guest(p_me),
        'pts', public.kids__store_pts(s.items, s.look), 'visits', 3 + s.level + least(4, public.kids__store_pts(s.items, s.look) / 12) + least(3, (select count(*) from jsonb_each_text(s.stock) where value::int > 0)),
        'log', (select coalesce(jsonb_agg(jsonb_build_object('good', l.good, 'price', l.price, 'who', coalesce(b.village_name, l.who), 'kid', l.buyer is not null, 'at', floor(extract(epoch from l.at) * 1000)::bigint) order by l.at desc), '[]'::jsonb)
                  from (select * from public.kids_store_log where owner = p_me and at >= s.opened_at order by at desc limit 12) l left join public.kids_children b on b.id = l.buyer)) end);
end $$;
revoke all on function public.kids__store_json(uuid) from public, anon, authenticated;
create index if not exists kids_store_log_buyer on public.kids_store_log (buyer) where buyer is not null;

create or replace function public.kids_stores(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); r record;
begin
  for r in select child_id from public.kids_stores where lot is not null and tick_at < public.kids__store_slot() order by child_id loop perform public.kids__store_tick(r.child_id); end loop;
  return public.kids__store_json(v_id);
end $$;

-- 가게 차리기 (접었던 아이는 비워 둔 줄을 다시 쓴다)
create or replace function public.kids_store_open(p_token text, p_lot integer, p_kind text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__store_conf(); v_cost int := (c->'cost'->>0)::int;
begin
  if not (c->>'on')::boolean then raise exception 'STORE_OFF'; end if;
  if p_lot is null or p_lot not between 1 and 24 or p_kind is null or p_kind not in ('veg', 'juice', 'snack', 'flower', 'craft') then raise exception 'BAD_ITEM'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_store_open'));
  if exists (select 1 from public.kids_stores where child_id = v_id and lot is not null) then raise exception 'STORE_HAVE'; end if;
  if exists (select 1 from public.kids_stores where lot = p_lot) then raise exception 'LOT_TAKEN'; end if;
  update public.kids_children set fruits = fruits - v_cost where id = v_id and fruits >= v_cost;
  if not found then raise exception 'NO_FRUIT'; end if;
  insert into public.kids_stores as t (child_id, lot, kind, own, items, spent, tick_at) values (v_id, p_lot, p_kind, '{"sf_counter": 1, "sf_crate": 1}'::jsonb,
    '[{"k": "sf_crate", "x": 0, "y": 0, "r": 0}, {"k": "sf_counter", "x": 2, "y": 1, "r": 0}]'::jsonb, v_cost, public.kids__store_slot())
  on conflict (child_id) do update set lot = excluded.lot, kind = excluded.kind, level = 1, look = '{"w": 0, "f": 0, "c": 0}'::jsonb, own = excluded.own, items = excluded.items, stock = '{}'::jsonb,
    till = 0, total = 0, spent = excluded.spent, tick_at = excluded.tick_at, opened_at = now(), closed_at = null; -- day, day_sum, serve_day, serve_n은 남긴다
  return public.kids__store_json(v_id);
end $$;

-- 손님맞이: 화면이 보여 준 손님(p_i번째, p_want)이 지금 기다리는 손님과 같을 때만 판다
create or replace function public.kids_store_serve(p_token text, p_i integer, p_want jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); s public.kids_stores; g jsonb; e jsonb; v_today date := public.kids__today(); v_sum int; v_price int; j int; v_tax numeric := (public.kids__works_conf()->>'tax')::int / 100.0;
begin
  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;
  perform public.kids__store_tick(v_id); -- 저절로 온 손님을 먼저 셈해야 하루 한도가 맞는다
  select * into s from public.kids_stores where child_id = v_id and lot is not null for update;
  if not found then raise exception 'NO_STORE'; end if;
  g := public.kids__store_guest(v_id);
  if g is null then raise exception 'NO_GUEST'; end if;
  if (g->>'i')::int is distinct from p_i or (g->'want') is distinct from p_want then raise exception 'GUEST_CHANGED'; end if;
  v_sum := (g->>'sum')::int;
  for e in select * from jsonb_array_elements(g->'want') loop
    select price into v_price from public.kids__store_goods() x where x.good = e->>'good';
    s.stock := jsonb_set(s.stock, array[e->>'good'], to_jsonb((s.stock->>(e->>'good'))::int - (e->>'n')::int));
    for j in 1 .. (e->>'n')::int loop insert into public.kids_store_log (owner, good, price, who) values (v_id, e->>'good', v_price, g->>'who'); end loop;
  end loop;
  update public.kids_stores set stock = s.stock, till = s.till + v_sum, total = s.total + v_sum, day = v_today, day_sum = case when s.day = v_today then s.day_sum else 0 end + v_sum,
    serve_day = v_today, serve_n = p_i + 1 where child_id = v_id;
  if v_tax > 0 then perform public.kids__book('village', v_today, 'tax', v_sum * v_tax, 1, 'store', v_id); end if;
  return public.kids__store_json(v_id) || jsonb_build_object('sold', v_sum, 'who', g->>'who');
end $$;

-- 가게 되팔기
create or replace function public.kids_store_close(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__store_conf(); s public.kids_stores; v_back int;
begin
  perform public.kids__store_tick(v_id);
  select * into s from public.kids_stores where child_id = v_id and lot is not null for update;
  if not found then raise exception 'NO_STORE'; end if;
  v_back := s.spent * (c->>'back')::int / 100;
  if s.till > 0 then update public.kids_children set fruits = fruits + s.till where id = v_id; end if; -- 금고의 열매는 번 열매
  perform set_config('kids.no_income', '1', true); -- 돌려받는 절반은 번 열매로 세지 않는다
  update public.kids_children set fruits = fruits + v_back where id = v_id;
  update public.kids_stores set lot = null, level = 1, look = '{"w": 0, "f": 0, "c": 0}'::jsonb, items = '[]'::jsonb, own = '{}'::jsonb, stock = '{}'::jsonb, till = 0, total = 0, spent = 0, closed_at = now(),
    past = past || jsonb_build_object('at', now(), 'lot', s.lot, 'kind', s.kind, 'level', s.level, 'spent', s.spent, 'total', s.total, 'till', s.till, 'back', v_back) where child_id = v_id;
  return public.kids__store_json(v_id) || jsonb_build_object('back', v_back, 'till', s.till);
end $$;

create or replace function public.kids_t_store(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); r record; v_today date := public.kids__today();
begin
  for r in select child_id from public.kids_stores where lot is not null and tick_at < public.kids__store_slot() order by child_id loop perform public.kids__store_tick(r.child_id); end loop;
  return jsonb_build_object('conf', public.kids__store_conf(), 'stores', (select coalesce(jsonb_agg(jsonb_build_object('name', k.village_name, 'lot', s.lot, 'kind', s.kind, 'level', s.level, 'spent', s.spent, 'total', s.total, 'till', s.till,
      'today', case when s.day = v_today then s.day_sum else 0 end, 'week', (select coalesce(sum(price), 0) from public.kids_store_log l where l.owner = s.child_id and l.at > greatest(s.opened_at, now() - interval '7 days')),
      'stock', (select coalesce(sum(value::int), 0) from jsonb_each_text(s.stock)), 'pts', public.kids__store_pts(s.items, s.look)) order by s.lot), '[]'::jsonb)
    from public.kids_stores s join public.kids_children k on k.id = s.child_id where s.lot is not null));
end $$;

-- 나머지 함수는 접은 가게(lot이 빈 줄)를 가게가 없는 것으로 보게 한 곳씩만 고친다
do $patch$
declare d text; f text; a text;
begin
  foreach f in array array['kids_store_up(text)', 'kids_store_kind(text, text)', 'kids_store_mat(text, text, integer)', 'kids_store_make(text, text)', 'kids_store_take(text)', 'kids_store_fix(text, text)', 'kids_store_save(text, jsonb, jsonb)', 'kids_store_buy(text, uuid, text)'] loop
    d := pg_get_functiondef(('public.' || f)::regprocedure);
    if position('lot is not null' in d) = 0 then
      a := 'from public.kids_stores where child_id = ' || case when f like 'kids_store_buy%' then 'p_owner' else 'v_id' end;
      if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'PATCH %', f; end if;
      execute replace(d, a, a || ' and lot is not null');
    end if;
  end loop;
  foreach f in array array['kids_store_serve(text, integer, jsonb)', 'kids_store_close(text)'] loop
    execute 'revoke all on function public.' || f || ' from public';
    execute 'grant execute on function public.' || f || ' to anon, authenticated';
  end loop;
end $patch$;
