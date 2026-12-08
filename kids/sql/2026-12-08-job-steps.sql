-- 진숲 어린이 마을: 마을 일을 세 단계로 나누어 여러 친구가 함께 하기 (2026-12-08)
-- 목사님 요청: "일이 너무 쉽고, 마을 사람 모두가 일할 기회가 있어야 하는데 1대를 혼자 뚝딱 만들 수 있으니 좀 이상해"
-- 정한 것: 마을의 모든 일(고치기, 닦기, 점검, 길 메우기, 조립, 배 고치기, 따개비, 수출 배·가구·빵)을 세 단계로 나눈다.
--   한 단계가 '일 한 번'이고 품삯도 단계마다 준다. 한 아이는 같은 일에서 한 단계만 할 수 있다(나머지는 다른 친구가).
--   하루에 일할 수 있는 번(works_cap)은 단계로 센다. 놀이는 화면에서 더 어렵게 한다(실수가 많거나 시간이 지나면 그 단계를 처음부터).
-- 돈: 일 하나에 품삯이 세 번 나가므로, 마을 살림이 회사에 내는 고친 값은 품삯 × 3 + 1, 수출 대금은 재료 값 + 품삯 × 3 + 회사 몫으로 정한다.
-- 수출 주문 기한은 이틀 뒤 밤 11시로 늘린다(주일은 세지 않는다).

-- ---------- 표 ----------
alter table public.kids_breaks add column if not exists step integer not null default 0;
alter table public.kids_breaks add column if not exists steps integer not null default 3;
alter table public.kids_breaks drop constraint if exists kids_breaks_step_check;
alter table public.kids_breaks add constraint kids_breaks_step_check check (steps between 1 and 5 and step between 0 and steps);

create table if not exists public.kids_break_steps (
  break_id bigint not null references public.kids_breaks(id),
  step integer not null check (step between 0 and 4),
  child_id uuid references public.kids_children(id) on delete set null,
  wage integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (break_id, step)
);
create unique index if not exists kids_break_steps_one on public.kids_break_steps (break_id, child_id) where child_id is not null;
create index if not exists kids_break_steps_child on public.kids_break_steps (child_id, created_at);
alter table public.kids_break_steps enable row level security;
revoke all on public.kids_break_steps from anon, authenticated;

-- ---------- 수출: 회사 몫(margin)으로 바꾸고, 값은 주문이 들어올 때 품삯에 맞춰 셈한다 ----------
create or replace function public.kids__export_item(p_product text)
returns jsonb language sql immutable set search_path = '' as $$
  select case p_product
    when 'car' then jsonb_build_object('account', 'car', 'kind', 'assemble', 'margin', 4, 'stuff', 3, 'spots', jsonb_build_array('cf1', 'cf2'))
    when 'ship' then jsonb_build_object('account', 'ship', 'kind', 'shipbuild', 'margin', 8, 'stuff', 5, 'spots', jsonb_build_array('sb_new'))
    when 'furniture' then jsonb_build_object('account', 'wood', 'kind', 'furniture', 'margin', 2, 'stuff', 2, 'spots', jsonb_build_array('wf1', 'wf2', 'wf3'))
    when 'bread' then jsonb_build_object('account', 'bake', 'kind', 'bakeorder', 'margin', 2, 'stuff', 1, 'spots', jsonb_build_array('bk1', 'bk2', 'bk3'))
  end
$$;
revoke all on function public.kids__export_item(text) from public, anon, authenticated;

