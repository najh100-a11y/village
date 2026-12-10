-- 진숲 어린이 마을 — 크리스마스 선물과 일주일 반값 할인 (2026-12-10)
-- 목사님: "다음주 즉 12월 20일 주일 오전 10시에 모든 아이들에게 열매 300개씩 크리스마스 선물 보내줘
--          그리고 1주일간 이벤트로 50퍼센트 할인 들어가자".
--
-- 1) 크리스마스 선물: 2026-12-20(주일) 10:00(서울)에 pg_cron이 kids__xmas_gift_2026()을 부른다.
--    선생님 주민(teacher_id가 있는 주민)을 뺀 모든 아이에게 열매 300개를 준다.
--    보낸 사람은 목사님 주민(나목사)이고, 아이의 받은 선물함(kids_gift_inbox)에 '메리 크리스마스' 인사로 뜬다.
--    선물이라 번 열매(십일조 계산)로 세지 않는다 (kids.no_income, 2026-12-08 십일조).
--    한 번만 주도록 kids_config 'xmas_gift_2026'에 준 시각과 아이 수를 남긴다.
--    10:10, 10:30에도 한 번씩 더 부르게 해 두었다(10시 일이 못 돌았을 때를 위해). 이미 주었으면 아무것도 하지 않고,
--    다 준 뒤에는 cron 일을 스스로 지운다. 같은 날 선생님 공지도 하나 올린다.
-- 2) 일주일 반값 할인: 같은 시각부터 2026-12-27(주일) 10:00(서울)까지 모든 물건 50% 할인 이벤트.
--    선생님이 고른 할인(shop_sale)은 건드리지 않는다. 이벤트 동안에는 선생님 할인과 이벤트 할인 가운데 큰 값을 쓰고,
--    기간이 끝나면 저절로 선생님 할인으로 돌아온다. 할인을 쓰는 곳(kids__sale)은 하나라서
--    열매 상점 물건, 집 모양, 집 넓히기가 모두 함께 바뀐다.
--    기간과 비율은 kids_config의 event_sale, event_sale_from, event_sale_to, event_sale_name.

insert into public.kids_config (key, value) values
  ('event_sale', '50'),
  ('event_sale_from', '2026-12-20 10:00:00+09'),
  ('event_sale_to', '2026-12-27 10:00:00+09'),
  ('event_sale_name', '크리스마스')
on conflict (key) do update set value = excluded.value;

-- 선생님이 고른 할인 (예전 kids__sale 그대로)
create or replace function public.kids__shop_sale()
returns integer language sql stable security definer set search_path to '' as $$
  select coalesce((select case when value in ('0', '10', '20', '30', '40', '50') then value::int else 0 end
    from public.kids_config where key = 'shop_sale'), 0)
$$;
revoke all on function public.kids__shop_sale() from public, anon, authenticated;

-- 할인 이벤트: 아직 끝나지 않았으면 {pct, name, from, to, active}, 없거나 끝났거나 설정이 잘못되었으면 null
create or replace function public.kids__sale_event()
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare v_pct text; v_from timestamptz; v_to timestamptz;
begin
  select value into v_pct from public.kids_config where key = 'event_sale';
  if v_pct is null or v_pct not in ('10', '20', '30', '40', '50') then return null; end if;
  begin
    v_from := (select value from public.kids_config where key = 'event_sale_from')::timestamptz;
    v_to := (select value from public.kids_config where key = 'event_sale_to')::timestamptz;
  exception when others then return null;
  end;
  if v_from is null or v_to is null or v_to <= v_from or now() >= v_to then return null; end if;
  return jsonb_build_object('pct', v_pct::int, 'name', coalesce((select value from public.kids_config where key = 'event_sale_name'), ''),
    'from', v_from, 'to', v_to, 'active', now() >= v_from);
end $$;
revoke all on function public.kids__sale_event() from public, anon, authenticated;

-- 지금 걸린 할인: 선생님 할인과 진행 중인 이벤트 할인 가운데 큰 값
create or replace function public.kids__sale()
returns integer language sql stable security definer set search_path to '' as $$
  select greatest(public.kids__shop_sale(),
    coalesce((select case when (s.e->>'active')::boolean then (s.e->>'pct')::int else 0 end from (select public.kids__sale_event() as e) s), 0))
$$;

-- 아이 상점: 진행 중인 할인 이벤트를 함께 보낸다 (상점 안내 글에 쓴다). 함수의 나머지는 그대로 두고 한 줄만 바꾼다
do $$
declare d text := pg_get_functiondef('public.kids_shop(text)'::regprocedure);
        a text := $a$'sale', v_sale,$a$;
begin
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'kids_shop anchor'; end if;
  execute replace(d, a, a || $b$ 'sale_event', (select e from public.kids__sale_event() e where (e->>'active')::boolean),$b$);
end $$;

