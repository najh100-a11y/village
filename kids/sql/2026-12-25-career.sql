-- 진숲 어린이 마을 — 진숲 직업학교 (2026-12-25)
-- 목사님: "직업학교를 다녀서 직업을 가지는 코스가 생기고, 그러면 좋겠다는 생각도 드네" → 제안을 드리고 "그래"
-- 1) kids_careers: 아이마다 지금 직업(job), 자격증(certs), 다니는 과정(course, step). 직업 이름은 일터 회사 통장 이름과 같다 (wood, power, car, build, ship, bake, oil)
-- 2) 입학: 수업료 열매 10개. 마을 살림 통장으로 들어간다. 수업은 하루 하나씩 세 번(배우기, 실습, 시험). 주일에는 쉰다. 셋째 수업을 마치면 자격증을 받고, 직업이 없었으면 그 직업을 갖는다
-- 3) 자기 직업의 회사 일을 하면 자격 수당 열매 1개를 더 받는다(마을 살림이 낸다). 직업마다 같다. 자격증이 없어도 일은 지금처럼 한다
-- 4) 자격증을 딴 뒤 그 회사 일을 한 번 할 때마다 경력이 1씩 는다. 8번이면 숙련공, 25번이면 장인
-- 5) 직업을 가진 아이가 자기 회사에서 할 수 있는 일이 하나도 없으면 월요일부터 토요일까지 아침 6시에 하나 생긴다
-- 6) 직업 그림과 작업복은 아바타(avatar의 job, work)에 담아 친구 화면에도 보인다. 서버가 정하므로 옷장에서 거짓으로 넣을 수 없다
-- 지우는 문장이 없다.

create table if not exists public.kids_careers (
  child_id uuid primary key references public.kids_children(id) on delete cascade,
  job text check (job in ('wood', 'power', 'car', 'build', 'ship', 'bake', 'oil')),
  certs jsonb not null default '{}'::jsonb, -- { "wood": { "at": "2026-12-28", "n": 3 } }
  course text check (course in ('wood', 'power', 'car', 'build', 'ship', 'bake', 'oil')),
  step smallint not null default 0 check (step between 0 and 2), -- 마친 수업 수
  step_on date, -- 마지막 수업을 들은 날
  set_on date, -- 직업을 바꾼 날 (하루 한 번)
  created_at timestamptz not null default now()
);
alter table public.kids_careers enable row level security;
revoke all on public.kids_careers from anon, authenticated;

create or replace function public.kids__career_conf()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('on', public.kids__conf_int('career_on', 1, 0, 1) = 1, 'fee', public.kids__conf_int('career_fee', 10, 0, 50), 'bonus', public.kids__conf_int('career_bonus', 1, 0, 3), 'levels', jsonb_build_array(8, 25))
$$;
create or replace function public.kids__career_jobs()
returns text[] language sql immutable set search_path = '' as $$ select array['wood', 'power', 'car', 'build', 'ship', 'bake', 'oil'] $$;

create or replace function public.kids__career_bonus(p_child uuid, p_acc text)
returns integer language sql stable security definer set search_path = '' as $$
  select coalesce((select case when (c->>'on')::boolean and k.job = p_acc then (c->>'bonus')::int else 0 end from public.kids_careers k, public.kids__career_conf() c where k.child_id = p_child), 0)
$$;

-- 일터 창에 함께 주는 것: 내 직업과 자격 수당
create or replace function public.kids__career_mini(p_child uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('job', k.job, 'bonus', case when (c->>'on')::boolean then (c->>'bonus')::int else 0 end) from public.kids_careers k, public.kids__career_conf() c where k.child_id = p_child and k.job is not null), '{}'::jsonb)
$$;

