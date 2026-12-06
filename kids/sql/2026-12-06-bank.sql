-- 진숲 어린이 마을: 열매 은행 (보통 예금, 적금)과 나눔 통장 (2026-12-06)
-- 아이들이 '열매 이자를 받는 은행'을 만들어 달라고 했다. 벌고(말씀 활동) 모으고(은행) 나누는(나눔 통장) 마을 경제를 만든다.
--
-- 보통 예금(kids_bank)
--   언제든 넣고 뺄 수 있다. 매주 일요일(주는 일요일에 시작, kids__week_of)에 지난 한 주의 이자가 붙는다.
--   이자는 '한 주 내내 맡겨 둔 열매'(그 주에 가장 적었던 잔액, low)에 붙는다: 토요일 밤에 넣고 일요일에 빼는 식으로 이자만 받을 수 없다.
--   이자 = 반올림(low × 이율 ÷ 100), low가 10개 이상이면 적어도 1개, 한 주에 cap개까지 (처음 값: 이율 5%, 한 주 10개).
--   이자는 은행에 붙어서 다음 주에는 이자에도 이자가 붙는다. 은행에 오지 않은 주가 여러 번이면 그 주들을 차례로 셈한다(52주까지).
--   이자는 아이가 은행을 열거나 넣고 뺄 때 셈한다(kids__bank_accrue). 서버가 매주 따로 돌지 않아도 된다.
-- 적금(kids_savings)
--   한 번에 하나. 매주 같은 수(weekly)를 넣고, weeks번(처음 4번) 다 넣으면 마지막으로 넣은 다음 주(일요일)부터 찾을 수 있다.
--   찾으면 넣은 열매에 보너스(처음 20%, 반올림)를 더해 받는다. 한 주에 한 번만 넣는다. 한 주를 빠뜨려도 벌은 없고 만기가 그만큼 늦어진다.
--   중간에 깨면 넣은 열매만 돌려받는다. 열 때의 이율·주 수·보너스를 적금에 적어 두어, 선생님이 나중에 숫자를 바꿔도 이미 든 적금은 그대로다.
-- 나눔 통장(kids_nanum)
--   마을 친구들이 함께 열매를 모아 목표(처음 목표는 열매 상점과 은행 사이 마당의 '나눔 분수', 300개)를 채우면 마을에 분수가 생긴다.
--   한 번에 1~50개를 낸다. 낸 열매는 돌려받지 않는다. 목표를 채운 때는 kids_nanum_done에 적는다.
-- 선생님: kids_t_bank(보기), kids_t_set_bank(이율 0~20, 한 주 이자 상한 1~50, 적금 보너스 0~50%, 적금 주 수 2~8, 나눔 목표 50~5000)
-- 기능 목록에 bank와 nanum(채운 목표 목록)을 더한다.
-- 다시 실행해도 된다. 지우는 문장이 없다.