-- 선생님 화면: 'sale'은 선생님이 고른 할인, 'sale_now'는 지금 걸린 할인, 'sale_event'는 끝나지 않은 이벤트(시작 전 포함)
do $$
declare d text := pg_get_functiondef('public.kids_t_village(text)'::regprocedure);
        a text := $a$'sale', public.kids__sale(),$a$;
begin
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'kids_t_village anchor'; end if;
  execute replace(d, a, $b$'sale', public.kids__shop_sale(), 'sale_now', public.kids__sale(), 'sale_event', public.kids__sale_event(),$b$);
end $$;

-- 선물: 'xmas' 인사를 더하고, 크리스마스 선물만 열매 1000개까지 (아이끼리는 kids_gift_send가 여전히 10개, 인사 6가지만 받는다)
alter table public.kids_gifts drop constraint kids_gifts_msg_check;
alter table public.kids_gifts add constraint kids_gifts_msg_check
  check (msg = any (array['thanks', 'bday', 'cheer', 'play', 'bless', 'best', 'xmas']));
alter table public.kids_gifts drop constraint kids_gifts_n_check;
alter table public.kids_gifts add constraint kids_gifts_n_check check (
  (item is null and ((n between 1 and 10) or (msg = 'xmas' and n between 1 and 1000)))
  or (item = 'bread' and n between 1 and 5)
  or (item is not null and item <> 'bread' and n = 0));

-- 하루 선물 몫: 크리스마스 선물은 목사님 주민의 하루 몫에서 빼지 않는다
create or replace function public.kids__gift_left(p_child uuid)
returns integer language sql stable security definer set search_path to '' as $$
  select greatest(0, 10 - coalesce((select sum(n) from public.kids_gifts
    where from_child = p_child and item is null and msg <> 'xmas'
      and created_at >= public.kids__today()::timestamp at time zone 'Asia/Seoul'), 0))::int
$$;

-- 모든 아이에게 열매 선물 (한 번만). p_key는 kids_config에 남기는 '이미 줌' 표시
create or replace function public.kids__gift_all(p_key text, p_n integer, p_notice text)
returns integer language plpgsql security definer set search_path to '' as $$
declare v_from uuid; v_n int := 0;
begin
  if p_key is null or p_n is null or p_n < 1 or p_n > 1000 then raise exception 'BAD_GIFT'; end if;
  perform pg_advisory_xact_lock(hashtext('kids_gift_all:' || p_key));
  if exists (select 1 from public.kids_config where key = p_key) then return 0; end if;
  perform set_config('kids.no_income', '1', true); -- 번 열매로 세지 않는다 (2026-12-08 십일조)
  select id into v_from from public.kids_children where teacher_id is not null order by created_at, id limit 1;
  if v_from is null then raise exception 'NO_RESIDENT'; end if;
  with t as (update public.kids_children set fruits = fruits + p_n where teacher_id is null returning id)
  insert into public.kids_gifts (from_child, to_child, n, msg) select v_from, t.id, p_n, 'xmas' from t;
  get diagnostics v_n = row_count;
  if p_notice is not null then insert into public.kids_notices (body) values (p_notice); end if;
  insert into public.kids_config (key, value)
    values (p_key, to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM-DD HH24:MI') || ' ' || v_n || '명');
  return v_n;
end $$;
revoke all on function public.kids__gift_all(text, integer, text) from public, anon, authenticated;

-- 2026 크리스마스 선물 (cron이 부른다). 12월 20일 10:00 ~ 12월 27일 10:00(서울) 사이에만 준다
create or replace function public.kids__xmas_gift_2026()
returns integer language plpgsql security definer set search_path to '' as $$
declare v_n int;
begin
  if now() < timestamptz '2026-12-20 10:00:00+09' or now() >= timestamptz '2026-12-27 10:00:00+09' then return 0; end if;
  v_n := public.kids__gift_all('xmas_gift_2026', 300,
    '🎄 메리 크리스마스! 예수님 오신 날을 기뻐하며 마을의 모든 친구에게 열매 300개를 선물로 보냈어요. '
    || '그리고 오늘부터 12월 27일(주일) 오전 10시까지 일주일 동안 열매 상점 물건과 집 모양, 집 넓히기를 모두 50% 할인해요. '
    || '"오늘날 다윗의 동네에 너희를 위하여 구주가 나셨으니 곧 그리스도 주시니라" (누가복음 2:11)');
  begin perform cron.unschedule('kids-xmas-gift-2026'); exception when others then null; end;
  return v_n;
end $$;
revoke all on function public.kids__xmas_gift_2026() from public, anon, authenticated;

-- 12월 20일 01:00, 01:10, 01:30 UTC = 서울 10:00, 10:10, 10:30 (cron.timezone은 GMT)
select cron.schedule('kids-xmas-gift-2026', '0,10,30 1 20 12 *', 'select public.kids__xmas_gift_2026();');
