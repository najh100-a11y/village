-- 진숲 어린이 마을: 일터 2단계 — 날씨와 사고, 진숲 목공소, 진숲 전력 (2026-12-08)
-- 목사님과 정한 계획(회사 여섯과 주식 가운데 2단계): 진짜 대구 날씨로 움직이는 두 회사를 먼저 짓고, 회사마다 날마다 장부를 쌓는다.
-- 원칙: 회사 실적은 마을에서 실제로 일어난 일(아이들이 쓴 열매, 날씨, 아이들이 한 일)로만 정해진다. 까닭 없는 뽑기는 없다.
--
-- 1) 날씨: Open-Meteo(CC BY 4.0, 열쇠 없음)에서 대구 시청 둘레(위도 35.8714, 경도 128.6014)의 시간별 기상 모델 값을 받는다.
--    pg_cron이 30분마다 pg_net으로 요청하고, 다음 차례에 응답을 읽어 kids_weather_hours에 넣는다(어제와 오늘).
-- 2) 살림 셋(kids_ledger, 돈의 흐름을 한 줄씩 적은 장부. 금고는 그 합이다):
--    마을 살림(village): 열매 상점에서 쓴 열매의 10%가 세금으로 들어온다(우리나라 부가가치세 세율도 10%다).
--      가로등과 놀이기구가 쓰는 전기 값, 마을 시설 수리비를 낸다.
--    진숲 목공소(wood): 목공소가 만든 나무 가구(침대, 책상, 의자, 벤치, 강아지 집 등)를 아이들이 사면 그 값(세금을 뺀 90%)이 매출이 된다.
--      마을 시설을 고치면 마을이 수리비(열매 3개)를 낸다. 일한 아이에게 품삯, 전력 회사에 전기 값을 낸다.
--    진숲 전력(power): 바람과 햇빛으로 만든 전기를 마을과 목공소에 판다(전기 20칸에 열매 1개). 태양광 판 닦기와 풍력기 점검 품삯을 낸다.
--    처음 살림: 마을 60, 목공소 30, 전력 30 (선생님이 마을에 처음 준 열매로 적는다).
-- 3) 사고와 일감(kids_breaks): 날씨가 정한다.
--    센 바람(풍속 7m/s 이상이나 돌풍 13m/s 이상)이 분 시간마다 마을 벤치나 나무 다리 하나가 망가진다. 돌풍이 17m/s 이상이면 풍력기 하나를 점검해야 한다.
--    아침 6시(주일은 빼고)에 낡아서 고칠 것 한두 개, 하루 동안 비가 1mm도 안 왔으면 먼지 앉은 태양광 판 둘, 월요일에는 풍력기 정기 점검 하나.
--    한 시간에 비가 1mm 이상 오면 먼지를 씻어 준다. 눈이 오면 태양광 판을 모두 덮는다(이틀 넘게 지나고 영상 2도가 넘으면 녹는다).
--    풍력기 점검을 사흘 넘게 아무도 안 하면 바깥 기술자가 고치고 전력 회사가 열매 4개를 낸다.
-- 4) 전기: 시간마다 태양광 판 여섯(햇빛 세기 W/m² ÷ 100, 먼지 0.6배, 눈 0.05배)과 풍력기 셋(풍속으로 0~6, 점검을 기다리면 멈춤,
--    돌풍 20m/s 이상이면 안전하게 멈춤)이 만든다. 하루가 끝나면(밤 11시 시간까지) 마을이 쓸 100칸과 목공소가 수리 하나에 쓸 10칸을
--    팔고, 남으면 배터리(200칸까지)에 모아 두었다가 모자란 날 쓴다.
-- 5) 일자리: 아이는 열린 일감을 골라 짧은 일을 마치면 품삯(열매 2개)을 받는다. 하루 세 번까지. 주일에는 회사도 일자리도 쉰다.
--    품삯은 번 열매라 십일조에 들어간다.
-- 6) 나눔: 하루 이익이 남은 회사는 이익의 10%를 마을 나눔 통장(지금 목표)에 보낸다. 열매 1개가 될 때까지 모았다가 보낸다.
--    kids_nanum에 회사 몫을 적을 수 있게 child_id를 비워도 되게 하고 account를 더했다(아이들 합계와 친구 수 셈은 그대로).
-- 7) 선생님: kids_t_works(살림 셋, 14일 장부, 전기, 일감, 이번 주 일한 아이), kids_t_works_set(품삯 1~5, 하루 일 0~5번, 세금 0~20%).
-- 다시 실행해도 된다. 지우는 문장이 없다. 되돌리는 시험을 마친 뒤 마이그레이션 kids_works_2026_12_08로 넣었다.

