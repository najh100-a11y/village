// 진숲 어린이 마을 — 🔔 알림판: 오늘 할 일, 새 소식, 선생님 공지 (2026-12-08)
// 예전에는 새 소식이 마을에 들어올 때 잠깐 뜨는 알림으로만 보여서 놓치면 다시 볼 곳이 없었다.
// 이제 알림판에 모아 두고, 아직 안 읽은 새 소식과 공지 수를 단추에 빨간 숫자로 보인다.
// 읽음 표시는 기기마다 남긴다: 새 소식은 kv.news.<이름>, 공지는 kv.notice.seen(본 공지 가운데 가장 큰 번호).
import { h } from './ui.js';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 이 기기에 남기지 못해도 괜찮다 */ } },
};
const dayText = (iso) => { const [y, mo, d] = String(iso).slice(0, 10).split('-').map(Number); return y ? `${mo}월 ${d}일` : ''; };
const whenText = (at) => { const d = new Date(at); return Number.isFinite(d.getTime()) ? `${d.getMonth() + 1}월 ${d.getDate()}일` : ''; };

export function createNoticeBoard({ openSheet, close, rpc, getToken, features, missions, onSessionLost }) {
  let news = []; // { key, text, date, go }
  let notes = []; // 선생님 공지 { id, body, at }
  let tab = 'todo', body = null;
  let wasSeen = { news: new Set(), note: 0 }; // 창을 열 때 이미 읽었던 것 ('새로' 표시는 창을 닫을 때까지 그대로 둔다)
  const btn = document.getElementById('btnNotice');
  const badge = btn ? btn.querySelector('.nb-badge') : null;

  const seenNews = (k) => !!store.get(`kv.news.${k}`);
  const noteSeen = () => Number(store.get('kv.notice.seen') || 0);
  const unseenNews = () => news.filter((n) => !seenNews(n.key));
  const unseenNotes = () => notes.filter((n) => n.id > noteSeen());
  function paint() {
    if (!btn) return;
    const n = unseenNews().length + unseenNotes().length;
    btn.hidden = false;
    if (badge) { badge.textContent = n > 99 ? '99+' : String(n); badge.hidden = !n; }
    btn.setAttribute('aria-label', n ? `알림판: 안 읽은 소식 ${n}개` : '알림판: 오늘 할 일, 새 소식, 선생님 공지');
  }
  // 새 소식 목록 (앱이 기능에 맞춰 만든다). 이 기기로 처음 들어왔으면 지난 소식은 모두 읽은 것으로 둔다
  function setNews(list, firstHere = false) {
    news = list;
    if (firstHere) for (const n of news) store.set(`kv.news.${n.key}`, '1');
    paint();
    return unseenNews().length;
  }
  // 선생님 공지를 서버에서 새로 읽는다. 새로 생긴 공지 수를 돌려준다
  async function refreshNotes() {
    if (!features().notice) return 0;
    try { notes = await rpc('kids_notices', { p_token: getToken() }); } catch (e) {
      if (e.code === 'SESSION') onSessionLost();
      return 0;
    }
    if (!Array.isArray(notes)) notes = [];
    paint();
    return unseenNotes().length;
  }

  async function open(which = null) {
    tab = which || (unseenNotes().length ? 'notes' : unseenNews().length ? 'news' : 'todo');
    wasSeen = { news: new Set(news.filter((n) => seenNews(n.key)).map((n) => n.key)), note: noteSeen() };
    body = h('div', { class: 'talk notice-board' });
    openSheet('🔔 알림판', body, 'bank-sheet');
    draw();
    refreshNotes().then(() => { if (body && body.isConnected && tab === 'notes') draw(); });
  }
  function draw() {
    if (!body || !body.isConnected) return;
    const nn = unseenNews().length, nt = unseenNotes().length;
    const tabs = h('div', { class: 'trade-tabs', role: 'tablist' },
      [['todo', '✅ 오늘 할 일', 0], ['news', '🆕 새 소식', nn], ['notes', '📢 선생님 공지', nt]].map(([id, label, n]) => h('button', {
        type: 'button', role: 'tab', class: tab === id ? 'on' : '', 'aria-selected': String(tab === id), onclick: () => { tab = id; draw(); },
      }, label, n ? h('i', { class: 'nb-dot' }, String(n)) : null)));
    const view = h('div', { class: 'nb-view' });
    body.replaceChildren(tabs, view);
    if (tab === 'news') drawNews(view);
    else if (tab === 'notes') drawNotes(view);
    else drawTodo(view);
  }

  // ---------- 오늘 할 일 ----------
  async function drawTodo(view) {
    view.replaceChildren(h('p', { class: 'fb-empty' }, '오늘 할 일을 모으는 중…'));
    let list = [];
    try { list = await missions(); } catch (e) { list = []; }
    if (!view.isConnected) return;
    if (!list.length) { view.replaceChildren(h('p', { class: 'fb-empty' }, '오늘 할 일이 곧 올라와요.')); return; }
    const done = list.filter((m) => m.done).length;
    view.replaceChildren(
      h('p', { class: 'note' }, done === list.length ? '오늘 할 일을 다 했어요! 정말 멋져요. 🎉' : `${list.length}가지 가운데 ${done}가지를 했어요. 누르면 그곳으로 가요.`),
      h('div', { class: 'board-todo nb-todo' }, list.map((m) => h('button', {
        class: 'todo' + (m.done ? ' done' : ''), type: 'button', onclick: () => { if (m.go) { close(); m.go(); } },
      }, h('b', {}, `${m.icon} ${m.title}`), h('span', {}, m.sub || ''), h('em', {}, m.state || (m.done ? '마침' : '아직'))))));
  }

  // ---------- 새 소식 ----------
  function drawNews(view) {
    const dated = news.filter((n) => n.date).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    const old = news.filter((n) => !n.date);
    const item = (n) => {
      const fresh = !wasSeen.news.has(n.key);
      return h('li', { class: fresh ? 'fresh' : '' },
        h('div', { class: 'nb-meta' }, fresh ? h('span', { class: 'nb-new' }, '새로') : null, n.date ? h('span', {}, dayText(n.date)) : null),
        h('p', {}, n.text.replace(/^새 소식!\s*/, '')),
        n.go ? h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { close(); n.go(); } }, n.goText || '가 보기') : null);
    };
    // 이 칸을 열면 지금 보인 소식은 읽은 것으로 한다 (새로 표시는 이번에는 그대로 보인다)
    for (const n of news) store.set(`kv.news.${n.key}`, '1');
    paint();
    view.replaceChildren(
      h('p', { class: 'note' }, '마을에 새로 생긴 것과 바뀐 것이에요. 가장 최근 것이 위에 있어요.'),
      h('ul', { class: 'nb-list' }, dated.map(item)),
      old.length ? h('details', { class: 'nb-old' }, h('summary', {}, `지난 소식 ${old.length}개 (2026년 11월 3일 전)`), h('ul', { class: 'nb-list' }, old.map(item))) : null);
  }

  // ---------- 선생님 공지 ----------
  function drawNotes(view) {
    const seen = wasSeen.note;
    if (!notes.length) view.replaceChildren(h('p', { class: 'fb-empty' }, '아직 선생님 공지가 없어요.'));
    else view.replaceChildren(h('ul', { class: 'nb-list' }, notes.map((n) => h('li', { class: n.id > seen ? 'fresh' : '' },
      h('div', { class: 'nb-meta' }, n.id > seen ? h('span', { class: 'nb-new' }, '새로') : null, h('span', {}, whenText(n.at))),
      h('p', { class: 'nb-body' }, n.body)))));
    const top = notes.reduce((a, n) => Math.max(a, n.id), 0);
    if (top > seen) store.set('kv.notice.seen', String(top));
    paint();
  }

  if (btn) btn.addEventListener('click', () => open());
  return {
    open, setNews, refreshNotes, paint,
    unseen: () => unseenNews().length + unseenNotes().length,
    newNotes: () => unseenNotes(),
  };
}
