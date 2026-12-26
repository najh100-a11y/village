-- 직업마다 그 직업을 가진 아이만 하는 일 (2026-12-27, 목사님이 고르심: 일곱 직업 모두 새 일)
-- 제빵사는 따로 있다(2026-12-27-baker.sql). 나머지 여섯은 이 표와 함수를 함께 쓴다. 직업을 더할 때는 kids__jobwork_jobs()만 바꾼다.
-- 하루에 하나를 만들고, 마을에 며칠 놓인다. 친구가 반겨 주면(모이 주기 같은 것) 만든 아이가 하나에 열매 3개까지 받는다.
create table if not exists public.kids_jobworks (
  id bigint generated always as identity primary key,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  job text not null check (job in ('wood', 'power', 'car', 'build', 'ship', 'oil')),
  item text not null,
  look text not null check (length(look) <= 60),
  spot smallint not null default 0, -- 마을에 놓이는 자리
  day date not null,
  seen_n smallint not null default 0, -- 만든 아이가 알고 있는 받은 열매
  created_at timestamptz not null default now(),
  unique (child_id, job, day)
);
create index if not exists kids_jobworks_day on public.kids_jobworks (job, day);
create table if not exists public.kids_jobwork_cheers (
  work_id bigint not null references public.kids_jobworks(id) on delete cascade,
  child_id uuid not null references public.kids_children(id) on delete cascade,
  day date not null,
  paid boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (work_id, child_id, day)
);
create index if not exists kids_jobwork_cheers_child on public.kids_jobwork_cheers (child_id);
alter table public.kids_jobworks enable row level security;
alter table public.kids_jobwork_cheers enable row level security;
revoke all on public.kids_jobworks, public.kids_jobwork_cheers from anon, authenticated;

-- 직업마다: days 며칠 놓이나, show 자리 수, look 모양 글자, menu 만들 것과 등급(0 견습생, 1 숙련공, 2 장인)
create or replace function public.kids__jobwork_jobs()
returns jsonb language sql immutable security definer set search_path = '' as $$
  select jsonb_build_object(
    'wood', jsonb_build_object('days', 7, 'show', 8, 'look', '^[0-5]-[0-5]$', 'menu', '{"gable": 0, "round": 0, "log": 0, "two": 1, "mush": 1, "post": 1, "bell": 2, "castle": 2, "ark": 2}'::jsonb)
  )
$$;
create or replace function public.kids__jobwork_conf()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('on', (public.kids__career_conf()->>'on')::boolean, 'pay', 1, 'paymax', 3, 'stuff', 2, 'jobs', public.kids__jobwork_jobs())
$$;
-- 지금 마을에 놓인 것: 자리마다 가장 새로 만든 것 하나
create or replace function public.kids__jobwork_on()
returns setof public.kids_jobworks language sql stable security definer set search_path = '' as $$
  select distinct on (w.job, w.spot) w.* from public.kids_jobworks w, public.kids__jobwork_jobs() j
   where j ? w.job and w.day > public.kids__today() - (j->w.job->>'days')::int order by w.job, w.spot, w.id desc
$$;

create or replace function public.kids__jobwork_json(p_me uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c jsonb := public.kids__jobwork_conf(); v_today date := public.kids__today(); k public.kids_careers; v_job text;
begin
  select * into k from public.kids_careers where child_id = p_me;
  if (c->>'on')::boolean and c->'jobs' ? coalesce(k.job, '') then v_job := k.job; end if;
  return jsonb_build_object('conf', c, 'job', v_job, 'lv', public.kids__career_lv((k.certs->v_job->>'n')::int), 'bonus', public.kids__career_bonus(p_me, v_job),
    'done', exists (select 1 from public.kids_jobworks where child_id = p_me and job = v_job and day = v_today),
    'fruits', (select fruits from public.kids_children where id = p_me),
    'works', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'job', w.job, 'item', w.item, 'look', w.look, 'spot', w.spot, 'by', c2.village_name, 'me', w.child_id = p_me, 'age', v_today - w.day,
        'cheers', (select count(*) from public.kids_jobwork_cheers q where q.work_id = w.id),
        'cheered', exists (select 1 from public.kids_jobwork_cheers q where q.work_id = w.id and q.child_id = p_me and q.day = v_today)) order by w.id desc), '[]'::jsonb)
      from public.kids__jobwork_on() w join public.kids_children c2 on c2.id = w.child_id),
    'mine', (select jsonb_build_object('n', count(*) filter (where w.job = v_job), 'cheers', coalesce(sum(q.n) filter (where w.job = v_job), 0), 'fresh', coalesce(sum(greatest(0, q.p - w.seen_n)), 0))
      from public.kids_jobworks w cross join lateral (select count(*) filter (where q.child_id <> p_me) n, count(*) filter (where q.paid) p from public.kids_jobwork_cheers q where q.work_id = w.id) q where w.child_id = p_me));
end $$;

