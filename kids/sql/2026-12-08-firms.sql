-- 진숲 어린이 마을: 일터 3단계 — 진숲 자동차, 진숲 건설, 진숲 조선소 (2026-12-08)
-- 목사님과 정한 계획(회사 여섯과 주식 가운데 3단계). 원칙은 2단계와 같다: 회사 실적은 마을에서 실제로 일어난 일
-- (아이들이 쓴 열매, 대구의 진짜 날씨, 아이들이 한 일)로만 정해진다. 까닭 없는 뽑기는 없다.
-- 1) 진숲 자동차(car): 열매 상점에서 탈것(vh_)과 탈것 꾸미개(vp_)가 팔리면 세금을 뺀 값이 매출이다.
--    탈것이 한 대 팔릴 때마다 공장 조립대(cf1~cf3, 빈 곳이 있을 때)에 '조립' 일감이 생긴다. 품삯은 자동차 회사가 낸다.
-- 2) 진숲 건설(build): 집 모양(hs_)과 집 넓히기(home_)가 팔리면 세금을 뺀 값이 매출이다.
--    (성탄 꾸미기 세트 hx_set은 꾸미기 물건이라 건설 매출이 아니다. 처음 넣은 뒤 고쳐 kids_firms_shop_trg_xmas_set으로 다시 넣었다)
--    길(둘레 길과 큰길 여덟 곳 rd1~rd8)에 구멍(포트홀)이 생긴다: 한 시간에 비가 5mm 넘게 온 시간, 기온이 영하에서 영상으로
--    올라간 시간(얼었던 물이 녹는 때), 화요일과 금요일 아침 6시(낡은 길). 길을 메우면 마을 살림이 고친 값을 낸다.
-- 3) 진숲 조선소(ship): 무역 항구에서 다른 마을 배의 주문을 다 채우면, 그 짐을 실어 가는 운임(열매 2개)을
--    조선소가 받는다. 바다 낚시 배(sb_boat)와 항구에 댄 배(sb_ship)는 순간 바람 15m/s 넘는 시간에 망가지고,
--    수요일 아침 6시에는 배 밑에 따개비가 붙는다. 고치거나 긁어 내면 마을 살림이 고친 값을 낸다.
-- 처음 밑천: 셋 다 30. 하루 이익의 10% 나눔과 주일 쉼은 다른 회사와 같다. 기능 목록 firms.
-- 지우는 문장이 없다. 다시 실행해도 된다.

-- ---------- 장부와 일감 표 ----------
alter table public.kids_ledger drop constraint if exists kids_ledger_account_check;
alter table public.kids_ledger add constraint kids_ledger_account_check check (account in ('village', 'wood', 'power', 'air', 'car', 'build', 'ship'));
alter table public.kids_breaks drop constraint if exists kids_breaks_account_check;
alter table public.kids_breaks add constraint kids_breaks_account_check check (account in ('wood', 'power', 'car', 'build', 'ship'));
alter table public.kids_breaks drop constraint if exists kids_breaks_kind_check;
alter table public.kids_breaks add constraint kids_breaks_kind_check check (kind in ('repair', 'clean', 'snow', 'inspect', 'pave', 'assemble', 'boatfix', 'scrape'));
do $seed$
declare a text;
begin
  foreach a in array array['car', 'build', 'ship'] loop
    if not exists (select 1 from public.kids_ledger where account = a and kind = 'seed') then
      perform public.kids__book(a, public.kids__today(), 'seed', 30);
    end if;
    update public.kids_works_state set value = jsonb_set(value, array['owed', a], '0') where key = 'tick' and value->'owed'->a is null;
  end loop;
end $seed$;

-- ---------- 일감 자리 ----------
create or replace function public.kids__works_spots(p_type text)
returns text[] language sql immutable set search_path = '' as $$
  select case p_type
    when 'repair' then array['bn_pool', 'bn_park', 'bn_nbr', 'bn_board', 'bn_hide', 'bn_race', 'bn_field', 'bn_cave', 'bn_pond', 'bn_home', 'dock', 'yard']
    when 'panel' then array['pv1', 'pv2', 'pv3', 'pv4', 'pv5', 'pv6']
    when 'turbine' then array['wt1', 'wt2', 'wt3']
    when 'road' then array['rd1', 'rd2', 'rd3', 'rd4', 'rd5', 'rd6', 'rd7', 'rd8']
    when 'car' then array['cf1', 'cf2', 'cf3']
    when 'boat' then array['sb_boat', 'sb_ship']
    when 'hull' then array['sb_ship', 'sb_boat']
    else array[]::text[] end
$$;
create or replace function public.kids__works_break(p_spot text, p_kind text, p_cause text, p_at timestamptz)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_acc text := case when p_spot like 'rd%' then 'build' when p_spot like 'cf%' then 'car' when p_spot like 'sb\_%' then 'ship'
                           when p_spot = any(public.kids__works_spots('repair')) then 'wood' else 'power' end;
begin
  if exists (select 1 from public.kids_breaks where spot = p_spot and done_at is null) then
    if p_kind = 'snow' then update public.kids_breaks set kind = 'snow', cause = 'snow' where spot = p_spot and done_at is null and kind = 'clean'; end if;
    return false;
  end if;
  insert into public.kids_breaks (spot, account, kind, cause, created_at) values (p_spot, v_acc, p_kind, p_cause, p_at);
  return true;
