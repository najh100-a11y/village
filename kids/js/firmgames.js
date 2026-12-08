// 진숲 어린이 마을 — 새 회사 셋의 일 놀이 (2026-12-08)
// 자동차 조립(진숲 자동차): 정해진 차례대로 부품을 단다. 1913년 포드 공장의 조립 라인처럼 한 단계씩.
// 길 메우기(진숲 건설): 부스러기 쓸기 → 아스팔트 알맞게 붓기 → 쿵쿵 다지기.
// 배 고치기(망치질)와 따개비 떼기(문지르기)는 works.js의 망치질, 문질러 닦기 놀이를 같이 쓴다.
// 놀이가 끝나면 finish(j)를 부르고, 품삯과 장부는 모두 서버(kids_job_done)가 셈한다.
import { h } from './ui.js';
import { sfx } from './sound.js';

const buzz = (ms = 18) => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* 그대로 */ } };
const shake = (el) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };

// ---------- 자동차 조립 ----------
const PARTS = [
  { id: 'frame', name: '뼈대', icon: '🔩', say: '뼈대를 받침 위에 놓았어요.' },
  { id: 'wheel', name: '바퀴', icon: '⚫', say: '바퀴를 달았어요.', n: 4 },
  { id: 'body', name: '몸체', icon: '🚗', say: '몸체를 얹었어요.' },
  { id: 'steer', name: '운전대', icon: '⭕', say: '운전대를 달았어요.' },
  { id: 'light', name: '불빛 검사', icon: '💡', say: '앞불과 뒷불이 잘 켜져요!' },
];
export function assembleGame(j, { finish, back, title }) {
  let step = 0, wheels = 0, done = false;
  const car = h('div', { class: 'wk-car', role: 'img', 'aria-label': '조립 중인 자동차' },
    h('i', { class: 'wc-body' }), h('i', { class: 'wc-cab' }), h('i', { class: 'wc-frame' }),
    ...[0, 1, 2, 3].map((k) => h('i', { class: `wc-wheel w${k}` })), h('i', { class: 'wc-steer' }), h('i', { class: 'wc-light' }));
  const steps = h('ol', { class: 'fd-steps wk-line' }, PARTS.map((p) => h('li', {}, p.name)));
  const msg = h('p', { class: 'wk-msg', 'aria-live': 'polite' }, '조립 라인 순서대로 부품을 눌러요.');
  const paint = () => {
    car.classList.toggle('s-frame', step > 0);
    car.classList.toggle('s-body', step > 2);
    car.classList.toggle('s-steer', step > 3);
    car.classList.toggle('s-light', step > 4);
    for (let k = 0; k < 4; k++) car.querySelector(`.w${k}`).classList.toggle('on', k < wheels);
    [...steps.children].forEach((li, i) => { li.className = i < step ? 'done' : i === step ? 'now' : ''; });
  };
  const order = PARTS.map((p, i) => i).sort(() => Math.random() - 0.5);
  const btns = order.map((i) => {
    const p = PARTS[i];
    const b = h('button', { class: 'wk-part', type: 'button' }, h('span', { 'aria-hidden': 'true' }, p.icon), p.name);
    b.addEventListener('click', () => {
      if (done) return;
      if (i !== step) { sfx.bonk(); msg.textContent = `차례가 아니에요. 지금은 '${PARTS[step].name}' 차례예요.`; shake(car); return; }
      if (p.n) {
        wheels++;
        sfx.tick();
        buzz();
        msg.textContent = wheels < p.n ? `바퀴 ${wheels}개를 달았어요. ${p.n - wheels}개 더!` : p.say;
        if (wheels < p.n) { paint(); return; }
      } else { sfx.chop(); buzz(); msg.textContent = p.say; }
      step++;
      b.disabled = true;
      b.classList.add('ok');
      paint();
      if (step >= PARTS.length) { done = true; sfx.ding(); msg.textContent = '자동차가 다 만들어졌어요! 부릉부릉!'; setTimeout(() => finish(j), 700); }
    });
    return b;
  });
  paint();
  return [h('p', { class: 'result-big' }, `🔩 ${title} 조립하기`), steps, car, msg, h('div', { class: 'wk-parts' }, btns),
    h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: back }, '그만두기'))];
}

