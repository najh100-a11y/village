// 진숲 어린이 마을 — 청지기 헌금: 십일조와 하나님 나라의 일 (2026-12-08)
// 이번 주(일요일부터) 내가 번 열매의 10분의 1을 단추 하나로 드린다. 지난주 몫이 남아 있으면 함께 드린다.
// 숫자와 규칙은 모두 서버(sql/2026-12-08-tithe.sql)가 정하고 셈한다. 누가 얼마를 드렸는지는 친구들에게 보이지 않는다.
// 드리면 따뜻한 빛이 나를 감싸고 마을로 퍼진다(나에게만 보인다): 하나님은 언제나 우리 모두를 돌보신다는 것을 보여 준다.
import { h, modal, toast } from './ui.js';
import { sfx } from './sound.js';
import { message } from './api.js';
import { guideCard, firstVisit } from './social.js';
import { KINGDOM, GROUPS, INTRO, churchCard, weekFocus, OFFER_VERSES } from './kingdom.js';

const dayText = (iso) => { const [, m, d] = String(iso).split('-').map(Number); return m ? `${m}월 ${d}일` : ''; };
const verseBox = ([ref, text], cls = '') => h('blockquote', { class: 'tithe-verse ' + cls }, h('p', {}, `"${text}"`), h('cite', {}, ref));

// 하나님 나라의 일 카드 하나 (그림, 하는 일, 확인한 숫자와 출처, 말씀, 기도, 공식 누리집)
export function kingdomCard(k, big = false) {
  const art = h('div', { class: 'kg-art', 'aria-hidden': 'true' });
  art.innerHTML = k.art;
  return h('article', { class: 'kg-card' + (big ? ' big' : '') }, art,
    h('div', { class: 'kg-body' },
      k.church ? h('span', { class: 'kg-church' }, '우리 교회가 함께하는 사역') : null,
      h('h4', {}, k.title),
      h('p', {}, k.text),
      k.fact ? h('p', { class: 'kg-fact' }, k.fact, k.src ? h('small', {}, ` (${k.src})`) : null) : null,
      k.verse ? verseBox(k.verse, 'small') : null,
      h('p', { class: 'kg-pray' }, `🙏 ${k.pray}`),
      k.links.length ? h('p', { class: 'kg-links' }, '사진과 영상은 어른과 함께 보아요: ', ...k.links.map(([name, url], i) => [i ? ' · ' : '',
        h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, name)]).flat()) : null));
}

