-- 통독 등대 (2026-12-26, 목사님): 2027년 1월 1일부터 필사를 쉬고, 온 교회가 읽는 통독 본문을 아이 눈높이 이야기로 날마다 읽은 뒤 짧은 본문으로 묵상한다.
-- 이야기를 읽고 쉬운 물음에 맞게 답해야 읽은 날로 남고, 그날 묵상은 이야기를 읽어야 쓸 수 있다. 통독이 있는 날의 놀이는 그날 묵상을 마쳐야만 열린다.
-- 통독이 없는 날(주일)에는 묵상도 쉬고, 암송을 연습하면 놀이가 열린다.
create table if not exists public.kids_tongdok (
  day date primary key,
  ref text not null, title text not null, flow text not null default '',
  story jsonb not null check (jsonb_typeof(story) = 'array'),
  lens text not null default '',
  quiz jsonb not null check (jsonb_typeof(quiz->'o') = 'array'),
  updated_at timestamptz not null default now()
);
create table if not exists public.kids_tongdok_reads (
  child_id uuid not null references public.kids_children (id) on delete cascade,
  day date not null references public.kids_tongdok (day) on delete cascade,
  read_at timestamptz not null default now(),
  full_at timestamptz,
  with_who text check (with_who in ('alone', 'family', 'friend')),
  primary key (child_id, day)
);
create index if not exists kids_tongdok_reads_day on public.kids_tongdok_reads (day);
alter table public.kids_tongdok enable row level security;
alter table public.kids_tongdok_reads enable row level security;
revoke all on public.kids_tongdok, public.kids_tongdok_reads from public, anon, authenticated;

-- 통독을 시작한 날. 이날부터 필사를 쉰다
create or replace function public.kids__td_from() returns date language sql immutable set search_path to '' as $$ select date '2027-01-01' $$;
-- 묵상이 있는 날인지: 통독을 시작한 뒤에는 통독이 있는 날만
create or replace function public.kids__qt_ok(p_day date) returns boolean language sql stable set search_path to '' as $$
  select p_day < public.kids__td_from() or exists (select 1 from public.kids_tongdok t where t.day = p_day) $$;
create or replace function public.kids__td_open(p_day date) returns boolean language sql stable set search_path to '' as $$
  select p_day >= public.kids__td_from() and p_day <= public.kids__today() and exists (select 1 from public.kids_tongdok t where t.day = p_day) $$;

create or replace function public.kids__qt_today() returns boolean language sql stable set search_path to '' as $$
  select public.kids__qt_ok(public.kids__today()) and exists (select 1 from public.kids_qt q join public.kids_weeks w on w.week_start = q.week_start
                  where q.day = public.kids__today() and w.is_published) $$;

create or replace function public.kids__qt_streak(p_child uuid) returns integer language plpgsql stable security definer set search_path to '' as $function$
declare v_d date := public.kids__today(); v_n int := 0; v_i int := 0;
begin
  if not exists (select 1 from public.kids_qt_entries where child_id = p_child and day = v_d) then v_d := v_d - 1; end if;
  while v_i < 370 loop
    if exists (select 1 from public.kids_qt_entries where child_id = p_child and day = v_d) then v_n := v_n + 1;
    elsif exists (select 1 from public.kids_qt where day = v_d) and public.kids__qt_ok(v_d) then exit;
    end if;
    v_d := v_d - 1;
    v_i := v_i + 1;
  end loop;
  return v_n;
end $function$;

create or replace function public.kids__cleared_today(p_child uuid) returns boolean language sql stable set search_path to '' as $function$
  select public.kids__play_free()
      or exists (select 1 from public.kids_children t where t.id = p_child and t.teacher_id is not null)
      or exists (select 1 from public.kids_qt_entries q where q.child_id = p_child and q.day = public.kids__today())
      or (not public.kids__td_open(public.kids__today()) and (
            exists (select 1 from public.kids_memory m where m.child_id = p_child and m.verse_id = public.kids__current_verse()
                     and (m.first_done_at at time zone 'Asia/Seoul')::date = public.kids__today())
         or exists (select 1 from public.kids_copy_entries c where c.child_id = p_child
                     and c.week_start = public.kids__week_of(public.kids__today())
                     and (c.created_at at time zone 'Asia/Seoul')::date = public.kids__today())
         or (not public.kids__qt_today() and (
               exists (select 1 from public.kids_memory m where m.child_id = p_child and m.last_practiced_on = public.kids__today())
            or exists (select 1 from public.kids_copy_entries c where c.child_id = p_child
                        and (c.updated_at at time zone 'Asia/Seoul')::date = public.kids__today())))))
