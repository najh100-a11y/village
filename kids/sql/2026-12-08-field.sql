-- 진숲 어린이 마을: 마을 들판 (2026-12-08)
-- 목사님이 내 마당 밭 말고도 큰 들판에서 땅을 사거나 빌려 농사를 짓고, 필요한 도구를 사거나 빌려 쓰며
-- 농사가 돌아가는 모습과 세상을 이해하면 좋겠다고 했다. 정한 숫자 (목사님이 그대로 하자고 함):
--   땅 한 칸에 작물 24포기(6포기 4줄). 들판에 밭 16칸, 논 8칸.
--   땅은 열매 40개에 사거나(계속 내 땅), 7일에 열매 5개로 빌린다. 한 아이가 두 칸까지 가진다.
--   괭이, 물뿌리개, 낫은 사서 계속 쓰고(빌리면 하루 1개), 경운기, 스프링클러, 콤바인은 하루씩 빌린다.
--   거둔 것은 수확 바구니에 담겨 열매 상점과 무역 항구에서 같은 시세로 판다.
--
-- 1) 농사 차례
--    밭: 갈기(괭이 한 줄씩, 경운기는 한 번에) → 씨 뿌리기(씨앗값) → 물 주기(물뿌리개 한 줄씩, 스프링클러는 한 번에. 12시간에 한 번, 두 번이면 넉넉)
--        → 김매기(괭이, 잡초 한 포기씩) → 비료 주기(한 번, 열매 2개) → 거두기(낫 한 줄씩, 콤바인은 한 번에) → 다시 갈기
--    논: 갈기 → 물 대기(수로에서, 값 없음) → 모내기(모 값) → 김매기 → 비료 → 거두기. 논은 물이 차 있어 물을 따로 주지 않는다.
-- 2) 자라는 시간: 당근 3일, 감자 4일, 밀 5일, 벼 6일 (실제보다 훨씬 빠르다. 실제 벼는 봄에 모를 내어 가을에 거둔다)
-- 3) 거두는 양 = 기본 양 × 물(0.6 + 0.4 × 준 횟수/2, 논은 1) × 비료(1.25) × 잡초(남은 잡초 하나마다 10%씩 줄어든다)
--    잡초는 씨를 뿌리고 하루(24시간)마다 하나씩 나고 셋까지 난다. 다 자란 뒤에는 더 나지 않는다.
--    기본 양: 당근 24개, 감자 32개, 밀 48단, 쌀 48봉지. 씨앗값: 당근 3, 감자 3, 밀 2, 모 3. 비료 2.
--    처음 거둘 때 거둘 양이 정해지고, 낫은 한 줄(4분의 1)씩, 콤바인은 남은 것을 한 번에 거둔다.
-- 4) 빌린 땅: 기간이 끝나면 사흘 동안은 그대로 두어 다시 빌리거나(이어 빌리기) 다 자란 것을 거둘 수 있다.
--    사흘이 지나면 마을 땅으로 돌아가 다른 친구가 빌리거나 살 수 있다. 미리 빌려 두는 것은 4주까지.
--    산 땅은 비어 있을 때(자라는 작물이 없을 때) 마을에 산 값의 4분의 3에 되팔 수 있다.
-- 5) 비가 오면(kids_field_rain) 내 밭에 물을 준 것으로 센다 (집 밭과 같다).
-- 6) 선생님: kids_t_field(들판 땅 주인, 숫자, 이번 주 살림), kids_t_field_set(땅값, 빌리는 값, 한 아이가 가질 칸 수),
--    kids_t_field_free(땅을 마을로 돌려받기: 산 땅이면 산 값을 그대로 돌려준다).
-- 7) 새 작물 쌀(rice)과 밀(wheat): 시세(kids__crop_base)와 작물 목록에 곡식으로 더한다. 곡식은 나눔 수레에는 올리지 않는다(채소만).
-- 8) 되판 땅값과 선생님이 돌려준 땅값은 번 열매(십일조)로 세지 않는다 (kids.no_income).
-- 다시 실행해도 된다. 지우는 문장이 없다.

