-- 진숲 어린이 마을 — 동물 돌보기: 동물 옷, 산책 목줄, 친해지기와 재주 (2026-12-24)
-- 목사님: '동물 돌보기도 진행해 보자'. 건의함 156번(강아지 산책과 목줄).
-- 1) 상점에 pw_ 물건 열다섯 가지를 더한다. 한 번 사면 우리 집 모든 동물이 함께 쓴다. 할인은 다른 물건과 똑같이 받는다.
-- 2) kids_children.pet_wear: 동물마다 입은 옷 { "pet_dog": { "n": 목, "h": 머리, "b": 등 } }. 마을 친구 목록과 집에서 쉬는 동물에도 함께 나간다.
-- 3) kids_pet_bond: 친해진 정도. 하루에 한 번씩 안아 주기 1, 먹이 주기 2, 산책 3. 열매는 주지 않는다. 새로 데려온 동물은 처음부터 다시 친해진다.
-- 4) 지금 서버 함수는 정의를 읽어 바꿀 자리가 꼭 맞을 때만 고친다. 이미 있으면 건너뛴다.
-- 지우는 문장이 없다.

alter table public.kids_children add column if not exists pet_wear jsonb not null default '{}'::jsonb;

create table if not exists public.kids_pet_bond (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  item text not null,
  pts integer not null default 0,
  hug_on date, feed_on date, walk_on date,
  created_at timestamptz not null default now(),
  primary key (child_id, item)
);
alter table public.kids_pet_bond enable row level security;
revoke all on public.kids_pet_bond from public, anon, authenticated;

-- 가방 표가 받는 물건 이름에 pw_ 열다섯 가지를 더한다 (지금 정의를 읽어 끝에 잇는다)
do $chk$
declare d text; a constant text := $a$'vp_h_music'::text]$a$;
begin
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_items_item_check' and conrelid = 'public.kids_items'::regclass;
  if position('pw_leash' in d) = 0 then
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'PATCH kids_items_item_check'; end if;
    d := replace(d, a, $b$'vp_h_music'::text, 'pw_leash'::text, 'pw_bandana'::text, 'pw_bandsky'::text, 'pw_bow'::text, 'pw_bell'::text, 'pw_scarf'::text, 'pw_flower'::text, 'pw_party'::text, 'pw_straw'::text, 'pw_santa'::text, 'pw_crown'::text, 'pw_bag'::text, 'pw_cape'::text, 'pw_bee'::text, 'pw_angel'::text]$b$);
    execute 'alter table public.kids_items drop constraint kids_items_item_check';
    execute 'alter table public.kids_items add constraint kids_items_item_check ' || d;
  end if;
end $chk$;

-- 옷이 들어가는 칸 (n 목, h 머리, b 등). 목줄과 다른 물건은 없음
create or replace function public.kids__petwear_slot(p_item text)
returns text language sql immutable set search_path = '' as $$
  select case p_item when 'pw_bandana' then 'n' when 'pw_bandsky' then 'n' when 'pw_bow' then 'n' when 'pw_bell' then 'n' when 'pw_scarf' then 'n' when 'pw_flower' then 'h' when 'pw_party' then 'h' when 'pw_straw' then 'h' when 'pw_santa' then 'h' when 'pw_crown' then 'h' when 'pw_bag' then 'b' when 'pw_cape' then 'b' when 'pw_bee' then 'b' when 'pw_angel' then 'b' else null end
$$;
revoke all on function public.kids__petwear_slot(text) from public, anon, authenticated;

-- 데리고 다니는 동물 목록에 입은 옷까지
create or replace function public.kids__pets_json(p_pets text[], p_names jsonb, p_wear jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('wear', p_wear -> x.item)) || jsonb_build_object('item', x.item, 'name', p_names ->> x.item) order by x.i), '[]'::jsonb)
    from unnest(p_pets) with ordinality x(item, i)
$$;
revoke all on function public.kids__pets_json(text[], jsonb, jsonb) from public, anon, authenticated;

create or replace function public.kids__pet_bonds(p_child uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(b.item, jsonb_build_object('pts', b.pts, 'hug', b.hug_on is not distinct from public.kids__today(),
      'feed', b.feed_on is not distinct from public.kids__today(), 'walk', b.walk_on is not distinct from public.kids__today())), '{}'::jsonb)
    from public.kids_pet_bond b where b.child_id = p_child
