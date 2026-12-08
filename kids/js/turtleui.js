// 진숲 어린이 마을 — 바다거북 나루 창: 바다로 가기, 바다 친구 도감, 바다 쓰레기 줍기 (2026-12-08)
// 푸른바다거북(열매 상점 '특별한 친구', pet_turtle)을 가진 아이는 여기서 거북 등에 타고 바다를 헤엄친다 (js/turtle.js).
// 만난 바다 친구와 주운 쓰레기 수는 서버(sql/2026-12-08-turtle.sql)가 적는다. 쓰레기는 하루에 셈하는 수가 정해져 있다.
import { h, modal, toast, confetti, josa } from './ui.js';
import { sfx } from './sound.js';
import { message } from './api.js';
import { guideCard, firstVisit } from './social.js';
import { SEA_KINDS, SEA_IDS, TRASH } from './turtle-data.js';
import { PET_ITEMS } from './pets-data.js';

const VERSE = ['저기 크고 넓은 바다가 있고 그 속에 동물 곧 대소 생물이 무수하니이다', '시편 104편 25절'];
const minSec = (s) => { s = Math.max(0, Math.round(s)); return s < 60 ? `${s}초` : `${Math.floor(s / 60)}분${s % 60 ? ` ${s % 60}초` : ''}`; };

