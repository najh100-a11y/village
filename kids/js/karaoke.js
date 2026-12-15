// 진숲 어린이 마을 — 진숲 노래방 (2026-12-15)
// 아이 건의 '노래방을 만들어 주세요'. 목사님: "노래방은 찬송가 등 저작권 없는 걸로"
// 곡: 저작권이 끝난(퍼블릭 도메인) 찬송가 일곱. 곡조와 4성부 화음, 영어 1절 가사는 Open Hymnal Project의 ABC 악보에서 옮겼다(js/karaoke-data.js).
// 우리말 가사는 교회 찬송가책의 번역 가사가 아니라, 영어 원문의 뜻을 살려 진숲 마을이 새로 지은 것이다.
// 반주: 작은 피아노 소리(sound.js pianoKey)로 소프라노(멜로디)와 알토·테너·베이스를 친다. 전주는 악보에 표시된 마지막 줄.
// 가사는 부르는 글자가 차오르듯 칠해진다. 멈추면 그 줄 처음부터 한 마디 세고 이어 부른다.
import { h } from './ui.js';
import { pianoKey, pianoReady } from './sound.js';
import { SING_SONGS } from './karaoke-data.js';

const LEAD = 0.18; // 시작 단추를 누르고 첫 소리까지 (초)
const AHEAD = 0.3; // 미리 예약하는 소리 (초)
const VEL = { 0: 0.8, 1: 0.3, 2: 0.3, 3: 0.42 }; // 멜로디, 알토, 테너, 베이스 세기
const NUM = ['', '하나', '둘', '셋', '넷'];

// '으로/로': 받침이 없거나 ㄹ 받침이면 '로'
function ro(word) {
  const c = word.charCodeAt(word.length - 1) - 0xAC00;
  if (c < 0 || c > 11171) return '(으)로';
  const j = c % 28;
  return j === 0 || j === 8 ? '로' : '으로';
}
// 음표마다 가사 칸: { t: 보이는 글, w: 낱말 첫 칸인지 } 또는 null(앞 글자를 끄는 음)
function koSlots(s) {
  const out = new Array(s.mel.length).fill(null);
  for (const [a, , text] of s.koLines) {
    let i = a;
    for (const w of text.split(' ').filter(Boolean)) {
      [...w].forEach((c, k) => { out[i] = c === '~' ? null : { t: c, w: k === 0 }; i++; });
    }
  }
  return out;
}
function enSlots(s) {
  let prevJoin = false;
  return s.en_s.map((tk) => {
    if (tk === '~') return null;
    const join = tk.endsWith('-');
    const o = { t: join ? tk.slice(0, -1) : tk, w: !prevJoin };
    prevJoin = join;
    return o;
  });
}