create table if not exists public.kids_bank (
  child_id uuid primary key references public.kids_children(id) on delete cascade,
  balance int not null default 0 check (balance >= 0),
  low int not null default 0 check (low >= 0),  -- 이번 주에 가장 적었던 잔액 (이자는 여기에 붙는다)
  week date not null,                           -- low를 세기 시작한 주 (일요일)
  earned int not null default 0,                -- 지금까지 받은 이자
  last_interest int not null default 0,         -- 가장 최근에 받은 이자
  created_at timestamptz not null default now()
);
create table if not exists public.kids_savings (
  id bigserial primary key,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  weekly int not null check (weekly between 1 and 100),
  weeks int not null check (weeks between 2 and 8),
  bonus_pct int not null check (bonus_pct between 0 and 50),
  paid int not null default 0,
  last_week date,
  status text not null default 'open' check (status in ('open', 'done', 'broken')),
  got int,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create unique index if not exists kids_savings_one_open on public.kids_savings (child_id) where status = 'open';
create table if not exists public.kids_bank_log (
  id bigserial primary key,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  kind text not null check (kind in ('in', 'out', 'interest', 'sv_pay', 'sv_done', 'sv_break', 'nanum')),
  n int not null,
  created_at timestamptz not null default now()
);
create index if not exists kids_bank_log_child on public.kids_bank_log (child_id, id desc);
create table if not exists public.kids_nanum (
  id bigserial primary key,
  goal text not null,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  n int not null check (n between 1 and 50),
  created_at timestamptz not null default now()
);
create index if not exists kids_nanum_goal on public.kids_nanum (goal);
create table if not exists public.kids_nanum_done (
  goal text primary key,
  total int not null,
  done_at timestamptz not null default now()
);
alter table public.kids_bank enable row level security;
alter table public.kids_savings enable row level security;
alter table public.kids_bank_log enable row level security;
alter table public.kids_nanum enable row level security;
alter table public.kids_nanum_done enable row level security;
revoke all on table public.kids_bank, public.kids_savings, public.kids_bank_log, public.kids_nanum, public.kids_nanum_done from anon, authenticated;
revoke all on sequence public.kids_savings_id_seq, public.kids_bank_log_id_seq, public.kids_nanum_id_seq from anon, authenticated;

-- 설정 숫자 읽기: 나눔 통장 목표(최대 5000)처럼 네 자리 숫자도 읽게 다섯 자리까지 (2026-11-16에는 세 자리까지였다).
-- 다른 설정은 모두 범위가 50 이하라 달라지지 않는다 (선생님 화면은 범위 안의 숫자만 저장한다)
create or replace function public.kids__conf_int(p_key text, p_def int, p_lo int, p_hi int)
returns int language sql stable security definer set search_path = '' as $$
  select coalesce((select case when value ~ '^[0-9]{1,5}$' then greatest(p_lo, least(p_hi, value::int)) end
    from public.kids_config where key = p_key), p_def)
$$;
revoke all on function public.kids__conf_int(text, int, int, int) from public, anon, authenticated;

-- 은행 숫자 (선생님이 바꾼 값이 없으면 처음 값)
create or replace function public.kids__bank_conf()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'rate', public.kids__conf_int('bank_rate', 5, 0, 20),
    'cap', public.kids__conf_int('bank_cap', 10, 1, 50),
    'sv_bonus', public.kids__conf_int('sv_bonus', 20, 0, 50),
    'sv_weeks', public.kids__conf_int('sv_weeks', 4, 2, 8),
    'nanum_target', public.kids__conf_int('nanum_target', 300, 50, 5000))
$$;
revoke all on function public.kids__bank_conf() from public, anon, authenticated;

-- 나눔 통장 목표 차례 (지금은 나눔 분수 하나. 채우면 다음 목표는 없다고 알려 준다)
create or replace function public.kids__nanum_goal()
returns text language sql stable security definer set search_path = '' as $$
  select g from unnest(array['fountain']) with ordinality t(g, i)
   where not exists (select 1 from public.kids_nanum_done d where d.goal = t.g) order by i limit 1
$$;
revoke all on function public.kids__nanum_goal() from public, anon, authenticated;
create or replace function public.kids__nanum_done()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(goal order by done_at), '[]'::jsonb) from public.kids_nanum_done
$$;
revoke all on function public.kids__nanum_done() from public, anon, authenticated;

