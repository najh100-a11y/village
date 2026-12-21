-- 진숲 어린이 마을 — 말씀 계단 열매 (2026-12-22)
-- 목사님: "그래 열매 2개로 하자". 진숲 언덕 말씀 계단(족보, 산상수훈, 시편, 잠언) 한 줄을 다 쓰고 꼭대기에 닿으면 하루에 한 번 열매 2개를 준다.
-- 어느 계단이든 하루에 한 번이다. 다른 말씀 활동(암송, 묵상, 필사) 보상과 따로 세고, 번 열매(십일조 셈)에 들어간다.
-- 개수는 kids_config 'reward_steps'로 바꿀 수 있다 (0~10, 없으면 2). 지우는 문장이 없다.

create table if not exists public.kids_steps (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  day date not null,
  stair text not null check (stair in ('step_gen', 'step_beat', 'step_psalm', 'step_prov')),
  fruits int not null,
  done_at timestamptz not null default now(),
  primary key (child_id, day));
alter table public.kids_steps enable row level security;
revoke all on public.kids_steps from public, anon, authenticated;

-- p_stair가 null이면 오늘 받았는지만 알려 준다
create or replace function public.kids_steps_done(p_token text, p_stair text default null)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_today date := public.kids__today();
        v_n int := public.kids__conf_int('reward_steps', 2, 0, 10); v_gain int := 0; v_fruits int; v_had boolean;
begin
  if p_stair is null then
    return jsonb_build_object('today', exists (select 1 from public.kids_steps where child_id = v_id and day = v_today), 'reward', v_n);
  end if;
  if p_stair not in ('step_gen', 'step_beat', 'step_psalm', 'step_prov') then raise exception 'NOT_FOUND'; end if;
  insert into public.kids_steps (child_id, day, stair, fruits) values (v_id, v_today, p_stair, v_n) on conflict (child_id, day) do nothing;
  v_had := not found;
  if not v_had then v_gain := v_n; end if;
  update public.kids_children set fruits = fruits + v_gain where id = v_id returning fruits into v_fruits;
  return jsonb_build_object('gained', v_gain, 'fruits', v_fruits, 'today', true, 'reward', v_n);
end $function$;
revoke all on function public.kids_steps_done(text, text) from public;
grant execute on function public.kids_steps_done(text, text) to anon, authenticated;

-- 기능 목록에 'steps'(주는 열매 수)를 더한다
do $patch$
declare d text := pg_get_functiondef('public.kids_features()'::regprocedure); a constant text := $a$'booth', true)$a$;
begin
  if position('reward_steps' in d) = 0 then
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'PATCH kids_features'; end if;
    execute replace(d, a, $b$'booth', true, 'steps', public.kids__conf_int('reward_steps', 2, 0, 10))$b$);
  end if;
end $patch$;
