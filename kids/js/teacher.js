// 진숲 어린이 마을 — 선생님 화면
import { TD_FROM } from './tddate.js';
import { rpc, message, DEMO, store } from './api.js';
import { CAREERS } from './career-data.js';
import { JOBWORK } from './jobwork-data.js';
import { h, showImage } from './ui.js';
import { drawFaceIcon, normalizeAvatar } from './face.js';
import { HOME_ITEMS, HARVEST, SPACES, XMAS_SET } from './homeitems.js';
import { ROPES, SHOP_ROPES } from './ropes.js';
import { HOUSE_ITEMS } from './houses-data.js';
import { VEHICLES, PARTS } from './vehicles-data.js';
import { WARDROBE } from './wardrobe.js';
import { PET_ITEMS, PET_IDS } from './pets-data.js';
import { PETWEAR } from './petwear-data.js';
import { SALES, SELL_DAY_CHOICES, salePrice, GIFT_MSG_TEXT, seoulWhen, BUG_NAMES, REWARD_CHOICES } from './economy.js';
import { FISH } from './play-data.js';
import { treasureById } from './beach-data.js';

const $ = (s) => document.querySelector(s);
let token = store.get('teacher.token');
let data = null;
let weeks = [];
let posts = [];
const openWeeks = new Set();
let tab = 'stamp'; // 처음 여는 탭: 말씀 도장 (주일에 가장 많이 쓴다)

function toast(t) {
  const el = $('#toast');
  el.textContent = t;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2800);
}
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function age(birth) {
  const b = new Date(birth + 'T00:00:00');
  const t = new Date();
  let a = t.getFullYear() - b.getFullYear();
  if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) a--;
  return a;
}
function birthLabel(birth) {
  const [, m, d] = birth.split('-').map(Number);
  return `${m}월 ${d}일생 · 만 ${age(birth)}세`;
}
function ago(iso) {
  if (!iso) return '아직 안 들어옴';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 3600) return '방금 전';
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  const days = Math.floor(diff / 86400);
  if (days < 30) return `${days}일 전`;
  return new Date(iso).toLocaleDateString('ko-KR');
}
// 두 번 눌러야 지워지는 버튼
function confirmButton(label, confirmLabel, onConfirm, cls = 'btn btn-sm') {
  const b = h('button', { class: cls, type: 'button' }, label);
  let armed = false, timer = null;
  b.addEventListener('click', async () => {
    if (!armed) {
      armed = true;
      b.className = 'btn btn-sm btn-danger';
      b.textContent = confirmLabel;
      timer = setTimeout(() => { armed = false; b.className = cls; b.textContent = label; }, 4000);
      return;
    }
    clearTimeout(timer);
    b.disabled = true;
    await onConfirm();
  });
  return b;
}
async function call(fn, args, errEl) {
  if (errEl) errEl.textContent = '';
  try {
    return await rpc(fn, { p_token: token, ...args });
  } catch (e) {
    if (e.code === 'SESSION') { logoutLocal(); toast('다시 로그인해 주세요.'); throw e; }
    if (errEl) errEl.textContent = message(e); else toast(message(e));
    throw e;
  }
}

// ---------- 시작 ----------
async function boot() {
  if (DEMO) $('#demoNote').hidden = false;
  bind();
  if (token) {
    try { await refresh(); return showMain(); } catch (e) { token = null; store.del('teacher.token'); }
  }
  let needSetup = false;
  try { needSetup = await rpc('kids_teacher_setup_needed', {}); } catch (e) { $('#loginErr').textContent = message(e); }
  $(needSetup ? '#setupView' : '#loginView').hidden = false;
}

function bind() {
  $('#setupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#setupErr');
    err.textContent = '';
    try {
      const r = await rpc('kids_teacher_setup', { p_code: $('#setupCode').value, p_login_id: $('#setupId').value, p_password: $('#setupPw').value, p_name: $('#setupName').value });
      if (!r.ok) { err.textContent = message({ code: r.error }); return; }
      loginDone(r.token);
    } catch (e2) { err.textContent = message(e2); }
  });
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#loginErr');
    err.textContent = '';
    try {
      const r = await rpc('kids_teacher_login', { p_login_id: $('#loginId').value, p_password: $('#loginPw').value });
      if (!r.ok) { err.textContent = r.error === 'LOCKED' ? '여러 번 틀려서 15분 동안 잠겼어요.' : message({ code: r.error }); return; }
      loginDone(r.token);
    } catch (e2) { err.textContent = message(e2); }
  });
  // 선생님 주민으로 마을에 들어가기: 처음이면 서버가 주민을 만들고 열매 100개를 준다
  $('#villageGo').addEventListener('click', async () => {
    const btn = $('#villageGo');
    btn.disabled = true;
    try {
      const r = await rpc('kids_t_village_enter', { p_token: token });
      store.set('token', r.token);
      if (r.new) store.set('tv.new', '1'); // 마을에서 '열매 100개를 드렸어요'를 한 번 알린다
      location.href = 'index.html' + location.search; // 체험판(?demo)이면 체험판 마을로
    } catch (e) {
      toast(message(e));
      btn.disabled = false;
    }
  });
  $('#logoutBtn').addEventListener('click', async () => {
    try { await rpc('kids_logout', { p_token: token }); } catch (e) { /* 무시 */ }
    logoutLocal();
  });
  for (const b of document.querySelectorAll('.tab')) b.addEventListener('click', () => showTab(b.dataset.tab));
  $('#stampRefresh').addEventListener('click', async () => { try { await refresh(); toast('새로 불러왔어요.'); } catch (e) { /* 위에서 알린다 */ } });
  $('#stampSearch').addEventListener('input', () => renderStampKids());
  $('#addKidBtn').addEventListener('click', () => {
    $('#kidForm').hidden = false;
    $('#newCard').hidden = true;
    $('#kConsent').value = todayStr();
    $('#kName').focus();
  });
  $('#kCancel').addEventListener('click', () => { $('#kidForm').hidden = true; $('#kidForm').reset(); });
  $('#kidForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('#kName').value.trim(), id = $('#kId').value.trim(), pin = $('#kPin').value.trim();
    try {
      await call('kids_t_create_child', { p_login_id: id, p_pin: pin, p_name: name, p_birthdate: $('#kBirth').value, p_consent_date: $('#kConsent').value }, $('#kErr'));
    } catch (e2) { return; }
    $('#kidForm').reset();
    $('#kidForm').hidden = true;
    const card = $('#newCard');
    card.replaceChildren(h('div', { class: 'card', style: 'display:grid;gap:10px' },
      h('p', { class: 'note' }, h('b', {}, name), ' 계정을 만들었어요. 아래 아이디와 비밀번호를 아이에게 알려 주세요. 비밀번호는 지금 한 번만 보여요.'),
      h('div', { class: 'cardline' }, h('span', {}, '아이디'), id, h('span', {}, '비밀번호'), pin),
      h('div', { class: 'form-actions' }, h('button', { class: 'btn btn-sm', type: 'button', onclick: () => { card.hidden = true; } }, '확인했어요'))));
    card.hidden = false;
    await refresh();
  });
  $('#chatRefresh').addEventListener('click', () => reloadVillage());
  $('#fbRefresh').addEventListener('click', () => reloadFeedback());
  $('#addVerseBtn').addEventListener('click', () => {
    const list = $('#verseList');
    const max = Math.max(0, ...data.verses.map((v) => v.sort_order));
    list.prepend(verseEditor({ id: null, ref: '', body: '', sort_order: max + 1, is_published: false, is_current: false }));
    list.querySelector('input').focus();
  });
  $('#teacherForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await call('kids_t_create_teacher', { p_login_id: $('#tId').value, p_password: $('#tPw').value, p_name: $('#tName').value }, $('#tErr')); } catch (e2) { return; }
    $('#teacherForm').reset();
    toast('선생님 계정을 더했어요.');
    await refresh();
  });
  $('#pwForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await call('kids_t_change_password', { p_old: $('#pOld').value, p_new: $('#pNew').value }, $('#pErr')); } catch (e2) { return; }
    $('#pwForm').reset();
    toast('비밀번호를 바꿨어요. 다른 기기에서는 다시 로그인해야 해요.');
  });
  $('#dlgClose').addEventListener('click', () => $('#kidDlg').close());
}

function loginDone(t) {
  token = t;
  store.set('teacher.token', t);
  $('#setupView').hidden = true;
  $('#loginView').hidden = true;
  refresh().then(showMain).catch(() => {});
}
function logoutLocal() {
  token = null;
  store.del('teacher.token');
  $('#mainView').hidden = true;
  $('#meBox').hidden = true;
  $('#loginView').hidden = false;
}

async function refresh() {
  await checkLectio();
  const [o, w, p, st, su] = await Promise.all([
    rpc('kids_t_overview', { p_token: token }),
    rpc('kids_t_weeks', { p_token: token }),
    rpc('kids_t_posts', { p_token: token }),
    rpc('kids_t_storage', { p_token: token }).catch(() => null),
    rpc('kids_t_signup', { p_token: token }).catch(() => null),
    rpc('kids_t_village', { p_token: token }).catch(() => null),
    rpc('kids_t_feedback', { p_token: token }).catch(() => null),
    rpc('kids_t_bank', { p_token: token }).catch(() => null),
    rpc('kids_t_trade', { p_token: token }).catch(() => null),
    rpc('kids_t_notices', { p_token: token }).catch(() => null),
    rpc('kids_t_tithe', { p_token: token }).catch(() => null),
    rpc('kids_t_kingdom', { p_token: token }).catch(() => null),
    rpc('kids_t_field', { p_token: token }).catch(() => null),
    rpc('kids_t_works', { p_token: token }).catch(() => null),
    rpc('kids_t_air', { p_token: token }).catch(() => null),
    rpc('kids_t_sea', { p_token: token }).catch(() => null),
    rpc('kids_t_food', { p_token: token }).catch(() => null),
    rpc('kids_t_stocks', { p_token: token }).catch(() => null),
    rpc('kids_t_store', { p_token: token }).catch(() => null),
    rpc('kids_t_career', { p_token: token }).catch(() => null),
    loadSurf(),
    loadSnow(),
    loadTongdok(), // 결과는 tdDays에 (아래 r[]의 차례를 바꾸지 않게 맨 끝에)
  ]).then((r) => { careerData = r[19]; storeData = r[18]; stockData = r[17]; villageConf = r[5]; feedback = r[6]; bankData = r[7]; tradeData = r[8]; noticeData = r[9]; titheData = r[10]; kingdomData = r[11]; fieldData = r[12]; worksData = r[13]; airData = r[14]; seaData = r[15]; foodData = r[16]; return r; });
  signup = su;
  data = o;
  weeks = w || [];
  posts = p || [];
  storage = st;
  render();
}
function showMain() {
  $('#mainView').hidden = false;
  $('#meBox').hidden = false;
  showTab(tab);
}
function showTab(t) {
  tab = t;
  for (const b of document.querySelectorAll('.tab')) b.setAttribute('aria-selected', String(b.dataset.tab === t));
  for (const id of ['stamp', 'kids', 'weeks', 'posts', 'verses', 'village', 'feedback', 'teachers']) $(`#tab-${id}`).hidden = id !== t;
}

// ---------- 그리기 ----------
function render() {
  $('#meName').textContent = data.me.name;
  $('#kidCount').textContent = `(${data.children.length})`;
  $('#verseCount').textContent = `(${data.verses.length})`;
  $('#weekCount').textContent = weeks.length ? `(${weeks.filter((w) => w.is_published).length}/${weeks.length})` : '';
  $('#postCount').textContent = posts.length ? `(${posts.length})` : '';
  renderStamp();
  renderKids();
  renderWeeks();
  renderPosts();
  renderVerses();
  renderVillage();
  renderFeedback();
  renderTeachers();
}

// ---------- 말씀 도장: 아이가 선생님 앞에서 외우면 바로 찍는다 ----------
let stampVerse = null; // 고른 구절 id
const stampOf = (c, vid) => c.memory.find((m) => m.verse_id === vid);
function stampVerses() {
  const list = data.verses.filter((v) => v.is_published);
  const cur = list.find((v) => v.is_current);
  // 이번 주 말씀을 맨 앞에, 나머지는 공개한 차례대로
  return cur ? [cur, ...list.filter((v) => v !== cur)] : list;
}
function renderStamp() {
  const verses = stampVerses();
  const cur = verses.find((v) => v.is_current);
  if (!verses.some((v) => v.id === stampVerse)) stampVerse = verses.length ? verses[0].id : null;
  const curN = cur ? data.children.filter((c) => (stampOf(c, cur.id) || {}).passed).length : 0;
  $('#stampCount').textContent = cur && curN ? `(이번 주 ${curN})` : '';
  if (!verses.length) {
    $('#stampVerses').replaceChildren();
    $('#stampVerse').replaceChildren(h('p', {}, '아이들에게 공개한 암송 구절이 아직 없어요. ‘주간 계획’이나 ‘암송 구절’ 탭에서 공개하면 여기에서 도장을 찍을 수 있어요.'));
    $('#stampKids').replaceChildren();
    $('#stampSum').textContent = '';
    return;
  }
  $('#stampVerses').replaceChildren(...verses.map((v) => {
    const n = data.children.filter((c) => (stampOf(c, v.id) || {}).passed).length;
    return h('button', {
      type: 'button', role: 'tab', 'aria-selected': String(v.id === stampVerse),
      onclick: () => { stampVerse = v.id; renderStamp(); },
    }, v.is_current ? `이번 주 · ${v.ref}` : v.ref, n ? h('small', {}, `도장 ${n}`) : null);
  }));
  const v = verses.find((x) => x.id === stampVerse);
  $('#stampVerse').replaceChildren(h('h3', {}, v.ref), h('p', {}, v.body),
    h('small', {}, v.version === 'NJHV' ? 'NJHV · 나종현 번역' : `성경전서 ${v.version || '개역개정'}판 · 대한성서공회 (아이가 외우는 동안 함께 보며 확인해요)`));
  renderStampKids();
}
function renderStampKids() {
  const box = $('#stampKids');
  const v = data.verses.find((x) => x.id === stampVerse);
  if (!box || !v) return;
  const q = $('#stampSearch').value.trim();
  const kids = data.children.filter((c) => !q || [c.name, c.village_name, c.login_id].some((t) => t && t.includes(q)));
  // 이 말씀을 연습한 아이가 먼저 (도장 받을 아이일 가능성이 크다), 그다음 이름 차례
  const score = (c) => { const m = stampOf(c, v.id); return m && m.passed ? 1 : m && m.practice_count ? 0 : 2; };
  kids.sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name, 'ko'));
  const done = data.children.filter((c) => (stampOf(c, v.id) || {}).passed).length;
  const tried = data.children.filter((c) => (stampOf(c, v.id) || {}).practice_count).length;
  $('#stampSum').textContent = `도장 ${done}명 · 연습한 아이 ${tried}명 · 모두 ${data.children.length}명`;
  if (!kids.length) { box.replaceChildren(h('div', { class: 'card empty' }, q ? '그 이름의 아이가 없어요.' : '아직 아이 계정이 없어요.')); return; }
  box.replaceChildren(...kids.map((c) => stampRow(c, v)));
}
function stampRow(c, v, pop = false) {
  const m = stampOf(c, v.id) || { practice_count: 0, best_score: 0, passed: false };
  const cv = h('canvas', { width: 96, height: 96, 'aria-hidden': 'true' });
  drawFaceIcon(cv, normalizeAvatar(c.avatar));
  const row = h('div', { class: 'stamp-kid' + (m.passed ? ' done' : '') });
  const act = async (on, btn) => {
    if (!on && !confirm(`${c.name}의 ${v.ref} 도장을 지울까요? 도장으로 받은 열매도 다시 빠져요.`)) return;
    btn.disabled = true;
    let r;
    try { r = await call('kids_t_set_pass', { p_child_id: c.id, p_verse_id: v.id, p_passed: on }); } catch (e) { btn.disabled = false; return; }
    let mm = stampOf(c, v.id);
    if (!mm) { mm = { verse_id: v.id, practice_count: 0, best_score: 0, passed: false }; c.memory.push(mm); }
    mm.passed = on;
    if (Number.isFinite(r.fruits)) c.fruits = r.fruits;
    const got = Number.isInteger(r.stamp) ? r.stamp : stampN();
    toast(on ? `${c.name}에게 도장을 찍었어요! 열매 ${got}개를 받았어요. (지금 열매 ${c.fruits}개)` : `${c.name}의 도장을 지웠어요. 열매 ${got}개를 뺐어요. (지금 열매 ${c.fruits}개)`);
    row.replaceWith(stampRow(c, v, on));
    renderKids();
    const n = data.children.filter((x) => (stampOf(x, v.id) || {}).passed).length;
    $('#stampSum').textContent = $('#stampSum').textContent.replace(/^도장 \d+명/, `도장 ${n}명`);
    const tabN = data.verses.find((x) => x.is_current);
    const curN = tabN ? data.children.filter((x) => (stampOf(x, tabN.id) || {}).passed).length : 0;
    $('#stampCount').textContent = tabN && curN ? `(이번 주 ${curN})` : '';
    for (const b of document.querySelectorAll('#stampVerses button')) if (b.getAttribute('aria-selected') === 'true') {
      const sm = b.querySelector('small') || b.appendChild(h('small'));
      sm.textContent = n ? `도장 ${n}` : '';
    }
  };
  const btn = m.passed
    ? h('button', { class: 'btn btn-sm btn-ghost', type: 'button', onclick: (e) => act(false, e.currentTarget) }, '지우기')
    : h('button', { class: 'btn btn-stamp', type: 'button', onclick: (e) => act(true, e.currentTarget) }, '도장 찍기');
  row.append(cv,
    h('div', {}, h('div', { class: 'nm' }, c.name, c.village_name && c.village_name !== c.name ? h('span', { class: 'sub' }, ` (${c.village_name})`) : null),
      h('div', { class: 'sub' }, m.practice_count ? `이 말씀 연습 ${m.practice_count}번 · 최고 ${m.best_score}점` : '이 말씀은 아직 연습 안 했어요',
        m.passed && m.auto ? h('span', { class: 'pill', style: 'margin-left:6px', title: '세 번 연습했거나 90점 이상이라 저절로 찍힌 도장' }, '연습 도장') : null)),
    h('div', { class: 'acts' },
      m.passed ? h('span', { class: 'stamped' + (pop ? ' pop' : ''), 'aria-label': '도장 받음' }, '참 잘', h('br'), '했어요') : null, btn));
  return row;
}

