-- 진숲 어린이 마을 — 진숲 갯벌 (2026-12-15)
-- 보드게임 공원 서쪽 만에 펄갯벌이 생겼다. 물이 빠졌을 때 거품이 오르는 구멍을 호미로 살살 파면 갯벌 친구를 만나고,
-- 살펴본 뒤 갯벌에 돌려보낸다. 만난 친구는 가방의 '갯벌 도감'에 모인다. 열매는 주지 않고 팔지도 않는다.
-- 1) 갯벌 친구 아홉 가지 (js/getbol-data.js의 GB_KINDS와 같다). m0~m1: 나오는 달(서울 시각). 짱뚱어는 5~11월만.
-- 2) kids_getbol_find: 놀이 마당 규칙(그날 말씀 활동 하나), 물때(물이 빠졌을 때만), 2초에 한 번, 하루 60번.
--    물때는 화면과 같은 셈이다: 10분(600초) 한 바퀴에서 0.10~0.75 사이가 간조 (화면 js/getbol-data.js tideAt). 늦게 닿는 것을 생각해 끝에 3초를 더 둔다.
--    그달에 나오는 친구 가운데 무게대로 하나 뽑아 기록한다.
-- 3) kids_getbol_book: 친구마다 만난 수와 오늘 만난 수.
-- 4) 기능 목록(kids_features)에 getbol을 더한다.
-- 다시 실행해도 된다. 지우는 문장이 없다.

create table if not exists public.kids_getbol_kinds (
  id text primary key, name text not null, weight int not null check (weight > 0), rarity int not null, sort int not null,
  m0 int not null default 1, m1 int not null default 12);
alter table public.kids_getbol_kinds enable row level security;
revoke all on public.kids_getbol_kinds from anon, authenticated;

insert into public.kids_getbol_kinds (id, name, weight, rarity, sort, m0, m1) values
  ('chilge', '칠게', 26, 0, 1, 1, 12),
  ('worm', '갯지렁이', 22, 0, 2, 1, 12),
  ('clam', '바지락', 22, 0, 3, 1, 12),
  ('snail', '고둥', 16, 0, 4, 1, 12),
  ('nongge', '농게', 10, 1, 5, 1, 12),
  ('razor', '가리맛조개', 9, 1, 6, 1, 12),
  ('mudskip', '짱뚱어', 6, 2, 7, 5, 11),
  ('gaebul', '개불', 5, 2, 8, 1, 12),
  ('nakji', '낙지', 2, 3, 9, 1, 12)
on conflict (id) do update set name = excluded.name, weight = excluded.weight, rarity = excluded.rarity, sort = excluded.sort, m0 = excluded.m0, m1 = excluded.m1;

create table if not exists public.kids_getbol (
  id bigint generated always as identity primary key,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  item text not null references public.kids_getbol_kinds(id),
  found_at timestamptz not null default now());
create index if not exists kids_getbol_child_idx on public.kids_getbol (child_id, found_at);
alter table public.kids_getbol enable row level security;
revoke all on public.kids_getbol from anon, authenticated;

-- 지금 물이 빠졌는지 (10분 한 바퀴의 0.10~0.75, 끝에 3초 더)
create or replace function public.kids__tide_open()
returns boolean language sql stable set search_path = '' as $$
  select (mod(extract(epoch from now())::numeric, 600) / 600) >= 0.10 and (mod(extract(epoch from now())::numeric, 600) / 600) < 0.755
$$;
revoke all on function public.kids__tide_open() from public, anon, authenticated;

create or replace function public.kids_getbol_find(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_r numeric; v_acc int := 0; v_total int; k public.kids_getbol_kinds;
        v_today int; v_first boolean; v_count int;
        v_month int := extract(month from (now() at time zone 'Asia/Seoul'))::int;
        v_start timestamptz := public.kids__today()::timestamp at time zone 'Asia/Seoul';
begin
  if not public.kids__cleared_today(v_id) then raise exception 'PLAY_LOCKED'; end if;
  if not public.kids__tide_open() then raise exception 'TIDE_HIGH'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_getbol:' || v_id::text));
  if exists (select 1 from public.kids_getbol where child_id = v_id and found_at > now() - interval '2 seconds') then
    raise exception 'TOO_FAST';
  end if;
  select count(*) into v_today from public.kids_getbol where child_id = v_id and found_at >= v_start;
  if v_today >= 60 then raise exception 'GB_DAY'; end if;
  select sum(weight) into v_total from public.kids_getbol_kinds where v_month between m0 and m1;
  v_r := floor(random() * v_total);
  for k in select * from public.kids_getbol_kinds where v_month between m0 and m1 order by sort loop
    v_acc := v_acc + k.weight;
    exit when v_r < v_acc;
  end loop;
  v_first := not exists (select 1 from public.kids_getbol where child_id = v_id and item = k.id);
  insert into public.kids_getbol (child_id, item) values (v_id, k.id);
  select count(*) into v_count from public.kids_getbol where child_id = v_id and item = k.id;
  return jsonb_build_object('item', k.id, 'name', k.name, 'rarity', k.rarity, 'first', v_first, 'count', v_count,
    'kinds', (select count(distinct item) from public.kids_getbol where child_id = v_id), 'today', v_today + 1);
end $$;
grant execute on function public.kids_getbol_find(text) to anon, authenticated;

create or replace function public.kids_getbol_book(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
        v_start timestamptz := public.kids__today()::timestamp at time zone 'Asia/Seoul';
begin
  return jsonb_build_object(
    'mine', coalesce((select jsonb_object_agg(item, n) from (select item, count(*) n from public.kids_getbol
        where child_id = v_id group by item) s), '{}'::jsonb),
    'today', (select count(*) from public.kids_getbol where child_id = v_id and found_at >= v_start));
end $$;
grant execute on function public.kids_getbol_book(text) to anon, authenticated;

-- 기능 목록: 뒤쪽 묶음 끝(stocks 다음)에 getbol을 더한다. 끼울 자리가 꼭 하나가 아니면 멈춘다. 이미 있으면 건너뛴다
do $patch$
declare d text; n int;
  a constant text := '''stocks'', true)';
begin
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position('getbol' in d) = 0 then
    n := (length(d) - length(replace(d, a, ''))) / length(a);
    if n <> 1 then raise exception 'PATCH kids_features %', n; end if;
    execute replace(d, a, '''stocks'', true, ''getbol'', true)');
  end if;
end $patch$;