-- 일 한 단계를 마쳤을 때 경력을 센다 (자격증이 있는 회사 일만)
create or replace function public.kids__career_work(p_child uuid, p_acc text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare k public.kids_careers; L jsonb := public.kids__career_conf()->'levels'; n int;
begin
  select * into k from public.kids_careers where child_id = p_child for update;
  if not found or not (k.certs ? p_acc) then return '{}'::jsonb; end if;
  n := coalesce((k.certs->p_acc->>'n')::int, 0) + 1;
  update public.kids_careers set certs = jsonb_set(certs, array[p_acc, 'n'], to_jsonb(n)) where child_id = p_child;
  return jsonb_build_object('acc', p_acc, 'n', n, 'up', n in ((L->>0)::int, (L->>1)::int));
end $$;

create or replace function public.kids__career_json(p_me uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare k public.kids_careers; v_today date := public.kids__today();
begin
  select * into k from public.kids_careers where child_id = p_me;
  return jsonb_build_object('conf', public.kids__career_conf(), 'now', public.kids__now_ms(), 'sunday', extract(dow from v_today) = 0,
    'fruits', (select fruits from public.kids_children where id = p_me), 'work', (select coalesce(avatar->>'work', '0') = '1' from public.kids_children where id = p_me),
    'job', k.job, 'certs', coalesce(k.certs, '{}'::jsonb), 'course', k.course, 'step', coalesce(k.step, 0), 'today', k.course is not null and k.step_on is not distinct from v_today, 'set_today', k.set_on is not distinct from v_today,
    'folks', (select coalesce(jsonb_agg(jsonb_build_object('name', c.village_name, 'job', x.job) order by c.village_name), '[]'::jsonb) from public.kids_careers x join public.kids_children c on c.id = x.child_id where x.job is not null and x.child_id <> p_me and c.village_name is not null));
end $$;

create or replace function public.kids__career_avatar(p_child uuid, p_job text, p_work boolean)
returns void language sql security definer set search_path = '' as $$
  update public.kids_children set avatar = (avatar - 'job' - 'work') || case when p_job is null then '{}'::jsonb else jsonb_build_object('job', p_job) || case when p_work then '{"work": 1}'::jsonb else '{}'::jsonb end end where id = p_child and avatar is not null
$$;

create or replace function public.kids_career(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin return public.kids__career_json(public.kids__auth(p_token, 'child')); end $$;

create or replace function public.kids_career_join(p_token text, p_job text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__career_conf(); k public.kids_careers; v_fee int := (c->>'fee')::int; v_today date := public.kids__today();
begin
  if not (c->>'on')::boolean then raise exception 'CAREER_OFF'; end if;
  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;
  if p_job is null or not (p_job = any(public.kids__career_jobs())) then raise exception 'BAD_ITEM'; end if;
  insert into public.kids_careers (child_id) values (v_id) on conflict (child_id) do nothing;
  select * into k from public.kids_careers where child_id = v_id for update;
  if k.course is not null then raise exception 'COURSE_ON'; end if;
  if k.certs ? p_job then raise exception 'HAVE_CERT'; end if;
  update public.kids_children set fruits = fruits - v_fee where id = v_id and fruits >= v_fee;
  if not found then raise exception 'NO_FRUIT'; end if;
  if v_fee > 0 then perform public.kids__book('village', v_today, 'school', v_fee, 1, p_job, v_id); end if;
  update public.kids_careers set course = p_job, step = 0, step_on = null where child_id = v_id;
  return public.kids__career_json(v_id);
end $$;

create or replace function public.kids_career_lesson(p_token text, p_step integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); k public.kids_careers; v_today date := public.kids__today(); v_new boolean := false; v_course text;
begin
  if not (public.kids__career_conf()->>'on')::boolean then raise exception 'CAREER_OFF'; end if;
  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;
  select * into k from public.kids_careers where child_id = v_id for update;
  if not found or k.course is null then raise exception 'NO_COURSE'; end if;
  if k.step_on is not distinct from v_today then raise exception 'LESSON_DAY'; end if;
  if p_step is distinct from k.step + 1 then raise exception 'COURSE_STEP'; end if;
  v_course := k.course;
  if p_step < 3 then
    update public.kids_careers set step = p_step, step_on = v_today where child_id = v_id;
    return public.kids__career_json(v_id) || jsonb_build_object('learned', p_step);
  end if;
  v_new := k.job is null;
  update public.kids_careers set certs = certs || jsonb_build_object(v_course, jsonb_build_object('at', v_today, 'n', 0)), course = null, step = 0, step_on = null, job = coalesce(job, v_course) where child_id = v_id;
  if v_new then perform public.kids__career_avatar(v_id, v_course, true); end if;
  return public.kids__career_json(v_id) || jsonb_build_object('learned', 3, 'cert', v_course, 'hired', v_new, 'avatar', (select avatar from public.kids_children where id = v_id));
end $$;

create or replace function public.kids_career_set(p_token text, p_job text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); k public.kids_careers; v_today date := public.kids__today();
begin
  if not (public.kids__career_conf()->>'on')::boolean then raise exception 'CAREER_OFF'; end if;
  select * into k from public.kids_careers where child_id = v_id for update;
  if not found or p_job is null or not (k.certs ? p_job) then raise exception 'NEED_CERT'; end if;
  if k.job is distinct from p_job then
    if k.set_on is not distinct from v_today then raise exception 'CAREER_DAY'; end if;
    update public.kids_careers set job = p_job, set_on = v_today where child_id = v_id;
    perform public.kids__career_avatar(v_id, p_job, (select coalesce(avatar->>'work', '0') = '1' from public.kids_children where id = v_id));
  end if;
  return public.kids__career_json(v_id) || jsonb_build_object('avatar', (select avatar from public.kids_children where id = v_id));
end $$;

create or replace function public.kids_career_wear(p_token text, p_on boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_job text := (select job from public.kids_careers where child_id = v_id);
begin
  if v_job is null then raise exception 'NEED_CERT'; end if;
  perform public.kids__career_avatar(v_id, v_job, coalesce(p_on, false));
  return public.kids__career_json(v_id) || jsonb_build_object('avatar', (select avatar from public.kids_children where id = v_id));
end $$;

-- 직업을 가진 아이가 할 일이 없는 회사에 하나 만든다 (kids__works_tick이 월~토 아침 6시에 부른다)
create or replace function public.kids__career_supply(p_at timestamptz)
returns integer language plpgsql security definer set search_path = '' as $$
declare a text; n int := 0; d text := public.kids__kst_day(p_at)::text;
begin
  if not (public.kids__career_conf()->>'on')::boolean then return 0; end if;
  -- 자기가 할 수 있는 일(아직 내 단계를 하지 않은 일)이 하나도 없는 아이가 있는 회사만. 쌓이지 않게 한 회사에 열린 일 넷까지
  for a in select distinct k.job from public.kids_careers k where k.job is not null
      and not exists (select 1 from public.kids_breaks b where b.account = k.job and b.done_at is null and not exists (select 1 from public.kids_break_steps s where s.break_id = b.id and s.child_id = k.child_id)) order by 1 loop
    continue when (select count(*) from public.kids_breaks where account = a and done_at is null) >= 4;
    case a
      when 'wood' then perform public.kids__works_pick('repair', 'cr-wood' || d, 'old', p_at);
      when 'power' then perform public.kids__works_pick('panel', 'cr-power' || d, 'dust', p_at);
      when 'build' then perform public.kids__works_pick('road', 'cr-build' || d, 'old', p_at);
      when 'ship' then perform public.kids__works_pick('hull', 'cr-ship' || d, 'barnacle', p_at);
      when 'oil' then perform public.kids__works_pick('oil', 'cr-oil' || d, 'crude', p_at);
      when 'car' then perform public.kids__export_make(p_at, 'cr-car' || d, 'car');
      when 'bake' then perform public.kids__export_make(p_at, 'cr-bread' || d, 'bread');
    end case;
    n := n + 1;
  end loop;
  return n;
end $$;

-- 선생님
create or replace function public.kids_t_career(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  return jsonb_build_object('conf', public.kids__career_conf(), 'kids', (select coalesce(jsonb_agg(jsonb_build_object('name', c.village_name, 'job', k.job, 'certs', k.certs, 'course', k.course, 'step', k.step) order by c.village_name), '[]'::jsonb)
    from public.kids_careers k join public.kids_children c on c.id = k.child_id where k.course is not null or k.certs <> '{}'::jsonb));
end $$;
create or replace function public.kids_t_career_set(p_token text, p_on integer default null, p_fee integer default null, p_bonus integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  if (p_on is not null and p_on not between 0 and 1) or (p_fee is not null and p_fee not between 0 and 50) or (p_bonus is not null and p_bonus not between 0 and 3) then raise exception 'BAD_WORKS'; end if;
  insert into public.kids_config (key, value) select k, v::text from (values ('career_on', p_on), ('career_fee', p_fee), ('career_bonus', p_bonus)) x(k, v) where v is not null
    on conflict (key) do update set value = excluded.value;
  return public.kids_t_career(p_token);
end $$;

-- 있던 함수와 검사에 덧붙이기 (다른 작업이 고쳤어도 그 자리에만 끼워 넣는다. 자리를 못 찾으면 멈춘다)
do $$
declare d text; r record; n int;
begin
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_ledger_kind_check' and conrelid = 'public.kids_ledger'::regclass;
  if d not like '%''school''%' then
    execute 'alter table public.kids_ledger drop constraint kids_ledger_kind_check, add constraint kids_ledger_kind_check ' || replace(d, '''div''::text', '''div''::text, ''school''::text');
  end if;
  for r in select * from (values
    ('public.kids_job_done(text, bigint, integer)', 'v_today date := public.kids__today(); v_wage int;', 'v_today date := public.kids__today(); v_wage int; v_bonus int := 0; v_career jsonb;', 'v_bonus int'),
    ('public.kids_job_done(text, bigint, integer)', 'v_wage := (c->>''wage'')::int;', 'v_wage := (c->>''wage'')::int; v_bonus := public.kids__career_bonus(v_id, b.account); -- 자기 직업의 일이면 자격 수당', 'kids__career_bonus'),
    ('public.kids_job_done(text, bigint, integer)', 'values (b.id, b.step, v_id, v_wage);', 'values (b.id, b.step, v_id, v_wage + v_bonus);', 'v_id, v_wage + v_bonus)'),
    ('public.kids_job_done(text, bigint, integer)', 'set fruits = fruits + v_wage where', 'set fruits = fruits + v_wage + v_bonus where', 'fruits + v_wage + v_bonus'),
    ('public.kids_job_done(text, bigint, integer)', 'perform public.kids__book(b.account, v_today, ''wage'', -v_wage, null, b.spot, v_id);', E'perform public.kids__book(b.account, v_today, ''wage'', -v_wage, null, b.spot, v_id);\n  if v_bonus > 0 then perform public.kids__book(''village'', v_today, ''wage'', -v_bonus, null, ''career'', v_id); end if;\n  v_career := public.kids__career_mini(v_id) || public.kids__career_work(v_id, b.account);', 'kids__career_work'),
    ('public.kids_job_done(text, bigint, integer)', '''wage'', v_wage,', '''wage'', v_wage + v_bonus, ''bonus'', v_bonus, ''career'', v_career,', '''career'', v_career'),
    ('public.kids_works(text)', 'return public.kids__works_json(v_id);', 'return public.kids__works_json(v_id) || jsonb_build_object(''career'', public.kids__career_mini(v_id));', 'kids__career_mini'),
    ('public.kids__works_tick()', 'perform public.kids__export_expire(h);', E'if v_hr = 6 and v_dow <> 0 then perform public.kids__career_supply(h); end if; -- 직업학교\n    perform public.kids__export_expire(h);', 'kids__career_supply'),
    ('public.kids_save_avatar(text, jsonb, text)', 'update public.kids_children set avatar = p_avatar, village_name = v_name where id = v_id;', E'update public.kids_children set avatar = p_avatar, village_name = v_name where id = v_id;\n  perform public.kids__career_avatar(v_id, (select job from public.kids_careers where child_id = v_id), p_avatar->>''work'' = ''1''); -- 직업은 서버가 정한다', 'kids__career_avatar'),
    ('public.kids_features()', '''store'', true,', '''store'', true, ''career'', true,', '''career''')
  ) x(f, a, b, mark) loop
    d := pg_get_functiondef(r.f::regprocedure);
    if position(r.mark in d) > 0 then continue; end if;
    n := (length(d) - length(replace(d, r.a, ''))) / length(r.a);
    if n <> 1 then raise exception 'PATCH % % %', r.f, r.mark, n; end if;
    execute replace(d, r.a, r.b);
  end loop;
end $$;

revoke all on function public.kids__career_conf(), public.kids__career_jobs(), public.kids__career_bonus(uuid, text), public.kids__career_mini(uuid), public.kids__career_work(uuid, text), public.kids__career_json(uuid), public.kids__career_avatar(uuid, text, boolean), public.kids__career_supply(timestamptz) from public, anon, authenticated;