// ---------- 마을 건의함 ----------
let feedback = null;
const FB_KIND = { idea: '바라는 것', bug: '이상한 곳', like: '좋은 점', etc: '그 밖의 이야기' };
async function reloadFeedback() {
  try { feedback = await call('kids_t_feedback', {}); } catch (e) { return; }
  renderFeedback();
}
function renderFeedback() {
  const list = $('#fbList');
  if (!list) return;
  if (!feedback) { list.replaceChildren(h('div', { class: 'card empty' }, '건의함을 불러오지 못했어요. 서버에 건의함 기능이 아직 없을 수 있어요.')); $('#fbCount').textContent = ''; return; }
  const fresh = feedback.filter((f) => f.status === 'new').length;
  $('#fbCount').textContent = fresh ? `(새 글 ${fresh})` : feedback.length ? `(${feedback.length})` : '';
  if (!feedback.length) { list.replaceChildren(h('div', { class: 'card empty' }, '아직 들어온 건의가 없어요.')); return; }
  list.replaceChildren(...feedback.map((f) => {
    const reply = h('input', { value: f.reply || '', maxlength: 300, placeholder: '아이에게 짧게 답하기 (선택)', 'aria-label': '답하기', style: 'width:100%' });
    const set = async (status) => {
      try { await call('kids_t_feedback_set', { p_id: f.id, p_status: status, p_reply: reply.value }); } catch (e) { return; }
      toast(status === 'done' ? '고쳤어요로 표시했어요.' : status === 'seen' ? '읽었어요로 표시했어요.' : '새 글로 되돌렸어요.');
      reloadFeedback();
    };
    return h('div', { class: 'chat-row', style: 'grid-template-columns:96px minmax(0,1fr)' },
      h('time', { datetime: f.at }, timeOf(f.at)),
      h('div', { style: 'display:grid;gap:6px' },
        h('div', {}, h('span', { class: 'who' }, f.name || '-', h('small', {}, f.village_name || '')), ' ',
          h('span', { class: 'pill' }, FB_KIND[f.kind] || f.kind), ' ',
          h('span', { class: 'pill ' + (f.status === 'done' ? 'green' : f.status === 'seen' ? 'sun' : 'red') }, f.status === 'done' ? '고쳤어요' : f.status === 'seen' ? '읽었어요' : '새 글')),
        h('div', { class: 'body', style: 'white-space:pre-wrap' }, f.body),
        reply,
        h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap' },
          h('button', { class: 'btn btn-sm', type: 'button', onclick: () => set('seen') }, '읽었어요'),
          h('button', { class: 'btn btn-sm btn-go', type: 'button', onclick: () => set('done') }, '고쳤어요'),
          f.status !== 'new' ? h('button', { class: 'btn btn-sm btn-ghost', type: 'button', onclick: () => set('new') }, '새 글로 되돌리기') : null)));
  }));
}

// ---------- 마을 설정과 대화 ----------
let villageConf = null;
// 선생님 도장 하나에 주는 열매 (서버가 알려 준 숫자. 이 기능 전 서버는 10개)
const stampN = () => (villageConf && villageConf.rewards && Number.isInteger(villageConf.rewards.stamp) ? villageConf.rewards.stamp : 10);
const timeOf = (iso) => new Date(iso).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
async function reloadVillage() {
  try { villageConf = await call('kids_t_village', {}); } catch (e) { return; }
  bankData = await rpc('kids_t_bank', { p_token: token }).catch(() => bankData);
  stockData = await rpc('kids_t_stocks', { p_token: token }).catch(() => stockData);
  storeData = await rpc('kids_t_store', { p_token: token }).catch(() => storeData);
  careerData = await rpc('kids_t_career', { p_token: token }).catch(() => careerData);
  await Promise.all([loadSurf(), loadSnow()]);
  [tradeData, noticeData, titheData, kingdomData, fieldData, worksData, airData, seaData] = await Promise.all([rpc('kids_t_trade', { p_token: token }).catch(() => tradeData), rpc('kids_t_notices', { p_token: token }).catch(() => noticeData),
    rpc('kids_t_tithe', { p_token: token }).catch(() => titheData), rpc('kids_t_kingdom', { p_token: token }).catch(() => kingdomData),
    rpc('kids_t_field', { p_token: token }).catch(() => fieldData), rpc('kids_t_works', { p_token: token }).catch(() => worksData), rpc('kids_t_air', { p_token: token }).catch(() => airData), rpc('kids_t_sea', { p_token: token }).catch(() => seaData)]);
  renderVillage();
}
function renderVillage() {
  const box = $('#villageBox');
  const list = $('#chatList');
  const v = villageConf;
  if (!v) { box.replaceChildren(h('p', { class: 'note' }, '마을 설정을 불러오지 못했어요.')); list.replaceChildren(); return; }
  renderRewards(v);
  renderBank();
  renderStocks();
  renderNotices();
  renderTrade();
  renderField();
  renderWorks();
  renderStores();
  renderCareer();
  renderAir();
  renderSea();
  renderSurf();
  renderSnow();
  renderFood();
  renderTithe();
  renderKingdom();
  $('#chatCount').textContent = v.chat.length ? `(${v.chat.length})` : '';
  const sw = (checked, label, onChange) => {
    const input = h('input', { type: 'checkbox', checked, 'aria-label': label });
    input.addEventListener('change', async () => {
      input.disabled = true;
      try { villageConf = await onChange(input.checked); } catch (e) { input.checked = !input.checked; input.disabled = false; return; }
      renderVillage();
    });
    return h('label', { class: 'switch' }, input, checked ? '켜짐' : '꺼짐');
  };
  box.replaceChildren(
    h('div', { class: 'village-row' },
      h('div', {}, h('h3', { style: 'margin:0' }, '글 대화'),
        h('p', { class: 'note' }, '아이들이 마을에서 직접 글을 써서 이야기해요. 끄면 정해진 말풍선과 이모티콘으로만 말해요.')),
      sw(v.chat_open, '글 대화 켜기', (on) => call('kids_t_set_village', { p_chat_open: on, p_free_today: null }))),
    h('div', { class: 'village-row' },
      h('div', {}, h('h3', { style: 'margin:0' }, '오늘은 누구나 놀이 마당'),
        h('p', { class: 'note' }, v.play_free ? `오늘(${v.today})은 말씀 활동을 안 해도 누구나 낚시, 오목, 그림, 요리를 할 수 있어요. 내일부터는 저절로 평소대로 돌아가요.` : '평소에는 그날 암송 연습, 묵상, 필사 가운데 하나를 마쳐야 놀이 마당이 열려요. 첫날이나 행사 날처럼 오늘만 누구나 놀게 하려면 켜 주세요.')),
      sw(v.play_free, '오늘은 누구나 놀이 마당', (on) => call('kids_t_set_village', { p_chat_open: null, p_free_today: on }))),
    ...(v.sale != null ? shopRows(v).filter(Boolean) : []),
    ...(v.muted.length ? [h('p', { class: 'note warn' }, '글 대화를 막아 둔 아이: ', v.muted.map((c) => `${c.name}(${c.village_name || '-'})`).join(', '))] : []));
  const dl = $('#dishList');
  const dishes = v.dishes || [];
  const KIND = { soup: '국', fry: '볶음', grill: '구이', salad: '샐러드' };
  dl.replaceChildren(...(dishes.length ? dishes.map((d) => h('div', { class: 'chat-row' },
    h('time', { datetime: d.at }, timeOf(d.at)),
    h('div', {}, h('span', { class: 'who' }, d.child_name || '-', h('small', {}, d.village_name || '')), ' ',
      d.hidden ? h('span', { class: 'pill red' }, '숨김') : h('span', { class: 'pill green' }, KIND[d.kind] || ''),
      h('div', { class: 'body' }, d.name, d.eaten ? h('small', { class: 'muted' }, `  · 먹은 친구 ${d.eaten}명`) : null)),
    h('button', { class: 'btn btn-sm' + (d.hidden ? '' : ' btn-ghost'), type: 'button', onclick: async () => {
      try { villageConf = await call('kids_t_dish_hide', { p_id: d.id, p_hidden: !d.hidden }); } catch (e) { return; }
      toast(d.hidden ? '다시 식탁에 올렸어요.' : '식탁에서 숨겼어요.');
      renderVillage();
    } }, d.hidden ? '다시 보이기' : '숨기기'))) : [h('div', { class: 'card empty' }, '아직 올린 요리가 없어요.')]));
  const sl = $('#shopList');
  const ITEM = { fw_spark: '반짝 불꽃', fw_flower: '꽃 불꽃', fw_heart: '하트 불꽃', fw_volley: '10연발 불꽃', ...Object.fromEntries(PET_IDS.map((id) => [id, `애완동물 ${PET_ITEMS[id].name}`])),
    ...Object.fromEntries(Object.entries(HOME_ITEMS).map(([k, it]) => [k, `내 집 ${it.name}`])), [XMAS_SET.id]: `내 집 ${XMAS_SET.name}`,
    ...Object.fromEntries(Object.keys(SPACES).filter((k) => k !== 'room').map((k) => [`home_${k}`, `집 넓히기 공사: ${SPACES[k].name}`])),
    ...Object.fromEntries(Object.entries(WARDROBE).map(([k, it]) => [k, `꾸미기 ${it.name}`])),
    ...Object.fromEntries(Object.entries(PETWEAR).map(([k, it]) => [k, `동물 ${it.name}`])),
    ...Object.fromEntries(Object.entries(HOUSE_ITEMS).map(([k, it]) => [k, `집 모양 ${it.name}`])),
    ...Object.fromEntries(SHOP_ROPES.map((k) => [k, ROPES[k].name])), ...Object.fromEntries(Object.entries(VEHICLES).map(([k, it]) => [k, `탈것 ${it.name}`])),
    ...Object.fromEntries(Object.entries(PARTS).map(([k, it]) => [k, `탈것 부품 ${it.name}`])) };
  const FISH_NAME = Object.fromEntries(FISH.map((f) => [f.id, f.name]));
  // 산 것과 판 것을 시간 차례로 함께 보인다
  const shop = [...(v.shop || []).map((l) => ({ ...l, buy: true })), ...(v.sells || []).map((l) => ({ ...l, sell: true }))]
    .sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 150);
  if (sl) sl.replaceChildren(...(shop.length ? shop.map((l) => h('div', { class: 'chat-row' },
    h('time', { datetime: l.at }, timeOf(l.at)),
    h('div', {}, h('span', { class: 'who' }, l.name || '-', h('small', {}, l.village_name || '')), ' ',
      l.sell ? h('span', { class: 'pill green' }, `${l.kind === 'pet' ? '입양 보내고' : l.kind === 'veh' ? '되팔아서' : '팔아서'} 열매 +${l.fruits}개`) : h('span', { class: 'pill' }, `열매 ${l.price}개`),
      h('div', { class: 'body' }, l.sell ? (l.kind === 'pet' ? `${ITEM[l.item] || l.item}: 다른 마을로 입양 보냈어요` : l.kind === 'veh' ? `${ITEM[l.item] || l.item}: 되팔았어요` : l.kind === 'treasure' ? `${(treasureById(l.item) || {}).name || l.item} ${l.n}개를 팔았어요` : l.kind === 'crop' ? `거둔 ${(HARVEST[l.item] || {}).name || l.item} ${l.n}${(HARVEST[l.item] || {}).unit || '개'}를 팔았어요` : l.kind === 'trade' ? `무역 항구 주문에 ${l.item === 'bread' ? '빵' : (HARVEST[l.item] || {}).name || l.item} ${l.n}${(HARVEST[l.item] || {}).unit || '개'}를 보냈어요` : `${(l.kind === 'fish' ? FISH_NAME : BUG_NAMES)[l.item] || l.item} ${l.n}마리를 팔았어요`) : String(l.item).startsWith('home_') ? (ITEM[l.item] || l.item) : `${ITEM[l.item] || l.item} ${l.n}개`,
        h('small', { class: 'muted' }, `  · 지금 남은 열매 ${l.fruits_left}개`))))) : [h('div', { class: 'card empty' }, '아직 사거나 판 것이 없어요.')]));
  const gl = $('#giftList');
  const gifts = v.gifts || [];
  if (gl) gl.replaceChildren(...(gifts.length ? gifts.map((g) => h('div', { class: 'chat-row' },
    h('time', { datetime: g.at }, timeOf(g.at)),
    h('div', {}, h('span', { class: 'who' }, g.name || '-', h('small', {}, g.village_name || '')), ' ',
      h('span', { class: 'pill' }, `→ ${g.to_name || '-'}(${g.to_village_name || '-'})에게`), ' ',
      h('span', { class: 'pill green' }, g.item === 'bread' ? `빵 ${g.n}개` : g.item ? ITEM[g.item] || g.item : `열매 ${g.n}개`),
      h('div', { class: 'body' }, `"${GIFT_MSG_TEXT[g.msg] || ''}"`)))) : [h('div', { class: 'card empty' }, '아직 주고받은 선물이 없어요.')]));
  const cl = $('#commentList');
  const cms = v.comments || [];
  if (cl) cl.replaceChildren(...(cms.length ? cms.map((c) => h('div', { class: 'chat-row' },
    h('time', { datetime: c.at }, timeOf(c.at)),
    h('div', {}, h('span', { class: 'who' }, c.name || '-', h('small', {}, c.village_name || '')), ' ',
      h('span', { class: 'pill' }, `${c.art_owner || '친구'}의 그림${c.art_title ? ` ‘${c.art_title}’` : ''}`), ' ',
      c.masked ? h('span', { class: 'pill red' }, '가림') : null, c.hidden ? h('span', { class: 'pill red' }, '숨김') : null,
      h('div', { class: 'body' }, c.body)),
    h('button', { class: 'btn btn-sm' + (c.hidden ? '' : ' btn-ghost'), type: 'button', onclick: async () => {
      try { villageConf = await call('kids_t_comment_hide', { p_id: c.id, p_hidden: !c.hidden }); } catch (e) { return; }
      toast(c.hidden ? '댓글을 다시 보이게 했어요.' : '댓글을 숨겼어요.');
      renderVillage();
    } }, c.hidden ? '다시 보이기' : '숨기기'))) : [h('div', { class: 'card empty' }, '아직 그림 댓글이 없어요.')]));
  if (!v.chat.length) { list.replaceChildren(h('div', { class: 'card empty' }, '아직 아이들이 쓴 글이 없어요.')); return; }
  list.replaceChildren(...v.chat.map((m) => h('div', { class: 'chat-row' },
    h('time', { datetime: m.at }, timeOf(m.at)),
    h('div', {}, h('span', { class: 'who' }, m.name || '-', h('small', {}, m.village_name || '')), ' ',
      m.to_name ? h('span', { class: 'pill' }, `→ ${m.to_name}에게 둘이 대화`) : null, ' ',
      m.masked ? h('span', { class: 'pill red' }, '가림') : null,
      h('div', { class: 'body' }, m.body)),
    h('button', { class: 'btn btn-sm' + (m.muted ? '' : ' btn-ghost'), type: 'button', onclick: async () => {
      try { villageConf = await call('kids_t_chat_mute', { p_child: m.child, p_mute: !m.muted }); } catch (e) { return; }
      toast(m.muted ? `${m.name}의 글 대화를 다시 열었어요.` : `${m.name}의 글 대화를 막았어요.`);
      renderVillage();
    } }, m.muted ? '막기 풀기' : '글 대화 막기'))));
}

// 고르기 상자: 고르면 서버에 바로 저장하고 마을 설정을 다시 그린다
function pickSel(values, cur, label, fmt, onPick) {
  const sel = h('select', { 'aria-label': label }, values.map((x) => h('option', { value: String(x), selected: x === cur }, fmt(x))));
  sel.addEventListener('change', async () => {
    sel.disabled = true;
    try { villageConf = await onPick(Number(sel.value)); toast(`${label}: ${fmt(Number(sel.value))}`); } catch (e) { sel.disabled = false; sel.value = String(cur); return; }
    renderVillage();
  });
  return sel;
}
// 말씀 활동 열매: 묵상, 암송 연습(구절마다, 하루 구절 수, 100점 보너스), 필사, 공책 사진, 선생님 도장 (서버 kids_t_set_rewards)
function renderRewards(v) {
  const box = $('#rewardBox');
  const note = $('#stampFruits');
  if (note) note.textContent = String(stampN());
  if (!box) return;
  const r = v && v.rewards;
  if (!r) { box.hidden = true; return; }
  box.hidden = false;
  const set = (key) => (x) => call('kids_t_set_rewards', { [key]: x });
  const opts = (list, cur) => (list.includes(cur) ? list : [...list, cur].sort((a, b) => a - b));
  const row = (title, text, ...sels) => h('div', { class: 'village-row' },
    h('div', {}, h('h3', { style: 'margin:0' }, title), h('p', { class: 'note' }, text)),
    h('div', { class: 'reward-sels' }, ...sels));
  const daily = r.qt + r.memory * r.memory_verses;
  const perfect = Number.isInteger(r.memory_perfect) ? r.memory_perfect : null; // 100점 보너스가 없는 서버는 null
  box.replaceChildren(
    h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '말씀 활동 열매'),
      h('p', { class: 'note' }, `아이들이 말씀 활동을 마치면 받는 열매예요. 바꾸면 그다음부터 받는 열매만 바뀌고, 이미 받은 열매는 그대로예요. 아이들 화면의 안내 글은 마을에 다시 들어오면 새 숫자로 보여요. 지금 숫자로는 날마다 묵상하고 암송을 ${r.memory_verses}구절 연습하면 하루 ${daily}개${perfect ? `(${r.memory_verses}구절 모두 100점이면 ${daily + perfect * r.memory_verses}개)` : ''}를 받고, 필사 공책 사진까지 올리면 한 주에 ${r.photo}개를 더 받아요. 놀이로 받는 열매(팔기 하루 ${v.sell_day}개까지, 숨바꼭질 하루 3개까지, 새벽 동굴 하루 5개까지)보다 적어지지 않게 정해 주세요.`)),
    row('묵상', '하루에 처음 마칠 때 한 번 받아요.',
      pickSel(opts(REWARD_CHOICES.qt, r.qt), r.qt, '묵상 열매', (x) => `${x}개`, set('p_qt'))),
    row('암송 연습', perfect == null ? '외우기 연습을 끝까지 마치면 구절마다 하루 한 번 받아요. 하루에 열매를 받는 구절 수도 정해요.'
      : '외우기 연습을 끝까지 마치면 구절마다 하루 한 번 받아요. 하루에 열매를 받는 구절 수도 정해요. 빈칸 채우기와 순서대로 놓기를 한 번도 안 틀리고 마치면(100점) 보너스를 더 받아요(구절마다 하루 한 번, 같은 구절 수까지, 그날 연습 열매를 이미 받았어도 받아요).',
      pickSel(opts(REWARD_CHOICES.memory, r.memory), r.memory, '암송 연습 열매', (x) => `구절마다 ${x}개`, set('p_memory')),
      pickSel(opts(REWARD_CHOICES.verses, r.memory_verses), r.memory_verses, '하루에 열매를 받는 구절 수', (x) => `하루 ${x}구절까지`, set('p_memory_verses')),
      perfect == null ? null : pickSel(opts(REWARD_CHOICES.perfect, perfect), perfect, '암송 100점 보너스', (x) => (x ? `100점이면 ${x}개 더` : '100점 보너스 없음'), set('p_memory_perfect'))),
    row('필사', '한 주에 처음 마치면 받아요. 공책에 손으로 써서 사진을 올리면 그 주 필사 열매가 모두 오른쪽 숫자가 되도록 모자란 만큼 더 받아요.',
      pickSel(opts(REWARD_CHOICES.copy, r.copy).filter((x) => x <= r.photo), r.copy, '필사 열매', (x) => `마치면 ${x}개`, set('p_copy')),
      pickSel(opts(REWARD_CHOICES.photo, r.photo).filter((x) => x >= r.copy), r.photo, '공책 사진 열매', (x) => `사진이면 모두 ${x}개`, set('p_photo'))),
    // 통독 (2027-01-01부터 필사 대신). 0개로 두면 열매 없이 읽는다
    Number.isInteger(r.tongdok) ? row('통독', '1월 1일부터예요. 통독 등대에서 그날 이야기를 읽고 물음에 답하면 하루에 한 번 받아요. 성경책으로 그날 본문을 다 읽었다고 적으면 한 번 더 받아요.',
      pickSel(opts(REWARD_CHOICES.tongdok, r.tongdok), r.tongdok, '통독 이야기 열매', (x) => `이야기 ${x}개`, (x) => call('kids_t_set_tongdok_rewards', { p_tongdok: x })),
      pickSel(opts(REWARD_CHOICES.tongdok_full, r.tongdok_full), r.tongdok_full, '성경책 통독 열매', (x) => `성경책까지 ${x}개 더`, (x) => call('kids_t_set_tongdok_rewards', { p_full: x }))) : null,
    row('선생님 도장', "'말씀 도장'에서 도장을 찍거나, 같은 말씀을 세 번 연습했거나 90점 이상이라 도장이 저절로 찍히면 받아요. 도장을 지우면 그때 받은 열매만큼 다시 빠져요.",
      pickSel(opts(REWARD_CHOICES.stamp, r.stamp), r.stamp, '선생님 도장 열매', (x) => `${x}개`, set('p_stamp'))));
}