export function createTurtleUI({ rpc, getToken, onSessionLost, openSheet, enabled = () => true, swim, ensureOpen = async () => true, beforeSwim = () => {}, ownsTurtle = () => false, turtleName = () => '', openShopPets = () => {}, onFound = () => {} }) {
  let data = null, body = null, view = null, busy = false, loading = null, pendingTrash = 0;
  async function load() {
    if (!enabled() || !getToken()) return null;
    if (loading) return loading;
    loading = (async () => {
      try { data = await rpc('kids_sea', { p_token: getToken() }); } catch (e) { if (e.code === 'SESSION') onSessionLost(); else throw e; } finally { loading = null; }
    })();
    return loading;
  }
  async function show(title, draw) {
    view = draw;
    body = h('div', { class: 'talk sea bank' }, h('p', { class: 'fb-empty' }, '바닷가로 가는 중…'));
    openSheet(title, body, 'bank-sheet');
    try { await load(); } catch (e) { body.replaceChildren(h('p', { class: 'fb-empty' }, message(e))); return; }
    if (!data) { body.replaceChildren(h('p', { class: 'fb-empty' }, '바다거북 나루가 아직 열리지 않았어요.')); return; }
    if (!modal.isOpen || !body.isConnected) return;
    if (firstVisit('turtle')) {
      body.replaceChildren(guideCard('turtle'), h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => redraw() }, '알겠어요')));
      return;
    }
    redraw();
  }
  let shown = null;
  function redraw() {
    if (!body || !body.isConnected || !view) return;
    body.replaceChildren(...view().filter(Boolean));
    if (shown !== view) { shown = view; const sc = document.getElementById('modalBody'); if (sc) sc.scrollTop = 0; }
  }
  const close = () => modal.close();
  const seen = () => new Set((data && data.seen) || []);
  const turtleWord = () => turtleName() || PET_ITEMS.pet_turtle.name;

  function dexSec() {
    const s = seen();
    return h('section', { class: 'bank-sec' }, h('h3', {}, `📖 바다 친구 도감 ${s.size}/${SEA_IDS.length}`),
      h('div', { class: 'tw-dex' }, SEA_IDS.map((k) => {
        const K = SEA_KINDS[k], got = s.has(k);
        return h('div', { class: 'tw-card' + (got ? ' got' : '') }, h('span', { class: 'tw-ic', 'aria-hidden': 'true' }, got ? K.icon : '❔'),
          h('b', {}, got ? K.name : '아직 못 만났어요'), h('p', {}, got ? K.fact : K.deep ? '바닷속 깊이 잠수해서 찾아봐요.' : '물 위를 헤엄치며 찾아봐요.'));
      })));
  }
  function cleanSec() {
    const d = data || {};
    return h('section', { class: 'bank-sec' }, h('h3', {}, '🗑️ 바다 쓰레기 줍기'),
      h('ul', { class: 'fd-facts' },
        h('li', {}, `내가 주운 쓰레기 모두 ${d.mine || 0}개 (오늘 ${d.today || 0}개. 하루에 ${TRASH.dayCap}개까지 셈해요)`),
        h('li', {}, `우리 마을 친구들이 이번 주에 주운 쓰레기 ${d.week || 0}개, 지금까지 모두 ${d.all || 0}개`)),
      h('p', { class: 'note' }, '바다거북은 떠다니는 비닐봉지를 좋아하는 먹이인 해파리로 알고 먹기도 하고, 페트병 같은 딱딱한 플라스틱도 먹이로 알고 삼키기도 해요. 그래서 바다에 쓰레기를 버리지 않고 줍는 일이 바다 친구들을 지켜요.'));
  }
  function learnSec() {
    return h('section', { class: 'bank-sec' }, h('h3', {}, '배워요'),
      h('p', {}, '푸른바다거북은 몸속 지방이 초록빛이라 이런 이름이 붙었어요. 다 자라면 주로 바닷말과 잘피를 먹어요. 파충류라서 물 위로 올라와 숨을 쉬는데, 쉴 때는 4~7시간까지 숨을 참을 수 있어요. 암컷은 알을 낳을 때 보통 자기가 태어난 곳 가까운 바닷가로 돌아와요.'),
      h('p', {}, '바다거북은 나라끼리 사고파는 것을 막는 보호 동물이에요. 우리나라 바다에 사는 바다거북 다섯 종(붉은바다거북, 푸른바다거북, 매부리바다거북, 장수거북, 올리브바다거북)은 해양보호생물이라 잡거나 사고팔면 안 돼요. 우리 마을 거북은 놀이 속 친구예요.'),
      h('blockquote', { class: 'tithe-verse small' }, h('p', {}, `"${VERSE[0]}"`), h('cite', {}, VERSE[1])));
  }
  function mainView() {
    const own = ownsTurtle(), d = data || {};
    const out = [];
    if (own) {
      out.push(h('section', { class: 'bank-sec tw-go' },
        h('p', { class: 'result-big' }, `🐢 ${josa(turtleWord(), '이', '가')} 바다에서 기다려요`),
        h('p', {}, '등에 타고 마을 둘레 바다를 마음껏 헤엄쳐요. 잠수하면 바닷속 친구들을 만나요. 사람은 물속에서 숨을 쉴 수 없어서 바닷속에서는 숨 막대가 줄어들고, 물 위로 올라오면 다시 차요.'),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => go() }, '🌊 바다로 가기')),
        h('p', { class: 'note' }, '조종간(화살표 자판)을 옆으로 끌면 돌고, 아래로 끌면 잠수, 위로 끌면 떠올라요. 오른쪽 거북 단추(W나 Shift 자판)를 누르고 있으면 빨리 헤엄쳐요. 바다 쓰레기는 가까이 가면 저절로 주워요.')));
    } else {
      out.push(h('section', { class: 'bank-sec tw-go' },
        h('p', { class: 'result-big' }, '🐢 바다거북 친구가 있으면 바다를 헤엄칠 수 있어요'),
        h('p', {}, `열매 상점 '특별한 친구' 칸에서 푸른바다거북을 데려와요(열매 ${PET_ITEMS.pet_turtle.price}개). 거북 등에 타고 마을 둘레 바다를 헤엄치며 바닷속 친구들을 만나요.`),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-soft', type: 'button', onclick: () => { close(); openShopPets(); } }, '🛒 열매 상점 동물 칸 보기'))));
    }
    out.push(dexSec(), cleanSec(), learnSec());
    if (d.swims) out.push(h('p', { class: 'note' }, `지금까지 바다에 ${d.swims}번 나갔어요.`));
    out.push(h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: close }, '닫기')));
    return out;
  }
  async function go() {
    const S = swim();
    if (busy || !S || S.swimming) return;
    if (!ownsTurtle()) { toast('푸른바다거북이 있어야 바다를 헤엄칠 수 있어요.', 2600); return; }
    if (!(await ensureOpen())) return;
    close();
    beforeSwim();
    S.start({
      name: turtleName(), had: (data && data.seen) || [],
      onSee: (k) => onFound(k),
      onEnd: (res) => back(res),
    });
  }
  async function back(res) {
    let fresh = [], err = null;
    busy = true;
    try {
      const r = await rpc('kids_sea_log', { p_token: getToken(), p_seen: res.fresh || [], p_trash: Math.min(TRASH.dayCap, res.trash || 0), p_secs: Math.min(7200, res.time || 0) });
      data = r;
      fresh = r.new || [];
      pendingTrash = r.counted != null ? r.counted : res.trash;
    } catch (e) {
      if (e.code === 'SESSION') { busy = false; onSessionLost(); return; }
      err = message(e);
    } finally { busy = false; }
    if (fresh.length) { confetti(); sfx.success(); }
    body = h('div', { class: 'talk sea bank' });
    view = () => [
      h('p', { class: 'result-big' }, '🐢 바다에서 돌아왔어요'),
      h('ul', { class: 'fd-facts' },
        h('li', {}, `헤엄친 시간 ${minSec(res.time || 0)}`),
        h('li', {}, `가장 깊이 ${res.maxDepth || 0}m`),
        h('li', {}, `주운 바다 쓰레기 ${res.trash || 0}개${pendingTrash < (res.trash || 0) ? ` (오늘 셈한 것은 ${pendingTrash}개)` : ''}`)),
      fresh.length ? h('section', { class: 'bank-sec' }, h('h3', {}, '도감에 새로 남긴 바다 친구'),
        h('div', { class: 'tw-dex' }, fresh.map((k) => h('div', { class: 'tw-card got' }, h('span', { class: 'tw-ic', 'aria-hidden': 'true' }, SEA_KINDS[k].icon), h('b', {}, SEA_KINDS[k].name), h('p', {}, SEA_KINDS[k].fact))))) : null,
      err ? h('p', { class: 'bank-warn' }, `기록을 남기지 못했어요: ${err}`) : null,
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-soft', type: 'button', onclick: () => { view = mainView; shown = null; redraw(); } }, '도감 보기'),
        h('button', { class: 'btn btn-go', type: 'button', onclick: close }, '닫기')),
    ];
    openSheet('🐢 바다거북 나루', body, 'bank-sheet');
    shown = null;
    redraw();
  }
  function onDoor(id) {
    if (id === 'turtle_beach') { show('🐢 바다거북 나루', mainView); return true; }
    return false;
  }
  return { load, onDoor, open: () => show('🐢 바다거북 나루', mainView), go, get data() { return data; } };
}
