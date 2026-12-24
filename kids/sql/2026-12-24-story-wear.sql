-- 진숲 어린이 마을 — 성경 이야기 옷: 다윗 한 벌, 에스더 한 벌 (2026-12-24)
-- 목사님: '콜라보 옷도 진행해 보자'. 정해진 말씀 구절의 도장(암송 통과)을 받은 아이만 살 수 있다.
-- 1) 상점에 여섯 가지를 더한다: 다윗의 목동 옷·목동 두건·다윗의 수금(시편 23편 1절), 에스더의 예복·면류관·긴 겉옷(여호수아 1장 9절)
-- 2) kids__wear_verse: 물건마다 도장이 필요한 구절. 구절을 바꾸려면 이 함수와 js/wardrobe.js의 STORY_SETS를 함께 고친다.
--    구절이 마을에 없거나 숨겨졌으면 막지 않는다.
-- 3) 지금 서버 함수는 정의를 읽어 바꿀 자리가 꼭 맞을 때만 고친다. 이미 있으면 건너뛴다. 지우는 문장이 없다.

do $chk$
declare d text; a constant text := $a$'pw_angel'::text]$a$;
begin
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_items_item_check' and conrelid = 'public.kids_items'::regclass;
  if position('av_shepherd' in d) = 0 then
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'PATCH kids_items_item_check'; end if;
    d := replace(d, a, $b$'pw_angel'::text, 'av_shepherd'::text, 'av_headwrap'::text, 'av_harp'::text, 'av_queen'::text, 'av_royal'::text, 'av_mantle'::text]$b$);
    execute 'alter table public.kids_items drop constraint kids_items_item_check';
    execute 'alter table public.kids_items add constraint kids_items_item_check ' || d;
  end if;
end $chk$;

create or replace function public.kids__wear_verse(p_item text)
returns text language sql immutable set search_path = '' as $$
  select case p_item when 'av_shepherd' then '시편 23편 1절' when 'av_headwrap' then '시편 23편 1절' when 'av_harp' then '시편 23편 1절' when 'av_queen' then '여호수아 1장 9절' when 'av_royal' then '여호수아 1장 9절' when 'av_mantle' then '여호수아 1장 9절' else null end
$$;
revoke all on function public.kids__wear_verse(text) from public, anon, authenticated;

-- 이 아이에게 아직 잠긴 물건 { 물건: 구절 }
create or replace function public.kids__verse_locks(p_child uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(i, public.kids__wear_verse(i)), '{}'::jsonb)
    from unnest(array['av_shepherd', 'av_headwrap', 'av_harp', 'av_queen', 'av_royal', 'av_mantle']) i
   where exists (select 1 from public.kids_verses v where v.ref = public.kids__wear_verse(i) and v.is_published)
     and not exists (select 1 from public.kids_verses v join public.kids_memory m on m.verse_id = v.id
                      where v.ref = public.kids__wear_verse(i) and m.child_id = p_child and m.passed_at is not null)
$$;
revoke all on function public.kids__verse_locks(uuid) from public, anon, authenticated;

do $patch$
declare d text;
  -- (고칠 함수, 찾을 글, 바꿀 글, 나와야 하는 횟수, 이미 고쳤는지 보는 글)
  v_p constant text[][] := array[
    array['public.kids__item_price(text)', $a$when 'pw_angel' then 14 else null end$a$, $b$when 'pw_angel' then 14 when 'av_shepherd' then 12 when 'av_headwrap' then 8 when 'av_harp' then 15 when 'av_queen' then 15 when 'av_royal' then 12 when 'av_mantle' then 10 else null end$b$, '1', 'av_shepherd'],
    array['public.kids_shop(text)', $a$('pw_angel', 14)) t(i, p))$a$, $b$('pw_angel', 14), ('av_shepherd', 12), ('av_headwrap', 8), ('av_harp', 15), ('av_queen', 15), ('av_royal', 12), ('av_mantle', 10)) t(i, p))$b$, '2', 'av_shepherd'],
    array['public.kids_shop(text)', $a$'resale', public.kids__veh_resale(v_id));$a$, $b$'resale', public.kids__veh_resale(v_id), 'locks', public.kids__verse_locks(v_id));$b$, '1', 'kids__verse_locks'],
    array['public.kids_shop_buy(text, text, integer)', $a$  select coalesce((select count from public.kids_items where child_id = v_id and item = p_item), 0) into v_have;$a$,
      $b$  if public.kids__wear_verse(p_item) is not null and public.kids__verse_locks(v_id) ? p_item then raise exception 'NEED_VERSE'; end if;
  select coalesce((select count from public.kids_items where child_id = v_id and item = p_item), 0) into v_have;$b$, '1', 'NEED_VERSE'],
    array['public.kids__wear_item(text, text)', $a$when 'hair:sangtu' then 'av_h_sangtu' else null end$a$, $b$when 'hair:sangtu' then 'av_h_sangtu' when 'outfit:shepherd' then 'av_shepherd' when 'hat:headwrap' then 'av_headwrap' when 'back:harp' then 'av_harp' when 'outfit:queen' then 'av_queen' when 'hat:royal' then 'av_royal' when 'back:mantle' then 'av_mantle' else null end$b$, '1', 'av_shepherd'],
    array['public.kids_features()', $a$'petcare2', true$a$, $b$'petcare2', true, 'story', true$b$, '1', '''story''']];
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