create or replace function public.kids__export_make(p_at timestamptz, p_seed text, p_product text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare hh bigint := abs(hashtext('kids_export:' || p_seed)::bigint); r int := (hh % 20)::int; v_prod text; it jsonb; v_need int;
        v_day date := public.kids__kst_day(p_at); d date; v_id bigint; k int; P text[] := array['car', 'furniture', 'bread', 'ship'];
        v_wage int := (public.kids__works_conf()->>'wage')::int;
        countries text[] := array['해바라기 나라', '눈꽃 나라', '모래언덕 나라', '무지개섬 나라', '솔방울 나라', '파도 나라', '구름다리 나라'];
begin
  v_prod := coalesce(p_product, case when r < 7 then 'car' when r < 12 then 'furniture' when r < 17 then 'bread' else 'ship' end);
  if p_product is null then
    for k in 1 .. 4 loop
      exit when not exists (select 1 from public.kids_exports where closed_at is null and product = v_prod);
      v_prod := P[1 + array_position(P, v_prod) % 4];
    end loop;
  end if;
  it := public.kids__export_item(v_prod);
  if it is null then raise exception 'BAD_ITEM'; end if;
  v_need := case v_prod when 'ship' then 1 else 2 + ((hh / 20) % 2)::int end;
  d := v_day;
  for k in 1 .. 2 loop -- 이틀 뒤 (주일은 세지 않는다)
    d := d + 1;
    if extract(dow from d) = 0 then d := d + 1; end if;
  end loop;
  insert into public.kids_exports (seed, day, country, product, account, need, price, stuff, created_at, due_at)
  values (p_seed, v_day, countries[1 + ((hh / 40) % 7)::int], v_prod, it->>'account', v_need,
          (it->>'stuff')::numeric + (it->>'margin')::numeric + v_wage * 3, (it->>'stuff')::numeric,
          p_at, (d + time '23:00') at time zone 'Asia/Seoul')
  on conflict (seed) do nothing
  returning id into v_id;
  if v_id is not null then perform public.kids__export_place(v_id); end if;
  return v_id;
end $$;
revoke all on function public.kids__export_make(timestamptz, text, text) from public, anon, authenticated;

-- ---------- 일 한 단계 마치기 ----------
-- p_step: 아이가 한 단계 번호(0부터). 그사이 친구가 먼저 했으면 STEP_TAKEN. 같은 일에서 이미 한 단계를 했으면 STEP_MINE
drop function if exists public.kids_job_done(text, bigint);
create or replace function public.kids_job_done(p_token text, p_job bigint, p_step integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__works_conf(); b public.kids_breaks; v_today date := public.kids__today(); v_wage int;
        e public.kids_exports; v_export jsonb := null; v_fin boolean; v_fee numeric;
begin
  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_job:' || v_id::text));
  select * into b from public.kids_breaks where id = p_job for update;
  if not found then raise exception 'NO_JOB'; end if;
  if b.done_at is not null then raise exception 'JOB_DONE'; end if;
  if p_step is not null and p_step <> b.step then raise exception 'STEP_TAKEN'; end if;
  if exists (select 1 from public.kids_break_steps where break_id = b.id and child_id = v_id) then raise exception 'STEP_MINE'; end if;
  if (select count(*) from public.kids_break_steps where child_id = v_id and public.kids__kst_day(created_at) = v_today) >= (c->>'cap')::int then raise exception 'JOB_CAP'; end if;
  v_wage := (c->>'wage')::int;
  insert into public.kids_break_steps (break_id, step, child_id, wage) values (b.id, b.step, v_id, v_wage);
  v_fin := b.step + 1 >= b.steps;
  update public.kids_breaks set step = step + 1,
    done_at = case when v_fin then now() else null end, done_by = case when v_fin then v_id else null end, wage = case when v_fin then v_wage else wage end
   where id = p_job;
  update public.kids_children set fruits = fruits + v_wage where id = v_id;
  perform public.kids__book(b.account, v_today, 'wage', -v_wage, null, b.spot, v_id);
  if v_fin then
    if b.kind in ('repair', 'pave', 'boatfix', 'scrape') then
      v_fee := v_wage * b.steps + 1; -- 세 단계 품삯과 회사 몫 1
      perform public.kids__book('village', v_today, 'fee', -v_fee, null, b.spot);
      perform public.kids__book(b.account, v_today, 'fee', v_fee, null, b.spot);
    end if;
    if b.export_id is not null then
      select * into e from public.kids_exports where id = b.export_id for update;
      perform public.kids__book(b.account, v_today, 'export', e.price, 1, e.product, v_id);
      if e.stuff > 0 then perform public.kids__book(b.account, v_today, 'stuff', -e.stuff, 1, e.product); end if;
      if e.closed_at is null and (select count(*) from public.kids_breaks where export_id = e.id and done_by is not null) >= e.need then
        update public.kids_exports set closed_at = now(), result = 'done' where id = e.id;
      end if;
    end if;
    perform public.kids__export_fill();
  end if;
  if b.export_id is not null then
    select * into e from public.kids_exports where id = b.export_id;
    v_export := jsonb_build_object('id', e.id, 'country', e.country, 'product', e.product, 'price', e.price,
      'done', (select count(*) from public.kids_breaks where export_id = e.id and done_by is not null), 'need', e.need);
  end if;
  return public.kids__works_json(v_id) || jsonb_build_object('job', p_job, 'spot', b.spot, 'kind', b.kind, 'wage', v_wage,
    'step', b.step + 1, 'steps', b.steps, 'finished', v_fin, 'export', v_export);
end $$;
revoke all on function public.kids_job_done(text, bigint, integer) from public;
grant execute on function public.kids_job_done(text, bigint, integer) to anon, authenticated;

-- ---------- 일터 화면: 일마다 몇 단계까지 했는지, 누가 했는지, 내가 했는지. 오늘 한 일은 단계로 센다 ----------
create or replace function public.kids__works_json(p_me uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_today date := public.kids__today(); c jsonb := public.kids__works_conf(); st jsonb; w public.kids_weather_hours;
begin
  select value into st from public.kids_works_state where key = 'tick';
  select * into w from public.kids_weather_hours where hour <= now() order by hour desc limit 1;
  return jsonb_build_object('now', public.kids__now_ms(), 'today', v_today, 'sunday', extract(dow from v_today) = 0, 'conf', c,
    'accounts', (select jsonb_agg(jsonb_build_object('id', a,
        'cash', coalesce((select sum(amount) from public.kids_ledger where account = a), 0),
        'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d, 'in', i, 'out', o, 'give', gv) order by d), '[]'::jsonb) from (
                   select day d, coalesce(sum(amount) filter (where amount > 0 and kind <> 'seed'), 0) i,
                          coalesce(-sum(amount) filter (where amount < 0 and kind <> 'give'), 0) o,
                          coalesce(-sum(amount) filter (where kind = 'give'), 0) gv
                     from public.kids_ledger where account = a and day > v_today - 7 group by day) x),
        'today', (select coalesce(jsonb_object_agg(kind, s), '{}'::jsonb) from (select kind, sum(amount) s from public.kids_ledger where account = a and day = v_today group by kind) y)))
      from unnest(array['village', 'wood', 'power', 'air', 'car', 'build', 'ship', 'bake']) a),
    'jobs', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'spot', b.spot, 'kind', b.kind, 'cause', b.cause, 'account', b.account, 'export', b.export_id,
               'step', b.step, 'steps', b.steps,
               'crew', (select coalesce(jsonb_agg(coalesce(k.village_name, '친구') order by s.step), '[]'::jsonb) from public.kids_break_steps s left join public.kids_children k on k.id = s.child_id where s.break_id = b.id),
               'me', p_me is not null and exists (select 1 from public.kids_break_steps s where s.break_id = b.id and s.child_id = p_me),
               'at', floor(extract(epoch from b.created_at) * 1000)::bigint) order by b.created_at), '[]'::jsonb) from public.kids_breaks b where b.done_at is null),
    'done', (select coalesce(jsonb_agg(jsonb_build_object('spot', b.spot, 'kind', b.kind, 'by', k.village_name, 'auto', b.auto, 'export', b.export_id,
               'crew', (select coalesce(jsonb_agg(coalesce(k2.village_name, '친구') order by s.step), '[]'::jsonb) from public.kids_break_steps s left join public.kids_children k2 on k2.id = s.child_id where s.break_id = b.id),
               'at', floor(extract(epoch from b.done_at) * 1000)::bigint) order by b.done_at desc), '[]'::jsonb)
               from (select * from public.kids_breaks where done_at is not null and public.kids__kst_day(done_at) = v_today order by done_at desc limit 20) b
               left join public.kids_children k on k.id = b.done_by),
    'mine', (select count(*) from public.kids_break_steps where child_id = p_me and public.kids__kst_day(created_at) = v_today),
    'exports', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'country', e.country, 'product', e.product, 'account', e.account, 'need', e.need,
               'done', (select count(*) from public.kids_breaks b where b.export_id = e.id and b.done_by is not null),
               'placed', (select count(*) from public.kids_breaks b where b.export_id = e.id),
               'price', e.price, 'stuff', e.stuff,
               'makers', (select coalesce(jsonb_agg(distinct k.village_name), '[]'::jsonb) from public.kids_break_steps s join public.kids_breaks b on b.id = s.break_id
                            join public.kids_children k on k.id = s.child_id where b.export_id = e.id),
               'at', floor(extract(epoch from e.created_at) * 1000)::bigint, 'due', floor(extract(epoch from e.due_at) * 1000)::bigint,
               'closed', case when e.closed_at is null then null else floor(extract(epoch from e.closed_at) * 1000)::bigint end, 'result', e.result) order by e.id desc), '[]'::jsonb)
               from public.kids_exports e where e.closed_at is null or e.closed_at > now() - interval '1 day'),
    'power', jsonb_build_object('battery', coalesce((st->>'battery')::numeric, 0),
      'today', (select jsonb_build_object('solar', coalesce(round(sum(solar), 1), 0), 'wind', coalesce(round(sum(wind), 1), 0), 'hours', count(*))
                  from public.kids_power_hours where public.kids__kst_day(hour) = v_today),
      'days', (select coalesce(jsonb_agg(to_jsonb(d) order by d.day), '[]'::jsonb) from (select * from public.kids_power_days where day > v_today - 8) d)),
    'weather', case when w.hour is null then null else jsonb_build_object('hour', floor(extract(epoch from w.hour) * 1000)::bigint, 'code', w.code, 'temp', w.temp,
      'cloud', w.cloud, 'wind', w.wind, 'gust', w.gust, 'rad', w.rad, 'rain', w.rain, 'snow', w.snow) end,
    'fruits', (select fruits from public.kids_children where id = p_me));
