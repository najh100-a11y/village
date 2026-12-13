-- 진숲 어린이 마을 — 논물 관리 (2026-12-14)
-- 목사님: "좋아 벼의 수고를 실제에 가깝게 하자" (실제 벼농사는 물 관리가 큰 일인데 마을에서는 물을 한 번만 대면 끝났다).
-- 실제 벼농사의 물 관리 (농촌진흥청 농사로 '고품질 쌀 생산을 위한 벼농사 중간 물관리 요령', 농사로 물 관리 표):
--   모내기 뒤 뿌리내림 때는 물을 깊게 대고, 새끼치기 때는 얕게 댄다.
--   중간 물떼기: 이삭패기 전 40~30일에 5~10일 동안 논바닥이 갈라질(실금이 갈) 정도로 물을 뺀다.
--     헛새끼치기를 억제하고 뿌리 썩음을 막고 뿌리 활력을 높이며, 유해물질을 없애고 쓰러짐을 막는다.
--   물떼기 뒤에는 갑자기 물을 대지 말고 물걸러대기(대고 빼기를 되풀이)로 대고, 이삭 팰 때는 물을 대어 꽃가루받이를 돕는다.
--   완전 물떼기: 이삭 팬 뒤 30~35일 무렵 물을 완전히 뺀다(품질이 좋아지고 농작업이 편해진다).
-- 마을 들판 벼(6일)에서는 이렇게 한다.
--   1) 중간 물떼기: 모내기 뒤 36시간부터 108시간 전까지 '물꼬를 열어 논물 빼기'(drain).
--   2) 다시 물 대기: 물을 뺀 지 12시간이 지나고 다 자라기 전까지 '다시 물 대기'(flood).
--   3) 거두기 전 물 빼기: 120시간(5일)부터 논물을 완전히 뺀다(drain). 논에 물이 차 있으면 거두지 못한다(DRAIN_FIRST).
--      중간 물떼기 뒤 다시 물을 대지 않았으면 논이 이미 말라 있어 바로 거둔다.
--   거두는 양: 밭의 물 주기와 같이 물 관리 두 번(중간 물떼기, 다시 물 대기)을 다 하면 그대로, 한 번이면 20%, 안 하면 40% 준다
--   (벼의 water를 0에서 2로 바꿔 kids__field_yield를 그대로 쓴다. wn = 물 관리 한 횟수).
-- 이미 심어 자라는 벼는 새 규칙 전에 심었으므로 물 관리 두 번을 한 것으로 쳐서(wn = 2) 거둘 양이 줄지 않게 하고, 거두기 전 물 빼기만 하면 된다.

create or replace function public.kids__field_crop(p_crop text)
returns jsonb language sql immutable set search_path to '' as $$
  select case p_crop
    when 'carrot' then '{"kind": "dry", "need": 72, "base": 38, "seed": 3, "water": 2}'::jsonb
    when 'potato' then '{"kind": "dry", "need": 96, "base": 48, "seed": 3, "water": 2}'::jsonb
    when 'wheat' then '{"kind": "dry", "need": 120, "base": 64, "seed": 2, "water": 2}'::jsonb
    when 'rice' then '{"kind": "paddy", "need": 144, "base": 62, "seed": 3, "water": 2}'::jsonb
    else null end
$$;

-- 논물 관리 다음 할 일: {act: 'mid'(중간 물떼기) | 'refill'(다시 물 대기) | 'final'(거두기 전 물 빼기), at: 할 수 있게 되는 때(ms), till: 그때까지만(ms)}
-- 할 일이 없으면 null (아직 심지 않았거나, 물을 다 뺐거나, 중간 물떼기 뒤 물을 다시 대지 않은 채 다 자랐을 때)
create or replace function public.kids__paddy_next(p_st jsonb, p_now bigint)
returns jsonb language sql immutable set search_path to '' as $$
  select case
    when c is null or c->>'kind' <> 'paddy' or s is null then null
    when wn = 0 and fl and g < 108 then jsonb_build_object('act', 'mid', 'at', s + 36 * 3600000, 'till', s + 108 * 3600000)
    when wn = 1 and not fl and g < need then jsonb_build_object('act', 'refill', 'at', coalesce((p_st->>'dt')::bigint, s) + 12 * 3600000, 'till', s + (need * 3600000)::bigint)
    when fl then jsonb_build_object('act', 'final', 'at', s + 120 * 3600000)
    else null end
  from (select public.kids__field_crop(p_st->>'c') c, (p_st->>'s')::bigint s, coalesce((p_st->>'wn')::int, 0) wn,
               coalesce((p_st->>'fl')::boolean, false) fl, public.kids__field_grown(p_st, p_now) g,
               (public.kids__field_crop(p_st->>'c')->>'need')::numeric need) x
$$;
revoke all on function public.kids__paddy_next(jsonb, bigint) from public, anon, authenticated;

