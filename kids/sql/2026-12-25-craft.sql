-- 진숲 어린이 마을 — 직업의 유익: 숙련될수록 커지는 수당, 자격증이 있어야 만드는 직업 작품 (2026-12-25)
-- 목사님: "자격증 따면 나름의 유익이 있어야 하는 거 아닌가", "숙련될수록 열매를 더 많이 번다든지", 작업실 제안에는 "위에 너의 제안도 괜찮고"
-- 1) 자격 수당: 견습생 1개, 숙련공 2개, 장인 3개 (선생님이 정한 첫 수당에 등급마다 1개씩 더한다. 첫 수당이 0이면 모두 0)
-- 2) 수당은 마을 살림이 낸다. 마을 살림이 30개 아래로 내려갈 때는 살림에서 빼지 않는다 (밖에서 도와준 셈. 아이는 똑같이 받는다)
-- 3) 직업 작품: 지금 직업으로 일주일(월요일부터 토요일)에 하나. 견습생, 숙련공, 장인이 되면 만들 수 있는 것이 하나씩 는다. 직업마다 셋, 모두 스물하나
-- 4) 작품은 만든 아이가 집에 놓거나 친구에게 한 번 선물한다. 누가 만들었는지 남는다. 사고팔지 않는다
-- 5) 장인은 이름표가 금빛이다 (avatar의 jl. 서버가 정한다)
-- 지우는 문장이 없다.

create table if not exists public.kids_crafts (
  id bigint generated always as identity primary key,
  maker uuid references public.kids_children(id) on delete set null,
  owner uuid not null references public.kids_children(id) on delete cascade,
  item text not null check (item ~ '^[hy]_j_[a-z]{2,10}$'),
  job text not null,
  week date not null, -- 만든 주의 월요일
  made_at timestamptz not null default now(),
  gift_at timestamptz,
  msg text check (msg in ('thanks', 'bday', 'cheer', 'play', 'bless', 'best')),
  seen_at timestamptz,
  unique (maker, week)
);
create index if not exists kids_crafts_owner on public.kids_crafts (owner);
alter table public.kids_crafts enable row level security;
revoke all on public.kids_crafts from anon, authenticated;

create or replace function public.kids__craft_items()
returns table (item text, job text, lv int) language sql immutable set search_path = '' as $$
  values ('h_j_horse', 'wood', 0), ('h_j_train', 'wood', 1), ('h_j_harp', 'wood', 2),
    ('h_j_star', 'power', 0), ('y_j_string', 'power', 1), ('h_j_menorah', 'power', 2),
    ('h_j_car', 'car', 0), ('h_j_gear', 'car', 1), ('h_j_show', 'car', 2),
    ('y_j_stone', 'build', 0), ('y_j_wall', 'build', 1), ('y_j_gate', 'build', 2),
    ('h_j_boat', 'ship', 0), ('h_j_bottle', 'ship', 1), ('h_j_ark', 'ship', 2),
    ('h_j_cake', 'bake', 0), ('h_j_bread', 'bake', 1), ('h_j_house', 'bake', 2),
    ('h_j_lamp', 'oil', 0), ('h_j_drop', 'oil', 1), ('h_j_five', 'oil', 2)
$$;

-- 등급: 0 견습생, 1 숙련공, 2 장인
create or replace function public.kids__career_lv(p_n integer)
returns integer language sql stable security definer set search_path = '' as $$
  select case when coalesce(p_n, 0) >= (L->>1)::int then 2 when coalesce(p_n, 0) >= (L->>0)::int then 1 else 0 end from (select public.kids__career_conf()->'levels' L) x
$$;
create or replace function public.kids__career_bonus(p_child uuid, p_acc text)
returns integer language sql stable security definer set search_path = '' as $$
  select coalesce((select case when (c->>'on')::boolean and k.job = p_acc and (c->>'bonus')::int > 0 then (c->>'bonus')::int + public.kids__career_lv((k.certs->k.job->>'n')::int) else 0 end
    from public.kids_careers k, public.kids__career_conf() c where k.child_id = p_child), 0)
$$;
create or replace function public.kids__career_mini(p_child uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('job', k.job, 'bonus', public.kids__career_bonus(p_child, k.job)) from public.kids_careers k where k.child_id = p_child and k.job is not null), '{}'::jsonb)
$$;

create or replace function public.kids__career_avatar(p_child uuid, p_job text, p_work boolean)
returns void language sql security definer set search_path = '' as $$
  update public.kids_children set avatar = (avatar - 'job' - 'work' - 'jl') || case when p_job is null then '{}'::jsonb else jsonb_build_object('job', p_job)
    || case when p_work then '{"work": 1}'::jsonb else '{}'::jsonb end
    || coalesce((select case when public.kids__career_lv((k.certs->p_job->>'n')::int) = 2 then '{"jl": 2}'::jsonb end from public.kids_careers k where k.child_id = p_child), '{}'::jsonb) end
   where id = p_child and avatar is not null