$function$;

create or replace function public.kids__rewards() returns jsonb language sql stable security definer set search_path to '' as $function$
  select jsonb_build_object(
    'qt', public.kids__conf_int('reward_qt', 5, 1, 20),
    'memory', public.kids__conf_int('reward_memory', 2, 1, 10),
    'memory_verses', public.kids__conf_int('reward_memory_verses', 3, 1, 20),
    'memory_perfect', public.kids__conf_int('reward_memory_perfect', 2, 0, 10),
    'copy', public.kids__conf_int('reward_copy', 5, 1, 30),
    'photo', greatest(public.kids__conf_int('reward_copy', 5, 1, 30), public.kids__conf_int('reward_photo', 20, 1, 50)),
    'stamp', public.kids__conf_int('reward_stamp', 10, 1, 50),
    'tongdok', public.kids__conf_int('reward_tongdok', 2, 0, 10),
    'tongdok_full', public.kids__conf_int('reward_tongdok_full', 2, 0, 10))
$function$;

-- 필사: 통독을 시작한 뒤에는 새로 쓰지 못한다. 그동안 쓴 글과 이야기는 그대로 볼 수 있다
do $patch$
declare d text; n text;
begin
  d := pg_get_functiondef('public.kids_copy_save(text,date,text,boolean)'::regprocedure);
  n := replace(d, E'begin\n  if not exists (select 1 from public.kids_weeks where week_start = p_week', E'begin\n  if public.kids__today() >= public.kids__td_from() then raise exception ''COPY_CLOSED''; end if;\n  if not exists (select 1 from public.kids_weeks where week_start = p_week');
  if n = d then raise exception 'PATCH copy_save'; end if; execute n;
  d := pg_get_functiondef('public.kids_copy_photo(text,date,text,text)'::regprocedure);
  n := regexp_replace(d, E'\nbegin\n', E'\nbegin\n  if public.kids__today() >= public.kids__td_from() then raise exception ''COPY_CLOSED''; end if;\n');
  if n = d then raise exception 'PATCH copy_photo'; end if; execute n;
  -- 이야기 책장: 통독을 시작한 날이 든 주까지만
  d := pg_get_functiondef('public.kids_copy_week(text,date)'::regprocedure);
  n := replace(d, 'copy_ref <> ''''', 'copy_ref <> '''' and week_start < public.kids__td_from()');
  if n = d then raise exception 'PATCH copy_week'; end if; execute n;
  -- 묵상: 통독이 없는 날의 묵상은 보이지 않고, 통독이 있는 날의 묵상은 이야기를 읽은 뒤에 쓴다
  d := pg_get_functiondef('public.kids_qt_day(text,date)'::regprocedure);
  n := replace(d, 'where w2.is_published', 'where w2.is_published and public.kids__qt_ok(q2.day)');
  n := replace(n, '''theme'', w.theme,', '''theme'', coalesce((select ''통독 '' || t.ref from public.kids_tongdok t where t.day = q.day), w.theme), ''tongdok'', (select jsonb_build_object(''title'', t.title, ''ref'', t.ref, ''read'', exists (select 1 from public.kids_tongdok_reads r where r.child_id = v_id and r.day = q.day)) from public.kids_tongdok t where t.day = q.day),');
  if n = d or n not like '%kids_tongdok_reads%' or n not like '%kids__qt_ok%' then raise exception 'PATCH qt_day'; end if; execute n;
  d := pg_get_functiondef('public.kids_qt_save(text,date,text,text,boolean,text)'::regprocedure);
  n := replace(d, 'where q.day = p_day and w.is_published and q.day <= public.kids__today())', 'where q.day = p_day and w.is_published and q.day <= public.kids__today() and public.kids__qt_ok(q.day))');
  n := replace(n, E'  if char_length(v_answer) < 1 then', E'  if public.kids__td_open(p_day) and not exists (select 1 from public.kids_tongdok_reads r where r.child_id = v_id and r.day = p_day) then raise exception ''NEED_TONGDOK''; end if;\n  if char_length(v_answer) < 1 then');
  if n not like '%NEED_TONGDOK%' or n not like '%kids__qt_ok%' then raise exception 'PATCH qt_save'; end if; execute n;
  -- 오늘 할 일
  d := pg_get_functiondef('public.kids_today(text)'::regprocedure);
  n := replace(d, E'  if found then select * into q from public.kids_qt where day = v_today; end if;\n  if v_qt then',
    E'  if found and public.kids__qt_ok(v_today) then select * into q from public.kids_qt where day = v_today; end if;\n  if v_today >= public.kids__td_from() then w.copy_ref := ''''; end if;\n  if v_td then\n    if not exists (select 1 from public.kids_tongdok_reads r where r.child_id = v_id and r.day = v_today) then v_opens := v_opens || ''["tongdok"]''; end if;\n    if not exists (select 1 from public.kids_qt_entries where child_id = v_id and day = v_today) then v_opens := v_opens || ''["qt"]''; end if;\n  elsif v_qt then');
  n := replace(n, 'v_qt boolean := public.kids__qt_today();', 'v_qt boolean := public.kids__qt_today(); v_td boolean := public.kids__td_open(public.kids__today());');
  n := replace(n, '''theme'', w.theme,', '''theme'', w.theme, ''td_from'', public.kids__td_from(), ''tongdok'', case when v_td then (select jsonb_build_object(''day'', t.day, ''ref'', t.ref, ''title'', t.title, ''done'', r.day is not null, ''full'', r.full_at is not null, ''lit'', (select count(*) from public.kids_tongdok_reads x where x.day = v_today)) from public.kids_tongdok t left join public.kids_tongdok_reads r on r.day = t.day and r.child_id = v_id where t.day = v_today) end,');
  if n not like '%td_from%' or n not like '%v_td then%' or n not like '%v_td boolean%' or n not like '%"tongdok"%' then raise exception 'PATCH today'; end if; execute n;
  -- 선생님 화면: 통독이 없는 날의 옛 묵상은 계획에서 뺀다. 아이마다 통독한 날 수
  d := pg_get_functiondef('public.kids_t_weeks(text)'::regprocedure);
  n := replace(d, 'from public.kids_qt q where q.week_start = w.week_start)', 'from public.kids_qt q where q.week_start = w.week_start and public.kids__qt_ok(q.day))');
  if n = d then raise exception 'PATCH t_weeks'; end if; execute n;
  d := pg_get_functiondef('public.kids_t_overview(text)'::regprocedure);
  n := replace(d, '''copy_count'', (select count(*) from public.kids_copy_entries e where e.child_id = c.id),', '''copy_count'', (select count(*) from public.kids_copy_entries e where e.child_id = c.id), ''td_count'', (select count(*) from public.kids_tongdok_reads e where e.child_id = c.id), ''td_full'', (select count(*) from public.kids_tongdok_reads e where e.child_id = c.id and e.full_at is not null),');
  if n = d then raise exception 'PATCH t_overview'; end if; execute n;
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  n := replace(d, '''career'', true,', '''career'', true, ''tongdok'', true,');
  if n = d then raise exception 'PATCH features'; end if; execute n;
end $patch$;

create or replace function public.kids_tongdok_day(p_token text, p_day date default null) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_today date := public.kids__today(); t public.kids_tongdok; r public.kids_tongdok_reads;
begin
  select * into t from public.kids_tongdok x where x.day <= least(coalesce(p_day, v_today), v_today) and x.day >= public.kids__td_from() order by x.day desc limit 1;
  if not found then
    return jsonb_build_object('td', null, 'next_start', (select min(day) from public.kids_tongdok));
  end if;
  select * into r from public.kids_tongdok_reads x where x.child_id = v_id and x.day = t.day;
  return jsonb_build_object(
    'td', jsonb_build_object('day', t.day, 'ref', t.ref, 'title', t.title, 'flow', t.flow, 'story', t.story, 'lens', t.lens,
            'quiz', jsonb_build_object('q', t.quiz->'q', 'o', t.quiz->'o'), 'is_today', t.day = v_today,
            'qt', exists (select 1 from public.kids_qt q join public.kids_weeks w on w.week_start = q.week_start where q.day = t.day and w.is_published)),
    'prev', (select max(day) from public.kids_tongdok where day < t.day),
    'next', (select min(day) from public.kids_tongdok where day > t.day and day <= v_today),
    'mine', case when r.day is null then null else jsonb_build_object('full', r.full_at is not null, 'who', r.with_who,
            'qt', exists (select 1 from public.kids_qt_entries e where e.child_id = v_id and e.day = t.day)) end,
    'total', (select count(*) from public.kids_tongdok_reads x where x.child_id = v_id),
    'friends', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.village_name, 'avatar', c.avatar, 'me', c.id = v_id, 'full', x.full_at is not null) order by x.read_at)
      from public.kids_tongdok_reads x join public.kids_children c on c.id = x.child_id where x.day = t.day and c.village_name is not null), '[]'::jsonb));
