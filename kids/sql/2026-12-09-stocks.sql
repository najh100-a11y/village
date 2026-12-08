-- 진숲 어린이 마을: 열매 은행 주식 창구 (2026-12-09)
-- 목사님과 정한 것: 주식 값은 회사 실적과 사고파는 양으로 정하고, 다른 마을이 사고판 양도 보여 준다. 주식을 가진 친구(주주)는 배당을 받는다.
-- 산 주식은 사흘(72시간) 동안 팔 수 없다. 창구는 열매 은행 안에 있다.
--
-- 1) 회사 일곱: 진숲 목공소(wood), 진숲 전력(power), 진숲 비행장(air), 진숲 자동차(car), 진숲 건설(build), 진숲 조선소(ship), 진숲 빵집(bake).
--    회사마다 주식은 20주다. 마을 친구들이 다 합쳐 20주까지 가질 수 있고, 한 친구는 한 회사 주식을 5주까지 가진다(선생님이 1~10주로 바꾼다).
-- 2) 실적 값(fair): (바탕 + 회사 통장 열매 + 지난 7일 이익 × 2) ÷ 20, 적어도 1.
--    바탕(base)은 창구를 연 날 회사 통장 열매의 4배로 정하고 바꾸지 않는다. 그래서 연 날 실적 값은 대략 통장의 5배를 20주로 나눈 값이다.
--    이익은 장부(kids_ledger)에서 처음 밑천(seed), 나눔(give), 배당(div)을 뺀 모든 줄의 합이다. 마을에서 실제로 일어난 일만 값을 움직인다.
-- 3) 지금 값(price): 오늘 처음 값(open) × (1 + 2% × 오늘 순매수), 적어도 1. 순매수는 오늘 산 주식 수에서 판 주식 수를 뺀 것(우리 마을 친구와
--    다른 마을을 모두 센다)이고 -10~10에서 자른다. 그래서 하루에 처음 값의 20%보다 더 오르거나 내리지 않는다.
--    화면과 거래는 반올림한 정수 값을 쓴다. 거래는 그 순간의 값으로 하고, 거래한 뒤에 값이 움직인다.
-- 4) 다른 마을(바람골 마을 등 무역 항구의 일곱 마을, 놀이 속 마을): 월~토 아침 8시부터 밤 10시 전까지 한 시간마다 회사마다 사고판다.
--    실적 값과 지금 값의 차이를 30%쯤 메우는 쪽으로(실적 값이 높으면 사고, 낮으면 판다. 한 번에 3주까지), 여기에 -1, 0, 1주의 작은 흔들림과
--    양쪽으로 0~2주씩 오가는 거래를 더한다. 흔들림은 회사와 시각으로 정해지는 해시라 다시 셈해도 같다.
--    다른 마을 거래는 값과 거래량을 움직일 뿐 우리 마을 친구들이 살 수 있는 주식 수(20주)에는 손대지 않는다.
-- 5) 밤 마감(밤 11시 시간이 끝나고 회사 마감 다음): 그날 이익이 남은 회사는 이익의 30%(선생님이 0~50%)를 주식 20주에 똑같이 나눈다(한 주 몫).
--    친구들은 가진 주식만큼 받는다. 주인이 없는 주식 몫은 회사에 남는다. 회사 장부에 '배당'(div)으로 적는다.
--    받은 배당은 0.0001개까지 모아 두었다가 1개가 넘을 때마다 열매로 준다(번 열매로 센다. 십일조).
--    다음 날 처음 값은 마지막 값에서 새 실적 값까지의 반을 옮긴 값이다(마지막 값의 ±20% 안).
-- 6) 사고팔기: 월~토 아침 7시부터 밤 10시 전까지(서울 시각). 주일에는 쉰다. 한 번에 1~5주. 산 주식은 72시간 뒤부터 오래된 것부터 판다.
--    판 열매는 번 열매로 세지 않는다(kids.no_income).
-- 7) 선생님: kids_t_stocks(보기), kids_t_stocks_set(창구 열기·닫기, 배당 0~50%, 한 친구 한 회사 1~10주).
-- 다시 실행해도 된다. 지우는 문장이 없다.
-- 되돌리는 시험(처음 값 일곱, 6주 사기 막기, 없는 회사 막기, 3주 사면 값 11.45에서 12.14, 한도 5주 막기, 사흘 안 팔기 막기, 없는 주식 팔기 막기,
-- 오래된 것부터 팔기와 번 열매 변화 0, 남은 주식 막기, 열매 모자람 막기, 다른 마을 한 시간 거래와 마을 이름, 이익 100의 배당 한 주 1.5와 3주 4.5 중 열매 4·남은 0.5,
-- 배당은 번 열매 +4, 회사 통장 -4.5, 다음 처음 값 ±20% 안, 마감 두 번 막기, 선생님 보기와 숫자 바꾸기·범위 밖 막기, 닫힌 창구, 시간 밖, 일터 시계와 기능 목록)을
-- 마친 뒤 마이그레이션 kids_stocks_2026_12_09로 넣었다.