$$;

create or replace function public.kids__career_work(p_child uuid, p_acc text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare k public.kids_careers; L jsonb := public.kids__career_conf()->'levels'; n int; v_up boolean; r jsonb;
begin
  select * into k from public.kids_careers where child_id = p_child for update;
  if not found or not (k.certs ? p_acc) then return '{}'::jsonb; end if;
  n := coalesce((k.certs->p_acc->>'n')::int, 0) + 1;
  v_up := n in ((L->>0)::int, (L->>1)::int);
  update public.kids_careers set certs = jsonb_set(certs, array[p_acc, 'n'], to_jsonb(n)) where child_id = p_child;
  r := jsonb_build_object('acc', p_acc, 'n', n, 'up', v_up);
  if v_up and k.job = p_acc then -- 등급이 오르면 수당과 이름표가 바뀐다
    perform public.kids__career_avatar(p_child, k.job, (select coalesce(avatar->>'work', '0') = '1' from public.kids_children where id = p_child));
    r := r || jsonb_build_object('bonus', public.kids__career_bonus(p_child, k.job), 'avatar', (select avatar from public.kids_children where id = p_child));
  end if;
  return r;
end $$;

-- 작품 물건마다 만든 아이 이름 (집에서 작품을 눌렀을 때 보인다)
create or replace function public.kids__craft_names(p_child uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(item, names), '{}'::jsonb) from (select k.item, jsonb_agg(coalesce(c.village_name, '친구') order by k.made_at) names
    from public.kids_crafts k left join public.kids_children c on c.id = k.maker where k.owner = p_child group by k.item) x
$$;
create or replace function public.kids__craft_json(p_me uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('used', exists (select 1 from public.kids_crafts where maker = p_me and week = date_trunc('week', public.kids__today())::date),
    'mine', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'item', k.item, 'at', (k.made_at at time zone 'Asia/Seoul')::date, 'to', case when k.owner <> p_me then coalesce(c.village_name, '친구') end) order by k.id desc), '[]'::jsonb)
      from (select * from public.kids_crafts where maker = p_me order by id desc limit 40) k left join public.kids_children c on c.id = k.owner),
    'got', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'item', k.item, 'from', coalesce(c.village_name, '친구')) order by k.id desc), '[]'::jsonb)
      from (select * from public.kids_crafts where owner = p_me and maker is distinct from p_me order by id desc limit 40) k left join public.kids_children c on c.id = k.maker))
$$;

create or replace function public.kids_craft_make(p_token text, p_item text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); k public.kids_careers; v_today date := public.kids__today(); it record; v_new bigint;
begin
  if not (public.kids__career_conf()->>'on')::boolean then raise exception 'CAREER_OFF'; end if;
  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;
  select * into k from public.kids_careers where child_id = v_id for update;
  if not found or k.job is null then raise exception 'NEED_CERT'; end if;
  select * into it from public.kids__craft_items() c where c.item = p_item;
  if not found or it.job <> k.job then raise exception 'CRAFT_JOB'; end if;
  if public.kids__career_lv((k.certs->k.job->>'n')::int) < it.lv then raise exception 'CRAFT_LEVEL'; end if;
  if coalesce((select count from public.kids_items where child_id = v_id and item = p_item), 0) >= 99 then raise exception 'CRAFT_FULL'; end if;
  insert into public.kids_crafts (maker, owner, item, job, week) values (v_id, v_id, p_item, k.job, date_trunc('week', v_today)::date) on conflict (maker, week) do nothing returning id into v_new;
  if v_new is null then raise exception 'CRAFT_WEEK'; end if;
  insert into public.kids_items (child_id, item, count) values (v_id, p_item, 1) on conflict (child_id, item) do update set count = public.kids_items.count + 1;
  return public.kids__career_json(v_id) || jsonb_build_object('made', v_new);
end $$;

create or replace function public.kids_craft_give(p_token text, p_id bigint, p_to uuid, p_msg text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); r public.kids_crafts; v_have int; v_put int;
begin
  if p_to is null or p_to = v_id or not exists (select 1 from public.kids_children where id = p_to and village_name is not null) then raise exception 'NOT_FOUND'; end if;
  if coalesce(p_msg, '') not in ('thanks', 'bday', 'cheer', 'play', 'bless', 'best') then raise exception 'BAD_GIFT'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_gift:' || v_id::text));
  select * into r from public.kids_crafts where id = p_id and maker = v_id for update;
  if not found or r.owner <> v_id then raise exception 'CRAFT_GONE'; end if;
  select count into v_have from public.kids_items where child_id = v_id and item = r.item for update;
  select count(*) into v_put from public.kids_homes h, jsonb_array_elements(coalesce(h.layout, '[]'::jsonb)) e where h.child_id = v_id and e->>'k' = r.item;
  if coalesce(v_have, 0) < 1 then raise exception 'CRAFT_GONE'; end if;
  if v_have <= v_put then raise exception 'CRAFT_PLACED'; end if;
  if coalesce((select count from public.kids_items where child_id = p_to and item = r.item), 0) >= 99 then raise exception 'CRAFT_FULL'; end if;
  update public.kids_items set count = count - 1 where child_id = v_id and item = r.item;
  insert into public.kids_items (child_id, item, count) values (p_to, r.item, 1) on conflict (child_id, item) do update set count = public.kids_items.count + 1;
  update public.kids_crafts set owner = p_to, gift_at = now(), msg = p_msg where id = r.id;
  return public.kids__career_json(v_id) || jsonb_build_object('gave', r.item);
