// 진숲 어린이 마을 — 기름통과 진숲 주유소 (2026-12-25)
// 오토바이와 자동차는 달린 만큼 기름이 준다. 기름통은 하나이고 어느 차를 타든 함께 쓴다. 자전거와 등에 타는 동물은 기름이 들지 않는다.
// 기름이 떨어져도 멈추지 않고 걷는 빠르기로 간다(world.js setFuelOut). 경주에서는 기름을 쓰지 않는다.
// 숫자와 값은 서버(sql/2026-12-25-oil.sql kids_fuel, kids_fuel_buy)가 정하고, 화면은 달린 거리를 모아 알린다.
import { h, toast, modal } from './ui.js';
import { sfx } from './sound.js';
import { message } from './api.js';
import { FUEL, isEngine } from './oil-data.js';

const SEND_M = 400, SEND_MS = 60000; // 이만큼 달리거나 이만큼 지나면 서버에 알린다

export function createOil({ village, rpc, getToken, onFruits = () => {}, onSessionLost = () => {}, openSheet, enabled = () => true, goPlace = () => {}, hasEngine = () => true, say = () => {}, openShop = () => {} }) {
  let data = null, pend = 0, busy = false, sending = false, lastSent = 0, told = 0, body = null, anim = 0;
  const btn = document.getElementById('hudFuel');
  const cap = () => (data && data.cap) || FUEL.cap;
  const left = () => (data ? Math.max(0, Math.min(cap(), Number(data.m) - pend)) : cap());
  const pct = () => left() / cap();
  const on = () => enabled() && !!data && data.on !== false;
  const km = (m) => { const v = Math.round(m / 100) / 10; return v < 0.1 ? '0' : Number.isInteger(v) ? String(v) : v.toFixed(1); };

  function paint() {
    const riding = on() && isEngine(village.ride), k = pct();
    if (btn) {
      btn.hidden = !riding;
      if (riding) {
        const lv = k <= 0.001 ? 'out' : k <= FUEL.low ? 'low' : 'ok';
        btn.className = 'belly fuel ' + lv;
        btn.replaceChildren(h('span', { 'aria-hidden': 'true' }, '⛽'), h('span', { class: 'bb', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.round(k * 100)}%;background:${lv === 'ok' ? '#F0A23C' : '#E8604C'}` })));
        btn.setAttribute('aria-label', `남은 기름 ${Math.round(k * 100)}퍼센트. 누르면 기름통을 봐요`);
        btn.title = `기름 ${Math.round(k * 100)}%`;
      }
    }
    village.setFuelOut(on() && k <= 0.001);
  }
  function apply(r) {
    if (!r) return;
    data = r;
    if (Number.isInteger(r.fruits)) onFruits(r.fruits);
    if (village.oilIsle) village.oilIsle.setFuel(r);
    paint();
  }
  async function load() {
    if (!enabled()) { data = null; paint(); return; }
    try { apply(await rpc('kids_fuel', { p_token: getToken(), p_m: 0 })); lastSent = Date.now(); told = pct() > FUEL.low ? 0 : pct() > 0.001 ? 1 : 2; } catch (e) { if (e.code === 'SESSION') onSessionLost(); }
  }
  async function send() {
    if (sending || !data || pend < 1 || !getToken() || !enabled()) return;
    sending = true;
    lastSent = Date.now();
    const m = Math.round(pend);
    try { const r = await rpc('kids_fuel', { p_token: getToken(), p_m: m }); pend = Math.max(0, pend - m); apply(r); } catch (e) { if (e.code === 'SESSION') onSessionLost(); } finally { sending = false; }
  }
  // 달린 거리 (world.js on.onDrive). 화면은 바로 줄이고 서버에는 모아서 알린다
  let lastPct = -1;
  function drive(m) {
    if (!on()) return;
    pend += m;
    const k = pct(), p = Math.round(k * 100);
    if (p !== lastPct) { lastPct = p; paint(); }
    if (k <= 0.001 && told < 2) { told = 2; sfx.bonk(); say('푸르르… 기름이 없어요'); toast('기름이 다 떨어졌어요. 천천히 갈 수는 있어요. 둘레 길 가 진숲 주유소에서 기름을 넣어요!', 5200); send(); } else if (k <= FUEL.low && told < 1) { told = 1; sfx.tick(); toast('⛽ 기름이 얼마 남지 않았어요. 진숲 주유소에 들러 봐요.', 4200); }
    if (pend >= SEND_M || Date.now() - lastSent > SEND_MS) send();
  }
  function onRide(n) { paint(); if (!n) send(); }

  // ---------- 창 ----------
  function tankEl(k) {
    const fill = h('i', { style: `height:${Math.round(k * 100)}%` }), num = h('b', {}, `${Math.round(k * 100)}%`);
    return { el: h('div', { class: 'fuel-tank', role: 'img', 'aria-label': `기름통 ${Math.round(k * 100)}퍼센트` }, fill, h('span', { class: 'ft-half', 'aria-hidden': 'true' }), num), fill, num };
  }
  const price = () => (data && data.price) || 1;
  const need = () => Math.ceil((cap() - left()) / ((data && data.per) || FUEL.per)); // 가득 채우려면 반 통 몇 번
  function top(k) {
    const T = tankEl(k);
    return { T, el: h('div', { class: 'fuel-top' }, T.el, h('div', {},
      h('b', { class: 'fuel-t' }, k > 0.97 ? '기름이 가득해요' : k <= 0.001 ? '기름이 다 떨어졌어요' : k <= FUEL.low ? '기름이 얼마 없어요' : `${km(left())}km 더 달릴 수 있어요`),
      h('span', {}, `가득 채우면 ${km(cap())}km를 달려요. 오토바이와 자동차가 기름통 하나를 함께 써요.`))) };
  }
  function draw(note = null) {
    if (!body || !body.isConnected) return;
    if (!data) { body.replaceChildren(h('p', { class: 'fb-empty' }, '주유소가 아직 열리지 않았어요.')); return; }
    const k = pct(), n = need(), full = k >= 0.97, P = price(), out = [h('div', { class: 'bank-top' }, h('span', { class: 'pill' }, `🍎 가진 열매 ${data.fruits}개`), h('span', { class: 'pill' }, `🛢️ 주유소에 남은 기름 ${data.stock}통`))];
    const t = top(k);
    out.push(t.el);
    if (note) out.push(h('p', { class: 'bank-good' }, note));
    if (data.on === false) out.push(h('p', { class: 'bank-good' }, '지금은 기름 없이도 달릴 수 있어요. 주유소는 쉬어요.'));
    else if (!hasEngine()) {
      out.push(h('p', {}, '기름으로 가는 탈것은 오토바이와 자동차예요. 아직 없으면 열매 상점에서 볼 수 있어요. 자전거는 기름이 없어도 달려요.'),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-soft', type: 'button', onclick: () => { modal.close(); openShop(); } }, '🛒 탈것 구경하기')));
    } else {
      const buy = (x, label, cls) => h('button', { class: `btn ${cls}`, type: 'button', disabled: busy || full || data.fruits < x * P, onclick: () => fill(x) }, label, h('small', {}, ` 🍎 ${x * P}개`));
      out.push(h('div', { class: 'row fuel-buy' }, buy(1, '⛽ 반 통 넣기', n > 1 ? 'btn-soft' : 'btn-go'), n > 1 ? buy(n, '⛽ 가득 넣기', 'btn-go') : null),
        full ? h('p', { class: 'note' }, '아직 가득 차 있어서 넣을 자리가 없어요. 조금 더 달리고 와요.') : data.fruits < P ? h('p', { class: 'note' }, '열매가 모자라요. 마을 일이나 말씀 활동으로 열매를 모아 봐요.') : null);
    }
    out.push(h('p', { class: 'note' }, `기름 값 가운데 세금은 마을 살림에, 나머지는 진숲 정유 통장에 들어가요. 이 기름은 진숲 정유소에서 친구들이 원유를 데워 나눈 거예요.`),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { modal.close(); goPlace('co_oil'); } }, '🛢️ 진숲 정유소 가 보기'),
        h('button', { class: 'btn btn-plain', type: 'button', onclick: () => modal.close() }, '닫기')));
    body.replaceChildren(...out.filter(Boolean));
    return t.T;
  }
  async function open() {
    body = h('div', { class: 'talk bank fuel-sheet' }, h('p', { class: 'fb-empty' }, '기름통을 살피는 중…'));
    openSheet('⛽ 진숲 주유소', body, 'bank-sheet');
    if (pend >= 1) await send();
    await load();
    draw();
  }
  async function fill(n) {
    if (busy) return;
    busy = true;
    const k0 = pct();
    draw();
    try {
      if (pend >= 1) await send();
      const r = await rpc('kids_fuel_buy', { p_token: getToken(), p_n: n });
      busy = false; told = 0; pend = 0;
      apply(r);
      const T = draw(`${pct() >= 0.99 ? '기름을 가득' : '기름 반 통을'} 넣었어요. 이제 ${km(left())}km를 달릴 수 있어요!`);
      sfx.fruit();
      if (T) { // 기름이 차오르는 모습
        const k1 = pct(), t0 = performance.now();
        cancelAnimationFrame(anim);
        const step = (t) => { const q = Math.min(1, (t - t0) / 1400), e = k0 + (k1 - k0) * (1 - (1 - q) ** 2); T.fill.style.height = `${e * 100}%`; T.num.textContent = `${Math.round(e * 100)}%`; if (q < 1 && T.fill.isConnected) anim = requestAnimationFrame(step); };
        anim = requestAnimationFrame(step);
      }
      say('기름 넣었어요! 부릉부릉');
    } catch (e) {
      busy = false;
      if (e.code === 'SESSION') { modal.close(); onSessionLost(); return; }
      toast(message(e), 3000);
      draw();
    }
  }
  if (btn) btn.addEventListener('click', () => { if (pct() <= FUEL.low) { toast(`기름이 ${km(left())}km만큼 남았어요. 진숲 주유소로 가요.`, 2600); goPlace('gas'); } else open(); });
  return { load, drive, onRide, open, paint, reset: () => { data = null; pend = 0; told = 0; lastPct = -1; paint(); }, get data() { return data; }, left, pct };
}
