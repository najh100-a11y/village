-- 진숲 어린이 마을 — 제빵사만 하는 일: 오늘의 빵 진열대 (2026-12-27)
-- 목사님: "제빵사는 자격증 따고 일하는 부분에서 독특한 게 없네??" → 제안을 드리고 "일곱 직업 모두 새 일", "오늘의 빵도 좋네. 케익이나 독특한 빵 종류 말이지". 제빵사부터 만든다
-- 1) 지금 직업이 제빵사인 아이만 하루에 한 판(6개) 특별한 빵을 굽는다. 만들 수 있는 빵은 등급마다 셋씩 는다 (견습생 단팥빵·크림빵·컵케이크, 숙련공 시나몬롤·크루아상·생크림 케이크, 장인 곰돌이 빵·사과 파이·무지개 케이크). 케이크 셋은 크림 색과 올릴 것을 골라 꾸미고, 그 모습대로 진열된다
-- 2) 구운 빵은 구운 아이 이름과 함께 빵집 진열대에 오늘과 내일 놓인다. 다른 아이들이 산다. 한 판에서 한 아이가 둘까지. 값과 배부름은 과일 샌드위치와 같다
-- 3) 하나 팔릴 때마다 구운 아이가 열매 1개를 받는다 (빵집 통장이 낸다). 굽는 날에는 다른 직업처럼 자격 수당을 받고 경력이 1 는다
-- 4) 재료 값은 굽는 날 빵집이 빵 하나에 1개씩 쓴다. 빵집 통장이 30개 아래로 내려갈 때는 빼지 않는다 (마을 살림의 자격 수당과 같은 방법)
-- 5) 이틀이 지나 남은 빵은 이웃에게 나눈 것으로 센다. 따로 도는 일은 없다
-- 6) 산 아이는 '맛있어요'를 한 번 보낼 수 있다
-- 지우는 문장이 없다.

create table if not exists public.kids_baker_trays (
  id bigint generated always as identity primary key,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  bread text not null check (bread in ('redbean', 'cream', 'cupcake', 'cinnamon', 'croissant', 'cake', 'bear', 'applepie', 'rainbow')),
  deco text check (deco ~ '^(white|pink|choco|mint)-(berry|cherry|cookie|star)$'), -- 케이크 꾸미기: 크림 색-올린 것
  day date not null,
  n smallint not null default 6 check (n between 1 and 20),
  left_n smallint not null default 6 check (left_n >= 0),
  seen_n smallint not null default 0, -- 구운 아이가 알고 있는 팔린 수
  created_at timestamptz not null default now(),
  unique (child_id, day)
);
create index if not exists kids_baker_trays_day on public.kids_baker_trays (day);
create table if not exists public.kids_baker_buys (
  id bigint generated always as identity primary key,
  tray_id bigint not null references public.kids_baker_trays(id) on delete cascade,
  child_id uuid references public.kids_children(id) on delete set null,
  yum boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists kids_baker_buys_tray on public.kids_baker_buys (tray_id);
alter table public.kids_baker_trays enable row level security;
alter table public.kids_baker_buys enable row level security;
revoke all on public.kids_baker_trays, public.kids_baker_buys from anon, authenticated;

create or replace function public.kids__baker_menu()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_object_agg(id, jsonb_build_object('lv', lv, 'deco', deco) || (public.kids__food_menu()->'sandwich'))
    from (values ('redbean', 0, false), ('cream', 0, false), ('cupcake', 0, true), ('cinnamon', 1, false), ('croissant', 1, false), ('cake', 1, true), ('bear', 2, false), ('applepie', 2, false), ('rainbow', 2, true)) m(id, lv, deco)
$$;
create or replace function public.kids__baker_conf()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('on', (public.kids__career_conf()->>'on')::boolean, 'tray', 6, 'per', 2, 'pay', 1, 'days', 2, 'menu', public.kids__baker_menu())
$$;

create or replace function public.kids__baker_json(p_me uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c jsonb := public.kids__baker_conf(); v_today date := public.kids__today(); v_from date := public.kids__today() - (c->>'days')::int + 1; k public.kids_careers;
begin
  select * into k from public.kids_careers where child_id = p_me;
  return jsonb_build_object('conf', c, 'can', coalesce(k.job = 'bake', false) and (c->>'on')::boolean, 'lv', public.kids__career_lv((k.certs->'bake'->>'n')::int), 'bonus', public.kids__career_bonus(p_me, 'bake'),
    'baked', exists (select 1 from public.kids_baker_trays where child_id = p_me and day = v_today),
    'fruits', (select fruits from public.kids_children where id = p_me),
    'trays', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'bread', t.bread, 'deco', t.deco, 'by', c2.village_name, 'me', t.child_id = p_me, 'today', t.day = v_today, 'n', t.n, 'left', t.left_n,
        'got', (select count(*) from public.kids_baker_buys b where b.tray_id = t.id and b.child_id = p_me), 'yum', (select count(*) from public.kids_baker_buys b where b.tray_id = t.id and b.yum),
        'yummed', exists (select 1 from public.kids_baker_buys b where b.tray_id = t.id and b.child_id = p_me and b.yum)) order by t.day desc, t.id desc), '[]'::jsonb)
      from public.kids_baker_trays t join public.kids_children c2 on c2.id = t.child_id where t.day >= v_from),
    'mine', (select jsonb_build_object('trays', count(*), 'sold', coalesce(sum(t.n - t.left_n), 0), 'shared', coalesce(sum(t.left_n) filter (where t.day < v_from), 0), 'fresh', coalesce(sum(greatest(0, t.n - t.left_n - t.seen_n)), 0),
        'yum', (select count(*) from public.kids_baker_buys b join public.kids_baker_trays t2 on t2.id = b.tray_id where t2.child_id = p_me and b.yum))
      from public.kids_baker_trays t where t.child_id = p_me));