// 열매 은행: 이자, 적금, 나눔 통장 숫자와 아이들 통장 (서버 kids_t_bank, kids_t_set_bank. 2026-12-06)
let bankData = null;
const NANUM_T = { fountain: ['나눔 분수', '열매 상점과 은행 사이 마당에 분수가 생겨요.'], belltower: ['나눔 종탑', '광장 북쪽, 내 집 앞 잔디밭에 종탑이 생기고, 누가 줄을 당기면 마을에 있는 아이 모두에게 종소리가 들려요.'] };
const BANK_CHOICES = { rate: [0, 1, 2, 3, 3.5, 4, 5, 7, 10], sv_bonus: [0, 10, 15, 20, 30], sv_weeks: [3, 4, 5, 6, 8], nanum_target: [100, 200, 300, 500, 1000] };
function renderBank() {
  const box = $('#bankBox');
  if (!box) return;
  const b = bankData;
  if (!b || !b.conf) { box.hidden = true; return; }
  box.hidden = false;
  const c = b.conf;
  const opts = (list, cur) => (list.includes(cur) ? list : [...list, cur].sort((x, y) => x - y));
  const sel = (key, label, fmt) => {
    const cur = c[key];
    const el = h('select', { 'aria-label': label }, opts(BANK_CHOICES[key], cur).map((x) => h('option', { value: String(x), selected: x === cur }, fmt(x))));
    el.addEventListener('change', async () => {
      el.disabled = true;
      try { bankData = await call('kids_t_set_bank', { [`p_${key}`]: Number(el.value) }); toast(`${label}: ${fmt(Number(el.value))}`); } catch (e) { el.disabled = false; el.value = String(cur); return; }
      renderBank();
    });
    return el;
  };
  const row = (title, text, ...sels) => h('div', { class: 'village-row' },
    h('div', {}, h('h3', { style: 'margin:0' }, title), h('p', { class: 'note' }, text)),
    h('div', { class: 'reward-sels' }, ...sels));
  const ex = (n) => Math.round(n * Number(c.rate || 0)) / 100; // 한 주 이자 (소수 둘째 자리까지. 소수는 모아 두었다가 1개가 되면 붙는다)
  const yr = (n) => Math.round(n * Math.pow(1 + Number(c.rate || 0) / 100, 52)); // 1년(52주) 뒤
  const svGet = c.sv_weeks * 10 + Math.round((c.sv_weeks * 10 * c.sv_bonus) / 100);
  const nn = b.nanum || {};
  const kids = b.kids || [];
  box.replaceChildren(
    h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '🏦 열매 은행'),
      h('p', { class: 'note' }, `아이들이 맡긴 열매 모두 ${b.total_balance}개 · 지금까지 붙은 이자 모두 ${b.total_interest}개. 이자는 아이가 은행을 열거나 넣고 뺄 때 지난 주(들) 몫을 셈해 붙여요. 이자에 상한은 없어요(2026-12-09부터).`)),
    row('보통 예금 이자', `일요일에 시작하는 한 주 동안 가장 적었던 잔액에 이율대로 이자가 붙어요(넣고 빼기는 언제든, 상한 없음). 열매는 정수만 붙고, 1개가 안 되는 이자는 모아 두었다가 1개가 되면 붙어요. 지금 이율(한 주 ${c.rate}%)로는 50개면 한 주에 ${ex(50)}개, 100개면 ${ex(100)}개, 300개면 ${ex(300)}개이고, 이자에도 이자가 붙어 1년(52주) 뒤에는 100개가 약 ${yr(100)}개, 300개가 약 ${yr(300)}개가 돼요.`,
      sel('rate', '보통 예금 이자', (x) => (x ? `한 주 ${x}%` : '이자 쉬기'))),
    row('적금', `매주 한 번 같은 수를 넣고, 정한 주만큼 다 넣으면 그다음 주부터 넣은 열매와 보너스를 함께 찾아요. 지금 숫자로 매주 10개를 넣으면 ${c.sv_weeks}주 뒤에 ${svGet}개를 찾아요. 중간에 깨면 넣은 열매만 돌려받아요. 바꾸면 새로 드는 적금부터 바뀌고, 이미 든 적금은 들 때의 숫자 그대로예요.`,
      sel('sv_weeks', '적금 주 수', (x) => `${x}주`),
      sel('sv_bonus', '적금 보너스', (x) => (x ? `보너스 ${x}%` : '보너스 없음'))),
    row('나눔 통장', nn.goal ? `지금 목표는 ${{ fountain: '나눔 분수예요', belltower: '나눔 종탑이에요' }[nn.goal] || '새 목표예요'}. 아이 ${nn.friends}명이 ${nn.total}개를 모았어요. 목표를 채우면 ${NANUM_T[nn.goal] ? NANUM_T[nn.goal][1] : '마을에 모두를 위한 것이 생겨요.'} 목표를 지금 모인 열매보다 낮추면, 다음에 누가 한 번 더 나눌 때 채워져요. 나눈 열매는 돌려주지 않아요.`
      : `${(nn.done || []).map((g) => (NANUM_T[g] || [])[0]).filter(Boolean).join(', ') || '지금까지의 목표'}까지 다 지었어요. 다음 목표는 아직 없어서 아이들은 지금 나눌 수 없어요.`,
      nn.goal ? sel('nanum_target', '나눔 통장 목표', (x) => `열매 ${x}개`) : null),
    kids.length ? h('table', { class: 'bank-kids' },
      h('thead', {}, h('tr', {}, ...['아이', '가진 열매', '은행', '받은 이자', '적금'].map((t) => h('th', {}, t)))),
      h('tbody', {}, kids.map((k) => h('tr', {}, h('td', {}, k.name), h('td', {}, String(k.fruits)), h('td', {}, String(k.balance)), h('td', {}, String(k.earned)),
        h('td', {}, k.savings ? `매주 ${k.savings.weekly}개 · ${k.savings.paid}/${k.savings.weeks}번` : '-')))))
      : h('p', { class: 'note' }, '아직 은행을 쓴 아이가 없어요.'));
}

// 주식 창구: 회사 일곱 곳의 주식 값, 실적 값, 아이들이 가진 주식, 배당 (서버 kids_t_stocks, kids_t_stocks_set. 2026-12-09)
let stockData = null;
const STOCK_CO = { wood: ['🪚', '진숲 목공소'], power: ['⚡', '진숲 전력'], air: ['🛩️', '진숲 비행장'], car: ['🚗', '진숲 자동차'], build: ['🏗️', '진숲 건설'], ship: ['⚓', '진숲 조선소'], bake: ['🥖', '진숲 빵집'] };
const stockName = (id, icon = true) => { const x = STOCK_CO[id]; return x ? (icon ? `${x[0]} ${x[1]}` : x[1]) : id; };
const STOCK_WHY = { hours: '지금은 여는 시간(날마다 아침 7시~밤 10시)이 아니에요', off: '닫아 두었어요' };
function renderStocks() {
  const box = $('#stockBox');
  if (!box) return;
  const d = stockData;
  if (!d || !d.conf) { box.hidden = true; return; }
  box.hidden = false;
  const c = d.conf;
  const n2 = (x) => (Math.round(Number(x || 0) * 100) / 100).toString();
  const sel = (key, label, list, fmt) => {
    const cur = c[key];
    const el = h('select', { 'aria-label': label }, (list.includes(cur) ? list : [...list, cur].sort((x, y) => x - y)).map((x) => h('option', { value: String(x), selected: x === cur }, fmt(x))));
    el.addEventListener('change', async () => {
      el.disabled = true;
      try { stockData = await call('kids_t_stocks_set', { [`p_${key}`]: Number(el.value) }); toast(`${label}: ${fmt(Number(el.value))}`); } catch (e) { el.disabled = false; el.value = String(cur); return; }
      renderStocks();
    });
    return el;
  };
  const row = (title, text, ...sels) => h('div', { class: 'village-row' },
    h('div', {}, h('h3', { style: 'margin:0' }, title), h('p', { class: 'note' }, text)),
    h('div', { class: 'reward-sels' }, ...sels));
  const w = d.week || {};
  const kids = d.kids || [];
  const days = [];
  for (const x of d.cos || []) for (const y of (x.days || []).slice(0, 7)) days.push({ co: x.id, ...y });
  days.sort((p, q) => (p.day < q.day ? 1 : p.day > q.day ? -1 : 0));
  box.replaceChildren(
    h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '📈 주식 창구'),
      h('p', { class: 'note' }, `열매 은행 안의 창구예요. 지금 ${d.why ? STOCK_WHY[d.why] || '닫혀 있어요' : '열려 있어요'}. 이번 주(일요일부터) 아이 ${w.traders || 0}명이 ${w.k_buy || 0}주를 사고 ${w.k_sell || 0}주를 팔았고, 배당은 모두 ${n2(w.div)}개가 쌓였어요(아이마다 1개가 될 때마다 열매로 들어가요).`)),
    row('창구 열기', '닫으면 아이들은 값과 기록만 보고 사고팔 수 없어요. 다른 마을 거래도 멈춰요. 가진 주식과 배당은 그대로예요.',
      sel('open', '주식 창구', [0, 1], (x) => (x ? '열기' : '닫기'))),
    row('배당', `회사가 그날 이익을 내면 밤 마감 때 이익의 이 몫을 주식 ${c.shares}주에 똑같이 나눠요. 아이들은 가진 주식만큼 받고, 주인이 없는 주식 몫은 회사에 남아요. 회사 장부에 '주주 배당'으로 적혀요. 배당은 번 열매로 세서 십일조에 들어가요.`,
      sel('div', '배당 몫', [0, 10, 20, 30, 40, 50], (x) => (x ? `이익의 ${x}%` : '배당 쉬기'))),
    row('한 아이가 가질 주식', `회사마다 주식은 ${c.shares}주이고, 아이들이 다 합쳐 ${c.shares}주까지 가져요. 한 아이가 한 회사에서 가질 수 있는 수를 정해요. 줄여도 이미 가진 주식은 그대로예요.`,
      sel('cap', '한 아이 한 회사 주식', [1, 2, 3, 5, 7, 10], (x) => `${x}주까지`)),
    h('p', { class: 'note' }, `값 정하기: 실적 값 = (바탕 + 회사 통장 + 지난 7일 이익 × 2) ÷ ${c.shares}. 바탕은 창구를 연 날 통장의 4배예요. 지금 값 = 오늘 처음 값 × (1 + ${c.step}% × 오늘 순매수), 하루 ±${c.band}%까지. 다른 마을(놀이 속 마을)은 날마다 아침 8시~밤 10시에 한 시간마다 지금 값을 실적 값 쪽으로 30%쯤 옮기도록 사고팔고 작은 흔들림을 더해요. 밤 마감에서 다음 날 처음 값은 마지막 값과 실적 값의 가운데예요. 산 주식은 ${c.lock_h}시간 뒤에 팔 수 있어요.`),
    h('table', { class: 'bank-kids' },
      h('thead', {}, h('tr', {}, ...['회사', '지금 값', '실적 값', '어제', '통장', '7일 이익', '아이들 주식', '주주'].map((t) => h('th', {}, t)))),
      h('tbody', {}, (d.cos || []).map((x) => h('tr', {}, h('td', {}, stockName(x.id)), h('td', {}, n2(x.price)), h('td', {}, n2(x.fair)), h('td', {}, n2(x.prev)),
        h('td', {}, n2(x.cash)), h('td', {}, n2(x.week)), h('td', {}, `${x.held}/${x.shares}`), h('td', {}, `${x.holders}명`))))),
    kids.length ? h('table', { class: 'bank-kids' },
      h('thead', {}, h('tr', {}, ...['아이', '가진 주식', '산 값', '지금 값', '받은 배당'].map((t) => h('th', {}, t)))),
      h('tbody', {}, kids.map((k) => h('tr', {}, h('td', {}, k.name),
        h('td', { style: 'white-space:normal;text-align:left' }, Object.entries(k.rows || {}).map(([co, n]) => `${stockName(co, false)} ${n}주`).join(', ')),
        h('td', {}, String(k.cost)), h('td', {}, String(k.value)), h('td', {}, `${k.div}개${Number(k.carry) > 0 ? ` (+${n2(k.carry)})` : ''}`)))))
      : h('p', { class: 'note' }, '아직 주식을 가진 아이가 없어요.'),
    days.length ? h('details', {}, h('summary', {}, '지난 마감 기록 (회사마다 7일)'),
      h('table', { class: 'bank-kids' },
        h('thead', {}, h('tr', {}, ...['날', '회사', '처음', '마지막', '실적 값', '이익', '한 주 배당', '아이 산·판', '다른 마을 산·판'].map((t) => h('th', {}, t)))),
        h('tbody', {}, days.map((y) => h('tr', {}, h('td', {}, String(y.day).slice(5).replace('-', '/')), h('td', {}, stockName(y.co, false)),
          h('td', {}, n2(y.open)), h('td', {}, n2(y.close)), h('td', {}, n2(y.fair)), h('td', {}, n2(y.profit)), h('td', {}, Number(y.div_ps) ? n2(y.div_ps) : '-'),
          h('td', {}, `${y.k_buy}·${y.k_sell}`), h('td', {}, `${y.o_buy}·${y.o_sell}`))))))
      : h('p', { class: 'note' }, '아직 마감한 날이 없어요. 밤 11시 시간이 끝나면 첫 마감을 해요.'));
}

// 공지: 아이 화면의 🔔 알림판에 보인다 (300자까지). 지우지 않고 숨긴다 (서버 kids_t_notice_add, kids_t_notice_hide. 2026-12-08)
let noticeData = null;
function renderNotices() {
  const box = $('#noticeBox');
  if (!box) return;
  if (!Array.isArray(noticeData)) { box.hidden = true; return; }
  box.hidden = false;
  const ta = h('textarea', { rows: 3, maxlength: 300, placeholder: '예: 이번 주일 예배 뒤에 성탄 발표회 연습이 있어요.', 'aria-label': '새 공지', style: 'width:100%;font:inherit;padding:10px;border-radius:12px;border:2px solid var(--line)' });
  const count = h('span', { class: 'note' }, '0/300');
  ta.addEventListener('input', () => { count.textContent = `${ta.value.length}/300`; });
  const post = h('button', { class: 'btn btn-sm', type: 'button' }, '공지 올리기');
  post.addEventListener('click', async () => {
    const b = ta.value.trim();
    if (!b) { ta.focus(); return; }
    post.disabled = true;
    try { noticeData = await call('kids_t_notice_add', { p_body: b }); toast('공지를 올렸어요. 아이들이 마을에 들어오면 알림판에서 봐요.'); } catch (e) { post.disabled = false; return; }
    renderNotices();
  });
  const when = (at) => { const d = new Date(at); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  box.replaceChildren(
    h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '📢 공지'),
      h('p', { class: 'note' }, "여기 올린 글은 아이 화면 오른쪽 '🔔 알림' 단추의 '선생님 공지' 칸에 보여요. 아이가 마을에 들어올 때 새 공지가 있다고 한 번 알려 줘요. 60일이 지난 공지는 아이 화면에서 저절로 빠져요.")),
    ta, h('div', { class: 'verse-head', style: 'justify-content:space-between' }, count, post),
    noticeData.length ? h('ul', { class: 'chat-list', style: 'list-style:none;padding:0;margin:8px 0 0' }, noticeData.map((n) => {
      const b = h('button', { class: 'btn btn-sm', type: 'button' }, n.hidden ? '다시 보이기' : '숨기기');
      b.addEventListener('click', async () => {
        b.disabled = true;
        try { noticeData = await call('kids_t_notice_hide', { p_id: n.id, p_hide: !n.hidden }); } catch (e) { b.disabled = false; return; }
        renderNotices();
      });
      return h('li', { class: 'chat-row', style: `display:flex;gap:10px;align-items:flex-start;justify-content:space-between;padding:8px 0;border-top:1px dashed var(--line);${n.hidden ? 'opacity:.55' : ''}` },
        h('div', {}, h('small', { class: 'note' }, `${when(n.at)}${n.hidden ? ' · 숨김' : ''}`), h('p', { style: 'margin:2px 0 0;white-space:pre-wrap' }, n.body)), b);
    })) : h('p', { class: 'note' }, '아직 올린 공지가 없어요.'));
}

