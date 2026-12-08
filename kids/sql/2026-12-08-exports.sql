-- 진숲 어린이 마을: 다른 나라 수출 주문 (2026-12-08)
-- 목사님 요청: "내수만으로는 어려우니 랜덤으로 다른 나라에서 자동차 등등 주문이 들어오고 그래야 할 듯"
-- 정한 것: 자동차, 배, 가구, 빵을 지어낸 나라들이 하루 1~2번 무작위로 주문한다(주일 빼고, 아침 8시~저녁 7시 사이 어느 시간).
--   주문 하나는 몇 개(자동차 2~3대, 배 1척, 가구 2~3점, 빵 2~3상자)이고, 하나하나가 그 회사의 일감(kids_breaks)이 된다.
--   아이가 일 놀이를 마치면 지금처럼 회사가 품삯을 주고, 그 하나의 수출 값이 회사 통장에 '수출 대금'으로 들어오며 재료 값이 나간다.
--   다음 일하는 날 밤 11시까지 다 만들지 못하면 남은 것은 취소된다(이미 만든 것의 값은 그대로).
-- 자동차는 공장 조립 칸 셋 가운데 둘(cf1, cf2)을 쓰고 셋째 칸(cf3)은 열매 상점 탈것 주문을 위해 비워 둔다. 칸이 모자라면 칸이 빌 때 들어간다.
-- 같은 물건 주문이 아직 열려 있으면 다른 물건을 고른다(배를 짓는 비탈길은 하나뿐이라).
-- 배는 조선소 비탈길(sb_new), 가구는 목공소 작업대(wf1~wf3), 빵은 빵집 오븐(bk1~bk3)에서 만든다.

-- ---------- 표 ----------
create table if not exists public.kids_exports (
  id bigserial primary key,
  seed text not null unique,
  day date not null,
  country text not null,
  product text not null check (product in ('car', 'ship', 'furniture', 'bread')),
  account text not null check (account in ('car', 'ship', 'wood', 'bake')),
  need integer not null check (need between 1 and 5),
  price numeric not null check (price > 0),
  stuff numeric not null default 0 check (stuff >= 0),
  created_at timestamptz not null default now(),
  due_at timestamptz not null,
  closed_at timestamptz,
  result text check (result in ('done', 'late'))
);
create index if not exists kids_exports_open on public.kids_exports (closed_at);
alter table public.kids_exports enable row level security;
revoke all on public.kids_exports from anon, authenticated;
revoke all on sequence public.kids_exports_id_seq from anon, authenticated;

alter table public.kids_breaks add column if not exists export_id bigint references public.kids_exports(id);
create index if not exists kids_breaks_export on public.kids_breaks (export_id) where export_id is not null;
alter table public.kids_breaks drop constraint if exists kids_breaks_kind_check;
alter table public.kids_breaks add constraint kids_breaks_kind_check check (kind = any (array['repair', 'clean', 'snow', 'inspect', 'pave', 'assemble', 'boatfix', 'scrape', 'shipbuild', 'furniture', 'bakeorder']));
alter table public.kids_breaks drop constraint if exists kids_breaks_account_check;
alter table public.kids_breaks add constraint kids_breaks_account_check check (account = any (array['wood', 'power', 'car', 'build', 'ship', 'bake']));
alter table public.kids_ledger drop constraint if exists kids_ledger_kind_check;
alter table public.kids_ledger add constraint kids_ledger_kind_check check (kind = any (array['seed', 'tax', 'sale', 'fee', 'power', 'wage', 'give', 'fix', 'rent', 'stuff', 'export']));

-- ---------- 수출 물건마다: 통장, 일 종류, 하나의 수출 값과 재료 값, 만드는 자리 ----------
create or replace function public.kids__export_item(p_product text)
returns jsonb language sql immutable set search_path = '' as $$
  select case p_product
    when 'car' then jsonb_build_object('account', 'car', 'kind', 'assemble', 'price', 9, 'stuff', 3, 'spots', jsonb_build_array('cf1', 'cf2'))
    when 'ship' then jsonb_build_object('account', 'ship', 'kind', 'shipbuild', 'price', 15, 'stuff', 5, 'spots', jsonb_build_array('sb_new'))
    when 'furniture' then jsonb_build_object('account', 'wood', 'kind', 'furniture', 'price', 6, 'stuff', 2, 'spots', jsonb_build_array('wf1', 'wf2', 'wf3'))
    when 'bread' then jsonb_build_object('account', 'bake', 'kind', 'bakeorder', 'price', 5, 'stuff', 1, 'spots', jsonb_build_array('bk1', 'bk2', 'bk3'))
  end
