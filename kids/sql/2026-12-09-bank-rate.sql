-- 진숲 어린이 마을: 열매 은행 이자를 이율대로 (2026-12-09)
-- 목사님: "이자가 한계가 있기보다는 이자율에 맞게 주면 좋겠네" → 이율 매주 3.5%, 한 주 이자 상한 없음.
-- 이자 = 그 주에 가장 적었던 잔액(low) × 이율 ÷ 100 + 지난번에 남은 소수(carry).
--   열매는 정수만 붙이고(소수점 아래는 버림), 남은 소수는 carry에 모아 두었다가 다음 주 이자에 더한다.
--   그래서 오래 맡기면 맡긴 열매와 이율에 꼭 맞는 이자를 받는다(예: 33개면 한 주 1.155개 → 1개를 붙이고 0.155를 남긴다).
--   예전 규칙(반올림, low가 10개 이상이면 적어도 1개, 한 주 10개까지)의 '적어도 1개'와 상한은 없앴다.
-- 이율은 0.1% 단위로 kids_config의 bank_rate10(0~200, 3.5%면 35)에서 읽는다. 예전 bank_rate(정수 %)와 bank_cap은 더 읽지 않는다.
-- 선생님: kids_t_set_bank(p_token, p_rate(이율 %, 0~20, 0.1 단위), p_sv_bonus, p_sv_weeks, p_nanum_target). 상한 숫자(p_cap)는 없앴다.
--   인자가 바뀌어서 예전 kids_t_set_bank는 drop function으로 없애고 새로 만든다 (표의 줄은 지우지 않는다).
-- 다시 실행해도 된다.

alter table public.kids_bank add column if not exists carry numeric(8,4) not null default 0; -- 아직 붙이지 않은 이자의 소수 부분 (0 이상 1 미만)

-- 은행 숫자 (선생님이 바꾼 값이 없으면 처음 값). rate는 % (소수 한 자리)
create or replace function public.kids__bank_conf()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'rate', round(public.kids__conf_int('bank_rate10', 35, 0, 200) / 10.0, 1),
    'sv_bonus', public.kids__conf_int('sv_bonus', 20, 0, 50),
    'sv_weeks', public.kids__conf_int('sv_weeks', 4, 2, 8),
    'nanum_target', public.kids__conf_int('nanum_target', 300, 50, 5000))
$$;
revoke all on function public.kids__bank_conf() from public, anon, authenticated;

-- 이자 셈: 지난 주(들)의 이자를 붙인다 (52주까지)
create or replace function public.kids__bank_accrue(p_child uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare b public.kids_bank; cur date := public.kids__week_of(public.kids__today()); c jsonb := public.kids__bank_conf();
        rate numeric := (c->>'rate')::numeric; n int; bal int; base int; ex numeric; car numeric; it int; total int := 0; i int;
begin
  select * into b from public.kids_bank where child_id = p_child for update;
  if not found or b.week >= cur then return; end if;
  n := least(52, (cur - b.week) / 7);
  bal := b.balance;
  car := b.carry;
  for i in 1 .. n loop
    base := case when i = 1 then b.low else bal end; -- 첫 주는 그 주에 가장 적었던 잔액, 다음 주부터는 손대지 않았으니 잔액 그대로
    if rate > 0 then
      ex := base * rate / 100.0 + car;
      it := floor(ex)::int;
      car := round(ex - it, 4);
    else
      it := 0;
    end if;
    bal := bal + it;
    total := total + it;
  end loop;
  update public.kids_bank set balance = bal, low = bal, week = cur, earned = earned + total, carry = car,
         last_interest = case when total > 0 then total else last_interest end
   where child_id = p_child;
  if total > 0 then insert into public.kids_bank_log (child_id, kind, n) values (p_child, 'interest', total); end if;
end $$;
revoke all on function public.kids__bank_accrue(uuid) from public, anon, authenticated;

-- 은행 화면에 보일 것: next_interest(다음 일요일에 붙을 열매), next_exact(소수까지), carry(모아 둔 소수)
create or replace function public.kids__bank_json(p_child uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare b public.kids_bank; s public.kids_savings; c jsonb := public.kids__bank_conf(); cur date := public.kids__week_of(public.kids__today());
        g text := public.kids__nanum_goal(); est int := 0; ex numeric := 0; rate numeric := (c->>'rate')::numeric; sv jsonb := null; nn jsonb;
begin
  select * into b from public.kids_bank where child_id = p_child;
  select * into s from public.kids_savings where child_id = p_child and status = 'open';
  if b.child_id is not null and rate > 0 then
    ex := b.low * rate / 100.0 + b.carry;
    est := floor(ex)::int;
  end if;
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
    'last_interest', coalesce(b.last_interest, 0), 'next_interest', est, 'next_exact', round(ex, 2), 'carry', round(coalesce(b.carry, 0), 2), 'week', cur,
    'conf', c, 'savings', sv, 'nanum', nn,
    'log', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'n', n, 'at', created_at) order by id desc)
                       from (select * from public.kids_bank_log where child_id = p_child order by id desc limit 8) q), '[]'::jsonb));
end $$;
revoke all on function public.kids__bank_json(uuid) from public, anon, authenticated;

-- 선생님: 은행 숫자 바꾸기 (빈 값은 그대로). 이율은 0~20%를 0.1 단위로. 이미 든 적금은 들 때의 숫자를 그대로 쓴다
drop function if exists public.kids_t_set_bank(text, integer, integer, integer, integer, integer);
create or replace function public.kids_t_set_bank(p_token text, p_rate numeric default null,
  p_sv_bonus integer default null, p_sv_weeks integer default null, p_nanum_target integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  if (p_rate is not null and (p_rate < 0 or p_rate > 20 or p_rate * 10 <> round(p_rate * 10)))
     or (p_sv_bonus is not null and p_sv_bonus not between 0 and 50) or (p_sv_weeks is not null and p_sv_weeks not between 2 and 8)
     or (p_nanum_target is not null and p_nanum_target not between 50 and 5000) then
    raise exception 'BAD_BANK';
  end if;
  insert into public.kids_config (key, value)
  select k, v::text from (values ('bank_rate10', round(p_rate * 10)::int), ('sv_bonus', p_sv_bonus), ('sv_weeks', p_sv_weeks), ('nanum_target', p_nanum_target)) s(k, v)
   where v is not null
  on conflict (key) do update set value = excluded.value;
  return public.kids_t_bank(p_token);
end $$;
revoke all on function public.kids_t_set_bank(text, numeric, integer, integer, integer) from public;
grant execute on function public.kids_t_set_bank(text, numeric, integer, integer, integer) to anon, authenticated;