// 청지기 헌금: 주마다 마을 전체가 번 열매, 드린 열매, 드린 아이 수 (아이별로는 보이지 않는다. 서버 kids_t_tithe. 2026-12-08)
let titheData = null;
function renderTithe() {
  const box = $('#titheBox');
  if (!box) return;
  const t = titheData;
  if (!t || !Array.isArray(t.weeks)) { box.hidden = true; return; }
  box.hidden = false;
  const md = (iso) => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8, 10))}일`;
  box.replaceChildren(
    h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '💝 청지기 헌금 (십일조)'),
      h('p', { class: 'note' }, "아이들은 광장의 감사 헌금함에서 그 주(일요일부터)에 번 열매의 10분의 1(버림)을 단추 하나로 드려요. 지난주 몫이 남아 있으면 함께 드려요. 번 열매는 말씀 활동, 도장, 팔기, 항구 주문, 놀이 보상이고, 은행에서 꺼낸 열매, 적금, 친구 선물, 애완동물 되판 값은 빼요. 누가 얼마를 드렸는지는 아이들끼리도, 이 화면에서도 보이지 않고 마을 전체 합계와 드린 아이 수만 보여요. 2026년 12월 8일부터 번 열매를 세기 시작했어요.")),
    h('table', { class: 'bank-kids' },
      h('thead', {}, h('tr', {}, ...['주 (일요일부터)', '마을이 번 열매', '드린 십일조', '드린 아이'].map((x) => h('th', {}, x)))),
      h('tbody', {}, t.weeks.map((w) => h('tr', {}, h('td', {}, md(w.week)), h('td', {}, String(w.earned)), h('td', {}, String(w.given)), h('td', {}, `${w.givers}명`))))),
    h('p', { class: 'note' }, `지금까지 드린 십일조 모두 열매 ${t.total}개`));
}

// 우리 교회가 함께하는 사역: 아이들의 감사 헌금함 '하나님 나라의 일' 게시판에 함께 보인다 (서버 kids_t_kingdom_*. 2026-12-08)
let kingdomData = null;
function renderKingdom() {
  const box = $('#kingdomBox');
  if (!box) return;
  if (!Array.isArray(kingdomData)) { box.hidden = true; return; }
  box.hidden = false;
  const field = (label, el) => h('label', { class: 'field' }, h('span', {}, label), el);
  const title = h('input', { maxlength: 40, placeholder: '예: 김○○ 선교사님 (아시아)', 'aria-label': '카드 제목' });
  const body = h('textarea', { rows: 3, maxlength: 400, placeholder: '예: 아이들에게 한글과 성경을 가르쳐요. 우리 교회가 매달 함께 기도하고 돕고 있어요.', 'aria-label': '카드 내용', style: 'width:100%;font:inherit;padding:10px;border-radius:12px;border:2px solid var(--line)' });
  const link = h('input', { maxlength: 300, placeholder: 'https:// (비워 두어도 돼요)', 'aria-label': '연결 주소' });
  const add = h('button', { class: 'btn btn-sm', type: 'button' }, '카드 올리기');
  add.addEventListener('click', async () => {
    if (!title.value.trim() || !body.value.trim()) { (title.value.trim() ? body : title).focus(); return; }
    add.disabled = true;
    try { kingdomData = await call('kids_t_kingdom_add', { p_title: title.value, p_body: body.value, p_link: link.value }); toast('카드를 올렸어요. 아이들의 하나님 나라 게시판에 보여요.'); } catch (e) { add.disabled = false; return; }
    renderKingdom();
  });
  box.replaceChildren(
    h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '🤝 우리 교회가 함께하는 사역'),
      h('p', { class: 'note' }, "교회가 후원하는 선교사님이나 함께하는 사역을 카드로 올리면, 아이들의 감사 헌금함 '하나님 나라의 일' 게시판 가운데 '헌신한 이들의 삶과 사역을 돕는 일' 칸에 보이고, 주마다 돌아가며 '이번 주 함께 기도할 일'이 되기도 해요."),
      h('p', { class: 'note', style: 'color:#B4463A' }, '보안이 필요한 지역에서 일하시는 선교사님은 실명, 정확한 나라와 도시, 사진을 쓰지 말고 아이들이 알아도 되는 만큼만 적어 주세요. 이 게시판은 마을에 들어온 아이 누구나 볼 수 있어요.')),
    field('제목 (40자까지)', title), field('내용 (400자까지)', body), field('연결 주소 (선택)', link),
    h('div', { class: 'verse-head', style: 'justify-content:flex-end' }, add),
    kingdomData.length ? h('ul', { class: 'chat-list', style: 'list-style:none;padding:0;margin:8px 0 0' }, kingdomData.map((c) => {
      const b = h('button', { class: 'btn btn-sm', type: 'button' }, c.hidden ? '다시 보이기' : '숨기기');
      b.addEventListener('click', async () => {
        b.disabled = true;
        try { kingdomData = await call('kids_t_kingdom_hide', { p_id: c.id, p_hide: !c.hidden }); } catch (e) { b.disabled = false; return; }
        renderKingdom();
      });
      return h('li', { style: `display:flex;gap:10px;align-items:flex-start;justify-content:space-between;padding:8px 0;border-top:1px dashed var(--line);${c.hidden ? 'opacity:.55' : ''}` },
        h('div', {}, h('b', {}, c.title, c.hidden ? ' (숨김)' : ''), h('p', { style: 'margin:2px 0 0;white-space:pre-wrap' }, c.body), c.link ? h('small', { class: 'note' }, c.link) : null), b);
    })) : h('p', { class: 'note' }, '아직 올린 카드가 없어요.'));
}

// 무역 항구: 최근 7일 배 주문과 함께 채운 아이, 주문 크기·보너스·시세 숫자 (서버 kids_t_trade, kids_t_set_trade. 2026-12-08)
let tradeData = null;
const TRADE_CHOICES = { need: [5, 8, 10, 12, 15, 20], bonus: [0, 1, 2, 3, 5], step: [0, 5, 10, 15, 20] };
function renderTrade() {
  const box = $('#tradeBox');
  if (!box) return;
  const t = tradeData;
  if (!t || !t.conf) { box.hidden = true; return; }
  box.hidden = false;
  const c = t.conf;
  const opts = (list, cur) => (list.includes(cur) ? list : [...list, cur].sort((x, y) => x - y));
  const sel = (key, arg, label, fmt) => {
    const cur = c[key];
    const el = h('select', { 'aria-label': label }, opts(TRADE_CHOICES[arg], cur).map((x) => h('option', { value: String(x), selected: x === cur }, fmt(x))));
    el.addEventListener('change', async () => {
      el.disabled = true;
      try { tradeData = await call('kids_t_set_trade', { [`p_${arg}`]: Number(el.value) }); toast(`${label}: ${fmt(Number(el.value))}`); } catch (e) { el.disabled = false; el.value = String(cur); return; }
      renderTrade();
    });
    return el;
  };
  const row = (title, text, ...sels) => h('div', { class: 'village-row' },
    h('div', {}, h('h3', { style: 'margin:0' }, title), h('p', { class: 'note' }, text)),
    h('div', { class: 'reward-sels' }, ...sels));
  const name = (id) => (id === 'bread' ? '빵' : (HARVEST[id] || {}).name || id), unit = (id) => (HARVEST[id] || {}).unit || '개';
  const days = [...new Set((t.orders || []).map((o) => o.day))];
  const mk = t.market || {};
  const down = Object.entries(mk).filter(([, m]) => m.now > m.base);
  box.replaceChildren(
    h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '⚓ 무역 항구'),
      h('p', { class: 'note' }, '날마다 다른 마을 배 네 척이 작물과 꽃, 빵을 주문해요(작물 하나, 꽃 하나, 아무거나 하나, 빵 하나. 빵은 하나에 열매 1개). 아이들이 함께 채우고, 보낼 때마다 처음 값으로 열매를 받아요. 이 열매는 하루에 팔아서 받는 열매 한도에 들어가요. 다 채우면 보낸 아이 모두가 보너스를 받아요(한도와 따로).')),
    row('주문 크기와 보너스', `주문 하나는 처음 값으로 열매 ${c.trade_need}개어치예요(예: 당근이면 ${c.trade_need * 2}개). 바꾸면 다음 날 주문부터 바뀌어요.`,
      sel('trade_need', 'need', '주문 크기', (x) => `열매 ${x}개어치`),
      sel('trade_bonus', 'bonus', '다 채운 보너스', (x) => (x ? `보너스 ${x}개` : '보너스 없음'))),
    row('오늘 시세', c.market_step ? `작물과 꽃은 그날 마을에서 열매 ${c.market_step}개어치가 팔릴 때마다 묶음이 하나씩 늘어나요(처음 값의 두 배까지). 다음 날이면 처음 값으로 돌아가요.${down.length ? ` 지금 값이 내려간 것: ${down.map(([id, m]) => `${name(id)} ${m.now}${unit(id)}에 1개(처음 ${m.base})`).join(', ')}.` : ' 지금은 모두 처음 값이에요.'}` : '지금은 시세가 변하지 않아요. 작물과 꽃은 언제나 처음 값이에요.',
      sel('market_step', 'step', '시세가 내려가는 빠르기', (x) => (x ? `열매 ${x}개어치마다` : '시세 끄기'))),
    ...days.map((d) => h('div', {}, h('h3', { style: 'margin:10px 0 4px;font-size:16px' }, `${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일`),
      h('ul', { style: 'list-style:none;padding:0;margin:0;display:grid;gap:4px' }, t.orders.filter((o) => o.day === d).map((o) => h('li', {},
        `${o.done ? '✅' : '⛵'} ${o.town}: ${name(o.item)} ${o.got}/${o.need}${unit(o.item)}`,
        o.kids.length ? h('span', { class: 'note' }, ` · ${o.kids.map((k) => `${k.name} ${k.n}`).join(', ')}`) : null))))));
}

// 마을 들판: 땅 24칸과 주인, 땅값·빌리는 값·한 아이가 가질 칸 수, 이번 주 들판 살림 (서버 kids_t_field*. 2026-12-08)
let fieldData = null;
const FIELD_CHOICES = { buy: [20, 30, 40, 50, 60, 80], rent: [2, 3, 4, 5, 6, 8], max: [1, 2, 3, 4] };
const FIELD_CROP_NAME = { carrot: '당근', potato: '감자', wheat: '밀', rice: '벼' };
function renderField() {
  const box = $('#fieldBox');
  if (!box) return;
  const f = fieldData;
  if (!f || !f.conf || !Array.isArray(f.plots)) { box.hidden = true; return; }
  box.hidden = false;
  const c = f.conf;
  const opts = (list, cur) => (list.includes(cur) ? list : [...list, cur].sort((x, y) => x - y));
  const sel = (key, label, fmt) => {
    const cur = c[key];
    const el = h('select', { 'aria-label': label }, opts(FIELD_CHOICES[key], cur).map((x) => h('option', { value: String(x), selected: x === cur }, fmt(x))));
    el.addEventListener('change', async () => {
      el.disabled = true;
      try { fieldData = await call('kids_t_field_set', { [`p_${key}`]: Number(el.value) }); toast(`${label}: ${fmt(Number(el.value))}`); } catch (e) { el.disabled = false; el.value = String(cur); return; }
      renderField();
    });
    return el;
  };
  const now = Date.now(), name = (p) => (p.kind === 'paddy' ? `논 ${p.id - 16}` : `밭 ${p.id}`);
  const eul = (w) => w + ('0136'.includes(String(w).slice(-1)) || '178'.includes(String(w).slice(-1)) ? '을' : '를'); // 숫자를 읽는 소리로 (영·일·삼·육·칠·팔은 받침)
  const held = f.plots.filter((p) => p.held), wk = f.week || {};
  const harvest = Object.entries(wk.harvest || {}).map(([k, n]) => `${(HARVEST[k] || {}).name || k} ${n}${(HARVEST[k] || {}).unit || '개'}`).join(', ');
  box.replaceChildren(
    h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '🌾 마을 들판'),
      h('p', { class: 'note' }, '시내 서북서쪽 들판에 밭 16칸과 논 8칸이 있어요. 아이들은 들판 관리소에서 땅을 사거나(계속 내 땅) 7일씩 빌리고, 농기구 가게에서 괭이·물뿌리개·낫을 사거나 하루 빌리고, 경운기·스프링클러·콤바인을 하루 빌려요. 갈기, 씨 뿌리기(논은 물 대기와 모내기), 물 주기, 김매기, 비료, 거두기를 하고, 거둔 것은 수확 바구니에 담겨 시세대로 팔거나 항구 주문에 보내요. 빌린 땅은 기간이 끝나고 사흘이 지나면 마을 땅으로 돌아가요.')),
    h('div', { class: 'village-row' },
      h('div', {}, h('h3', { style: 'margin:0' }, '땅값'), h('p', { class: 'note' }, `사면 열매 ${c.buy}개(되팔면 산 값의 4분의 3), 빌리면 7일에 열매 ${c.rent}개, 한 아이가 ${c.max}칸까지 가져요. 바꾸면 그다음 사고 빌리는 것부터 바뀌어요.`)),
      h('div', { class: 'reward-sels' }, sel('buy', '땅을 사는 값', (x) => `사기 ${x}개`), sel('rent', '7일 빌리는 값', (x) => `빌리기 ${x}개`), sel('max', '한 아이가 가질 칸', (x) => `${x}칸까지`))),
    h('p', { class: 'note' }, `이번 주(일요일부터): 들판에서 쓴 열매 ${wk.spent || 0}개, 돌려받은 열매 ${wk.back || 0}개, 농사지은 아이 ${wk.farmers || 0}명${harvest ? `, 거둔 것 ${harvest}` : ''}.`),
    held.length ? h('table', { class: 'bank-kids' },
      h('thead', {}, h('tr', {}, ...['땅', '주인', '산 땅·빌린 땅', '지금', ''].map((x) => h('th', {}, x)))),
      h('tbody', {}, held.map((p) => {
        const b = h('button', { class: 'btn btn-sm', type: 'button' }, '마을로 돌려받기');
        b.addEventListener('click', async () => {
          if (!confirm(`${eul(name(p))} ${p.owner || '아이'}에게서 마을로 돌려받을까요? 자라던 작물은 없어져요.${p.how === 'own' ? ` 산 값 열매 ${p.paid}개는 그대로 돌려줘요.` : ' 빌린 값은 돌려주지 않아요.'}`)) return;
          b.disabled = true;
          try { fieldData = await call('kids_t_field_free', { p_plot: p.id }); toast(`${eul(name(p))} 마을로 돌려받았어요.`); } catch (e) { b.disabled = false; return; }
          renderField();
        });
        const st = p.c ? `${FIELD_CROP_NAME[p.c] || p.c} ${p.ripe ? '다 자람' : `${Math.min(99, Math.round(((now - p.s) / 3600000 / (p.need || 72)) * 100))}%`}${p.weeds ? ` · 잡초 ${p.weeds}` : ''}` : (p.pr || 0) < 4 ? `갈기 ${p.pr || 0}/4줄` : '심기 전';
        return h('tr', {}, h('td', {}, name(p)), h('td', {}, p.owner || '-'),
          h('td', {}, p.how === 'own' ? `산 땅 (${p.paid}개)` : `빌린 땅 · ${new Date(p.until).getMonth() + 1}월 ${new Date(p.until).getDate()}일까지${p.until < now ? ' (끝남)' : ''}`),
          h('td', {}, st), h('td', {}, b));
      }))) : h('p', { class: 'note' }, '아직 땅을 가진 아이가 없어요.'));
}

// 마을 일터: 진숲 목공소, 진숲 전력, 마을 살림 통장, 품삯과 하루 일 수와 세금 (서버 kids_t_works*. 2026-12-08)
let worksData = null;
const WORKS_CHOICES = { wage: [1, 2, 3, 4, 5], cap: [0, 3], tax: [0, 5, 10, 15, 20] }; // cap (2026-12-09): 0 일 쉬기, 그 밖은 제한 없이 일하기
const WORKS_ACC = { village: '마을 살림', wood: '진숲 목공소', power: '진숲 전력', air: '진숲 비행장', car: '진숲 자동차', build: '진숲 건설', ship: '진숲 조선소', bake: '진숲 빵집', oil: '진숲 정유' };
const WORKS_KIND = { seed: '처음 밑천', tax: '세금', sale: '판 값', fee: '고친 값·운임', power: '전기 값', wage: '품삯', give: '나눔 통장', fix: '바깥 기술자', rent: '빌려준 값', stuff: '재료 값', export: '수출 대금', div: '주주 배당', school: '직업학교 수업료' };
function renderWorks() {
  const box = $('#worksBox');
  if (!box) return;
  const w = worksData;
  if (!w || !w.conf || !Array.isArray(w.accounts)) { box.hidden = true; return; }
  box.hidden = false;
  const c = w.conf, n1 = (x) => { const v = Math.round((Number(x) || 0) * 10) / 10; return Number.isInteger(v) ? String(v) : v.toFixed(1); };
  const sel = (key, label, fmt) => {
    const cur = c[key], list = WORKS_CHOICES[key].includes(cur) ? WORKS_CHOICES[key] : [...WORKS_CHOICES[key], cur].sort((x, y) => x - y);
    const el = h('select', { 'aria-label': label }, list.map((x) => h('option', { value: String(x), selected: x === cur }, fmt(x))));
    el.addEventListener('change', async () => {
      el.disabled = true;
      try { worksData = await call('kids_t_works_set', { [`p_${key}`]: Number(el.value) }); toast(`${label}: ${fmt(Number(el.value))}`); } catch (e) { el.disabled = false; el.value = String(cur); return; }
      renderWorks();
    });
    return el;
  };
  const fuelSel = (key, label, list, cur, fmt) => { // 기름 켜고 끄기와 값 (서버 kids_t_fuel_set. 2026-12-25)
    const el = h('select', { 'aria-label': label }, list.map((x) => h('option', { value: String(x), selected: x === cur }, fmt(x))));
    el.addEventListener('change', async () => {
      el.disabled = true;
      try { worksData = await call('kids_t_fuel_set', { [`p_${key}`]: Number(el.value) }); toast(`${label}: ${fmt(Number(el.value))}`); } catch (e) { el.disabled = false; el.value = String(cur); return; }
      renderWorks();
    });
    return el;
  };
  const jobs = w.jobs || [], p = w.power || {}, rep = jobs.filter((j) => j.kind === 'repair').length, kn = (...k) => jobs.filter((j) => k.includes(j.kind)).length;
  const md = (d) => { const [, m, dd] = String(d).split('-'); return `${Number(m)}월 ${Number(dd)}일`; };
  box.replaceChildren(
    h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '🪚 마을 일터'),
      h('p', { class: 'note' }, '마을 들판 가는 큰길 양쪽에 진숲 목공소와 진숲 전력이 있어요. 서버가 30분마다 대구 시간별 날씨(Open-Meteo)를 받아, 센 바람(초속 7m, 순간 13m 이상)이 분 시간에는 큰길 벤치나 나무 다리를 부수고, 아침 6시에는 낡은 곳 1~2곳과 비가 오지 않았으면 먼지 앉은 태양광 판 2장, 월요일에는 풍력 발전기 정기 점검을 만들어요. 아이가 가서 작은 놀이로 고치면 그 회사가 품삯을 줘요. 태양광과 풍력 전기는 실제 햇빛과 바람으로 셈하고, 마을은 하루 전기 100칸을 전력 회사에서 사요(20칸에 열매 1개). 열매 상점에서 물건이 팔리면 정한 세율만큼이 마을 살림 통장으로 가고(아이가 내는 값은 그대로), 나무 가구는 나머지가 목공소 매출이 돼요. 회사가 하루 이익을 내면 그 10%를 모아 나눔 통장에 내요.'),
      h('p', { class: 'note' }, `2026-12-08 새 회사 셋: 진숲 자동차(열매 상점의 탈것·부품 매출, 탈것이 팔리면 공장 조립 칸에 조립 일감), 진숲 건설(집 모양·집 넓히기 매출, 시간당 비 5mm 이상이거나 영하에서 영상으로 녹은 시간, 화·금 아침 6시에 둘레 길과 큰길에 패인 곳), 진숲 조선소(순간 바람 15m 이상이면 배 고장, 수요일 아침 6시 따개비, 무역 항구 주문을 다 채울 때마다 운임 열매 2개). 벤치·다리·길·배를 다 고치면 마을 살림이 고친 값(품삯 × 3 + 1, 지금 열매 ${c.wage * 3 + 1}개)을 그 회사에 내고, 조립은 회사 매출로만 품삯을 줘요. 마을 물가판(열매 은행 북쪽)에서 아이들이 회사들의 오늘 장사와 지난 7일 이익을 봐요.`),
      h('p', { class: 'note' }, `2026-12-08부터 모든 일은 세 단계예요. 단계마다 다른 놀이(바늘 맞추기, 차례대로 시간 안에, 꾹 눌러 알맞게 채우기, 시간 안에 닦기, 재빨리 누르기)를 하고, 실수가 많거나 시간이 다 되면 그 단계를 처음부터 다시 해요. 한 아이는 같은 일에서 한 단계만 할 수 있어서 세 아이가 이어서 해야 끝나요. 품삯은 단계마다 주고, '하루에 일할 수 있는 번'도 단계로 세요.`)),
    h('div', { class: 'village-row' },
      h('div', {}, h('h3', { style: 'margin:0' }, '품삯과 세금'), h('p', { class: 'note' }, `한 번 일하면 품삯 열매 ${c.wage}개. ${c.cap ? '한 아이는 한 일에서 한 단계만 하고, 다른 일은 하루에 얼마든지 해요(2026-12-09부터 하루 횟수 제한 없음)' : '지금은 마을 일을 쉬어요'}. 상점 세율은 ${c.tax}%예요.`)),
      h('div', { class: 'reward-sels' }, sel('wage', '한 번 일한 품삯', (x) => `품삯 ${x}개`), sel('cap', '마을 일', (x) => (x ? '일하기' : '일 쉬기')), sel('tax', '상점 세율', (x) => `세율 ${x}%`))),
    w.fuel ? h('div', { class: 'village-row' },
      h('div', {}, h('h3', { style: 'margin:0' }, '⛽ 기름과 주유소'), h('p', { class: 'note' }, w.fuel.on === false ? '지금은 기름 없이도 오토바이와 자동차가 달려요.' : `오토바이와 자동차는 6km를 달리면 기름이 떨어지고, 그 뒤로는 걷는 빠르기로 가요. 열매 ${w.fuel.price}개에 반 통을 넣어요. 자전거와 등에 타는 동물, 경주에는 기름이 들지 않아요. 주유소에 남은 기름은 ${w.fuel.stock}통이고, 진숲 정유소에서 원유를 한 번 나누면 ${w.fuel.batch}통이 차요. 원유 배는 월요일과 목요일 아침에 들어와요.`)),
      h('div', { class: 'reward-sels' }, fuelSel('on', '기름', [1, 0], w.fuel.on === false ? 0 : 1, (x) => (x ? '기름 쓰기' : '기름 없이')), fuelSel('price', '반 통 값', [1, 2, 3], w.fuel.price, (x) => `반 통 열매 ${x}개`))) : null,
    h('p', { class: 'note' }, `통장: ${w.accounts.map((a) => `${WORKS_ACC[a.id] || a.id} 열매 ${n1(a.cash)}개`).join(', ')}. 지금 고칠 곳 ${rep}곳, 닦거나 점검할 것 ${kn('clean', 'snow', 'inspect')}개, 메울 길 ${kn('pave')}곳, 조립할 차 ${kn('assemble')}대, 손볼 배 ${kn('boatfix', 'scrape')}척, 지을 배 ${kn('shipbuild')}척, 수출 가구 ${kn('furniture')}점, 수출 빵 상자 ${kn('bakeorder')}개. 배터리 ${n1(p.battery)}/${c.battery}칸. 회사들이 나눔 통장에 낸 열매 모두 ${w.nanum || 0}개.`),
    h('p', { class: 'note' }, w.weather_hours > 0 ? `대구 날씨를 잘 받고 있어요 (지난 24시간 가운데 ${w.weather_hours}시간).` : '⚠️ 지난 24시간 동안 대구 날씨를 받지 못했어요. 고장과 전기는 날씨가 오면 이어서 셈해요.'),
    h('p', { class: 'note' }, `다른 나라 수출 주문(2026-12-08): 하루 1~2번, 아침 8시~저녁 7시 사이 어느 시간에 지어낸 나라가 자동차(2~3대, 재료 값 3개), 배(1척, 5개), 가구(2~3점, 2개), 빵 상자(2~3상자, 1개)를 주문해요. 하나하나가 그 회사의 세 단계 일감이 되고, 하나가 다 만들어지면 회사가 수출 대금(재료 값 + 품삯 × 3 + 회사 몫 자동차 4·배 8·가구 2·빵 2, 지금 품삯이면 자동차 ${3 + c.wage * 3 + 4}개, 배 ${5 + c.wage * 3 + 8}개, 가구 ${2 + c.wage * 3 + 2}개, 빵 상자 ${1 + c.wage * 3 + 2}개)을 받아요. 이틀 뒤 밤 11시까지(주일은 세지 않아요) 다 못 만들면 남은 것은 취소돼요. 자동차는 공장 조립 칸 둘을 쓰고(셋째 칸은 열매 상점 탈것 주문용), 배는 조선소 비탈길, 가구는 목공소, 빵은 빵집에서 만들어요.`),
    (w.exports || []).length ? h('table', { class: 'bank-kids' },
      h('thead', {}, h('tr', {}, ...['수출 주문', '만든 수', '기한·결과'].map((x) => h('th', {}, x)))),
      h('tbody', {}, w.exports.map((e) => h('tr', {}, h('td', {}, `${e.country}: ${({ car: '자동차', ship: '배', furniture: '가구', bread: '빵 상자', fuel: '연료' })[e.product] || e.product}`),
        h('td', {}, `${e.done}/${e.need}${(e.makers || []).length ? ` (${e.makers.join(', ')})` : ''}`),
        h('td', {}, e.closed ? (e.result === 'done' ? '다 보냄' : '기한 지나 취소') : `${new Date(e.due).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric' })}까지`)))))
      : h('p', { class: 'note' }, '지금 열린 수출 주문이 없어요.'),
    (w.workers || []).length ? h('table', { class: 'bank-kids' },
      h('thead', {}, h('tr', {}, ...['이번 주 일한 아이', '일한 번', '받은 품삯'].map((x) => h('th', {}, x)))),
      h('tbody', {}, w.workers.map((x) => h('tr', {}, h('td', {}, x.name), h('td', {}, `${x.jobs}번`), h('td', {}, `열매 ${x.wage}개`))))) : h('p', { class: 'note' }, '이번 주(일요일부터)에는 아직 일한 아이가 없어요.'),
    (w.ledger || []).length ? h('details', {}, h('summary', {}, '지난 14일 장부 보기'),
      h('table', { class: 'bank-kids' },
        h('thead', {}, h('tr', {}, ...['날', '통장', '무엇', '열매'].map((x) => h('th', {}, x)))),
        h('tbody', {}, w.ledger.filter((l) => l.kind !== 'seed').map((l) => h('tr', {}, h('td', {}, md(l.day)), h('td', {}, WORKS_ACC[l.account] || l.account), h('td', {}, `${WORKS_KIND[l.kind] || l.kind}${l.qty != null && l.kind === 'power' ? ` (${n1(l.qty)}칸)` : ''}`), h('td', {}, `${l.amount > 0 ? '+' : ''}${n1(l.amount)}`)))))) : null);
}

