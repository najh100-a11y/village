// 진숲 어린이 마을 — 무역 항구: 다른 마을 배 주문, 오늘 시세 (2026-12-08)
// 규칙과 숫자는 모두 서버(sql/2026-12-08-farm-trade.sql)가 정하고 셈한다. 화면은 서버가 돌려준 것을 보여 주기만 한다.
// 배 주문: 날마다 다른 마을 배 네 척이 주문을 낸다(넷째 배는 빵, 2026-12-08). 마을 친구들이 함께 채우고, 보낼 때마다 처음 값으로 열매를 받는다.
//          다 채우면 보낸 친구 모두가 보너스 열매를 받는다. 받은 열매는 하루 팔기 한도에 들어간다(보너스는 따로).
// 오늘 시세: 그날 마을에서 많이 팔린 것은 열매 1개에 더 많이 내야 한다. 다음 날이면 처음 값으로 돌아간다.
import { h, modal, toast, confetti, josa } from './ui.js';
import { sfx } from './sound.js';
import { message } from './api.js';
import { guideCard, firstVisit } from './social.js';
import { HARVEST, CROP_IDS } from './homeitems.js';
import { objThumb, buildCrop } from './home.js';

// 다른 마을이 주문을 내는 까닭 (지어낸 이웃 마을 이야기)
const STORY = {
  carrot: '당근 케이크를 굽는대요', tomato: '토마토 수프를 끓인대요', cabbage: '김장을 한대요', strawberry: '딸기잼을 만든대요',
  potato: '감자전 잔치를 한대요', corn: '옥수수를 쪄서 나눠 먹는대요', pumpkin: '호박죽을 쑨대요', watermelon: '수박 화채를 만든대요',
  rice: '떡을 만들어 이웃과 나눈대요', wheat: '마을 빵집에서 빵을 굽는대요',
  sunflower: '마을 길을 해바라기로 꾸민대요', tulip: '꽃 장식을 한대요', rose: '결혼식 꽃다발을 만든대요', mum: '국화 전시회를 연대요',
  cosmos: '코스모스 꽃길을 만든대요', hydrangea: '마을 회관을 꽃으로 꾸민대요', lavender: '향긋한 라벤더 주머니를 만든대요',
  lily: '교회 꽃꽂이를 한대요', daisy: '꽃반지 만들기 대회를 연대요', carnation: '어르신들께 드릴 꽃을 준비한대요',
  bread: '마을 사람들과 아침을 함께 먹는대요',
};
// 빵(2026-12-08 진숲 빵집)은 작물이 아니라 넷째 배가 주문한다. 그림은 그림 글자로
export const cropIcon = (id, cls = 'trade-ic') => (id === 'bread' ? h('span', { class: cls + ' emoji', 'aria-hidden': 'true' }, '🍞')
  : h('img', { class: cls, alt: '', 'aria-hidden': 'true', src: objThumb(`crop_${id}`, () => buildCrop(id), [0.1, 0.7, 1]) || '' }));
const unitOf = (id) => (id === 'bread' ? '개' : (HARVEST[id] || {}).unit || '개');
const nameOf = (id) => (id === 'bread' ? '빵' : (HARVEST[id] || {}).name || id);