$$;

-- 빈 자리에 아직 놓지 못한 몇 개를 일감으로 놓는다. 놓은 수를 돌려준다
create or replace function public.kids__export_place(p_id bigint)
returns integer language plpgsql security definer set search_path = '' as $$
declare e public.kids_exports; it jsonb; v_have int; s text; v_n int := 0; v_rows int;
begin
  select * into e from public.kids_exports where id = p_id for update;
  if not found or e.closed_at is not null then return 0; end if;
  it := public.kids__export_item(e.product);
  select count(*) into v_have from public.kids_breaks where export_id = e.id;
  for s in select jsonb_array_elements_text(it->'spots') loop
    exit when v_have >= e.need;
    insert into public.kids_breaks (spot, account, kind, cause, created_at, export_id)
      values (s, e.account, it->>'kind', 'export', now(), e.id)
      on conflict (spot) where done_at is null do nothing;
    get diagnostics v_rows = row_count;
    if v_rows > 0 then v_have := v_have + 1; v_n := v_n + 1; end if;
  end loop;
  return v_n;
end $$;

-- 주문 만들기: p_seed로 나라, 물건, 수를 고른다 (같은 seed는 한 번만). p_product를 주면 그 물건으로
create or replace function public.kids__export_make(p_at timestamptz, p_seed text, p_product text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare hh bigint := abs(hashtext('kids_export:' || p_seed)::bigint); r int := (hh % 20)::int; v_prod text; it jsonb; v_need int;
        v_day date := public.kids__kst_day(p_at); d date; v_id bigint; k int; P text[] := array['car', 'furniture', 'bread', 'ship'];
        countries text[] := array['해바라기 나라', '눈꽃 나라', '모래언덕 나라', '무지개섬 나라', '솔방울 나라', '파도 나라', '구름다리 나라'];
begin
  v_prod := coalesce(p_product, case when r < 7 then 'car' when r < 12 then 'furniture' when r < 17 then 'bread' else 'ship' end);
  if p_product is null then
    for k in 1 .. 4 loop
      exit when not exists (select 1 from public.kids_exports where closed_at is null and product = v_prod);
      v_prod := P[1 + array_position(P, v_prod) % 4];
    end loop;
  end if;
  it := public.kids__export_item(v_prod);
  if it is null then raise exception 'BAD_ITEM'; end if;
  v_need := case v_prod when 'ship' then 1 else 2 + ((hh / 20) % 2)::int end;
  d := v_day + 1;
  if extract(dow from d) = 0 then d := d + 1; end if; -- 주일에는 일을 쉬니 그다음 날까지
  insert into public.kids_exports (seed, day, country, product, account, need, price, stuff, created_at, due_at)
  values (p_seed, v_day, countries[1 + ((hh / 40) % 7)::int], v_prod, it->>'account', v_need, (it->>'price')::numeric, (it->>'stuff')::numeric,
          p_at, (d + time '23:00') at time zone 'Asia/Seoul')
  on conflict (seed) do nothing
  returning id into v_id;
  if v_id is not null then perform public.kids__export_place(v_id); end if;
  return v_id;
end $$;

-- 기한이 지난 주문을 닫는다: 남은 일감은 '기한이 지나 취소'
create or replace function public.kids__export_expire(p_at timestamptz)
returns integer language plpgsql security definer set search_path = '' as $$
declare e record; v_n int := 0;
begin
  for e in select id from public.kids_exports where closed_at is null and due_at <= p_at order by id loop
    update public.kids_breaks set done_at = p_at, auto = 'late' where export_id = e.id and done_at is null;
    update public.kids_exports set closed_at = p_at, result = 'late' where id = e.id;
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

-- 아직 다 놓지 못한 주문을 빈 자리에 놓는다 (자동차 조립 칸이 비었을 때)
create or replace function public.kids__export_fill()
returns integer language plpgsql security definer set search_path = '' as $$
declare e record; v_n int := 0;
begin
  for e in select x.id from public.kids_exports x where x.closed_at is null
             and (select count(*) from public.kids_breaks b where b.export_id = x.id) < x.need order by x.id loop
    v_n := v_n + public.kids__export_place(e.id);
  end loop;
  return v_n;
end $$;

revoke all on function public.kids__export_item(text), public.kids__export_place(bigint), public.kids__export_make(timestamptz, text, text),
  public.kids__export_expire(timestamptz), public.kids__export_fill() from public, anon, authenticated;

-- ---------- 시간마다 셈: 수출 주문 만들기, 기한 넘긴 주문 닫기, 빈 칸 채우기를 더했다 ----------
create or replace function public.kids__works_tick()
returns integer language plpgsql security definer set search_path = '' as $$
declare st jsonb; h timestamptz; v_to timestamptz := date_trunc('hour', now()) - interval '1 hour'; w public.kids_weather_hours; has_w boolean;
        k timestamp; v_day date; v_hr int; v_dow int; i int; solar numeric; wout numeric; f numeric; c jsonb := public.kids__works_conf(); n int := 0; p text; v_prev numeric;
begin
  perform pg_advisory_xact_lock(hashtext('kids_works_tick'));
  select value into st from public.kids_works_state where key = 'tick';
  h := (st->>'last_hour')::timestamptz + interval '1 hour';
  while h <= v_to and n < 72 loop
    select * into w from public.kids_weather_hours where hour = h;
    has_w := found;
    exit when not has_w and h > now() - interval '3 hours';
    k := h at time zone 'Asia/Seoul'; v_day := k::date; v_hr := extract(hour from k)::int; v_dow := extract(dow from k)::int;
    if has_w then
      if coalesce(w.wind, 0) >= 7 or coalesce(w.gust, 0) >= 13 then perform public.kids__works_pick('repair', 'wind' || h::text, 'wind', h); end if;
      if coalesce(w.gust, 0) >= 17 then perform public.kids__works_pick('turbine', 'gust' || h::text, 'wind', h); end if;
      if coalesce(w.gust, 0) >= 15 then perform public.kids__works_pick('boat', 'boat' || h::text, 'wind', h); end if;
      if coalesce(w.rain, 0) >= 5 then perform public.kids__works_pick('road', 'rain' || h::text, 'rain', h); end if;
      select temp into v_prev from public.kids_weather_hours where hour = h - interval '1 hour';
      if v_prev is not null and v_prev < 0 and coalesce(w.temp, 0) >= 0 then perform public.kids__works_pick('road', 'thaw' || h::text, 'thaw', h); end if;
      if coalesce(w.rain, 0) >= 1 then update public.kids_breaks set done_at = h, auto = 'rain' where done_at is null and kind = 'clean'; end if;
      if coalesce(w.snow, 0) > 0 then
        foreach p in array public.kids__works_spots('panel') loop perform public.kids__works_break(p, 'snow', 'snow', h); end loop;
      end if;
      if coalesce(w.temp, 0) > 2 then update public.kids_breaks set done_at = h, auto = 'melt' where done_at is null and kind = 'snow' and created_at < h - interval '48 hours'; end if;
    end if;
    if v_hr = 6 and v_dow <> 0 then
      for i in 1 .. 1 + abs(hashtext('old' || v_day::text)) % 2 loop perform public.kids__works_pick('repair', 'old' || v_day::text || i, 'old', h); end loop;
      if coalesce((select sum(rain) from public.kids_weather_hours where hour > h - interval '24 hours' and hour <= h), 0) < 1 then
        for i in 1 .. 2 loop perform public.kids__works_pick('panel', 'dust' || v_day::text || i, 'dust', h); end loop;
      end if;
      if v_dow = 1 then perform public.kids__works_pick('turbine', 'check' || v_day::text, 'check', h); end if;
      if v_dow in (2, 5) then perform public.kids__works_pick('road', 'old' || v_day::text, 'old', h); end if;
      if v_dow = 3 then perform public.kids__works_pick('hull', 'barnacle' || v_day::text, 'barnacle', h); end if;
    end if;
    -- 다른 나라 수출 주문 (2026-12-08): 기한 넘긴 것 닫기, 하루 1~2번 아침 8시~저녁 7시 사이에 새 주문 (주일 빼고)
    perform public.kids__export_expire(h);
    if v_dow <> 0 and v_hr between 8 and 19 then
      for i in 1 .. 1 + abs(hashtext('exn' || v_day::text)) % 2 loop
        if v_hr = 8 + abs(hashtext('exh' || v_day::text || '-' || i)) % 12 then perform public.kids__export_make(h, 'ex' || v_day::text || '-' || i); end if;
      end loop;
    end if;
    for p in select spot from public.kids_breaks where done_at is null and kind = 'inspect' and created_at < h - interval '72 hours' loop
      update public.kids_breaks set done_at = h, auto = 'outside' where spot = p and done_at is null;
      perform public.kids__book('power', v_day, 'fix', -(c->>'outside')::numeric, null, p);
    end loop;
    solar := 0; wout := 0;
    if has_w then
      foreach p in array public.kids__works_spots('panel') loop
        select case kind when 'snow' then 0.05 when 'clean' then 0.6 else 1 end into f from public.kids_breaks where spot = p and done_at is null;
        solar := solar + greatest(0, coalesce(w.rad, 0)) / 100.0 * coalesce(f, 1);
      end loop;
      if coalesce(w.gust, 0) < 20 then
        foreach p in array public.kids__works_spots('turbine') loop
          if not exists (select 1 from public.kids_breaks where spot = p and done_at is null) then
            wout := wout + 6 * power(least(1, greatest(0, (coalesce(w.wind, 0) - 1.5) / 6.0)), 2);
          end if;
        end loop;
      end if;
    end if;
    insert into public.kids_power_hours (hour, solar, wind) values (h, round(solar, 2), round(wout, 2)) on conflict (hour) do nothing;
    st := jsonb_set(st, '{last_hour}', to_jsonb(h));
    update public.kids_works_state set value = st where key = 'tick';
    if v_hr = 23 then
      perform public.kids__works_close(v_day);
      select value into st from public.kids_works_state where key = 'tick';
    end if;
    h := h + interval '1 hour';
    n := n + 1;
  end loop;
  perform public.kids__export_fill();
  return n;
end $$;

-- ---------- 일을 마쳤을 때: 수출 일감이면 수출 대금과 재료 값, 주문을 다 채웠는지 ----------
create or replace function public.kids_job_done(p_token text, p_job bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__works_conf(); b public.kids_breaks; v_today date := public.kids__today(); v_wage int;
        e public.kids_exports; v_export jsonb := null;
begin
  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_job:' || v_id::text));
  select * into b from public.kids_breaks where id = p_job for update;
  if not found then raise exception 'NO_JOB'; end if;
  if b.done_at is not null then raise exception 'JOB_DONE'; end if;
  if (select count(*) from public.kids_breaks where done_by = v_id and public.kids__kst_day(done_at) = v_today) >= (c->>'cap')::int then raise exception 'JOB_CAP'; end if;
  v_wage := (c->>'wage')::int;
  update public.kids_breaks set done_at = now(), done_by = v_id, wage = v_wage where id = p_job;
  update public.kids_children set fruits = fruits + v_wage where id = v_id;
  perform public.kids__book(b.account, v_today, 'wage', -v_wage, null, b.spot, v_id);
  if b.kind in ('repair', 'pave', 'boatfix', 'scrape') then
    perform public.kids__book('village', v_today, 'fee', -(c->>'fee')::numeric, null, b.spot);
    perform public.kids__book(b.account, v_today, 'fee', (c->>'fee')::numeric, null, b.spot);
  end if;
  if b.export_id is not null then
    select * into e from public.kids_exports where id = b.export_id for update;
    perform public.kids__book(b.account, v_today, 'export', e.price, 1, e.product, v_id);
    if e.stuff > 0 then perform public.kids__book(b.account, v_today, 'stuff', -e.stuff, 1, e.product); end if;
    if e.closed_at is null and (select count(*) from public.kids_breaks where export_id = e.id and done_by is not null) >= e.need then
      update public.kids_exports set closed_at = now(), result = 'done' where id = e.id;
    end if;
    v_export := jsonb_build_object('id', e.id, 'country', e.country, 'product', e.product, 'price', e.price,
      'done', (select count(*) from public.kids_breaks where export_id = e.id and done_by is not null), 'need', e.need);
  end if;
  perform public.kids__export_fill(); -- 칸이 비었으면 기다리던 수출 주문을 놓는다
  return public.kids__works_json(v_id) || jsonb_build_object('job', p_job, 'spot', b.spot, 'kind', b.kind, 'wage', v_wage, 'export', v_export);
end $$;

-- ---------- 일터 화면: 일감에 수출 주문 번호, 수출 주문 목록 ----------
create or replace function public.kids__works_json(p_me uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_today date := public.kids__today(); c jsonb := public.kids__works_conf(); st jsonb; w public.kids_weather_hours;
begin
  select value into st from public.kids_works_state where key = 'tick';
  select * into w from public.kids_weather_hours where hour <= now() order by hour desc limit 1;
  return jsonb_build_object('now', public.kids__now_ms(), 'today', v_today, 'sunday', extract(dow from v_today) = 0, 'conf', c,
    'accounts', (select jsonb_agg(jsonb_build_object('id', a,
        'cash', coalesce((select sum(amount) from public.kids_ledger where account = a), 0),
        'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d, 'in', i, 'out', o, 'give', gv) order by d), '[]'::jsonb) from (
                   select day d, coalesce(sum(amount) filter (where amount > 0 and kind <> 'seed'), 0) i,
                          coalesce(-sum(amount) filter (where amount < 0 and kind <> 'give'), 0) o,
                          coalesce(-sum(amount) filter (where kind = 'give'), 0) gv
                     from public.kids_ledger where account = a and day > v_today - 7 group by day) x),
        'today', (select coalesce(jsonb_object_agg(kind, s), '{}'::jsonb) from (select kind, sum(amount) s from public.kids_ledger where account = a and day = v_today group by kind) y)))
      from unnest(array['village', 'wood', 'power', 'air', 'car', 'build', 'ship', 'bake']) a),
    'jobs', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'spot', spot, 'kind', kind, 'cause', cause, 'account', account, 'export', export_id,
               'at', floor(extract(epoch from created_at) * 1000)::bigint) order by created_at), '[]'::jsonb) from public.kids_breaks where done_at is null),
    'done', (select coalesce(jsonb_agg(jsonb_build_object('spot', b.spot, 'kind', b.kind, 'by', k.village_name, 'auto', b.auto, 'export', b.export_id,
               'at', floor(extract(epoch from b.done_at) * 1000)::bigint) order by b.done_at desc), '[]'::jsonb)
               from (select * from public.kids_breaks where done_at is not null and public.kids__kst_day(done_at) = v_today order by done_at desc limit 20) b
               left join public.kids_children k on k.id = b.done_by),
    'mine', (select count(*) from public.kids_breaks where done_by = p_me and public.kids__kst_day(done_at) = v_today),
    'exports', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'country', e.country, 'product', e.product, 'account', e.account, 'need', e.need,
               'done', (select count(*) from public.kids_breaks b where b.export_id = e.id and b.done_by is not null),
               'placed', (select count(*) from public.kids_breaks b where b.export_id = e.id),
               'price', e.price, 'stuff', e.stuff,
               'makers', (select coalesce(jsonb_agg(distinct k.village_name), '[]'::jsonb) from public.kids_breaks b join public.kids_children k on k.id = b.done_by where b.export_id = e.id),
               'at', floor(extract(epoch from e.created_at) * 1000)::bigint, 'due', floor(extract(epoch from e.due_at) * 1000)::bigint,
               'closed', case when e.closed_at is null then null else floor(extract(epoch from e.closed_at) * 1000)::bigint end, 'result', e.result) order by e.id desc), '[]'::jsonb)
               from public.kids_exports e where e.closed_at is null or e.closed_at > now() - interval '1 day'),
    'power', jsonb_build_object('battery', coalesce((st->>'battery')::numeric, 0),
      'today', (select jsonb_build_object('solar', coalesce(round(sum(solar), 1), 0), 'wind', coalesce(round(sum(wind), 1), 0), 'hours', count(*))
                  from public.kids_power_hours where public.kids__kst_day(hour) = v_today),
      'days', (select coalesce(jsonb_agg(to_jsonb(d) order by d.day), '[]'::jsonb) from (select * from public.kids_power_days where day > v_today - 8) d)),
    'weather', case when w.hour is null then null else jsonb_build_object('hour', floor(extract(epoch from w.hour) * 1000)::bigint, 'code', w.code, 'temp', w.temp,
      'cloud', w.cloud, 'wind', w.wind, 'gust', w.gust, 'rad', w.rad, 'rain', w.rain, 'snow', w.snow) end,
    'fruits', (select fruits from public.kids_children where id = p_me));
end $$;

-- ---------- 기능 목록 ----------
do $patch$
declare d text; nd text;
begin
  select pg_get_functiondef('public.kids_features()'::regprocedure) into d;
  if position('''export''' in d) = 0 then
    nd := replace(d, '''bakery'', true', '''bakery'', true, ''export'', true');
    if nd = d then raise exception 'kids_features: bakery 자리를 찾지 못했어요'; end if;
    execute nd;
  end if;
end $patch$;

-- ---------- 문을 연 날 첫 주문: 자동차 ----------
select public.kids__export_make(now(), 'ex-open-2026-12-08', 'car');