// 진숲 장터와 내 가게: 켜고 끄기, 하루에 버는 열매, 가게 목록 (서버 kids_t_store*. 2026-12-25)
let storeData = null;
const STORE_KIND = { veg: '채소 가게', juice: '주스 가게', snack: '간식 가게', flower: '꽃집', craft: '소품 가게' };
function renderStores() {
  const box = $('#storeBox');
  if (!box) return;
  const s = storeData;
  if (!s || !s.conf) { box.hidden = true; return; }
  box.hidden = false;
  const c = s.conf, sel = (key, label, list, cur, fmt) => {
    const L = list.includes(cur) ? list : [...list, cur].sort((x, y) => x - y), el = h('select', { 'aria-label': label }, L.map((x) => h('option', { value: String(x), selected: x === cur }, fmt(x))));
    el.addEventListener('change', async () => { el.disabled = true; try { storeData = await call('kids_t_store_set', { [`p_${key}`]: Number(el.value) }); toast(`${label}: ${fmt(Number(el.value))}`); } catch (e) { el.disabled = false; el.value = String(cur); return; } renderStores(); });
    return el;
  };
  box.replaceChildren(h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '🏪 진숲 장터와 내 가게'),
    h('p', { class: 'note' }, `아이가 빈터를 골라 열매 ${c.cost[0]}개를 투자해야 가게가 생겨요. ${c.cost[1]}개와 ${c.cost[2]}개를 더 투자하면 두 번 넓힐 수 있고, 벽지와 가구를 사서 꾸며요. 거둔 채소와 꽃(없으면 도매상에서 산 재료)으로 물건을 만들어 진열하면 날마다 아침 ${c.open}시에서 저녁 ${c.close - 12}시 사이에 손님이 와서 사요. 번 열매는 가게 금고에 모였다가 아이가 꺼낼 때 가진 열매가 되고 십일조 셈에도 들어가요.`)),
    h('div', { class: 'village-row' }, h('div', {}, h('h3', { style: 'margin:0' }, '하루에 버는 열매'), h('p', { class: 'note' }, `한 가게가 하루에 ${c.cap}개까지 벌어요. 친구가 사 준 값도 함께 셈해요.`)),
      h('div', { class: 'reward-sels' }, sel('on', '장터', [1, 0], c.on === false ? 0 : 1, (x) => (x ? '열기' : '쉬기')), sel('cap', '하루에 버는 열매', [5, 8, 10, 15, 20], c.cap, (x) => `하루 ${x}개까지`))),
    s.stores.length ? h('table', { class: 'bank-kids wrap1' }, h('thead', {}, h('tr', {}, ...['가게', '투자', '오늘', '7일', '모두', '금고', '물건'].map((x) => h('th', {}, x)))),
      h('tbody', {}, s.stores.map((x) => h('tr', {}, h('td', {}, `${x.name || '이름 없음'}네 ${STORE_KIND[x.kind] || x.kind} (${x.lot}번 터, ${x.level}단계, 꾸밈 ${x.pts}점)`), ...[x.spent, x.today, x.week, x.total, x.till, x.stock].map((n) => h('td', {}, String(n))))))) : h('p', { class: 'note' }, '아직 가게를 차린 아이가 없어요.'));
}

// 진숲 직업학교: 켜고 끄기, 수업료, 자격 수당, 아이마다 다니는 과정과 자격증 (서버 kids_t_career*. 2026-12-25)
let careerData = null;
function renderCareer() {
  const box = $('#careerBox');
  if (!box) return;
  const s = careerData;
  if (!s || !s.conf) { box.hidden = true; return; }
  box.hidden = false;
  const c = s.conf, sel = (key, label, list, cur, fmt) => {
    const L = list.includes(cur) ? list : [...list, cur].sort((x, y) => x - y), el = h('select', { 'aria-label': label }, L.map((x) => h('option', { value: String(x), selected: x === cur }, fmt(x))));
    el.addEventListener('change', async () => { el.disabled = true; try { careerData = await call('kids_t_career_set', { [`p_${key}`]: Number(el.value) }); toast(`${label}: ${fmt(Number(el.value))}`); } catch (e) { el.disabled = false; el.value = String(cur); return; } renderCareer(); });
    return el;
  };
  const nm = (id) => (CAREERS[id] ? `${CAREERS[id].icon} ${CAREERS[id].name}` : id || '-');
  box.replaceChildren(h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '🏫 진숲 직업학교'),
    h('p', { class: 'note' }, `아이가 직업 하나를 골라 수업료 열매 ${c.fee}개를 내면 사흘 동안 하루에 하나씩 배우기, 실습, 시험을 거쳐 자격증을 받아요. 자기 직업의 회사에서 일하면 품삯에 자격 수당을 더 받는데, 견습생 ${c.bonus}개${c.bonus ? `, 숙련공 ${c.bonus + 1}개, 장인 ${c.bonus + 2}개` : ''}이고 직업마다 같아요. 수당은 마을 살림 통장이 내고, 살림이 열매 30개 아래로 내려가면 통장에서 빼지 않아요. 수업료는 마을 살림 통장에 들어가요. 자격증이 없는 아이도 예전처럼 마을 일을 할 수 있어요.`)),
    h('div', { class: 'village-row' }, h('div', {}, h('h3', { style: 'margin:0' }, '수업료와 수당'), h('p', { class: 'note' }, `자격증을 딴 뒤 그 회사 일을 ${c.levels[0]}번 하면 숙련공, ${c.levels[1]}번 하면 장인이 돼요. 자격증이 있는 아이는 작업실에서 일주일에 하나씩 직업 작품을 만들어 집에 놓거나 친구에게 선물해요.`)),
      h('div', { class: 'reward-sels' }, sel('on', '직업학교', [1, 0], c.on === false ? 0 : 1, (x) => (x ? '열기' : '쉬기')), sel('fee', '수업료', [0, 5, 10, 15, 20, 30], c.fee, (x) => `수업료 ${x}개`), sel('bonus', '자격 수당', [0, 1, 2, 3], c.bonus, (x) => (x ? `수당 ${x}·${x + 1}·${x + 2}개` : '수당 없음')))),
    s.kids.length ? h('table', { class: 'bank-kids wrap1' }, h('thead', {}, h('tr', {}, ...['아이', '지금 직업', '다니는 과정', '자격증(일한 횟수)', '만든 작품', '직업만 하는 일'].map((x) => h('th', {}, x)))),
      h('tbody', {}, s.kids.map((k) => h('tr', {}, h('td', {}, k.name || '이름 없음'), h('td', {}, k.job ? nm(k.job) : '-'), h('td', {}, k.course ? `${nm(k.course)} (${k.step}/3)` : '-'), h('td', {}, Object.entries(k.certs || {}).map(([id, x]) => `${nm(id)} ${x.n || 0}번`).join(', ') || '-'), h('td', {}, k.crafts ? `${k.crafts}점` : '-'), h('td', {}, [k.trays ? `오늘의 빵 ${k.trays}판(${k.sold || 0}개 팔림)` : '', ...Object.entries(k.works || {}).map(([id, n]) => (JOBWORK[id] ? `${JOBWORK[id].what} ${n}${JOBWORK[id].unit}` : ''))].filter(Boolean).join(', ') || '-'))))) : h('p', { class: 'note' }, '아직 직업학교에 다니는 아이가 없어요.'));
}

// 진숲 비행장: 빌리는 값과 시간, 열고 닫기, 이번 주 비행, 비행기 가진 아이, 고리 코스 기록 (서버 kids_t_air*. 2026-12-08)
let airData = null;
const AIR_PLANE = { trainer: '🛩️ 경비행기', glider: '🪁 글라이더', biplane: '✈️ 복엽기', seaplane: '🛥️ 수상비행기' };
const AIR_BADGE = { first_flight: '첫 비행', landing: '사뿐히 착륙', loop: '공중제비', roll: '옆으로 한 바퀴', inverted: '거꾸로 날기', rings: '고리 코스', thermal: '상승 기류 타기', sea: '바다에 내리기' };
function renderAir() {
  const box = $('#airBox');
  if (!box) return;
  const a = airData;
  if (!a || !a.conf) { box.hidden = true; return; }
  box.hidden = false;
  const c = a.conf, wk = a.week || {}, n1 = (x) => { const v = Math.round((Number(x) || 0) * 10) / 10; return Number.isInteger(v) ? String(v) : v.toFixed(1); };
  const save = async (args, label) => {
    try { airData = await call('kids_t_air_set', args); toast(label); } catch (e) { renderAir(); return; }
    renderAir();
  };
  const sel = (list, cur, label, fmt, key) => {
    const opts = list.includes(cur) ? list : [...list, cur].sort((x, y) => x - y);
    const el = h('select', { 'aria-label': label }, opts.map((x) => h('option', { value: String(x), selected: x === cur }, fmt(x))));
    el.addEventListener('change', () => { el.disabled = true; save({ [key]: Number(el.value) }, `${label}: ${fmt(Number(el.value))}`); });
    return el;
  };
  const sw = h('input', { type: 'checkbox', checked: !!c.open, 'aria-label': '비행장 열기' });
  sw.addEventListener('change', () => { sw.disabled = true; save({ p_open: sw.checked }, sw.checked ? '비행장을 열었어요.' : '비행장을 잠깐 닫았어요.'); });
  const p = c.prices || {};
  const ring = (r, i) => h('tr', {}, h('td', {}, `${i + 1}`), h('td', {}, r.name), h('td', {}, AIR_PLANE[r.plane] || r.plane), h('td', {}, `${(r.ms / 1000).toFixed(1)}초`));
  const badges = Object.entries(a.badges || {});
  box.replaceChildren(...[
    h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '🛩️ 진숲 비행장'),
      h('p', { class: 'note' }, `시내 북서쪽 큰길 끝에 비행장이 있어요. 아이는 놀이 마당이 열린 날(그날 말씀 활동을 한 날) 격납고에서 비행기를 빌려 열매 ${c.rent}개에 ${c.minutes}분 날거나, 비행기를 사서(경비행기 ${p.trainer}개, 글라이더 ${p.glider}개, 복엽기 ${p.biplane}개, 수상비행기 ${p.seaplane}개) 언제든 공짜로 날아요. 낸 열매 가운데 상점 세율만큼은 마을 살림 통장에, 나머지는 진숲 비행장 통장에 들어가고, 비행장도 하루 이익의 10%를 나눔 통장에 내요. 비행 움직임은 아이들이 다루기 쉽게 만든 놀이용 셈이에요. 곡예 배지와 비행 시간은 아이 기기가 셈해서 보내요. 고리 코스 기록은 9초보다 짧거나 비행을 시작하고 지난 시간보다 길면 서버가 받지 않아요. 빌린 시간이 남았을 때 내리면 격납고에서 남은 시간만큼 이어서 날 수 있어요.`)),
    h('div', { class: 'village-row' },
      h('div', {}, h('h3', { style: 'margin:0' }, '빌리는 값과 시간'), h('p', { class: 'note' }, `한 번 빌리면 열매 ${c.rent}개, ${c.minutes}분이에요. ${c.open ? '지금 비행장이 열려 있어요.' : '지금 비행장을 닫아 두었어요. 아이들은 날 수 없어요.'}`)),
      h('div', { class: 'reward-sels' },
        sel([1, 2, 3, 4, 5, 6, 8, 10], c.rent, '빌리는 값', (x) => `열매 ${x}개`, 'p_rent'),
        sel([3, 5, 7, 10, 15], c.minutes, '빌리는 시간', (x) => `${x}분`, 'p_minutes'),
        h('label', { class: 'switch' }, sw, c.open ? '열림' : '닫힘'))),
    h('p', { class: 'note' }, `이번 주(일요일부터): 비행 ${wk.flights || 0}번(빌린 것 ${wk.rents || 0}번), 날아 본 아이 ${wk.pilots || 0}명, 하늘에 떠 있던 시간 모두 ${wk.minutes || 0}분, 빌린 값 열매 ${wk.paid || 0}개. 비행장 통장 열매 ${n1(a.cash)}개.`),
    (a.pilots || []).length ? h('table', { class: 'bank-kids' },
      h('thead', {}, h('tr', {}, ...['이번 주 날아 본 아이', '비행', '빌린 값'].map((x) => h('th', {}, x)))),
      h('tbody', {}, a.pilots.map((x) => h('tr', {}, h('td', {}, x.name), h('td', {}, `${x.flights}번`), h('td', {}, `열매 ${x.paid}개`))))) : h('p', { class: 'note' }, '이번 주에는 아직 날아 본 아이가 없어요.'),
    (a.owners || []).length ? h('p', { class: 'note' }, `비행기를 가진 아이: ${a.owners.map((o) => `${o.name}(${o.planes.map((k) => AIR_PLANE[k] || k).join(', ')})`).join(' · ')}`) : null,
    (a.week_rings || []).length ? h('details', {}, h('summary', {}, '이번 주 고리 코스 기록'),
      h('table', { class: 'bank-kids' }, h('thead', {}, h('tr', {}, ...['순위', '아이', '비행기', '시간'].map((x) => h('th', {}, x)))), h('tbody', {}, a.week_rings.map(ring)))) : null,
    badges.length ? h('p', { class: 'note' }, `받은 배지: ${badges.map(([k, n]) => `${AIR_BADGE[k] || k} ${n}명`).join(', ')}`) : null].filter(Boolean));
}