end $$;
create or replace function public.kids__works_pick(p_type text, p_seed text, p_cause text, p_at timestamptz)
returns text language plpgsql security definer set search_path = '' as $$
declare L text[] := public.kids__works_spots(p_type); n int := array_length(L, 1); s int; i int; v text;
        v_kind text := case p_type when 'repair' then 'repair' when 'panel' then 'clean' when 'road' then 'pave' when 'car' then 'assemble'
                                   when 'boat' then 'boatfix' when 'hull' then 'scrape' else 'inspect' end;
begin
  if n is null then return null; end if;
  s := abs(hashtext(p_seed)) % n;
  for i in 0 .. n - 1 loop
    v := L[1 + (s + i) % n];
    if public.kids__works_break(v, v_kind, p_cause, p_at) then return v; end if;
  end loop;
  return null;
end $$;

-- ---------- 상점 매출: 목공소(나무 가구), 자동차(탈것과 꾸미개, 조립 일감), 건설(집 모양, 집 꾸미기, 집 넓히기) ----------
create or replace function public.kids__works_shop_trg()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_tax numeric := coalesce(new.price, 0) * (public.kids__works_conf()->>'tax')::int / 100.0; v_day date := public.kids__today();
begin
  if coalesce(new.price, 0) <= 0 then return new; end if;
  if v_tax > 0 then perform public.kids__book('village', v_day, 'tax', v_tax, null, new.item, new.child_id); end if;
  if new.item = any(public.kids__wood_items()) then perform public.kids__book('wood', v_day, 'sale', new.price - v_tax, new.n, new.item, new.child_id);
  elsif new.item like 'vh\_%' or new.item like 'vp\_%' then
    perform public.kids__book('car', v_day, 'sale', new.price - v_tax, new.n, new.item, new.child_id);
    if new.item like 'vh\_%' then perform public.kids__works_pick('car', 'order' || new.item || now()::text, 'order', now()); end if;
  elsif new.item like 'hs\_%' or new.item like 'home\_%' then
    perform public.kids__book('build', v_day, 'sale', new.price - v_tax, new.n, new.item, new.child_id);
  end if;
  return new;
end $$;

-- ---------- 조선소: 주문을 다 채운 다른 마을 배가 떠나기 전에 내는 손질 값 ----------
create or replace function public.kids__ship_trade_trg()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.done_at is null and new.done_at is not null then
    perform public.kids__book('ship', public.kids__today(), 'fee', 2, null, 'trade_' || new.town);
  end if;
  return new;
end $$;
drop trigger if exists kids_trade_orders_ship on public.kids_trade_orders;
create trigger kids_trade_orders_ship after update of done_at on public.kids_trade_orders for each row execute function public.kids__ship_trade_trg();

-- ---------- 일하기: 길 메우기, 배 고치기, 따개비 긁기는 마을 살림이 그 회사에 고친 값을 낸다 ----------
create or replace function public.kids_job_done(p_token text, p_job bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__works_conf(); b public.kids_breaks; v_today date := public.kids__today(); v_wage int;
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
  return public.kids__works_json(v_id) || jsonb_build_object('job', p_job, 'spot', b.spot, 'kind', b.kind, 'wage', v_wage);
end $$;

-- ---------- 시간마다: 2단계에 길 구멍, 배 고장, 따개비를 더했다 ----------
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
  return n;
end $$;

-- ---------- 회사 목록(장부 보기, 하루 마감 나눔)과 기능 목록 ----------
do $patch$
declare d text;
begin
  d := pg_get_functiondef('public.kids__works_json(uuid)'::regprocedure);
  if position('''ship''' in d) = 0 then
    if (length(d) - length(replace(d, 'unnest(array[''village'', ''wood'', ''power'', ''air''])', ''))) / length('unnest(array[''village'', ''wood'', ''power'', ''air''])') <> 1 then raise exception 'works_json anchor'; end if;
    execute replace(d, 'unnest(array[''village'', ''wood'', ''power'', ''air''])', 'unnest(array[''village'', ''wood'', ''power'', ''air'', ''car'', ''build'', ''ship''])');
  end if;
  d := pg_get_functiondef('public.kids__works_close(date)'::regprocedure);
  if position('''ship''' in d) = 0 then
    if (length(d) - length(replace(d, 'unnest(array[''wood'', ''power'', ''air''])', ''))) / length('unnest(array[''wood'', ''power'', ''air''])') <> 1 then raise exception 'works_close anchor'; end if;
    execute replace(d, 'unnest(array[''wood'', ''power'', ''air''])', 'unnest(array[''wood'', ''power'', ''air'', ''car'', ''build'', ''ship''])');
  end if;
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position('''firms''' in d) = 0 then
    if (length(d) - length(replace(d, '''turtle'', true)', ''))) / length('''turtle'', true)') <> 1 then raise exception 'kids_features anchor'; end if;
    execute replace(d, '''turtle'', true)', '''turtle'', true, ''firms'', true)');
  end if;
end $patch$;
