-- 진숲 어린이 마을 — 탈것 되팔기 (2026-12-22)
-- 건의함 '탈 것도 팔 수 있게 해 주세요'에 목사님이 "탈 것은 되팔기 가능하게 해주고"라고 정했다.
-- 그 아이가 그 탈것을 살 때 실제로 낸 값(kids_shop_log의 마지막 기록)의 절반(버림)을 돌려준다. 원래 값의 절반이 아니라서,
-- 반값 할인 때 사서 되팔아도 늘 손해라 사고팔기를 되풀이할 까닭이 없다.
-- 진숲 자동차가 되사는 것이라 그 값은 자동차 회사 통장에서 나간다(kids_ledger 'car' 'stuff'). 번 열매(십일조 셈)와 하루 팔기 한도에는 세지 않는다.
-- 색과 단 부품 기록은 남겨 두어, 같은 탈것을 다시 사면 그 모습 그대로다. 산 부품은 그대로 내 것이다. 지우는 문장이 없다(수를 0으로 바꾼다).

alter table public.kids_sell_log drop constraint if exists kids_sell_log_kind_check;
alter table public.kids_sell_log add constraint kids_sell_log_kind_check check (kind in ('fish', 'bug', 'treasure', 'crop', 'pet', 'trade', 'veh'));

-- 가진 탈것마다 되팔 때 받는 열매 { 탈것 id: 열매 }
create or replace function public.kids__veh_resale(p_child uuid)
returns jsonb language sql stable security definer set search_path to '' as $function$
  select coalesce(jsonb_object_agg(i.item, greatest(1, floor(coalesce(
      (select l.price from public.kids_shop_log l where l.child_id = p_child and l.item = i.item order by l.created_at desc, l.id desc limit 1),
      public.kids__item_price(i.item)) / 2.0)::int)), '{}'::jsonb)
    from public.kids_items i where i.child_id = p_child and i.count > 0 and public.kids__veh_class(i.item) is not null
$function$;
revoke all on function public.kids__veh_resale(uuid) from public, anon, authenticated;

create or replace function public.kids_vehicle_sell(p_token text, p_item text)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_got int;
begin
  perform set_config('kids.no_income', '1', true); -- 번 열매로 세지 않는다
  if public.kids__veh_class(p_item) is null then raise exception 'BAD_ITEM'; end if;
  perform 1 from public.kids_children where id = v_id for update;
  v_got := (public.kids__veh_resale(v_id)->>p_item)::int;
  if v_got is null then raise exception 'NO_VEH'; end if;
  update public.kids_items set count = 0 where child_id = v_id and item = p_item and count > 0;
  if not found then raise exception 'NO_VEH'; end if;
  update public.kids_children set fruits = fruits + v_got where id = v_id;
  insert into public.kids_sell_log (child_id, kind, item, n, fruits) values (v_id, 'veh', p_item, 1, v_got);
  perform public.kids__book('car', public.kids__today(), 'stuff', -v_got, 1, p_item, v_id);
  return public.kids_shop(p_token) || jsonb_build_object('got', v_got);
end $function$;
revoke all on function public.kids_vehicle_sell(text, text) from public;
grant execute on function public.kids_vehicle_sell(text, text) to anon, authenticated;

do $patch$
declare d text; f text; a constant text := $a$'looks', public.kids__veh_looks(v_id));$a$; b constant text := $b$kind <> 'pet'$b$;
begin
  -- 상점 자료에 되팔 때 받는 열매를 더한다
  d := pg_get_functiondef('public.kids_shop(text)'::regprocedure);
  if position('kids__veh_resale' in d) = 0 then
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'PATCH kids_shop'; end if;
    execute replace(d, a, $c$'looks', public.kids__veh_looks(v_id), 'resale', public.kids__veh_resale(v_id));$c$);
  end if;
  -- 하루 팔기 한도를 셈하는 함수마다 탈것도 동물처럼 뺀다
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.prokind = 'f' and p.proname like 'kids%' and p.proname <> 'kids__veh_resale'
              and pg_get_functiondef(p.oid) like '%kids_sell_log%' and pg_get_functiondef(p.oid) like '%kind <> ''pet''%' loop
    execute replace(pg_get_functiondef(f::regprocedure), b, $c$kind not in ('pet', 'veh')$c$);
  end loop;
end $patch$;
