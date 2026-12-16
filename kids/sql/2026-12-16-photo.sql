-- 진숲 어린이 마을 — 진숲 네컷 사진관 (2026-12-16)
-- 목사님이 '인생네컷' 같은 스티커 사진 찍는 곳을 바랐다. 친구들(네 명까지)과 마을 모습(아바타)으로 네 컷을 찍고,
-- 정해진 문구와 스티커로 꾸며 인화하면 사진관 벽, 함께 찍은 아이들의 사진첩, 원하면 내 집 액자에 걸린다.
-- 실제 카메라는 쓰지 않는다. 사진은 아이 화면이 마을 모습으로 그려서 JPEG로 보낸다 (그림 공방 그림과 같은 방식).
-- 1) kids_photos: 인화한 사진. child_id 인화한(열매를 낸) 아이, people 함께 찍은 아이들(인화한 아이가 맨 앞),
--    data 꾸민 것(배경, 테두리, 문구, 스티커, 자세 번호), image 네컷 띠 JPEG(16만 바이트까지), thumb 작은 그림(3만 바이트까지), hidden 선생님이 내림.
-- 2) kids_photo_join: 사진관 방에 들어온 기록 (아이마다 한 줄, 새로 들어오면 덮어쓴다). 인화할 때 함께 찍은 친구가
--    30분 안에 같은 방(p_gid)에 들어왔는지 본다. 친구 모르게 다른 아이를 사진에 넣지 못하게 한다.
-- 3) kids_photo_frames: 내 집 액자(내 방 뒤 벽)에 건 사진. 아이마다 한 장. 놀러 온 친구도 본다.
-- 4) 인화: 인화한 아이만 열매 2개 (할인 없음). 한 아이가 하루 20장까지. 열매 기록은 kids_shop_log에 'photo'로.
-- 5) 사진관 벽은 선생님이 내리지 않은 최근 24장, 사진첩은 내가 들어 있는 최근 60장.
-- 6) 선생님 화면 '아이들 글'에 네컷 사진을 더하고(kids_t_posts), 숨기기(kids_t_hide_post)와 크게 보기(kids_t_image)에 'photo'를 더한다.
--    세 함수는 지금 서버 정의를 읽어 끼워 넣는다. 끼울 자리가 꼭 하나가 아니면 멈춘다. 이미 있으면 건너뛴다.
-- 7) 기능 목록(kids_features)에 booth를 더한다.
-- 지우는 문장이 없다.

