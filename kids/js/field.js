// 진숲 어린이 마을 — 마을 들판: 땅 사고 빌리기, 농사일, 농기구 가게 (2026-12-08)
// 규칙과 숫자는 모두 서버(sql/2026-12-08-field.sql)가 정하고 셈한다. 화면은 서버가 돌려준 것을 보여 주기만 한다.
// 땅(js/fieldisle.js의 24칸)을 누르면 그 땅 창이 열린다: 내 땅이면 다음에 할 일 단추, 빈 땅이면 사기·빌리기, 친구 땅이면 구경.
// 농기구 가게: 괭이·물뿌리개·낫은 사거나 하루 빌리고, 경운기·스프링클러·콤바인은 하루 빌린다(오늘 밤 12시까지).
// 들판 관리소: 들판 땅 모두와 주인, 땅 사기·빌리기, 농사 안내.
// 일한 모습(흙먼지, 물방울, 지나가는 기계)은 나만 본다. 다른 친구 땅의 모습은 들판에 있을 때 30초마다 새로 받는다.
import { h, modal, toast, confetti, josa } from './ui.js';
import { sfx } from './sound.js';
import { message } from './api.js';
import { guideCard, firstVisit } from './social.js';
import { HARVEST } from './homeitems.js';
import { objThumb } from './home.js';
import { cropIcon } from './trade.js';
import { regionOf } from './isles.js';
import { PLOTS, plotById, buildHoe, buildCan, buildSickle, buildTiller, buildSprinkler, buildCombine } from './fieldisle.js';
import { giftLine } from './homeui.js';

// 들판 작물 (값과 시간, 거두는 양은 서버 prices.crops)
export const FIELD_CROPS = {
  carrot: { seed: '당근 씨앗', verb: '씨를 뿌려요' },
  potato: { seed: '씨감자', verb: '씨감자를 심어요' },
  wheat: { seed: '밀 씨앗', verb: '씨를 뿌려요' },
  rice: { seed: '모', verb: '모를 심어요(모내기)' },
};
const TOOLS = {
  hoe: { name: '괭이', job: '땅을 한 줄씩 갈고, 잡초를 뽑아요 (김매기)', build: buildHoe },
  can: { name: '물뿌리개', job: '밭에 한 줄씩 물을 줘요', build: buildCan },
  sickle: { name: '낫', job: '다 자란 작물을 한 줄씩 거둬요', build: buildSickle },
  tiller: { name: '경운기', job: '땅을 한 번에 갈아요 (갈기)', build: buildTiller },
  sprinkler: { name: '스프링클러', job: '밭 한 칸에 한 번에 물을 줘요', build: buildSprinkler },
  combine: { name: '콤바인', job: '다 자란 작물을 한 번에 거둬요', build: buildCombine },
};
const MACHINE_OF = { plough: 'tiller', water: 'sprinkler', harvest: 'combine' };
const HAND_OF = { plough: 'hoe', water: 'can', harvest: 'sickle', weed: 'hoe' };
const toolIcon = (id) => h('img', { class: 'fd-tool-ic', alt: '', 'aria-hidden': 'true', src: objThumb(`ftool_${id}`, () => TOOLS[id].build(), id === 'combine' || id === 'tiller' ? [0.9, 0.55, 1] : [0.2, 0.5, 1]) || '' });
const unitOf = (c) => (HARVEST[c] || {}).unit || '개';
const nameOf = (c) => (HARVEST[c] || {}).name || c;
const cropWord = (c) => (c === 'rice' ? '벼' : nameOf(c)); // 자라는 동안 이름 (쌀은 거둔 뒤 이름)
function leftText(ms) {
  if (ms <= 0) return '곧';
  const hrs = Math.floor(ms / 3600000), m = Math.ceil((ms % 3600000) / 60000);
  if (hrs >= 24) return `${Math.floor(hrs / 24)}일${hrs % 24 ? ` ${hrs % 24}시간` : ''}`;
  if (hrs >= 1) return `${hrs}시간`;
  return `${m}분`;
}
const dateText = (ms) => { const d = new Date(ms); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
// 땅 이름(밭 3, 논 10)에 붙는 조사: 숫자는 읽는 소리로 (일·칠·팔은 ㄹ받침, 삼·육·십은 받침, 이·사·오·구는 받침 없음)
const DIG = { 0: 'b', 1: 'l', 2: '', 3: 'b', 4: '', 5: '', 6: 'b', 7: 'l', 8: 'l', 9: '' };
const pj = (w, withB, withoutB) => { const ch = String(w).slice(-1); return /[0-9]/.test(ch) ? w + (DIG[ch] ? withB : withoutB) : josa(w, withB, withoutB); };
const pro = (w) => { const ch = String(w).slice(-1); if (/[0-9]/.test(ch)) return w + (DIG[ch] === 'b' ? '으로' : '로'); const c = ch.charCodeAt(0) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 !== 0 && c % 28 !== 8 ? '으로' : '로'); };