end $function$;

create or replace function public.kids_tongdok_read(p_token text, p_day date, p_answer integer) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_id uuid := public.kids__auth(p_token, 'child'); t public.kids_tongdok; v_gain int := 0; v_fruits int; v_n int;
begin
  if not public.kids__td_open(p_day) then raise exception 'NOT_FOUND'; end if;
  select * into t from public.kids_tongdok where day = p_day;
  if p_answer is distinct from (t.quiz->>'a')::int then return jsonb_build_object('ok', false); end if;
  insert into public.kids_tongdok_reads (child_id, day) values (v_id, p_day) on conflict do nothing;
  get diagnostics v_n = row_count;
  if v_n > 0 then v_gain := (public.kids__rewards()->>'tongdok')::int; end if;
  update public.kids_children set fruits = fruits + v_gain where id = v_id returning fruits into v_fruits;
  return jsonb_build_object('ok', true, 'first', v_n > 0, 'gained', v_gain, 'fruits', v_fruits,
    'lit', (select count(*) from public.kids_tongdok_reads where day = p_day));
end $function$;

-- 성경책으로 그날 본문을 다 읽었을 때 (스스로 적는다)
create or replace function public.kids_tongdok_full(p_token text, p_day date, p_who text) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_gain int := 0; v_fruits int; v_n int;
begin
  if p_who is null or p_who not in ('alone', 'family', 'friend') then raise exception 'NOT_FOUND'; end if;
  if not exists (select 1 from public.kids_tongdok_reads where child_id = v_id and day = p_day) then raise exception 'NEED_TONGDOK'; end if;
  update public.kids_tongdok_reads set full_at = now(), with_who = p_who where child_id = v_id and day = p_day and full_at is null;
  get diagnostics v_n = row_count;
  if v_n > 0 then v_gain := (public.kids__rewards()->>'tongdok_full')::int; end if;
  update public.kids_children set fruits = fruits + v_gain where id = v_id returning fruits into v_fruits;
  return jsonb_build_object('gained', v_gain, 'fruits', v_fruits);