create table if not exists public.kids_photos (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.kids_children(id) on delete cascade,
  people uuid[] not null,
  data jsonb not null default '{}'::jsonb,
  image bytea not null,
  thumb bytea not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists kids_photos_created_idx on public.kids_photos (created_at desc);
create index if not exists kids_photos_people_idx on public.kids_photos using gin (people);
create index if not exists kids_photos_child_idx on public.kids_photos (child_id, created_at desc);
alter table public.kids_photos enable row level security;
revoke all on public.kids_photos from public, anon, authenticated;

create table if not exists public.kids_photo_join (
  child_id uuid primary key references public.kids_children(id) on delete cascade,
  gid text not null,
  at timestamptz not null default now()
);
alter table public.kids_photo_join enable row level security;
revoke all on public.kids_photo_join from public, anon, authenticated;

create table if not exists public.kids_photo_frames (
  child_id uuid primary key references public.kids_children(id) on delete cascade,
  photo_id uuid references public.kids_photos(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.kids_photo_frames enable row level security;
revoke all on public.kids_photo_frames from public, anon, authenticated;

-- 사진관 방에 들어왔다 (방장이 아닌 아이가 방에 들어올 때 부른다)
create or replace function public.kids_photo_join(p_token text, p_gid text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  if p_gid is null or p_gid !~ '^[a-z0-9]{6,24}$' then raise exception 'BAD_ROOM'; end if;
  insert into public.kids_photo_join (child_id, gid, at) values (v_id, p_gid, now())
    on conflict (child_id) do update set gid = excluded.gid, at = excluded.at;
  return jsonb_build_object('ok', true);
end $$;

-- 인화하기: p_people 함께 찍은 아이들 (나를 맨 앞에, 네 명까지), p_data 꾸민 것, p_image·p_thumb JPEG (base64)
create or replace function public.kids_photo_take(p_token text, p_gid text, p_people uuid[], p_data jsonb, p_image text, p_thumb text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_n int; v_img bytea; v_th bytea; v_fruits int; v_new uuid; v_p uuid;
begin
  v_n := coalesce(array_length(p_people, 1), 0);
  if v_n < 1 or v_n > 4 or p_people[1] is distinct from v_id then raise exception 'BAD_PEOPLE'; end if;
  if (select count(distinct x) from unnest(p_people) x) <> v_n then raise exception 'BAD_PEOPLE'; end if;
  if v_n > 1 and (p_gid is null or p_gid !~ '^[a-z0-9]{6,24}$') then raise exception 'BAD_ROOM'; end if;
  foreach v_p in array p_people[2:v_n] loop
    if not exists (select 1 from public.kids_photo_join j join public.kids_children c on c.id = j.child_id
                    where j.child_id = v_p and j.gid = p_gid and j.at > now() - interval '30 minutes' and c.village_name is not null) then
      raise exception 'BAD_PEOPLE';
    end if;
  end loop;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or length(p_data::text) > 2000 then raise exception 'BAD_PHOTO'; end if;
  if (select count(*) from public.kids_photos where child_id = v_id
       and created_at >= (public.kids__today()::timestamp at time zone 'Asia/Seoul')) >= 20 then raise exception 'PHOTO_DAY'; end if;
  v_img := public.kids__image(p_image, 160000);
  v_th := public.kids__image(p_thumb, 30000);
  if v_img is null or v_th is null then raise exception 'BAD_IMAGE'; end if;
  update public.kids_children set fruits = fruits - 2 where id = v_id and fruits >= 2 returning fruits into v_fruits;
  if not found then raise exception 'NO_FRUIT'; end if;
  insert into public.kids_photos (child_id, people, data, image, thumb) values (v_id, p_people, p_data, v_img, v_th)
    returning id into v_new;
  insert into public.kids_shop_log (child_id, item, n, price) values (v_id, 'photo', 1, 2);
  return jsonb_build_object('id', v_new, 'fruits', v_fruits);
end $$;

-- 사진에 함께 찍힌 아이들의 마을 이름 (사진에 찍힌 차례대로)
create or replace function public.kids__photo_names(p uuid[])
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(coalesce(c.village_name, '친구') order by u.k), '[]'::jsonb)
    from unnest(p) with ordinality u(id, k) left join public.kids_children c on c.id = u.id
$$;

-- 사진관 벽: 선생님이 내리지 않은 최근 24장 (작은 그림)
create or replace function public.kids_photo_wall(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'at', x.created_at, 'names', public.kids__photo_names(x.people),
      'mine', v_id = any(x.people), 'thumb', public.kids__b64(x.thumb)) order by x.created_at desc)
    from (select * from public.kids_photos where not hidden order by created_at desc limit 24) x), '[]'::jsonb);
end $$;

-- 내 사진첩: 내가 함께 찍힌 최근 60장 (선생님이 내린 것도 보이되 hidden 표시)
create or replace function public.kids_photo_album(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_frame uuid;
begin
  select photo_id into v_frame from public.kids_photo_frames where child_id = v_id;
  return jsonb_build_object('frame', v_frame, 'list', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'at', x.created_at,
      'names', public.kids__photo_names(x.people), 'printed', x.child_id = v_id, 'hidden', x.hidden,
      'thumb', public.kids__b64(x.thumb)) order by x.created_at desc)
    from (select * from public.kids_photos where v_id = any(people) order by created_at desc limit 60) x), '[]'::jsonb));
end $$;

