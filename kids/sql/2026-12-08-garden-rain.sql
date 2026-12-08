-- 진숲 어린이 마을: 비가 밭에 물을 준다 (2026-12-08)
-- 마을 날씨는 대구의 지금 날씨를 따른다(js/weather.js, Open-Meteo). 대구에 비(이슬비, 비, 뇌우)가 오면
-- 아이 화면이 kids_garden_rain을 부르고, 물을 줄 수 있는 식물(아직 덜 자랐고, 12시간 안에 물을 받지 않은 것)에 모두 물을 준다.
-- 물 한 번은 손으로 주는 물(kids_garden_water)과 같다: 6시간만큼 더 자라고, 12시간 동안은 다시 줄 수 없다.
-- 서버는 날씨를 모른다. 손으로 하나씩 물을 주는 것과 같은 일이라 따로 막지 않는다.
-- 다시 실행해도 된다. 지우는 문장이 없다.

create or replace function public.kids_garden_rain(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); v_layout jsonb; v_out jsonb := '[]'::jsonb; e jsonb;
        v_now bigint := public.kids__now_ms(); v_n int := 0;
begin
  select layout into v_layout from public.kids_homes where child_id = v_id for update;
  if v_layout is null or jsonb_typeof(v_layout) <> 'array' then return jsonb_build_object('n', 0, 'plants', '[]'::jsonb, 'now', v_now); end if;
  for e in select x from jsonb_array_elements(v_layout) x loop
    if left(e->>'k', 2) = 's_' and public.kids__crop(e->>'k') is not null
       and public.kids__grown_h(e) < public.kids__need_h(e)
       and (e->'w' is null or v_now - (e->>'w')::bigint >= 12 * 3600000) then
      e := e || jsonb_build_object('g', coalesce((e->>'g')::numeric, 0) + 6, 'w', v_now);
      v_n := v_n + 1;
    end if;
    v_out := v_out || jsonb_build_array(e);
  end loop;
  if v_n > 0 then update public.kids_homes set layout = v_out, updated_at = now() where child_id = v_id; end if;
  return jsonb_build_object('n', v_n, 'now', v_now,
    'plants', (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', x->'id', 't', x->'t', 'g', x->'g', 'w', x->'w', 'n', x->'n'))), '[]'::jsonb)
                 from jsonb_array_elements(v_out) x where left(x->>'k', 2) = 's_'));
end $$;
revoke all on function public.kids_garden_rain(text) from public;
grant execute on function public.kids_garden_rain(text) to anon, authenticated;
notify pgrst, 'reload schema';