// ---------- 길 메우기 ----------
export function paveGame(j, { finish, back, title, setRaf }) {
  let stage = 0, level = 0, tamps = 0, holdRaf = 0, last = 0;
  const box = h('div', { class: 'wk-road' });
  const msg = h('p', { class: 'wk-msg', 'aria-live': 'polite' });
  const steps = h('ol', { class: 'fd-steps' }, ['부스러기 쓸기', '아스팔트 붓기', '쿵쿵 다지기'].map((t) => h('li', {}, t)));
  const setSteps = () => [...steps.children].forEach((li, i) => { li.className = i < stage ? 'done' : i === stage ? 'now' : ''; });
  // 길을 옆에서 자른 모습: 위는 하늘, 가운데 검은 띠가 아스팔트, 아래는 흙. 가운데가 패어 있다
  const hole = h('div', { class: 'wk-hole' });
  const fill = h('i', { class: 'wk-fill' });
  const bump = h('i', { class: 'wk-bump' });
  hole.append(h('div', { class: 'wk-hole-in' }, fill), bump);
  box.append(hole);
  const ctl = h('div', { class: 'row wk-road-ctl' });
  function go() {
    setSteps();
    ctl.replaceChildren();
    if (stage === 0) {
      let left = 6;
      const bits = [];
      for (let k = 0; k < 6; k++) {
        const b = h('button', { class: 'wk-bit', type: 'button', 'aria-label': `돌 부스러기 ${k + 1}`, style: `left:${12 + ((k * 37) % 70)}%;top:${18 + ((k * 53) % 55)}%` });
        b.addEventListener('click', () => { if (b.classList.contains('gone')) return; b.classList.add('gone'); sfx.rustle(); left--; msg.textContent = left ? `부스러기 ${left}개 남았어요.` : '깨끗해요! 이제 아스팔트를 부어요.'; if (!left) { bits.forEach((x) => x.remove()); stage = 1; setTimeout(go, 450); } });
        bits.push(b);
        hole.append(b);
      }
      msg.textContent = '구멍 속 돌 부스러기를 눌러 쓸어 내요. 물이 고이지 않게 깨끗이!';
    } else if (stage === 1) {
      const meter = h('div', { class: 'wk-meter wk-pour', 'aria-hidden': 'true' }, h('span', { class: 'wk-zone', style: 'left:75%;width:20%' }), h('b', { class: 'wk-needle', style: 'left:0%' }));
      const needle = meter.querySelector('.wk-needle');
      const show = () => { fill.style.height = `${Math.min(1, level) * 100}%`; needle.style.left = `${Math.min(1, level) * 100}%`; };
      const stop = () => {
        cancelAnimationFrame(holdRaf); holdRaf = 0;
        if (stage !== 1) return;
        if (level > 0.95) { sfx.bonk(); msg.textContent = '넘쳤어요! 조금 퍼냈어요. 다시 알맞게 부어요.'; level = 0.6; show(); return; }
        if (level >= 0.75) { sfx.ding(); msg.textContent = '알맞아요! 이제 꾹꾹 다져요.'; stage = 2; setTimeout(go, 450); return; }
        if (level > 0) msg.textContent = '조금 더 부어요. 초록 칸까지!';
      };
      const run = (t) => { const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; level += dt * 0.42; show(); if (level > 1.05) { stop(); return; } holdRaf = requestAnimationFrame(run); };
      const btn = h('button', { class: 'btn btn-go wk-big', type: 'button' }, '🛢️ 꾹 눌러 붓기');
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); if (holdRaf) return; last = 0; sfx.pop(); holdRaf = requestAnimationFrame(run); });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(ev, stop);
      btn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); level += 0.1; show(); stop(); } });
      ctl.append(h('div', { class: 'wk-pour-box' }, meter, btn));
      show();
      msg.textContent = '단추를 꾹 누르고 있으면 아스팔트가 들어가요. 초록 칸에서 손을 떼요.';
    } else if (stage === 2) {
      bump.style.height = '18px';
      const btn = h('button', { class: 'btn btn-go wk-big', type: 'button' }, '🔨 쿵쿵 다지기');
      btn.addEventListener('click', () => {
        if (stage !== 2) return;
        tamps++;
        sfx.hammer();
        buzz(24);
        shake(hole);
        bump.style.height = `${Math.max(0, 18 - tamps * 3.6)}px`;
        msg.textContent = tamps < 5 ? `쿵! ${5 - tamps}번 더 다져요.` : '평평해졌어요! 이제 차가 덜컹거리지 않아요.';
        if (tamps >= 5) { stage = 3; setSteps(); btn.disabled = true; hole.classList.add('done'); sfx.ding(); setTimeout(() => finish(j), 650); }
      });
      ctl.append(btn);
      msg.textContent = '새로 부은 아스팔트가 볼록해요. 다섯 번 쿵쿵 다져서 평평하게 해요.';
    }
  }
  go();
  if (setRaf) setRaf(() => cancelAnimationFrame(holdRaf));
  return [h('p', { class: 'result-big' }, `🚧 ${title} 메우기`), steps, box, msg, ctl,
    h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => { cancelAnimationFrame(holdRaf); back(); } }, '그만두기'))];
}