-- ---------- 날씨 ----------
create table if not exists public.kids_weather_hours (
  hour timestamptz primary key,      -- 그 시각 (Open-Meteo 시간별 값. 햇빛과 비는 앞 한 시간 평균·합)
  code int, temp numeric, cloud int, wind numeric, gust numeric, rad numeric, rain numeric, snow numeric, is_day boolean,
  fetched_at timestamptz not null default now()
);
create table if not exists public.kids_weather_reqs (
  id bigint primary key,             -- pg_net 요청 번호
  created_at timestamptz not null default now(),
  done boolean not null default false
);
-- ---------- 살림과 장부 ----------
create table if not exists public.kids_ledger (
  id bigserial primary key,
  account text not null check (account in ('village', 'wood', 'power')),
  day date not null,                 -- 서울 날짜
  kind text not null check (kind in ('seed', 'tax', 'sale', 'fee', 'power', 'wage', 'give', 'fix')),
  amount numeric(12, 2) not null,    -- 들어오면 +, 나가면 -
  qty numeric(12, 2),                -- 전기 칸 수 등
  item text,
  child_id uuid references public.kids_children(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists kids_ledger_acc_day on public.kids_ledger (account, day);
create table if not exists public.kids_breaks (
  id bigserial primary key,
  spot text not null,
  account text not null check (account in ('wood', 'power')),
  kind text not null check (kind in ('repair', 'clean', 'snow', 'inspect')),
  cause text not null,               -- wind, old, dust, snow, check
  created_at timestamptz not null default now(),
  done_at timestamptz,
  done_by uuid references public.kids_children(id) on delete set null,
  auto text,                         -- 아이 말고 끝난 까닭: rain(비가 씻음), melt(눈이 녹음), outside(바깥 기술자)
  wage int
);
create unique index if not exists kids_breaks_open on public.kids_breaks (spot) where done_at is null;
create index if not exists kids_breaks_done on public.kids_breaks (done_at);
create table if not exists public.kids_power_hours (
  hour timestamptz primary key,
  solar numeric not null default 0,
  wind numeric not null default 0
);
create table if not exists public.kids_power_days (
  day date primary key,
  solar numeric not null, wind numeric not null, made numeric not null, demand numeric not null, used numeric not null,
  battery numeric not null, short boolean not null
);
create table if not exists public.kids_works_state (
  key text primary key,
  value jsonb not null
);
-- 회사 나눔을 마을 나눔 통장에 적는다 (아이는 비우고 회사 이름을 적는다)
alter table public.kids_nanum alter column child_id drop not null;
alter table public.kids_nanum add column if not exists account text;
do $c$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.kids_nanum'::regclass and conname = 'kids_nanum_who') then
    alter table public.kids_nanum add constraint kids_nanum_who check (child_id is not null or account is not null);
  end if;
end $c$;
alter table public.kids_weather_hours enable row level security;
alter table public.kids_weather_reqs enable row level security;
alter table public.kids_ledger enable row level security;
alter table public.kids_breaks enable row level security;
alter table public.kids_power_hours enable row level security;
alter table public.kids_power_days enable row level security;
alter table public.kids_works_state enable row level security;
revoke all on table public.kids_weather_hours, public.kids_weather_reqs, public.kids_ledger, public.kids_breaks, public.kids_power_hours,
  public.kids_power_days, public.kids_works_state from anon, authenticated;
revoke all on sequence public.kids_ledger_id_seq, public.kids_breaks_id_seq from anon, authenticated;

-- ---------- 숫자와 자리 ----------
create or replace function public.kids__works_conf()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('wage', public.kids__conf_int('works_wage', 2, 1, 5), 'cap', public.kids__conf_int('works_cap', 3, 0, 5),
    'tax', public.kids__conf_int('works_tax', 10, 0, 20), 'fee', 3, 'demand', 100, 'per', 20, 'battery', 200, 'wood_use', 10, 'give', 10, 'outside', 4)
$$;
-- 일감 자리 (화면 js/works-data.js와 같은 이름): 고칠 것(목공소), 태양광 판과 풍력기(전력 회사)
create or replace function public.kids__works_spots(p_type text)
returns text[] language sql immutable set search_path = '' as $$
  select case p_type
    when 'repair' then array['bn_pool', 'bn_park', 'bn_nbr', 'bn_board', 'bn_hide', 'bn_race', 'bn_field', 'bn_cave', 'bn_pond', 'bn_home', 'dock', 'yard']
    when 'panel' then array['pv1', 'pv2', 'pv3', 'pv4', 'pv5', 'pv6']
    when 'turbine' then array['wt1', 'wt2', 'wt3']
    else array[]::text[] end
$$;
-- 진숲 목공소가 만드는 나무 가구 (열매 상점 물건 이름)
create or replace function public.kids__wood_items()
returns text[] language sql immutable set search_path = '' as $$
  select array['h_bed', 'h_desk', 'h_chair', 'h_shelf', 'h_table', 'h_toys', 'h_bunk', 'h_drawer', 'h_dresser', 'h_coffee', 'h_rocking',
               'h_dtable', 'h_cupboard', 'y_bench', 'y_swing', 'y_birdhouse', 'y_picnic', 'y_doghouse', 'y_hutch', 'h_xcrib']
$$;
create or replace function public.kids__kst_day(p_at timestamptz)
returns date language sql immutable set search_path = '' as $$ select (p_at at time zone 'Asia/Seoul')::date $$;

-- 장부에 한 줄
create or replace function public.kids__book(p_acc text, p_day date, p_kind text, p_amount numeric, p_qty numeric default null, p_item text default null, p_child uuid default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.kids_ledger (account, day, kind, amount, qty, item, child_id) values (p_acc, p_day, p_kind, round(p_amount, 2), p_qty, p_item, p_child)
$$;
-- 처음 살림
do $seed$
begin
  if not exists (select 1 from public.kids_ledger where kind = 'seed') then
    perform public.kids__book('village', public.kids__today(), 'seed', 60);
    perform public.kids__book('wood', public.kids__today(), 'seed', 30);
    perform public.kids__book('power', public.kids__today(), 'seed', 30);
  end if;
  insert into public.kids_works_state (key, value)
  values ('tick', jsonb_build_object('last_hour', date_trunc('hour', now()) - interval '1 hour', 'battery', 100, 'owed', jsonb_build_object('wood', 0, 'power', 0)))
  on conflict (key) do nothing;
end $seed$;

-- ---------- 열매 상점에서 산 것: 세금과 목공소 매출 ----------
create or replace function public.kids__works_shop_trg()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_tax numeric := coalesce(new.price, 0) * (public.kids__works_conf()->>'tax')::int / 100.0; v_day date := public.kids__today();
begin
  if coalesce(new.price, 0) <= 0 then return new; end if;
  if v_tax > 0 then perform public.kids__book('village', v_day, 'tax', v_tax, null, new.item, new.child_id); end if;
  if new.item = any(public.kids__wood_items()) then perform public.kids__book('wood', v_day, 'sale', new.price - v_tax, new.n, new.item, new.child_id); end if;
  return new;
end $$;
drop trigger if exists kids_shop_log_works on public.kids_shop_log;
create trigger kids_shop_log_works after insert on public.kids_shop_log for each row execute function public.kids__works_shop_trg();

-- ---------- 날씨 받기 (pg_cron이 30분마다 부른다) ----------
create or replace function public.kids__weather_fetch()
returns int language plpgsql security definer set search_path = '' as $$
declare q record; r record; j jsonb; i int; n int := 0;
begin
  for q in select id, created_at from public.kids_weather_reqs where not done order by id loop
    select status_code, content into r from net._http_response where id = q.id;
    if not found then
      if q.created_at < now() - interval '2 hours' then update public.kids_weather_reqs set done = true where id = q.id; end if;
      continue;
    end if;
    if r.status_code = 200 then
      begin
        j := r.content::jsonb -> 'hourly';
        for i in 0 .. coalesce(jsonb_array_length(j->'time'), 0) - 1 loop
          insert into public.kids_weather_hours (hour, code, temp, cloud, wind, gust, rad, rain, snow, is_day, fetched_at)
          values (((j->'time'->>i)::timestamp at time zone 'Asia/Seoul'), (j->'weather_code'->>i)::int, (j->'temperature_2m'->>i)::numeric,
                  (j->'cloud_cover'->>i)::int, (j->'wind_speed_10m'->>i)::numeric, (j->'wind_gusts_10m'->>i)::numeric,
                  (j->'shortwave_radiation'->>i)::numeric, (j->'precipitation'->>i)::numeric, (j->'snowfall'->>i)::numeric,
                  (j->'is_day'->>i)::int = 1, now())
          on conflict (hour) do update set code = excluded.code, temp = excluded.temp, cloud = excluded.cloud, wind = excluded.wind,
            gust = excluded.gust, rad = excluded.rad, rain = excluded.rain, snow = excluded.snow, is_day = excluded.is_day, fetched_at = now();
          n := n + 1;
        end loop;
      exception when others then null; -- 응답이 이상하면 이번 것은 건너뛴다
      end;
    end if;
    update public.kids_weather_reqs set done = true where id = q.id;
  end loop;
  insert into public.kids_weather_reqs (id) values (net.http_get(
    url := 'https://api.open-meteo.com/v1/forecast?latitude=35.8714&longitude=128.6014'
        || '&hourly=temperature_2m,weather_code,cloud_cover,wind_speed_10m,wind_gusts_10m,shortwave_radiation,precipitation,snowfall,is_day'
        || '&wind_speed_unit=ms&timezone=Asia%2FSeoul&past_days=1&forecast_days=1',
    timeout_milliseconds := 15000));
  return n;
end $$;

-- ---------- 사고와 일감 ----------
create or replace function public.kids__works_break(p_spot text, p_kind text, p_cause text, p_at timestamptz)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_acc text := case when p_spot = any(public.kids__works_spots('repair')) then 'wood' else 'power' end;
begin
  if exists (select 1 from public.kids_breaks where spot = p_spot and done_at is null) then
    -- 먼지 앉은 판에 눈이 오면 눈으로 바꾼다
    if p_kind = 'snow' then update public.kids_breaks set kind = 'snow', cause = 'snow' where spot = p_spot and done_at is null and kind = 'clean'; end if;
    return false;
  end if;
  insert into public.kids_breaks (spot, account, kind, cause, created_at) values (p_spot, v_acc, p_kind, p_cause, p_at);
  return true;
end $$;
-- 자리 무리(p_type)에서 아직 멀쩡한 곳 하나를 정해진 차례(p_seed)로 고른다
create or replace function public.kids__works_pick(p_type text, p_seed text, p_cause text, p_at timestamptz)
returns text language plpgsql security definer set search_path = '' as $$
declare L text[] := public.kids__works_spots(p_type); n int := array_length(L, 1); s int; i int; v text;
        v_kind text := case p_type when 'repair' then 'repair' when 'panel' then 'clean' else 'inspect' end;
begin
  s := abs(hashtext(p_seed)) % n;
  for i in 0 .. n - 1 loop
    v := L[1 + (s + i) % n];
    if public.kids__works_break(v, v_kind, p_cause, p_at) then return v; end if;
  end loop;
  return null;
end $$;

-- 하루 마감: 전기 팔기, 배터리, 회사 나눔
create or replace function public.kids__works_close(p_day date)
returns void language plpgsql security definer set search_path = '' as $$
declare c jsonb := public.kids__works_conf(); st jsonb; v_solar numeric; v_wind numeric; v_made numeric; v_rep int; dv numeric; dw numeric; dem numeric;
        bat numeric; avail numeric; used numeric; uv numeric; uw numeric; price numeric; acc text; profit numeric; owed numeric; n int; g text; total int;
begin
  if exists (select 1 from public.kids_power_days where day = p_day) then return; end if;
  select value into st from public.kids_works_state where key = 'tick' for update;
  select coalesce(sum(solar), 0), coalesce(sum(wind), 0) into v_solar, v_wind from public.kids_power_hours where public.kids__kst_day(hour) = p_day;
  v_made := v_solar + v_wind;
  select count(*) into v_rep from public.kids_breaks where kind = 'repair' and done_by is not null and public.kids__kst_day(done_at) = p_day;
  dv := (c->>'demand')::numeric; dw := v_rep * (c->>'wood_use')::numeric; dem := dv + dw;
  bat := coalesce((st->>'battery')::numeric, 0);
  avail := v_made + bat;
  used := least(avail, dem);
  uv := case when dem > 0 then used * dv / dem else 0 end;
  uw := used - uv;
  price := 1.0 / (c->>'per')::numeric;
  if uv > 0 then perform public.kids__book('village', p_day, 'power', -uv * price, round(uv, 2)); end if;
  if uw > 0 then perform public.kids__book('wood', p_day, 'power', -uw * price, round(uw, 2)); end if;
  if used > 0 then perform public.kids__book('power', p_day, 'power', used * price, round(used, 2)); end if;
  bat := least((c->>'battery')::numeric, avail - used);
  insert into public.kids_power_days (day, solar, wind, made, demand, used, battery, short)
  values (p_day, round(v_solar, 1), round(v_wind, 1), round(v_made, 1), dem, round(used, 1), round(bat, 1), used < dem);
  -- 회사 나눔: 하루 이익의 10%를 모아 열매 1개가 되면 나눔 통장(지금 목표)에
  g := public.kids__nanum_goal();
  for acc in select unnest(array['wood', 'power']) loop
    select coalesce(sum(amount), 0) into profit from public.kids_ledger where account = acc and day = p_day and kind not in ('give', 'seed');
    owed := coalesce((st->'owed'->>acc)::numeric, 0);
    if profit > 0 then owed := owed + profit * (c->>'give')::numeric / 100.0; end if;
    n := floor(owed)::int;
    if n >= 1 and g is not null then
      perform pg_advisory_xact_lock(hashtext('kids_nanum'));
      insert into public.kids_nanum (goal, child_id, account, n) values (g, null, acc, n);
      perform public.kids__book(acc, p_day, 'give', -n, null, g);
      owed := owed - n;
      select sum(kn.n) into total from public.kids_nanum kn where kn.goal = g;
      if total >= (public.kids__bank_conf()->>'nanum_target')::int then
        insert into public.kids_nanum_done (goal, total) values (g, total) on conflict (goal) do nothing;
        g := public.kids__nanum_goal();
      end if;
    end if;
    st := jsonb_set(st, array['owed', acc], to_jsonb(round(owed, 2)));
  end loop;
  st := jsonb_set(st, '{battery}', to_jsonb(round(bat, 1)));
  update public.kids_works_state set value = st where key = 'tick';
end $$;

-- 시간마다: 날씨로 사고와 일감, 전기. 밤 11시 시간을 마치면 그날을 마감한다
create or replace function public.kids__works_tick()
returns int language plpgsql security definer set search_path = '' as $$
declare st jsonb; h timestamptz; v_to timestamptz := date_trunc('hour', now()) - interval '1 hour'; w public.kids_weather_hours; has_w boolean;
        k timestamp; v_day date; v_hr int; v_dow int; i int; solar numeric; wout numeric; f numeric; c jsonb := public.kids__works_conf(); n int := 0; p text;
begin
  perform pg_advisory_xact_lock(hashtext('kids_works_tick'));
  select value into st from public.kids_works_state where key = 'tick';
  h := (st->>'last_hour')::timestamptz + interval '1 hour';
  while h <= v_to and n < 72 loop
    select * into w from public.kids_weather_hours where hour = h;
    has_w := found;
    -- 날씨를 아직 못 받았으면 세 시간까지 기다린다
    exit when not has_w and h > now() - interval '3 hours';
    k := h at time zone 'Asia/Seoul'; v_day := k::date; v_hr := extract(hour from k)::int; v_dow := extract(dow from k)::int;
    if has_w then
      if coalesce(w.wind, 0) >= 7 or coalesce(w.gust, 0) >= 13 then perform public.kids__works_pick('repair', 'wind' || h::text, 'wind', h); end if;
      if coalesce(w.gust, 0) >= 17 then perform public.kids__works_pick('turbine', 'gust' || h::text, 'wind', h); end if;
      if coalesce(w.rain, 0) >= 1 then update public.kids_breaks set done_at = h, auto = 'rain' where done_at is null and kind = 'clean'; end if;
      if coalesce(w.snow, 0) > 0 then
        foreach p in array public.kids__works_spots('panel') loop perform public.kids__works_break(p, 'snow', 'snow', h); end loop;
      end if;
      -- 이틀 넘게 덮인 눈은 영상 2도가 넘으면 녹는다
      if coalesce(w.temp, 0) > 2 then update public.kids_breaks set done_at = h, auto = 'melt' where done_at is null and kind = 'snow' and created_at < h - interval '48 hours'; end if;
    end if;
    -- 아침 6시 (주일은 쉰다): 낡아서 고칠 것, 먼지 앉은 판, 월요일 정기 점검
    if v_hr = 6 and v_dow <> 0 then
      for i in 1 .. 1 + abs(hashtext('old' || v_day::text)) % 2 loop perform public.kids__works_pick('repair', 'old' || v_day::text || i, 'old', h); end loop;
      if coalesce((select sum(rain) from public.kids_weather_hours where hour > h - interval '24 hours' and hour <= h), 0) < 1 then
        for i in 1 .. 2 loop perform public.kids__works_pick('panel', 'dust' || v_day::text || i, 'dust', h); end loop;
      end if;
      if v_dow = 1 then perform public.kids__works_pick('turbine', 'check' || v_day::text, 'check', h); end if;
    end if;
    -- 사흘 넘게 기다린 풍력기 점검은 바깥 기술자가 하고 전력 회사가 값을 낸다
    for p in select spot from public.kids_breaks where done_at is null and kind = 'inspect' and created_at < h - interval '72 hours' loop
      update public.kids_breaks set done_at = h, auto = 'outside' where spot = p and done_at is null;
      perform public.kids__book('power', v_day, 'fix', -(c->>'outside')::numeric, null, p);
    end loop;
    -- 전기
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

-- ---------- 화면에 보낼 것 ----------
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
      from unnest(array['village', 'wood', 'power']) a),
    'jobs', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'spot', spot, 'kind', kind, 'cause', cause, 'account', account,
               'at', floor(extract(epoch from created_at) * 1000)::bigint) order by created_at), '[]'::jsonb) from public.kids_breaks where done_at is null),
    'done', (select coalesce(jsonb_agg(jsonb_build_object('spot', b.spot, 'kind', b.kind, 'by', k.village_name, 'auto', b.auto,
               'at', floor(extract(epoch from b.done_at) * 1000)::bigint) order by b.done_at desc), '[]'::jsonb)
               from (select * from public.kids_breaks where done_at is not null and public.kids__kst_day(done_at) = v_today order by done_at desc limit 20) b
               left join public.kids_children k on k.id = b.done_by),
    'mine', (select count(*) from public.kids_breaks where done_by = p_me and public.kids__kst_day(done_at) = v_today),
    'power', jsonb_build_object('battery', coalesce((st->>'battery')::numeric, 0),
      'today', (select jsonb_build_object('solar', coalesce(round(sum(solar), 1), 0), 'wind', coalesce(round(sum(wind), 1), 0), 'hours', count(*))
                  from public.kids_power_hours where public.kids__kst_day(hour) = v_today),
      'days', (select coalesce(jsonb_agg(to_jsonb(d) order by d.day), '[]'::jsonb) from (select * from public.kids_power_days where day > v_today - 8) d)),
    'weather', case when w.hour is null then null else jsonb_build_object('hour', floor(extract(epoch from w.hour) * 1000)::bigint, 'code', w.code, 'temp', w.temp,
      'cloud', w.cloud, 'wind', w.wind, 'gust', w.gust, 'rad', w.rad, 'rain', w.rain, 'snow', w.snow) end,
    'fruits', (select fruits from public.kids_children where id = p_me));
