-- 진숲 어린이 마을: 푸른바다거북과 바다 헤엄 (2026-12-08)
-- 목사님이 바란 것: 거북이를 애완동물로 기르면 바다를 마음껏 헤엄쳐 다닐 수 있는 것.
-- 1) 애완동물 '특별한 친구'에 푸른바다거북(pet_turtle)을 더한다. 값은 다른 특별한 친구처럼 열매 100개(팔면 50개).
--    동물 목록이 들어 있는 다섯 곳(kids_items 검사, kids_gifts 검사, kids__item_price, kids_shop의 값 목록 두 곳, kids_pet_gift)을
--    지금 서버 정의에서 읽어 기린(pet_giraffe) 바로 뒤에 끼워 넣는다. 끼울 자리를 못 찾으면 멈춘다. 다시 실행해도 된다.
-- 2) 바다 헤엄 기록: 만난 바다 친구(여덟 가지, js/turtle-data.js와 같다)와 날마다 주운 바다 쓰레기 수, 바다에 나간 수와 시간.
--    쓰레기는 한 아이가 하루에 40개까지만 센다. 기록은 푸른바다거북을 가진 아이만 남긴다. 열매는 주지 않는다.
-- 3) 선생님: kids_t_sea (바다거북을 가진 아이, 이번 주 바다에 나간 수와 쓰레기, 많이 주운 아이, 지금까지 쓰레기).
-- 지우는 문장이 없다.

