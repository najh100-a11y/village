// 진숲 어린이 마을 — 🎯 오늘 미션 (예전 이름 '바로가기'): 오늘 할 일, 열매 은행, 가방, 상점, 마을 일자리, 물가판 같은 것을 한 화면에서 (2026-12-08)
// 2026-12-09: 이름을 '오늘 미션'으로 바꾸고, 단추에 남은 미션 수(빨간 숫자)와 채워지는 막대를 달았다. 남은 미션이 있는데 아직 안 열어 봤으면
// 단추가 몇 초마다 한 번 들썩인다. 다 하면 노란 별이 뜬다. 창을 열면 오늘 미션이 맨 위에 오고, 말씀 활동에는 받을 열매 수가 붙는다.
// 마을이 넓어져서 은행이나 회사에 가려면 한참 걸어야 했다. 바로가기에서는 은행·헌금·가방·상점·일자리·물가판 창을 그 자리에서 열고,
// 그곳에 가서 해야 하는 놀이(들판, 비행장, 바다거북, 무역 항구)는 눌러서 걸어간다.
// 무엇을 보일지는 앱이 기능(features)에 맞춰 groups()로 정한다.
import { h } from './ui.js';

export function createQuick({ openSheet, close, missions, groups, fruits = () => null }) {
  let body = null;
  const btn = document.getElementById('btnQuick');
  function tile(t) {
    return h('button', {
      class: 'qk-tile' + (t.walk ? ' walk' : ''), type: 'button',
      'aria-label': `${t.name}${t.walk ? ' (걸어가기)' : ''}${t.sub ? `: ${t.sub}` : ''}`,
      onclick: () => { close(); t.run(); },
    }, h('span', { class: 'qk-ic', 'aria-hidden': 'true' }, t.icon), h('b', {}, t.name), t.sub ? h('small', {}, t.sub) : null,
      t.walk ? h('em', { 'aria-hidden': 'true' }, '🚶 걸어가요') : null);
  }
  async function drawTodo(sec) {
    let list = [];
    try { list = await missions(); } catch (e) { list = []; }
    if (!sec.isConnected) return;
    lastAt = Date.now();
    if (!list.length) { sec.replaceChildren(h('h3', {}, '🎯 오늘 미션'), h('p', { class: 'note' }, '오늘 미션이 곧 올라와요.')); return; }
    const left = list.filter((m) => !m.done), did = list.filter((m) => m.done);
    const card = (m) => h('button', {
      class: 'todo' + (m.done ? ' done' : ''), type: 'button', onclick: () => { if (m.go) { close(); m.go(); } },
    }, h('b', {}, `${m.icon} ${m.title}`), h('span', {}, m.sub || ''),
      h('div', { class: 'qk-tags' }, h('em', {}, m.state || (m.done ? '마침' : '아직')), !m.done && m.reward ? h('i', { class: 'qk-rw' }, m.reward) : null));
    paint(list, true);
    // 아직 안 한 일만 펼쳐 두고, 다 한 일은 접어 둔다 (창이 길어지지 않게)
    sec.replaceChildren(h('h3', {}, `✅ ${list.length}가지 가운데 ${did.length}가지 해냈어요`),
      h('p', { class: 'note' }, !left.length ? '오늘 미션을 다 했어요! 정말 멋져요. 🎉' : `아직 ${left.length}가지가 남았어요. 누르면 그곳으로 가요.`),
      left.length ? h('div', { class: 'board-todo nb-todo qk-todo' }, left.map(card)) : null,
      did.length ? h('details', { class: 'qk-did' }, h('summary', {}, `다 한 일 ${did.length}가지 보기`), h('div', { class: 'board-todo nb-todo qk-todo' }, did.map(card))) : null);
  }
  // 단추: 남은 미션 수, 채워지는 막대, 들썩임
  const badge = btn && btn.querySelector('.nb-badge');
  const bar = btn && btn.querySelector('.qk-bar i');
  let seenLeft = -1, lastAt = 0, busy = false;
  function paint(list, seen = false) {
    if (!btn) return;
    const left = list.filter((m) => !m.done).length, all = list.length;
    if (seen) seenLeft = left; // 창에서 본 수. 이보다 늘어나면(새 미션) 다시 들썩인다
    if (bar) bar.style.width = all ? `${Math.round(((all - left) / all) * 100)}%` : '0%';
    if (badge) {
      badge.hidden = !all;
      badge.textContent = left ? String(left) : '★';
      badge.classList.toggle('all', !left);
    }
    btn.classList.toggle('alldone', all > 0 && !left);
    btn.classList.toggle('nudge', left > 0 && left > seenLeft);
    btn.setAttribute('aria-label', all ? (left ? `오늘 미션: ${left}가지가 남았어요` : '오늘 미션: 다 했어요') : '오늘 미션');
  }
  // 남은 미션을 다시 센다 (마을에 들어올 때, 창을 닫을 때, 2분마다). 너무 자주 서버에 묻지 않게 20초 안에는 다시 묻지 않는다
  async function refresh(force = false) {
    if (!btn || btn.hidden || busy || (!force && Date.now() - lastAt < 20000)) return;
    busy = true; lastAt = Date.now();
    try { paint(await missions()); } catch (e) { /* 다음에 다시 */ } finally { busy = false; }
  }
  function open() {
    const n = fruits();
    if (btn) btn.classList.remove('nudge'); // 열어 봤으니 그만 들썩인다
    const todo = h('section', { class: 'bank-sec qk-sec qk-today' }, h('h3', {}, '🎯 오늘 미션'), h('p', { class: 'fb-empty' }, '오늘 미션을 모으는 중…'));
    const secs = groups().filter((g) => g.items.length).map((g) => h('section', { class: 'bank-sec qk-sec' }, h('h3', {}, g.title),
      g.note ? h('p', { class: 'note' }, g.note) : null, h('div', { class: 'qk-grid' }, g.items.map(tile))));
    body = h('div', { class: 'talk quick bank' },
      Number.isInteger(n) ? h('div', { class: 'bank-top' }, h('span', { class: 'pill' }, `🍎 가진 열매 ${n}개`)) : null,
      todo, ...secs,
      h('p', { class: 'note qk-key' }, '컴퓨터에서는 Q 키를 눌러도 오늘 미션 창이 열려요.'),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => close() }, '닫기')));
    openSheet('🎯 오늘 미션', body, 'bank-sheet');
    drawTodo(todo);
  }
  if (btn) btn.addEventListener('click', () => open());
  document.addEventListener('kv-modal-close', () => refresh());
  setInterval(() => { if (!document.hidden) refresh(true); }, 120000);
  return { open, refresh };
}