end $$;
revoke all on function public.kids__works_json(uuid) from public, anon, authenticated;

create or replace function public.kids_works(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  perform public.kids__works_tick();
  return public.kids__works_json(v_id);
end $$;

-- 일 마치기: 품삯을 받고, 마을 시설을 고쳤으면 마을이 목공소에 수리비를 낸다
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
  if b.kind = 'repair' then
    perform public.kids__book('village', v_today, 'fee', -(c->>'fee')::numeric, null, b.spot);
    perform public.kids__book('wood', v_today, 'fee', (c->>'fee')::numeric, null, b.spot);
  end if;
  return public.kids__works_json(v_id) || jsonb_build_object('job', p_job, 'spot', b.spot, 'kind', b.kind, 'wage', v_wage);
end $$;

-- ---------- 선생님 ----------
create or replace function public.kids_t_works(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); v_today date := public.kids__today(); w0 date := public.kids__week_of(public.kids__today());
begin
  perform public.kids__works_tick();
  return public.kids__works_json(null) || jsonb_build_object(
    'ledger', (select coalesce(jsonb_agg(jsonb_build_object('account', account, 'day', day, 'kind', kind, 'amount', s, 'qty', q) order by day desc, account, kind), '[]'::jsonb)
                 from (select account, day, kind, sum(amount) s, sum(qty) q from public.kids_ledger where day > v_today - 14 group by account, day, kind) x),
    'workers', (select coalesce(jsonb_agg(jsonb_build_object('name', k.village_name, 'jobs', x.n, 'wage', x.w) order by x.n desc, k.village_name), '[]'::jsonb)
                  from (select done_by, count(*) n, sum(wage) w from public.kids_breaks where done_by is not null and public.kids__kst_day(done_at) >= w0 group by done_by) x
                  join public.kids_children k on k.id = x.done_by),
    'nanum', (select coalesce(sum(n), 0) from public.kids_nanum where account is not null),
    'weather_hours', (select count(*) from public.kids_weather_hours where hour > now() - interval '1 day'));
end $$;
create or replace function public.kids_t_works_set(p_token text, p_wage integer default null, p_cap integer default null, p_tax integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  if (p_wage is not null and p_wage not between 1 and 5) or (p_cap is not null and p_cap not between 0 and 5) or (p_tax is not null and p_tax not between 0 and 20) then
    raise exception 'BAD_WORKS';
  end if;
  insert into public.kids_config (key, value)
  select k, v::text from (values ('works_wage', p_wage), ('works_cap', p_cap), ('works_tax', p_tax)) s(k, v) where v is not null
  on conflict (key) do update set value = excluded.value;
  return public.kids_t_works(p_token);
end $$;

do $g$
declare f text;
begin
  foreach f in array array['kids__works_tick()', 'kids__works_close(date)', 'kids__works_pick(text, text, text, timestamptz)', 'kids__works_break(text, text, text, timestamptz)',
                           'kids__weather_fetch()', 'kids__book(text, date, text, numeric, numeric, text, uuid)', 'kids__works_shop_trg()', 'kids__works_conf()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['kids_works(text)', 'kids_job_done(text, bigint)', 'kids_t_works(text)', 'kids_t_works_set(text, integer, integer, integer)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $g$;

-- 기능 목록에 works
do $patch$
declare d text;
begin
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position('''works''' in d) = 0 then
    if (length(d) - length(replace(d, '''field'', true)', ''))) / length('''field'', true)') <> 1 then raise exception 'kids_features anchor'; end if;
    execute replace(d, '''field'', true)', '''field'', true, ''works'', true)');
  end if;
end $patch$;

-- 30분마다 날씨를 받고 일터 시간을 넘긴다 (같은 이름이면 고쳐 쓴다)
select cron.schedule('kids-works', '7,37 * * * *', 'select public.kids__weather_fetch(); select public.kids__works_tick();');