-- 이자 셈: 지난 주(들)의 이자를 붙인다
create or replace function public.kids__bank_accrue(p_child uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare b public.kids_bank; cur date := public.kids__week_of(public.kids__today()); c jsonb := public.kids__bank_conf();
        rate int := (c->>'rate')::int; cap int := (c->>'cap')::int; n int; bal int; base int; it int; total int := 0; i int;
begin
  select * into b from public.kids_bank where child_id = p_child for update;
  if not found or b.week >= cur then return; end if;
  n := least(52, (cur - b.week) / 7);
  bal := b.balance;
  for i in 1 .. n loop
    base := case when i = 1 then b.low else bal end; -- 첫 주는 그 주에 가장 적었던 잔액, 다음 주부터는 손대지 않았으니 잔액 그대로
    it := case when rate = 0 then 0 else least(cap, greatest(case when base >= 10 then 1 else 0 end, round(base * rate / 100.0)::int)) end;
    bal := bal + it;
    total := total + it;
  end loop;
  update public.kids_bank set balance = bal, low = bal, week = cur, earned = earned + total,
         last_interest = case when total > 0 then total else last_interest end
   where child_id = p_child;
  if total > 0 then insert into public.kids_bank_log (child_id, kind, n) values (p_child, 'interest', total); end if;
end $$;
revoke all on function public.kids__bank_accrue(uuid) from public, anon, authenticated;

-- 은행 화면에 보일 것
create or replace function public.kids__bank_json(p_child uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare b public.kids_bank; s public.kids_savings; c jsonb := public.kids__bank_conf(); cur date := public.kids__week_of(public.kids__today());
        g text := public.kids__nanum_goal(); est int; rate int := (c->>'rate')::int; cap int := (c->>'cap')::int; sv jsonb := null; nn jsonb;
begin
  select * into b from public.kids_bank where child_id = p_child;
  select * into s from public.kids_savings where child_id = p_child and status = 'open';
  if b.child_id is not null and rate > 0 then
    est := least(cap, greatest(case when b.low >= 10 then 1 else 0 end, round(b.low * rate / 100.0)::int));
  else est := 0; end if;
  if s.id is not null then
    sv := jsonb_build_object('weekly', s.weekly, 'weeks', s.weeks, 'paid', s.paid, 'bonus_pct', s.bonus_pct,
      'total', s.paid * s.weekly, 'bonus', round(s.weekly * s.weeks * s.bonus_pct / 100.0)::int,
      'can_pay', s.paid < s.weeks and (s.last_week is null or s.last_week < cur),
      'can_claim', s.paid >= s.weeks and s.last_week < cur);
  end if;
  nn := jsonb_build_object('goal', g, 'target', (c->>'nanum_target')::int,
    'total', coalesce((select sum(n) from public.kids_nanum where goal = g), 0),
    'mine', coalesce((select sum(n) from public.kids_nanum where goal = g and child_id = p_child), 0),
    'friends', (select count(distinct child_id) from public.kids_nanum where goal = g),
    'done', public.kids__nanum_done());
  return jsonb_build_object(
    'fruits', (select fruits from public.kids_children where id = p_child),
    'balance', coalesce(b.balance, 0), 'low', coalesce(b.low, 0), 'earned', coalesce(b.earned, 0),
    'last_interest', coalesce(b.last_interest, 0), 'next_interest', est, 'week', cur,
    'conf', c, 'savings', sv, 'nanum', nn,
    'log', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'n', n, 'at', created_at) order by id desc)
                       from (select * from public.kids_bank_log where child_id = p_child order by id desc limit 8) q), '[]'::jsonb));
end $$;
revoke all on function public.kids__bank_json(uuid) from public, anon, authenticated;