-- 보기. p_seen: 받은 열매를 보았다고 적는다
create or replace function public.kids_jobwork(p_token text, p_seen boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  if p_seen then
    update public.kids_jobworks w set seen_n = q.p from (select work_id, count(*) filter (where paid) p from public.kids_jobwork_cheers group by work_id) q
     where w.child_id = v_id and q.work_id = w.id and w.seen_n <> q.p;
  end if;
  return public.kids__jobwork_json(v_id);
end $$;

create or replace function public.kids_jobwork_make(p_token text, p_job text, p_item text, p_look text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__jobwork_conf(); j jsonb := c->'jobs'->coalesce(p_job, ''); k public.kids_careers;
        v_day date := public.kids__today(); v_stuff numeric := (c->>'stuff')::numeric; v_bonus int; v_career jsonb; v_work bigint; v_spot int;
begin
  if not (c->>'on')::boolean then raise exception 'CAREER_OFF'; end if;
  if j is null or not (j->'menu' ? coalesce(p_item, '')) or p_look is null or p_look !~ (j->>'look') then raise exception 'BAD_ITEM'; end if;
  select * into k from public.kids_careers where child_id = v_id for update;
  if not found or k.job is distinct from p_job then raise exception 'JOBWORK_ONLY'; end if;
  if public.kids__career_lv((k.certs->p_job->>'n')::int) < (j->'menu'->>p_item)::int then raise exception 'CRAFT_LEVEL'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_jobwork:' || p_job));
  -- 빈자리 가운데 첫째, 다 찼으면 가장 오래된 것이 있던 자리
  select s into v_spot from generate_series(0, (j->>'show')::int - 1) s where not exists (select 1 from public.kids__jobwork_on() w where w.job = p_job and w.spot = s) order by s limit 1;
  if v_spot is null then select w.spot into v_spot from public.kids__jobwork_on() w where w.job = p_job order by w.id limit 1; end if;
  insert into public.kids_jobworks (child_id, job, item, look, spot, day) values (v_id, p_job, p_item, p_look, v_spot, v_day) on conflict (child_id, job, day) do nothing returning id into v_work;
  if v_work is null then raise exception 'JOBWORK_DAY'; end if;
  if (select coalesce(sum(amount), 0) from public.kids_ledger where account = p_job) - v_stuff >= 30 then perform public.kids__book(p_job, v_day, 'stuff', -v_stuff, 1, p_item); end if;
  v_bonus := public.kids__career_bonus(v_id, p_job);
  if v_bonus > 0 then
    update public.kids_children set fruits = fruits + v_bonus where id = v_id;
    if (select coalesce(sum(amount), 0) from public.kids_ledger where account = 'village') - v_bonus >= 30 then perform public.kids__book('village', v_day, 'wage', -v_bonus, null, 'career', v_id); end if;
  end if;
  v_career := public.kids__career_mini(v_id) || public.kids__career_work(v_id, p_job);
  return public.kids__jobwork_json(v_id) || jsonb_build_object('made', v_work, 'paid', v_bonus, 'career', v_career, 'avatar', (select avatar from public.kids_children where id = v_id));
end $$;

-- 반겨 주기 (새집에 모이 주기 같은 것): 하루에 한 번. 친구가 하면 만든 아이가 하나에 paymax개까지 받는다
create or replace function public.kids_jobwork_cheer(p_token text, p_work bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__jobwork_conf(); w public.kids_jobworks; v_pay int := (c->>'pay')::int; v_day date := public.kids__today(); v_paid boolean;
begin
  select * into w from public.kids_jobworks where id = p_work for update;
  if not found or not exists (select 1 from public.kids__jobwork_on() o where o.id = w.id) then raise exception 'JOBWORK_GONE'; end if;
  v_paid := w.child_id <> v_id and (select count(*) from public.kids_jobwork_cheers where work_id = w.id and paid) < (c->>'paymax')::int;
  insert into public.kids_jobwork_cheers (work_id, child_id, day, paid) values (w.id, v_id, v_day, v_paid) on conflict do nothing;
  if not found then raise exception 'JOBWORK_CHEERED'; end if;
  if v_paid then
    update public.kids_children set fruits = fruits + v_pay where id = w.child_id;
    if (select coalesce(sum(amount), 0) from public.kids_ledger where account = w.job) - v_pay >= 30 then perform public.kids__book(w.job, v_day, 'wage', -v_pay, null, w.item, w.child_id); end if;
  end if;
  return public.kids__jobwork_json(v_id);
end $$;

-- 있던 함수에 덧붙이기 (그 자리에만 끼워 넣는다. 자리를 못 찾으면 멈춘다)
do $$
declare d text; r record; n int;
begin
  for r in select * from (values
    ('public.kids_t_career(text)', '''crafts'', (select count(*)', '''works'', (select coalesce(jsonb_object_agg(x.job, x.n), ''{}''::jsonb) from (select w.job, count(*) n from public.kids_jobworks w where w.child_id = k.child_id group by w.job) x), ''crafts'', (select count(*)', 'kids_jobworks'),
    ('public.kids_features()', '''baker'', true,', '''baker'', true, ''jobwork'', (select jsonb_agg(x order by x) from jsonb_object_keys(public.kids__jobwork_jobs()) x),', '''jobwork''')
  ) x(f, a, b, mark) loop
    d := pg_get_functiondef(r.f::regprocedure);
    if position(r.mark in d) > 0 then continue; end if;
    n := (length(d) - length(replace(d, r.a, ''))) / length(r.a);
    if n <> 1 then raise exception 'PATCH % % %', r.f, r.mark, n; end if;
    execute replace(d, r.a, r.b);
  end loop;
end $$;

revoke all on function public.kids__jobwork_jobs(), public.kids__jobwork_conf(), public.kids__jobwork_on(), public.kids__jobwork_json(uuid) from public, anon, authenticated;