export function createTrade({ rpc, getToken, onFruits, onCrops, onSessionLost, openSheet, onDone = () => {} }) {
  let data = null, busy = false, body = null, tab = 'orders';
  const want = {}; // 주문마다 보낼 묶음 수

  async function load() {
    const r = await rpc('kids_trade', { p_token: getToken() });
    data = r;
    if (Number.isInteger(r.fruits)) onFruits(r.fruits);
    if (r.crops) onCrops(r.crops);
    return r;
  }
  async function open(which = null) {
    if (which) tab = which;
    body = h('div', { class: 'talk trade' }, h('p', { class: 'fb-empty' }, '항구로 가는 중…'));
    openSheet('⚓ 무역 항구', body, 'bank-sheet');
    try { await load(); } catch (e) {
      if (e.code === 'SESSION') { modal.close(); onSessionLost(); return; }
      body.replaceChildren(h('p', { class: 'fb-empty' }, message(e)));
      return;
    }
    if (!modal.isOpen) return;
    if (firstVisit('trade')) {
      body.replaceChildren(guideCard('trade'), h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => draw() }, '알겠어요')));
      return;
    }
    draw();
  }
  // 오늘 받을 수 있는 열매가 몇 개 남았는지
  const capLeft = () => Math.max(0, (data.cap || 0) - (data.today || 0));

  function draw() {
    if (!body || !data || !body.isConnected) return;
    const tabs = h('div', { class: 'trade-tabs', role: 'tablist' },
      [['orders', '🚢 배 주문'], ['market', '📈 오늘 시세']].map(([id, label]) => h('button', {
        type: 'button', role: 'tab', class: tab === id ? 'on' : '', 'aria-selected': String(tab === id), onclick: () => { tab = id; draw(); },
      }, label)));
    const top = h('div', { class: 'bank-top' },
      h('span', { class: 'pill' }, `🍎 가진 열매 ${data.fruits}개`),
      h('span', { class: 'pill' }, data.cap > 0 ? `오늘 팔아서 받은 열매 ${data.today}/${data.cap}개` : '지금은 팔기를 쉬어요'));
    body.replaceChildren(top, tabs, ...(tab === 'market' ? marketView() : ordersView()));
  }

  // ---------- 배 주문 ----------
  function ordersView() {
    const out = [];
    const orders = data.orders || [];
    if (!orders.length) out.push(h('p', { class: 'fb-empty' }, '오늘은 아직 배가 오지 않았어요.'));
    for (const o of orders) out.push(orderCard(o));
    out.push(h('p', { class: 'note' }, `주문은 날마다 바뀌어요. 보낼 때마다 처음 값으로 열매를 받고, 다 채우면 함께 보낸 친구 모두가 열매를 더 받아요. 지금까지 마을이 함께 채운 주문 ${data.filled || 0}개!`));
    return out;
  }
  function orderCard(o) {
    const have = (o.item === 'bread' ? (data.foods || {}).bread : (data.crops || {})[o.item]) || 0, u = unitOf(o.item), nm = nameOf(o.item);
    const leftN = Math.max(0, o.need - o.got), leftB = Math.ceil(leftN / o.size);
    const pay = Math.max(1, o.price || 1); // 묶음 하나에 주는 열매 (2026-12-09: 빵 배는 빵집 값보다 1개 더)
    const maxB = Math.min(Math.floor(have / o.size), leftB, Math.floor(capLeft() / pay), 30);
    if (!want[o.id] || want[o.id] > maxB) want[o.id] = Math.max(1, Math.min(maxB, 1));
    const pct = Math.min(100, Math.round((o.got / o.need) * 100));
    const num = h('b', { class: 'share-n' }, String(want[o.id]));
    const step = (d) => { want[o.id] = Math.max(1, Math.min(maxB, want[o.id] + d)); num.textContent = String(want[o.id]); sendBtn.textContent = sendText(); };
    const sendText = () => `${want[o.id] * o.size}${u} 보내기 (열매 ${want[o.id] * pay}개)`;
    const sendBtn = h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => give(o, want[o.id]) }, sendText());
    let act;
    if (o.done) act = h('p', { class: 'bank-good' }, o.paid ? `다 채웠어요! 함께 보낸 친구들과 보너스 열매 ${o.bonus}개를 받았어요. 🎉` : '마을 친구들이 다 채웠어요! 배가 떠날 준비를 해요. ⛵');
    else if (data.cap <= 0) act = h('p', { class: 'note' }, '지금은 선생님이 팔기를 쉬게 했어요.');
    else if (capLeft() < pay) act = h('p', { class: 'note' }, capLeft() ? `오늘 팔아서 받을 수 있는 열매가 ${capLeft()}개 남아서 ${nm} 하나(열매 ${pay}개)는 내일 보내요.` : '오늘 팔아서 받을 수 있는 열매를 다 받았어요. 내일 또 보내요!');
    else if (maxB < 1) act = h('p', { class: 'note' }, have ? `${nm} ${o.size}${u}를 모으면 보낼 수 있어요 (지금 ${have}${u}).`
      : o.item === 'bread' ? '빵이 없어요. 들판의 밀을 진숲 방앗간에서 빻아 진숲 빵집에서 구워요(밀가루 한 봉지에 빵 2개).' : `수확 바구니에 ${josa(nm, '이', '가')} 없어요. 밭에서 길러 거둬 봐요.`);
    else act = h('div', { class: 'acts' },
      h('div', { class: 'stepper' },
        h('button', { class: 'btn btn-plain btn-small', type: 'button', 'aria-label': '하나 빼기', onclick: () => step(-1) }, '−'), num,
        h('button', { class: 'btn btn-plain btn-small', type: 'button', 'aria-label': '하나 더', onclick: () => step(1) }, '+')),
      sendBtn);
    const helpers = Array.isArray(o.helpers) ? o.helpers : [];
    return h('section', { class: 'bank-sec trade-order' + (o.done ? ' done' : '') },
      h('div', { class: 'trade-head' }, cropIcon(o.item),
        h('div', {}, h('h3', {}, `${o.town}의 배`), h('p', { class: 'note' }, `${STORY[o.item] || '잔치를 한대요'}. ${nm} ${o.need}${u}가 필요해요.`))),
      h('div', { class: 'trade-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(o.need), 'aria-valuenow': String(o.got) },
        h('span', { style: `width:${pct}%` }), h('b', {}, `${o.got} / ${o.need}${u}`)),
      h('p', { class: 'note' }, `${pay > 1 ? `${nm} ${o.size}${u}에 열매 ${pay}개` : `${o.size}${u}마다 열매 1개`} · 다 채우면 함께 보낸 친구 모두 열매 ${o.bonus}개 더${o.mine ? ` · 내가 보낸 ${o.mine}${u}` : ''}`),
      helpers.length ? h('p', { class: 'trade-helpers' }, `함께 채운 친구: ${helpers.slice(0, 12).join(', ')}${helpers.length > 12 ? ` 외 ${helpers.length - 12}명` : ''}`) : null,
      act);
  }
  async function give(o, k) {
    if (busy) return;
    busy = true;
    try {
      const r = await rpc('kids_trade_give', { p_token: getToken(), p_order: o.id, p_bundles: k });
      data = r;
      if (Number.isInteger(r.fruits)) onFruits(r.fruits);
      if (r.crops) onCrops(r.crops);
      sfx.success();
      if (r.done) {
        confetti();
        sfx.fruit && setTimeout(() => sfx.fruit(), 400);
        toast(`${o.town}의 주문을 다 채웠어요! 함께 보낸 친구 모두 열매 ${r.bonus}개를 더 받아요. 🎉`, 4600);
        onDone(o, r);
      } else toast(`${nameOf(r.item)} ${r.gave}${unitOf(r.item)}를 배에 실었어요. 열매 ${r.got}개를 받았어요!`, 3000);
    } catch (e) {
      if (e.code === 'SESSION') { modal.close(); onSessionLost(); return; }
      toast(message(e), 3200);
      try { await load(); } catch (e2) { /* 그대로 */ }
    } finally { busy = false; draw(); }
  }

  // ---------- 오늘 시세 ----------
  function marketView() {
    const mk = data.market || {}, crops = data.crops || {};
    const rows = CROP_IDS.filter((id) => mk[id]).map((id) => {
      const m = mk[id], u = unitOf(id), have = crops[id] || 0;
      const down = m.now > m.base;
      const can = Math.min(Math.floor(have / m.now), capLeft(), 30);
      return h('div', { class: 'shop-item sell trade-row' + (down ? ' down' : '') }, cropIcon(id),
        h('div', {}, h('b', {}, nameOf(id)),
          h('p', {}, `${m.now}${u}에 열매 1개${down ? ` (처음 ${m.base}${u}) ↓` : ''} · 오늘 마을에서 ${m.sold}${u} 팔림`),
          have ? h('p', { class: 'note' }, `수확 바구니에 ${have}${u}`) : null),
        have ? h('div', { class: 'acts' },
          h('button', { class: 'btn btn-go btn-small', type: 'button', disabled: have < m.now || capLeft() < 1, onclick: () => sell(id, 1, m.now) }, `${m.now}${u} 팔기`),
          can > 1 ? h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => sell(id, can, m.now) }, `${can * m.now}${u} 팔기 (열매 ${can}개)`) : null) : null);
    });
    return [
      h('p', { class: 'note' }, '같은 것을 그날 마을에서 많이 팔수록 값이 내려가요(열매 1개에 더 많이 내야 해요). 사려는 사람은 그대로인데 팔려는 것이 많아지기 때문이에요. 다음 날이면 처음 값으로 돌아가요.'),
      h('p', { class: 'note' }, '값이 내려간 것은 배 주문에 보내면 처음 값을 받아요.'),
      h('div', { class: 'shop-list' }, rows),
    ];
  }
  async function sell(id, k, size) {
    if (busy) return;
    busy = true;
    try {
      const r = await rpc('kids_market_sell', { p_token: getToken(), p_item: id, p_bundles: k, p_size: size });
      if (Number.isInteger(r.fruits)) onFruits(r.fruits);
      sfx.success();
      toast(`${nameOf(id)} ${k * size}${unitOf(id)}를 팔고 열매 ${k}개를 받았어요!`, 2800);
      await load();
    } catch (e) {
      if (e.code === 'SESSION') { modal.close(); onSessionLost(); return; }
      toast(message(e), 3200);
      try { await load(); } catch (e2) { /* 그대로 */ }
    } finally { busy = false; draw(); }
  }

  return { open, get data() { return data; } };
}
