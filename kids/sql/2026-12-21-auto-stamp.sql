-- 진숲 어린이 마을 — 암송 도장 저절로 찍기 (2026-12-21)
-- 목사님: "도장 찍는 것도 네가 알아서 찍어줄래? 일단 암송 3번 연습하거나 90점 이상 넘으면 도장을 찍어줘".
-- 1) 같은 말씀을 세 번 연습했거나(연습 수 3 이상) 연습 점수가 90점 이상이면(가장 좋은 점수 90 이상),
--    연습을 마칠 때 서버(kids_practice)가 빨간 도장을 찍고 선생님 도장과 같은 열매(kids__rewards의 stamp)를 준다.
--    점수는 아이 화면이 셈한다: 100점에서 다시 고를 때마다 5점씩 빼므로 90점 이상은 두 번까지 다시 고른 것이다.
-- 2) kids_memory.pass_auto: 저절로 찍힌 도장 표시 (선생님 화면과 아이 화면 알림 글이 다르다).
--    kids_memory.pass_hold: 선생님이 지운 도장은 저절로 다시 찍지 않는다. 선생님이 다시 찍으면 풀린다.
-- 3) 선생님 도장(kids_t_set_pass)은 그대로 쓴다. 선생님이 찍은 도장은 pass_auto false.
-- 4) 아이 도장판(kids_verses)과 선생님 화면(kids_t_overview)에 'auto'를 더한다 (kids_t_overview는 한 줄만 바꾼다).
-- 지우는 문장이 없다.

alter table public.kids_memory add column if not exists pass_auto boolean not null default false;
alter table public.kids_memory add column if not exists pass_hold boolean not null default false;

create or replace function public.kids_practice(p_token text, p_verse_id uuid, p_score integer)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_today date := public.kids__today();
        v_prev date; v_pprev date; v_gain int := 0; v_bonus int := 0; v_fruits int; v_capped boolean := false;
        v_score int := greatest(0, least(100, coalesce(p_score, 0))); r jsonb := public.kids__rewards();
        v_cnt int; v_best int; v_passed timestamptz; v_hold boolean; v_stamped boolean := false; v_stamp int := 0;
begin
  if not exists (select 1 from public.kids_verses where id = p_verse_id and is_published) then
    raise exception 'NOT_FOUND';
  end if;
  perform pg_advisory_xact_lock(hashtext('kids_mem:' || v_id::text));
  select last_practiced_on, last_perfect_on into v_prev, v_pprev from public.kids_memory where child_id = v_id and verse_id = p_verse_id;
  if v_prev is distinct from v_today then
    if (select count(*) from public.kids_memory where child_id = v_id and verse_id <> p_verse_id and last_practiced_on = v_today)
       < (r->>'memory_verses')::int then
      v_gain := (r->>'memory')::int;
    else
      v_capped := true;
    end if;
  end if;
  if v_score = 100 and (r->>'memory_perfect')::int > 0 and v_pprev is distinct from v_today
     and (select count(*) from public.kids_memory where child_id = v_id and verse_id <> p_verse_id and last_perfect_on = v_today)
       < (r->>'memory_verses')::int then
    v_bonus := (r->>'memory_perfect')::int;
  end if;
  insert into public.kids_memory as m (child_id, verse_id, practice_count, best_score, last_practiced_on, first_done_at, last_perfect_on)
  values (v_id, p_verse_id, 1, v_score, v_today, now(), case when v_bonus > 0 then v_today end)
  on conflict (child_id, verse_id) do update set
    practice_count = m.practice_count + 1,
    best_score = greatest(m.best_score, excluded.best_score),
    last_practiced_on = excluded.last_practiced_on,
    first_done_at = coalesce(m.first_done_at, excluded.first_done_at),
    last_perfect_on = coalesce(excluded.last_perfect_on, m.last_perfect_on)
  returning m.practice_count, m.best_score, m.passed_at, m.pass_hold into v_cnt, v_best, v_passed, v_hold;
  -- 도장 저절로 찍기 (2026-12-21): 세 번 연습했거나 90점 이상이고, 아직 도장이 없고, 선생님이 지운 도장이 아니면
  if v_passed is null and not v_hold and (v_cnt >= 3 or v_best >= 90) then
    v_stamp := greatest(0, coalesce((r->>'stamp')::int, 10));
    update public.kids_memory set passed_at = now(), passed_by = null, pass_fruits = v_stamp, pass_auto = true
     where child_id = v_id and verse_id = p_verse_id;
    v_stamped := true;
  end if;
  update public.kids_children set fruits = fruits + v_gain + v_bonus + v_stamp where id = v_id returning fruits into v_fruits;
  return jsonb_build_object('gained', v_gain + v_bonus, 'base', v_gain, 'bonus', v_bonus, 'perfect', v_score = 100,
    'fruits', v_fruits, 'capped', v_capped, 'verses', (r->>'memory_verses')::int,
    'stamped', v_stamped, 'stamp', v_stamp, 'count', v_cnt, 'best', v_best);
end $function$;