// 바다거북 나루: 바다거북을 가진 아이, 이번 주 바다에 나간 수와 주운 쓰레기 (서버 kids_t_sea. 2026-12-08)
let seaData = null;
const SEA_NAME = { coral: '산호', seagrass: '잘피', jelly: '해파리', school: '물고기 떼', star: '불가사리', octopus: '문어', seahorse: '해마', dolphin: '돌고래' };
function renderSea() {
  const box = $('#seaBox');
  if (!box) return;
  const d = seaData;
  if (!d || !d.week) { box.hidden = true; return; }
  box.hidden = false;
  const w = d.week, seen = Object.entries(d.seen || {});
  box.replaceChildren(...[
    h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '🐢 바다거북 나루'),
      h('p', { class: 'note' }, "열매 상점 '특별한 친구'에 푸른바다거북(열매 100개)이 있어요. 거북을 가진 아이는 놀이 마당이 열린 날 바닷가 마을 동쪽 '바다거북 나루'에서 거북 등에 타고 바다를 헤엄쳐요. 바닷속에서 만난 바다 친구 여덟 가지가 도감에 남고, 떠다니는 바다 쓰레기를 주우면 수를 셉니다(한 아이 하루 40개까지, 열매는 주지 않아요). 사람은 물속에서 숨을 쉴 수 없어서 바닷속에서는 숨 막대가 줄고 다 줄면 저절로 물 위로 올라와요.")),
    h('p', { class: 'note' }, `바다거북을 가진 아이: ${(d.owners || []).length ? d.owners.join(', ') : '아직 없어요'}.`),
    h('p', { class: 'note' }, `이번 주(일요일부터): 바다에 나간 수 ${w.swims || 0}번, 나간 아이 ${w.kids || 0}명, 헤엄친 시간 모두 ${w.minutes || 0}분, 주운 쓰레기 ${w.trash || 0}개. 지금까지 주운 쓰레기 모두 ${d.all || 0}개.`),
    (d.top || []).length ? h('table', { class: 'bank-kids' },
      h('thead', {}, h('tr', {}, ...['이번 주 쓰레기를 주운 아이', '주운 수'].map((x) => h('th', {}, x)))),
      h('tbody', {}, d.top.map((x) => h('tr', {}, h('td', {}, x.name), h('td', {}, `${x.trash}개`))))) : null,
    seen.length ? h('p', { class: 'note' }, `도감에 남긴 바다 친구: ${seen.map(([k, n]) => `${SEA_NAME[k] || k} ${n}명`).join(', ')}`) : null].filter(Boolean));
}

// 진숲 서핑 해변: 보드 주인, 이번 주에 탄 파도, 기록판 (서버 kids_t_surf. 2026-12-27)
let surfData = null;
async function loadSurf() { surfData = await rpc('kids_t_surf', { p_token: token }).catch(() => surfData); }
const SURF_NAME = { sponge: '스펀지 보드', fun: '펀보드', long: '롱보드', fish: '피시 보드', short: '숏보드' };
function renderSurf() {
  const box = $('#surfBox');
  if (!box) return;
  const d = surfData;
  if (!d || !d.week) { box.hidden = true; return; }
  box.hidden = false;
  const w = d.week, table = (title, rows) => (rows.length ? h('table', { class: 'bank-kids' },
    h('thead', {}, h('tr', {}, ...[title, '점수', '보드'].map((x) => h('th', {}, x)))),
    h('tbody', {}, rows.map((r) => h('tr', {}, h('td', {}, r.name), h('td', {}, `${(r.score / 10).toFixed(1)}점`), h('td', {}, SURF_NAME[r.board] || r.board))))) : null);
  box.replaceChildren(...[
    h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '🏄 진숲 서핑 해변'),
      h('p', { class: 'note' }, `둘레 길 남쪽, 장터 옆 문으로 가는 섬이에요. 놀이 마당이 열린 날 파도를 타요. 스펀지 보드는 그냥 빌려주고, 펀보드 ${d.prices.fun}개, 롱보드 ${d.prices.long}개, 피시 보드 ${d.prices.fish}개, 숏보드 ${d.prices.short}개에 사요. 보드 값은 세금을 빼고 진숲 조선소 통장에 들어가요. 파도를 탔다고 열매를 주지는 않아요.`)),
    h('p', { class: 'note' }, `보드를 산 아이: ${(d.owners || []).length ? d.owners.map((o) => `${o.name}(${o.boards.map((b) => SURF_NAME[b] || b).join(', ')})`).join(', ') : '아직 없어요'}.`),
    h('p', { class: 'note' }, `이번 주(일요일부터): 탄 아이 ${w.kids || 0}명, 파도 ${w.rides || 0}개, 파도 위에 있던 시간 모두 ${w.minutes || 0}분.`),
    table('이번 주 최고의 파도', d.week_board || []), table('지금까지 최고의 파도', d.all_board || [])].filter(Boolean));
}

// 진숲 스키장: 장비 주인, 이번 주에 탄 아이와 횟수, 종목마다 으뜸 (서버 kids_t_snow. 2026-12-28)
let snowData = null;
async function loadSnow() { snowData = await rpc('kids_t_snow', { p_token: token }).catch(() => snowData); }
const SNOW_EV = { sled: '🛷 눈썰매 경주', tube: '🛟 튜브 눈꽃 모으기', bob: '🧊 얼음 썰매길', free: '🏔️ 자유롭게 타기', slalom: '🚩 깃발 회전', down: '⚡ 독수리 활강', park: '🤸 점프 놀이터', pipe: '🌙 하프파이프', jump: '🦅 스키점프' }, SNOW_TIME = ['sled', 'bob', 'slalom', 'down'];
const SNOW_GEAR = { sled: '눈썰매', tube: '튜브', ski: '스키', board: '스노보드', bob: '봅슬레이', luge: '루지', skel: '스켈레톤' };
function renderSnow() {
  const box = $('#snowBox');
  if (!box) return;
  const d = snowData;
  if (!d || !d.week) { box.hidden = true; return; }
  box.hidden = false;
  const w = d.week, val = (e, v) => (SNOW_TIME.includes(e) ? `${(v / 1000).toFixed(2)}초` : `${(v / 10).toFixed(1)}점`), top = (B, e) => { const r = ((B || {})[e] || [])[0]; return r ? `${r.name} ${val(e, r.val)}` : ''; };
  const rows = Object.keys(SNOW_EV).filter((e) => (d.events || {})[e] || ((d.all_board || {})[e] || []).length);
  box.replaceChildren(...[
    h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '⛷️ 진숲 스키장'),
      h('p', { class: 'note' }, `둘레 길 서쪽 문으로 가는 섬이에요. 놀이 마당이 열린 날 스키와 스노보드, 썰매를 타요. 장비는 모두 그냥 빌려줘요. 색과 무늬를 꾸미고 싶은 아이는 눈썰매 ${d.prices.sled}개, 튜브 ${d.prices.tube}개, 스키 ${d.prices.ski}개, 스노보드 ${d.prices.board}개, 봅슬레이 ${d.prices.bob}개에 사요. 산 장비라고 더 빠르지는 않아요. 장비 값은 세금을 빼고 진숲 목공소 통장에 들어가요. 탔다고 열매를 주지는 않아요.`)),
    h('p', { class: 'note' }, `장비를 산 아이: ${(d.owners || []).length ? d.owners.map((o) => `${o.name}(${o.gears.map((b) => SNOW_GEAR[b] || b).join(', ')})`).join(', ') : '아직 없어요'}.`),
    h('p', { class: 'note' }, `이번 주(일요일부터): 탄 아이 ${w.kids || 0}명, 탄 횟수 ${w.runs || 0}번, 눈 위를 달린 시간 모두 ${w.minutes || 0}분.`),
    rows.length ? h('table', { class: 'bank-kids' }, h('thead', {}, h('tr', {}, ...['종목', '이번 주', '이번 주 으뜸', '지금까지 으뜸'].map((x) => h('th', {}, x)))),
      h('tbody', {}, rows.map((e) => h('tr', {}, h('td', {}, SNOW_EV[e]), h('td', {}, `${(d.events || {})[e] || 0}번`), h('td', {}, top(d.week_board, e)), h('td', {}, top(d.all_board, e)))))) : null].filter(Boolean));
}

// 배고픔과 진숲 방앗간·빵집: 빵 값, 배고픔 켜기·끄기, 몇 분 놀면 배고파지는지 (서버 kids_t_food. 2026-12-08)
let foodData = null;
const FOOD_CHOICES = { price: [1, 2, 3, 4, 5], minutes: [20, 30, 40, 60, 90, 120] };
function renderFood() {
  const box = $('#foodBox');
  if (!box) return;
  const d = foodData;
  if (!d || !d.conf) { box.hidden = true; return; }
  box.hidden = false;
  const c = d.conf, w = d.week || {}, now = d.now || {};
  const sel = (key, label, list, cur, fmt) => {
    const el = h('select', { 'aria-label': label }, list.map((x) => h('option', { value: String(x), selected: x === cur }, fmt(x))));
    el.addEventListener('change', async () => {
      el.disabled = true;
      try { foodData = await call('kids_t_food_set', { [`p_${key}`]: Number(el.value) }); toast(`${label}: ${fmt(Number(el.value))}`); } catch (e) { el.disabled = false; el.value = String(cur); return; }
      renderFood();
    });
    return el;
  };
  box.replaceChildren(...[
    h('div', {}, h('h3', { style: 'margin:0 0 4px' }, '🍞 배고픔과 진숲 방앗간·빵집'),
      h('p', { class: 'note' }, `아이가 마을에서 노는 동안 1분마다 배가 조금씩 꺼져요(안 들어온 동안은 줄지 않아요). 정한 시간만큼 놀면 '배고파요'가 되어 천천히 걷고 달리기를 못 해요(열매와 놀이는 그대로). 빵 하나를 먹으면 ${c.eat}, 마을 식탁에서 친구 요리를 처음 먹으면 ${c.dish}만큼, 길가 나무 열매와 집 식탁 요리는 하나에 ${c.snack || 3}만큼 차요(둘을 합쳐 하루 ${c.snack_day || 10}번까지). 들판 북동쪽 풍차 '진숲 방앗간'에서 밀 ${c.mill}단을 빻아 밀가루 한 봉지, 광장 남동쪽 '진숲 빵집'에서 밀가루 한 봉지로 빵 ${c.bake}개를 구워요(값 없음). 빵집에서 열매로 살 수도 있고(세금은 마을 살림, 나머지는 진숲 빵집 매출, 빵 하나마다 재료 값 열매 ${c.stuff}개), 친구에게 하루 ${c.give_day}개까지 나눠 주고, 무역 항구의 넷째 배에 빵 하나에 열매 ${c.price + 1}개(빵 값보다 1개 더, 2026-12-09부터)로 팔아요.`)),
    h('div', { class: 'village-row' },
      h('div', {}, h('h3', { style: 'margin:0' }, '빵 값과 배고픔'), h('p', { class: 'note' }, c.hunger ? `빵 하나에 열매 ${c.price}개. ${c.minutes}분쯤 놀면 배가 고파져요.` : `빵 하나에 열매 ${c.price}개. 지금은 배고픔을 쉬고 있어요(배가 꺼지지 않아요).`)),
      h('div', { class: 'reward-sels' },
        sel('price', '빵 값', FOOD_CHOICES.price, c.price, (x) => `빵 하나에 열매 ${x}개`),
        sel('on', '배고픔', [1, 0], c.hunger ? 1 : 0, (x) => (x ? '배고픔 켜기' : '배고픔 쉬기')),
        sel('minutes', '배고파지는 시간', FOOD_CHOICES.minutes.includes(c.minutes) ? FOOD_CHOICES.minutes : [...FOOD_CHOICES.minutes, c.minutes].sort((x, y) => x - y), c.minutes, (x) => `${x}분 놀면`))),
    h('p', { class: 'note' }, `지금(10분 안) 마을에 있는 아이 ${now.playing || 0}명 가운데 배고픈 아이 ${now.hungry || 0}명, 출출한 아이 ${now.peckish || 0}명.`),
    h('p', { class: 'note' }, `이번 주(일요일부터): 빻은 밀가루 ${w.mill || 0}봉지, 구운 빵 ${w.bake || 0}개, 산 먹을거리 ${w.buy || 0}개, 먹은 것 ${w.eat || 0}개, 나눠 준 빵 ${w.give || 0}개, 배에 판 빵 ${w.trade || 0}개, 식탁에서 먹은 친구 요리 ${w.dish || 0}번, 배를 채운 간식(나무 열매, 집 식탁 요리) ${w.snack || 0}번. 진숲 빵집 통장 열매 ${Math.round((Number(d.cash) || 0) * 10) / 10}개.`),
    (d.bakers || []).length ? h('p', { class: 'note' }, `이번 주 빵을 구운 아이: ${d.bakers.map((x) => `${x.name} ${x.n}개`).join(', ')}`) : null,
    (d.sharers || []).length ? h('p', { class: 'note' }, `이번 주 빵을 나눈 아이: ${d.sharers.map((x) => `${x.name} ${x.n}개`).join(', ')}`) : null].filter(Boolean));
}

// 열매 상점 할인과 하루에 팔아서 받는 열매
function shopRows(v) {
  const pick = pickSel;
  const ex = v.sale ? `예를 들어 강아지 30개는 ${salePrice(30, v.sale)}개, 침대 8개는 ${salePrice(8, v.sale)}개가 되고, 반짝 불꽃은 그대로 1개예요.` : '';
  // 할인 이벤트 (서버 kids__sale_event, 2026-12-10 크리스마스). 'sale'은 선생님이 고른 할인이고, 이벤트 동안에는 둘 가운데 큰 쪽이 걸린다
  const ev = v.sale_event;
  const evName = ev && ev.name ? `${ev.name} 이벤트` : '할인 이벤트';
  return [
    ev ? h('div', { class: 'village-row' },
      h('div', {}, h('h3', { style: 'margin:0' }, `🎄 ${evName} ${ev.pct}% 할인`),
        h('p', { class: 'note' }, ev.active
          ? `지금 ${seoulWhen(ev.to)}까지 열매 상점 물건과 집 모양, 집 넓히기를 모두 ${ev.pct}% 할인하고 있어요. 이 동안에는 아래에서 고른 할인과 이벤트 할인 가운데 큰 쪽이 아이들에게 걸리고, 이벤트가 끝나면 저절로 아래에서 고른 할인으로 돌아와요.`
          : `${seoulWhen(ev.from)}부터 ${seoulWhen(ev.to)}까지 열매 상점 물건과 집 모양, 집 넓히기를 모두 ${ev.pct}% 할인하는 이벤트가 예약되어 있어요. 시작하면 아이들 상점에 저절로 걸리고, 끝나면 아래에서 고른 할인으로 돌아와요.`))) : null,
    h('div', { class: 'village-row' },
      h('div', {}, h('h3', { style: 'margin:0' }, '열매 상점 할인'),
        h('p', { class: 'note' }, v.sale ? `지금 열매 상점의 모든 물건을 ${v.sale}% 싸게 팔아요. 깎은 값의 소수점은 버리고, 가장 싸도 열매 1개예요. ${ex} 끝내려면 '할인 없음'을 골라 주세요.` : '행사 날이나 생일 주간처럼 열매 상점 물건 값을 10%에서 50%까지 깎아 줄 수 있어요. 고르면 아이들 상점에 바로 할인 값과 안내가 보여요.')),
      pick(SALES, v.sale, '열매 상점 할인', (x) => (x ? `${x}% 할인` : '할인 없음'), (x) => call('kids_t_set_shop', { p_sale: x, p_sell_day: null }))),
    h('div', { class: 'village-row' },
      h('div', {}, h('h3', { style: 'margin:0' }, '하루에 팔아서 받는 열매'),
        h('p', { class: 'note' }, v.sell_day ? `아이들이 잡은 물고기와 곤충, 캔 보물, 밭에서 거둔 작물과 꽃을 팔거나 무역 항구 주문에 보내면 하루에 열매 ${v.sell_day}개까지 받아요. 흔한 물고기와 곤충은 10마리, 가끔 보이는 것은 5마리, 드문 것은 2마리, 아주 드문 것(황금잉어 같은)은 1마리에 열매 1개이고, 작물과 꽃은 오늘 시세대로예요. 놀이로 버는 열매가 말씀 활동보다 많아지지 않게 정해 주세요.` : '지금은 팔기를 쉬고 있어요. 아이들은 물고기, 곤충, 작물을 팔거나 항구 주문에 보낼 수 없어요.')),
      pick(SELL_DAY_CHOICES.includes(v.sell_day) ? SELL_DAY_CHOICES : [...SELL_DAY_CHOICES, v.sell_day].sort((a, b) => a - b), v.sell_day, '하루에 팔아서 받는 열매', (x) => (x ? `하루 ${x}개` : '팔기 쉬기'), (x) => call('kids_t_set_shop', { p_sale: null, p_sell_day: x }))),
  ];
}