// ---------- 다른 나라 수출 주문 (2026-12-08): 배 짓기, 가구 만들기, 빵 상자 굽기 ----------
// 배와 가구는 자동차 조립처럼 정해진 차례대로 한 단계씩 한다. 다 하면 그림이 다 그려진다.
const SHIP_PARTS = [
  { name: '용골', icon: '🪵', say: '배 밑바닥 한가운데를 받치는 긴 나무, 용골을 놓았어요.' },
  { name: '늑골', icon: '🦴', say: '갈비뼈처럼 휜 늑골을 세웠어요.', n: 3 },
  { name: '널빤지', icon: '🟫', say: '늑골 바깥에 널빤지를 댔어요.', n: 2 },
  { name: '갑판', icon: '🟧', say: '위에 갑판을 깔았어요.' },
  { name: '돛대', icon: '⛵', say: '돛대를 세우고 돛을 달았어요.' },
  { name: '물 검사', icon: '💧', say: '물이 새는 곳이 없어요!' },
];
const FURN_PARTS = [
  { name: '자 재기', icon: '📏', say: '나무 길이를 자로 쟀어요.' },
  { name: '톱질', icon: '🪚', say: '쓱싹쓱싹 톱으로 잘랐어요.', n: 2 },
  { name: '사포질', icon: '🧽', say: '사포로 매끈하게 문질렀어요.', n: 2 },
  { name: '다리 달기', icon: '🦵', say: '다리 넷을 달았어요.', n: 4 },
  { name: '칠하기', icon: '🖌️', say: '고운 칠을 했어요.' },
  { name: '흔들어 보기', icon: '✋', say: '흔들어도 끄떡없어요!' },
];
export function buildGame(j, { finish, back, title, what = 'furniture' }) {
  const ship = what === 'ship', PARTS2 = ship ? SHIP_PARTS : FURN_PARTS;
  let step = 0, cnt = 0, done = false;
  const total = PARTS2.reduce((a, p) => a + (p.n || 1), 0);
  let made = 0;
  const art = h('div', { class: 'wk-build ' + (ship ? 'ship' : 'furn'), role: 'img', 'aria-label': ship ? '짓고 있는 배' : '만들고 있는 가구' },
    h('span', { class: 'wb-big', 'aria-hidden': 'true' }, ship ? '🚢' : '🪑'), h('div', { class: 'wb-chips' }));
  const chips = art.querySelector('.wb-chips');
  const steps = h('ol', { class: 'fd-steps wk-line' }, PARTS2.map((p) => h('li', {}, p.name)));
  const msg = h('p', { class: 'wk-msg', 'aria-live': 'polite' }, ship ? '조선소 차례대로 배를 지어요.' : '목공소 차례대로 가구를 만들어요.');
  const paint = () => {
    art.style.setProperty('--k', String(made / total));
    [...steps.children].forEach((li, i) => { li.className = i < step ? 'done' : i === step ? 'now' : ''; });
  };
  const order = PARTS2.map((p, i) => i).sort(() => Math.random() - 0.5);
  const btns = order.map((i) => {
    const p = PARTS2[i];
    const b = h('button', { class: 'wk-part', type: 'button' }, h('span', { 'aria-hidden': 'true' }, p.icon), p.name);
    b.addEventListener('click', () => {
      if (done) return;
      if (i !== step) { sfx.bonk(); msg.textContent = `차례가 아니에요. 지금은 '${PARTS2[step].name}' 차례예요.`; shake(art); return; }
      cnt++; made++;
      chips.append(h('i', { 'aria-hidden': 'true' }, p.icon));
      if (p.n && cnt < p.n) { sfx.tick(); buzz(); msg.textContent = `${p.name} ${cnt}/${p.n}`; paint(); return; }
      sfx.chop(); buzz(); msg.textContent = p.say;
      cnt = 0; step++;
      b.disabled = true; b.classList.add('ok');
      paint();
      if (step >= PARTS2.length) { done = true; sfx.ding(); msg.textContent = ship ? '튼튼한 새 배가 다 지어졌어요! 뿌우!' : '멋진 가구가 다 만들어졌어요!'; setTimeout(() => finish(j), 700); }
    });
    return b;
  });
  paint();
  return [h('p', { class: 'result-big' }, `${ship ? '🚢' : '🪑'} ${title}`), steps, art, msg, h('div', { class: 'wk-parts' }, btns),
    h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: back }, '그만두기'))];
}

