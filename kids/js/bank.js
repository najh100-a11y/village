// 진숲 어린이 마을 — 열매 은행: 보통 예금, 적금, 나눔 통장 (2026-12-06)
// 규칙과 숫자는 모두 서버(sql/2026-12-06-bank.sql)가 정하고 셈한다. 화면은 서버가 돌려준 것을 보여 주기만 한다.
import { h, modal, toast, confetti, josa } from './ui.js';
import { sfx } from './sound.js';
import { message } from './api.js';
import { guideCard, firstVisit } from './social.js';
import { createStocks } from './stocks.js';

// 나눔 통장 목표 (서버 kids__nanum_goal의 차례와 같다)
export const NANUM_GOALS = {
  fountain: { name: '나눔 분수', icon: '⛲', text: '열매 상점과 열매 은행 사이 작은 마당에 물이 솟는 분수가 생겨요.', done: '열매 은행 옆에 나눔 분수가 생겼어요!' },
  belltower: { name: '나눔 종탑', icon: '🔔', text: '광장 북쪽, 내 집 앞 잔디밭에 종탑이 생겨요. 줄을 당기면 마을에 있는 친구 모두에게 종소리가 들려요.', done: '광장 북쪽에 나눔 종탑이 생겼어요! 줄을 당겨 봐요.' },
};
const AMOUNTS = [1, 5, 10, 20, 50];
const SV_CHOICES = [5, 10, 20, 30];
const GIVE = [1, 5, 10];
const LOG_TEXT = {
  in: ['🏦', '은행에 넣었어요', -1], out: ['🍎', '은행에서 뺐어요', 1], interest: ['✨', '이자를 받았어요', 0],
  sv_pay: ['📅', '적금에 넣었어요', -1], sv_done: ['🎉', '적금을 찾았어요', 1], sv_break: ['📅', '적금을 깼어요', 1], nanum: ['💝', '나눔 통장에 나눴어요', -1],
};
const day = (at) => { const d = new Date(at); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
const svGet = (s) => s.weekly * s.weeks + Math.round((s.weekly * s.weeks * s.bonus_pct) / 100);

export function createBank({ rpc, getToken, onFruits, onSessionLost, onReached = () => {}, onGive = () => {}, openSheet, hasStocks = () => false, demo = false }) {
  let data = null, busy = false, amt = 5, body = null, breaking = false, tab = 'bank';
  // 주식 창구 (2026-12-09): 은행 창 안의 두 번째 칸
  const stocks = createStocks({
    rpc, getToken, onSessionLost, demo,
    onFruits: (f) => { onFruits(f); if (data) data.fruits = f; },
    redraw: () => { if (modal.isOpen && body && body.isConnected) draw(); },
    guide: () => { body.replaceChildren(guideCard('stocks'), h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => draw() }, '알겠어요'))); },
  });

  async function call(fn, args = {}) {
    if (busy) return null;
    busy = true;
    try {
      const r = await rpc(fn, { p_token: getToken(), ...args });
      data = r;
      if (Number.isInteger(r.fruits)) onFruits(r.fruits);
      return r;
    } catch (e) {
      if (e.code === 'SESSION') { onSessionLost(); return null; }
      toast(message(e), 3200);
      return null;
    } finally { busy = false; draw(); }
  }

  async function open(focus = null) {
    breaking = false;
    tab = focus === 'stocks' && hasStocks() ? 'stocks' : 'bank';
    stocks.reset();
    if (tab === 'stocks') stocks.load();
    body = h('div', { class: 'talk bank' }, h('p', { class: 'fb-empty' }, '은행 문을 여는 중…'));
    openSheet('열매 은행', body, 'bank-sheet');
    try { data = await rpc('kids_bank', { p_token: getToken() }); } catch (e) {
      if (e.code === 'SESSION') { modal.close(); onSessionLost(); return; }
      body.replaceChildren(h('p', { class: 'fb-empty' }, message(e)));
      return;
    }
    if (!modal.isOpen) return;
    onFruits(data.fruits);
    if (tab === 'stocks') { if (firstVisit('stocks')) { body.replaceChildren(guideCard('stocks'), h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => draw() }, '알겠어요'))); return; } draw(); return; }
    if (firstVisit('bank')) { showGuide(() => { draw(focus); newInterest(); }); return; }
    draw(focus);
    newInterest();
  }

  // 지난번에 은행에 온 뒤 붙은 이자를 알려 준다 (기기마다 한 번)
  function newInterest() {
    const it = (data.log || []).find((l) => l.kind === 'interest');
    if (!it) return;
    let seen = '';
    try { seen = localStorage.getItem('kv.bank.interest') || ''; localStorage.setItem('kv.bank.interest', it.at); } catch (e) { /* 저장이 안 되면 그냥 넘어간다 */ }
    if (seen >= it.at) return;
    sfx.fruit();
    confetti();
    toast(`✨ 이자 ${it.n}개가 붙었어요! 맡겨 둔 열매가 늘었어요.`, 3600);
  }

  function showGuide(back) {
    body.replaceChildren(guideCard('bank'),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: back }, '알겠어요')));
  }

  function amounts(max, pick) {
    return h('div', { class: 'amts', role: 'group', 'aria-label': '열매 수' }, AMOUNTS.map((n) => h('button', {
      class: n === amt ? 'on' : '', type: 'button', 'aria-pressed': String(n === amt), onclick: () => { amt = n; pick(); },
    }, String(n))));
  }

  function tabs() {
    if (!hasStocks()) return null;
    return h('div', { class: 'trade-tabs bank-tabs', role: 'tablist' }, [['bank', '🏦 은행'], ['stocks', '📈 주식 창구']].map(([id, t]) => h('button', {
      type: 'button', role: 'tab', class: tab === id ? 'on' : '', 'aria-selected': String(tab === id),
      onclick: () => {
        if (tab === id) { if (id === 'stocks') { stocks.reset(); draw(); } return; }
        tab = id;
        if (id === 'stocks') { stocks.reset(); stocks.load(); if (firstVisit('stocks')) { body.replaceChildren(guideCard('stocks'), h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => draw() }, '알겠어요'))); return; } }
        draw();
        const b = document.getElementById('modalBody'); if (b) b.scrollTop = 0;
      },
    }, t)));
  }

  function draw(focus) {
    if (!body || !data) return;
    const tb = tabs();
    if (tab === 'stocks' && tb) { body.replaceChildren(tb, ...stocks.view()); return; }
    const c = data.conf || {}, sv = data.savings, nn = data.nanum || {};
    const secs = [];
    secs.push(h('div', { class: 'bank-top' },
      h('span', { class: 'pill' }, `🍎 가진 열매 ${data.fruits}개`),
      h('span', { class: 'pill' }, `🏦 은행에 ${data.balance}개`),
      sv ? h('span', { class: 'pill' }, `📅 적금 ${sv.total}개`) : null));

    // 보통 예금
    const dep = h('section', { class: 'bank-sec' }, h('h3', {}, '🏦 보통 예금'), h('p', { class: 'big-n' }, `${data.balance}개`));
    if (c.rate > 0) {
      // 2026-12-09: 이율대로 (상한 없음). 1개가 안 되는 이자는 모아 두었다가 1개가 되면 붙는다
      dep.append(h('p', { class: 'note' }, `한 주 내내 맡겨 둔 열매에 매주 일요일 이자가 붙어요. 이자율은 한 주에 ${c.rate}%예요(1년이 아니라 한 주 이자율이에요). 많이 맡길수록 이자도 그만큼 많아요. 1개가 안 되는 이자는 모아 두었다가 1개가 되면 붙어요.`));
      const carry = Number(data.carry) || 0;
      if (data.next_interest > 0) dep.append(h('p', { class: 'bank-good' }, `이대로 두면 다음 일요일에 이자 ${data.next_interest}개가 붙어요.`));
      else if (data.balance > 0 && !data.low) dep.append(h('p', { class: 'note' }, '이번 주에 넣은 열매는 한 주를 꼬박 맡겨 두면 그다음 일요일부터 이자가 붙어요.'));
      else if (data.balance > 0) dep.append(h('p', { class: 'note' }, `다음 일요일 이자는 ${data.next_exact}개라 아직 1개가 안 돼요. 모아 두었다가 1개가 되면 붙어요.`));
      if (carry > 0) dep.append(h('p', { class: 'note' }, `모아 둔 이자 ${carry}개 (1개가 되면 붙어요)`));
    } else dep.append(h('p', { class: 'note' }, '지금은 선생님이 이자를 쉬게 해 두었어요. 열매를 안전하게 맡겨 둘 수는 있어요.'));
    if (data.earned > 0) dep.append(h('p', { class: 'note' }, `지금까지 받은 이자 ${data.earned}개`));
    dep.append(amounts(0, draw),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-go btn-small', type: 'button', disabled: busy || data.fruits < amt, onclick: () => call('kids_bank_in', { p_n: amt }).then((r) => r && (sfx.pop(), toast(`열매 ${amt}개를 은행에 맡겼어요.`, 2200))) }, `${amt}개 넣기`),
        h('button', { class: 'btn btn-soft btn-small', type: 'button', disabled: busy || data.balance < amt, onclick: () => call('kids_bank_out', { p_n: amt }).then((r) => r && (sfx.pop(), toast(`열매 ${amt}개를 찾았어요.`, 2200))) }, `${amt}개 빼기`)),
      h('div', { class: 'row' },
        data.fruits > 0 ? h('button', { class: 'btn btn-plain btn-small', type: 'button', disabled: busy, onclick: () => { const n = Math.min(9999, data.fruits); call('kids_bank_in', { p_n: n }).then((r) => r && toast(`열매 ${n}개를 모두 맡겼어요.`, 2400)); } }, '가진 열매 모두 넣기') : null,
        data.balance > 0 ? h('button', { class: 'btn btn-plain btn-small', type: 'button', disabled: busy, onclick: () => { const n = Math.min(9999, data.balance); call('kids_bank_out', { p_n: n }).then((r) => r && toast(`열매 ${n}개를 모두 찾았어요.`, 2400)); } }, '모두 빼기') : null));
    secs.push(dep);

    // 적금
    const sav = h('section', { class: 'bank-sec' }, h('h3', {}, '📅 적금'));
    if (!sv) {
      sav.append(h('p', { class: 'note' }, `매주 같은 수의 열매를 ${c.sv_weeks}주 동안 넣으면, 다 넣은 다음 주에 넣은 열매와 보너스(${c.sv_bonus}%)를 함께 찾아요. 한 주에 한 번씩 넣고, 한 주를 빠뜨리면 그만큼 늦게 찾아요. 중간에 깨면 넣은 열매만 돌려받아요.`),
        h('div', { class: 'sv-pick' }, SV_CHOICES.map((w) => {
          const get = svGet({ weekly: w, weeks: c.sv_weeks, bonus_pct: c.sv_bonus });
          return h('button', { class: 'btn btn-soft btn-small', type: 'button', disabled: busy || data.fruits < w,
            onclick: () => call('kids_sv_open', { p_weekly: w }).then((r) => r && (sfx.success(), toast(`적금을 들었어요! 이번 주 ${w}개를 넣었어요.`, 2800))) },
          `매주 ${w}개`, h('small', {}, ` → ${get}개`));
        })));
    } else {
      const get = svGet(sv);
      sav.append(h('div', { class: 'dots', 'aria-label': `${sv.weeks}번 가운데 ${sv.paid}번 넣었어요` },
        Array.from({ length: sv.weeks }, (_, i) => h('i', { class: i < sv.paid ? 'on' : '' }, i < sv.paid ? '✓' : String(i + 1)))),
      h('p', { class: 'note' }, `매주 ${sv.weekly}개 · ${sv.weeks}번 가운데 ${sv.paid}번 넣었어요 · 지금까지 ${sv.total}개`));
      if (sv.can_claim) {
        sav.append(h('div', { class: 'row' }, h('button', { class: 'btn btn-sun', type: 'button', disabled: busy,
          onclick: () => call('kids_sv_claim').then((r) => { if (!r) return; sfx.success(); confetti(); toast(`🎉 적금을 찾았어요! 열매 ${r.got}개를 받았어요.`, 3800); }) }, `🎉 적금 찾기 (열매 ${get}개)`)));
      } else if (sv.paid >= sv.weeks) {
        sav.append(h('p', { class: 'bank-good' }, `다 넣었어요! 다음 일요일부터 열매 ${get}개(넣은 ${sv.weekly * sv.weeks}개 + 보너스 ${sv.bonus}개)를 찾을 수 있어요.`));
      } else if (sv.can_pay) {
        sav.append(h('div', { class: 'row' }, h('button', { class: 'btn btn-go btn-small', type: 'button', disabled: busy || data.fruits < sv.weekly,
          onclick: () => call('kids_sv_pay').then((r) => r && (sfx.pop(), toast(`이번 주 적금 ${sv.weekly}개를 넣었어요.`, 2400))) }, `이번 주 ${sv.weekly}개 넣기`)),
        data.fruits < sv.weekly ? h('p', { class: 'note' }, `열매가 ${sv.weekly}개 있어야 넣을 수 있어요.`) : null);
      } else {
        sav.append(h('p', { class: 'note' }, `이번 주는 넣었어요. 다음 일요일부터 또 넣어요. 다 채우면 열매 ${get}개를 찾아요.`));
      }
      if (!sv.can_claim) {
        sav.append(breaking
          ? h('div', { class: 'sv-break' }, h('p', {}, `깨면 넣은 열매 ${sv.total}개만 돌려받고 보너스는 없어요. 정말 깰까요?`),
            h('div', { class: 'row' },
              h('button', { class: 'btn btn-red btn-small', type: 'button', disabled: busy, onclick: () => { breaking = false; call('kids_sv_break').then((r) => r && toast(`적금을 깼어요. 열매 ${r.got}개를 돌려받았어요.`, 3000)); } }, '깨기'),
              h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { breaking = false; draw(); } }, '그만두기')))
          : h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => { breaking = true; draw(); } }, '적금 깨기')));
      }
    }
    secs.push(sav);

    // 나눔 통장
    const give = h('section', { class: 'bank-sec nanum' }, h('h3', {}, '💝 나눔 통장'));
    const G = nn.goal && NANUM_GOALS[nn.goal];
    if (G) {
      const pct = Math.min(100, Math.round((nn.total / Math.max(1, nn.target)) * 100));
      give.append(h('p', {}, `${G.icon} ${G.name}: 마을 친구들이 함께 열매 ${nn.target}개를 모으면 ${G.text}`),
        h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(nn.target), 'aria-valuenow': String(nn.total) }, h('b', { style: `width:${pct}%` })),
        h('p', { class: 'note' }, `친구 ${nn.friends}명이 ${nn.total}개를 모았어요 (${pct}%) · 내가 나눈 열매 ${nn.mine}개`),
        h('div', { class: 'row' }, GIVE.map((n) => h('button', { class: 'btn btn-soft btn-small', type: 'button', disabled: busy || data.fruits < n,
          onclick: () => call('kids_nanum_give', { p_n: n }).then((r) => {
            if (!r) return;
            sfx.ding();
            onGive(n, r.reached || null);
            if (r.reached) { const D = NANUM_GOALS[r.reached]; confetti(); sfx.success(); toast(`🎉 다 모았어요! ${D ? D.done : ''}`, 4200); onReached(r.reached); }
            else toast(`열매 ${n}개를 나눴어요. 고마워요!`, 2400);
          }) }, `${n}개 나누기`))),
        h('p', { class: 'note' }, '나눈 열매는 돌려받지 않아요. 모두를 위해 함께 쓰여요.'));
    } else {
      const done = (nn.done || []).map((g) => NANUM_GOALS[g]).filter(Boolean);
      give.append(h('p', {}, done.length ? `마을 친구들이 나눔 통장으로 ${josa(done.map((d) => `${d.icon} ${d.name}`).join(', '), '을', '를')} 함께 지었어요. 모두 고마워요!` : '나눔 통장을 준비하고 있어요.'),
        h('p', { class: 'note' }, '지금은 나눔 통장 목표를 모두 채웠어요. 새 목표가 생기면 마을 소식으로 알려 줄게요.'));
    }
    secs.push(give);

    // 최근 기록
    if ((data.log || []).length) {
      secs.push(h('section', { class: 'bank-sec' }, h('h3', {}, '최근 기록'),
        h('ul', { class: 'log' }, data.log.map((l) => {
          const [ic, t, sign] = LOG_TEXT[l.kind] || ['•', l.kind, 0];
          return h('li', {}, h('span', {}, `${ic} ${t}`), h('span', {}, `${sign < 0 ? '-' : '+'}${l.n}개 · ${day(l.at)}`));
        }))));
    }
    secs.push(h('p', { class: 'note' }, '진짜 은행의 이자는 이것보다 훨씬 작아요. 마을 은행은 열매를 꾸준히 모으고 함께 나누는 연습을 하는 곳이에요.'));
    secs.push(h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => showGuide(() => draw()) }, '은행은 어떻게 써요?'),
      h('button', { class: 'btn btn-go', type: 'button', onclick: () => modal.close() }, '닫기')));
    body.replaceChildren(...(tb ? [tb] : []), ...secs);
    if (focus === 'nanum') { const el = body.querySelector('.nanum'); if (el) el.scrollIntoView({ block: 'start' }); }
  }

  return { open };
}