export function createTithe({ rpc, getToken, onFruits, onSessionLost, openSheet, onBless = () => {} }) {
  let data = null, busy = false, body = null, church = [];

  async function open() {
    body = h('div', { class: 'talk tithe' }, h('p', { class: 'fb-empty' }, '헌금함 앞에 서는 중…'));
    openSheet('💝 감사 헌금함', body, 'bank-sheet');
    try {
      const [t, c] = await Promise.all([rpc('kids_tithe', { p_token: getToken() }), rpc('kids_kingdom', { p_token: getToken() }).catch(() => [])]);
      data = t;
      church = (Array.isArray(c) ? c : []).map(churchCard);
    } catch (e) {
      if (e.code === 'SESSION') { modal.close(); onSessionLost(); return; }
      body.replaceChildren(h('p', { class: 'fb-empty' }, message(e)));
      return;
    }
    if (!modal.isOpen) return;
    if (Number.isInteger(data.fruits)) onFruits(data.fruits);
    if (firstVisit('tithe')) {
      body.replaceChildren(guideCard('tithe'), h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => draw() }, '알겠어요')));
      return;
    }
    draw();
  }

  function draw() {
    if (!body || !data || !body.isConnected) return;
    const c = data.cur || {}, p = data.prev || {}, can = data.can || 0, give = Math.min(can, data.fruits || 0);
    const sec = h('section', { class: 'bank-sec tithe-sec' }, h('h3', {}, '이번 주 십일조'),
      h('p', {}, `이번 주(${dayText(data.week)} 주일부터) 번 열매 ${c.earned || 0}개 · 십분의 일 ${c.tithe || 0}개${c.given ? ` · 드림 ${c.given}개` : ''}`),
      p.left > 0 ? h('p', { class: 'note' }, `지난주에 번 열매 ${p.earned}개의 십일조 가운데 ${p.left}개가 남아 있어요. 함께 드릴 수 있어요.`) : null);
    if (can > 0) {
      sec.append(h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', disabled: give < 1, onclick: () => giveNow() }, `💝 십일조 드리기 (열매 ${give}개)`)));
      if (give < can) sec.append(h('p', { class: 'note' }, `드릴 십일조는 ${can}개인데 지금 가진 열매는 ${data.fruits || 0}개예요. 가진 만큼 드려요. 열매를 받으면 먼저 십일조를 떼어 두면 좋아요.`));
    } else if ((c.earned || 0) < 10 && !c.given) {
      sec.append(h('p', { class: 'note' }, `열매를 10개 벌 때마다 1개를 드릴 수 있어요. 이번 주에 번 열매가 ${c.earned || 0}개예요.`));
    } else {
      sec.append(h('p', { class: 'bank-good' }, '이번 주 십일조를 드렸어요. 하나님께서 기뻐하세요!'));
    }
    sec.append(h('p', { class: 'note' }, '번 열매는 말씀 활동, 팔기, 항구 주문, 놀이에서 받은 열매예요. 은행에서 꺼낸 열매와 친구가 준 선물은 빼요.'));
    const all = [...KINGDOM, ...church];
    const focus = weekFocus(data.week, all);
    const byId = Object.fromEntries(all.map((k) => [k.id, k]));
    const groups = GROUPS.map((g) => {
      const list = [...g.ids.map((id) => byId[id]), ...(g.church ? church : [])].filter((k) => k && k.id !== focus.id);
      return h('details', { class: 'kg-more' }, h('summary', {}, `${g.icon} ${g.title} (${list.length})`), h('div', { class: 'kg-list' }, list.map((k) => kingdomCard(k))));
    });
    body.replaceChildren(
      verseBox(OFFER_VERSES.all),
      sec,
      h('div', { class: 'bank-top' },
        h('span', { class: 'pill' }, `🍎 가진 열매 ${data.fruits}개`),
        h('span', { class: 'pill' }, `이번 주 마을이 함께 드린 열매 ${data.village || 0}개`),
        h('span', { class: 'pill' }, `내가 지금까지 드린 열매 ${data.mine || 0}개`)),
      h('p', { class: 'note' }, '누가 얼마를 드렸는지는 친구들에게 보이지 않아요. 하나님은 다 아세요.'),
      verseBox(OFFER_VERSES.joy, 'small'),
      h('section', { class: 'bank-sec kg-board' }, h('h3', {}, '하나님 나라의 일'),
        h('p', {}, INTRO.text), verseBox(INTRO.verse, 'small'),
        h('h4', { class: 'kg-sub' }, '이번 주 함께 기도할 일'), kingdomCard(focus, true),
        h('h4', { class: 'kg-sub' }, '세 갈래로 더 보기'), ...groups),
      h('p', { class: 'note tithe-honest' }, '마을 열매는 진짜 돈이 아니라서 이 단체들에 보내지지는 않아요. 마을에서 드리는 십일조는 모든 것을 주신 하나님께 감사하며 드리는 연습이고, 하나님 나라의 일을 알고 함께 기도해요. 진짜 헌금은 교회에서 드려요.'));
  }

  async function giveNow() {
    if (busy) return;
    busy = true;
    try {
      const r = await rpc('kids_tithe_give', { p_token: getToken() });
      data = r;
      if (Number.isInteger(r.fruits)) onFruits(r.fruits);
      sfx.success();
      modal.close();
      onBless(r.gave);
      setTimeout(() => toast(`💝 열매 ${r.gave}개를 하나님께 드렸어요. 하나님은 언제나 우리 모두를 돌보세요. 드림은 그 사랑에 감사하는 우리의 대답이에요.`, 6500), 600);
    } catch (e) {
      if (e.code === 'SESSION') { modal.close(); onSessionLost(); return; }
      toast(message(e), 3200);
      try { data = await rpc('kids_tithe', { p_token: getToken() }); } catch (e2) { /* 그대로 */ }
      draw();
    } finally { busy = false; }
  }

  return { open, get data() { return data; } };
}