// 빵 상자: 반죽 치대기 → 부풀기 → 오븐에서 노릇할 때 꺼내기 → 상자에 담기
export function bakeBoxGame(j, { finish, back, title, setRaf }) {
  let step = 0, kneads = 0, packed = 0, raf = 0, t0 = 0, k = 0, timer = 0;
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; if (timer) clearTimeout(timer); timer = 0; };
  setRaf(stop);
  const steps = h('ol', { class: 'fd-steps' }, ['반죽 치대기', '부풀기', '굽기', '상자에 담기'].map((t) => h('li', {}, t)));
  const stage = h('div', { class: 'bake-stage' });
  const dough = h('i', { class: 'bk-dough' });
  stage.append(dough);
  const msg = h('p', { class: 'wk-msg', 'aria-live': 'polite' });
  const ctl = h('div', { class: 'row bake-ctl' });
  const setSteps = () => [...steps.children].forEach((li, i) => { li.className = i < step ? 'done' : i === step ? 'now' : ''; });
  function go() {
    setSteps();
    ctl.replaceChildren();
    if (step === 0) {
      msg.textContent = '빵집 밀가루에 물과 이스트를 넣었어요. 반죽을 여덟 번 꾹꾹 치대요.';
      ctl.append(h('button', { class: 'btn btn-go wk-big', type: 'button', onclick: () => {
        kneads++; sfx.pop(); buzz(); dough.classList.remove('squish'); void dough.offsetWidth; dough.classList.add('squish');
        msg.textContent = kneads < 8 ? `치대기 ${kneads}/8` : '반죽이 매끈해졌어요!';
        if (kneads >= 8) { step = 1; timer = setTimeout(go, 400); }
      } }, '👐 치대기'));
    } else if (step === 1) {
      msg.textContent = '따뜻한 곳에서 기다려요. 이스트가 이산화탄소를 내뿜어 반죽이 부풀어요…';
      dough.classList.add('rise');
      for (let q = 0; q < 6; q++) stage.append(h('i', { class: 'bk-bubble', style: `left:${30 + q * 8}%;animation-delay:${q * 0.25}s` }));
      timer = setTimeout(() => { if (!stage.isConnected) return; [...stage.querySelectorAll('.bk-bubble')].forEach((b) => b.remove()); step = 2; go(); }, 2600);
    } else if (step === 2) {
      dough.classList.add('in-oven');
      const meter = h('div', { class: 'wk-meter' }, h('span', { class: 'wk-zone', style: 'left:58%;width:22%' }), h('b', { class: 'wk-needle', style: 'left:0%' }));
      const needle = meter.querySelector('.wk-needle');
      t0 = performance.now();
      const run = () => {
        if (!meter.isConnected || step !== 2) return;
        k = ((performance.now() - t0) / 3200) % 1;
        needle.style.left = `${k * 100}%`;
        dough.style.filter = `brightness(${1.15 - k * 0.6}) saturate(${1 + k})`;
        raf = requestAnimationFrame(run);
      };
      raf = requestAnimationFrame(run);
      msg.textContent = '오븐에서 굽는 중! 빵 색이 노릇노릇한 초록 칸에서 꺼내요.';
      ctl.append(meter, h('button', { class: 'btn btn-go wk-big', type: 'button', onclick: () => {
        if (k >= 0.58 && k <= 0.8) { step = 3; stop(); sfx.ding(); dough.style.filter = 'brightness(.8) saturate(1.6)'; msg.textContent = '노릇노릇 맛있게 구워졌어요!'; timer = setTimeout(go, 600); }
        else if (k < 0.58) { sfx.bonk(); msg.textContent = '아직 덜 구워졌어요. 조금만 더 기다려요.'; }
        else { sfx.bonk(); msg.textContent = '앗, 너무 오래 두었어요! 다음 바퀴에 초록 칸에서 꺼내요.'; }
      } }, '🧤 오븐에서 꺼내기'));
    } else if (step === 3) {
      dough.remove();
      const box = h('div', { class: 'bk-box' });
      stage.append(box);
      msg.textContent = '구운 빵을 상자에 하나씩 담아요. (빵을 눌러요)';
      const loaves = h('div', { class: 'bk-loaves' }, [0, 1, 2, 3].map(() => {
        const b = h('button', { class: 'bk-loaf', type: 'button', 'aria-label': '빵 담기' }, '🍞');
        b.addEventListener('click', () => {
          if (b.disabled) return;
          b.disabled = true; packed++; sfx.tick(); buzz();
          box.append(h('i', { 'aria-hidden': 'true' }, '🍞'));
          msg.textContent = packed < 4 ? `상자에 ${packed}개 담았어요` : '상자를 단단히 닫았어요! 배에 실어 보내요.';
          if (packed >= 4) { step = 4; setSteps(); sfx.ding(); timer = setTimeout(() => finish(j), 700); }
        });
        return b;
      }));
      ctl.append(loaves);
    }
  }
  go();
  return [h('p', { class: 'result-big' }, `📦 ${title}`), steps, stage, msg, ctl,
    h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => { stop(); step = 9; back(); } }, '그만두기'))];
}