-- 땅 모습: 물을 뺀 때(dt)와 논물 관리 다음 할 일(pn)을 함께 보낸다. 함수의 나머지는 그대로 두고 한 줄만 바꾼다
do $$
declare d text := pg_get_functiondef('public.kids__field_view(public.kids_field_plots, uuid, bigint)'::regprocedure);
        a text := $a$'ft', st->'ft', 'hv', st->'hv', 'yt', st->'yt',$a$;
begin
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'kids__field_view anchor'; end if;
  execute replace(d, a, a || $b$ 'dt', st->'dt', 'pn', case when c is not null and c->>'kind' = 'paddy' then public.kids__paddy_next(st, p_now) end,$b$);
end $$;

-- 농사일: 'drain'(논물 빼기)을 더하고, 자라는 벼에 'flood'는 다시 물 대기, 논에 물이 차 있으면 거두지 못한다
create or replace function public.kids_field_work(p_token text, p_plot integer, p_act text, p_crop text default null, p_machine boolean default false)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); p public.kids_field_plots; v_st jsonb; c jsonb; v_now bigint := public.kids__now_ms();
        v_rows int := 0; v_got int := 0; v_hv int; v_yt int; v_done boolean := false; v_crop text; v_mach boolean := coalesce(p_machine, false);
        v_pn jsonb;
