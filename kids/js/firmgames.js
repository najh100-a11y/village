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