end $$;

-- 진열대 보기. p_seen: 팔린 수를 보았다고 적는다
create or replace function public.kids_baker(p_token text, p_seen boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  if p_seen then update public.kids_baker_trays set seen_n = n - left_n where child_id = v_id and seen_n <> n - left_n; end if;
  return public.kids__baker_json(v_id);
end $$;

create or replace function public.kids_baker_bake(p_token text, p_bread text, p_deco text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__baker_conf(); m jsonb := c->'menu'->coalesce(p_bread, ''); k public.kids_careers;
        v_day date := public.kids__today(); v_n int := (c->>'tray')::int; v_stuff numeric; v_bonus int; v_career jsonb; v_tray bigint;
begin
  if not (c->>'on')::boolean then raise exception 'CAREER_OFF'; end if;
  if m is null or (m->>'deco')::boolean <> (p_deco is not null) or p_deco !~ '^(white|pink|choco|mint)-(berry|cherry|cookie|star)$' then raise exception 'BAD_ITEM'; end if;
  select * into k from public.kids_careers where child_id = v_id for update;
  if not found or k.job is distinct from 'bake' then raise exception 'BAKER_ONLY'; end if;
  if public.kids__career_lv((k.certs->'bake'->>'n')::int) < (m->>'lv')::int then raise exception 'CRAFT_LEVEL'; end if;
  insert into public.kids_baker_trays (child_id, bread, deco, day, n, left_n) values (v_id, p_bread, p_deco, v_day, v_n, v_n) on conflict (child_id, day) do nothing returning id into v_tray;
  if v_tray is null then raise exception 'BAKER_DAY'; end if;
  v_stuff := (public.kids__food_conf()->>'stuff')::numeric * v_n;
  if (select coalesce(sum(amount), 0) from public.kids_ledger where account = 'bake') - v_stuff >= 30 then perform public.kids__book('bake', v_day, 'stuff', -v_stuff, v_n, p_bread); end if;
  v_bonus := public.kids__career_bonus(v_id, 'bake');
  if v_bonus > 0 then
    update public.kids_children set fruits = fruits + v_bonus where id = v_id;
    if (select coalesce(sum(amount), 0) from public.kids_ledger where account = 'village') - v_bonus >= 30 then perform public.kids__book('village', v_day, 'wage', -v_bonus, null, 'career', v_id); end if;
  end if;
  v_career := public.kids__career_mini(v_id) || public.kids__career_work(v_id, 'bake');
  return public.kids__baker_json(v_id) || jsonb_build_object('made', v_tray, 'paid', v_bonus, 'career', v_career, 'avatar', (select avatar from public.kids_children where id = v_id));
end $$;

create or replace function public.kids_baker_buy(p_token text, p_tray bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__baker_conf(); t public.kids_baker_trays; m jsonb; v_price int; v_tax numeric; v_pay int := (c->>'pay')::int; v_day date := public.kids__today();
begin
  select * into t from public.kids_baker_trays where id = p_tray for update;
  if not found or t.day < v_day - (c->>'days')::int + 1 then raise exception 'BAKER_GONE'; end if;
  if t.child_id = v_id then raise exception 'BAKER_SELF'; end if;
  if t.left_n < 1 then raise exception 'BAKER_SOLD'; end if;
  if (select count(*) from public.kids_baker_buys where tray_id = t.id and child_id = v_id) >= (c->>'per')::int then raise exception 'BAKER_PER'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_food:' || v_id::text));
  m := c->'menu'->t.bread; v_price := (m->>'price')::int;
  update public.kids_children set fruits = fruits - v_price where id = v_id and fruits >= v_price;
  if not found then raise exception 'NO_FRUIT'; end if;
  perform public.kids__food_add(v_id, t.bread, 1);
  update public.kids_baker_trays set left_n = left_n - 1 where id = t.id;
  insert into public.kids_baker_buys (tray_id, child_id) values (t.id, v_id);
  v_tax := v_price * (public.kids__food_conf()->>'tax')::int / 100.0;
  if v_tax > 0 then perform public.kids__book('village', v_day, 'tax', v_tax, null, t.bread, v_id); end if;
  perform public.kids__book('bake', v_day, 'sale', v_price - v_tax, 1, t.bread, v_id);
  update public.kids_children set fruits = fruits + v_pay where id = t.child_id; -- 구운 아이 몫
  perform public.kids__book('bake', v_day, 'wage', -v_pay, null, t.bread, t.child_id);
  insert into public.kids_food_log (child_id, kind, food, n) values (v_id, 'buy', t.bread, 1);
  return public.kids__baker_json(v_id) || jsonb_build_object('bought', t.bread, 'food', public.kids__food_json(v_id));
end $$;

create or replace function public.kids_baker_yum(p_token text, p_tray bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  if not exists (select 1 from public.kids_baker_buys where tray_id = p_tray and child_id = v_id and yum) then
    update public.kids_baker_buys set yum = true where id = (select min(id) from public.kids_baker_buys where tray_id = p_tray and child_id = v_id);
    if not found then raise exception 'NOT_FOUND'; end if;
  end if;
  return public.kids__baker_json(v_id);
end $$;

-- 있던 함수와 검사에 덧붙이기 (그 자리에만 끼워 넣는다. 자리를 못 찾으면 멈춘다)
do $$
declare d text; r record; n int;
begin
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_food_food_check' and conrelid = 'public.kids_food'::regclass;
  if d not like '%''redbean''%' then
    if position('''sandwich''::text' in d) = 0 then raise exception 'PATCH kids_food_food_check'; end if;
    execute 'alter table public.kids_food drop constraint kids_food_food_check, add constraint kids_food_food_check '
      || replace(d, '''sandwich''::text', '''sandwich''::text, ''redbean''::text, ''cream''::text, ''cupcake''::text, ''cinnamon''::text, ''croissant''::text, ''cake''::text, ''bear''::text, ''applepie''::text, ''rainbow''::text');
  end if;
  for r in select * from (values
    ('public.kids__food_conf()', '''menu'', public.kids__food_menu())', '''menu'', public.kids__food_menu(), ''special'', public.kids__baker_menu())', 'kids__baker_menu'),
    ('public.kids_food_eat(text, text)', 'not (c->''menu'') ? coalesce(p_food, '''')', 'not ((c->''menu'') || (c->''special'')) ? coalesce(p_food, '''')', '(c->''special'')) ?'),
    ('public.kids_food_eat(text, text)', 'coalesce(c->''menu''->p_food->>''eat'',', 'coalesce(c->''menu''->p_food->>''eat'', c->''special''->p_food->>''eat'',', 'c->''special''->p_food'),
    ('public.kids_t_career(text)', '''crafts'', (select count(*)', '''trays'', (select count(*) from public.kids_baker_trays t where t.child_id = k.child_id), ''sold'', (select coalesce(sum(t.n - t.left_n), 0) from public.kids_baker_trays t where t.child_id = k.child_id), ''crafts'', (select count(*)', 'kids_baker_trays'),
    ('public.kids_features()', '''career'', true,', '''career'', true, ''baker'', true,', '''baker''')
  ) x(f, a, b, mark) loop
    d := pg_get_functiondef(r.f::regprocedure);
    if position(r.mark in d) > 0 then continue; end if;
    n := (length(d) - length(replace(d, r.a, ''))) / length(r.a);
    if n <> 1 then raise exception 'PATCH % % %', r.f, r.mark, n; end if;
    execute replace(d, r.a, r.b);
  end loop;
end $$;

revoke all on function public.kids__baker_menu(), public.kids__baker_conf(), public.kids__baker_json(uuid) from public, anon, authenticated;