create table if not exists public.kids_field_plots (
  id int primary key check (id between 1 and 24),
  kind text not null check (kind in ('dry', 'paddy')),
  owner uuid references public.kids_children(id) on delete set null,
  how text check (how in ('own', 'rent')),
  until timestamptz,                -- 빌린 땅: 이때까지 빌렸다
  paid int not null default 0,      -- 산 땅: 산 값 (되팔 때와 선생님이 돌려줄 때)
  st jsonb not null default '{}'::jsonb, -- 땅 모습과 작물 (아래 kids__field_view)
  updated_at timestamptz not null default now()
);
insert into public.kids_field_plots (id, kind)
select g, case when g <= 16 then 'dry' else 'paddy' end from generate_series(1, 24) g
on conflict (id) do nothing;
create table if not exists public.kids_field_tools (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  tool text not null check (tool in ('hoe', 'can', 'sickle')),
  created_at timestamptz not null default now(),
  primary key (child_id, tool)
);
create table if not exists public.kids_field_rentals (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  tool text not null check (tool in ('hoe', 'can', 'sickle', 'tiller', 'sprinkler', 'combine')),
  day date not null,
  primary key (child_id, tool, day)
);
create table if not exists public.kids_field_log (
  id bigserial primary key,
  child_id uuid references public.kids_children(id) on delete cascade,
  kind text not null check (kind in ('land_buy', 'land_rent', 'land_sell', 'land_refund', 'tool_buy', 'tool_rent', 'seed', 'fert', 'harvest')),
  item text,
  n int not null default 0,         -- 거둔 양 (harvest)
  fruits int not null default 0,    -- 낸 열매 (돌려받은 것은 음수)
  created_at timestamptz not null default now()
);
create index if not exists kids_field_log_at on public.kids_field_log (created_at);
create index if not exists kids_field_plots_owner on public.kids_field_plots (owner);
alter table public.kids_field_plots enable row level security;
alter table public.kids_field_tools enable row level security;
alter table public.kids_field_rentals enable row level security;
alter table public.kids_field_log enable row level security;
revoke all on table public.kids_field_plots, public.kids_field_tools, public.kids_field_rentals, public.kids_field_log from anon, authenticated;
revoke all on sequence public.kids_field_log_id_seq from anon, authenticated;

-- ---------- 작물과 도구 ----------
-- need: 다 자라는 시간(시간), base: 기본으로 거두는 양, seed: 씨앗(모) 값, water: 넉넉한 물 주기 횟수(논은 0)
create or replace function public.kids__field_crop(p_crop text)
returns jsonb language sql immutable set search_path = '' as $$
  select case p_crop
    when 'carrot' then '{"kind": "dry", "need": 72, "base": 24, "seed": 3, "water": 2}'::jsonb
    when 'potato' then '{"kind": "dry", "need": 96, "base": 32, "seed": 3, "water": 2}'::jsonb
    when 'wheat' then '{"kind": "dry", "need": 120, "base": 48, "seed": 2, "water": 2}'::jsonb
    when 'rice' then '{"kind": "paddy", "need": 144, "base": 48, "seed": 3, "water": 0}'::jsonb
    else null end
$$;
-- hand: 손 도구(한 줄씩, 사서 계속 쓴다), buy: 사는 값, rent: 하루 빌리는 값
create or replace function public.kids__field_tool(p_tool text)
returns jsonb language sql immutable set search_path = '' as $$
  select case p_tool
    when 'hoe' then '{"hand": true, "buy": 10, "rent": 1}'::jsonb
    when 'can' then '{"hand": true, "buy": 8, "rent": 1}'::jsonb
    when 'sickle' then '{"hand": true, "buy": 10, "rent": 1}'::jsonb
    when 'tiller' then '{"hand": false, "rent": 5}'::jsonb
    when 'sprinkler' then '{"hand": false, "rent": 4}'::jsonb
    when 'combine' then '{"hand": false, "rent": 6}'::jsonb
    else null end
$$;
create or replace function public.kids__field_fert() returns int language sql immutable set search_path = '' as $$ select 2 $$;
-- 땅값, 빌리는 값(7일), 한 아이가 가질 칸 수 (선생님이 바꿀 수 있다)
create or replace function public.kids__field_conf()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('buy', public.kids__conf_int('field_buy', 40, 5, 200), 'rent', public.kids__conf_int('field_rent', 5, 1, 50),
    'max', public.kids__conf_int('field_max', 2, 1, 4), 'fert', public.kids__field_fert(), 'grace', 3, 'ahead', 28)