begin
  if p_act not in ('plough', 'flood', 'drain', 'sow', 'water', 'weed', 'fert', 'harvest') then raise exception 'BAD_ACT'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_field:' || v_id::text));
  select * into p from public.kids_field_plots where id = p_plot for update;
  if not found then raise exception 'NO_PLOT'; end if;
  if p.owner is distinct from v_id or not (p.how = 'own' or p.until > now() - interval '3 days') then raise exception 'NOT_MINE'; end if;
  if p.how = 'rent' and p.until <= now() and p_act not in ('harvest', 'drain') then raise exception 'RENT_OVER'; end if;
  v_st := p.st;
  c := public.kids__field_crop(v_st->>'c');
  v_crop := v_st->>'c';
  if p_act = 'plough' then
    if c is not null then raise exception 'HAS_CROP'; end if;
    if coalesce((v_st->>'pr')::int, 0) >= 4 then raise exception 'PLOUGHED'; end if;
    if v_mach then
      if not public.kids__field_has(v_id, 'tiller') then raise exception 'NEED_TOOL'; end if;
      v_rows := 4 - coalesce((v_st->>'pr')::int, 0);
    else
      if not public.kids__field_has(v_id, 'hoe') then raise exception 'NEED_TOOL'; end if;
      v_rows := 1;
    end if;
    v_st := jsonb_build_object('pr', coalesce((v_st->>'pr')::int, 0) + v_rows);
  elsif p_act = 'flood' then
    if p.kind <> 'paddy' then raise exception 'BAD_ACT'; end if;
    if c is not null then
      -- 다시 물 대기 (중간 물떼기 뒤, 이삭이 팰 때)
      v_pn := public.kids__paddy_next(v_st, v_now);
      if v_pn is null or v_pn->>'act' <> 'refill' then raise exception 'NO_REFILL'; end if;
      if v_now < (v_pn->>'at')::bigint then raise exception 'TOO_EARLY'; end if;
      v_st := v_st || jsonb_build_object('fl', true, 'wn', 2);
      v_done := true;
    else
      if coalesce((v_st->>'pr')::int, 0) < 4 then raise exception 'NOT_PLOUGHED'; end if;
      if coalesce((v_st->>'fl')::boolean, false) then raise exception 'FLOODED'; end if;
      v_st := v_st || jsonb_build_object('fl', true);
    end if;
  elsif p_act = 'drain' then
    -- 논물 빼기: 중간 물떼기 또는 거두기 전 물 빼기
    if p.kind <> 'paddy' or c is null then raise exception 'BAD_ACT'; end if;
    v_pn := public.kids__paddy_next(v_st, v_now);
    if v_pn is null or v_pn->>'act' not in ('mid', 'final') then raise exception 'NO_DRAIN'; end if;
    if v_now < (v_pn->>'at')::bigint then raise exception 'TOO_EARLY'; end if;
    if v_pn->>'act' = 'mid' then v_st := v_st || jsonb_build_object('fl', false, 'wn', 1, 'dt', v_now);
    else v_st := v_st || jsonb_build_object('fl', false, 'fd', true); end if;
    v_done := true;
  elsif p_act = 'sow' then
    if c is not null then raise exception 'HAS_CROP'; end if;
    if public.kids__field_crop(p_crop) is null or public.kids__field_crop(p_crop)->>'kind' <> p.kind then raise exception 'BAD_CROP'; end if;
    if coalesce((v_st->>'pr')::int, 0) < 4 then raise exception 'NOT_PLOUGHED'; end if;
    if p.kind = 'paddy' and not coalesce((v_st->>'fl')::boolean, false) then raise exception 'NOT_FLOODED'; end if;
    perform public.kids__field_pay(v_id, (public.kids__field_crop(p_crop)->>'seed')::int, 'seed', p_crop);
    v_st := jsonb_build_object('pr', 4, 'fl', p.kind = 'paddy', 'c', p_crop, 's', v_now, 'wn', 0, 'wr', 0, 'wd', 0, 'ft', false, 'hv', 0);
    v_crop := p_crop;
  elsif p_act = 'water' then
    if c is null then raise exception 'NO_CROP_HERE'; end if;
    if p.kind = 'paddy' then raise exception 'BAD_ACT'; end if;
    if public.kids__field_ripe(v_st, v_now) then raise exception 'RIPE'; end if;
    if coalesce((v_st->>'wn')::int, 0) >= (c->>'water')::int then raise exception 'WATER_ENOUGH'; end if;
    if coalesce((v_st->>'wr')::int, 0) = 0 and v_st->'wt' is not null and v_now - (v_st->>'wt')::bigint < 12 * 3600000 then raise exception 'WATERED'; end if;
    if v_mach then
      if not public.kids__field_has(v_id, 'sprinkler') then raise exception 'NEED_TOOL'; end if;
      v_rows := 4 - coalesce((v_st->>'wr')::int, 0);
    else
      if not public.kids__field_has(v_id, 'can') then raise exception 'NEED_TOOL'; end if;
      v_rows := 1;
    end if;
    if coalesce((v_st->>'wr')::int, 0) + v_rows >= 4 then
      v_st := v_st || jsonb_build_object('wr', 0, 'wn', coalesce((v_st->>'wn')::int, 0) + 1, 'wt', v_now);
      v_done := true;
    else
      v_st := v_st || jsonb_build_object('wr', coalesce((v_st->>'wr')::int, 0) + v_rows);
    end if;
  elsif p_act = 'weed' then
    if c is null then raise exception 'NO_CROP_HERE'; end if;
    if v_st->'yt' is not null then raise exception 'HARVESTING'; end if;
    if public.kids__field_weeds(v_st, v_now) <= 0 then raise exception 'NO_WEED'; end if;
    if not public.kids__field_has(v_id, 'hoe') then raise exception 'NEED_TOOL'; end if;
    v_st := v_st || jsonb_build_object('wd', coalesce((v_st->>'wd')::int, 0) + 1);
    v_rows := 1;
  elsif p_act = 'fert' then
    if c is null then raise exception 'NO_CROP_HERE'; end if;
    if public.kids__field_ripe(v_st, v_now) then raise exception 'RIPE'; end if;
    if coalesce((v_st->>'ft')::boolean, false) then raise exception 'FERT_DONE'; end if;
    perform public.kids__field_pay(v_id, public.kids__field_fert(), 'fert', v_crop);
    v_st := v_st || jsonb_build_object('ft', true);
  else
    if c is null then raise exception 'NO_CROP_HERE'; end if;
    if not public.kids__field_ripe(v_st, v_now) then raise exception 'NOT_RIPE'; end if;
    if p.kind = 'paddy' and coalesce((v_st->>'fl')::boolean, false) then raise exception 'DRAIN_FIRST'; end if;
    v_hv := coalesce((v_st->>'hv')::int, 0);
    if v_mach then
      if not public.kids__field_has(v_id, 'combine') then raise exception 'NEED_TOOL'; end if;
      v_rows := 4 - v_hv;
    else
      if not public.kids__field_has(v_id, 'sickle') then raise exception 'NEED_TOOL'; end if;
      v_rows := 1;
    end if;
    v_yt := coalesce((v_st->>'yt')::int, public.kids__field_yield(v_st, v_now));
    v_got := floor(v_yt * (v_hv + v_rows) / 4.0)::int - floor(v_yt * v_hv / 4.0)::int;
    insert into public.kids_crops (child_id, crop, count) values (v_id, v_crop, v_got)
      on conflict (child_id, crop) do update set count = least(999, public.kids_crops.count + excluded.count);
    if v_hv + v_rows >= 4 then
      v_st := jsonb_build_object('pr', 0, 'look', 'stub');
      v_done := true;
      insert into public.kids_field_log (child_id, kind, item, n) values (v_id, 'harvest', v_crop, v_yt);
    else
      v_st := v_st || jsonb_build_object('hv', v_hv + v_rows, 'yt', v_yt);
    end if;
  end if;
  update public.kids_field_plots set st = v_st, updated_at = now() where id = p_plot;
  return public.kids__field_json(v_id) || jsonb_build_object('act', p_act, 'plot', p_plot, 'rows', v_rows, 'got', v_got, 'crop', v_crop,
    'done', v_done, 'crops', public.kids__crops(v_id), 'wact', v_pn->>'act');
end $$;

-- 이미 심어 자라는 벼: 새 규칙 전에 심었으므로 물 관리 두 번을 한 것으로 친다 (거두기 전 물 빼기만 하면 된다)
update public.kids_field_plots set st = st || '{"wn": 2}'::jsonb
 where kind = 'paddy' and st->>'c' = 'rice' and coalesce((st->>'wn')::int, 0) = 0 and coalesce((st->>'fl')::boolean, false);
