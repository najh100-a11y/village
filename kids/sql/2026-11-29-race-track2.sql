-- 진숲 어린이 마을 — 레이싱 섬 새 경주로 (두 번째 경주로)
-- 레이싱 섬을 넓히고 경주로를 한 바퀴 약 99.7에서 약 220.6으로 늘렸다 (S자와 U자 머리핀이 있는 경주로, 길도 더 넓다).
-- 손 조작도 바뀌었다: 왼쪽 핸들, 오른쪽 가속·브레이크, 시간이 차면 쓰는 부스터. 경주 빠르기는 자전거 9, 오토바이 12, 자동차 16.
-- 먼저 경주로의 기록과 새 경주로의 기록은 견줄 수 없으므로, 기록마다 경주로 번호(track)를 붙이고 기록판과 내 기록은 지금 경주로(2) 것만 센다.
-- 먼저 경주로 기록은 지우지 않고 track 1로 남긴다.
-- 칸마다 가장 빠를 수 있는 시간도 새 경주로에 맞춘다: 세 바퀴를 경주로 안쪽(길 끝)으로만 붙어 달려도 약 517.5이고,
-- 가속을 내내 누르고 부스터(8초마다 2.5초 동안 1.3배)를 다 써도 평균 빠르기는 가장 빠른 빠르기의 약 1.071배라
-- 자전거 53.7초, 오토바이 40.3초, 자동차 30.2초보다 빠를 수 없다. 여기서 조금 더 낮춰 45초, 34초, 25초로 한다.
-- (지금 경주로보다 먼저 경주로의 화면에서 보낸 기록은 이보다 빨라서 받지 않는다.)

alter table public.kids_race_runs add column if not exists track smallint not null default 1 check (track between 1 and 9);
create index if not exists kids_race_runs_track_idx on public.kids_race_runs (track, cls, week_start, ms);

-- 지금 경주로 번호
create or replace function public.kids__race_track()
returns int language sql immutable set search_path = '' as $$ select 2 $$;
revoke all on function public.kids__race_track() from public, anon, authenticated;

-- 칸마다 가장 빠를 수 있는 시간 (지금 경주로 세 바퀴)
create or replace function public.kids__race_min(p_cls int)
returns int language sql immutable set search_path = '' as $$
  select case p_cls when 0 then 45000 when 1 then 34000 when 2 then 25000 else null end
$$;
revoke all on function public.kids__race_min(int) from public, anon, authenticated;

-- 기록판: 지금 경주로, 칸 하나에서 아이마다 가장 빠른 기록 한 줄 (같은 시간이면 먼저 세운 기록). p_week가 null이면 지금까지 모두
create or replace function public.kids__race_best(p_week date, p_cls int)
returns table (child_id uuid, ms int, veh smallint, party smallint, done_at timestamptz, rank bigint)
language sql stable security definer set search_path = '' as $$
  select b.child_id, b.ms, b.veh, b.party, b.done_at, row_number() over (order by b.ms asc, b.done_at asc)
    from (select distinct on (r.child_id) r.child_id, r.ms, r.veh, r.party, r.done_at
            from public.kids_race_runs r join public.kids_children c on c.id = r.child_id
           where r.track = public.kids__race_track() and r.cls = p_cls and (p_week is null or r.week_start = p_week)
             and c.village_name is not null and c.avatar is not null
           order by r.child_id, r.ms asc, r.done_at asc) b
$$;
revoke all on function public.kids__race_best(date, int) from public, anon, authenticated;

-- 내 기록 (지금 경주로, 칸마다 지금까지와 이번 주 가장 빠른 시간)
create or replace function public.kids__race_mine(p_child uuid, p_week date)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object(
           'best', (select min(ms) from public.kids_race_runs where child_id = p_child and track = public.kids__race_track() and cls = k),
           'week_best', (select min(ms) from public.kids_race_runs where child_id = p_child and track = public.kids__race_track() and cls = k and week_start = p_week),
           'runs', (select count(*) from public.kids_race_runs where child_id = p_child and track = public.kids__race_track() and cls = k)) order by k)
    from generate_series(0, 2) k
$$;
revoke all on function public.kids__race_mine(uuid, date) from public, anon, authenticated;

-- 경주 한 번이 끝났다 (지금 경주로). p_veh: 1 자전거, 2 오토바이, 3 자동차, 4 빌린 자전거. p_ms: 세 바퀴 시간, p_party: 함께 달린 사람 수, p_place: 등수
create or replace function public.kids_race_end(p_token text, p_veh int, p_ms int, p_party int default 1, p_place int default 1)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
        v_week date := public.kids__week_of(public.kids__today());
        v_start timestamptz := public.kids__today()::timestamp at time zone 'Asia/Seoul';
        v_party int := coalesce(p_party, 1); v_place int := coalesce(p_place, 1);
        v_cls int := case p_veh when 2 then 1 when 3 then 2 else 0 end;
        v_track int := public.kids__race_track();
        v_best int; v_week_best int; v_rank bigint;
begin
  if p_veh is null or p_veh < 1 or p_veh > 4 or p_ms is null or p_ms < public.kids__race_min(v_cls) or p_ms > 600000
     or v_party < 1 or v_party > 4 or v_place < 1 or v_place > v_party then
    raise exception 'BAD_RACE';
  end if;
  if p_veh <= 3 and not exists (select 1 from public.kids_items where child_id = v_id and count > 0
       and item = case p_veh when 1 then 'vh_bike' when 2 then 'vh_moto' else 'vh_car' end) then
    raise exception 'NO_VEH';
  end if;
  if not public.kids__cleared_today(v_id) then raise exception 'PLAY_LOCKED'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_race:' || v_id::text));
  if exists (select 1 from public.kids_race_runs where child_id = v_id and done_at > now() - interval '10 seconds') then
    raise exception 'TOO_FAST';
  end if;
  if (select count(*) from public.kids_race_runs where child_id = v_id and done_at >= v_start) >= 200 then raise exception 'RACE_DAY'; end if;
  select min(ms) into v_best from public.kids_race_runs where child_id = v_id and track = v_track and cls = v_cls;
  select min(ms) into v_week_best from public.kids_race_runs where child_id = v_id and track = v_track and cls = v_cls and week_start = v_week;
  insert into public.kids_race_runs (child_id, veh, cls, ms, party, place, week_start, track) values (v_id, p_veh, v_cls, p_ms, v_party, v_place, v_week, v_track);
  select b.rank into v_rank from public.kids__race_best(v_week, v_cls) b where b.child_id = v_id;
  return jsonb_build_object('cls', v_cls, 'ms', p_ms,
    'best', least(coalesce(v_best, p_ms), p_ms), 'week_best', least(coalesce(v_week_best, p_ms), p_ms),
    'new_best', v_best is null or p_ms < v_best, 'new_week', v_week_best is null or p_ms < v_week_best,
    'rank', v_rank);
end $$;
revoke all on function public.kids_race_end(text, int, int, int, int) from public;
grant execute on function public.kids_race_end(text, int, int, int, int) to anon, authenticated;
