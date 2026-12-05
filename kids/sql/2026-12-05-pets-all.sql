-- 진숲 어린이 마을: 애완동물을 수 제한 없이 데리고 다니기 (2026-12-05)
-- 예전에는 세 마리까지였다(sql/2026-11-03-pets-multi-sell-gift.sql). 이제 가진 동물은 모두 함께 다닐 수 있다.
-- 1) kids_children.pets 검사: 세 마리까지 → 100마리까지(같은 동물은 한 번, 가진 동물만 고르므로 사실상 제한이 없다.
--    100은 이상한 값이 들어오지 않게 막는 울타리일 뿐이다. 2026-12-05 기준 애완동물은 35가지다)
-- 2) kids_pets_set: 세 마리를 넘으면 BAD_PETS 내던 것을 100마리로
-- 3) kids_pet_gift: 선물 받은 동물은 받는 친구가 세 마리보다 적게 데리고 다닐 때만 따라다녔는데, 이제 늘 따라다닌다
--    (지금 서버 정의를 읽어 'cardinality(pets) < 3 and '만 지운다. 못 찾으면 멈춘다)
-- 4) 기능 목록에 petsall을 더한다. 화면은 이것이 있을 때만 세 마리 제한을 푼다
-- 다시 실행해도 된다.

alter table public.kids_children drop constraint if exists kids_children_pets_check;
alter table public.kids_children add constraint kids_children_pets_check check (cardinality(pets) <= 100);

create or replace function public.kids_pets_set(p_token text, p_pets text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_pets text[] := coalesce(p_pets, '{}'); c public.kids_children;
begin
  if cardinality(v_pets) > 100 or array_position(v_pets, null) is not null
     or cardinality(v_pets) <> (select count(distinct x) from unnest(v_pets) x) then
    raise exception 'BAD_PETS';
  end if;
  if exists (select 1 from unnest(v_pets) x where left(x, 4) <> 'pet_' or not exists (select 1 from public.kids_items
      where child_id = v_id and item = x and count > 0)) then
    raise exception 'NO_PET';
  end if;
  update public.kids_children set pets = v_pets, pet = v_pets[1] where id = v_id returning * into c;
  return jsonb_build_object('pet', c.pet, 'pets', public.kids__pets_json(c.pets, c.pet_names));
end $$;
revoke all on function public.kids_pets_set(text, text[]) from public;
grant execute on function public.kids_pets_set(text, text[]) to anon, authenticated;

do $patch$
declare d text; n int;
begin
  d := pg_get_functiondef('public.kids_pet_gift(text,uuid,text,text)'::regprocedure);
  if position('cardinality(pets) < 3 and ' in d) > 0 then
    n := (length(d) - length(replace(d, 'cardinality(pets) < 3 and ', ''))) / length('cardinality(pets) < 3 and ');
    if n <> 1 then raise exception 'PATCH kids_pet_gift %', n; end if;
    execute replace(d, 'cardinality(pets) < 3 and ', '');
  end if;
  d := pg_get_functiondef('public.kids_features()'::regprocedure);
  if position('petsall' in d) = 0 then
    n := (length(d) - length(replace(d, '''xmashome'', true)', ''))) / length('''xmashome'', true)');
    if n <> 1 then raise exception 'PATCH kids_features %', n; end if;
    execute replace(d, '''xmashome'', true)', '''xmashome'', true, ''petsall'', true)');
  end if;
end $patch$;
