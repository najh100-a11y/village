-- 진숲 어린이 마을: 진숲 서핑 해변 (2026-12-27)
-- 목사님이 바란 것: 마을에 파도타기를 만들고, 서핑보드를 살 수 있게 하고, 실감 나게 타는 것.
-- 1) 보드 다섯 가지(js/surf-data.js BOARDS와 같다): 스펀지 보드는 값 없이 빌려 타고, 펀보드 60, 롱보드 90, 피시 보드 110, 숏보드 140 열매에 산다.
--    산 보드는 kids_surfboards에 남고, 색(0~7)과 무늬(0~5)를 언제든 값 없이 바꾼다.
-- 2) 돈의 흐름: 보드 값의 10%(일터 세율)는 마을 살림 세금, 나머지는 진숲 조선소(ship) 통장 매출이다.
-- 3) 파도 기록: 탄 파도마다 한 줄. 점수(0.1~10점을 열 배 한 1~100)는 화면이 셈해 알리므로 여기서 범위를 자른다.
--    가진 보드(또는 스펀지 보드)로만, 앞 파도를 적고 6초가 지나야, 하루 300번까지 적는다. 짧게 탄 파도는 높은 점수를 받지 못한다.
-- 4) 배지 여덟 가지는 서버가 기록을 보고 준다. 기록판은 이번 주(주일부터)와 지금까지, 한 아이에 가장 높은 파도 하나씩 열 명.
-- 5) 놀이 마당처럼 그날 말씀 활동을 한 뒤에 탄다(kids__cleared_today). 파도를 탔다고 열매를 주지는 않는다.
-- 6) 선생님: kids_t_surf(보드 주인, 이번 주에 탄 아이와 파도 수, 기록판).
-- 다시 실행해도 된다. 지우는 문장이 없다.

create table if not exists public.kids_surfboards (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  board text not null check (board in ('fun', 'long', 'fish', 'short')),
  color int not null default 0 check (color between 0 and 7),
  deck int not null default 1 check (deck between 0 and 5),
  paid int not null,
  bought_at timestamptz not null default now(),
  primary key (child_id, board)
);
create table if not exists public.kids_surf_rides (
  id bigserial primary key,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  at timestamptz not null default now(),
  board text not null check (board in ('sponge', 'fun', 'long', 'fish', 'short')),
  size text not null check (size in ('s', 'm', 'l', 'xl')),
  secs numeric(4,1) not null check (secs between 0 and 40),
  score int not null check (score between 1 and 100),
  tube numeric(4,1) not null default 0,
  tricks text[] not null default '{}',
  easy boolean not null default true
);
create index if not exists kids_surf_rides_child on public.kids_surf_rides (child_id, at);
create index if not exists kids_surf_rides_score on public.kids_surf_rides (score desc, at);
create table if not exists public.kids_surf_badges (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  badge text not null check (badge in ('first', 'long', 'top', 'cutback', 'tube', 'big', 'eight', 'ten')),
  at timestamptz not null default now(),
  primary key (child_id, badge)
);
alter table public.kids_surfboards enable row level security;
alter table public.kids_surf_rides enable row level security;
alter table public.kids_surf_badges enable row level security;
revoke all on table public.kids_surfboards, public.kids_surf_rides, public.kids_surf_badges from anon, authenticated;
revoke all on sequence public.kids_surf_rides_id_seq from anon, authenticated;

create or replace function public.kids__surf_prices()
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('fun', 60, 'long', 90, 'fish', 110, 'short', 140)
$$;

-- 기록판: 한 아이에 가장 높은 파도 하나씩 열 명 (점수가 같으면 먼저 탄 아이가 앞)
create or replace function public.kids__surf_board(p_from timestamptz)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', t.name, 'score', t.score, 'size', t.size, 'board', t.board, 'easy', t.easy) order by t.score desc, t.at), '[]'::jsonb)
    from (select k.village_name name, b.score, b.size, b.board, b.easy, b.at
            from (select distinct on (r.child_id) r.child_id, r.score, r.size, r.board, r.easy, r.at from public.kids_surf_rides r
                   where p_from is null or r.at >= p_from order by r.child_id, r.score desc, r.at) b
            join public.kids_children k on k.id = b.child_id
           order by b.score desc, b.at limit 10) t
