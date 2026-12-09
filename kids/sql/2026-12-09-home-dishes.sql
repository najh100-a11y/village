-- 진숲 어린이 마을 — 우리 집 식탁에 요리 차리기 (2026-12-09)
-- 목사님: "집에서 요리하고 자기 식탁에 올릴 수 있게 해줘".
-- 집 주방에서 요리(마음대로 요리, 요리책 요리)를 마치면 내 집 식탁 자리에 차려 둔다.
-- 식탁(h_dtable)은 접시 네 자리, 피크닉 탁자(y_picnic)는 두 자리, 동그란 탁자(h_table)는 한 자리다.
-- 자리마다 요리 하나만 놓인다 (같은 자리에 새로 차리면 바뀐다). 치우면 on_table이 false가 된다(줄을 지우지 않는다).
-- 집 식탁 요리는 보는 요리다. 마을 식탁에 오르지 않고, 먹어도 배가 차지 않는다(빵과 마을 식탁 친구 요리로 배를 채운다).
-- 친구가 놀러 오면(kids_home_visit와 같은 조건) 차린 요리를 볼 수 있다.

create table if not exists public.kids_home_dishes (
  child_id uuid not null references public.kids_children(id) on delete cascade,
  table_id text not null check (char_length(table_id) between 1 and 24),
  slot smallint not null check (slot between 0 and 3),
  name text not null,
  kind text not null,
  items text[] not null,
  on_table boolean not null default true,
  made_at timestamptz not null default now(),
  primary key (child_id, table_id, slot)
);
alter table public.kids_home_dishes enable row level security;
revoke all on public.kids_home_dishes from anon, authenticated;

-- 탁자마다 차릴 수 있는 자리 수 (js/home.js DISH_SLOTS와 같다)
create or replace function public.kids__dish_slots(p_kind text) returns int
language sql immutable set search_path to '' as $$
  select case p_kind when 'h_dtable' then 4 when 'y_picnic' then 2 when 'h_table' then 1 else 0 end
$$;

-- 요리 차리기: 내 집 배치(layout)에 있는 탁자의 빈자리나 차린 자리에 놓는다
-- p_kind: 'soup', 'fry', 'grill', 'salad'(마음대로 요리. p_items 재료 1~4개) 또는 'recipe'(요리책 요리. p_items = [요리 id], 한 번 이상 만든 요리만)
create or replace function public.kids_home_dish_put(p_token text, p_table text, p_slot integer, p_name text, p_kind text, p_items text[])
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_layout jsonb; v_k text; v_item text; v_name text;
        v_fridge text[] := array['potato','carrot','onion','tomato','mushroom','cabbage','paprika','egg','rice','bread','manna','lentil','flour','apple','grape','honey'];
        v_recipes jsonb := '{"manna": "만나 과자", "lentil": "붉은 콩죽", "fishbread": "숯불 생선과 빵", "barley": "보리빵 도시락", "matzah": "누룩 없는 빵"}'::jsonb;
begin
  if not public.kids__cleared_today(v_id) then raise exception 'PLAY_LOCKED'; end if;
  if p_table is null or char_length(p_table) not between 1 and 24 or p_slot is null then raise exception 'BAD_DISH'; end if;
  select layout into v_layout from public.kids_homes where child_id = v_id;
  select a->>'k' into v_k from jsonb_array_elements(coalesce(v_layout, '[]'::jsonb)) a where a->>'id' = p_table limit 1;
  if v_k is null or public.kids__dish_slots(v_k) = 0 then raise exception 'NO_TABLE'; end if;
  if p_slot < 0 or p_slot >= public.kids__dish_slots(v_k) then raise exception 'BAD_DISH'; end if;
  if p_kind = 'recipe' then
    if p_items is null or coalesce(array_length(p_items, 1), 0) <> 1 or not (v_recipes ? p_items[1]) then raise exception 'BAD_DISH'; end if;
    if not exists (select 1 from public.kids_cook c where c.child_id = v_id and c.recipe = p_items[1] and c.times > 0) then raise exception 'BAD_DISH'; end if;
    v_name := v_recipes->>p_items[1];
  elsif p_kind in ('soup', 'fry', 'grill', 'salad') then
    if p_items is null or coalesce(array_length(p_items, 1), 0) < 1 or array_length(p_items, 1) > 4 then raise exception 'BAD_DISH'; end if;
    foreach v_item in array p_items loop
      if v_item = any (v_fridge) then continue; end if;
      if v_item like 'fish\_%' and exists (
        select 1 from public.kids_fish f join public.kids_fish_kinds k on k.id = f.fish
         where f.child_id = v_id and k.rarity >= 0 and 'fish_' || k.id = v_item) then continue; end if;
      raise exception 'BAD_DISH';
    end loop;
    v_name := left(public.kids__chat_clean(coalesce(p_name, '')), 16);
    if char_length(v_name) = 0 then v_name := '나의 요리'; end if;
  else
    raise exception 'BAD_DISH';
  end if;
  if exists (select 1 from public.kids_home_dishes where child_id = v_id and made_at > now() - interval '3 seconds') then
    raise exception 'TOO_FAST';
  end if;
  insert into public.kids_home_dishes (child_id, table_id, slot, name, kind, items, on_table, made_at)
    values (v_id, p_table, p_slot, v_name, p_kind, p_items, true, now())
    on conflict (child_id, table_id, slot) do update
      set name = excluded.name, kind = excluded.kind, items = excluded.items, on_table = true, made_at = now();
  return jsonb_build_object('table', p_table, 'slot', p_slot, 'name', v_name, 'kind', p_kind, 'items', to_jsonb(p_items));
end $$;

-- 치우기: 내 탁자 자리의 요리를 내린다
create or replace function public.kids_home_dish_clear(p_token text, p_table text, p_slot integer)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  update public.kids_home_dishes set on_table = false where child_id = v_id and table_id = p_table and slot = p_slot;
  return jsonb_build_object('ok', true);
end $$;

-- 집 식탁 요리 보기: 내 집이나 놀러 간 친구 집 (지금 배치에 있는 탁자의 자리만)
create or replace function public.kids_home_dishes(p_token text, p_child uuid default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_host uuid := coalesce(p_child, v_id); v_layout jsonb;
begin
  if v_host <> v_id and not public.kids__home_open(v_host) then raise exception 'HOME_LOCKED'; end if;
  select layout into v_layout from public.kids_homes where child_id = v_host;
  return coalesce((select jsonb_agg(jsonb_build_object('table', d.table_id, 'slot', d.slot, 'name', d.name, 'kind', d.kind, 'items', to_jsonb(d.items),
           'at', (extract(epoch from d.made_at) * 1000)::bigint) order by d.table_id, d.slot)
      from public.kids_home_dishes d
     where d.child_id = v_host and d.on_table
       and exists (select 1 from jsonb_array_elements(coalesce(v_layout, '[]'::jsonb)) a
                    where a->>'id' = d.table_id and d.slot < public.kids__dish_slots(a->>'k'))), '[]'::jsonb);
end $$;

revoke all on function public.kids__dish_slots(text) from public, anon, authenticated;
revoke all on function public.kids_home_dish_put(text, text, integer, text, text, text[]), public.kids_home_dish_clear(text, text, integer),
  public.kids_home_dishes(text, uuid) from public;
grant execute on function public.kids_home_dish_put(text, text, integer, text, text, text[]), public.kids_home_dish_clear(text, text, integer),
  public.kids_home_dishes(text, uuid) to anon, authenticated;
