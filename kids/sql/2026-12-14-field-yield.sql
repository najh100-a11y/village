-- 진숲 어린이 마을 — 들판 농사 셈 다시 맞추기 (2026-12-14)
-- 목사님: "논과 밭에 심으면 투자할 열매와 거두는 열매의 효율 계산해봐 수고한 만큼 충분히 납득할만한 결과들이 나오면 좋겠어".
-- 셈해 보니 (내 땅, 내 도구, 물 두 번, 비료, 잡초 다 뽑음, 처음 시세로 판다고 할 때)
--   당근 3일 순익 10(하루 3.3), 감자 4일 15(3.8), 밀 5일 16(3.2), 벼 6일 25(4.2).
--   땅(40)과 손 도구(28)에 쓴 열매를 되찾는 데 한 칸으로 14~21일이 걸렸다.
--   빌린 땅과 빌린 도구로 지으면 당근은 3일 동안 2.9개만 남았고, 기계(경운기·스프링클러·콤바인)를 빌려 쓰면 밭 작물은 모두 손해였다.
--   그리고 수확이 커서 하루에 한꺼번에 팔면 시세가 빨리 내려갔다(열매 10개어치마다 묶음 +1).
-- 이렇게 바꾼다.
--   1) 잘 가꿀 때 거두는 양: 당근 24 → 38, 감자 32 → 48, 밀 48 → 64, 벼 48 → 62 (비료까지 주면 48, 60, 80, 78).
--      순익이 당근 19(하루 6.3), 감자 25(6.2), 밀 22(4.4), 벼 34(5.7)가 되고, 한 칸으로 11~15일이면 본전을 찾는다.
--      물을 한 번 빠뜨리고 잡초 하나를 남기면 당근 34개(열매 17개)로, 잘 가꾼 것(24개)과 차이가 분명하다.
--      밀은 팔면 덜 남지만 방앗간에서 빻아 빵으로 구우면(밀 3단 = 밀가루 1봉지 = 빵 2개) 훨씬 값지다.
--   2) 기계 하루 빌리는 값: 경운기 5 → 4, 스프링클러 4 → 3, 콤바인 6 → 4. 한 칸만 지어도 기계로 남는다(당근 5, 벼 26).
--   3) 시세가 내려가는 빠르기: 열매 10개어치 → 20개어치마다 (kids_config market_step, 선생님 화면에서 바꿀 수 있다).
--      아이 하나가 하루 팔기 한도(20개)까지 팔아도 자기 때문에는 값이 내려가지 않고, 여럿이 같은 작물을 많이 팔 때만 내려간다.
-- 씨앗 값, 비료 값과 효과, 땅값, 손 도구 값, 하루 팔기 한도는 그대로 둔다. 이미 심은 작물도 거둘 때 새 양으로 거둔다(거두기를 시작한 것은 그대로).

create or replace function public.kids__field_crop(p_crop text)
returns jsonb language sql immutable set search_path to '' as $$
  select case p_crop
    when 'carrot' then '{"kind": "dry", "need": 72, "base": 38, "seed": 3, "water": 2}'::jsonb
    when 'potato' then '{"kind": "dry", "need": 96, "base": 48, "seed": 3, "water": 2}'::jsonb
    when 'wheat' then '{"kind": "dry", "need": 120, "base": 64, "seed": 2, "water": 2}'::jsonb
    when 'rice' then '{"kind": "paddy", "need": 144, "base": 62, "seed": 3, "water": 0}'::jsonb
    else null end
$$;

create or replace function public.kids__field_tool(p_tool text)
returns jsonb language sql immutable set search_path to '' as $$
  select case p_tool
    when 'hoe' then '{"hand": true, "buy": 10, "rent": 1}'::jsonb
    when 'can' then '{"hand": true, "buy": 8, "rent": 1}'::jsonb
    when 'sickle' then '{"hand": true, "buy": 10, "rent": 1}'::jsonb
    when 'tiller' then '{"hand": false, "rent": 4}'::jsonb
    when 'sprinkler' then '{"hand": false, "rent": 3}'::jsonb
    when 'combine' then '{"hand": false, "rent": 4}'::jsonb
    else null end
$$;

-- 선생님이 이미 정해 두었으면 그대로 둔다
insert into public.kids_config (key, value) values ('market_step', '20') on conflict (key) do nothing;