$$;

create or replace function public.kids__surf_json(p_me uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare w0 timestamptz := public.kids__week_of(public.kids__today())::timestamp at time zone 'Asia/Seoul';
begin
  return jsonb_build_object('prices', public.kids__surf_prices(),
    'owned', (select coalesce(jsonb_agg(jsonb_build_object('board', board, 'color', color, 'deck', deck) order by bought_at), '[]'::jsonb) from public.kids_surfboards where child_id = p_me),
    'badges', (select coalesce(jsonb_agg(badge order by at), '[]'::jsonb) from public.kids_surf_badges where child_id = p_me),
    'mine', (select jsonb_build_object('rides', count(*), 'best', max(score), 'week', max(score) filter (where at >= w0), 'secs', max(secs)) from public.kids_surf_rides where child_id = p_me),
    'week', public.kids__surf_board(w0), 'all', public.kids__surf_board(null),
    'cleared', public.kids__cleared_today(p_me),
    'fruits', (select fruits from public.kids_children where id = p_me));
end $$;

create or replace function public.kids_surf(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  return public.kids__surf_json(v_id);
end $$;

-- 보드 사기 (색과 무늬를 골라서)
create or replace function public.kids_surf_buy(p_token text, p_board text, p_color integer, p_deck integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_price int := (public.kids__surf_prices()->>p_board)::int; v_fruits int; v_tax numeric;
begin
  if v_price is null then raise exception 'BAD_BOARD'; end if;
  if p_color is null or p_color not between 0 and 7 or p_deck is null or p_deck not between 0 and 5 then raise exception 'BAD_COLOR'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_surf:' || v_id::text));
  if exists (select 1 from public.kids_surfboards where child_id = v_id and board = p_board) then raise exception 'OWNED_BOARD'; end if;
  select fruits into v_fruits from public.kids_children where id = v_id for update;
  if v_fruits < v_price then raise exception 'NO_FRUIT'; end if;
  update public.kids_children set fruits = fruits - v_price where id = v_id;
  insert into public.kids_surfboards (child_id, board, color, deck, paid) values (v_id, p_board, p_color, p_deck, v_price);
  v_tax := v_price * (public.kids__works_conf()->>'tax')::int / 100.0;
  if v_tax > 0 then perform public.kids__book('village', public.kids__today(), 'tax', v_tax, null, 'surf_' || p_board, v_id); end if;
  perform public.kids__book('ship', public.kids__today(), 'sale', v_price - v_tax, 1, 'surf_' || p_board, v_id);
  return public.kids__surf_json(v_id) || jsonb_build_object('bought', p_board);
end $$;

-- 산 보드 색과 무늬 바꾸기
create or replace function public.kids_surf_look(p_token text, p_board text, p_color integer, p_deck integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  if p_color is null or p_color not between 0 and 7 or p_deck is null or p_deck not between 0 and 5 then raise exception 'BAD_COLOR'; end if;
  update public.kids_surfboards set color = p_color, deck = p_deck where child_id = v_id and board = p_board;
  if not found then raise exception 'NOT_MY_BOARD'; end if;
  return public.kids__surf_json(v_id);
end $$;

-- 파도 하나를 적는다. 새로 받은 배지와 내 새 기록인지 알려 준다
create or replace function public.kids_surf_ride(p_token text, p_board text, p_size text, p_secs numeric, p_score integer, p_tube numeric default 0, p_tricks text[] default '{}', p_easy boolean default true)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_secs numeric; v_score int; v_tube numeric; v_tricks text[]; v_best int; v_new text[] := '{}'; b text; v_n int;
begin
  if p_size is null or p_size not in ('s', 'm', 'l', 'xl') or p_secs is null or p_score is null or p_secs < 0 or p_secs > 60 or cardinality(coalesce(p_tricks, '{}')) > 40 then raise exception 'BAD_RIDE'; end if;
  if p_board is distinct from 'sponge' and not exists (select 1 from public.kids_surfboards where child_id = v_id and board = p_board) then raise exception 'NOT_MY_BOARD'; end if;
  if not public.kids__cleared_today(v_id) then raise exception 'PLAY_LOCKED'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_surf:' || v_id::text));
  if exists (select 1 from public.kids_surf_rides where child_id = v_id and at > now() - interval '6 seconds')
     or (select count(*) from public.kids_surf_rides where child_id = v_id and at > now() - interval '1 day') >= 300 then
    return public.kids__surf_json(v_id) || jsonb_build_object('new', '[]'::jsonb, 'record', false, 'skipped', true);
  end if;
  v_secs := least(p_secs, 40);
  v_tube := least(greatest(coalesce(p_tube, 0), 0), v_secs);
  select coalesce(array_agg(x), '{}') into v_tricks from (select x from unnest(coalesce(p_tricks, '{}')) x where x in ('bottom', 'top', 'cutback', 'tube', 'kick') limit 20) t;
  v_score := least(greatest(p_score, 1), 100);
  if v_secs < 3 then v_score := least(v_score, 40); elsif v_secs < 6 then v_score := least(v_score, 80); end if;
  select max(score) into v_best from public.kids_surf_rides where child_id = v_id;
  insert into public.kids_surf_rides (child_id, board, size, secs, score, tube, tricks, easy) values (v_id, p_board, p_size, v_secs, v_score, v_tube, v_tricks, coalesce(p_easy, true));
  select count(*) into v_n from public.kids_surf_rides where child_id = v_id;
  for b in select x.k from (values ('first', v_secs >= 5), ('long', v_secs >= 12), ('top', 'top' = any(v_tricks)), ('cutback', 'cutback' = any(v_tricks)), ('tube', 'tube' = any(v_tricks)),
                                   ('big', p_size in ('l', 'xl') and v_secs >= 5), ('eight', v_score >= 80), ('ten', v_n >= 10)) x(k, ok) where x.ok loop
    insert into public.kids_surf_badges (child_id, badge) values (v_id, b) on conflict do nothing;
    if found then v_new := v_new || b; end if;
  end loop;
  return public.kids__surf_json(v_id) || jsonb_build_object('new', to_jsonb(v_new), 'record', v_score > coalesce(v_best, 0), 'score', v_score);
end $$;

-- ---------- 선생님 ----------
create or replace function public.kids_t_surf(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); w0 timestamptz := public.kids__week_of(public.kids__today())::timestamp at time zone 'Asia/Seoul';
begin
  return jsonb_build_object('prices', public.kids__surf_prices(),
    'owners', (select coalesce(jsonb_agg(jsonb_build_object('name', k.village_name, 'boards', x.boards) order by k.village_name), '[]'::jsonb)
                 from (select child_id, jsonb_agg(board order by bought_at) boards from public.kids_surfboards group by child_id) x join public.kids_children k on k.id = x.child_id),
    'week', (select jsonb_build_object('rides', count(*), 'kids', count(distinct child_id), 'minutes', coalesce(round(sum(secs) / 60.0), 0)) from public.kids_surf_rides where at >= w0),
    'week_board', public.kids__surf_board(w0), 'all_board', public.kids__surf_board(null),
    'badges', (select coalesce(jsonb_object_agg(badge, n), '{}'::jsonb) from (select badge, count(*) n from public.kids_surf_badges group by badge) y));
end $$;

do $g$
declare f text;
begin
  foreach f in array array['kids__surf_prices()', 'kids__surf_board(timestamptz)', 'kids__surf_json(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['kids_surf(text)', 'kids_surf_buy(text, text, integer, integer)', 'kids_surf_look(text, text, integer, integer)',
                           'kids_surf_ride(text, text, text, numeric, integer, numeric, text[], boolean)', 'kids_t_surf(text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $g$;

-- 화면에 서핑 해변을 연다
do $f$
declare d text := pg_get_functiondef('public.kids_features()'::regprocedure);
begin
  if position('''surf'', true' in d) = 0 then
    if position('''turtle'', true' in d) = 0 then raise exception 'kids_features에서 turtle 자리를 찾지 못했다'; end if;
    execute replace(d, '''turtle'', true', '''turtle'', true, ''surf'', true');
  end if;
end $f$;