let signup = null;
function renderSignup() {
  const box = $('#signupBox');
  if (!signup) { box.hidden = true; return; }
  box.hidden = false;
  const sw = h('input', { type: 'checkbox', checked: signup.open, 'aria-label': '아이 직접 가입 받기' });
  sw.addEventListener('change', async () => {
    sw.disabled = true;
    try { signup = await call('kids_t_set_signup', { p_open: sw.checked, p_code: null }); } catch (e) { sw.checked = !sw.checked; sw.disabled = false; return; }
    toast(sw.checked ? '아이들이 직접 가입할 수 있어요.' : '직접 가입을 껐어요.');
    renderSignup();
  });
  const code = h('input', { value: signup.code || '', maxlength: 12, 'aria-label': '새 가입 코드' });
  const err = h('p', { class: 'err', role: 'alert' });
  box.replaceChildren(
    h('div', { class: 'signup-head' },
      h('div', {}, h('h3', {}, '아이 직접 가입'),
        h('p', { class: 'note' }, '아이가 마을 첫 화면의 ‘처음 왔어요! 가입하기’에서 가입 코드와 이름, 생년월일, 아이디, 비밀번호를 직접 넣으면 바로 계정이 생겨요.')),
      h('label', { class: 'switch' }, sw, signup.open ? '받는 중' : '꺼짐')),
    h('div', { class: 'signup-code' }, h('span', {}, '지금 가입 코드'), h('b', {}, signup.code || '-')),
    h('div', { class: 'verse-head' },
      h('label', { class: 'field', style: 'flex:1' }, h('span', {}, '가입 코드 바꾸기 (한글·영문·숫자 4~12글자)'), code),
      h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => {
        try { signup = await call('kids_t_set_signup', { p_open: null, p_code: code.value.trim() }, err); } catch (e) { return; }
        toast('가입 코드를 바꿨어요.');
        renderSignup();
      } }, '바꾸기')),
    err,
    h('p', { class: 'note warn' }, '가입 코드를 아는 사람은 누구나 가입할 수 있어요. 교회 안에서만 알려 주고, 가입이 끝나면 꺼 두거나 코드를 바꿔 주세요. 직접 가입한 아이의 보호자 동의는 가입 화면의 체크로만 받은 것이라, 종이 동의서 등으로 따로 확인하면 아이 정보에서 ‘동의 확인함’을 눌러 기록해 주세요.'));
}

function renderKids() {
  renderSignup();
  const list = $('#kidList');
  const pub = data.verses.filter((v) => v.is_published).length;
  if (!data.children.length) {
    list.replaceChildren(h('div', { class: 'card empty' }, '아직 아이 계정이 없어요. 아이들이 마을 첫 화면에서 직접 가입하거나, 위의 ‘아이 계정 만들기’로 만들 수 있어요.'));
    return;
  }
  list.replaceChildren(...data.children.map((c) => {
    const cv = h('canvas', { width: 104, height: 104, 'aria-hidden': 'true' });
    drawFaceIcon(cv, normalizeAvatar(c.avatar));
    const passed = c.memory.filter((m) => m.passed).length;
    const practiced = c.memory.reduce((s, m) => s + m.practice_count, 0);
    return h('button', { class: 'kid', type: 'button', onclick: () => openKid(c.id) },
      cv,
      h('div', {}, h('div', { class: 'nm' }, c.name, ' ', c.locked ? h('span', { class: 'pill red' }, '잠김') : null,
          c.joined_self ? h('span', { class: 'pill' }, '직접 가입') : null, ' ', !c.consent_checked ? h('span', { class: 'pill sun' }, '동의 확인 전') : null),
        h('div', { class: 'sub' }, `아이디 ${c.login_id}`, c.village_name ? ` · 마을 이름 ${c.village_name}` : ' · 아직 꾸미기 전')),
      h('div', { class: 'stat col3' }, birthLabel(c.birthdate)),
      h('div', { class: 'stat col4' }, h('b', {}, `${passed}/${pub}`), ' 도장 · 연습 ', h('b', {}, String(practiced)), '번 · 묵상 ', h('b', {}, String(c.qt_count || 0)),
        ...(c.td_count ? [' · 통독 ', h('b', {}, String(c.td_count)), `일${c.td_full ? `(성경책 ${c.td_full}일)` : ''}`] : []), ' · 필사 ', h('b', {}, String(c.copy_count || 0)), ' · 열매 ', h('b', {}, String(c.fruits))),
      h('div', { class: 'stat' }, ago(c.last_seen_at)));
  }));
}

function consentCheck(c) {
  const d = h('input', { type: 'date', value: new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10) });
  const err = h('p', { class: 'err', role: 'alert' });
  return h('div', { class: 'note warn', style: 'margin-top:10px;display:grid;gap:8px' },
    h('span', {}, `직접 가입한 아이예요. 보호자 동의는 가입 화면의 체크로만 받았어요(${c.consent_date}). 종이 동의서 등으로 따로 확인했다면 날짜를 고르고 눌러 주세요.`),
    h('div', { class: 'verse-head' },
      h('label', { class: 'field', style: 'flex:1' }, h('span', {}, '동의 확인한 날'), d),
      h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => {
        try { await call('kids_t_check_consent', { p_child: c.id, p_date: d.value }, err); } catch (e) { return; }
        toast('보호자 동의를 확인했다고 기록했어요.');
        await refresh();
        $('#kidDlg').close();
      } }, '동의 확인함')),
    err);
}

function openKid(id) {
  const c = data.children.find((x) => x.id === id);
  if (!c) return;
  const dlg = $('#kidDlg');
  $('#dlgTitle').textContent = `${c.name}${c.village_name ? ` (${c.village_name})` : ''}`;
  const err = h('p', { class: 'err', role: 'alert' });
  const fName = h('input', { value: c.name, maxlength: 20 });
  const fBirth = h('input', { type: 'date', value: c.birthdate });
  const fId = h('input', { value: c.login_id, maxlength: 12 });
  const fPin = h('input', { inputmode: 'numeric', maxlength: 6, placeholder: '숫자 4~6자리' });
  const pinErr = h('p', { class: 'err', role: 'alert' });
  const memBy = Object.fromEntries(c.memory.map((m) => [m.verse_id, m]));
  const verses = data.verses.filter((v) => v.is_published || memBy[v.id]);
  const body = h('div', { class: 'dlg-body' },
    h('section', {},
      h('h4', {}, '말씀 도장'),
      h('p', { class: 'note', style: 'margin-bottom:10px' }, `같은 말씀을 세 번 연습했거나 90점 이상이면 도장이 저절로 찍힙니다('연습 도장'). 선생님 앞에서 외운 아이는 도장을 켜 주세요. 도장을 받으면 열매 ${stampN()}개가 더해지고, 끄면 그때 받은 열매가 다시 빠지며 그 말씀은 저절로 다시 찍히지 않습니다.`),
      verses.length ? h('div', { class: 'stamp-list' }, verses.map((v) => {
        const m = memBy[v.id] || { practice_count: 0, best_score: 0, passed: false };
        const sw = h('input', { type: 'checkbox', checked: m.passed, 'aria-label': `${v.ref} 도장` });
        sw.addEventListener('change', async () => {
          sw.disabled = true;
          try {
            const r = await call('kids_t_set_pass', { p_child_id: c.id, p_verse_id: v.id, p_passed: sw.checked });
            const got = Number.isInteger(r.stamp) ? r.stamp : stampN();
            toast(sw.checked ? `${v.ref} 도장을 찍었어요. 열매 ${got}개를 받았어요. (지금 열매 ${r.fruits}개)` : `도장을 지웠어요. 열매 ${got}개를 뺐어요. (지금 열매 ${r.fruits}개)`);
            await refresh();
          } catch (e) { sw.checked = !sw.checked; }
          sw.disabled = false;
        });
        return h('div', { class: 'stamp-row' },
          h('div', {}, h('div', { class: 'r' }, v.ref, v.is_current ? ' ' : '', v.is_current ? h('span', { class: 'pill sun' }, '이번 주') : null)),
          h('div', { class: 'm' }, m.practice_count ? `연습 ${m.practice_count}번 · 최고 ${m.best_score}점${m.passed && m.auto ? ' · 연습 도장' : ''}` : '아직 연습 안 함'),
          h('label', { class: 'switch' }, sw, '도장'));
      })) : h('p', { class: 'note' }, '아이들에게 공개한 구절이 아직 없어요.')),
    h('section', {},
      h('h4', {}, '정보 고치기'),
      h('div', { class: 'grid2' },
        h('label', { class: 'field' }, h('span', {}, '이름'), fName),
        h('label', { class: 'field' }, h('span', {}, '생년월일'), fBirth),
        h('label', { class: 'field' }, h('span', {}, '로그인 아이디'), fId)),
      c.consent_checked
        ? h('p', { class: 'note', style: 'margin-top:10px' }, `보호자 동의 확인한 날: ${c.consent_date}`)
        : consentCheck(c),
      err,
      h('div', { class: 'form-actions' }, h('button', { class: 'btn btn-go btn-sm', type: 'button', onclick: async () => {
        try { await call('kids_t_update_child', { p_id: c.id, p_login_id: fId.value, p_name: fName.value, p_birthdate: fBirth.value }, err); } catch (e) { return; }
        toast('저장했어요.');
        await refresh();
        dlg.close();
      } }, '저장'))),
    h('section', {},
      h('h4', {}, '비밀번호 새로 정하기'),
      h('p', { class: 'note', style: 'margin-bottom:10px' }, c.locked ? '비밀번호를 여러 번 틀려 잠겨 있어요. 새 비밀번호를 정하면 바로 풀려요.' : '아이가 비밀번호를 잊었을 때 새로 정해 주세요. 이 아이가 로그인해 둔 기기는 모두 로그아웃됩니다.'),
      h('div', { class: 'verse-head' }, h('label', { class: 'field', style: 'flex:1' }, h('span', {}, '새 비밀번호'), fPin),
        h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => {
          try { await call('kids_t_reset_pin', { p_id: c.id, p_pin: fPin.value.trim() }, pinErr); } catch (e) { return; }
          toast(`새 비밀번호를 정했어요: ${fPin.value.trim()}`);
          fPin.value = '';
          await refresh();
        } }, '정하기')),
      pinErr),
    h('section', {},
      h('h4', {}, '계정 지우기'),
      h('p', { class: 'note', style: 'margin-bottom:10px' }, '이름, 생년월일, 꾸민 모습, 암송·묵상·필사 기록, 사진과 그림, 놀이 기록이 모두 지워지고 되돌릴 수 없어요. 아이가 교회를 떠났거나 보호자가 동의를 거두면 지워 주세요.'),
      h('div', { class: 'form-actions' }, confirmButton('지우기', '정말 지우기', async () => {
        try { await call('kids_t_delete_child', { p_id: c.id }); } catch (e) { return; }
        dlg.close();
        toast(`${c.name} 계정을 지웠어요.`);
        await refresh();
      }))));
  $('#dlgBody').replaceWith(body);
  body.id = 'dlgBody';
  if (!dlg.open) dlg.showModal();
}

function verseEditor(v) {
  const err = h('p', { class: 'err', role: 'alert' });
  const fSort = h('input', { type: 'number', value: String(v.sort_order), min: 0, max: 999 });
  const fRef = h('input', { value: v.ref, maxlength: 60, placeholder: '예: 시편 23편 1절' });
  const fBody = h('textarea', { maxlength: 1000, placeholder: '어린이용 쉬운 말로 옮긴 구절' });
  fBody.value = v.body;
  const save = async (published) => {
    const r = await call('kids_t_save_verse', { p_id: v.id, p_ref: fRef.value, p_body: fBody.value, p_sort: Number(fSort.value) || 0, p_published: published }, err);
    return r;
  };
  return h('article', { class: 'card verse' + (v.is_current ? ' is-current' : '') },
    h('div', { class: 'chips' },
      v.id ? (v.is_published ? h('span', { class: 'pill green' }, '아이들에게 공개') : h('span', { class: 'pill' }, '검토 전 · 비공개')) : h('span', { class: 'pill sun' }, '새 구절'),
      v.is_current ? h('span', { class: 'pill sun' }, '이번 주 말씀') : null,
      h('span', { class: 'pill' }, v.version === 'NJHV' ? 'NJHV' : `${v.version || '개역개정'}판`)),
    h('div', { class: 'verse-head' },
      h('label', { class: 'field' }, h('span', {}, '순서'), fSort),
      h('label', { class: 'field' }, h('span', {}, '구절 위치'), fRef)),
    h('label', { class: 'field' }, h('span', {}, '본문 (개역개정판을 글자 하나 바꾸지 않고 그대로)'), fBody),
    err,
    h('div', { class: 'verse-foot' },
      h('div', { class: 'chips' },
        v.id ? confirmButton('지우기', '정말 지우기', async () => {
          try { await call('kids_t_delete_verse', { p_id: v.id }); } catch (e) { return; }
          toast('구절을 지웠어요.');
          await refresh();
        }) : h('button', { class: 'btn btn-sm btn-ghost', type: 'button', onclick: (e) => e.target.closest('article').remove() }, '취소')),
      h('div', { class: 'chips' },
        h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => {
          try { await save(v.id ? v.is_published : false); } catch (e) { return; }
          toast('저장했어요.');
          await refresh();
        } }, '저장'),
        v.is_published
          ? h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => {
            try { await save(false); } catch (e) { return; }
            toast('아이들 화면에서 숨겼어요.');
            await refresh();
          } }, '숨기기')
          : h('button', { class: 'btn btn-sm btn-go', type: 'button', onclick: async () => {
            try { await save(true); } catch (e) { return; }
            toast('검토를 마치고 아이들에게 공개했어요.');
            await refresh();
          } }, '검토 끝, 공개하기'),
        v.id && v.is_published && !v.is_current ? h('button', { class: 'btn btn-sm btn-go', type: 'button', onclick: async () => {
          try { await call('kids_t_set_current', { p_id: v.id }); } catch (e) { return; }
          toast(`${v.ref}을(를) 이번 주 말씀으로 정했어요.`);
          await refresh();
        } }, '이번 주 말씀으로') : null)));
}

function renderVerses() {
  const drafts = data.verses.filter((v) => !v.is_published).length;
  const cur = data.verses.find((v) => v.is_current);
  $('#draftNote').replaceChildren(
    drafts ? h('span', {}, h('b', {}, `검토 전 구절 ${drafts}개`), '가 있어요. 암송 구절은 성경전서 개역개정판(대한성서공회) 본문을 그대로 넣었어요. 출처를 밝히고 본문을 바꾸지 않아야 해요. 구절 위치와 본문이 맞는지 확인한 뒤 ‘검토 끝, 공개하기’를 눌러야 아이들 화면에 보입니다. ') : h('span', {}, '모든 구절을 검토했어요. '),
    cur ? (cur.is_published ? `지금 이번 주 말씀은 ${cur.ref}이에요.` : `이번 주 말씀으로 정한 ${cur.ref}은 아직 비공개라 아이들에게 보이지 않아요.`) : '이번 주 말씀이 아직 정해지지 않았어요.');
  $('#verseList').replaceChildren(...data.verses.map((v) => verseEditor(v)));
}

// 내 선생님 주민 열매: 로그인한 선생님 자신의 주민만 바꾼다 (아이들 열매는 그대로)
function renderMyFruits() {
  const box = $('#myFruitBox');
  if (!box) return;
  const r = data.my_resident;
  const title = h('h3', {}, '내 선생님 주민 열매');
  if (!r) {
    box.replaceChildren(title, h('p', { class: 'note' }, "아직 선생님 주민이 없어요. 위쪽 '선생님으로 마을 들어가기'를 한 번 누르면 주민이 생기고 열매 100개를 받아요. 그다음부터 여기서 열매 개수를 바꿀 수 있어요."));
    return;
  }
  const MAX = 9999;
  const input = h('input', { type: 'number', id: 'myFruitIn', min: '0', max: String(MAX), step: '1', inputmode: 'numeric', value: String(r.fruits) });
  const err = h('p', { class: 'err', role: 'alert' });
  let busy = false;
  const set = async (n) => {
    if (busy) return;
    err.textContent = '';
    if (!Number.isInteger(n) || n < 0 || n > MAX) { err.textContent = `열매 개수는 소수점 없이 0부터 ${MAX}까지 적어 주세요.`; return; }
    busy = true;
    try {
      const res = await call('kids_t_set_my_fruits', { p_fruits: n }, err);
      r.fruits = res.fruits;
      renderMyFruits();
      toast(`선생님 주민 열매를 ${res.fruits}개로 바꿨어요.`);
    } catch (e) { /* err에 보인다 */ } finally { busy = false; }
  };
  const form = h('form', { class: 'set', novalidate: true, onsubmit: (e) => { e.preventDefault(); set(Number(input.value)); } },
    h('label', { class: 'field' }, h('span', {}, `열매 개수 (0~${MAX})`), input),
    h('button', { class: 'btn btn-go', type: 'submit' }, '이 개수로 바꾸기'));
  box.replaceChildren(title,
    h('p', { class: 'now' }, `${r.village_name || '마을 이름을 아직 정하지 않은 주민'} · 지금 열매 `, h('b', {}, `${r.fruits}개`)),
    form,
    h('div', { class: 'quick' }, [10, 50, 100].map((k) => h('button', { class: 'btn btn-sm', type: 'button', onclick: () => set(Math.min(MAX, r.fruits + k)) }, `+${k}`))),
    err,
    h('p', { class: 'note' }, '로그인한 선생님 자신의 주민 열매만 바꿔요. 아이들 열매는 바뀌지 않아요. 선생님 주민으로 마을에 들어가 있는 동안 바꿨다면, 마을 화면으로 돌아가면 바뀐 개수로 보여요.'));
}

function renderTeachers() {
  renderMyFruits();
  $('#teacherList').replaceChildren(...data.teachers.map((t) => h('div', { class: 'trow' },
    h('div', {}, h('b', {}, t.name), h('span', { class: 'pill', style: 'margin-left:8px' }, t.login_id), t.id === data.me.id ? h('span', { class: 'pill green', style: 'margin-left:6px' }, '나') : null),
    t.id === data.me.id ? null : confirmButton('지우기', '정말 지우기', async () => {
      try { await call('kids_t_delete_teacher', { p_id: t.id }); } catch (e) { return; }
      toast('선생님 계정을 지웠어요.');
      await refresh();
    }))));
}