end $$;

-- ---------- 선생님: 이번 주 일한 아이는 단계로 센다 ----------
create or replace function public.kids_t_works(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); v_today date := public.kids__today(); w0 date := public.kids__week_of(public.kids__today());
begin
  perform public.kids__works_tick();
  return public.kids__works_json(null) || jsonb_build_object(
    'ledger', (select coalesce(jsonb_agg(jsonb_build_object('account', account, 'day', day, 'kind', kind, 'amount', s, 'qty', q) order by day desc, account, kind), '[]'::jsonb)
                 from (select account, day, kind, sum(amount) s, sum(qty) q from public.kids_ledger where day > v_today - 14 group by account, day, kind) x),
    'workers', (select coalesce(jsonb_agg(jsonb_build_object('name', k.village_name, 'jobs', x.n, 'wage', x.w) order by x.n desc, k.village_name), '[]'::jsonb)
                  from (select child_id, count(*) n, sum(wage) w from public.kids_break_steps where child_id is not null and public.kids__kst_day(created_at) >= w0 group by child_id) x
                  join public.kids_children k on k.id = x.child_id),
    'nanum', (select coalesce(sum(n), 0) from public.kids_nanum where account is not null),
    'weather_hours', (select count(*) from public.kids_weather_hours where hour > now() - interval '1 day'));
end $$;

-- ---------- 이미 끝난 일도 단계 기록을 남긴다 (오늘 한 일 수가 그대로 이어지도록, 한 아이가 한 일을 마지막 단계로) ----------
insert into public.kids_break_steps (break_id, step, child_id, wage, created_at)
select b.id, b.steps - 1, b.done_by, coalesce(b.wage, 0), b.done_at from public.kids_breaks b
 where b.done_by is not null and not exists (select 1 from public.kids_break_steps s where s.break_id = b.id);
update public.kids_breaks set step = steps where done_at is not null and step < steps;