create or replace function public.kids_t_set_pass(p_token text, p_child_id uuid, p_verse_id uuid, p_passed boolean)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); v_prev timestamptz; v_paid int; v_fruits int; v_n int := 0;
begin
  if not exists (select 1 from public.kids_children where id = p_child_id)
     or not exists (select 1 from public.kids_verses where id = p_verse_id) then
    raise exception 'NOT_FOUND';
  end if;
  select passed_at, pass_fruits into v_prev, v_paid from public.kids_memory where child_id = p_child_id and verse_id = p_verse_id;
  if p_passed and v_prev is null then
    v_n := (public.kids__rewards()->>'stamp')::int;
    insert into public.kids_memory as m (child_id, verse_id, passed_at, passed_by, pass_fruits, pass_auto, pass_hold)
    values (p_child_id, p_verse_id, now(), v_tid, v_n, false, false)
    on conflict (child_id, verse_id) do update set passed_at = excluded.passed_at, passed_by = excluded.passed_by,
      pass_fruits = excluded.pass_fruits, pass_auto = false, pass_hold = false;
    update public.kids_children set fruits = fruits + v_n where id = p_child_id;
  elsif not p_passed and v_prev is not null then
    v_n := coalesce(v_paid, 10);
    -- 선생님이 지운 도장은 연습해도 저절로 다시 찍지 않는다 (2026-12-21)
    update public.kids_memory set passed_at = null, passed_by = null, pass_fruits = null, pass_auto = false, pass_hold = true
     where child_id = p_child_id and verse_id = p_verse_id;
    update public.kids_children set fruits = greatest(0, fruits - v_n) where id = p_child_id;
  end if;
  select fruits into v_fruits from public.kids_children where id = p_child_id;
  return jsonb_build_object('ok', true, 'fruits', v_fruits, 'stamp', v_n);
end $function$;

create or replace function public.kids_verses(p_token text)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_today date := public.kids__today();
        v_cur uuid := public.kids__current_verse();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', v.id, 'ref', v.ref, 'body', v.body, 'version', v.version, 'is_current', v.id is not distinct from v_cur,
      'practice_count', coalesce(m.practice_count, 0), 'best_score', coalesce(m.best_score, 0),
      'practiced_today', coalesce(m.last_practiced_on = v_today, false),
      'passed', coalesce(m.passed_at is not null, false),
      'auto', coalesce(m.passed_at is not null and m.pass_auto, false),
      'stamp_fruits', case when m.passed_at is not null then coalesce(m.pass_fruits, 10) end
    ) order by v.sort_order, v.created_at)
    from public.kids_verses v
    left join public.kids_memory m on m.verse_id = v.id and m.child_id = v_id
    where v.is_published), '[]'::jsonb);
end $function$;

do $patch$
declare d text := pg_get_functiondef('public.kids_t_overview(text)'::regprocedure);
        a constant text := $a$'passed', m.passed_at is not null, 'last_practiced_on'$a$;
begin
  if position('pass_auto' in d) = 0 then
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'PATCH kids_t_overview'; end if;
    execute replace(d, a, $b$'passed', m.passed_at is not null, 'auto', m.passed_at is not null and m.pass_auto, 'last_practiced_on'$b$);
  end if;
end $patch$;

-- 5) 지난 기록 (목사님 결정: '지금 모두 찍기'): 이미 세 번 연습했거나 90점 이상인데 도장이 없는 말씀에 지금 도장을 찍고
--    도장마다 열매를 준다. 선생님 주민은 뺀다. 한 번만 하도록 kids_config 'auto_stamp_backfill_2026_12_21'에 남긴다.
--    아이가 마을에 들어오면 도장판을 읽을 때 '열심히 연습해서 … 빨간 도장이 찍혔어요!' 알림이 뜬다(js/app.js checkStamps).
do $retro$
declare v_stamp int := greatest(0, coalesce((public.kids__rewards()->>'stamp')::int, 10)); v_rows int; v_kids int;
begin
  if exists (select 1 from public.kids_config where key = 'auto_stamp_backfill_2026_12_21') then return; end if;
  with t as (
    update public.kids_memory m set passed_at = now(), passed_by = null, pass_fruits = v_stamp, pass_auto = true
      from public.kids_verses v, public.kids_children c
     where v.id = m.verse_id and v.is_published and c.id = m.child_id and c.teacher_id is null
       and m.passed_at is null and not m.pass_hold and (m.practice_count >= 3 or m.best_score >= 90)
    returning m.child_id),
  s as (select child_id, count(*)::int as n from t group by child_id),
  u as (update public.kids_children c set fruits = c.fruits + s.n * v_stamp from s where c.id = s.child_id returning s.n)
  select coalesce(sum(n), 0), count(*) into v_rows, v_kids from u;
  insert into public.kids_config (key, value) values ('auto_stamp_backfill_2026_12_21',
    to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM-DD HH24:MI') || ' 도장 ' || v_rows || '개, 아이 ' || v_kids || '명, 도장마다 열매 ' || v_stamp || '개');
end $retro$;