-- ---------- 표 ----------
create table if not exists public.kids_stocks (
  company text primary key check (company in ('wood', 'power', 'air', 'car', 'build', 'ship', 'bake')),
  shares int not null default 20 check (shares between 1 and 1000),
  base numeric(10, 2) not null,        -- 바탕: 연 날 회사 통장 × 4 (바꾸지 않는다)
  price numeric(10, 2) not null,       -- 지금 값 (화면과 거래는 반올림한 정수)
  open numeric(10, 2) not null,        -- 오늘 처음 값
  prev numeric(10, 2) not null,        -- 어제 마지막 값
  fair numeric(10, 2) not null,        -- 실적 값 (가장 최근에 셈한 것)
  net int not null default 0 check (net between -10 and 10), -- 오늘 순매수 (모두)
  day date not null,                   -- net을 세는 날 (서울 날짜)
  updated_at timestamptz not null default now()
);
create table if not exists public.kids_stock_lots (
  id bigserial primary key,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  company text not null references public.kids_stocks(company),
  bought int not null check (bought between 1 and 10),
  shares int not null check (shares >= 0),   -- 아직 가진 주식 (팔면 줄고 0이 되어도 줄은 남는다)
  price int not null check (price >= 1),     -- 산 값 (한 주)
  created_at timestamptz not null default now()
);
create index if not exists kids_stock_lots_child on public.kids_stock_lots (child_id, company) where shares > 0;
create index if not exists kids_stock_lots_co on public.kids_stock_lots (company) where shares > 0;
create table if not exists public.kids_stock_trades (
  id bigserial primary key,
  company text not null references public.kids_stocks(company),
  who text not null check (who in ('kid', 'town')),
  child_id uuid references public.kids_children(id) on delete set null,
  town text,
  side text not null check (side in ('buy', 'sell')),
  shares int not null check (shares between 1 and 20),
  price int not null check (price >= 1),
  created_at timestamptz not null default now()
);
create index if not exists kids_stock_trades_co on public.kids_stock_trades (company, created_at desc);
create index if not exists kids_stock_trades_child on public.kids_stock_trades (child_id, created_at desc) where child_id is not null;
create table if not exists public.kids_stock_days (
  company text not null references public.kids_stocks(company),
  day date not null,
  open numeric(10, 2) not null, close numeric(10, 2) not null, fair numeric(10, 2) not null,
  profit numeric(12, 2) not null, cash numeric(12, 2) not null,
  div_ps numeric(10, 4) not null default 0,   -- 한 주 몫 배당
  div_paid numeric(12, 4) not null default 0, -- 친구들에게 준 배당 (회사 장부에 적은 것)
  k_buy int not null default 0, k_sell int not null default 0, o_buy int not null default 0, o_sell int not null default 0,
  primary key (company, day)
);
create table if not exists public.kids_stock_divs (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  day date not null,
  company text not null references public.kids_stocks(company),
  shares int not null,
  amount numeric(10, 4) not null,
  primary key (child_id, day, company)
);
create table if not exists public.kids_stock_carry (
  child_id uuid primary key references public.kids_children(id) on delete cascade,
  carry numeric(10, 4) not null default 0,   -- 아직 열매가 되지 않은 배당
  paid int not null default 0,               -- 지금까지 열매로 받은 배당
  last_day date,                             -- 가장 최근에 열매로 받은 날
  last_paid int not null default 0
);
alter table public.kids_stocks enable row level security;
alter table public.kids_stock_lots enable row level security;
alter table public.kids_stock_trades enable row level security;
alter table public.kids_stock_days enable row level security;
alter table public.kids_stock_divs enable row level security;
alter table public.kids_stock_carry enable row level security;
revoke all on table public.kids_stocks, public.kids_stock_lots, public.kids_stock_trades, public.kids_stock_days, public.kids_stock_divs, public.kids_stock_carry from anon, authenticated;
revoke all on sequence public.kids_stock_lots_id_seq, public.kids_stock_trades_id_seq from anon, authenticated;

