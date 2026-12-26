-- 직업마다 하는 일에 다섯 직업을 더한다 (2026-12-27): 정비사 car, 전기 기술자 power, 길 닦는 사람 build, 배 만드는 사람 ship, 정유 기술자 oil
-- 표와 함수는 그대로 쓰고 kids__jobwork_jobs()만 바꾼다. 이름과 그림은 js/jobwork-data.js에 있다.
--   car: 고친 차 (색 0~11, 무늬 0~6), power: 불빛 장식 (전구 색 0~5, 깜빡임 0~2), build: 무늬 돌 (네 번 되풀이할 열여섯 칸의 색 0~5)
--   ship: 배 (몸 색 0~5, 돛이나 띠 색 0~5), oil: 열기구 (바탕 색 0~5, 무늬 색 0~5)
create or replace function public.kids__jobwork_jobs()
returns jsonb language sql immutable security definer set search_path = '' as $$
  select jsonb_build_object(
    'wood', jsonb_build_object('days', 7, 'show', 8, 'look', '^[0-5]-[0-5]$', 'menu', '{"gable": 0, "round": 0, "log": 0, "two": 1, "mush": 1, "post": 1, "bell": 2, "castle": 2, "ark": 2}'::jsonb),
    'car', jsonb_build_object('days', 7, 'show', 6, 'look', '^([0-9]|1[01])-[0-6]$', 'menu', '{"open": 0, "truck": 0, "jeep": 0, "police": 1, "fire": 1, "bus": 1, "cargo": 2, "monster": 2, "sport": 2}'::jsonb),
    'power', jsonb_build_object('days', 7, 'show', 8, 'look', '^[0-5]-[0-2]$', 'menu', '{"star": 0, "moon": 0, "heart": 0, "tree": 1, "fish": 1, "bell": 1, "crown": 2, "dove": 2, "boat": 2}'::jsonb),
    'build', jsonb_build_object('days', 7, 'show', 8, 'look', '^[0-5]{16}$', 'menu', '{"square": 0, "round": 0, "dia": 0, "brick": 1, "fan": 1, "leaf": 1, "star": 2, "hexa": 2, "flower": 2}'::jsonb),
    'ship', jsonb_build_object('days', 7, 'show', 6, 'look', '^[0-5]-[0-5]$', 'menu', '{"raft": 0, "row": 0, "sail": 0, "tug": 1, "fisher": 1, "ferry": 1, "tall": 2, "cruise": 2, "ice": 2}'::jsonb),
    'oil', jsonb_build_object('days', 7, 'show', 5, 'look', '^[0-5]-[0-5]$', 'menu', '{"stripe": 0, "check": 0, "dot": 0, "wave": 1, "heart": 1, "star": 1, "rainbow": 2, "fish": 2, "crown": 2}'::jsonb)
  )
$$;
revoke all on function public.kids__jobwork_jobs() from public, anon, authenticated;