export function createField({ village, rpc, getToken, onFruits, onCrops, onSessionLost, openSheet, demo = false, goPlace = () => {} }) {
  const v = village;
  let data = null, fetchedAt = 0, busy = false, body = null, view = null, loading = null;
  const nowMs = () => (data ? data.now + (Date.now() - fetchedAt) : Date.now());
  const plotData = (id) => (data && data.plots ? data.plots[id - 1] : null);
  const mine = () => (data && data.plots ? data.plots.filter((p) => p.mine) : []);
  const has = (tool) => !!data && ((data.tools.own || []).includes(tool) || (data.tools.rent || []).includes(tool));
  const owns = (tool) => !!data && (data.tools.own || []).includes(tool);
  const rented = (tool) => !!data && (data.tools.rent || []).includes(tool);
  const price = (kind, id) => (data && data.prices && data.prices[kind] && data.prices[kind][id]) || {};
  const conf = () => (data && data.conf) || { buy: 40, rent: 5, max: 2, fert: 2 };

  function apply(r, { animate = false } = {}) {
    data = r;
    fetchedAt = Date.now();
    if (Number.isInteger(r.fruits)) onFruits(r.fruits);
    if (r.crops) onCrops(r.crops);
    if (v.fieldIsle) v.fieldIsle.update(r.plots, r.now, { animate });
  }
  async function load() {
    if (loading) return loading;
    loading = (async () => {
      try { apply(await rpc('kids_field', { p_token: getToken() })); } catch (e) { if (e.code === 'SESSION') onSessionLost(); else throw e; } finally { loading = null; }
    })();
    return loading;
  }
  // 들판에 있으면 30초마다 새로 받고, 1분마다 자란 모습을 다시 그린다
  let lastLoad = 0, lastDraw = 0, tipShown = false;
  setInterval(() => {
    if (!v.player || v.atHome || !getToken()) return;
    const p = v.player.root.position;
    if (regionOf(p.x, p.z) !== 'field') return;
    if (Date.now() - lastLoad > 30000 && !busy) { lastLoad = Date.now(); load().catch(() => {}); }
    else if (data && Date.now() - lastDraw > 60000) { lastDraw = Date.now(); if (v.fieldIsle) v.fieldIsle.refresh(nowMs()); }
    if (!tipShown) {
      tipShown = true;
      let first = false;
      try { first = !localStorage.getItem('kv.field.tip'); localStorage.setItem('kv.field.tip', '1'); } catch (e) { /* 그대로 */ }
      if (first) toast('마을 들판이에요! 들판 관리소에서 땅을 사거나 빌리고, 농기구 가게에서 도구를 갖춰 농사를 지어요.', 6000);
    }
  }, 1500);

  // ---------- 창 열기 ----------
  async function show(title, draw) {
    view = draw;
    body = h('div', { class: 'talk field' }, h('p', { class: 'fb-empty' }, '들판으로 가는 중…'));
    openSheet(title, body, 'bank-sheet');
    try { await load(); } catch (e) {
      body.replaceChildren(h('p', { class: 'fb-empty' }, message(e)));
      return;
    }
    if (!modal.isOpen || !body.isConnected) return;
    if (firstVisit('field')) {
      body.replaceChildren(guideCard('field'), h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => redraw() }, '알겠어요')));
      return;
    }
    redraw();
  }
  function redraw() { if (body && body.isConnected && view) body.replaceChildren(...view().filter(Boolean)); }
  const top = () => h('div', { class: 'bank-top' }, h('span', { class: 'pill' }, `🍎 가진 열매 ${data.fruits}개`),
    h('span', { class: 'pill' }, `내 땅 ${mine().length}/${conf().max}칸`));

  // ---------- 땅 한 칸 ----------
  // remote: 관리소에서 연 땅 창 (사고 빌리기는 되지만 농사일은 그 땅에 가서 한다)
  function openPlot(id, { remote = false } = {}) {
    const p = plotById(id);
    if (!p) return;
    show(`${p.kind === 'paddy' ? '🌾' : '🌱'} ${p.name}`, () => plotView(id, remote));
  }
  function stepOf(s) {
    if (!s.c) { if ((s.pr || 0) < 4) return 'plough'; if (s.kind === 'paddy' && !s.fl) return 'flood'; return 'sow'; }
    return s.ripe ? 'harvest' : 'grow';
  }
  function stepsBar(s) {
    const paddy = s.kind === 'paddy', st = stepOf(s);
    const list = paddy ? [['plough', '갈기'], ['flood', '물 대기'], ['sow', '모내기'], ['grow', '논물 관리·김매기'], ['harvest', '물 빼고 거두기']]
      : [['plough', '갈기'], ['sow', '씨 뿌리기'], ['grow', '물·김매기·비료'], ['harvest', '거두기']];
    const at = list.findIndex(([k]) => k === st);
    return h('ol', { class: 'fd-steps' }, list.map(([k, label], i) => h('li', { class: i < at ? 'done' : i === at ? 'now' : '' }, label)));
  }
  function plotView(id, remote) {
    const p = plotById(id), s = plotData(id);
    if (!s) return [h('p', { class: 'fb-empty' }, '땅을 찾지 못했어요.')];
    const out = [top()];
    if (!s.held) return [...out, ...freeView(p, s)];
    if (!s.mine) return [...out, ...otherView(p, s)];
    const now = nowMs(), paddy = p.kind === 'paddy';
    const leaseLeft = s.how === 'rent' ? s.until - now : 0;
    out.push(h('p', { class: 'fd-land' }, s.how === 'own' ? `내 땅이에요 (산 땅)` : leaseLeft > 0 ? `빌린 땅이에요 · ${dateText(s.until)}까지 (${leftText(leaseLeft)} 남음)` : `빌린 기간이 끝났어요. 사흘 안에 더 빌리면 땅이 그대로 있어요.`));
    out.push(stepsBar(s));
    const st = stepOf(s);
    // 지금 모습
    if (s.c) {
      const grown = Math.max(0, (now - s.s) / 3600000), need = s.need || 72, k = Math.min(1, grown / need);
      const cp = price('crops', s.c);
      out.push(h('div', { class: 'fd-grow' }, cropIcon(s.c),
        h('div', {},
          h('b', {}, s.ripe ? `${josa(cropWord(s.c), '이', '가')} 다 자랐어요!` : `${josa(cropWord(s.c), '이', '가')} 자라고 있어요`),
          h('div', { class: 'trade-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(k * 100)) },
            h('span', { style: `width:${Math.round(k * 100)}%` }), h('b', {}, s.ripe ? '다 자람' : `${Math.round(k * 100)}% · ${leftText(need * 3600000 - (now - s.s))} 남음`)))));
      const facts = [];
      if (!paddy) {
        const wn = s.wn || 0, need2 = cp.water || 2, wait = s.wt ? 12 * 3600000 - (now - s.wt) : 0;
        facts.push(`💧 물 ${wn}/${need2}번${wn >= need2 ? ' (넉넉해요)' : s.wr ? ` · 지금 ${s.wr}/4줄 줬어요` : wait > 0 && !s.ripe ? ` · ${leftText(wait)} 뒤에 또 줄 수 있어요` : !s.ripe ? ' · 지금 줄 수 있어요' : ''}`);
      } else facts.push(paddyFact(s, now));
      facts.push(`🌿 잡초 ${s.weeds || 0}포기${s.weeds ? ` (그대로 두면 거둘 양이 ${s.weeds * 10}% 줄어요)` : ''}`);
      facts.push(`🧪 비료 ${s.ft ? '줬어요 (거둘 양 +25%)' : '아직 안 줬어요'}`);
      if (s.est) facts.push(`🧺 ${s.yt ? '거둘 양' : '지금 거두면'} ${nameOf(s.c)} ${s.est}${unitOf(s.c)}${s.yt && s.hv ? ` (${s.hv}/4줄 거뒀어요)` : ''}`);
      out.push(h('ul', { class: 'fd-facts' }, facts.map((t) => h('li', {}, t))));
    } else {
      out.push(h('p', { class: 'result-big fd-now' }, st === 'plough' ? `먼저 땅을 갈아요 (${s.pr || 0}/4줄)` : st === 'flood' ? '물꼬를 열어 논에 물을 대요' : paddy ? '모를 심을 차례예요 (모내기)' : '씨를 뿌릴 차례예요'));
    }
    if (remote) {
      out.push(h('p', { class: 'note' }, '농사일은 그 땅에 가서 해요.'),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => { modal.close(); goPlace('fp_' + id); } }, `${pro(p.name)} 가기`)));
    } else if (s.active) out.push(...actions(p, s, st));
    else if (s.ripe) out.push(...actions(p, s, 'harvest'));
    if (!remote && (s.active || s.ripe)) out.push(h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', 'aria-pressed': String(slowOn()), onclick: () => setSlow(!slowOn()) },
      slowOn() ? '🐢 일하는 모습 천천히 보기: 켜짐 (누르면 바로 끝내기)' : '⚡ 바로 끝내기: 켜짐 (누르면 일하는 모습 천천히 보기)')));
    out.push(h('p', { class: 'note fd-learn' }, lesson(p, s, st)));
    out.push(otherMine(id));
    out.push(...landActs(p, s));
    if (demo && s.c && !s.ripe) out.push(h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => demoDay(id) }, '⏩ 체험판에서만: 하루 지나게 하기')));
    return out;
  }
  // ---------- 논물 관리 (2026-12-14): 중간 물떼기, 다시 물 대기, 거두기 전 물 빼기. 서버가 다음 할 일(pn)을 알려 준다 ----------
  // 지금 할 수 있는 논물 일: 'mid' | 'refill' | 'final' | null
  function paddyNow(s, now = nowMs()) {
    const pn = s.pn;
    if (!pn || now < pn.at) return null;
    if (pn.till && now >= pn.till) return null;
    return pn.act;
  }
  function paddyFact(s, now) {
    const wn = Math.min(2, s.wn || 0), pn = s.pn, care = `물 관리 ${wn}/2번`;
    if (!pn) return s.fl ? `💧 논에 물이 차 있어요 · ${care}` : `🟫 논물을 뺐어요. 논바닥이 말라 있어요 · ${care}`;
    const wait = pn.at - now, can = wait <= 0;
    if (pn.act === 'mid') return can ? `💧 지금 중간 물떼기를 할 때예요 (${leftText(pn.till - now)} 안에) · ${care}` : `💧 논에 물이 차 있어요. ${leftText(wait)} 뒤에 중간 물떼기를 해요 · ${care}`;
    if (pn.act === 'refill') return can ? `🟫 이제 다시 물을 댈 때예요. 이삭이 팰 때는 물이 넉넉해야 해요 · ${care}` : `🟫 논물을 빼고 말리는 중이에요. 논바닥에 실금이 가며 뿌리가 튼튼해져요. ${leftText(wait)} 뒤에 다시 물을 대요 · ${care}`;
    return can ? `🟫 거두기 전에 논물을 다 뺄 때예요 · ${care}` : `💧 이삭이 패고 여무는 동안 물이 차 있어요. ${leftText(wait)} 뒤부터 거두기 전 물 빼기를 해요 · ${care}`;
  }
  function paddyBtn(p, s) {
    const act = paddyNow(s);
    if (act === 'mid') return h('div', { class: 'fd-acts' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => work(p.id, 'drain') }, '🟫 물꼬를 열어 논물 빼기 (중간 물떼기)'));
    if (act === 'refill') return h('div', { class: 'fd-acts' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => work(p.id, 'flood') }, '💧 물꼬를 열어 다시 물 대기'));
    if (act === 'final') return h('div', { class: 'fd-acts' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => work(p.id, 'drain') }, '🟫 거두기 전에 논물 빼기'));
    return null;
  }
  // 손 도구 단추와 기계 단추 (없으면 가게로 가는 안내)
  function toolBtns(p, s, act, label, handText, machText) {
    const hand = HAND_OF[act], mach = MACHINE_OF[act], out = [];
    if (hand) out.push(has(hand)
      ? h('button', { class: 'btn btn-go', type: 'button', onclick: () => work(p.id, act) }, handText)
      : h('button', { class: 'btn btn-soft', type: 'button', onclick: () => openTools() }, `🧰 ${josa(TOOLS[hand].name, '이', '가')} 있으면 ${label} (농기구 가게)`));
    if (mach) out.push(has(mach)
      ? h('button', { class: 'btn btn-soft', type: 'button', onclick: () => work(p.id, act, { machine: true }) }, machText)
      : h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => openTools() }, `${josa(TOOLS[mach].name, '을', '를')} 빌리면 한 번에 해요 (하루 열매 ${price('tools', mach).rent || '?'}개)`));
    return h('div', { class: 'fd-acts' }, out);
  }
  function actions(p, s, st) {
    const out = [];
    if (st === 'plough') out.push(toolBtns(p, s, 'plough', '한 줄씩 갈아요', `🪵 괭이로 한 줄 갈기 (${(s.pr || 0) + 1}번째 줄)`, '🚜 경운기로 한 번에 갈기'));
    else if (st === 'flood') out.push(h('div', { class: 'fd-acts' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => work(p.id, 'flood') }, '💧 물꼬를 열어 물 대기')));
    else if (st === 'sow') {
      const list = Object.keys(FIELD_CROPS).filter((c) => (price('crops', c).kind || 'dry') === p.kind);
      out.push(h('div', { class: 'shop-list' }, list.map((c) => {
        const cp = price('crops', c);
        return h('div', { class: 'shop-item fd-crop' }, cropIcon(c),
          h('div', {}, h('b', {}, cropWord(c)),
            h('p', {}, `${FIELD_CROPS[c].seed} 열매 ${cp.seed}개 · ${Math.round(cp.need / 24)}일 뒤에 거둬요`),
            // 씨앗 값과 거둔 것을 판 값을 견주어 보게 한다 (2026-12-14 들판 농사 셈)
            h('p', { class: 'note' }, `잘 가꾸면 ${nameOf(c)} ${cp.base}${unitOf(c)}, 비료까지 주면 ${Math.round(cp.base * 1.25)}${unitOf(c)} · 시세 ${HARVEST[c].sell}${unitOf(c)}에 열매 1개라서 다 팔면 열매 약 ${Math.floor(Math.round(cp.base * 1.25) / HARVEST[c].sell)}개${c === 'wheat' ? ' (방앗간에서 빻아 빵으로 구우면 더 값져요)' : c === 'rice' ? ' · 논물 관리(중간 물떼기, 다시 물 대기)를 해야 다 거둬요' : ''}`)),
          h('div', { class: 'acts' }, h('button', { class: 'btn btn-go btn-small', type: 'button', disabled: data.fruits < cp.seed, onclick: () => work(p.id, 'sow', { crop: c }) }, c === 'rice' ? '모내기' : '심기')));
      })));
    } else if (st === 'grow') {
      if (p.kind !== 'paddy') {
        const cp = price('crops', s.c), wn = s.wn || 0, wait = s.wt ? 12 * 3600000 - (nowMs() - s.wt) : 0;
        if (wn < (cp.water || 2) && (s.wr || wait <= 0)) out.push(toolBtns(p, s, 'water', '한 줄씩 물을 줘요', `🚿 물뿌리개로 한 줄 (${(s.wr || 0) + 1}번째 줄)`, '💦 스프링클러로 한 번에'));
      } else {
        const b = paddyBtn(p, s);
        if (b) out.push(b);
      }
      if (s.weeds > 0) out.push(h('div', { class: 'fd-acts' }, has('hoe')
        ? h('button', { class: 'btn btn-go', type: 'button', onclick: () => work(p.id, 'weed') }, `🌿 괭이로 김매기 (잡초 ${s.weeds}포기)`)
        : h('button', { class: 'btn btn-soft', type: 'button', onclick: () => openTools() }, '🧰 괭이가 있으면 잡초를 뽑아요 (농기구 가게)')));
      if (!s.ft) out.push(h('div', { class: 'fd-acts' }, h('button', { class: 'btn btn-soft', type: 'button', disabled: data.fruits < conf().fert, onclick: () => work(p.id, 'fert') }, `🧪 비료 주기 (열매 ${conf().fert}개, 거둘 양 +25%)`)));
      if (!out.length) out.push(h('p', { class: 'bank-good' }, '오늘 할 일은 다 했어요. 하나님이 자라게 하실 거예요!'));
    } else if (st === 'harvest') {
      if (s.weeds > 0 && !s.yt && has('hoe') && s.active) out.push(h('div', { class: 'fd-acts' }, h('button', { class: 'btn btn-soft', type: 'button', onclick: () => work(p.id, 'weed') }, `🌿 거두기 전에 김매기 (잡초 ${s.weeds}포기)`)));
      if (p.kind === 'paddy' && s.fl) { // 논에 물이 차 있으면 먼저 뺀다 (물이 찬 논에서는 낫질도 콤바인도 어렵다)
        out.push(paddyBtn(p, s) || h('div', { class: 'fd-acts' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => work(p.id, 'drain') }, '🟫 거두기 전에 논물 빼기')));
        out.push(h('p', { class: 'note' }, '논물을 다 빼야 거둘 수 있어요.'));
      } else out.push(toolBtns(p, s, 'harvest', '한 줄씩 거둬요', `🌾 낫으로 한 줄 거두기 (${(s.hv || 0) + 1}번째 줄)`, '🚜 콤바인으로 한 번에 거두기'));
    }
    return out;
  }
  function lesson(p, s, st) {
    if (st === 'plough') return '땅을 갈면 굳은 흙이 부드러워져서 뿌리가 잘 뻗어요. 거둔 뒤에는 다시 갈고 심어요.';
    if (st === 'flood') return '벼는 물을 댄 논에서 길러요. 수로의 물을 논으로 들이는 작은 문을 물꼬라고 해요. "땅을 권고하사 물을 대어 심히 윤택케 하시며" (시편 65편 9절)';
    if (st === 'sow') return p.kind === 'paddy' ? '모내기는 못자리에서 기른 어린 벼(모)를 논에 옮겨 심는 일이에요. 실제로는 늦봄에서 초여름에 모를 내어 가을에 거둬요.' : '실제 들판에서는 작물이 자라는 데 몇 달이 걸려요. 마을 들판에서는 며칠이면 자라요.';
    if (st === 'grow') return p.kind === 'paddy' ? '벼농사는 물 관리가 큰 일이에요. 벼가 새끼를 친 뒤에는 며칠 동안 논물을 빼서 논바닥에 실금이 가게 해요(중간 물떼기). 그러면 뿌리가 튼튼해지고 쓸모없는 새끼치기가 줄어 벼가 잘 쓰러지지 않아요. 이삭이 팰 때는 다시 물을 대고, 이삭이 팬 뒤 30~35일쯤 물을 다 빼요 (농촌진흥청 농사로).'
      : '밭 작물은 물이 모자라면 잘 자라지 못해요. 대구에 비가 오면 비가 대신 물을 줘요. 잡초는 작물이 먹을 물과 양분을 나눠 가져요.';
    if (s.c === 'rice') return '거둔 벼는 방앗간에서 껍질을 벗겨 쌀로 만들어요. 옛 이스라엘 농부들은 거둘 때 밭 모퉁이를 남겨 가난한 사람과 나그네가 거두게 했어요 (레위기 19장 9~10절).';
    return '옛 이스라엘 농부들은 거둘 때 밭 모퉁이를 남겨 가난한 사람과 나그네가 거두게 했어요 (레위기 19장 9~10절). 거둔 것은 나눌 수도 있어요.';
  }
  function landActs(p, s) {
    const c = conf(), out = [];
    if (s.how === 'rent') {
      const ahead = s.until - nowMs() + 7 * 86400000 <= 28 * 86400000;
      out.push(h('button', { class: 'btn btn-soft btn-small', type: 'button', disabled: !ahead || data.fruits < c.rent, onclick: () => landAct(p.id, 'extend') }, ahead ? `7일 더 빌리기 (열매 ${c.rent}개)` : '4주까지 미리 빌렸어요'));
      if (!s.c) out.push(h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => confirmLand(p, 'leave') }, '그만 빌리기'));
      if (mine().length <= c.max) out.push(h('button', { class: 'btn btn-plain btn-small', type: 'button', disabled: data.fruits < c.buy, onclick: () => confirmLand(p, 'buy') }, `이 땅 사기 (열매 ${c.buy}개)`));
    } else if (s.how === 'own' && !s.c) out.push(h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => confirmLand(p, 'sell') }, `마을에 되팔기 (열매 ${Math.floor((s.paid || 0) * 3 / 4)}개)`));
    return out.length ? [h('div', { class: 'fd-land-acts' }, out)] : [];
  }
  function freeView(p, s) {
    const c = conf(), have = mine().length, full = have >= c.max;
    const weeks = Math.ceil(c.buy / c.rent);
    return [
      h('p', { class: 'result-big' }, `${pj(p.name, '은', '는')} 빈 땅이에요`),
      h('p', {}, p.kind === 'paddy' ? '논이에요. 물을 대고 벼를 길러요.' : '밭이에요. 당근, 감자, 밀을 길러요.'),
      h('div', { class: 'fd-choice' },
        h('section', { class: 'bank-sec' }, h('h3', {}, '사기'), h('p', {}, `열매 ${c.buy}개를 한 번 내면 계속 내 땅이에요. 비어 있을 때 마을에 되팔면 ${Math.floor(c.buy * 3 / 4)}개를 돌려받아요.`),
          h('button', { class: 'btn btn-go btn-small', type: 'button', disabled: full || data.fruits < c.buy, onclick: () => confirmLand(p, 'buy') }, `열매 ${c.buy}개로 사기`)),
        h('section', { class: 'bank-sec' }, h('h3', {}, '빌리기'), h('p', {}, `7일마다 열매 ${c.rent}개를 내요. 기간이 끝나면 더 빌리거나 돌려줘요.`),
          h('button', { class: 'btn btn-soft btn-small', type: 'button', disabled: full || data.fruits < c.rent, onclick: () => confirmLand(p, 'rent') }, `열매 ${c.rent}개로 7일 빌리기`))),
      h('p', { class: 'note' }, full ? `땅은 한 사람이 ${c.max}칸까지 가질 수 있어요. 지금 ${have}칸이 있어요.` : `${weeks}주보다 오래 쓸 거라면 사는 편이 열매가 덜 들어요. 잠깐 해 보려면 빌리는 편이 좋아요.`),
    ];
  }
  function otherView(p, s) {
    const now = nowMs(), out = [h('p', { class: 'result-big' }, `${s.owner || '친구'}의 ${p.kind === 'paddy' ? '논' : '밭'}이에요`)];
    if (s.c) {
      const k = Math.min(1, (now - s.s) / 3600000 / (s.need || 72));
      out.push(h('div', { class: 'fd-grow' }, cropIcon(s.c), h('div', {}, h('b', {}, s.ripe ? `${josa(cropWord(s.c), '이', '가')} 다 자랐어요` : `${josa(cropWord(s.c), '이', '가')} 자라고 있어요 (${Math.round(k * 100)}%)`),
        h('p', { class: 'note' }, s.weeds ? `잡초 ${s.weeds}포기가 보여요.` : '잘 가꾸고 있어요.'))));
    } else out.push(h('p', {}, (s.pr || 0) < 4 ? '땅을 갈고 있어요.' : '씨를 뿌릴 준비가 됐어요.'));
    out.push(h('p', { class: 'note' }, '친구 땅은 구경만 할 수 있어요. 친구가 들판에 오면 함께 농사 이야기를 나눠요!'));
    return out;
  }
  function confirmLand(p, act) {
    const c = conf(), s = plotData(p.id) || {};
    const text = act === 'buy' ? `열매 ${c.buy}개로 ${pj(p.name, '을', '를')} 살까요?` : act === 'rent' ? `열매 ${c.rent}개로 ${pj(p.name, '을', '를')} 7일 동안 빌릴까요?`
      : act === 'sell' ? `${pj(p.name, '을', '를')} 마을에 되팔고 열매 ${Math.floor((s.paid || 0) * 3 / 4)}개를 돌려받을까요?` : `${pj(p.name, '을', '를')} 이제 그만 빌릴까요? 낸 열매는 돌려받지 않아요.`;
    const back = view;
    view = () => [h('p', { class: 'result-big' }, text),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain', type: 'button', onclick: () => { view = back; redraw(); } }, '그만두기'),
        h('button', { class: 'btn btn-go', type: 'button', onclick: () => { view = back; landAct(p.id, act); } }, act === 'buy' ? '살래요' : act === 'rent' ? '빌릴래요' : act === 'sell' ? '되팔래요' : '돌려줄래요'))];
    redraw();
  }
  async function landAct(id, act) {
    if (busy) return;
    busy = true;
    const p = plotById(id);
    try {
      const r = await rpc('kids_field_land', { p_token: getToken(), p_plot: id, p_act: act });
      apply(r);
      sfx.success();
      if (act === 'buy') { confetti(); toast(`${pj(p.name, '이', '가')} 내 땅이 됐어요! 이제 땅을 갈고 씨를 뿌려요.`, 3600); }
      else if (act === 'rent') toast(`${pj(p.name, '을', '를')} 7일 동안 빌렸어요. 땅을 갈고 씨를 뿌려요!`, 3400);
      else if (act === 'extend') toast(`${pj(p.name, '을', '를')} 7일 더 빌렸어요.`, 2600);
      else if (act === 'sell') toast(`${pj(p.name, '을', '를')} 마을에 되팔고 열매 ${r.back}개를 돌려받았어요.`, 3200);
      else toast(`${pj(p.name, '을', '를')} 돌려줬어요.`, 2400);
    } catch (e) {
      if (e.code === 'SESSION') { modal.close(); onSessionLost(); return; }
      toast(message(e), 3200);
      try { await load(); } catch (e2) { /* 그대로 */ }
    } finally { busy = false; redraw(); }
  }
  // 일하는 모습 천천히 보기 (2027-01-03 건의함 193): 켜 두면(처음에 켜짐) 단추를 누른 뒤 창을 닫고 그 땅을 보며 한 자리씩 일하는 모습을 보여 준 다음 창을 다시 연다
  const SLOW_KEY = 'kv.field.slow';
  function slowOn() { try { return localStorage.getItem(SLOW_KEY) !== '0'; } catch (e) { return true; } }
  function setSlow(on) { try { localStorage.setItem(SLOW_KEY, on ? '1' : '0'); } catch (e) { /* 그대로 */ } redraw(); }
  function slowCaption(act, machine, crop) {
    if (machine) return { plough: '경운기가 줄을 따라 오가며 흙을 갈아요.', water: '스프링클러가 빙빙 돌며 밭에 물을 뿌려요.', harvest: '콤바인이 줄을 따라 오가며 거둬요.' }[act];
    return {
      plough: '괭이를 들었다가 내려찍어 흙을 뒤집어요. 한 자리씩 차례로 갈아요.',
      water: '물뿌리개를 기울여 한 자리씩 물을 줘요.',
      sow: crop === 'rice' ? '모를 한 포기씩 줄에 맞춰 심어요.' : crop === 'potato' ? '씨감자를 한 자리씩 묻어요.' : '씨앗을 한 자리씩 떨어뜨려요.',
      weed: '괭이로 흙을 파서 잡초를 뿌리째 뽑아요.',
      fert: '비료를 줄마다 고루 뿌려요.',
      flood: '물꼬를 여니 수로의 물이 논으로 천천히 들어와요.',
      drain: '물꼬를 여니 논물이 천천히 빠져요.',
      harvest: '낫으로 한 포기씩 베어 거둬요.',
    }[act];
  }
  async function work(id, act, { crop = null, machine = false } = {}) {
    if (busy) return;
    busy = true;
    const p = plotById(id), before = plotData(id) || {};
    const slow = slowOn() && v.fieldIsle && v.fieldIsle.play && modal.isOpen;
    if (slow) v.fieldIsle.hold(id);
    try {
      const r = await rpc('kids_field_work', { p_token: getToken(), p_plot: id, p_act: act, p_crop: crop, p_machine: machine });
      apply(r, { animate: true });
      const s = plotData(id) || {};
      const from = act === 'plough' ? before.pr || 0 : act === 'water' ? before.wr || 0 : act === 'harvest' ? before.hv || 0 : 0;
      const rows = [];
      for (let i = from; i < from + Math.max(1, r.rows || 1) && i < 4; i++) rows.push(i);
      if (slow) {
        // 창을 닫고 그 땅 쪽을 가까이 본다. 다 보면 보던 화면으로 돌려놓고 창을 다시 연다
        modal.close();
        const me = v.player && v.player.root.position, near = me && Math.hypot(me.x - p.door.x, me.z - p.door.z) < 6;
        // 주민이 땅을 가리지 않게 땅 건너편에서 주민 쪽으로 비스듬히, 조금 위에서 본다
        let face = null, zoom = null, elev = null;
        if (near && v.faceView && v.view && v.view.play) {
          face = v.faceView(Math.atan2(p.x - p.door.x, p.z - p.door.z) + (innerWidth < innerHeight ? 0.1 : 0.45) * (p.side || 1)); // 세로 화면은 거의 마주 보게
          zoom = v.view.play.zoom; elev = v.view.play.elev;
          v.view.play.elev = elev + 0.3;
          document.body.classList.add('field-working'); // 문 앞 '돌보기' 말풍선이 땅을 가리지 않게 잠깐 숨긴다
          v.setZoom(Math.min(zoom, 0.7));
          if (v.shiftView) v.shiftView(0.2); // 주민 앞(화면 아래쪽)의 땅이 화면 가운데에 오게
        }
        const cap = slowCaption(act, machine, crop);
        if (cap) toast(`${cap}`, 3600);
        await v.fieldIsle.play(id, act, { machine, rows, crop });
        if (face != null) { v.faceView(face); v.view.play.elev = elev; v.setZoom(zoom); if (v.shiftView) v.shiftView(0); }
        document.body.classList.remove('field-working');
      } else if (v.fieldIsle) v.fieldIsle.fx(id, act, { machine, rows });
      if (act === 'harvest') {
        sfx.success();
        if (r.done) {
          confetti();
          const total = (before.yt || before.est || 0);
          const worth = HARVEST[r.crop] ? Math.floor(total / HARVEST[r.crop].sell) : 0;
          toast(`${pj(p.name, '을', '를')} 다 거뒀어요! ${r.crop === 'rice' ? '거둔 벼를 방앗간에서 찧어 ' : ''}${nameOf(r.crop)} 모두 ${total}${unitOf(r.crop)}가 수확 바구니에 담겼어요.${worth ? ` 처음 시세로 팔면 열매 ${worth}개예요.` : ''} ${giftLine()}`, 6400);
        } else toast(`${nameOf(r.crop)} ${r.got}${unitOf(r.crop)}를 거뒀어요 (${s.hv}/4줄).`, 2600);
      } else {
        sfx.pop ? sfx.pop() : sfx.success();
        const msg = {
          plough: machine ? '경운기로 땅을 한 번에 갈았어요!' : (s.pr || 0) >= 4 ? `땅을 다 갈았어요! 이제 ${p.kind === 'paddy' ? '물꼬를 열어 물을 대요' : '씨를 뿌려요'}.` : `괭이로 한 줄 갈았어요 (${s.pr}/4줄).`,
          flood: r.wact === 'refill' ? '다시 물을 댔어요! 이삭이 패고 꽃가루받이를 할 때는 물이 넉넉해야 해요.' : '수로의 물을 논에 댔어요. 이제 모를 심어요(모내기).',
          drain: r.wact === 'mid' ? '물꼬를 열어 논물을 뺐어요(중간 물떼기). 논바닥이 마르며 실금이 가면 뿌리가 땅속 깊이 뻗어 튼튼해져요.' : '거두기 전에 논물을 다 뺐어요. 이제 벼가 다 자라면 거둬요!',
          sow: crop === 'rice' ? `모를 심었어요! ${Math.round((s.need || 144) / 24)}일 뒤에 거둬요.` : `${cropWord(crop)} ${crop === 'potato' ? '씨감자를 심었어요' : '씨를 뿌렸어요'}! ${Math.round((s.need || 72) / 24)}일 뒤에 거둬요.`,
          water: r.done ? `밭 한 칸에 물을 다 줬어요! (물 ${s.wn}번)` : `한 줄에 물을 줬어요 (${s.wr}/4줄).`,
          weed: `잡초를 뽑았어요! ${s.weeds ? `남은 잡초 ${s.weeds}포기` : '이제 잡초가 없어요.'}`,
          fert: '비료를 줬어요. 거둘 양이 늘어요!',
        }[act];
        if (msg) toast(msg, 2800);
      }
      if (slow && !modal.isOpen) { // 일한 땅 창을 다시 연다 (그사이 다른 창을 열었거나 멀리 갔으면 그대로 둔다)
        const me = v.player && v.player.root.position;
        if (!me || Math.hypot(me.x - p.door.x, me.z - p.door.z) < 6) { busy = false; openPlot(id); }
      }
    } catch (e) {
      if (slow && v.fieldIsle) v.fieldIsle.release(id);
      document.body.classList.remove('field-working');
      if (e.code === 'SESSION') { modal.close(); onSessionLost(); return; }
      toast(message(e), 3200);
      try { await load(); } catch (e2) { /* 그대로 */ }
    } finally { busy = false; redraw(); }
  }
  async function demoDay(id) {
    if (busy) return;
    busy = true;
    try { apply(await rpc('kids_field_demo_day', { p_token: getToken(), p_plot: id }), { animate: true }); toast('하루가 지났어요 (체험판).', 2000); } catch (e) { toast(message(e), 2600); } finally { busy = false; redraw(); }
  }

  async function demoFruits() {
    if (busy) return;
    busy = true;
    try { apply(await rpc('kids_field_demo_fruits', { p_token: getToken() })); toast('체험판 열매 50개를 받았어요.', 2000); } catch (e) { toast(message(e), 2600); } finally { busy = false; redraw(); }
  }

  // ---------- 농기구 가게 ----------
  function openTools() {
    if (body && body.isConnected && modal.isOpen) { view = toolsView; redraw(); return; }
    show('🧰 농기구 가게', toolsView);
  }
  function toolsView() {
    const rows = Object.keys(TOOLS).map((id) => {
      const t = TOOLS[id], pr = price('tools', id), hand = pr.hand;
      let acts;
      if (owns(id)) acts = h('p', { class: 'bank-good' }, '가지고 있어요');
      else if (rented(id)) acts = h('p', { class: 'bank-good' }, '오늘 빌렸어요 (밤 12시까지)');
      else acts = h('div', { class: 'acts' },
        hand ? h('button', { class: 'btn btn-go btn-small', type: 'button', disabled: data.fruits < pr.buy, onclick: () => toolAct(id, 'buy') }, `사기 (열매 ${pr.buy}개)`) : null,
        h('button', { class: 'btn btn-soft btn-small', type: 'button', disabled: data.fruits < pr.rent, onclick: () => toolAct(id, 'rent') }, `오늘 빌리기 (열매 ${pr.rent}개)`));
      return h('div', { class: 'shop-item fd-tool' + (hand ? '' : ' machine') }, toolIcon(id),
        h('div', {}, h('b', {}, t.name), h('p', {}, t.job), hand ? h('p', { class: 'note' }, `${Math.ceil(pr.buy / pr.rent)}일보다 오래 쓸 거라면 사는 편이 열매가 덜 들어요.`) : null), acts);
    });
    return [top(),
      h('p', {}, '손 도구는 한 줄씩 일하고, 농기계는 한 칸을 한 번에 해요. 농기계는 값이 비싸서 사지 않고 필요한 날만 빌려 써요.'),
      h('div', { class: 'shop-list' }, rows),
      h('p', { class: 'note' }, '빌린 도구는 오늘 밤 12시까지 써요. 실제로도 우리나라 여러 시·군의 농업기술센터가 농가에 농기계를 빌려줘요.'),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => modal.close() }, '닫기'))];
  }
  async function toolAct(id, act) {
    if (busy) return;
    busy = true;
    try {
      apply(await rpc('kids_field_tool', { p_token: getToken(), p_tool: id, p_act: act }));
      sfx.success();
      toast(act === 'buy' ? `${josa(TOOLS[id].name, '을', '를')} 샀어요! 이제 계속 쓸 수 있어요.` : `${josa(TOOLS[id].name, '을', '를')} 오늘 하루 빌렸어요.`, 2800);
    } catch (e) {
      if (e.code === 'SESSION') { modal.close(); onSessionLost(); return; }
      toast(message(e), 3200);
    } finally { busy = false; redraw(); }
  }

  // ---------- 들판 관리소 ----------
  function openOffice() { show('🏡 들판 관리소', officeView); }
  function officeView() {
    const c = conf(), my = mine(), now = nowMs();
    const chip = (s) => {
      const p = plotById(s.id);
      const st = !s.held ? '빈 땅' : s.mine ? (s.c ? `내 땅 · ${cropWord(s.c)}${s.ripe ? ' 다 자람' : ''}` : '내 땅') : `${s.owner || '친구'}${s.c ? ` · ${cropWord(s.c)}` : ''}`;
      return h('button', { class: 'fd-plot' + (s.mine ? ' mine' : s.held ? ' taken' : ' free') + (p.kind === 'paddy' ? ' paddy' : ''), type: 'button', onclick: () => { view = () => plotView(s.id, true); redraw(); } },
        h('b', {}, p.name), h('span', {}, st));
    };
    const list = data.plots || [];
    return [top(),
      h('p', {}, `들판에는 밭 16칸과 논 8칸이 있어요. 땅을 사면(열매 ${c.buy}개) 계속 내 땅이고, 빌리면 7일마다 열매 ${c.rent}개를 내요. 한 사람이 ${c.max}칸까지 가질 수 있어요.`),
      my.length ? h('section', { class: 'bank-sec' }, h('h3', {}, '내 땅'), h('div', { class: 'fd-mine' }, my.map((s) => mineRow(s, now)))) : null,
      h('h3', { class: 'fd-h' }, '밭'), h('div', { class: 'fd-plots' }, list.filter((s) => s.kind === 'dry').map(chip)),
      h('h3', { class: 'fd-h' }, '논'), h('div', { class: 'fd-plots' }, list.filter((s) => s.kind === 'paddy').map(chip)),
      h('details', { class: 'fd-how' }, h('summary', {}, '농사는 이렇게 지어요'), guideCard('field', { compact: true }),
        h('ul', { class: 'fd-facts' },
          ...Object.keys(FIELD_CROPS).map((cid) => { const cp = price('crops', cid); return h('li', {}, `${cropWord(cid)}: ${FIELD_CROPS[cid].seed} 열매 ${cp.seed}개, ${Math.round(cp.need / 24)}일, 잘 가꾸면 ${nameOf(cid)} ${cp.base}${unitOf(cid)}${cp.kind === 'paddy' ? ' (논)' : ''}`); }),
          h('li', {}, '밭은 물을 한 번도 안 주면 거둘 양이 40% 줄고, 한 번 주면 20% 줄어요. 논은 중간 물떼기와 다시 물 대기를 둘 다 안 하면 40%, 하나만 하면 20% 줄어요. 비료를 주면 25% 늘고, 남은 잡초 하나마다 10% 줄어요.'),
          h('li', {}, '논물 관리: 모내기 뒤 하루 반이 지나면 논물을 빼요(중간 물떼기, 4일 반이 되기 전까지). 반나절이 지나면 다시 물을 대요. 5일째부터 거두기 전에 논물을 다 빼요. 물이 차 있으면 거두지 못해요.'))),
      h('p', { class: 'note fd-learn' }, '"땅을 권고하사 물을 대어 심히 윤택케 하시며 하나님의 강에 물이 가득하게 하시고 이 같이 땅을 예비하신 후에 저희에게 곡식을 주시나이다" (시편 65편 9절)'),
      demo ? h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => demoFruits() }, '🍎 체험판에서만: 들판을 해 볼 열매 50개 받기')) : null,
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => modal.close() }, '닫기'))];
  }

  // 내 땅 한 줄: 이름, 산 땅인지 빌린 땅인지, 지금 할 일, 가기 단추 (관리소와 땅 창에서 함께 쓴다)
  function todoOf(s, now) {
    const step = stepOf(s);
    return s.ripe ? '다 자랐어요! 거둘 차례' : s.c ? `${cropWord(s.c)} ${Math.min(100, Math.round(((now - s.s) / 3600000 / (s.need || 72)) * 100))}%` : step === 'plough' ? '땅을 갈 차례' : step === 'flood' ? '물을 댈 차례' : '심을 차례';
  }
  function mineRow(s, now) {
    const p = plotById(s.id);
    return h('div', { class: 'fd-mine-row' }, h('b', {}, p.name), h('span', {}, `${s.how === 'own' ? '산 땅' : `빌린 땅 · ${dateText(s.until)}까지`} · ${todoOf(s, now)}`),
      h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => { modal.close(); goPlace('fp_' + s.id); } }, '가기'));
  }
  // 땅 창 아래 '내 다른 땅': 관리소에 돌아가지 않고 내 땅을 차례로 돌아본다 (2027-01-02 건의 194번)
  function otherMine(id) {
    const rest = mine().filter((s) => s.id !== id);
    if (!rest.length) return null;
    const now = nowMs();
    return h('section', { class: 'bank-sec fd-next' }, h('h3', {}, '🚩 내 다른 땅 둘러보기'),
      h('p', { class: 'note' }, '들판에서 빨간 깃발이 꽂힌 땅이 내 땅이에요.'),
      h('div', { class: 'fd-mine' }, rest.map((s) => mineRow(s, now))));
  }

  // ---------- 문, 알림판, 비 ----------
  function onDoor(id) {
    if (id === 'field_tools') { openTools(); return true; }
    if (id === 'field_office') { openOffice(); return true; }
    if (String(id).startsWith('fp_')) { openPlot(Number(id.slice(3))); return true; }
    return false;
  }
  function promptAct(id) {
    if (!String(id).startsWith('fp_')) return '들어가기';
    const s = plotData(Number(id.slice(3)));
    return s && s.mine ? '돌보기' : '보기';
  }
  // 알림판 '오늘 할 일': 내 땅에서 지금 할 일
  async function mission() {
    try { await load(); } catch (e) { return null; }
    const my = mine();
    if (!my.length) return null;
    const now = nowMs(), jobs = [];
    for (const s of my) {
      const p = plotById(s.id), st = stepOf(s);
      if (s.how === 'rent' && s.until - now < 86400000) jobs.push(`${p.name} 빌린 기간이 ${s.until > now ? '곧 끝나요' : '끝났어요'}`);
      if (s.ripe) jobs.push(`${p.name} ${p.kind === 'paddy' && s.fl ? '논물 빼고 거두기' : '거두기'}`);
      else if (!s.c) jobs.push(`${p.name} ${st === 'plough' ? '땅 갈기' : st === 'flood' ? '물 대기' : '심기'}`);
      else {
        const cp = price('crops', s.c);
        if (p.kind !== 'paddy' && (s.wn || 0) < (cp.water || 2) && (s.wr || !s.wt || now - s.wt >= 12 * 3600000)) jobs.push(`${p.name} 물 주기`);
        const pa = p.kind === 'paddy' ? paddyNow(s, now) : null;
        if (pa) jobs.push(`${p.name} ${pa === 'mid' ? '중간 물떼기' : pa === 'refill' ? '다시 물 대기' : '거두기 전 물 빼기'}`);
        if (s.weeds) jobs.push(`${p.name} 김매기`);
      }
    }
    return { icon: '🌾', title: '들판 돌보기', sub: jobs.length ? jobs.slice(0, 3).join(', ') : '잘 자라고 있어요', done: !jobs.length, state: jobs.length ? '할 일 있음' : '잘 자람', go: () => goPlace(my[0] ? 'fp_' + my[0].id : 'field_office') };
  }
  // 비가 오면 내 밭에 물을 준다 (서버가 셈한다). 물을 준 칸 수를 돌려준다
  async function rain() {
    try {
      if (!data) await load();
      if (!mine().some((s) => s.kind === 'dry' && s.c && !s.ripe)) return 0;
      const r = await rpc('kids_field_rain', { p_token: getToken() });
      apply(r);
      return r.rained || 0;
    } catch (e) { return 0; }
  }

  return { load, onDoor, promptAct, mission, rain, openOffice, openTools, openPlot, get data() { return data; } };
}