-- 회사 장부에 '배당'
alter table public.kids_ledger drop constraint if exists kids_ledger_kind_check;
alter table public.kids_ledger add constraint kids_ledger_kind_check check (kind = any (array['seed', 'tax', 'sale', 'fee', 'power', 'wage', 'give', 'fix', 'rent', 'stuff', 'export', 'div']));

-- ---------- 숫자 ----------
create or replace function public.kids__stock_conf()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('open', public.kids__conf_int('stock_open', 1, 0, 1), 'div', public.kids__conf_int('stock_div', 30, 0, 50),
    'cap', public.kids__conf_int('stock_cap', 5, 1, 10), 'shares', 20, 'step', 2, 'band', 20, 'lock_h', 72, 'from', 7, 'to', 22, 'max_n', 5)
$$;
create or replace function public.kids__stock_cos()
returns text[] language sql immutable set search_path = '' as $$ select array['wood', 'power', 'air', 'car', 'build', 'ship', 'bake'] $$;
create or replace function public.kids__stock_towns()
returns text[] language sql immutable set search_path = '' as $$
  select array['바람골 마을', '등대섬 마을', '솔숲 마을', '은빛강 마을', '해오름 마을', '구름언덕 마을', '별빛 마을']
$$;
-- 회사 통장 (모든 줄의 합)
create or replace function public.kids__stock_cash(p_co text)
returns numeric language sql stable security definer set search_path = '' as $$
  select coalesce(sum(amount), 0) from public.kids_ledger where account = p_co
$$;
-- 이익: 처음 밑천, 나눔, 배당을 뺀 줄의 합
create or replace function public.kids__stock_profit(p_co text, p_from date, p_to date)
returns numeric language sql stable security definer set search_path = '' as $$
  select coalesce(sum(amount), 0) from public.kids_ledger where account = p_co and day between p_from and p_to and kind not in ('seed', 'give', 'div')
$$;
-- 실적 값 = (바탕 + 통장 + 지난 7일 이익 × 2) ÷ 주식 수, 적어도 1
create or replace function public.kids__stock_fair(p_co text, p_day date)
returns numeric language sql stable security definer set search_path = '' as $$
  select greatest(1, round((s.base + public.kids__stock_cash(s.company) + 2 * public.kids__stock_profit(s.company, p_day - 6, p_day)) / s.shares, 2))
    from public.kids_stocks s where s.company = p_co
$$;
-- 지금 값 = 처음 값 × (1 + 2% × 순매수), 적어도 1
create or replace function public.kids__stock_px(p_open numeric, p_net int)
returns numeric language sql stable security definer set search_path = '' as $$
  select greatest(1, round(p_open * (1 + (public.kids__stock_conf()->>'step')::numeric / 100 * greatest(-10, least(10, p_net))), 2))
$$;
-- 창구가 닫힌 까닭 (열렸으면 null): off(선생님이 닫음), sunday(주일), hours(아침 7시 전이나 밤 10시 뒤)
create or replace function public.kids__stock_why(p_at timestamptz)
returns text language plpgsql stable security definer set search_path = '' as $$
declare c jsonb := public.kids__stock_conf(); k timestamp := p_at at time zone 'Asia/Seoul'; hr int := extract(hour from k)::int;
begin
  if (c->>'open')::int = 0 then return 'off'; end if;
  if extract(dow from k)::int = 0 then return 'sunday'; end if;
  if hr < (c->>'from')::int or hr >= (c->>'to')::int then return 'hours'; end if;
  return null;