$$;
-- 오늘 이 도구를 쓸 수 있는지 (가졌거나 오늘 빌렸다)
create or replace function public.kids__field_has(p_child uuid, p_tool text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.kids_field_tools where child_id = p_child and tool = p_tool)
      or exists (select 1 from public.kids_field_rentals where child_id = p_child and tool = p_tool and day = public.kids__today())
$$;

-- ---------- 자람, 잡초, 거둘 양 ----------
create or replace function public.kids__field_grown(p_st jsonb, p_now bigint)
returns numeric language sql immutable set search_path = '' as $$
  select case when p_st->>'c' is null or p_st->>'s' is null then 0 else greatest(0, (p_now - (p_st->>'s')::bigint) / 3600000.0) end
$$;
create or replace function public.kids__field_ripe(p_st jsonb, p_now bigint)
returns boolean language sql immutable set search_path = '' as $$
  select p_st->>'c' is not null and public.kids__field_grown(p_st, p_now) >= (public.kids__field_crop(p_st->>'c')->>'need')::numeric
$$;
-- 지금 남은 잡초 (씨를 뿌리고 24시간마다 하나, 셋까지. 다 자란 뒤에는 더 나지 않는다)
create or replace function public.kids__field_weeds(p_st jsonb, p_now bigint)
returns int language sql immutable set search_path = '' as $$
  select case when p_st->>'c' is null then 0 else
    greatest(0, least(3, floor(least(public.kids__field_grown(p_st, p_now), (public.kids__field_crop(p_st->>'c')->>'need')::numeric) / 24)::int)
               - coalesce((p_st->>'wd')::int, 0)) end
$$;
-- 지금 거두면 거둘 양
create or replace function public.kids__field_yield(p_st jsonb, p_now bigint)
returns int language sql immutable set search_path = '' as $$
  select case when c is null then 0 else greatest(1, round((c->>'base')::int
    * (case when (c->>'water')::int = 0 then 1 else 0.6 + 0.4 * least(1.0, coalesce((p_st->>'wn')::int, 0)::numeric / (c->>'water')::int) end)
    * (case when coalesce((p_st->>'ft')::boolean, false) then 1.25 else 1 end)
    * (1 - 0.1 * public.kids__field_weeds(p_st, p_now)))::int) end
  from (select public.kids__field_crop(p_st->>'c') c) x
$$;

-- ---------- 땅 한 칸 보기 ----------
-- held: 누가 가지고 있다(산 땅, 또는 빌린 기간 + 사흘 안), active: 농사를 지을 수 있다(산 땅, 또는 빌린 기간 안)
create or replace function public.kids__field_view(p public.kids_field_plots, p_me uuid, p_now bigint)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare held boolean := p.owner is not null and (p.how = 'own' or p.until > now() - interval '3 days');
        st jsonb := case when held then p.st else '{}'::jsonb end; c jsonb := public.kids__field_crop(st->>'c'); v_name text;
begin
  if held then select village_name into v_name from public.kids_children where id = p.owner; end if;
  return jsonb_strip_nulls(jsonb_build_object('id', p.id, 'kind', p.kind, 'held', held,
    'owner', v_name, 'mine', held and p.owner = p_me,
    'how', case when held then p.how end,
    'until', case when held and p.how = 'rent' then floor(extract(epoch from p.until) * 1000)::bigint end,
    'active', held and (p.how = 'own' or p.until > now()),
    'paid', case when held and p.owner = p_me and p.how = 'own' then p.paid end,
    'pr', coalesce((st->>'pr')::int, 0), 'fl', coalesce((st->>'fl')::boolean, false), 'look', st->>'look',
    'c', st->>'c', 's', st->'s', 'need', c->'need', 'wn', st->'wn', 'wr', st->'wr', 'wt', st->'wt', 'wd', st->'wd',
    'ft', st->'ft', 'hv', st->'hv', 'yt', st->'yt',
    'weeds', case when c is not null then public.kids__field_weeds(st, p_now) end,
    'ripe', case when c is not null then public.kids__field_ripe(st, p_now) end,
    'est', case when c is not null and held and p.owner = p_me then coalesce((st->>'yt')::int, public.kids__field_yield(st, p_now)) end));
end $$;