end $function$;

create or replace function public.kids_t_tongdok(p_token text) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  return jsonb_build_object('from', public.kids__td_from(), 'today', public.kids__today(), 'days', coalesce((select jsonb_agg(jsonb_build_object(
      'day', t.day, 'ref', t.ref, 'title', t.title, 'flow', t.flow, 'story', t.story, 'lens', t.lens, 'quiz', t.quiz,
      'reads', (select count(*) from public.kids_tongdok_reads r where r.day = t.day),
      'fulls', (select count(*) from public.kids_tongdok_reads r where r.day = t.day and r.full_at is not null)) order by t.day)
    from public.kids_tongdok t), '[]'::jsonb));
end $function$;

create or replace function public.kids_t_tongdok_save(p_token text, p_day date, p_title text, p_flow text, p_story jsonb, p_lens text) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  if p_story is null or jsonb_typeof(p_story) <> 'array' or jsonb_array_length(p_story) not between 1 and 12
     or exists (select 1 from jsonb_array_elements(p_story) e where jsonb_typeof(e) <> 'string' or char_length(e #>> '{}') not between 1 and 900) then
    raise exception 'BAD_PASSAGE';
  end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 1 and 40 or char_length(coalesce(p_flow, '')) > 300 or char_length(coalesce(p_lens, '')) > 600 then raise exception 'TOO_LONG'; end if;
  update public.kids_tongdok set title = btrim(p_title), flow = btrim(coalesce(p_flow, '')), story = p_story, lens = btrim(coalesce(p_lens, '')), updated_at = now() where day = p_day;
  if not found then raise exception 'NOT_FOUND'; end if;
  return public.kids_t_tongdok(p_token);
end $function$;

create or replace function public.kids_t_set_tongdok_rewards(p_token text, p_tongdok integer default null, p_full integer default null) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  if (p_tongdok is not null and p_tongdok not between 0 and 10) or (p_full is not null and p_full not between 0 and 10) then raise exception 'BAD_REWARD'; end if;
  insert into public.kids_config (key, value) select k, v::text from (values ('reward_tongdok', p_tongdok), ('reward_tongdok_full', p_full)) s(k, v) where v is not null
  on conflict (key) do update set value = excluded.value;
  return public.kids_t_village(p_token);
end $function$;

revoke all on function public.kids__td_from(), public.kids__qt_ok(date), public.kids__td_open(date) from public, anon, authenticated;
revoke all on function public.kids_tongdok_day(text, date), public.kids_tongdok_read(text, date, integer), public.kids_tongdok_full(text, date, text),
  public.kids_t_tongdok(text), public.kids_t_tongdok_save(text, date, text, text, jsonb, text), public.kids_t_set_tongdok_rewards(text, integer, integer) from public;
grant execute on function public.kids_tongdok_day(text, date), public.kids_tongdok_read(text, date, integer), public.kids_tongdok_full(text, date, text),
  public.kids_t_tongdok(text), public.kids_t_tongdok_save(text, date, text, text, jsonb, text), public.kids_t_set_tongdok_rewards(text, integer, integer) to anon, authenticated;

-- 원고(tools/tongdok/2027-01.json 꼴)를 통독 이야기와 그날의 묵상으로 넣는다. 달마다 새 원고를 깃허브에서 받아 이 함수로 넣는다
create or replace function public.kids__td_load(p jsonb) returns integer language plpgsql set search_path to '' as $function$
declare v_n int;
begin
  insert into public.kids_weeks (week_start, theme, copy_ref, copy_intro, copy_passage, is_published)
  select distinct public.kids__week_of((x->>'day')::date), '', '', '', '[]'::jsonb, true from jsonb_array_elements(p) x on conflict (week_start) do nothing;
  insert into public.kids_tongdok (day, ref, title, flow, story, lens, quiz)
  select (x->>'day')::date, x->>'ref', x->>'title', x->>'flow', x->'story', x->>'lens', x->'quiz' from jsonb_array_elements(p) x
  on conflict (day) do update set ref = excluded.ref, title = excluded.title, flow = excluded.flow, story = excluded.story, lens = excluded.lens, quiz = excluded.quiz, updated_at = now();
  get diagnostics v_n = row_count;
  insert into public.kids_qt (day, week_start, title, ref, passage, questions, prayer, action, note)
  select (x->>'day')::date, public.kids__week_of((x->>'day')::date), x->'qt'->>'title', x->'qt'->>'ref', public.kids__check_passage(x->'qt'->'verses'), x->'qt'->'questions', x->'qt'->>'prayer', x->'qt'->>'action', x->'qt'->>'note'
    from jsonb_array_elements(p) x
  on conflict (day) do update set title = excluded.title, ref = excluded.ref, passage = excluded.passage, questions = excluded.questions, prayer = excluded.prayer, action = excluded.action, note = excluded.note;
  return v_n;
end $function$;
revoke all on function public.kids__td_load(jsonb) from public, anon, authenticated;

-- 1월의 주 제목을 통독에 맞추고 필사는 비운다 (창세기 이야기 10~13편 원고는 깃허브 js/plan-data.js의 2026년 12월 26일 앞 판에 있다)
update public.kids_weeks w set theme = t.theme, copy_ref = '', copy_intro = '', copy_passage = '[]'::jsonb, updated_at = now()
  from (values (date '2027-01-03', '섬기러 오신 왕'), ('2027-01-10', '십자가에서 왕이 되신 예수님'), ('2027-01-17', '세상의 빛, 선한 목자'), ('2027-01-24', '끝까지 사랑하신 예수님')) t(week, theme)
 where w.week_start = t.week;
