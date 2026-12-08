-- 진숲 어린이 마을: 청지기 헌금 (십일조) (2026-12-08)
-- 목사님이 하나님 나라를 위한 청지기 헌금을 아이들이 당연하게 여기며 배우면 좋겠다고 했다.
-- 정한 것: 자기가 번 열매의 10분의 1을 단추 하나로 한꺼번에 드린다(십일조). 누가 얼마를 드렸는지는 아이들끼리 보이지 않고,
-- 선생님은 주마다 마을 전체 합계와 드린 아이 수만 본다(마태복음 6장의 '은밀하게').
--
-- 1) 번 열매 (kids_income): kids_children.fruits가 늘 때마다 그 주(일요일에 시작, kids__week_of)에 늘어난 만큼 더한다(트리거).
--    말씀 활동, 팔기, 항구 주문과 보너스, 놀이 보상, 선생님 도장이 모두 들어간다.
--    번 것이 아닌 것은 뺀다: 은행에서 꺼낸 열매(kids_bank_out), 적금 찾기와 깨기(kids_sv_claim, kids_sv_break),
--    친구가 보낸 선물(kids_gift_send), 애완동물을 되판 값(kids_pet_sell), 선생님이 자기 열매를 고친 것(kids_t_set_my_fruits).
--    이 함수들은 시작할 때 set_config('kids.no_income', '1', true)로 그 거래 동안만 트리거가 세지 않게 한다.
--    이 파일을 넣기 전에 번 열매는 셀 수 없어서, 이번 주 십일조는 넣은 뒤부터 번 열매로 셈한다.
-- 2) 십일조 (kids_offerings): 그 주에 번 열매 ÷ 10(버림)에서 그 주 몫으로 이미 드린 것을 뺀 만큼을 드릴 수 있다.
--    이번 주와 지난주 몫을 함께 보여 주고, 단추 하나로 지난주 몫부터 한꺼번에 드린다. 가진 열매가 모자라면 가진 만큼만 드린다.
--    그보다 오래된 주의 몫은 쌓이지 않는다(빚처럼 남지 않게). 드린 열매는 돌려받지 않는다.
-- 3) 아이 화면: kids_tithe(보기), kids_tithe_give(드리기). 마을 합계는 이번 주 모두가 드린 열매 수만 보인다(이름 없이).
-- 4) 선생님: kids_t_tithe(최근 8주: 마을이 번 열매, 드린 열매, 드린 아이 수).
-- 5) 기능 목록에 tithe를 더한다.
-- 다시 실행해도 된다. 지우는 문장이 없다.

create table if not exists public.kids_income (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  week date not null,
  n int not null default 0 check (n >= 0),
  primary key (child_id, week)
);
create table if not exists public.kids_offerings (
  id bigserial primary key,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  week date not null,          -- 어느 주 몫의 십일조인지
  n int not null check (n between 1 and 10000),
  created_at timestamptz not null default now()
);
create index if not exists kids_offerings_child on public.kids_offerings (child_id, week);
create index if not exists kids_offerings_at on public.kids_offerings (created_at);
alter table public.kids_income enable row level security;
alter table public.kids_offerings enable row level security;
revoke all on table public.kids_income, public.kids_offerings from anon, authenticated;
revoke all on sequence public.kids_offerings_id_seq from anon, authenticated;

-- 열매가 늘면 그 주 번 열매에 더한다 (번 것이 아닌 거래는 kids.no_income으로 뺀다)
create or replace function public.kids__income_trg()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.fruits > old.fruits and coalesce(current_setting('kids.no_income', true), '') <> '1' then
    insert into public.kids_income (child_id, week, n) values (new.id, public.kids__week_of(public.kids__today()), new.fruits - old.fruits)
      on conflict (child_id, week) do update set n = public.kids_income.n + excluded.n;
  end if;
  return new;
end $$;
revoke all on function public.kids__income_trg() from public, anon, authenticated;
drop trigger if exists kids_children_income on public.kids_children;
create trigger kids_children_income after update of fruits on public.kids_children
  for each row when (new.fruits > old.fruits) execute function public.kids__income_trg();

