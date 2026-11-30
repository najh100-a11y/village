-- 진숲 어린이 마을: 필사 공책 사진 열매 20개, 암송 100점 보너스
-- 1) 공책 사진 열매의 처음 값을 15개에서 20개로 올린다. 공책 사진을 올리면 그 주 필사 열매가 모두 20개가 된다
--    (처음 올리면 20개, 따라 쓰기나 공책 체크로 5개를 이미 받았으면 15개를 더 준다. 한 주에 한 번은 그대로).
--    선생님이 '말씀 활동 열매'에서 값을 고르면(kids_config의 reward_photo) 그 값을 쓴다. 2026-11-30 서버에는 고른 값이 없었다.
--    이번 주에 사진을 이미 올려 15개를 받은 아이는 더 받지 않는다(받은 열매 기록은 바꾸지 않는다).
-- 2) 암송 외우기 연습을 한 번도 틀리지 않고 마치면(100점) 열매를 더 준다. 처음 값 2개.
--    구절마다 하루 한 번, 하루에 열매를 받는 구절 수(reward_memory_verses, 처음 3구절)까지.
--    연습 열매(구절마다 하루 한 번)와 따로 센다. 그날 그 구절의 연습 열매를 이미 받았어도 그날 처음 100점을 받으면 준다.
--    값은 kids_config의 reward_memory_perfect(0~10, 0이면 주지 않는다). 선생님 화면 '말씀 활동 열매'에서 바꾼다.
--    보너스를 준 날은 kids_memory.last_perfect_on에 적는다.
--    kids_practice는 gained(연습 열매와 보너스를 더한 값, 예전 화면도 이 값을 보여 준다), base, bonus, perfect를 돌려준다.
-- 다시 실행해도 된다.

alter table public.kids_memory add column if not exists last_perfect_on date;

-- 지금 말씀 활동 열매 (사진 열매는 필사 열매보다 작지 않게)
create or replace function public.kids__rewards()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'qt', public.kids__conf_int('reward_qt', 5, 1, 20),
    'memory', public.kids__conf_int('reward_memory', 2, 1, 10),
    'memory_verses', public.kids__conf_int('reward_memory_verses', 3, 1, 20),
    'memory_perfect', public.kids__conf_int('reward_memory_perfect', 2, 0, 10),
    'copy', public.kids__conf_int('reward_copy', 5, 1, 30),
    'photo', greatest(public.kids__conf_int('reward_copy', 5, 1, 30), public.kids__conf_int('reward_photo', 20, 1, 50)),
    'stamp', public.kids__conf_int('reward_stamp', 10, 1, 50))
$$;
revoke all on function public.kids__rewards() from public, anon, authenticated;

-- 암송 연습: 구절마다 하루 한 번, 하루에 정해진 구절 수까지 열매 (capped: 오늘 받을 수 있는 구절을 다 채웠다)
-- 100점이면 보너스: 구절마다 하루 한 번, 하루에 정해진 구절 수까지
create or replace function public.kids_practice(p_token text, p_verse_id uuid, p_score integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_today date := public.kids__today();
        v_prev date; v_pprev date; v_gain int := 0; v_bonus int := 0; v_fruits int; v_capped boolean := false;
        v_score int := greatest(0, least(100, coalesce(p_score, 0))); r jsonb := public.kids__rewards();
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
    last_perfect_on = coalesce(excluded.last_perfect_on, m.last_perfect_on);
  update public.kids_children set fruits = fruits + v_gain + v_bonus where id = v_id returning fruits into v_fruits;
  return jsonb_build_object('gained', v_gain + v_bonus, 'base', v_gain, 'bonus', v_bonus, 'perfect', v_score = 100,
    'fruits', v_fruits, 'capped', v_capped, 'verses', (r->>'memory_verses')::int);
end $$;

-- 선생님: 말씀 활동 열매 바꾸기 (100점 보너스 p_memory_perfect를 더했다. 빈 값은 그대로 둔다)
drop function if exists public.kids_t_set_rewards(text, int, int, int, int, int, int);
create or replace function public.kids_t_set_rewards(p_token text, p_qt integer default null, p_memory integer default null,
  p_memory_verses integer default null, p_copy integer default null, p_photo integer default null, p_stamp integer default null,
  p_memory_perfect integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); r jsonb := public.kids__rewards();
        v_copy int := coalesce(p_copy, (r->>'copy')::int); v_photo int := coalesce(p_photo, (r->>'photo')::int);
begin
  if (p_qt is not null and p_qt not between 1 and 20) or (p_memory is not null and p_memory not between 1 and 10)
     or (p_memory_verses is not null and p_memory_verses not between 1 and 20) or (p_copy is not null and p_copy not between 1 and 30)
     or (p_photo is not null and p_photo not between 1 and 50) or (p_stamp is not null and p_stamp not between 1 and 50)
     or (p_memory_perfect is not null and p_memory_perfect not between 0 and 10)
     or v_photo < v_copy then
    raise exception 'BAD_REWARD';
  end if;
  insert into public.kids_config (key, value)
  select k, v::text from (values ('reward_qt', p_qt), ('reward_memory', p_memory), ('reward_memory_verses', p_memory_verses),
                                 ('reward_copy', p_copy), ('reward_photo', p_photo), ('reward_stamp', p_stamp),
                                 ('reward_memory_perfect', p_memory_perfect)) s(k, v)
   where v is not null
  on conflict (key) do update set value = excluded.value;
  return public.kids_t_village(p_token);
end $$;
revoke all on function public.kids_t_set_rewards(text, int, int, int, int, int, int, int) from public;
grant execute on function public.kids_t_set_rewards(text, int, int, int, int, int, int, int) to anon, authenticated;