// o: { sfx, confetti, onSung(song) 끝까지 불렀다 }
export function makeKaraoke(o = {}) {
  const root = h('div', { class: 'sing' });
  let song = null, lang = 'ko', slow = false, melody = true;
  let run = null; // 부르는 중: { t0, spb, evs, k, timers, rels, raf, tick, from, pre, end }
  let resumeAt = 0; // 멈췄을 때 이어 부를 화면 줄
  let slotsKo = [], slotsEn = [];
  let ui = null;

  function drawList() {
    stop();
    song = null;
    root.replaceChildren(
      h('p', { class: 'sing-intro' }, '찬송을 골라 노래해요. 모두 오래되어 누구나 부를 수 있는(저작권이 끝난) 찬송가예요. 피아노 반주에 맞춰 칠해지는 가사를 따라 불러요.'),
      h('div', { class: 'sing-list' }, SING_SONGS.map((s) => h('button', { class: 'sing-song', type: 'button', onclick: () => openSong(s) },
        h('span', { class: 'sing-ic', 'aria-hidden': 'true' }, '🎵'),
        h('span', { class: 'sing-name' }, h('b', {}, s.ko), h('small', {}, s.en))))),
      h('p', { class: 'note' }, '우리말 가사는 영어 원래 가사의 뜻을 살려 진숲 마을이 새로 지은 것이라, 교회 찬송가책 가사와 조금 달라요. 노래마다 영어 원래 가사로도 부를 수 있어요.'));
  }

  function openSong(s) {
    stop();
    song = s;
    resumeAt = 0;
    slotsKo = koSlots(s);
    slotsEn = enSlots(s);
    const mainBtn = h('button', { class: 'btn btn-go sing-main', type: 'button', onclick: () => (run ? pause() : start(resumeAt)) });
    const againBtn = h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { stop(); resumeAt = 0; start(0); } }, '⏮ 처음부터');
    const slowBtn = h('button', { class: 'btn btn-soft btn-small', type: 'button', 'aria-pressed': 'false', onclick: () => { slow = !slow; restartIfRunning(); drawCtl(); } });
    const melBtn = h('button', { class: 'btn btn-soft btn-small', type: 'button', 'aria-pressed': 'true', onclick: () => { melody = !melody; restartIfRunning(); drawCtl(); } });
    const langBtn = h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { lang = lang === 'ko' ? 'en' : 'ko'; drawLines(lineAt(curNote()), true); drawCtl(); } });
    const stage = h('div', { class: 'sing-stage', 'aria-live': 'polite' }, '');
    const cur = h('div', { class: 'sing-line cur' });
    const next = h('div', { class: 'sing-line next' });
    const bar = h('div', { class: 'sing-bar' }, h('i', {}));
    const quiet = h('p', { class: 'pn-quiet', hidden: pianoReady() }, "소리가 꺼져 있어요. 위쪽 '소리' 단추로 효과음을 켜면 반주가 들려요.");
    const done = h('div', { class: 'sing-done', hidden: true },
      h('p', { class: 'result-big' }, '🎉 잘 불렀어요!'),
      h('p', {}, '하나님께 드린 찬양, 참 아름다웠어요.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-soft', type: 'button', onclick: () => drawList() }, '다른 노래'),
        h('button', { class: 'btn btn-go', type: 'button', onclick: () => { resumeAt = 0; start(0); } }, '한 번 더')));
    const credit = h('p', { class: 'sing-credit' },
      `곡: ${s.music} · 영어 가사: ${s.words} · 우리말 가사: 진숲 마을이 새로 지음 · 악보와 화음: Open Hymnal Project (퍼블릭 도메인)`);
    ui = { mainBtn, slowBtn, melBtn, langBtn, stage, cur, next, bar, done, quiet, shown: -1, lang: null };
    root.replaceChildren(...[
      h('div', { class: 'sing-top' },
        h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => drawList() }, '← 노래 고르기'),
        h('div', { class: 'sing-title' }, h('b', {}, s.ko), h('small', {}, s.en))),
      h('div', { class: 'sing-screen' }, h('div', { class: 'sing-lights', 'aria-hidden': 'true' }), stage, cur, next, bar, done),
      h('div', { class: 'sing-ctl' }, mainBtn, againBtn, slowBtn, melBtn, langBtn),
      quiet,
      s.known ? h('p', { class: 'note' }, `교회에서 '${s.known}'${ro(s.known)} 부르는 찬송의 영어 원래 노래예요.`) : null,
      credit].filter(Boolean));
    drawCtl();
    drawLines(0, true);
    stage.textContent = "'부르기'를 누르면 전주가 나와요";
  }
  function drawCtl() {
    if (!ui) return;
    ui.mainBtn.textContent = run ? '■ 멈추기' : resumeAt > 0 ? '▶ 이어 부르기' : '▶ 부르기';
    ui.slowBtn.textContent = slow ? '🐢 천천히 (켬)' : '🐢 천천히';
    ui.slowBtn.setAttribute('aria-pressed', String(slow));
    ui.melBtn.textContent = melody ? '🎹 멜로디 소리 켬' : '🎹 멜로디 소리 끔';
    ui.melBtn.setAttribute('aria-pressed', String(melody));
    ui.langBtn.textContent = lang === 'ko' ? '🔤 영어 원래 가사로' : '🔤 우리말 가사로';
  }

  // ---------- 가사 줄 ----------
  const slotsNow = () => (lang === 'ko' ? slotsKo : slotsEn);
  function lineAt(n) {
    const sh = song.show;
    for (let i = 0; i < sh.length; i++) if (n < sh[i][1]) return i;
    return sh.length - 1;
  }
  function lineEl(el, li) {
    el.replaceChildren();
    if (li < 0 || li >= song.show.length) return;
    const [a, b] = song.show[li], sl = slotsNow();
    let first = true;
    for (let i = a; i < b; i++) {
      const s = sl[i];
      if (!s) continue;
      if (s.w && !first) el.append(' ');
      first = false;
      let e = i + 1;
      while (e < b && !sl[e]) e++;
      el.append(h('span', { 'data-a': i, 'data-b': e }, s.t));
    }
  }
  function drawLines(li, force = false) {
    if (!ui || (!force && ui.shown === li && ui.lang === lang)) return;
    ui.shown = li;
    ui.lang = lang;
    lineEl(ui.cur, li);
    lineEl(ui.next, li + 1);
  }
  // 칠하기: 지금 박(beat)까지 부른 글자는 다 칠하고, 부르는 글자는 그 길이만큼 차오른다
  function paint(beat) {
    const mel = song.mel;
    for (const sp of ui.cur.children) {
      const a = +sp.dataset.a, b = +sp.dataset.b;
      const t0 = mel[a][0], t1 = mel[b - 1][0] + mel[b - 1][1];
      const p = beat <= t0 ? 0 : beat >= t1 ? 1 : (beat - t0) / (t1 - t0);
      sp.style.setProperty('--p', `${(p * 100).toFixed(1)}%`);
      sp.classList.toggle('now', p > 0 && p < 1);
    }
  }
  function curNote() {
    if (!run) return song ? song.show[Math.min(resumeAt, song.show.length - 1)][0] : 0;
    const beat = (performance.now() - run.t0) / 1000 / run.spb, mel = song.mel;
    let n = 0;
    while (n + 1 < mel.length && mel[n + 1][0] <= beat) n++;
    return n;
  }

  // ---------- 부르기 ----------
  function start(lineIdx) {
    if (!song) return;
    stop();
    ui.done.hidden = true;
    ui.quiet.hidden = pianoReady();
    const s = song, spb = 60 / (s.tempo * (slow ? 0.8 : 1));
    const from = s.show[lineIdx][0];
    const fromBeat = s.mel[from][0];
    const now = performance.now();
    const evs = [];
    let pre; // 노래 첫 음 앞에 두는 박 (전주, 또는 한 마디 세기)
    if (lineIdx === 0) {
      const [i0, i1] = s.intro;
      pre = i1 - i0;
      const add = (t, d, m, v) => { if (t >= i0 - 1e-6 && t < i1 - 1e-6) evs.push({ at: now + (LEAD + (t - i0) * spb) * 1000, d: Math.min(d, i1 - t) * spb, m, v }); };
      for (const [t, d, m, tie] of s.mel) if (!tie) add(t, tieLen(s.mel, t, d, m), m, 0);
      for (const [t, d, m, v] of s.acc) add(t, d, m, v);
    } else {
      pre = s.beats === 2 ? 4 : s.beats;
    }
    const t0 = now + (LEAD + pre * spb - fromBeat * spb) * 1000; // 노래 0박의 때
    for (const [t, d, m, tie] of s.mel) if (!tie && t >= fromBeat - 1e-6 && melody) evs.push({ at: t0 + t * spb * 1000, d: tieLen(s.mel, t, d, m) * spb, m, v: 0 });
    for (const [t, d, m, v] of s.acc) if (t >= fromBeat - 1e-6) evs.push({ at: t0 + t * spb * 1000, d: d * spb, m, v });
    evs.sort((x, y) => x.at - y.at);
    run = { t0, spb, evs, k: 0, timers: [], rels: [], raf: 0, tick: 0, from, pre, lineIdx, startAt: now + LEAD * 1000, end: t0 + s.len * spb * 1000 };
    // 마지막 마디에서 세는 소리 (전주 끝, 또는 한 마디 세기)
    const cnt = Math.min(pre, s.beats === 2 ? 4 : s.beats);
    for (let k = 0; k < cnt; k++) {
      const at = t0 + (fromBeat - cnt + k) * spb * 1000;
      if (lineIdx > 0) run.timers.push(setTimeout(() => { if (o.sfx && o.sfx.tick) o.sfx.tick(); }, Math.max(0, at - now)));
    }
    run.tick = setInterval(schedule, 40);
    schedule();
    run.raf = requestAnimationFrame(frame);
    drawLines(lineAt(from), true);
    drawCtl();
  }
  // 붙임줄로 이어진 음은 한 번만 치고 길게 끈다
  function tieLen(mel, t, d, m) {
    const i = mel.findIndex((e) => e[0] === t && e[2] === m);
    let len = d;
    for (let j = i + 1; j < mel.length && mel[j][3]; j++) len += mel[j][1];
    return len;
  }
  function schedule() {
    if (!run) return;
    const now = performance.now();
    while (run.k < run.evs.length && run.evs[run.k].at < now + AHEAD * 1000) {
      const e = run.evs[run.k++];
      const delay = Math.max(0, (e.at - now) / 1000);
      const rel = pianoKey(e.m, { vel: VEL[e.v], delay });
      run.rels.push(rel);
      run.timers.push(setTimeout(rel, Math.max(0, e.at - now + e.d * 1000 * 0.94)));
    }
    if (now > run.end + 700) finish();
  }
  function frame() {
    if (!run || !song) return;
    run.raf = requestAnimationFrame(frame);
    const now = performance.now(), s = song;
    const beat = (now - run.t0) / 1000 / run.spb;
    const n = curNote();
    const first = s.mel[run.from][0];
    // 위쪽 글: 전주 / 세기 / 노래 중
    if (beat < first) {
      const left = first - beat;
      const cnt = Math.min(run.pre, s.beats === 2 ? 4 : s.beats);
      ui.stage.textContent = left <= cnt ? (NUM[Math.ceil(left)] || '') : run.lineIdx === 0 ? '전주 ♪ 잘 듣고 준비해요' : '';
      ui.stage.classList.toggle('count', left <= cnt);
      drawLines(lineAt(run.from));
    } else {
      ui.stage.textContent = '';
      ui.stage.classList.remove('count');
      drawLines(lineAt(n));
    }
    paint(beat);
    ui.bar.firstChild.style.width = `${Math.max(0, Math.min(100, (beat / s.len) * 100)).toFixed(1)}%`;
    if (!document.hidden) return;
    pause(); // 다른 창으로 가면 멈춘다
  }
  function pause() {
    if (!run) return;
    resumeAt = lineAt(curNote());
    stop();
    ui.stage.textContent = "멈췄어요. '이어 부르기'를 누르면 이 줄부터 불러요";
    drawLines(resumeAt, true);
    paint(-1);
    drawCtl();
  }
  function restartIfRunning() {
    if (!run) return;
    const li = lineAt(curNote());
    start(li);
  }
  function finish() {
    const s = song;
    stop();
    resumeAt = 0;
    ui.done.hidden = false;
    ui.stage.textContent = '';
    drawCtl();
    if (o.confetti) o.confetti();
    if (o.onSung) o.onSung(s);
  }
  function stop() {
    if (!run) return;
    clearInterval(run.tick);
    cancelAnimationFrame(run.raf);
    for (const t of run.timers) clearTimeout(t);
    for (const r of run.rels) { try { r(); } catch (e) { /* 이미 멈춤 */ } }
    run = null;
    if (ui) drawCtl();
  }

  drawList();
  return { el: root, stop };
}
