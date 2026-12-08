// 진숲 어린이 마을 — ⭐ 바로가기: 오늘 할 일, 열매 은행, 가방, 상점, 마을 일자리, 물가판 같은 것을 한 화면에서 (2026-12-08)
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
    if (!list.length) { sec.replaceChildren(h('h3', {}, '✅ 오늘 할 일'), h('p', { class: 'note' }, '오늘 할 일이 곧 올라와요.')); return; }
    const left = list.filter((m) => !m.done), did = list.filter((m) => m.done);
    const card = (m) => h('button', {
      class: 'todo' + (m.done ? ' done' : ''), type: 'button', onclick: () => { if (m.go) { close(); m.go(); } },
    }, h('b', {}, `${m.icon} ${m.title}`), h('span', {}, m.sub || ''), h('em', {}, m.state || (m.done ? '마침' : '아직')));
    // 아직 안 한 일만 펼쳐 두고, 다 한 일은 접어 둔다 (바로가기가 길어지지 않게)
    sec.replaceChildren(h('h3', {}, `✅ 오늘 할 일 ${did.length}/${list.length}`),
      h('p', { class: 'note' }, !left.length ? '오늘 할 일을 다 했어요! 정말 멋져요. 🎉' : `아직 ${left.length}가지가 남았어요. 누르면 그곳으로 가요.`),
      left.length ? h('div', { class: 'board-todo nb-todo qk-todo' }, left.map(card)) : null,
      did.length ? h('details', { class: 'qk-did' }, h('summary', {}, `다 한 일 ${did.length}가지 보기`), h('div', { class: 'board-todo nb-todo qk-todo' }, did.map(card))) : null);
  }
  function open() {
    const n = fruits();
    const todo = h('section', { class: 'bank-sec qk-sec' }, h('h3', {}, '✅ 오늘 할 일'), h('p', { class: 'fb-empty' }, '오늘 할 일을 모으는 중…'));
    const secs = groups().filter((g) => g.items.length).map((g) => h('section', { class: 'bank-sec qk-sec' }, h('h3', {}, g.title),
      g.note ? h('p', { class: 'note' }, g.note) : null, h('div', { class: 'qk-grid' }, g.items.map(tile))));
    body = h('div', { class: 'talk quick bank' },
      Number.isInteger(n) ? h('div', { class: 'bank-top' }, h('span', { class: 'pill' }, `🍎 가진 열매 ${n}개`)) : null,
      ...secs.slice(0, 1), todo, ...secs.slice(1),
      h('p', { class: 'note qk-key' }, '컴퓨터에서는 Q 키를 눌러도 바로가기가 열려요.'),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => close() }, '닫기')));
    openSheet('⭐ 바로가기', body, 'bank-sheet');
    drawTodo(todo);
  }
  if (btn) btn.addEventListener('click', () => open());
  return { open };
}