-- 들판 전체 (아이 화면과 3D 들판)
create or replace function public.kids__field_json(p_me uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_now bigint := public.kids__now_ms();
begin
  return jsonb_build_object('now', v_now, 'today', public.kids__today(), 'conf', public.kids__field_conf(),
    'plots', (select jsonb_agg(public.kids__field_view(p, p_me, v_now) order by p.id) from public.kids_field_plots p),
    'tools', jsonb_build_object(
      'own', (select coalesce(jsonb_agg(tool order by tool), '[]'::jsonb) from public.kids_field_tools where child_id = p_me),
      'rent', (select coalesce(jsonb_agg(tool order by tool), '[]'::jsonb) from public.kids_field_rentals where child_id = p_me and day = public.kids__today())),
    'prices', jsonb_build_object(
      'tools', (select jsonb_object_agg(t, public.kids__field_tool(t)) from unnest(array['hoe', 'can', 'sickle', 'tiller', 'sprinkler', 'combine']) t),
      'crops', (select jsonb_object_agg(c, public.kids__field_crop(c)) from unnest(array['carrot', 'potato', 'wheat', 'rice']) c)),
    'fruits', (select fruits from public.kids_children where id = p_me));
end $$;
revoke all on function public.kids__field_view(public.kids_field_plots, uuid, bigint) from public, anon, authenticated;
revoke all on function public.kids__field_json(uuid) from public, anon, authenticated;
revoke all on function public.kids__field_conf() from public, anon, authenticated;
revoke all on function public.kids__field_has(uuid, text) from public, anon, authenticated;

create or replace function public.kids_field(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  return public.kids__field_json(v_id);
end $$;

-- 열매 내기 (모자라면 NO_FRUIT)
create or replace function public.kids__field_pay(p_child uuid, p_n int, p_kind text, p_item text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_n <= 0 then return; end if;
  update public.kids_children set fruits = fruits - p_n where id = p_child and fruits >= p_n;
  if not found then raise exception 'NO_FRUIT'; end if;
  insert into public.kids_field_log (child_id, kind, item, fruits) values (p_child, p_kind, p_item, p_n);
end $$;
revoke all on function public.kids__field_pay(uuid, int, text, text) from public, anon, authenticated;

-- ---------- 땅: 사기, 빌리기, 이어 빌리기, 되팔기, 그만 빌리기 ----------
create or replace function public.kids_field_land(p_token text, p_plot int, p_act text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); p public.kids_field_plots; v_conf jsonb := public.kids__field_conf();
        held boolean; mine boolean; v_n int; v_price int; v_back int;
begin
  if p_act not in ('buy', 'rent', 'extend', 'sell', 'leave') then raise exception 'BAD_ACT'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_field:' || v_id::text));
  select * into p from public.kids_field_plots where id = p_plot for update;
  if not found then raise exception 'NO_PLOT'; end if;
  held := p.owner is not null and (p.how = 'own' or p.until > now() - interval '3 days');
  mine := held and p.owner = v_id;
  select count(*) into v_n from public.kids_field_plots
   where owner = v_id and (how = 'own' or until > now() - interval '3 days') and id <> p_plot;
  if p_act = 'buy' then
    if held and not mine then raise exception 'TAKEN'; end if;
    if mine and p.how = 'own' then raise exception 'OWNED'; end if;
    if v_n >= (v_conf->>'max')::int then raise exception 'FIELD_MAX'; end if;
    v_price := (v_conf->>'buy')::int;
    perform public.kids__field_pay(v_id, v_price, 'land_buy', p_plot::text);
    -- 빌리던 땅을 사면 밭은 그대로 둔다
    update public.kids_field_plots set owner = v_id, how = 'own', until = null, paid = v_price,
      st = case when mine then st else jsonb_build_object('look', 'wild') end, updated_at = now() where id = p_plot;
  elsif p_act = 'rent' then
    if held then raise exception '%', case when mine then 'RENTED' else 'TAKEN' end; end if;
    if v_n >= (v_conf->>'max')::int then raise exception 'FIELD_MAX'; end if;
    perform public.kids__field_pay(v_id, (v_conf->>'rent')::int, 'land_rent', p_plot::text);
    update public.kids_field_plots set owner = v_id, how = 'rent', until = now() + interval '7 days', paid = 0,
      st = jsonb_build_object('look', 'wild'), updated_at = now() where id = p_plot;
  elsif p_act = 'extend' then
    if not mine or p.how <> 'rent' then raise exception 'NOT_MINE'; end if;
    if greatest(p.until, now()) + interval '7 days' > now() + interval '28 days' then raise exception 'RENT_MAX'; end if;
    perform public.kids__field_pay(v_id, (v_conf->>'rent')::int, 'land_rent', p_plot::text);
    update public.kids_field_plots set until = greatest(until, now()) + interval '7 days', updated_at = now() where id = p_plot;
  elsif p_act = 'sell' then
    if not mine or p.how <> 'own' then raise exception 'NOT_MINE'; end if;
    if p.st->>'c' is not null then raise exception 'HAS_CROP'; end if;
    perform set_config('kids.no_income', '1', true); -- 땅을 되판 값은 번 열매로 세지 않는다
    v_back := floor(p.paid * 3 / 4.0)::int;
    update public.kids_children set fruits = fruits + v_back where id = v_id;
    insert into public.kids_field_log (child_id, kind, item, fruits) values (v_id, 'land_sell', p_plot::text, -v_back);
    update public.kids_field_plots set owner = null, how = null, until = null, paid = 0, st = '{}'::jsonb, updated_at = now() where id = p_plot;
  else -- leave
    if not mine or p.how <> 'rent' then raise exception 'NOT_MINE'; end if;
    if p.st->>'c' is not null then raise exception 'HAS_CROP'; end if;
    update public.kids_field_plots set owner = null, how = null, until = null, paid = 0, st = '{}'::jsonb, updated_at = now() where id = p_plot;
  end if;
  return public.kids__field_json(v_id) || jsonb_build_object('act', p_act, 'plot', p_plot, 'back', v_back);
end $$;

-- ---------- 농기구 가게: 사기, 하루 빌리기 ----------
create or replace function public.kids_field_tool(p_token text, p_tool text, p_act text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); t jsonb := public.kids__field_tool(p_tool);
begin
  if t is null or p_act not in ('buy', 'rent') then raise exception 'BAD_TOOL'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_field:' || v_id::text));
  if exists (select 1 from public.kids_field_tools where child_id = v_id and tool = p_tool) then raise exception 'HAVE_TOOL'; end if;
  if p_act = 'buy' then
    if not (t->>'hand')::boolean then raise exception 'BAD_TOOL'; end if;
    perform public.kids__field_pay(v_id, (t->>'buy')::int, 'tool_buy', p_tool);
    insert into public.kids_field_tools (child_id, tool) values (v_id, p_tool);
  else
    if exists (select 1 from public.kids_field_rentals where child_id = v_id and tool = p_tool and day = public.kids__today()) then raise exception 'RENTED'; end if;
    perform public.kids__field_pay(v_id, (t->>'rent')::int, 'tool_rent', p_tool);
    insert into public.kids_field_rentals (child_id, tool, day) values (v_id, p_tool, public.kids__today());
  end if;
  return public.kids__field_json(v_id) || jsonb_build_object('act', p_act, 'tool', p_tool);
end $$;

-- ---------- 농사일 ----------
-- p_act: plough(갈기), flood(물 대기), sow(씨 뿌리기·모내기), water(물 주기), weed(김매기), fert(비료), harvest(거두기)
-- p_machine: 빌린 기계(경운기, 스프링클러, 콤바인)로 한 번에
create or replace function public.kids_field_work(p_token text, p_plot int, p_act text, p_crop text default null, p_machine boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); p public.kids_field_plots; v_st jsonb; c jsonb; v_now bigint := public.kids__now_ms();
        v_rows int := 0; v_got int := 0; v_hv int; v_yt int; v_done boolean := false; v_crop text; v_mach boolean := coalesce(p_machine, false);
begin
  if p_act not in ('plough', 'flood', 'sow', 'water', 'weed', 'fert', 'harvest') then raise exception 'BAD_ACT'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_field:' || v_id::text));
  select * into p from public.kids_field_plots where id = p_plot for update;
  if not found then raise exception 'NO_PLOT'; end if;
  if p.owner is distinct from v_id or not (p.how = 'own' or p.until > now() - interval '3 days') then raise exception 'NOT_MINE'; end if;
  -- 빌린 기간이 끝난 뒤 사흘 동안은 다 자란 것을 거두기만 한다
  if p.how = 'rent' and p.until <= now() and p_act <> 'harvest' then raise exception 'RENT_OVER'; end if;
  v_st := p.st;
  c := public.kids__field_crop(v_st->>'c');
  v_crop := v_st->>'c';
  if p_act = 'plough' then
    if c is not null then raise exception 'HAS_CROP'; end if;
    if coalesce((v_st->>'pr')::int, 0) >= 4 then raise exception 'PLOUGHED'; end if;
    if v_mach then
      if not public.kids__field_has(v_id, 'tiller') then raise exception 'NEED_TOOL'; end if;
      v_rows := 4 - coalesce((v_st->>'pr')::int, 0);
    else
      if not public.kids__field_has(v_id, 'hoe') then raise exception 'NEED_TOOL'; end if;
      v_rows := 1;
    end if;
    v_st := jsonb_build_object('pr', coalesce((v_st->>'pr')::int, 0) + v_rows);
  elsif p_act = 'flood' then
    if p.kind <> 'paddy' then raise exception 'BAD_ACT'; end if;
    if c is not null then raise exception 'HAS_CROP'; end if;
    if coalesce((v_st->>'pr')::int, 0) < 4 then raise exception 'NOT_PLOUGHED'; end if;
    if coalesce((v_st->>'fl')::boolean, false) then raise exception 'FLOODED'; end if;
    v_st := v_st || jsonb_build_object('fl', true);
  elsif p_act = 'sow' then
    if c is not null then raise exception 'HAS_CROP'; end if;
    if public.kids__field_crop(p_crop) is null or public.kids__field_crop(p_crop)->>'kind' <> p.kind then raise exception 'BAD_CROP'; end if;
    if coalesce((v_st->>'pr')::int, 0) < 4 then raise exception 'NOT_PLOUGHED'; end if;
    if p.kind = 'paddy' and not coalesce((v_st->>'fl')::boolean, false) then raise exception 'NOT_FLOODED'; end if;
    perform public.kids__field_pay(v_id, (public.kids__field_crop(p_crop)->>'seed')::int, 'seed', p_crop);
    v_st := jsonb_build_object('pr', 4, 'fl', p.kind = 'paddy', 'c', p_crop, 's', v_now, 'wn', 0, 'wr', 0, 'wd', 0, 'ft', false, 'hv', 0);
    v_crop := p_crop;
  elsif p_act = 'water' then
    if c is null then raise exception 'NO_CROP_HERE'; end if;
    if p.kind = 'paddy' then raise exception 'BAD_ACT'; end if;
    if public.kids__field_ripe(v_st, v_now) then raise exception 'RIPE'; end if;
    if coalesce((v_st->>'wn')::int, 0) >= (c->>'water')::int then raise exception 'WATER_ENOUGH'; end if;
    if coalesce((v_st->>'wr')::int, 0) = 0 and v_st->'wt' is not null and v_now - (v_st->>'wt')::bigint < 12 * 3600000 then raise exception 'WATERED'; end if;
    if v_mach then
      if not public.kids__field_has(v_id, 'sprinkler') then raise exception 'NEED_TOOL'; end if;
      v_rows := 4 - coalesce((v_st->>'wr')::int, 0);
    else
      if not public.kids__field_has(v_id, 'can') then raise exception 'NEED_TOOL'; end if;
      v_rows := 1;
    end if;
    if coalesce((v_st->>'wr')::int, 0) + v_rows >= 4 then
      v_st := v_st || jsonb_build_object('wr', 0, 'wn', coalesce((v_st->>'wn')::int, 0) + 1, 'wt', v_now);
      v_done := true;
    else
      v_st := v_st || jsonb_build_object('wr', coalesce((v_st->>'wr')::int, 0) + v_rows);
    end if;
  elsif p_act = 'weed' then
    if c is null then raise exception 'NO_CROP_HERE'; end if;
    if v_st->'yt' is not null then raise exception 'HARVESTING'; end if;
    if public.kids__field_weeds(v_st, v_now) <= 0 then raise exception 'NO_WEED'; end if;
    if not public.kids__field_has(v_id, 'hoe') then raise exception 'NEED_TOOL'; end if;
    v_st := v_st || jsonb_build_object('wd', coalesce((v_st->>'wd')::int, 0) + 1);
    v_rows := 1;
  elsif p_act = 'fert' then
    if c is null then raise exception 'NO_CROP_HERE'; end if;
    if public.kids__field_ripe(v_st, v_now) then raise exception 'RIPE'; end if;
    if coalesce((v_st->>'ft')::boolean, false) then raise exception 'FERT_DONE'; end if;
    perform public.kids__field_pay(v_id, public.kids__field_fert(), 'fert', v_crop);
    v_st := v_st || jsonb_build_object('ft', true);
  else -- harvest
    if c is null then raise exception 'NO_CROP_HERE'; end if;
    if not public.kids__field_ripe(v_st, v_now) then raise exception 'NOT_RIPE'; end if;
    v_hv := coalesce((v_st->>'hv')::int, 0);
    if v_mach then
      if not public.kids__field_has(v_id, 'combine') then raise exception 'NEED_TOOL'; end if;
      v_rows := 4 - v_hv;
    else
      if not public.kids__field_has(v_id, 'sickle') then raise exception 'NEED_TOOL'; end if;
      v_rows := 1;
    end if;
    -- 처음 거둘 때 거둘 양을 정한다 (그 뒤로는 잡초가 늘지 않는다)
    v_yt := coalesce((v_st->>'yt')::int, public.kids__field_yield(v_st, v_now));
    v_got := floor(v_yt * (v_hv + v_rows) / 4.0)::int - floor(v_yt * v_hv / 4.0)::int;
    insert into public.kids_crops (child_id, crop, count) values (v_id, v_crop, v_got)
      on conflict (child_id, crop) do update set count = least(999, public.kids_crops.count + excluded.count);
    if v_hv + v_rows >= 4 then
      v_st := jsonb_build_object('pr', 0, 'look', 'stub');
      v_done := true;
      insert into public.kids_field_log (child_id, kind, item, n) values (v_id, 'harvest', v_crop, v_yt);
    else
      v_st := v_st || jsonb_build_object('hv', v_hv + v_rows, 'yt', v_yt);
    end if;
  end if;
  update public.kids_field_plots set st = v_st, updated_at = now() where id = p_plot;
  return public.kids__field_json(v_id) || jsonb_build_object('act', p_act, 'plot', p_plot, 'rows', v_rows, 'got', v_got, 'crop', v_crop,
    'done', v_done, 'crops', public.kids__crops(v_id));
end $$;

-- 비가 오면 내 밭(논 말고)에 물을 준 것으로 센다 (12시간에 한 번, 넉넉하면 그만)
create or replace function public.kids_field_rain(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_now bigint := public.kids__now_ms(); p record; c jsonb; v_n int := 0;
begin
  perform pg_advisory_xact_lock(hashtext('kids_field:' || v_id::text));
  for p in select * from public.kids_field_plots where owner = v_id and kind = 'dry' and (how = 'own' or until > now()) for update loop
    c := public.kids__field_crop(p.st->>'c');
    continue when c is null or public.kids__field_ripe(p.st, v_now) or coalesce((p.st->>'wn')::int, 0) >= (c->>'water')::int
      or (p.st->'wt' is not null and v_now - (p.st->>'wt')::bigint < 12 * 3600000);
    update public.kids_field_plots set st = st || jsonb_build_object('wr', 0, 'wn', coalesce((st->>'wn')::int, 0) + 1, 'wt', v_now), updated_at = now()
     where id = p.id;
    v_n := v_n + 1;
  end loop;
  return public.kids__field_json(v_id) || jsonb_build_object('rained', v_n);
end $$;

-- ---------- 선생님 ----------
create or replace function public.kids_t_field(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); v_now bigint := public.kids__now_ms();
        w0 timestamptz := public.kids__week_of(public.kids__today())::timestamp at time zone 'Asia/Seoul';
begin
  return jsonb_build_object('conf', public.kids__field_conf(),
    'plots', (select jsonb_agg(public.kids__field_view(p, null, v_now) || jsonb_build_object('paid', p.paid) order by p.id) from public.kids_field_plots p),
    'week', jsonb_build_object(
      'spent', coalesce((select sum(fruits) from public.kids_field_log where created_at >= w0 and fruits > 0), 0),
      'back', coalesce((select -sum(fruits) from public.kids_field_log where created_at >= w0 and fruits < 0), 0),
      'harvest', (select coalesce(jsonb_object_agg(item, n), '{}'::jsonb) from (select item, sum(n)::int n from public.kids_field_log where created_at >= w0 and kind = 'harvest' group by item) h),
      'farmers', (select count(distinct child_id) from public.kids_field_log where created_at >= w0)));
end $$;
create or replace function public.kids_t_field_set(p_token text, p_buy integer default null, p_rent integer default null, p_max integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  if (p_buy is not null and p_buy not between 5 and 200) or (p_rent is not null and p_rent not between 1 and 50) or (p_max is not null and p_max not between 1 and 4) then
    raise exception 'BAD_FIELD';
  end if;
  insert into public.kids_config (key, value)
  select k, v::text from (values ('field_buy', p_buy), ('field_rent', p_rent), ('field_max', p_max)) s(k, v)
   where v is not null
  on conflict (key) do update set value = excluded.value;
  return public.kids_t_field(p_token);
end $$;
-- 땅을 마을로 돌려받기 (오래 오지 않는 친구의 땅 등). 산 땅이면 산 값을 그대로 돌려준다 (번 열매로 세지 않는다)
create or replace function public.kids_t_field_free(p_token text, p_plot integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); p public.kids_field_plots;
begin
  select * into p from public.kids_field_plots where id = p_plot for update;
  if not found then raise exception 'NO_PLOT'; end if;
  if p.owner is not null and p.how = 'own' and p.paid > 0 then
    perform set_config('kids.no_income', '1', true);
    update public.kids_children set fruits = fruits + p.paid where id = p.owner;
    insert into public.kids_field_log (child_id, kind, item, fruits) values (p.owner, 'land_refund', p_plot::text, -p.paid);
  end if;
  update public.kids_field_plots set owner = null, how = null, until = null, paid = 0, st = '{}'::jsonb, updated_at = now() where id = p_plot;
  return public.kids_t_field(p_token);
end $$;

do $g$
declare f text;
begin
  foreach f in array array['kids_field(text)', 'kids_field_land(text, integer, text)', 'kids_field_tool(text, text, text)',
                           'kids_field_work(text, integer, text, text, boolean)', 'kids_field_rain(text)',
                           'kids_t_field(text)', 'kids_t_field_set(text, integer, integer, integer)', 'kids_t_field_free(text, integer)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $g$;

-- ---------- 새 작물: 쌀과 밀 (곡식) ----------
-- 시세판 처음 값: 쌀 2봉지, 밀 3단에 열매 1개
-- 수확 바구니(kids_crops)에 쌀과 밀을 담을 수 있게 작물 이름 목록을 넓힌다 (나눔 수레 kids_shares는 채소만이라 그대로)
do $c$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.kids_crops'::regclass and conname = 'kids_crops_crop_check'
                   and pg_get_constraintdef(oid) like '%rice%') then
    alter table public.kids_crops drop constraint if exists kids_crops_crop_check;
    alter table public.kids_crops add constraint kids_crops_crop_check check (crop = any (array['carrot', 'tomato', 'cabbage', 'strawberry', 'potato', 'corn',
      'pumpkin', 'watermelon', 'rice', 'wheat', 'sunflower', 'tulip', 'rose', 'mum', 'cosmos', 'hydrangea', 'lavender', 'lily', 'daisy', 'carnation']));
  end if;
end $c$;
create or replace function public.kids__grain_ids()
returns text[] language sql immutable set search_path = '' as $$ select array['rice', 'wheat'] $$;
create or replace function public.kids__crop_ids()
returns text[] language sql immutable set search_path = '' as $$
  select public.kids__veg_ids() || public.kids__grain_ids() || public.kids__flower_ids() $$;
do $patch$
declare d text; v_old constant text := 'when ''carnation'' then 3';
begin
  d := pg_get_functiondef('public.kids__crop_base(text)'::regprocedure);
  if position('''rice''' in d) = 0 then
    if (length(d) - length(replace(d, v_old, ''))) / length(v_old) <> 1 then raise exception 'kids__crop_base anchor'; end if;
    execute replace(d, v_old, v_old || ' when ''rice'' then 2 when ''wheat'' then 3');
  end if;
  -- 기능 목록에 field
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position('''field''' in d) = 0 then
    if (length(d) - length(replace(d, '''tithe'', true)', ''))) / length('''tithe'', true)') <> 1 then raise exception 'kids_features anchor'; end if;
    execute replace(d, '''tithe'', true)', '''tithe'', true, ''field'', true)');
  end if;
end $patch$;
