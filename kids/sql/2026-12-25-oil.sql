-- 진숲 어린이 마을 — 진숲 정유와 주유소 (2026-12-25)
-- 건의함 157번: "정유 회사 만들었으면 좋겠어요. 이름은 '진숲 정유'로 하고 자동차 계열의 탈것에 기름을 넣을 수 있게 해 주세요. 그리고 주유소를 추가해 주세요."
-- 목사님: "일단 정유 회사도 진행하고"
-- 1) 회사 'oil'(진숲 정유)을 더한다. 밑천 30개. 일은 다른 회사와 같은 세 단계(refine)이고 자리는 증류탑 셋(oi1~oi3)이다.
--    월요일과 목요일 아침 6시에 원유 실은 배가 들어오면 일이 생기고(cause crude), 주유소 기름이 다섯 통 아래로 줄어도 생긴다(cause low).
--    한 번 끝나면 마을 살림이 배와 농기계에 넣을 기름 값을 내고(품삯 셋 + 1), 정유는 원유 값 1을 쓰고, 주유소에 기름 열두 통이 찬다.
-- 2) 다른 나라 수출 물건에 연료(fuel)를 더한다. 자리는 oi2, oi3 (oi1은 마을 몫으로 남긴다).
-- 3) 아이마다 기름통 하나(kids_fuel). 오토바이와 자동차가 달린 만큼 줄고, 비면 천천히 간다(화면이 정한다). 처음에는 가득 차 있다.
--    가득 차면 6000m, 열매 하나에 3000m(반 통). 값 가운데 세금은 마을 살림, 나머지는 진숲 정유 매출이다. 주유소 기름이 모자라면 정유가 다른 마을에서 사 온다(통마다 0.5).
-- 4) 선생님은 기름을 켜고 끄고 값을 정한다 (kids_t_fuel_set).
-- 5) 지금 서버 함수는 정의를 읽어 바꿀 자리가 꼭 맞을 때만 고친다. 이미 있으면 건너뛴다. 지우는 문장이 없다.

create table if not exists public.kids_fuel (
  child_id uuid primary key references public.kids_children(id) on delete cascade,
  m numeric(9,1) not null default 6000 check (m >= 0 and m <= 6000),
  at timestamptz not null default now(),
  bought integer not null default 0
);
alter table public.kids_fuel enable row level security;
revoke all on public.kids_fuel from public, anon, authenticated;

-- 표가 받는 회사, 일, 물건 이름을 늘린다 (지금 정의를 읽어 끝에 잇는다)
do $chk$
declare d text; r record;
begin
  for r in select * from (values
    ('kids_ledger', 'kids_ledger_account_check', $a$'bake'::text]$a$, $b$'bake'::text, 'oil'::text]$b$, $c$'oil'$c$),
    ('kids_breaks', 'kids_breaks_account_check', $a$'bake'::text]$a$, $b$'bake'::text, 'oil'::text]$b$, $c$'oil'$c$),
    ('kids_breaks', 'kids_breaks_kind_check', $a$'bakeorder'::text]$a$, $b$'bakeorder'::text, 'refine'::text]$b$, $c$'refine'$c$),
    ('kids_exports', 'kids_exports_account_check', $a$'bake'::text]$a$, $b$'bake'::text, 'oil'::text]$b$, $c$'oil'$c$),
    ('kids_exports', 'kids_exports_product_check', $a$'bread'::text]$a$, $b$'bread'::text, 'fuel'::text]$b$, $c$'fuel'$c$)) t(tb, cn, a, b, has) loop
    select pg_get_constraintdef(oid) into d from pg_constraint where conname = r.cn and conrelid = ('public.' || r.tb)::regclass;
    if position(r.has in d) = 0 then
      if (length(d) - length(replace(d, r.a, ''))) / length(r.a) <> 1 then raise exception 'PATCH %', r.cn; end if;
      execute format('alter table public.%I drop constraint %I', r.tb, r.cn);
      execute format('alter table public.%I add constraint %I ', r.tb, r.cn) || replace(d, r.a, r.b);
    end if;
  end loop;
end $chk$;

insert into public.kids_ledger (account, day, kind, amount)
select 'oil', public.kids__today(), 'seed', 30 where not exists (select 1 from public.kids_ledger where account = 'oil' and kind = 'seed');
insert into public.kids_works_state (key, value) values ('fuel', '{"stock": 12}'::jsonb) on conflict (key) do nothing;

create or replace function public.kids__fuel_conf()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('on', public.kids__conf_int('fuel_on', 1, 0, 1) = 1, 'price', public.kids__conf_int('fuel_price', 1, 1, 3),
    'cap', 6000, 'per', 3000, 'batch', 12, 'low', 5, 'max', 99, 'crude', 1, 'buyin', 0.5,
    'stock', coalesce((select (value->>'stock')::int from public.kids_works_state where key = 'fuel'), 0))
$$;
revoke all on function public.kids__fuel_conf() from public, anon, authenticated;

