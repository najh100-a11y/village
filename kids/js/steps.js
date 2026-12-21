// 진숲 어린이 마을 — 말씀 계단 (2026-12-22)
// 언덕 기슭 문에서 시작한다. 말씀 한 절을 쓰면 계단 세 단을 오르고 그 절의 등불이 켜진다. 여덟 절을 다 쓰면 꼭대기에 닿는다.
// 쓰는 방법은 둘: 글자판으로 쓰기, 낱말을 차례대로 누르기(글자판이 서툰 동생들). 띄어쓰기와 문장 부호는 틀려도 된다.
// 어디까지 썼는지는 이 기기에 아이마다 남는다. 한 줄을 다 쓰면 하루에 한 번 열매 2개를 받는다(서버 kids_steps_done. 2026-12-22 목사님이 정했다).
import * as THREE from './three.module.min.js';
import { h, confetti } from './ui.js';
import { sfx } from './sound.js';
import { message } from './api.js';
import { HILL, stairPoint, groundY } from './isles.js';
import { VERSE_STEPS } from './hillisle.js';
import { STAIRS, stairIndex, compare, letters } from './hill-data.js';

const RUN = (HILL.r0 - HILL.r1) / HILL.steps;
const standAt = (n) => (n <= 0 ? HILL.r0 + 0.75 : HILL.r0 - (n * VERSE_STEPS - 0.5) * RUN); // 말씀 n절을 쓴 뒤 서는 곳 (가운데에서 거리)