$$;
revoke all on function public.kids__pet_bonds(uuid) from public, anon, authenticated;

-- 내 동물들의 옷과 친해진 정도, 산 옷
create or replace function public.kids_pet_care(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  return jsonb_build_object('wear', (select pet_wear from public.kids_children where id = v_id), 'bond', public.kids__pet_bonds(v_id),
    'have', coalesce((select jsonb_agg(item order by item) from public.kids_items where child_id = v_id and count > 0 and left(item, 3) = 'pw_'), '[]'::jsonb));
end $$;
revoke all on function public.kids_pet_care(text) from public;
grant execute on function public.kids_pet_care(text) to anon, authenticated;

-- 옷 입히기. p_wear: { n, h, b } 가운데 입힐 것만 (빈 값이면 벗는다). 내 동물과 산 옷만
create or replace function public.kids_pet_wear(p_token text, p_pet text, p_wear jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_w jsonb := '{}'::jsonb; v_s text; v_i text;
begin
  if p_pet is null or left(p_pet, 4) <> 'pet_' or not exists (select 1 from public.kids_items where child_id = v_id and item = p_pet and count > 0) then
    raise exception 'NO_PET';
  end if;
  if p_wear is null or jsonb_typeof(p_wear) <> 'object' then raise exception 'BAD_WEAR'; end if;
  foreach v_s in array array['n', 'h', 'b'] loop
    v_i := coalesce(p_wear ->> v_s, '');
    if v_i <> '' then
      if public.kids__petwear_slot(v_i) is distinct from v_s then raise exception 'BAD_WEAR'; end if;
      if not exists (select 1 from public.kids_items where child_id = v_id and item = v_i and count > 0) then raise exception 'NEED_PETWEAR'; end if;
      v_w := v_w || jsonb_build_object(v_s, v_i);
    end if;
  end loop;
  update public.kids_children set pet_wear = case when v_w = '{}'::jsonb then pet_wear - p_pet else pet_wear || jsonb_build_object(p_pet, v_w) end where id = v_id;
  return jsonb_build_object('wear', (select pet_wear from public.kids_children where id = v_id));
end $$;
revoke all on function public.kids_pet_wear(text, text, jsonb) from public;
grant execute on function public.kids_pet_wear(text, text, jsonb) to anon, authenticated;

-- 돌본 만큼 친해지기. p_kind: hug 안아 주기, feed 먹이 주기, walk 산책(목줄이 있어야 한다). 같은 돌보기는 하루에 한 번만 센다
create or replace function public.kids_pet_bond(p_token text, p_pet text, p_kind text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_day date := public.kids__today(); v_n int; v_got int := 0;
begin
  v_n := case p_kind when 'hug' then 1 when 'feed' then 2 when 'walk' then 3 end;
  if v_n is null then raise exception 'BAD_KIND'; end if;
  if p_pet is null or left(p_pet, 4) <> 'pet_' or not exists (select 1 from public.kids_items where child_id = v_id and item = p_pet and count > 0) then
    raise exception 'NO_PET';
  end if;
  if p_kind = 'walk' and not exists (select 1 from public.kids_items where child_id = v_id and item = 'pw_leash' and count > 0) then raise exception 'NEED_PETWEAR'; end if;
  insert into public.kids_pet_bond (child_id, item) values (v_id, p_pet) on conflict (child_id, item) do nothing;
  update public.kids_pet_bond set pts = pts + v_n,
      hug_on = case when p_kind = 'hug' then v_day else hug_on end,
      feed_on = case when p_kind = 'feed' then v_day else feed_on end,
      walk_on = case when p_kind = 'walk' then v_day else walk_on end
    where child_id = v_id and item = p_pet
      and (case p_kind when 'hug' then hug_on when 'feed' then feed_on else walk_on end) is distinct from v_day;
  if found then v_got := v_n; end if;
  return jsonb_build_object('item', p_pet, 'got', v_got, 'bond', public.kids__pet_bonds(v_id));
end $$;
revoke all on function public.kids_pet_bond(text, text, text) from public;
grant execute on function public.kids_pet_bond(text, text, text) to anon, authenticated;

do $patch$
declare d text;
  -- (고칠 함수, 찾을 글, 바꿀 글, 나와야 하는 횟수, 이미 고쳤는지 보는 글)
  v_p constant text[][] := array[
    array['public.kids__item_price(text)', $a$when 'vp_h_music' then 20 else null end$a$, $b$when 'vp_h_music' then 20 when 'pw_leash' then 10 when 'pw_bandana' then 5 when 'pw_bandsky' then 5 when 'pw_bow' then 6 when 'pw_bell' then 6 when 'pw_scarf' then 8 when 'pw_flower' then 6 when 'pw_party' then 6 when 'pw_straw' then 7 when 'pw_santa' then 8 when 'pw_crown' then 12 when 'pw_bag' then 8 when 'pw_cape' then 10 when 'pw_bee' then 12 when 'pw_angel' then 14 else null end$b$, '1', 'pw_leash'],
    array['public.kids_shop(text)', $a$('vp_h_music', 20)) t(i, p))$a$, $b$('vp_h_music', 20), ('pw_leash', 10), ('pw_bandana', 5), ('pw_bandsky', 5), ('pw_bow', 6), ('pw_bell', 6), ('pw_scarf', 8), ('pw_flower', 6), ('pw_party', 6), ('pw_straw', 7), ('pw_santa', 8), ('pw_crown', 12), ('pw_bag', 8), ('pw_cape', 10), ('pw_bee', 12), ('pw_angel', 14)) t(i, p))$b$, '2', 'pw_leash'],
    array['public.kids_shop_buy(text, text, integer)', $a$in ('av_', 'hs_', 'jr_', 'vh_', 'vp_', 'hx_')$a$, $b$in ('av_', 'hs_', 'jr_', 'vh_', 'vp_', 'hx_', 'pw_')$b$, '1', 'pw_'],
    array['public.kids_shop_buy(text, text, integer)', $a$in ('av_', 'vh_', 'vp_') and v_have >= 1$a$, $b$in ('av_', 'vh_', 'vp_', 'pw_') and v_have >= 1$b$, '1', $e$'vp_', 'pw_') and$e$],
    array['public.kids_shop_buy(text, text, integer)', $a$  insert into public.kids_shop_log (child_id, item, n, price) values (v_id, p_item, v_n, v_price * v_n);$a$,
      $b$  if left(p_item, 4) = 'pet_' then -- 새로 데려온 동물은 처음부터 친해지고, 예전 옷차림도 비운다
    update public.kids_pet_bond set pts = 0, hug_on = null, feed_on = null, walk_on = null where child_id = v_id and item = p_item;
    update public.kids_children set pet_wear = pet_wear - p_item where id = v_id;
  end if;
  insert into public.kids_shop_log (child_id, item, n, price) values (v_id, p_item, v_n, v_price * v_n);$b$, '1', 'kids_pet_bond'],
    array['public.kids_village(text)', $a$public.kids__pets_json(c.pets, c.pet_names)$a$, $b$public.kids__pets_json(c.pets, c.pet_names, c.pet_wear)$b$, '1', 'pet_wear'],
    array['public.kids__rest_pets(uuid)', $a$jsonb_agg(jsonb_build_object('item', i.item, 'name', c.pet_names ->> i.item) order by i.item)$a$,
      $b$jsonb_agg(jsonb_strip_nulls(jsonb_build_object('wear', c.pet_wear -> i.item)) || jsonb_build_object('item', i.item, 'name', c.pet_names ->> i.item) order by i.item)$b$, '1', 'pet_wear'],
    array['public.kids_features()', $a$'up2', true$a$, $b$'up2', true, 'petcare2', true$b$, '1', 'petcare2']];
  i int;
begin
  for i in 1 .. array_length(v_p, 1) loop
    d := pg_get_functiondef(v_p[i][1]::regprocedure);
    if position(v_p[i][5] in d) = 0 then
      if (length(d) - length(replace(d, v_p[i][2], ''))) / length(v_p[i][2]) <> v_p[i][4]::int then raise exception 'PATCH % %', i, v_p[i][1]; end if;
      execute replace(d, v_p[i][2], v_p[i][3]);
    end if;
  end loop;
end $patch$;