create or replace function public.kids__fuel_json(p_child uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select public.kids__fuel_conf() || jsonb_build_object('m', coalesce((select f.m from public.kids_fuel f where f.child_id = p_child), 6000),
    'fruits', (select fruits from public.kids_children where id = p_child))
$$;
revoke all on function public.kids__fuel_json(uuid) from public, anon, authenticated;

-- 내 기름통 보기와 달린 거리 알리기. 지난번부터 흐른 시간으로 달릴 수 있는 거리(1초에 16m)까지만 셈한다
create or replace function public.kids_fuel(p_token text, p_m integer default 0)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__fuel_conf(); v_m numeric := greatest(0, coalesce(p_m, 0));
begin
  insert into public.kids_fuel (child_id) values (v_id) on conflict (child_id) do nothing;
  if v_m > 0 and (c->>'on')::boolean then
    update public.kids_fuel set m = greatest(0, m - least(v_m, extract(epoch from now() - at)::numeric * 16 + 200)), at = now() where child_id = v_id;
  end if;
  return public.kids__fuel_json(v_id);
end $$;
revoke all on function public.kids_fuel(text, integer) from public;
grant execute on function public.kids_fuel(text, integer) to anon, authenticated;

-- 주유소에서 기름 넣기. p_n: 열매 몇 개어치(한 개에 반 통). 다 차지 않을 만큼만 셈하고, 거의 가득 차 있으면 받지 않는다
create or replace function public.kids_fuel_buy(p_token text, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__fuel_conf(); f public.kids_fuel; v_n int := coalesce(p_n, 0);
        v_cap numeric := (c->>'cap')::numeric; v_per numeric := (c->>'per')::numeric; v_price int; v_tax numeric; v_day date := public.kids__today(); v_stock int; v_short int;
begin
  if not (c->>'on')::boolean then raise exception 'FUEL_OFF'; end if;
  if v_n < 1 or v_n > 4 then raise exception 'BAD_ITEM'; end if;
  insert into public.kids_fuel (child_id) values (v_id) on conflict (child_id) do nothing;
  select * into f from public.kids_fuel where child_id = v_id for update;
  if f.m >= v_cap * 0.97 then raise exception 'TANK_FULL'; end if;
  v_n := least(v_n, ceil((v_cap - f.m) / v_per)::int);
  v_price := v_n * (c->>'price')::int;
  update public.kids_children set fruits = fruits - v_price where id = v_id and fruits >= v_price;
  if not found then raise exception 'NO_FRUIT'; end if;
  update public.kids_fuel set m = least(v_cap, m + v_n * v_per), at = now(), bought = bought + v_n where child_id = v_id;
  v_tax := v_price * (public.kids__works_conf()->>'tax')::int / 100.0;
  if v_tax > 0 then perform public.kids__book('village', v_day, 'tax', v_tax, null, 'fuel', v_id); end if;
  perform public.kids__book('oil', v_day, 'sale', v_price - v_tax, v_n, 'fuel', v_id);
  -- 주유소에 남은 기름. 모자란 만큼은 다른 마을에서 사 온다
  select (value->>'stock')::int into v_stock from public.kids_works_state where key = 'fuel' for update;
  v_short := greatest(0, v_n - coalesce(v_stock, 0));
  v_stock := greatest(0, coalesce(v_stock, 0) - v_n);
  update public.kids_works_state set value = jsonb_set(value, '{stock}', to_jsonb(v_stock)) where key = 'fuel';
  if v_short > 0 then perform public.kids__book('oil', v_day, 'stuff', -(c->>'buyin')::numeric * v_short, v_short, 'fuel'); end if;
  if v_stock < (c->>'low')::int and not exists (select 1 from public.kids_breaks where account = 'oil' and done_at is null and export_id is null) then
    perform public.kids__works_pick('oil', 'low' || now()::text, 'low', now());
  end if;
  return public.kids__fuel_json(v_id) || jsonb_build_object('bought', v_n, 'paid', v_price);
end $$;
revoke all on function public.kids_fuel_buy(text, integer) from public;
grant execute on function public.kids_fuel_buy(text, integer) to anon, authenticated;

create or replace function public.kids_t_fuel_set(p_token text, p_on integer default null, p_price integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  if (p_on is not null and p_on not between 0 and 1) or (p_price is not null and p_price not between 1 and 3) then raise exception 'BAD_WORKS'; end if;
  insert into public.kids_config (key, value)
  select k, v::text from (values ('fuel_on', p_on), ('fuel_price', p_price)) s(k, v) where v is not null
  on conflict (key) do update set value = excluded.value;
  return public.kids_t_works(p_token);
end $$;
revoke all on function public.kids_t_fuel_set(text, integer, integer) from public;
grant execute on function public.kids_t_fuel_set(text, integer, integer) to anon, authenticated;

do $patch$
declare d text;
  -- (고칠 함수, 찾을 글, 바꿀 글, 나와야 하는 횟수, 이미 고쳤는지 보는 글)
  v_p constant text[][] := array[
    array['public.kids__works_spots(text)', $a$    when 'hull' then array['sb_ship', 'sb_boat']$a$, $b$    when 'hull' then array['sb_ship', 'sb_boat']
    when 'oil' then array['oi1', 'oi2', 'oi3']$b$, '1', 'oi1'],
    array['public.kids__works_pick(text, text, text, timestamptz)', $a$when 'hull' then 'scrape' else$a$, $b$when 'hull' then 'scrape' when 'oil' then 'refine' else$b$, '1', 'refine'],
    array['public.kids__works_break(text, text, text, timestamptz)', $a$when p_spot like 'cf%' then 'car'$a$, $b$when p_spot like 'cf%' then 'car' when p_spot like 'oi%' then 'oil'$b$, '1', $c$'oil'$c$],
    array['public.kids__works_tick()', $a$      if v_dow in (2, 5) then perform public.kids__works_pick('road',$a$, $b$      if v_dow in (1, 4) and (select count(*) from public.kids_breaks where account = 'oil' and done_at is null and export_id is null) < 2 then
        perform public.kids__works_pick('oil', 'crude' || v_day::text, 'crude', h);
      end if;
      if v_dow in (2, 5) then perform public.kids__works_pick('road',$b$, '1', $c$'crude'$c$],
    array['public.kids__works_close(date)', $a$'ship', 'bake']$a$, $b$'ship', 'bake', 'oil']$b$, '1', $c$'oil'$c$],
    array['public.kids__works_json(uuid)', $a$'ship', 'bake']) a)$a$, $b$'ship', 'bake', 'oil']) a), 'fuel', public.kids__fuel_conf()$b$, '1', $c$'oil'$c$],
    array['public.kids_job_done(text, bigint, integer)', $a$    if b.kind in ('repair', 'pave', 'boatfix', 'scrape') then$a$, $b$    if b.kind = 'refine' and b.export_id is null then -- 마을에서 쓸 기름: 주유소에 기름이 차고, 정유는 원유 값을 쓴다
      update public.kids_works_state set value = jsonb_set(value, '{stock}', to_jsonb(least((public.kids__fuel_conf()->>'max')::int, coalesce((value->>'stock')::int, 0) + (public.kids__fuel_conf()->>'batch')::int))) where key = 'fuel';
      perform public.kids__book('oil', v_today, 'stuff', -(public.kids__fuel_conf()->>'crude')::numeric, 1, 'crude');
    end if;
    if b.kind in ('repair', 'pave', 'boatfix', 'scrape') or (b.kind = 'refine' and b.export_id is null) then$b$, '1', 'refine'],
    array['public.kids__export_item(text)', $a$jsonb_build_array('bk1', 'bk2', 'bk3'))$a$, $b$jsonb_build_array('bk1', 'bk2', 'bk3'))
    when 'fuel' then jsonb_build_object('account', 'oil', 'kind', 'refine', 'margin', 3, 'stuff', 2, 'spots', jsonb_build_array('oi2', 'oi3'))$b$, '1', $c$'fuel'$c$],
    array['public.kids__export_make(timestamptz, text, text)', $a$P text[] := array['car', 'furniture', 'bread', 'ship'];$a$, $b$P text[] := array['car', 'furniture', 'bread', 'ship', 'fuel'];$b$, '1', $c$'ship', 'fuel'$c$],
    array['public.kids__export_make(timestamptz, text, text)', $a$case when r < 7 then 'car' when r < 12 then 'furniture' when r < 17 then 'bread' else 'ship' end$a$,
      $b$case when r < 6 then 'car' when r < 10 then 'furniture' when r < 14 then 'bread' when r < 17 then 'fuel' else 'ship' end$b$, '1', $c$then 'fuel' else$c$],
    array['public.kids__export_make(timestamptz, text, text)', $a$    for k in 1 .. 4 loop$a$, $b$    for k in 1 .. 5 loop$b$, '1', 'for k in 1 .. 5 loop'],
    array['public.kids__export_make(timestamptz, text, text)', $a$array_position(P, v_prod) % 4]$a$, $b$array_position(P, v_prod) % 5]$b$, '1', 'v_prod) % 5]'],
    array['public.kids_features()', $a$'story', true$a$, $b$'story', true, 'oil', true$b$, '1', $c$'oil', true$c$]];
  i int;
begin
  for i in 1 .. array_length(v_p, 1) loop
    d := pg_get_functiondef(v_p[i][1]::regprocedure);
    if position(v_p[i][5] in d) = 0 then
      if (length(d) - length(replace(d, v_p[i][2], ''))) / length(v_p[i][2]) <> v_p[i][4]::int then raise exception 'PATCH % %', i, v_p[i][1]; end if;
      execute replace(d, v_p[i][2], v_p[i][3]);
    end if;
  end loop;
end $patch$;