-- 큰 그림: 벽에 걸린 사진이거나 내가 들어 있는 사진
create or replace function public.kids_photo_get(p_token text, p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_b bytea;
begin
  select x.image into v_b from public.kids_photos x where x.id = p_id and (not x.hidden or v_id = any(x.people));
  if v_b is null then raise exception 'NOT_FOUND'; end if;
  return jsonb_build_object('image', public.kids__b64(v_b));
end $$;

-- 내 집 액자에 걸기 (p_id가 null이면 내린다). 내가 들어 있고 선생님이 내리지 않은 사진만
create or replace function public.kids_photo_frame_set(p_token text, p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  if p_id is not null and not exists (select 1 from public.kids_photos x where x.id = p_id and v_id = any(x.people) and not x.hidden) then
    raise exception 'NOT_FOUND';
  end if;
  insert into public.kids_photo_frames (child_id, photo_id, updated_at) values (v_id, p_id, now())
    on conflict (child_id) do update set photo_id = excluded.photo_id, updated_at = excluded.updated_at;
  return jsonb_build_object('frame', p_id);
end $$;

-- 어느 아이 집 액자의 사진 (내 집이든 놀러 간 친구 집이든). 걸린 사진이 없거나 내려졌으면 photo가 null
create or replace function public.kids_photo_frame(p_token text, p_owner uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_pid uuid; v_b bytea;
begin
  select f.photo_id into v_pid from public.kids_photo_frames f where f.child_id = p_owner;
  if v_pid is not null then select x.image into v_b from public.kids_photos x where x.id = v_pid and not x.hidden; end if;
  if v_b is null then return jsonb_build_object('photo', null); end if;
  return jsonb_build_object('photo', v_pid, 'image', public.kids__b64(v_b));
end $$;

revoke all on function public.kids_photo_join(text, text) from public;
revoke all on function public.kids_photo_take(text, text, uuid[], jsonb, text, text) from public;
revoke all on function public.kids__photo_names(uuid[]) from public, anon, authenticated;
revoke all on function public.kids_photo_wall(text) from public;
revoke all on function public.kids_photo_album(text) from public;
revoke all on function public.kids_photo_get(text, uuid) from public;
revoke all on function public.kids_photo_frame_set(text, uuid) from public;
revoke all on function public.kids_photo_frame(text, uuid) from public;
grant execute on function public.kids_photo_join(text, text) to anon, authenticated;
grant execute on function public.kids_photo_take(text, text, uuid[], jsonb, text, text) to anon, authenticated;
grant execute on function public.kids_photo_wall(text) to anon, authenticated;
grant execute on function public.kids_photo_album(text) to anon, authenticated;
grant execute on function public.kids_photo_get(text, uuid) to anon, authenticated;
grant execute on function public.kids_photo_frame_set(text, uuid) to anon, authenticated;
grant execute on function public.kids_photo_frame(text, uuid) to anon, authenticated;

-- 선생님 화면: 아이들 글 목록에 네컷 사진, 숨기기와 크게 보기에 'photo'
do $patch$
declare d text; n int;
  a_posts constant text := '       where a.created_at > now() - interval ''60 days''';
  a_hide constant text := '  else
    raise exception ''BAD_KIND'';';
  a_img constant text := '  end if;
  if v_b is null then raise exception ''NOT_FOUND''; end if;';
begin
  d := pg_get_functiondef('public.kids_t_posts(text)'::regprocedure);
  if position('kids_photos' in d) = 0 then
    n := (length(d) - length(replace(d, a_posts, ''))) / length(a_posts);
    if n <> 1 then raise exception 'PATCH kids_t_posts %', n; end if;
    execute replace(d, a_posts, a_posts || '
      union all
      select jsonb_build_object(''kind'', ''photo'', ''key'', x.id::text, ''child_id'', c.id, ''name'', c.real_name, ''village_name'', c.village_name,
        ''label'', ''네컷 사진 ('' || array_length(x.people, 1) || ''명: '' || (select string_agg(coalesce(c2.village_name, ''친구''), '', '' order by u.k)
           from unnest(x.people) with ordinality u(id, k) left join public.kids_children c2 on c2.id = u.id) || '')'',
        ''text'', null, ''shared'', true, ''hidden'', x.hidden, ''at'', x.created_at, ''thumb'', public.kids__b64(x.thumb))
        from public.kids_photos x join public.kids_children c on c.id = x.child_id
       where x.created_at > now() - interval ''60 days''');
  end if;
  d := pg_get_functiondef('public.kids_t_hide_post(text,text,uuid,text,boolean)'::regprocedure);
  if position('kids_photos' in d) = 0 then
    n := (length(d) - length(replace(d, a_hide, ''))) / length(a_hide);
    if n <> 1 then raise exception 'PATCH kids_t_hide_post %', n; end if;
    execute replace(d, a_hide, '  elsif p_kind = ''photo'' then
    update public.kids_photos set hidden = p_hidden where child_id = p_child and id::text = p_key;
' || a_hide);
  end if;
  d := pg_get_functiondef('public.kids_t_image(text,text,uuid,text)'::regprocedure);
  if position('kids_photos' in d) = 0 then
    n := (length(d) - length(replace(d, a_img, ''))) / length(a_img);
    if n <> 1 then raise exception 'PATCH kids_t_image %', n; end if;
    execute replace(d, a_img, '  elsif p_kind = ''photo'' then
    select image into v_b from public.kids_photos where child_id = p_child and id::text = p_key;
' || a_img);
  end if;
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position('''booth''' in d) = 0 then
    n := (length(d) - length(replace(d, '''up2'', true)', ''))) / length('''up2'', true)');
    if n <> 1 then raise exception 'PATCH kids_features %', n; end if;
    execute replace(d, '''up2'', true)', '''up2'', true, ''booth'', true)');
  end if;
end $patch$;
