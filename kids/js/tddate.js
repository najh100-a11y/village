// 진숲 어린이 마을 — 통독을 시작한 날 (2026-12-26, 목사님)
// 2027년 1월 1일부터 필사를 쉬고, 온 교회가 읽는 통독 본문을 이야기로 날마다 읽는다. 필사 도서관 자리에는 통독 등대가 선다.
// 건물과 글은 이 날짜로 저절로 바뀐다(한국 시각). 체험판에서는 미리 볼 수 있게 늘 켜 두고, 주소에 td=off를 붙이면 예전 모습이다.
export const TD_FROM = '2027-01-01';
const q = new URLSearchParams(location.search);
const demo = q.has('demo') || window.KV_FORCE_DEMO === true;
const flag = () => { try { return localStorage.getItem('kv.td_on') === '1'; } catch (e) { return false; } };
export const seoulDay = (t = Date.now()) => new Date(t + 9 * 3600000).toISOString().slice(0, 10);
export const TD_ON = demo ? q.get('td') !== 'off' : seoulDay() >= TD_FROM || flag();
// 서버가 통독이 시작되었다고 알리는데 이 기기 시계가 늦거나 켜 둔 채 새해가 되었으면, 표시해 두고 한 번만 새로 연다
export function tdSync(t) {
  if (demo || TD_ON || !t || !t.td_from || !(t.today >= t.td_from) || flag()) return false;
  try { localStorage.setItem('kv.td_on', '1'); } catch (e) { return false; }
  if (!flag()) return false;
  location.reload();
  return true;
}
// 열매를 모으는 말씀 활동 이름
export const WORD_ACTS = TD_ON ? '통독, 묵상, 암송' : '암송, 묵상, 필사';