do $patch$
declare d text; n int; k text;
begin
  foreach k in array array['kids_items', 'kids_gifts'] loop
    select pg_get_constraintdef(oid) into d from pg_constraint where conname = k || '_item_check' and conrelid = ('public.' || k)::regclass;
    if d is null then raise exception 'PATCH % check missing', k; end if;
    if position('pet_turtle' in d) = 0 then
      n := (length(d) - length(replace(d, '''pet_giraffe''::text', ''))) / length('''pet_giraffe''::text');
      if n <> 1 then raise exception 'PATCH % check %', k, n; end if;
      execute format('alter table public.%I drop constraint %I', k, k || '_item_check');
      execute format('alter table public.%I add constraint %I ', k, k || '_item_check') || replace(d, '''pet_giraffe''::text', '''pet_giraffe''::text, ''pet_turtle''::text');
    end if;
  end loop;
  d := pg_get_functiondef('public.kids__item_price(text)'::regprocedure);
  if position('pet_turtle' in d) = 0 then
    n := (length(d) - length(replace(d, 'when ''pet_giraffe'' then 100', ''))) / length('when ''pet_giraffe'' then 100');
    if n <> 1 then raise exception 'PATCH kids__item_price %', n; end if;
    execute replace(d, 'when ''pet_giraffe'' then 100', 'when ''pet_giraffe'' then 100 when ''pet_turtle'' then 100');
  end if;
  d := pg_get_functiondef('public.kids_shop(text)'::regprocedure);
  if position('pet_turtle' in d) = 0 then
    n := (length(d) - length(replace(d, '(''pet_giraffe'', 100)', ''))) / length('(''pet_giraffe'', 100)');
    if n <> 2 then raise exception 'PATCH kids_shop %', n; end if;
    execute replace(d, '(''pet_giraffe'', 100)', '(''pet_giraffe'', 100), (''pet_turtle'', 100)');
  end if;
  d := pg_get_functiondef('public.kids_pet_gift(text,uuid,text,text)'::regprocedure);
  if position('pet_turtle' in d) = 0 then
    n := (length(d) - length(replace(d, '''pet_giraffe''', ''))) / length('''pet_giraffe''');
    if n <> 1 then raise exception 'PATCH kids_pet_gift %', n; end if;
    execute replace(d, '''pet_giraffe''', '''pet_giraffe'', ''pet_turtle''');
  end if;
end $patch$;

create table if not exists public.kids_sea_seen (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  kind text not null check (kind in ('coral', 'seagrass', 'jelly', 'school', 'star', 'octopus', 'seahorse', 'dolphin')),
  at timestamptz not null default now(),
  primary key (child_id, kind)
);
create table if not exists public.kids_sea_days (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  day date not null,
  trash int not null default 0 check (trash between 0 and 40),
  swims int not null default 0,
  secs int not null default 0,
  primary key (child_id, day)
);
create index if not exists kids_sea_days_day on public.kids_sea_days (day);
alter table public.kids_sea_seen enable row level security;
alter table public.kids_sea_days enable row level security;
revoke all on table public.kids_sea_seen, public.kids_sea_days from anon, authenticated;

create or replace function public.kids__sea_json(p_me uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'seen', (select coalesce(jsonb_agg(kind order by at), '[]'::jsonb) from public.kids_sea_seen where child_id = p_me),
    'mine', (select coalesce(sum(trash), 0) from public.kids_sea_days where child_id = p_me),
    'today', (select coalesce(sum(trash), 0) from public.kids_sea_days where child_id = p_me and day = public.kids__today()),
    'swims', (select coalesce(sum(swims), 0) from public.kids_sea_days where child_id = p_me),
    'week', (select coalesce(sum(trash), 0) from public.kids_sea_days where day >= public.kids__week_of(public.kids__today())),
    'all', (select coalesce(sum(trash), 0) from public.kids_sea_days),
    'turtle', exists (select 1 from public.kids_items where child_id = p_me and item = 'pet_turtle' and count > 0))
$$;
create or replace function public.kids_sea(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  return public.kids__sea_json(v_id);
end $$;
-- 바다에서 돌아왔을 때: 새로 만난 바다 친구, 주운 쓰레기 수(하루 40개까지 센다), 헤엄친 초
create or replace function public.kids_sea_log(p_token text, p_seen text[] default '{}', p_trash integer default 0, p_secs integer default 0)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_day date := public.kids__today(); v_new text[] := '{}'; k text; v_have int; v_count int;
begin
  if not exists (select 1 from public.kids_items where child_id = v_id and item = 'pet_turtle' and count > 0) then raise exception 'NO_TURTLE'; end if;
  if coalesce(p_trash, 0) < 0 or coalesce(p_secs, 0) < 0 or cardinality(coalesce(p_seen, '{}')) > 8 then raise exception 'BAD_SEA'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_sea:' || v_id::text));
  foreach k in array coalesce(p_seen, '{}') loop
    if k = any(array['coral', 'seagrass', 'jelly', 'school', 'star', 'octopus', 'seahorse', 'dolphin']) then
      insert into public.kids_sea_seen (child_id, kind) values (v_id, k) on conflict do nothing;
      if found then v_new := v_new || k; end if;
    end if;
  end loop;
  select coalesce(trash, 0) into v_have from public.kids_sea_days where child_id = v_id and day = v_day;
  v_count := least(coalesce(p_trash, 0), 40 - coalesce(v_have, 0));
  insert into public.kids_sea_days (child_id, day, trash, swims, secs) values (v_id, v_day, greatest(v_count, 0), 1, least(coalesce(p_secs, 0), 7200))
  on conflict (child_id, day) do update set trash = public.kids_sea_days.trash + greatest(v_count, 0), swims = public.kids_sea_days.swims + 1,
    secs = public.kids_sea_days.secs + least(coalesce(p_secs, 0), 7200);
  return public.kids__sea_json(v_id) || jsonb_build_object('new', to_jsonb(v_new), 'counted', greatest(v_count, 0));
end $$;
create or replace function public.kids_t_sea(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); w0 date := public.kids__week_of(public.kids__today());
begin
  return jsonb_build_object(
    'owners', (select coalesce(jsonb_agg(k.village_name order by k.village_name), '[]'::jsonb) from public.kids_items i join public.kids_children k on k.id = i.child_id where i.item = 'pet_turtle' and i.count > 0),
    'week', (select jsonb_build_object('trash', coalesce(sum(trash), 0), 'swims', coalesce(sum(swims), 0), 'kids', count(distinct child_id), 'minutes', coalesce(round(sum(secs) / 60.0), 0)) from public.kids_sea_days where day >= w0),
    'top', (select coalesce(jsonb_agg(jsonb_build_object('name', k.village_name, 'trash', x.t) order by x.t desc, k.village_name), '[]'::jsonb)
              from (select child_id, sum(trash) t from public.kids_sea_days where day >= w0 group by child_id having sum(trash) > 0 order by sum(trash) desc limit 10) x join public.kids_children k on k.id = x.child_id),
    'all', (select coalesce(sum(trash), 0) from public.kids_sea_days),
    'seen', (select coalesce(jsonb_object_agg(kind, n), '{}'::jsonb) from (select kind, count(*) n from public.kids_sea_seen group by kind) y));
end $$;
do $g$
declare f text;
begin
  execute 'revoke all on function public.kids__sea_json(uuid) from public, anon, authenticated';
  foreach f in array array['kids_sea(text)', 'kids_sea_log(text, text[], integer, integer)', 'kids_t_sea(text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $g$;
do $feat$
declare d text;
begin
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position('''turtle''' in d) = 0 then
    if (length(d) - length(replace(d, '''air'', true)', ''))) / length('''air'', true)') <> 1 then raise exception 'kids_features anchor'; end if;
    execute replace(d, '''air'', true)', '''air'', true, ''turtle'', true)');
  end if;
end $feat$;