end $$;

-- 새로 받은 작품 알리기 (kids_gift_inbox가 부른다)
create or replace function public.kids__craft_inbox(p_child uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v jsonb;
begin
  with g as (update public.kids_crafts set seen_at = now() where owner = p_child and gift_at is not null and seen_at is null returning maker, item, msg, gift_at)
  select coalesce(jsonb_agg(jsonb_build_object('name', coalesce(c.village_name, '친구'), 'item', g.item, 'msg', g.msg) order by g.gift_at), '[]'::jsonb) into v from g left join public.kids_children c on c.id = g.maker;
  return v;
end $$;

do $$
declare d text; f text; r record; n int; v_ids text := (select string_agg(quote_literal(item), ', ') from public.kids__craft_items());
begin
  -- 집 꾸미기 물건 목록 세 곳에 스물한 가지를 더한다 (다른 작업이 목록을 늘렸어도 그대로 두고 끼워 넣는다)
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = 'kids_items_item_check' and conrelid = 'public.kids_items'::regclass;
  if d is null or d not like '%''y_gbed''::text%' then raise exception 'NO_CHECK'; end if;
  if d not like '%h_j_horse%' then
    execute 'alter table public.kids_items drop constraint kids_items_item_check, add constraint kids_items_item_check ' || replace(d, '''y_gbed''::text', '''y_gbed''::text, ' || v_ids);
  end if;
  foreach f in array array['public.kids__home_items(uuid)', 'public.kids_home_save(text, jsonb, jsonb, integer)'] loop
    d := pg_get_functiondef(f::regprocedure);
    if d like '%h_j_horse%' then continue; end if;
    if (length(d) - length(replace(d, '''y_gbed'',', ''))) <> length('''y_gbed'',') then raise exception 'LIST_CHANGED %', f; end if;
    execute replace(d, '''y_gbed'',', '''y_gbed'', ' || v_ids || ',');
  end loop;
  for r in select * from (values
    ('public.kids_job_done(text, bigint, integer)', 'if v_bonus > 0 then perform', 'if v_bonus > 0 and (select coalesce(sum(amount), 0) from public.kids_ledger where account = ''village'') - v_bonus >= 30 then perform', '>= 30 then perform'),
    ('public.kids__career_json(uuid)', '''job'', k.job, ''certs''', '''craft'', public.kids__craft_json(p_me), ''bonus'', public.kids__career_bonus(p_me, k.job), ''job'', k.job, ''certs''', 'kids__craft_json'),
    ('public.kids_home(text)', '''rest_pets'', public.kids__rest_pets(v_id),', '''crafts'', public.kids__craft_names(v_id), ''rest_pets'', public.kids__rest_pets(v_id),', 'kids__craft_names'),
    ('public.kids_home_visit(text, uuid)', '''rest_pets'', public.kids__rest_pets(p_child),', '''crafts'', public.kids__craft_names(p_child), ''rest_pets'', public.kids__rest_pets(p_child),', 'kids__craft_names'),
    ('public.kids_gift_inbox(text)', 'return jsonb_build_object(''gifts'', v_list,', 'return jsonb_build_object(''gifts'', v_list, ''crafts'', public.kids__craft_inbox(v_id),', 'kids__craft_inbox'),
    ('public.kids_t_career(text)', '''step'', k.step)', '''step'', k.step, ''crafts'', (select count(*) from public.kids_crafts w where w.maker = k.child_id))', 'kids_crafts w')
  ) x(f, a, b, mark) loop
    d := pg_get_functiondef(r.f::regprocedure);
    if position(r.mark in d) > 0 then continue; end if;
    n := (length(d) - length(replace(d, r.a, ''))) / length(r.a);
    if n <> 1 then raise exception 'PATCH % % %', r.f, r.mark, n; end if;
    execute replace(d, r.a, r.b);
  end loop;
end $$;

revoke all on function public.kids__craft_items(), public.kids__career_lv(integer), public.kids__career_bonus(uuid, text), public.kids__career_mini(uuid), public.kids__career_avatar(uuid, text, boolean), public.kids__career_work(uuid, text), public.kids__craft_names(uuid), public.kids__craft_json(uuid), public.kids__craft_inbox(uuid) from public, anon, authenticated;