-- 아이 한 명의 십일조 상태: 이번 주와 지난주 (번 열매, 십일조, 드린 것, 남은 것)
create or replace function public.kids__tithe_json(p_child uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  with w as (select public.kids__week_of(public.kids__today()) cur),
  wk as (
    select k, d, coalesce((select n from public.kids_income i where i.child_id = p_child and i.week = d), 0) earned,
           coalesce((select sum(n) from public.kids_offerings o where o.child_id = p_child and o.week = d), 0)::int given
      from w, lateral (values ('cur', w.cur), ('prev', w.cur - 7)) v(k, d))
  select jsonb_build_object(
    'week', (select cur from w),
    'cur', (select jsonb_build_object('earned', earned, 'tithe', earned / 10, 'given', given, 'left', greatest(0, earned / 10 - given)) from wk where k = 'cur'),
    'prev', (select jsonb_build_object('earned', earned, 'tithe', earned / 10, 'given', given, 'left', greatest(0, earned / 10 - given)) from wk where k = 'prev'),
    'can', (select sum(greatest(0, earned / 10 - given)) from wk)::int,
    'mine', coalesce((select sum(n) from public.kids_offerings where child_id = p_child), 0),
    'village', coalesce((select sum(n) from public.kids_offerings where created_at >= (select cur from w)::timestamp at time zone 'Asia/Seoul'), 0),
    'fruits', (select fruits from public.kids_children where id = p_child))
$$;
revoke all on function public.kids__tithe_json(uuid) from public, anon, authenticated;
create or replace function public.kids_tithe(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  return public.kids__tithe_json(v_id);
end $$;
-- 십일조 드리기: 지난주 몫부터 이번 주 몫까지 한꺼번에 (가진 열매가 모자라면 가진 만큼)
create or replace function public.kids_tithe_give(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); t jsonb; v_have int; v_prev int; v_cur int; v_gave int := 0; v_week date;
begin
  perform pg_advisory_xact_lock(hashtext('kids_tithe:' || v_id::text));
  t := public.kids__tithe_json(v_id);
  v_week := (t->>'week')::date;
  v_prev := (t->'prev'->>'left')::int;
  v_cur := (t->'cur'->>'left')::int;
  if v_prev + v_cur <= 0 then raise exception 'NO_TITHE'; end if;
  select fruits into v_have from public.kids_children where id = v_id for update;
  if coalesce(v_have, 0) <= 0 then raise exception 'NO_FRUIT'; end if;
  v_prev := least(v_prev, v_have);
  v_cur := least(v_cur, v_have - v_prev);
  if v_prev > 0 then insert into public.kids_offerings (child_id, week, n) values (v_id, v_week - 7, v_prev); end if;
  if v_cur > 0 then insert into public.kids_offerings (child_id, week, n) values (v_id, v_week, v_cur); end if;
  v_gave := v_prev + v_cur;
  update public.kids_children set fruits = fruits - v_gave where id = v_id;
  return public.kids__tithe_json(v_id) || jsonb_build_object('gave', v_gave);
end $$;
-- 선생님: 최근 8주 (마을이 번 열매, 드린 열매, 드린 아이 수). 아이별로는 보이지 않는다
create or replace function public.kids_t_tithe(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); cur date := public.kids__week_of(public.kids__today());
begin
  return jsonb_build_object('weeks', (select jsonb_agg(jsonb_build_object('week', d,
      'earned', coalesce((select sum(n) from public.kids_income where week = d), 0),
      'given', coalesce((select sum(n) from public.kids_offerings where week = d), 0),
      'givers', (select count(distinct child_id) from public.kids_offerings where week = d)) order by d desc)
    from generate_series(cur - 49, cur, interval '7 days') g(t), lateral (select g.t::date d) x),
    'total', coalesce((select sum(n) from public.kids_offerings), 0));
end $$;

do $g$
declare f text;
begin
  foreach f in array array['kids_tithe(text)', 'kids_tithe_give(text)', 'kids_t_tithe(text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $g$;

-- 번 것이 아닌 열매가 늘어나는 함수: 시작할 때 그 거래 동안 번 열매로 세지 않게 한다
do $patch$
declare d text; n int; f text;
  v_mark constant text := E'\nbegin\n  perform set_config(''kids.no_income'', ''1'', true); -- 번 열매로 세지 않는다 (2026-12-08 십일조)\n';
begin
  foreach f in array array['kids_bank_out(text, integer)', 'kids_gift_send(text, uuid, integer, text)', 'kids_sv_break(text)', 'kids_sv_claim(text)',
                           'kids_pet_sell(text, text)', 'kids_t_set_my_fruits(text, integer)'] loop
    d := pg_get_functiondef(('public.' || f)::regprocedure);
    if position('kids.no_income' in d) = 0 then
      n := (length(d) - length(replace(d, E'\nbegin\n', ''))) / length(E'\nbegin\n');
      if n <> 1 then raise exception 'PATCH % %', f, n; end if;
      execute replace(d, E'\nbegin\n', v_mark);
    end if;
  end loop;
  -- 기능 목록
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position('''tithe''' in d) = 0 then
    n := (length(d) - length(replace(d, 'jsonb_build_object(''trade'', true, ''notice'', true)', ''))) / length('jsonb_build_object(''trade'', true, ''notice'', true)');
    if n <> 1 then raise exception 'PATCH kids_features %', n; end if;
    execute replace(d, 'jsonb_build_object(''trade'', true, ''notice'', true)', 'jsonb_build_object(''trade'', true, ''notice'', true, ''tithe'', true)');
  end if;
end $patch$;

notify pgrst, 'reload schema';
