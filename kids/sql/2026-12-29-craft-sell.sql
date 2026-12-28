-- 진숲 어린이 마을: 작업실 작품을 마을에 팔기 (2026-12-29)
-- 목사님: "작업실에서 만든 것을 판매할 수 있게 해줘". 누구에게 팔지 여쭙자 '마을에 팔기', 값은 '등급별 정해진 값'(견습생 5, 숙련공 10, 장인 20)을 골랐다.
-- 1) 만든 아이가 아직 가지고 있는 작품(선물하지 않았고 집에 놓지 않은 것)을 마을에 판다. 친구가 선물해 준 작품은 팔지 않는다.
-- 2) 값은 작품 등급으로 정한다: 견습생 작품 5, 숙련공 작품 10, 장인 작품 20개 (kids__craft_items의 lv).
-- 3) 열매는 마을 살림이 낸다. 자격 수당과 같이 마을 살림이 30개 아래로 내려갈 때는 살림에서 빼지 않는다 (아이는 똑같이 받는다).
-- 4) 판 작품은 가방에서 빠지고, 만든 기록에는 '마을에 팔았어요'로 남는다 (kids_crafts.sold_at, sold_price).
-- 지우는 문장이 없다. 다시 실행해도 된다.

alter table public.kids_crafts add column if not exists sold_at timestamptz;
alter table public.kids_crafts add column if not exists sold_price int;

create or replace function public.kids__craft_price(p_item text)
returns integer language sql immutable set search_path = '' as $$
  select case lv when 0 then 5 when 1 then 10 when 2 then 20 end from public.kids__craft_items() where item = p_item
$$;

create or replace function public.kids_craft_sell(p_token text, p_id bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); r public.kids_crafts; v_have int; v_put int; v_price int;
begin
  perform pg_advisory_xact_lock(hashtext('kids_gift:' || v_id::text)); -- 선물하기와 같은 자물쇠
  select * into r from public.kids_crafts where id = p_id and maker = v_id for update;
  if not found or r.owner <> v_id or r.sold_at is not null then raise exception 'CRAFT_GONE'; end if;
  select count into v_have from public.kids_items where child_id = v_id and item = r.item for update;
  select count(*) into v_put from public.kids_homes h, jsonb_array_elements(coalesce(h.layout, '[]'::jsonb)) e where h.child_id = v_id and e->>'k' = r.item;
  if coalesce(v_have, 0) < 1 then raise exception 'CRAFT_GONE'; end if;
  if v_have <= v_put then raise exception 'CRAFT_PLACED'; end if;
  v_price := public.kids__craft_price(r.item);
  if v_price is null then raise exception 'CRAFT_GONE'; end if;
  update public.kids_items set count = count - 1 where child_id = v_id and item = r.item;
  update public.kids_crafts set sold_at = now(), sold_price = v_price where id = r.id;
  update public.kids_children set fruits = fruits + v_price where id = v_id;
  if (select coalesce(sum(amount), 0) from public.kids_ledger where account = 'village') - v_price >= 30 then
    perform public.kids__book('village', public.kids__today(), 'stuff', -v_price, 1, 'craft', v_id);
  end if;
  return public.kids__career_json(v_id) || jsonb_build_object('sold', r.item, 'price', v_price);
end $$;

revoke all on function public.kids__craft_price(text) from public, anon, authenticated;
revoke all on function public.kids_craft_sell(text, bigint) from public;
grant execute on function public.kids_craft_sell(text, bigint) to anon, authenticated;

-- 판 작품: 선물하지 못하게, 집 이름표 목록에서 빼고, 만든 기록에 '팔았어요'와 값을 싣는다
do $$
declare d text; r record; n int;
begin
  for r in select * from (values
    ('public.kids_craft_give(text, bigint, uuid, text)', 'if not found or r.owner <> v_id then raise exception ''CRAFT_GONE''; end if;', 'if not found or r.owner <> v_id or r.sold_at is not null then raise exception ''CRAFT_GONE''; end if;', 'r.sold_at is not null'),
    ('public.kids__craft_names(uuid)', 'where k.owner = p_child group by', 'where k.owner = p_child and k.sold_at is null group by', 'k.sold_at is null'),
    ('public.kids__craft_json(uuid)', '''to'', case when k.owner <> p_me then', '''sold'', k.sold_price, ''to'', case when k.owner <> p_me then', '''sold'', k.sold_price')
  ) x(f, a, b, mark) loop
    d := pg_get_functiondef(r.f::regprocedure);
    if position(r.mark in d) > 0 then continue; end if;
    n := (length(d) - length(replace(d, r.a, ''))) / length(r.a);
    if n <> 1 then raise exception 'PATCH % %', r.f, n; end if;
    execute replace(d, r.a, r.b);
  end loop;
end $$;