// ---------- 주간 계획 ----------
function todayIso() { return todayStr(); }
function weekOfIso(day) {
  const d = new Date(day + 'T00:00:00');
  d.setDate(d.getDate() - d.getDay());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function rangeLabel(ws) {
  const d = new Date(ws + 'T00:00:00');
  const e = new Date(d.getTime() + 6 * 86400000);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ~ ${e.getMonth() + 1}월 ${e.getDate()}일`;
}
function dayName(day) {
  const d = new Date(day + 'T00:00:00');
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${['주일', '월', '화', '수', '목', '금', '토'][d.getDay()]}`;
}
// 성경 본문은 "1 본문"처럼 한 줄에 한 절, 이야기는 번호 없이 한 줄에 한 문단
const passageToText = (p) => (p || []).map((v) => (v.n ? `${v.n} ${v.t}` : v.t)).join('\n');
// 서버에 묵상 해설 칸이 있는지 (sql/2026-11-01-kingdom-stories-lectio.sql)
let lectio = false;
async function checkLectio() {
  try { const f = await rpc('kids_features'); lectio = !!(f && f.lectio); } catch (e) { lectio = false; }
}
function textToPassage(t) {
  const out = [];
  for (const line of String(t).split('\n').map((x) => x.trim()).filter(Boolean)) {
    const m = line.match(/^(\d+(?::\d+)?[a-z]?)\s+(.+)$/);
    out.push(m ? { n: m[1], t: m[2] } : { n: '', t: line });
  }
  return out;
}

function renderImport() {
  const box = $('#importBox');
  const has = weeks.length > 0;
  const btn = has
    ? confirmButton('준비된 계획 다시 불러오기', '고친 내용을 덮어써요. 그래도 불러올까요?', () => importPlan(), 'btn btn-sm')
    : h('button', { class: 'btn btn-go', type: 'button', onclick: () => importPlan() }, '준비된 13주 계획 불러오기');
  box.replaceChildren(btn);
}

async function importPlan() {
  const box = $('#importBox');
  const status = h('span', { class: 'importing' }, '계획을 여는 중…');
  box.replaceChildren(status);
  let PLAN;
  try { PLAN = (await import('./plan-data.js')).default; } catch (e) { status.textContent = '계획 파일을 열지 못했어요.'; return; }
  await checkLectio();
  const total = PLAN.verses.length + PLAN.weeks.length + PLAN.weeks.reduce((s, w) => s + w.days.length, 0);
  let n = 0;
  const tick = () => { n++; status.textContent = `불러오는 중… ${n} / ${total}`; };
  try {
    // 1) 암송 구절: 없는 것만 새로 넣는다 (비공개)
    for (const [i, v] of PLAN.verses.entries()) {
      if (!data.verses.some((x) => x.ref === v.ref)) {
        await rpc('kids_t_save_verse', { p_token: token, p_id: null, p_ref: v.ref, p_body: v.body, p_sort: i + 1, p_published: false });
      }
      tick();
    }
    data = await rpc('kids_t_overview', { p_token: token });
    // 2) 주간 계획 (공개 여부는 건드리지 않는다)
    for (const w of PLAN.weeks) {
      const verse = data.verses.find((x) => x.ref === w.verse_ref);
      await rpc('kids_t_save_week', { p_token: token, p_week: w.week_start, p_theme: w.theme, p_verse_id: verse ? verse.id : null,
        p_copy_ref: w.copy.ref, p_copy_intro: w.copy.intro, p_copy_passage: w.copy.verses });
      tick();
    }
    // 3) 날마다 묵상
    for (const w of PLAN.weeks) {
      for (const d of w.days) {
        const args = { p_token: token, p_day: d.date, p_title: d.title, p_ref: d.ref, p_passage: d.verses,
          p_questions: d.questions, p_prayer: d.prayer, p_action: d.action };
        if (lectio) args.p_note = d.note || '';
        await rpc('kids_t_save_qt', args);
        tick();
      }
    }
  } catch (e) {
    if (e.code === 'SESSION') { logoutLocal(); return; }
    status.textContent = `중간에 멈췄어요: ${message(e)} (다시 누르면 이어서 덮어써요)`;
    await refresh();
    return;
  }
  toast('13주 계획을 불러왔어요. 한 주씩 검토하고 공개해 주세요.');
  await refresh();
}

function renderWeeks() {
  renderImport();
  const nowWeek = weekOfIso(todayIso());
  const pub = weeks.filter((w) => w.is_published).length;
  $('#weeksNote').replaceChildren(weeks.length
    ? h('span', {}, h('b', {}, `${weeks.length}주 가운데 ${pub}주 공개`), '. 주마다 암송 구절, 필사 본문, 날마다 묵상 7개가 한 묶음이에요. 2027년 1월 1일부터는 필사 대신 날마다 통독 이야기가 들어가고, 주일에는 묵상도 쉬어요. 처음 넣어 둔 내용은 Claude가 원문을 바탕으로 옮긴 ',
      h('b', {}, '초안'), '이에요. 한 주씩 펼쳐서 읽고 고친 뒤 ‘검토 끝, 공개하기’를 누르면 그 주가 시작되는 날부터 아이들에게 보여요. 공개하면 그 주의 암송 구절도 함께 공개돼요.')
    : h('span', {}, '아직 주간 계획이 없어요. 오른쪽 위 ‘준비된 13주 계획 불러오기’를 누르면 2026년 11월 1일부터 13주 치 초안이 들어와요. 들어온 내용은 모두 검토 전(비공개) 상태예요.'));
  $('#weekList').replaceChildren(...weeks.map((w) => weekCard(w, w.week_start === nowWeek)));
}

function weekCard(w, isNow) {
  const verse = data.verses.find((v) => v.id === w.verse_id);
  const open = openWeeks.has(w.week_start);
  const card = h('article', { class: 'card week' + (isNow ? ' is-now' : '') },
    h('div', { class: 'week-head' },
      h('div', {},
        h('h3', {}, w.theme || '(주제 없음)'),
        h('div', { class: 'when' }, rangeLabel(w.week_start), isNow ? ' · 이번 주' : '')),
      h('div', { class: 'chips' },
        w.is_published ? h('span', { class: 'pill green' }, '공개') : h('span', { class: 'pill' }, '검토 전 · 비공개'),
        h('button', { class: 'btn btn-sm', type: 'button', onclick: () => { if (open) openWeeks.delete(w.week_start); else openWeeks.add(w.week_start); renderWeeks(); } }, open ? '접기' : '펼쳐서 검토하기'),
        w.is_published
          ? h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => {
            try { await call('kids_t_publish_week', { p_week: w.week_start, p_published: false }); } catch (e) { return; }
            toast('이 주를 비공개로 돌렸어요.');
            await refresh();
          } }, '비공개로')
          : h('button', { class: 'btn btn-sm btn-go', type: 'button', onclick: async () => {
            try { await call('kids_t_publish_week', { p_week: w.week_start, p_published: true }); } catch (e) { return; }
            toast('검토를 마치고 공개했어요.');
            await refresh();
          } }, '검토 끝, 공개하기'))),
    h('div', { class: 'week-sum' },
      h('span', {}, '암송 ', h('b', {}, verse ? verse.ref : '없음'), verse && !verse.is_published ? ' (비공개)' : ''),
      w.week_start < TD_FROM ? h('span', {}, '필사 ', h('b', {}, w.copy_ref || '없음')) : null,
      tdOf(w).length ? h('span', {}, '통독 이야기 ', h('b', {}, `${tdOf(w).length}편`), ' · 읽은 아이 ', h('b', {}, String(tdOf(w).reduce((s, x) => s + x.reads, 0))), '번 · 성경책까지 ', h('b', {}, String(tdOf(w).reduce((s, x) => s + x.fulls, 0))), '번') : null,
      h('span', {}, '묵상 ', h('b', {}, `${w.days.length}일`)),
      h('span', {}, '묵상한 아이 ', h('b', {}, String(w.days.reduce((s, d) => s + d.done_count, 0))), '번', ...(w.week_start < TD_FROM ? [' · 필사 마친 아이 ', h('b', {}, String(w.copy_count)), '명'] : []))));
  if (open) card.append(weekEditor(w));
  return card;
}

function weekEditor(w) {
  const err = h('p', { class: 'err', role: 'alert' });
  const fTheme = h('input', { value: w.theme, maxlength: 60 });
  const fVerse = h('select', {}, h('option', { value: '' }, '(없음)'), data.verses.map((v) => {
    const o = h('option', { value: v.id }, `${v.ref}${v.is_published ? '' : ' (비공개)'}`);
    if (v.id === w.verse_id) o.selected = true;
    return o;
  }));
  const fRef = h('input', { value: w.copy_ref, maxlength: 60 });
  const fIntro = h('textarea', { class: 'small', maxlength: 400 });
  fIntro.value = w.copy_intro;
  const fPassage = h('textarea', {});
  fPassage.value = passageToText(w.copy_passage);
  const verse = data.verses.find((v) => v.id === w.verse_id);
  const copyOn = w.week_start < TD_FROM; // 통독을 시작한 뒤의 주에는 필사가 없다
  return h('div', { class: 'week-edit' },
    h('h4', {}, copyOn ? '이번 주 암송과 필사' : '이번 주 암송'),
    h('div', { class: 'grid2' },
      h('label', { class: 'field' }, h('span', {}, copyOn ? '주제 (필사 이야기 제목)' : '주제'), fTheme),
      h('label', { class: 'field' }, h('span', {}, '암송 구절'), fVerse)),
    verse ? h('p', { class: 'note' }, h('b', {}, verse.ref), ' ', verse.body, ' — 암송 구절 본문은 ‘암송 구절’ 탭에서 고쳐요.') : null,
    copyOn ? h('label', { class: 'field' }, h('span', {}, '필사 성경 범위'), fRef) : null,
    copyOn ? h('label', { class: 'field' }, h('span', {}, '필사 앞 소개 글'), fIntro) : null,
    !copyOn ? null : h('label', { class: 'field' }, h('span', {}, '필사 본문 (이야기는 한 줄에 한 문단, 성경 본문은 한 줄에 한 절: "1 본문")'), fPassage),
    err,
    h('div', { class: 'form-actions' }, h('button', { class: 'btn btn-go btn-sm', type: 'button', onclick: async () => {
      let passage;
      try { passage = textToPassage(fPassage.value); } catch (e) { err.textContent = message(e); return; }
      try {
        await call('kids_t_save_week', { p_week: w.week_start, p_theme: fTheme.value, p_verse_id: fVerse.value || null,
          p_copy_ref: fRef.value, p_copy_intro: fIntro.value, p_copy_passage: passage }, err);
      } catch (e) { return; }
      toast(copyOn ? '이번 주 암송·필사를 저장했어요.' : '이번 주 암송을 저장했어요.');
      await refresh();
    } }, copyOn ? '암송·필사 저장' : '암송 저장')),
    h('h4', {}, tdOf(w).length ? '날마다 통독 이야기와 묵상' : '날마다 묵상'),
    ...w.days.flatMap((d) => { const t = tdDays.find((x) => x.day === d.day); return [t ? storyEditor(t) : null, dayEditor(d, !!t)].filter(Boolean); }));
}

// 통독 이야기 고치기 (서버 kids_t_tongdok, kids_t_tongdok_save. 2026-12-26). 물음과 답은 이야기와 함께 바뀌어야 해서 보여 주기만 한다
let tdDays = [];
const tdOf = (w) => { const e = new Date(w.week_start + 'T12:00:00Z'); e.setUTCDate(e.getUTCDate() + 6); const end = e.toISOString().slice(0, 10); return tdDays.filter((x) => x.day >= w.week_start && x.day <= end); };
async function loadTongdok() { try { tdDays = (await rpc('kids_t_tongdok', { p_token: token })).days || []; } catch (e) { tdDays = []; } }
function storyEditor(t) {
  const err = h('p', { class: 'err', role: 'alert' });
  const fTitle = h('input', { value: t.title, maxlength: 40 });
  const area = (v, max, cls = 'small') => { const a = h('textarea', { class: cls, maxlength: max }); a.value = v || ''; return a; };
  const fFlow = area(t.flow, 300), fStory = area(t.story.join('\n\n'), 6000, ''), fLens = area(t.lens, 600);
  fStory.style.minHeight = '320px';
  return h('details', { class: 'day-edit td-edit' },
    h('summary', { class: 'dhead', style: 'cursor:pointer' }, h('span', {}, `${dayName(t.day)} 통독 · ${t.ref} · ${t.title} `), h('span', { class: 'pill' }, `읽은 아이 ${t.reads}명 · 성경책까지 ${t.fulls}명`)),
    h('label', { class: 'field' }, h('span', {}, '이야기 제목'), fTitle),
    h('label', { class: 'field' }, h('span', {}, '앞에서 이어지는 한마디'), fFlow),
    h('label', { class: 'field' }, h('span', {}, '이야기 (문단 사이는 빈 줄로 나눠요)'), fStory),
    h('label', { class: 'field' }, h('span', {}, '하나님 나라 돋보기'), fLens),
    h('p', { class: 'note' }, h('b', {}, '물음 '), t.quiz.q, ' ', h('b', {}, '맞는 답 '), t.quiz.o[t.quiz.a], ' (다른 답: ', t.quiz.o.filter((_, i) => i !== t.quiz.a).join(' / '), ')'),
    err,
    h('div', { class: 'form-actions' }, h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => {
      const story = fStory.value.split(/\n\s*\n/).map((x) => x.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
      try { tdDays = (await call('kids_t_tongdok_save', { p_day: t.day, p_title: fTitle.value, p_flow: fFlow.value, p_story: story, p_lens: fLens.value }, err)).days; } catch (e) { return; }
      toast(`${dayName(t.day)} 통독 이야기를 저장했어요.`);
      renderWeeks();
    } }, '이야기 저장')));
}

function dayEditor(d, td = false) {
  const err = h('p', { class: 'err', role: 'alert' });
  const fTitle = h('input', { value: d.title, maxlength: 40 });
  const fRef = h('input', { value: d.ref, maxlength: 60 });
  const fPassage = h('textarea', { class: 'small' });
  fPassage.value = passageToText(d.passage);
  const fQ = h('textarea', { class: 'small' });
  fQ.value = (d.questions || []).join('\n');
  const fPrayer = h('textarea', { class: 'small', maxlength: 400 });
  fPrayer.value = d.prayer;
  const fAction = h('input', { value: d.action, maxlength: 300 });
  const fNote = h('textarea', { class: 'small', maxlength: 600 });
  fNote.value = d.note || '';
  return h('div', { class: 'day-edit' },
    h('div', { class: 'dhead' }, h('span', {}, `${dayName(d.day)}${td ? ' 묵상' : ''}`), h('span', { class: 'pill' }, `묵상한 아이 ${d.done_count}명`)),
    h('div', { class: 'grid2' },
      h('label', { class: 'field' }, h('span', {}, '제목'), fTitle),
      h('label', { class: 'field' }, h('span', {}, '본문 위치'), fRef)),
    h('label', { class: 'field' }, h('span', {}, '본문 (한 줄에 한 절: "1 본문")'), fPassage),
    lectio ? h('label', { class: 'field' }, h('span', {}, '짧은 해설'), fNote) : null,
    h('label', { class: 'field' }, h('span', {}, '생각해 봐요 (한 줄에 질문 하나)'), fQ),
    h('label', { class: 'field' }, h('span', {}, '따라 해 보는 기도'), fPrayer),
    h('label', { class: 'field' }, h('span', {}, '오늘 해 볼까요?'), fAction),
    err,
    h('div', { class: 'form-actions' }, h('button', { class: 'btn btn-sm', type: 'button', onclick: async () => {
      let passage;
      try { passage = textToPassage(fPassage.value); } catch (e) { err.textContent = message(e); return; }
      const questions = fQ.value.split('\n').map((x) => x.trim()).filter(Boolean);
      try {
        const args = { p_day: d.day, p_title: fTitle.value, p_ref: fRef.value, p_passage: passage,
          p_questions: questions, p_prayer: fPrayer.value, p_action: fAction.value };
        if (lectio) args.p_note = fNote.value;
        await call('kids_t_save_qt', args, err);
      } catch (e) { return; }
      toast(`${dayName(d.day)} 묵상을 저장했어요.`);
      await refresh();
    } }, '이날 저장')));
}

// ---------- 아이들 글 ----------
let storage = null;
const mb = (b) => (b / 1048576).toFixed(1);
async function bigImage(p) {
  try {
    const r = await rpc('kids_t_image', { p_token: token, p_kind: p.kind, p_child: p.child_id, p_key: p.key });
    showImage(`data:image/jpeg;base64,${r.image}`, `${p.name} · ${p.label || ''}`);
  } catch (e) { toast(message(e)); }
}
function renderPosts() {
  const list = $('#postList');
  $('#storageNote').textContent = storage
    ? `필사 사진 ${storage.photos}장, 그림 ${storage.drawings}장이 약 ${mb(storage.bytes)}MB를 쓰고 있어요. (데이터베이스 전체 ${mb(storage.db_bytes)}MB / 무료 한도 500MB)`
    : '';
  if (!posts.length) { list.replaceChildren(h('div', { class: 'card empty' }, '아직 나눈 글이 없어요.')); return; }
  list.replaceChildren(...posts.map((p) => {
    const sw = h('input', { type: 'checkbox', checked: p.hidden, 'aria-label': '숨기기' });
    sw.addEventListener('change', async () => {
      sw.disabled = true;
      try { await call('kids_t_hide_post', { p_kind: p.kind, p_child: p.child_id, p_key: p.key, p_hidden: sw.checked }); } catch (e) { sw.checked = !sw.checked; sw.disabled = false; return; }
      toast(sw.checked ? '친구들에게 보이지 않게 했어요.' : '다시 보이게 했어요.');
      await refresh();
    });
    let photoOk = null;
    if (p.kind === 'copy' && p.has_photo) {
      const ok = h('input', { type: 'checkbox', checked: p.photo_ok, 'aria-label': '사진을 친구들에게 보여 주기' });
      ok.addEventListener('change', async () => {
        ok.disabled = true;
        try { await call('kids_t_photo_ok', { p_child: p.child_id, p_week: p.key, p_ok: ok.checked }); } catch (e) { ok.checked = !ok.checked; ok.disabled = false; return; }
        toast(ok.checked ? '확인했어요. 친구들도 사진을 볼 수 있어요.' : '사진을 친구들에게 보이지 않게 했어요.');
        await refresh();
      });
      photoOk = h('label', { class: 'switch' }, ok, '사진 확인');
    }
    const when = p.kind === 'qt' ? `${dayName(p.key)} · ${p.label || ''}` : p.kind === 'copy' ? `${rangeLabel(p.key)} · ${p.label || ''}` : `${new Date(p.at).getMonth() + 1}월 ${new Date(p.at).getDate()}일 · ${p.label || ''}`;
    return h('article', { class: 'post' + (p.hidden ? ' is-hidden' : '') },
      h('div', { class: 'meta' },
        h('span', { class: 'who' }, p.name), p.village_name ? h('span', {}, `(${p.village_name})`) : null,
        h('span', { class: 'pill' }, p.kind === 'qt' ? '묵상' : p.kind === 'art' ? '그림' : p.kind === 'photo' ? '네컷 사진' : p.has_photo ? '필사 사진' : '필사'),
        h('span', {}, when),
        p.shared ? null : h('span', { class: 'pill' }, p.kind === 'art' ? '전시관에 걸지 않음' : '아이가 나만 보기로 함'),
        p.kind === 'copy' && p.has_photo && !p.photo_ok ? h('span', { class: 'pill sun' }, '사진 확인 전') : null),
      h('div', { class: 'post-sw' }, photoOk, h('label', { class: 'switch' }, sw, '숨기기')),
      p.thumb ? h('button', { class: 'pic', type: 'button', 'aria-label': '크게 보기', onclick: () => bigImage(p) }, h('img', { src: `data:image/jpeg;base64,${p.thumb}`, alt: '' })) : null,
      p.text ? h('p', { class: 'txt' }, p.text) : null);
  }));
}

boot();