end $$;

-- 처음 값: 연 날 회사 통장 × 4를 바탕으로, 실적 값을 처음 값과 어제 값으로 쓴다
do $seed$
declare co text; b numeric; f numeric; d date := public.kids__today();
begin
  foreach co in array public.kids__stock_cos() loop
    if not exists (select 1 from public.kids_stocks where company = co) then
      b := round(4 * greatest(0, public.kids__stock_cash(co)), 2);
      f := greatest(1, round((b + public.kids__stock_cash(co) + 2 * public.kids__stock_profit(co, d - 6, d)) / 20, 2));
      insert into public.kids_stocks (company, shares, base, price, open, prev, fair, net, day) values (co, 20, b, f, f, f, f, 0, d);
    end if;
  end loop;
end $seed$;

-- ---------- 다른 마을 거래 (한 시간) ----------
create or replace function public.kids__stock_hour(p_h timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare c jsonb := public.kids__stock_conf(); s public.kids_stocks; st numeric := (c->>'step')::numeric / 100; t text[] := public.kids__stock_towns();
        sd bigint; want numeric; mv int; nz int; e int; nb int; ns int; px int; ib int; isl int; f numeric; d date := public.kids__kst_day(p_h);
begin
  if (c->>'open')::int = 0 then return; end if;
  for s in select * from public.kids_stocks order by company for update loop
    continue when s.day <> d; -- 아직 마감하지 않은 날이거나 지난 날
    sd := abs(hashtext('stk:' || s.company || ':' || p_h::text)::bigint);
    f := public.kids__stock_fair(s.company, d);
    want := (f - s.price) / (s.open * st);           -- 실적 값까지 가려면 필요한 순매수
    mv := greatest(-3, least(3, round(want * 0.3)::int));
    nz := (sd % 3)::int - 1;
    e := ((sd / 3) % 3)::int;
    nb := greatest(mv + nz, 0) + e;
    ns := greatest(-(mv + nz), 0) + e;
    px := greatest(1, round(s.price))::int;
    ib := 1 + ((sd / 9) % 7)::int;
    isl := 1 + (ib + ((sd / 63) % 6)::int) % 7;      -- 산 마을과 다른 마을
    if nb > 0 then
      insert into public.kids_stock_trades (company, who, town, side, shares, price, created_at) values (s.company, 'town', t[ib], 'buy', nb, px, p_h + interval '30 minutes');
    end if;
    if ns > 0 then
      insert into public.kids_stock_trades (company, who, town, side, shares, price, created_at) values (s.company, 'town', t[isl], 'sell', ns, px, p_h + interval '30 minutes');
    end if;
    update public.kids_stocks set net = greatest(-10, least(10, s.net + nb - ns)), fair = f, updated_at = now() where company = s.company returning * into s;
    update public.kids_stocks set price = public.kids__stock_px(s.open, s.net) where company = s.company;
  end loop;
end $$;

-- ---------- 밤 마감: 배당, 오늘 기록, 내일 처음 값 ----------
create or replace function public.kids__stock_close(p_day date)
returns void language plpgsql security definer set search_path = '' as $$
declare c jsonb := public.kids__stock_conf(); s public.kids_stocks; pr numeric; ps numeric; k int; v_paid numeric; amt numeric; cl numeric; f numeric; op numeric;
        band numeric := (c->>'band')::numeric / 100; r record; pay int;
begin
  if exists (select 1 from public.kids_stock_days where day = p_day) then return; end if;
  perform set_config('kids.no_income', '', true); -- 배당은 번 열매로 센다
  for s in select * from public.kids_stocks order by company for update loop
    pr := public.kids__stock_profit(s.company, p_day, p_day);
    ps := 0; v_paid := 0;
    select coalesce(sum(shares), 0) into k from public.kids_stock_lots where company = s.company and shares > 0;
    if pr > 0 and (c->>'div')::int > 0 and k > 0 then
      ps := round(pr * (c->>'div')::numeric / 100 / s.shares, 4);
      for r in select child_id, sum(shares)::int n from public.kids_stock_lots where company = s.company and shares > 0 group by child_id loop
        amt := round(ps * r.n, 4);
        insert into public.kids_stock_divs (child_id, day, company, shares, amount) values (r.child_id, p_day, s.company, r.n, amt) on conflict do nothing;
        insert into public.kids_stock_carry as x (child_id, carry) values (r.child_id, amt) on conflict (child_id) do update set carry = x.carry + excluded.carry;
        v_paid := v_paid + amt;
      end loop;
      if v_paid > 0 then perform public.kids__book(s.company, p_day, 'div', -v_paid, k, 'div'); end if;
    end if;
    cl := s.price;
    f := public.kids__stock_fair(s.company, p_day);
    op := cl + 0.5 * (f - cl);
    op := greatest(1, round(greatest(cl * (1 - band), least(cl * (1 + band), op)), 2));
    insert into public.kids_stock_days (company, day, open, close, fair, profit, cash, div_ps, div_paid, k_buy, k_sell, o_buy, o_sell)
    select s.company, p_day, s.open, cl, f, pr, public.kids__stock_cash(s.company), ps, v_paid,
           coalesce(sum(shares) filter (where who = 'kid' and side = 'buy'), 0), coalesce(sum(shares) filter (where who = 'kid' and side = 'sell'), 0),
           coalesce(sum(shares) filter (where who = 'town' and side = 'buy'), 0), coalesce(sum(shares) filter (where who = 'town' and side = 'sell'), 0)
      from public.kids_stock_trades where company = s.company and created_at >= (p_day::timestamp at time zone 'Asia/Seoul') and created_at < ((p_day + 1)::timestamp at time zone 'Asia/Seoul');
    update public.kids_stocks set prev = cl, open = op, price = op, fair = f, net = 0, day = p_day + 1, updated_at = now() where company = s.company;
  end loop;
  -- 모인 배당이 1개를 넘으면 열매로 준다
  for r in select child_id, carry from public.kids_stock_carry where carry >= 1 order by child_id for update loop
    pay := floor(r.carry)::int;
    update public.kids_children set fruits = fruits + pay where id = r.child_id;
    update public.kids_stock_carry set carry = carry - pay, paid = paid + pay, last_day = p_day, last_paid = pay where child_id = r.child_id;
  end loop;
end $$;

-- ---------- 아이 화면 ----------
create or replace function public.kids__stock_json(p_child uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c jsonb := public.kids__stock_conf(); d date := public.kids__today(); why text := public.kids__stock_why(now());
        t0 timestamptz := (public.kids__today()::timestamp at time zone 'Asia/Seoul'); lk interval := make_interval(hours => (public.kids__stock_conf()->>'lock_h')::int);
        v_cos jsonb; dv jsonb; lg jsonb; ld date;
begin
  select jsonb_agg(jsonb_build_object(
      'id', s.company,
      'price', greatest(1, round(s.price))::int, 'prev', greatest(1, round(s.prev))::int, 'open', greatest(1, round(s.open))::int,
      'shares', s.shares, 'left', s.shares - coalesce((select sum(l.shares) from public.kids_stock_lots l where l.company = s.company and l.shares > 0), 0),
      'cash', round(public.kids__stock_cash(s.company), 1),
      'today', round(public.kids__stock_profit(s.company, d, d), 1),
      'week', round(public.kids__stock_profit(s.company, d - 6, d), 1),
      'last', (select jsonb_build_object('day', x.day, 'profit', round(x.profit, 1), 'div_ps', round(x.div_ps, 3)) from public.kids_stock_days x where x.company = s.company order by x.day desc limit 1),
      'hist', coalesce((select jsonb_agg(y.cl order by y.day) from (select x.day, greatest(1, round(x.close))::int cl from public.kids_stock_days x where x.company = s.company order by x.day desc limit 14) y), '[]'::jsonb),
      'vol', (select jsonb_build_object(
                'k_buy', coalesce(sum(shares) filter (where who = 'kid' and side = 'buy'), 0), 'k_sell', coalesce(sum(shares) filter (where who = 'kid' and side = 'sell'), 0),
                'o_buy', coalesce(sum(shares) filter (where who = 'town' and side = 'buy'), 0), 'o_sell', coalesce(sum(shares) filter (where who = 'town' and side = 'sell'), 0))
                from public.kids_stock_trades where company = s.company and created_at >= t0),
      'feed', coalesce((select jsonb_agg(jsonb_build_object('who', y.who, 'town', y.town, 'side', y.side, 'n', y.shares, 'price', y.price, 'at', y.created_at, 'me', y.child_id = p_child) order by y.id desc)
                from (select * from public.kids_stock_trades x where x.company = s.company order by x.id desc limit 6) y), '[]'::jsonb),
      'mine', (select jsonb_build_object('n', coalesce(sum(l.shares), 0), 'ok', coalesce(sum(l.shares) filter (where l.created_at <= now() - lk), 0),
                'cost', coalesce(sum(l.shares * l.price), 0), 'next', min(l.created_at + lk) filter (where l.created_at > now() - lk),
                'lots', coalesce(jsonb_agg(jsonb_build_object('n', l.shares, 'price', l.price, 'at', l.created_at, 'free', l.created_at + lk) order by l.created_at) , '[]'::jsonb))
                from public.kids_stock_lots l where l.child_id = p_child and l.company = s.company and l.shares > 0))
    order by array_position(public.kids__stock_cos(), s.company)) into v_cos
    from public.kids_stocks s;
  select max(day) into ld from public.kids_stock_divs where child_id = p_child;
  select jsonb_build_object('carry', round(coalesce(x.carry, 0), 2), 'paid', coalesce(x.paid, 0), 'last_day', x.last_day, 'last_paid', coalesce(x.last_paid, 0),
           'day', ld, 'got', (select round(sum(amount), 2) from public.kids_stock_divs where child_id = p_child and day = ld))
    into dv from (select 1) one left join public.kids_stock_carry x on x.child_id = p_child;
  select coalesce(jsonb_agg(jsonb_build_object('co', y.company, 'side', y.side, 'n', y.shares, 'price', y.price, 'at', y.created_at) order by y.id desc), '[]'::jsonb) into lg
    from (select * from public.kids_stock_trades where child_id = p_child order by id desc limit 10) y;
  return jsonb_build_object('fruits', (select fruits from public.kids_children where id = p_child), 'open', why is null, 'why', why,
    'conf', c, 'cos', coalesce(v_cos, '[]'::jsonb), 'div', dv, 'log', lg, 'now', now());
end $$;

create or replace function public.kids_stocks(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  return public.kids__stock_json(v_id);
end $$;

create or replace function public.kids_stock_buy(p_token text, p_co text, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__stock_conf(); why text := public.kids__stock_why(now());
        s public.kids_stocks; px int; mine int; k int;
begin
  if why is not null then raise exception '%', 'STOCK_' || upper(why); end if;
  if p_n is null or p_n < 1 or p_n > (c->>'max_n')::int then raise exception 'BAD_N'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_stock:' || coalesce(p_co, '')));
  select * into s from public.kids_stocks where company = p_co for update;
  if not found then raise exception 'NO_STOCK'; end if;
  select coalesce(sum(shares), 0) into mine from public.kids_stock_lots where child_id = v_id and company = p_co and shares > 0;
  if mine + p_n > (c->>'cap')::int then raise exception 'STOCK_CAP'; end if;
  select coalesce(sum(shares), 0) into k from public.kids_stock_lots where company = p_co and shares > 0;
  if k + p_n > s.shares then raise exception 'STOCK_LEFT'; end if;
  px := greatest(1, round(s.price))::int;
  update public.kids_children set fruits = fruits - px * p_n where id = v_id and fruits >= px * p_n;
  if not found then raise exception 'NO_FRUIT'; end if;
  insert into public.kids_stock_lots (child_id, company, bought, shares, price) values (v_id, p_co, p_n, p_n, px);
  insert into public.kids_stock_trades (company, who, child_id, side, shares, price) values (p_co, 'kid', v_id, 'buy', p_n, px);
  update public.kids_stocks set net = greatest(-10, least(10, net + p_n)), updated_at = now() where company = p_co returning * into s;
  update public.kids_stocks set price = public.kids__stock_px(s.open, s.net) where company = p_co;
  return public.kids__stock_json(v_id) || jsonb_build_object('spent', px * p_n, 'price', px);
end $$;

create or replace function public.kids_stock_sell(p_token text, p_co text, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__stock_conf(); why text := public.kids__stock_why(now());
        lk interval := make_interval(hours => (public.kids__stock_conf()->>'lock_h')::int); s public.kids_stocks; px int; have int; ok int; left_n int; take int; l record;
begin
  perform set_config('kids.no_income', '1', true); -- 판 열매는 번 열매로 세지 않는다
  if why is not null then raise exception '%', 'STOCK_' || upper(why); end if;
  if p_n is null or p_n < 1 or p_n > (c->>'max_n')::int then raise exception 'BAD_N'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_stock:' || coalesce(p_co, '')));
  select * into s from public.kids_stocks where company = p_co for update;
  if not found then raise exception 'NO_STOCK'; end if;
  select coalesce(sum(shares), 0), coalesce(sum(shares) filter (where created_at <= now() - lk), 0) into have, ok
    from public.kids_stock_lots where child_id = v_id and company = p_co and shares > 0;
  if have < p_n then raise exception 'NO_SHARES'; end if;
  if ok < p_n then raise exception 'STOCK_LOCKED'; end if;
  left_n := p_n;
  for l in select id, shares from public.kids_stock_lots where child_id = v_id and company = p_co and shares > 0 and created_at <= now() - lk order by created_at, id for update loop
    take := least(l.shares, left_n);
    update public.kids_stock_lots set shares = shares - take where id = l.id;
    left_n := left_n - take;
    exit when left_n = 0;
  end loop;
  px := greatest(1, round(s.price))::int;
  update public.kids_children set fruits = fruits + px * p_n where id = v_id;
  insert into public.kids_stock_trades (company, who, child_id, side, shares, price) values (p_co, 'kid', v_id, 'sell', p_n, px);
  update public.kids_stocks set net = greatest(-10, least(10, net - p_n)), updated_at = now() where company = p_co returning * into s;
  update public.kids_stocks set price = public.kids__stock_px(s.open, s.net) where company = p_co;
  return public.kids__stock_json(v_id) || jsonb_build_object('got', px * p_n, 'price', px);
end $$;

-- ---------- 선생님 ----------
create or replace function public.kids_t_stocks(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); d date := public.kids__today(); wk date := public.kids__week_of(public.kids__today());
        w0 timestamptz := (public.kids__week_of(public.kids__today())::timestamp at time zone 'Asia/Seoul');
begin
  return jsonb_build_object(
    'conf', public.kids__stock_conf(), 'why', public.kids__stock_why(now()),
    'cos', (select jsonb_agg(jsonb_build_object('id', s.company, 'price', s.price, 'fair', s.fair, 'open', s.open, 'prev', s.prev, 'base', s.base, 'shares', s.shares, 'net', s.net,
              'cash', round(public.kids__stock_cash(s.company), 1), 'week', round(public.kids__stock_profit(s.company, d - 6, d), 1),
              'held', coalesce((select sum(l.shares) from public.kids_stock_lots l where l.company = s.company and l.shares > 0), 0),
              'holders', (select count(distinct l.child_id) from public.kids_stock_lots l where l.company = s.company and l.shares > 0),
              'days', coalesce((select jsonb_agg(jsonb_build_object('day', x.day, 'open', x.open, 'close', x.close, 'fair', x.fair, 'profit', x.profit, 'div_ps', x.div_ps, 'div_paid', x.div_paid,
                         'k_buy', x.k_buy, 'k_sell', x.k_sell, 'o_buy', x.o_buy, 'o_sell', x.o_sell) order by x.day desc)
                       from (select * from public.kids_stock_days y where y.company = s.company order by y.day desc limit 14) x), '[]'::jsonb))
            order by array_position(public.kids__stock_cos(), s.company)) from public.kids_stocks s),
    'kids', coalesce((select jsonb_agg(jsonb_build_object('name', ch.village_name, 'rows', q.rows, 'n', q.n, 'cost', q.cost, 'value', q.value,
                        'div', coalesce(cy.paid, 0), 'carry', round(coalesce(cy.carry, 0), 2)) order by q.value desc, ch.village_name)
              from (select l.child_id, jsonb_object_agg(l.company, l.n) rows, sum(l.n) n, sum(l.cost) cost, sum(l.n * l.px) value
                      from (select ll.child_id, ll.company, sum(ll.shares)::int n, sum(ll.shares * ll.price) cost, greatest(1, round(max(st.price)))::int px
                              from public.kids_stock_lots ll join public.kids_stocks st on st.company = ll.company where ll.shares > 0 group by ll.child_id, ll.company) l
                     group by l.child_id) q
              join public.kids_children ch on ch.id = q.child_id
              left join public.kids_stock_carry cy on cy.child_id = q.child_id), '[]'::jsonb),
    'week', jsonb_build_object('from', wk,
      'k_buy', coalesce((select sum(shares) from public.kids_stock_trades where who = 'kid' and side = 'buy' and created_at >= w0), 0),
      'k_sell', coalesce((select sum(shares) from public.kids_stock_trades where who = 'kid' and side = 'sell' and created_at >= w0), 0),
      'traders', (select count(distinct child_id) from public.kids_stock_trades where who = 'kid' and created_at >= w0),
      'div', coalesce((select round(sum(amount), 2) from public.kids_stock_divs where day >= wk), 0)));
end $$;

create or replace function public.kids_t_stocks_set(p_token text, p_open integer default null, p_div integer default null, p_cap integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  if (p_open is not null and p_open not between 0 and 1) or (p_div is not null and p_div not between 0 and 50) or (p_cap is not null and p_cap not between 1 and 10) then
    raise exception 'BAD_STOCKS';
  end if;
  insert into public.kids_config (key, value)
  select k, v::text from (values ('stock_open', p_open), ('stock_div', p_div), ('stock_cap', p_cap)) s(k, v) where v is not null
  on conflict (key) do update set value = excluded.value;
  return public.kids_t_stocks(p_token);
end $$;

-- ---------- 권한 ----------
do $g$
declare f text;
begin
  foreach f in array array['kids__stock_conf()', 'kids__stock_cash(text)', 'kids__stock_profit(text, date, date)', 'kids__stock_fair(text, date)',
                           'kids__stock_px(numeric, integer)', 'kids__stock_why(timestamptz)', 'kids__stock_hour(timestamptz)', 'kids__stock_close(date)', 'kids__stock_json(uuid)',
                           'kids__stock_cos()', 'kids__stock_towns()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['kids_stocks(text)', 'kids_stock_buy(text, text, integer)', 'kids_stock_sell(text, text, integer)', 'kids_t_stocks(text)',
                           'kids_t_stocks_set(text, integer, integer, integer)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $g$;

-- ---------- 한 시간마다 다른 마을 거래, 밤 마감 뒤 주식 마감 (kids__works_tick에 두 줄을 더한다) ----------
do $patch$
declare d text; nd text;
begin
  select pg_get_functiondef('public.kids__works_tick()'::regprocedure) into d;
  if position('kids__stock_hour' in d) = 0 then
    nd := replace(d, 'on conflict (hour) do nothing;', 'on conflict (hour) do nothing;
    if v_dow <> 0 and v_hr between 8 and 21 then perform public.kids__stock_hour(h); end if;');
    if nd = d then raise exception 'kids__works_tick: 전기 기록 자리를 찾지 못했어요'; end if;
    d := nd;
    nd := replace(d, 'perform public.kids__works_close(v_day);', 'perform public.kids__works_close(v_day);
      perform public.kids__stock_close(v_day);');
    if nd = d then raise exception 'kids__works_tick: 마감 자리를 찾지 못했어요'; end if;
    execute nd;
  end if;
  select pg_get_functiondef('public.kids_features()'::regprocedure) into d;
  if position('''stocks''' in d) = 0 then
    nd := replace(d, '''export'', true', '''export'', true, ''stocks'', true');
    if nd = d then raise exception 'kids_features: export 자리를 찾지 못했어요'; end if;
    execute nd;
  end if;
end $patch$;
