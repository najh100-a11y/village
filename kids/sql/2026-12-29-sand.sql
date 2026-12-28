-- 진숲 어린이 마을: 해수욕장 모래놀이 (2026-12-29)
-- 건의함 179번 '해변가에서 모래놀이 할 수 있게 해 주세요'. 목사님이 '모래 파기, 꾸미기, 친구도 보는 모래상'으로 만들라고 했다.
-- 1) 해수욕장 모래 마당 네 칸(slot 0~3). 한 칸에 모래상 하나. 칸 높이 64칸('0'~'5'가 -2~3단)과 놓은 것(많아야 24개, [종류 0~11, 칸 0~63, 방향 0~3])을 남긴다.
--    모양과 규칙은 js/sand-data.js와 같다.
-- 2) 마지막으로 고친 때부터 24시간이 지나면 밀물에 씻긴 셈으로 빈 마당이 되고 누구나 쓴다. 한 아이는 한 마당만 가진다.
-- 3) 남의 모래상은 고치지 못한다. 놀이 마당처럼 그날 말씀 활동을 한 뒤에 만든다(kids__cleared_today). 열매는 주지 않는다.
-- 4) 글을 쓰는 칸이 없어서 아이 글은 남지 않는다. 만든 아이 마을 이름만 친구 화면 이름표에 나온다.
-- 지우는 문장이 없다. 다시 실행해도 된다.

create table if not exists public.kids_sand (
  slot smallint primary key check (slot between 0 and 3),
  child_id uuid references public.kids_children(id) on delete set null,
  data jsonb,
  made_at timestamptz
);
insert into public.kids_sand (slot) values (0), (1), (2), (3) on conflict (slot) do nothing;
alter table public.kids_sand enable row level security;
revoke all on table public.kids_sand from anon, authenticated;

create or replace function public.kids__sand_json(p_me uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'plots', coalesce((select jsonb_agg(jsonb_build_object('slot', s.slot, 'by', coalesce(c.village_name, '친구'), 'me', s.child_id = p_me, 'data', s.data,
        'left', greatest(1, ceil(extract(epoch from (s.made_at + interval '24 hours' - now())) / 3600))) order by s.slot)
      from public.kids_sand s left join public.kids_children c on c.id = s.child_id
     where s.child_id is not null and s.made_at > now() - interval '24 hours'), '[]'::jsonb),
    'mine', (select s.slot from public.kids_sand s where s.child_id = p_me and s.made_at > now() - interval '24 hours' order by s.slot limit 1),
    'cleared', public.kids__cleared_today(p_me))
$$;

create or replace function public.kids_sand(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  return public.kids__sand_json(v_id);
end $$;

create or replace function public.kids_sand_save(p_token text, p_slot integer, p_h text, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); r public.kids_sand; q jsonb; v_cells int[] := '{}'; k int; c int; t int;
begin
  if not public.kids__cleared_today(v_id) then raise exception 'PLAY_LOCKED'; end if;
  if p_slot is null or p_slot not between 0 and 3 or p_h is null or p_h !~ '^[0-5]{64}$' then raise exception 'BAD_SAND'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 24 then raise exception 'BAD_SAND'; end if;
  for q in select * from jsonb_array_elements(p_items) loop
    if jsonb_typeof(q) <> 'array' or jsonb_array_length(q) <> 3 or jsonb_typeof(q->0) <> 'number' or jsonb_typeof(q->1) <> 'number' or jsonb_typeof(q->2) <> 'number' then raise exception 'BAD_SAND'; end if;
    k := (q->>0)::numeric; c := (q->>1)::numeric; t := (q->>2)::numeric;
    if (q->>0)::numeric <> k or (q->>1)::numeric <> c or (q->>2)::numeric <> t or k not between 0 and 11 or c not between 0 and 63 or t not between 0 and 3 or c = any(v_cells) then raise exception 'BAD_SAND'; end if;
    v_cells := v_cells || c;
  end loop;
  perform pg_advisory_xact_lock(hashtext('kids_sand'));
  select * into r from public.kids_sand where slot = p_slot for update;
  if r.child_id is not null and r.child_id <> v_id and r.made_at > now() - interval '24 hours' then raise exception 'SAND_TAKEN'; end if;
  if exists (select 1 from public.kids_sand where child_id = v_id and slot <> p_slot and made_at > now() - interval '24 hours') then raise exception 'SAND_HAS'; end if;
  update public.kids_sand set child_id = v_id, data = jsonb_build_object('h', p_h, 'it', p_items), made_at = now() where slot = p_slot;
  return public.kids__sand_json(v_id) || jsonb_build_object('saved', p_slot);
end $$;

revoke all on function public.kids__sand_json(uuid) from public, anon, authenticated;
revoke all on function public.kids_sand(text), public.kids_sand_save(text, integer, text, jsonb) from public;
grant execute on function public.kids_sand(text), public.kids_sand_save(text, integer, text, jsonb) to anon, authenticated;
