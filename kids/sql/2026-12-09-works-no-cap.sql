-- 진숲 어린이 마을 — 마을 일: 하루 몇 번 제한을 없애고, 한 일에서 한 단계만 (2026-12-09)
-- 목사님: "일을 하루에 3가지만 하기보다는 한 공정에만 참여하면 다른 여러가지 일들을 다 해도 되는 걸로 하자".
-- 한 일(세 단계)에서 한 아이는 한 단계만 한다(STEP_MINE, 그대로). 다른 일은 하루에 얼마든지 한다.
-- 선생님의 works_cap 설정은 이제 켜고 끄기만 뜻한다: 0이면 마을 일을 쉬고(JOB_PAUSED), 1 이상이면 제한 없이 일한다.

create or replace function public.kids_job_done(p_token text, p_job bigint, p_step integer default null::integer)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_id uuid := public.kids__auth(p_token, 'child'); c jsonb := public.kids__works_conf(); b public.kids_breaks; v_today date := public.kids__today(); v_wage int;
        e public.kids_exports; v_export jsonb := null; v_fin boolean; v_fee numeric;
begin
  if extract(dow from v_today) = 0 then raise exception 'SUNDAY'; end if;
  if (c->>'cap')::int <= 0 then raise exception 'JOB_PAUSED'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_job:' || v_id::text));
  select * into b from public.kids_breaks where id = p_job for update;
  if not found then raise exception 'NO_JOB'; end if;
  if b.done_at is not null then raise exception 'JOB_DONE'; end if;
  if p_step is not null and p_step <> b.step then raise exception 'STEP_TAKEN'; end if;
  if exists (select 1 from public.kids_break_steps where break_id = b.id and child_id = v_id) then raise exception 'STEP_MINE'; end if;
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
      v_fee := v_wage * b.steps + 1;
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
end $function$;