export function createSteps({ v, ui, begin, stopAll, portrait, live, onCelebrate, toast, myId, rpc, getToken, lost, features = () => ({}), setFruits = null }) {
  const key = () => `kv.steps.${myId() || 'me'}`;
  const mem = {}; // 저장이 안 되는 기기에서도 이번에는 이어서
  const read = () => { try { return { ...mem, ...(JSON.parse(localStorage.getItem(key()) || '{}') || {}) }; } catch (e) { return { ...mem }; } };
  const save = (id, n) => { mem[id] = n; try { localStorage.setItem(key(), JSON.stringify({ ...read(), [id]: n })); } catch (e) { /* 이번에만 */ } };
  // 내가 켠 등불을 언덕에 보인다
  const sync = () => { if (v.hillIsle) { const s = read(); v.hillIsle.setLit(Object.fromEntries(STAIRS.map((S) => [S.id, Math.max(0, Math.min(S.v.length, Number(s[S.id]) || 0))]))); } };

  function open(id) {
    const si = stairIndex(id), S = STAIRS[si];
    if (!S || !v.player) return;
    stopAll();
    const pl = v.player, deg = (HILL.stairs[si] * Math.PI) / 180, ox = Math.cos(deg), oz = Math.sin(deg), rot = Math.atan2(-ox, -oz);
    let n = Number(read()[id]) || 0;
    if (n >= S.v.length) n = 0; // 다 쓴 계단은 처음부터 한 번 더 (켜진 등불은 그대로)
    let lit = Number(read()[id]) || 0;
    let d = standAt(n), goal = d, ph = 0, top = false, mode = 'type';
    try { mode = localStorage.getItem('kv.steps.mode') === 'word' ? 'word' : 'type'; } catch (e) { /* 그대로 */ }
    pl.drop();
    const put = () => { const p = stairPoint(si, d), y = groundY(p.x, p.z); pl.root.position.set(p.x, y, p.z); return y; };
    const tell = () => { const p = stairPoint(si, goal); v.placePlayer(p.x, p.z, rot, 0); put(); };
    const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
    const aim = () => {
      const p = pl.root.position, far = portrait() ? 1.35 : 1;
      cam.look.set(p.x - ox * 1.6, p.y + 1.2, p.z - oz * 1.6);
      cam.pos.set(p.x + (ox * 7.4 - oz * 2.6) * far, p.y + 4.3 * far, p.z + (oz * 7.4 + ox * 2.6) * far);
    };
    const game = { cam, camSpeed: 3, cover: { top: 0, bottom: 0 } };
    tell(); aim();
    const walkPose = (av) => {
      const sw = Math.sin(ph) * (Math.abs(goal - d) > 0.02 ? 1 : 0);
      av.legs[0].rotation.x = sw * 0.8; av.legs[1].rotation.x = -sw * 0.8; av.arms[0].rotation.x = -sw * 0.6; av.arms[1].rotation.x = sw * 0.6;
    };
    game.update = (dt) => {
      if (Math.abs(goal - d) > 0.005) { const s = Math.min(Math.abs(goal - d), dt * 1.5); d += Math.sign(goal - d) * s; const k = Math.floor(ph / Math.PI); ph += dt * 10; if (Math.floor(ph / Math.PI) !== k) sfx.step('', false); }
      put(); aim();
      const box = ui.panel && ui.panel.getBoundingClientRect();
      game.cover.top = box && box.height ? Math.min(window.innerHeight * 0.6, box.bottom) : 0;
    };
    game.stop = () => { document.body.classList.remove('hill-steps'); pl.pose = null; sync(); };
    begin('steps', S.name, game);
    document.body.classList.add('hill-steps');
    pl.pose = walkPose;
    ui.setMain('', { hidden: true, onClick: null });
    const prize = h('div', { class: 'hs-prize', 'aria-live': 'polite' });
    draw(false);

    function setMode(m) { mode = m; try { localStorage.setItem('kv.steps.mode', m); } catch (e) { /* 이번에만 */ } draw(true); }
    function draw(focus) {
      if (!live(game)) return;
      const [ref, text] = S.v[n];
      const dots = h('div', { class: 'hs-dots', role: 'img', 'aria-label': `여덟 절 가운데 ${n}절을 썼어요` }, S.v.map((_, i) => h('i', { class: i < n ? 'on' : i === n ? 'now' : '' })));
      const tabs = h('div', { class: 'hs-tabs' }, [['type', '⌨️ 글자판으로 쓰기'], ['word', '👆 낱말 차례로 누르기']].map(([m, t]) => h('button', { type: 'button', 'aria-pressed': String(mode === m), onclick: () => { if (mode !== m) setMode(m); } }, t)));
      const body = mode === 'type' ? typing(text, focus) : words(text);
      ui.setPanel(h('div', { class: 'hs-card' }, h('div', { class: 'hs-head' }, h('b', {}, `${S.icon} ${ref}`), dots), n === 0 ? h('p', { class: 'hs-about' }, `${S.about} 한 절을 쓰면 세 단을 올라가요.${features().steps ? ` 꼭대기까지 오르면 하루에 한 번 열매 ${features().steps}개를 받아요.` : ''}`) : null, body, tabs));
    }

    // 글자판으로 쓰기: 맞은 글자는 초록, 틀린 곳은 붉게
    function typing(text, focus) {
      const show = h('p', { class: 'hs-verse' });
      const inp = h('textarea', { class: 'hs-input', rows: 2, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: '위 말씀을 여기에 써요', 'aria-label': '말씀 쓰기' });
      const paint = () => {
        const c = compare(text, inp.value);
        let i = 0;
        show.replaceChildren(...text.split(' ').flatMap((w, wi) => [wi ? ' ' : '', h('span', { class: 'hs-w' }, [...w].map((ch) => { const cls = i < c.ok ? 'ok' : i === c.bad ? 'bad' : i === c.ok ? 'cur' : ''; i++; return h('span', { class: cls }, ch); }))]));
        return c;
      };
      let last = 0;
      inp.addEventListener('input', () => { const c = paint(); if (c.ok > last) sfx.tick(); last = c.ok; if (c.done) { inp.disabled = true; pass(); } });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); e.stopPropagation(); });
      inp.addEventListener('paste', (e) => { e.preventDefault(); toast('한 글자씩 직접 써 봐요!', 1800); });
      paint();
      if (focus || matchMedia('(pointer: fine)').matches) setTimeout(() => { if (inp.isConnected) inp.focus({ preventScroll: true }); }, 30);
      return h('div', { class: 'hs-body' }, show, inp);
    }

    // 낱말 차례로 누르기: 섞인 낱말을 말씀 차례대로 누른다
    function words(text) {
      const W = text.split(' '), order = W.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      let k = 0;
      const show = h('p', { class: 'hs-verse' }), pool = h('div', { class: 'hs-pool' });
      const paint = () => show.replaceChildren(...W.flatMap((w, i) => [i ? ' ' : '', h('span', { class: 'hs-w ' + (i < k ? 'ok' : i === k ? 'cur' : '') }, w)]));
      pool.append(...order.map((oi) => {
        const b = h('button', { type: 'button', 'data-quiet': '' }, W[oi]);
        b.addEventListener('click', () => {
          if (W[oi] !== W[k]) { sfx.bonk(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } // 같은 낱말이 두 번 나오면 어느 것을 눌러도 된다
          b.disabled = true; k++; sfx.tick(); paint();
          if (k === W.length) pass();
        });
        return b;
      }));
      paint();
      return h('div', { class: 'hs-body' }, show, pool);
    }

    function pass() {
      if (!live(game) || top) return;
      n++;
      sfx.success();
      goal = standAt(n);
      { const p = stairPoint(si, goal); if (v.on.onLocalStop) v.on.onLocalStop({ x: +p.x.toFixed(2), z: +p.z.toFixed(2) }); } // 친구 화면에서도 한 칸 올라간다
      if (n > lit) { lit = n; save(id, n); v.hillIsle.setLit({ ...litNow(), [id]: n }); }
      if (n < S.v.length) { ui.banner('등불이 켜졌어요!', `${n}절 썼어요 · ${S.v.length - n}절 남았어요`, 1300); draw(true); return; }
      top = true;
      ui.setPanel(h('div', { class: 'hs-card' }, h('p', { class: 'result-big' }, `${S.name}을 다 올랐어요!`), h('p', {}, `${S.book} 말씀 여덟 절을 모두 썼어요. 꼭대기에서 야곱의 사닥다리도 만나 봐요.`),
        prize, h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: finish }, '꼭대기로 가기'))));
      claim();
      confetti(); onCelebrate();
    }
    // 열매 받기: 하루에 한 번. 연결이 끊겨 못 받았으면 그 자리에서 다시 받는다
    async function claim() {
      if (!features().steps) return;
      prize.replaceChildren(h('p', {}, '열매를 받고 있어요…'));
      try {
        const r = await rpc('kids_steps_done', { p_token: getToken(), p_stair: id });
        if (setFruits) setFruits(r.fruits);
        prize.replaceChildren(h('p', {}, r.gained ? h('b', {}, `🍎 열매 ${r.gained}개를 받았어요!`) : '오늘 말씀 계단 열매는 벌써 받았어요. 내일 또 올라와요!'));
      } catch (e) {
        if (lost(e)) return;
        prize.replaceChildren(h('p', {}, message(e)), h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: claim }, '열매 다시 받기'));
      }
    }
    const litNow = () => { const s = read(); return Object.fromEntries(STAIRS.map((q) => [q.id, Number(s[q.id]) || 0])); };
    function finish() { const p = stairPoint(si, HILL.r1 - 1.1); stopAll(); v.placePlayer(p.x, p.z, rot, HILL.H); }
    game.debug = () => ({ n, d, goal, id, need: letters(S.v[Math.min(n, 7)][1]).length }); // 시험용
  }
  return { open, sync };
}