create or replace function public.kids_bank(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  perform pg_advisory_xact_lock(hashtext('kids_bank:' || v_id::text));
  perform public.kids__bank_accrue(v_id);
  return public.kids__bank_json(v_id);
end $$;

-- 넣기: 가진 열매에서 은행으로 (이번 주에 넣은 열매는 다음 주부터 이자가 붙는다)
create or replace function public.kids_bank_in(p_token text, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); cur date := public.kids__week_of(public.kids__today());
begin
  if p_n is null or p_n < 1 or p_n > 9999 then raise exception 'BAD_N'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_bank:' || v_id::text));
  perform public.kids__bank_accrue(v_id);
  update public.kids_children set fruits = fruits - p_n where id = v_id and fruits >= p_n;
  if not found then raise exception 'NO_FRUIT'; end if;
  insert into public.kids_bank as k (child_id, balance, low, week) values (v_id, p_n, 0, cur)
    on conflict (child_id) do update set balance = k.balance + p_n;
  insert into public.kids_bank_log (child_id, kind, n) values (v_id, 'in', p_n);
  return public.kids__bank_json(v_id);
end $$;

-- 빼기: 은행에서 가진 열매로 (이번 주에 가장 적었던 잔액도 함께 줄어든다)
create or replace function public.kids_bank_out(p_token text, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  if p_n is null or p_n < 1 or p_n > 9999 then raise exception 'BAD_N'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_bank:' || v_id::text));
  perform public.kids__bank_accrue(v_id);
  update public.kids_bank set balance = balance - p_n, low = least(low, balance - p_n) where child_id = v_id and balance >= p_n;
  if not found then raise exception 'NO_BANK'; end if;
  update public.kids_children set fruits = fruits + p_n where id = v_id;
  insert into public.kids_bank_log (child_id, kind, n) values (v_id, 'out', p_n);
  return public.kids__bank_json(v_id);
end $$;

-- 적금 들기: 첫 주 열매를 바로 넣는다
create or replace function public.kids_sv_open(p_token text, p_weekly integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__bank_conf(); cur date := public.kids__week_of(public.kids__today());
begin
  if p_weekly is null or p_weekly not in (5, 10, 20, 30) then raise exception 'BAD_N'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_bank:' || v_id::text));
  if exists (select 1 from public.kids_savings where child_id = v_id and status = 'open') then raise exception 'HAVE_SAVINGS'; end if;
  update public.kids_children set fruits = fruits - p_weekly where id = v_id and fruits >= p_weekly;
  if not found then raise exception 'NO_FRUIT'; end if;
  insert into public.kids_savings (child_id, weekly, weeks, bonus_pct, paid, last_week)
    values (v_id, p_weekly, (c->>'sv_weeks')::int, (c->>'sv_bonus')::int, 1, cur);
  insert into public.kids_bank_log (child_id, kind, n) values (v_id, 'sv_pay', p_weekly);
  perform public.kids__bank_accrue(v_id);
  return public.kids__bank_json(v_id);
end $$;

-- 이번 주 적금 넣기 (한 주에 한 번)
create or replace function public.kids_sv_pay(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); cur date := public.kids__week_of(public.kids__today()); s public.kids_savings;
begin
  perform pg_advisory_xact_lock(hashtext('kids_bank:' || v_id::text));
  select * into s from public.kids_savings where child_id = v_id and status = 'open' for update;
  if not found then raise exception 'NO_SAVINGS'; end if;
  if s.paid >= s.weeks then raise exception 'SV_FULL'; end if;
  if s.last_week >= cur then raise exception 'SV_WEEK'; end if;
  update public.kids_children set fruits = fruits - s.weekly where id = v_id and fruits >= s.weekly;
  if not found then raise exception 'NO_FRUIT'; end if;
  update public.kids_savings set paid = paid + 1, last_week = cur where id = s.id;
  insert into public.kids_bank_log (child_id, kind, n) values (v_id, 'sv_pay', s.weekly);
  perform public.kids__bank_accrue(v_id);
  return public.kids__bank_json(v_id);
end $$;

-- 만기 적금 찾기: 넣은 열매 + 보너스
create or replace function public.kids_sv_claim(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); cur date := public.kids__week_of(public.kids__today()); s public.kids_savings; v_got int;
begin
  perform pg_advisory_xact_lock(hashtext('kids_bank:' || v_id::text));
  select * into s from public.kids_savings where child_id = v_id and status = 'open' for update;
  if not found then raise exception 'NO_SAVINGS'; end if;
  if s.paid < s.weeks or s.last_week >= cur then raise exception 'SV_NOT_YET'; end if;
  v_got := s.paid * s.weekly + round(s.weekly * s.weeks * s.bonus_pct / 100.0)::int;
  update public.kids_savings set status = 'done', got = v_got, closed_at = now() where id = s.id;
  update public.kids_children set fruits = fruits + v_got where id = v_id;
  insert into public.kids_bank_log (child_id, kind, n) values (v_id, 'sv_done', v_got);
  perform public.kids__bank_accrue(v_id);
  return public.kids__bank_json(v_id) || jsonb_build_object('got', v_got);
end $$;

-- 적금 깨기: 넣은 열매만 돌려받는다
create or replace function public.kids_sv_break(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); s public.kids_savings; v_got int;
begin
  perform pg_advisory_xact_lock(hashtext('kids_bank:' || v_id::text));
  select * into s from public.kids_savings where child_id = v_id and status = 'open' for update;
  if not found then raise exception 'NO_SAVINGS'; end if;
  v_got := s.paid * s.weekly;
  update public.kids_savings set status = 'broken', got = v_got, closed_at = now() where id = s.id;
  update public.kids_children set fruits = fruits + v_got where id = v_id;
  insert into public.kids_bank_log (child_id, kind, n) values (v_id, 'sv_break', v_got);
  perform public.kids__bank_accrue(v_id);
  return public.kids__bank_json(v_id) || jsonb_build_object('got', v_got);
end $$;

-- 나눔 통장에 내기 (한 번에 1~50개). 목표를 채우면 kids_nanum_done에 적고 reached를 알려 준다
create or replace function public.kids_nanum_give(p_token text, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); g text; target int := (public.kids__bank_conf()->>'nanum_target')::int; total int; reached text := null;
begin
  if p_n is null or p_n < 1 or p_n > 50 then raise exception 'BAD_N'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_nanum'));
  g := public.kids__nanum_goal();
  if g is null then raise exception 'NANUM_DONE'; end if;
  update public.kids_children set fruits = fruits - p_n where id = v_id and fruits >= p_n;
  if not found then raise exception 'NO_FRUIT'; end if;
  insert into public.kids_nanum (goal, child_id, n) values (g, v_id, p_n);
  insert into public.kids_bank_log (child_id, kind, n) values (v_id, 'nanum', p_n);
  select sum(n) into total from public.kids_nanum where goal = g;
  if total >= target then
    insert into public.kids_nanum_done (goal, total) values (g, total) on conflict (goal) do nothing;
    reached := g;
  end if;
  return public.kids__bank_json(v_id) || jsonb_build_object('reached', reached);
end $$;

do $g$
declare f text;
begin
  foreach f in array array['kids_bank(text)', 'kids_bank_in(text, integer)', 'kids_bank_out(text, integer)', 'kids_sv_open(text, integer)',
                           'kids_sv_pay(text)', 'kids_sv_claim(text)', 'kids_sv_break(text)', 'kids_nanum_give(text, integer)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $g$;

-- 선생님: 은행 보기 (숫자, 맡긴 열매 모두, 아이별 잔액·적금, 나눔 통장)
create or replace function public.kids_t_bank(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); g text := public.kids__nanum_goal();
begin
  return jsonb_build_object(
    'conf', public.kids__bank_conf(),
    'kids', coalesce((select jsonb_agg(jsonb_build_object('name', c.village_name, 'fruits', c.fruits, 'balance', coalesce(b.balance, 0), 'earned', coalesce(b.earned, 0),
                         'savings', (select jsonb_build_object('weekly', s.weekly, 'paid', s.paid, 'weeks', s.weeks) from public.kids_savings s where s.child_id = c.id and s.status = 'open'))
                       order by coalesce(b.balance, 0) desc, c.village_name)
                      from public.kids_children c left join public.kids_bank b on b.child_id = c.id
                     where c.village_name is not null and (b.child_id is not null or exists (select 1 from public.kids_savings s where s.child_id = c.id and s.status = 'open'))), '[]'::jsonb),
    'total_balance', coalesce((select sum(balance) from public.kids_bank), 0),
    'total_interest', coalesce((select sum(earned) from public.kids_bank), 0),
    'nanum', jsonb_build_object('goal', g, 'total', coalesce((select sum(n) from public.kids_nanum where goal = g), 0),
                                'friends', (select count(distinct child_id) from public.kids_nanum where goal = g), 'done', public.kids__nanum_done()));
end $$;
revoke all on function public.kids_t_bank(text) from public;
grant execute on function public.kids_t_bank(text) to anon, authenticated;

-- 선생님: 은행 숫자 바꾸기 (빈 값은 그대로). 이미 든 적금은 들 때의 숫자를 그대로 쓴다
create or replace function public.kids_t_set_bank(p_token text, p_rate integer default null, p_cap integer default null,
  p_sv_bonus integer default null, p_sv_weeks integer default null, p_nanum_target integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  if (p_rate is not null and p_rate not between 0 and 20) or (p_cap is not null and p_cap not between 1 and 50)
     or (p_sv_bonus is not null and p_sv_bonus not between 0 and 50) or (p_sv_weeks is not null and p_sv_weeks not between 2 and 8)
     or (p_nanum_target is not null and p_nanum_target not between 50 and 5000) then
    raise exception 'BAD_BANK';
  end if;
  insert into public.kids_config (key, value)
  select k, v::text from (values ('bank_rate', p_rate), ('bank_cap', p_cap), ('sv_bonus', p_sv_bonus), ('sv_weeks', p_sv_weeks), ('nanum_target', p_nanum_target)) s(k, v)
   where v is not null
  on conflict (key) do update set value = excluded.value;
  return public.kids_t_bank(p_token);
end $$;
revoke all on function public.kids_t_set_bank(text, integer, integer, integer, integer, integer) from public;
grant execute on function public.kids_t_set_bank(text, integer, integer, integer, integer, integer) to anon, authenticated;

-- 기능 목록: bank, nanum(채운 나눔 목표 목록. 마을에 분수를 세운다)
do $patch$
declare d text; n int;
begin
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position('''bank''' in d) = 0 then
    n := (length(d) - length(replace(d, '''petsall'', true)', ''))) / length('''petsall'', true)');
    if n <> 1 then raise exception 'PATCH kids_features %', n; end if;
    execute replace(d, '''petsall'', true)', '''petsall'', true, ''bank'', true, ''nanum'', public.kids__nanum_done())');
  end if;
end $patch$;
