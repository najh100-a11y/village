-- 진숲 어린이 마을: '우리 교회가 함께하는 사역' 카드 (하나님 나라의 일 게시판, 2026-12-08)
-- 목사님: 하나님 나라는 정의로운 일을 이루어 가고, 사랑을 나누는 일을 넓혀 가는 것이며, 그 일에 헌신한 이들의 생계와 사역을 돕는 것도 포함한다.
-- 게시판의 기본 카드(js/kingdom.js)에 더해, 선생님이 교회가 함께하는 선교사님이나 사역을 카드로 올린다. 아이 화면의 감사 헌금함 게시판
-- '헌신한 이들의 생계와 사역을 돕는 일' 칸에 기본 카드와 함께 보인다. 지우지 않고 숨긴다(hidden_at).
-- 제목 1~40자, 내용 1~400자, 연결은 비우거나 https:// 로 시작하는 주소(300자까지).
-- 다시 실행해도 된다. 지우는 문장이 없다.

create table if not exists public.kids_kingdom_cards (
  id bigserial primary key,
  title text not null check (char_length(title) between 1 and 40),
  body text not null check (char_length(body) between 1 and 400),
  link text check (link is null or (char_length(link) <= 300 and link ~ '^https://[^[:space:]<>"]+$')),
  created_at timestamptz not null default now(),
  hidden_at timestamptz
);
alter table public.kids_kingdom_cards enable row level security;
revoke all on table public.kids_kingdom_cards from anon, authenticated;
revoke all on sequence public.kids_kingdom_cards_id_seq from anon, authenticated;

create or replace function public.kids__kingdom_cards(p_all boolean)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title, 'body', c.body, 'link', c.link, 'at', c.created_at, 'hidden', c.hidden_at is not null) order by c.id), '[]'::jsonb)
    from (select * from public.kids_kingdom_cards where p_all or hidden_at is null order by id limit 30) c
$$;
revoke all on function public.kids__kingdom_cards(boolean) from public, anon, authenticated;
create or replace function public.kids_kingdom(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.kids__auth(p_token, 'child');
begin
  return public.kids__kingdom_cards(false);
end $$;
create or replace function public.kids_t_kingdom(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  return public.kids__kingdom_cards(true);
end $$;
create or replace function public.kids_t_kingdom_add(p_token text, p_title text, p_body text, p_link text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher'); t text := btrim(coalesce(p_title, '')); b text := btrim(coalesce(p_body, ''));
        l text := nullif(btrim(coalesce(p_link, '')), '');
begin
  if char_length(t) < 1 or char_length(t) > 40 or char_length(b) < 1 or char_length(b) > 400 then raise exception 'BAD_CARD'; end if;
  if l is not null and (char_length(l) > 300 or l !~ '^https://[^[:space:]<>"]+$') then raise exception 'BAD_LINK'; end if;
  insert into public.kids_kingdom_cards (title, body, link) values (t, b, l);
  return public.kids__kingdom_cards(true);
end $$;
create or replace function public.kids_t_kingdom_hide(p_token text, p_id bigint, p_hide boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_tid uuid := public.kids__auth(p_token, 'teacher');
begin
  update public.kids_kingdom_cards set hidden_at = case when coalesce(p_hide, true) then now() else null end where id = p_id;
  return public.kids__kingdom_cards(true);
end $$;
do $g$
declare f text;
begin
  foreach f in array array['kids_kingdom(text)', 'kids_t_kingdom(text)', 'kids_t_kingdom_add(text, text, text, text)', 'kids_t_kingdom_hide(text, bigint, boolean)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $g$;
notify pgrst, 'reload schema';
