// 진숲 어린이 마을 — 배경음악과 효과음
// 배경음악은 audio/bgm.mp3를 되풀이한다. 효과음은 녹음한 소리(audio/sfx.mp3, 출처는 audio/sfx-credits.md)를 쓰고,
// 녹음이 없는 소리나 아직 받지 못했을 때는 브라우저(Web Audio)에서 바로 만든다 (2026-12-09).
// 브라우저는 아이가 화면을 한 번 누르기 전에는 소리를 못 내게 하므로, 첫 터치 때 소리를 깨운다.

const KEY = 'kv.sound.v1';
const MODES = ['all', 'sfx', 'off']; // 음악+효과음 → 효과음만 → 모두 끔
// 배경음악은 크게 녹음된 곡이라(평균 약 -15dBFS) 조금 작게 틀고, 효과음은 짧아서 작게 들리므로 크게 키운 뒤 리미터로 깨지지 않게 막는다.
// 마을에서 음악 평균은 약 -26dBFS, 짧은 효과음의 가장 큰 0.1초는 대개 -24~-17dBFS가 되도록 맞췄다.
const MUSIC_VOL = 0.28;
const SFX_GAIN = 3.2;
const FW_GAIN = 0.3; // 불꽃 소리는 원래 커서 덜 키운다
const SCENE = { village: 1, game: 0.7, quiet: 0.32, login: 0.8, piano: 0, arcade: 0 }; // 피아노를 치는 동안, 오락실 방에서는(따로 만든 오락실 음악을 튼다) 배경음악을 멈춘다

let mode = 'all';
try { const s = localStorage.getItem(KEY); if (MODES.includes(s)) mode = s; } catch (e) { /* 기본값 */ }

let ac = null, master = null, noiseBuf = null;
// 고를 수 있는 배경음악 (2027-01-02 건의 192번, 목사님 승인). 곡을 더할 때는 audio/에 파일을 넣고 여기에 한 줄 적는다.
// gain: 그 곡을 원래 곡(audio/bgm.mp3, -12.43 LUFS)과 같은 크기로 듣게 하는 배수
export const TRACKS = [
  { id: 'village', name: '늘 듣던 마을 음악', desc: '평소에 마을에서 나오는 음악이에요.', src: 'audio/bgm.mp3', gain: 1 },
  { id: 'morning', name: '마을 길의 아침', desc: '성탄절 무렵에 나오던 음악이에요.', src: 'audio/bgm-xmas.mp3', gain: 0.991 },
];
const TRACK_KEY = 'kv.sound.track';
const trackOf = (id) => TRACKS.find((t) => t.id === id);
let picked = null, seasonTrack = 'village'; // picked: 아이가 고른 곡 (없으면 철에 맞는 곡)
try { const s = localStorage.getItem(TRACK_KEY); if (trackOf(s)) picked = s; } catch (e) { /* 기본값 */ }
let bgm = null, bgmSrc = TRACKS[0].src, bgmGain = 1;
let wantMusic = false, scene = 'village', fadeTimer = null;

const musicOn = () => mode === 'all';
const sfxOn = () => mode !== 'off';

function ensureCtx() {
  if (ac) return ac;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    ac = new AC();
    master = ac.createGain();
    master.gain.value = SFX_GAIN;
    // 여러 소리가 겹쳐도 깨지지 않게 마지막에 리미터를 둔다
    const lim = ac.createDynamicsCompressor();
    lim.threshold.value = -3;
    lim.knee.value = 0;
    lim.ratio.value = 20;
    lim.attack.value = 0.001;
    lim.release.value = 0.12;
    master.connect(lim);
    lim.connect(ac.destination);
  } catch (e) { ac = null; }
  return ac;
}

function unlock() {
  const c = ensureCtx();
  if (c && c.state === 'suspended') c.resume().then(() => applyRain()).catch(() => {});
  else if (c) applyRain();
  if (c) loadSprite();
  if (wantMusic && musicOn()) playMusic();
}

// track: 철에 맞는 배경음악. 아이가 고른 곡이 있으면 그 곡을 먼저 튼다
export function initSound({ track } = {}) {
  if (trackOf(track)) seasonTrack = track;
  useTrack();
  const once = () => unlock();
  window.addEventListener('pointerdown', once, { capture: true });
  window.addEventListener('keydown', once, { capture: true });
  document.addEventListener('visibilitychange', () => {
    if (!bgm) return;
    if (document.hidden) bgm.pause();
    else if (wantMusic && musicOn()) playMusic();
  });
  // 단추를 누르면 작은 소리 (따로 소리를 내는 단추는 data-quiet)
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('button, label.btn, .tab');
    if (!b || b.disabled || b.closest('[data-quiet]')) return;
    sfx.tap();
  }, true);
}

// ---------- 배경음악 ----------
// 아이폰·아이패드는 audio.volume을 바꿔도 소리 크기가 그대로라서, 음악도 Web Audio의 음량 조절을 거쳐 내보낸다.
// (그렇게 못 하는 브라우저에서는 audio.volume을 쓴다)
let musicGain = null, musicVol = 0;
function wireMusic() {
  if (musicGain || !bgm) return;
  const c = ensureCtx();
  if (!c || !c.createMediaElementSource) return;
  try {
    const src = c.createMediaElementSource(bgm);
    musicGain = c.createGain();
    musicGain.gain.value = musicVol;
    src.connect(musicGain);
    musicGain.connect(c.destination);
    bgm.volume = 1;
  } catch (e) { musicGain = null; }
}
function setMusicVol(v) {
  musicVol = Math.max(0, Math.min(1, v));
  if (musicGain) musicGain.gain.value = musicVol;
  else if (bgm) bgm.volume = musicVol;
}
function playMusic() {
  if (!bgm) {
    bgm = new Audio(bgmSrc);
    bgm.loop = true;
    bgm.preload = 'auto';
    bgm.volume = 0;
  }
  wireMusic();
  const p = bgm.play();
  if (p && p.catch) p.catch(() => { /* 아직 터치 전이면 다음 터치 때 다시 */ });
  fadeTo(MUSIC_VOL * bgmGain * (SCENE[scene] ?? 1), 900);
}

function fadeTo(target, ms) {
  if (!bgm) return;
  clearInterval(fadeTimer);
  const from = musicVol, t0 = performance.now();
  fadeTimer = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    setMusicVol(from + (target - from) * k);
    if (k >= 1) {
      clearInterval(fadeTimer);
      if (target === 0) bgm.pause();
    }
  }, 40);
}

// 지금 틀 곡을 정한다. 이미 틀고 있으면 같은 재생기에서 파일만 바꾼다(음량 조절이 이어져 있어서). 곡이 바뀌었으면 true
function useTrack() {
  const t = trackOf(picked || seasonTrack);
  bgmGain = t.gain;
  if (t.src === bgmSrc) return false;
  bgmSrc = t.src;
  if (bgm) {
    clearInterval(fadeTimer);
    bgm.pause();
    setMusicVol(0);
    bgm.src = bgmSrc;
  }
  return true;
}
// 고른 곡의 id. 고르지 않았으면 'auto'(철 따라 바뀐다)
export function trackPicked() { return picked || 'auto'; }
export function pickTrack(id) {
  picked = trackOf(id) ? id : null;
  try { if (picked) localStorage.setItem(TRACK_KEY, picked); else localStorage.removeItem(TRACK_KEY); } catch (e) { /* 이번에만 */ }
  useTrack();
  if (mode !== 'all') setSoundMode('all'); // 음악을 고르면 꺼 둔 음악도 켠다
  else if (wantMusic && (SCENE[scene] ?? 1) > 0) playMusic();
}

export function startMusic() { wantMusic = true; if (musicOn()) playMusic(); }
export function stopMusic() { wantMusic = false; fadeTo(0, 600); }
// 장면에 따라 음악 크기: 마을 / 놀이 / 조용히(암송·묵상·필사)
export function setScene(s) {
  scene = s;
  const vol = MUSIC_VOL * bgmGain * (SCENE[s] ?? 1);
  if (bgm && wantMusic && musicOn()) { if (vol > 0 && bgm.paused) playMusic(); else fadeTo(vol, 700); } // 멈췄던 음악은 다시 튼다
  applyRain();
}
export function sceneNow() { return scene; }

// ---------- 빗소리: 비 오는 날 마을에 잔잔하게 (효과음을 끄면 함께 꺼진다) ----------
let rainSrc = null, rainGain = null, rainLevel = 0, rainBuf = null;
export function setRain(level) { rainLevel = Math.max(0, Math.min(1, level || 0)); applyRain(); }
function applyRain() {
  const want = sfxOn() && rainLevel > 0 && !document.hidden ? rainLevel * 0.05 * (scene === 'quiet' ? 0.35 : scene === 'game' ? 0.7 : 1) : 0;
  if (!want && !rainSrc) return;
  const c = ac; // 아이가 화면을 처음 누를 때 소리를 깨우면(unlock) 그때 다시 부른다
  if (!c || c.state !== 'running') return;
  if (!rainSrc && want) {
    if (!rainBuf) {
      // 2초짜리 잡음을 되풀이한다 (빗방울 톡톡 소리를 조금 섞는다)
      rainBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = rainBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) {
        last = last * 0.86 + (Math.random() * 2 - 1) * 0.14; // 조금 부드러운 잡음
        d[i] = last * 2.2 + (Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 0.9 : 0);
      }
    }
    rainSrc = c.createBufferSource();
    rainSrc.buffer = rainBuf;
    rainSrc.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1500;
    f.Q.value = 0.5;
    rainGain = c.createGain();
    rainGain.gain.value = 0.0001;
    rainSrc.connect(f);
    f.connect(rainGain);
    rainGain.connect(master);
    rainSrc.start();
  }
  const t = c.currentTime;
  rainGain.gain.cancelScheduledValues(t);
  rainGain.gain.setTargetAtTime(Math.max(0.0001, want), t, 0.6);
  if (!want) {
    const src = rainSrc;
    rainSrc = null;
    setTimeout(() => { try { src.stop(); } catch (e) { /* 이미 멈춤 */ } }, 2500);
  }
}
document.addEventListener('visibilitychange', () => { applyRain(); applySea(); applySurf(); });

// ---------- 파도 소리: 부서지는 파도에 가까울수록 크게 쏴아, 통 속에서는 먹먹하게 울린다 (2026-12-27, 여기서 만든 잡음) ----------
let surfSrc = null, surfGain = null, surfLp = null, surfLevel = 0, surfTube = 0;
export function setSurfAmb(level, tube = 0) { surfLevel = Math.max(0, Math.min(1, level || 0)); surfTube = tube ? 1 : 0; applySurf(); }
function applySurf() {
  const want = sfxOn() && surfLevel > 0 && !document.hidden ? surfLevel * 0.11 : 0;
  if (!want && !surfSrc) return;
  const c = ac;
  if (!c || c.state !== 'running') return;
  if (!surfSrc && want) {
    // 5초짜리 거친 잡음: 낮은 우르릉과 높은 쏴아를 섞고 천천히 일렁이게 한다. 앞뒤를 섞어 이어 붙인다
    const n = c.sampleRate * 5, d = new Float32Array(n), fade = Math.floor(c.sampleRate * 0.6), buf = c.createBuffer(1, n - fade, c.sampleRate), out = buf.getChannelData(0);
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a = a * 0.985 + w * 0.015; b = b * 0.7 + w * 0.3; d[i] = a * 9 + b * 0.55; }
    for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = d[i] * k + d[n - fade + i] * (1 - k); }
    for (let i = 0; i < n - fade; i++) out[i] = d[i] * (0.78 + 0.22 * Math.sin((i / (n - fade)) * Math.PI * 2 * 3));
    surfSrc = c.createBufferSource(); surfSrc.buffer = buf; surfSrc.loop = true;
    surfLp = c.createBiquadFilter(); surfLp.type = 'lowpass'; surfLp.Q.value = 0.8; surfLp.frequency.value = 900;
    surfGain = c.createGain(); surfGain.gain.value = 0.0001;
    surfSrc.connect(surfLp); surfLp.connect(surfGain); surfGain.connect(master); surfSrc.start();
  }
  const t = c.currentTime;
  surfGain.gain.cancelScheduledValues(t); surfGain.gain.setTargetAtTime(Math.max(0.0001, want * (surfTube ? 1.25 : 1)), t, 0.35);
  surfLp.frequency.cancelScheduledValues(t); surfLp.frequency.setTargetAtTime(surfTube ? 420 : 700 + surfLevel * 2600, t, 0.25);
  if (!want) { const src = surfSrc; surfSrc = null; setTimeout(() => { try { src.stop(); } catch (e) { /* 이미 멈춤 */ } }, 1500); }
}

// ---------- 바닷속 소리: 거북을 타고 잠수하면 잔잔하게 웅웅거리는 물소리 (2026-12-10, 녹음이 아니라 여기서 만든 잡음) ----------
// 낮은 소리는 휴대폰 스피커에서 잘 안 들려서 300~700Hz 쪽을 조금 남기고, 천천히 커졌다 작아진다.
let seaSrc = null, seaGain = null, seaLevel = 0, seaBuf = null;
export function setSeaAmb(level) { seaLevel = Math.max(0, Math.min(1, level || 0)); applySea(); }
function applySea() {
  const want = sfxOn() && seaLevel > 0 && !document.hidden ? seaLevel * 0.07 : 0;
  if (!want && !seaSrc) return;
  const c = ac;
  if (!c || c.state !== 'running') return;
  if (!seaSrc && want) {
    if (!seaBuf) {
      // 4초짜리 부드러운 잡음 (앞뒤가 이어지게 끝을 처음과 섞는다), 천천히 일렁이게 크기를 바꾼다
      const n = c.sampleRate * 4, d = new Float32Array(n);
      let last = 0;
      for (let i = 0; i < n; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = last * 9; }
      const fade = Math.floor(c.sampleRate * 0.5);
      for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = d[i] * k + d[n - fade + i] * (1 - k); }
      seaBuf = c.createBuffer(1, n - fade, c.sampleRate);
      const out = seaBuf.getChannelData(0);
      for (let i = 0; i < n - fade; i++) out[i] = d[i] * (0.75 + 0.25 * Math.sin((i / (n - fade)) * Math.PI * 2 * 2));
    }
    seaSrc = c.createBufferSource();
    seaSrc.buffer = seaBuf;
    seaSrc.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 700;
    f.Q.value = 0.7;
    seaGain = c.createGain();
    seaGain.gain.value = 0.0001;
    seaSrc.connect(f);
    f.connect(seaGain);
    seaGain.connect(master);
    seaSrc.start();
  }
  const t = c.currentTime;
  seaGain.gain.cancelScheduledValues(t);
  seaGain.gain.setTargetAtTime(Math.max(0.0001, want), t, want ? 0.5 : 0.25);
  if (!want) {
    const src = seaSrc;
    seaSrc = null;
    setTimeout(() => { try { src.stop(); } catch (e) { /* 이미 멈춤 */ } }, 1500);
  }
}

export function soundMode() { return mode; }
export function setSoundMode(m) {
  if (!MODES.includes(m)) return mode;
  mode = m;
  try { localStorage.setItem(KEY, mode); } catch (e) { /* 이번에만 */ }
  if (musicOn() && wantMusic) playMusic(); else if (bgm) fadeTo(0, 400);
  applyRain();
  if (sfxOn()) sfx.ding();
  return mode;
}

// ---------- 효과음 만들기 ----------
function ready() {
  if (!sfxOn()) return false;
  const c = ensureCtx();
  return !!(c && c.state === 'running');
}

function tone({ f = 440, f2 = 0, type = 'sine', dur = 0.12, vol = 0.15, delay = 0, attack = 0.006 }) {
  const t = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  g.gain.value = 0.0001; // 시작하는 첫 점에서 크기가 처음 값(1)으로 튀어 '틱' 소리가 나지 않게
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.03);
}

function noise({ dur = 0.25, vol = 0.15, freq = 1200, freq2 = 0, q = 1, kind = 'bandpass', delay = 0 }) {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  g.gain.value = 0.0001; // 시작하는 첫 점에서 크기가 처음 값(1)으로 튀어 '틱' 소리가 나지 않게
  s.buffer = noiseBuf;
  f.type = kind;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (freq2) f.frequency.exponentialRampToValueAtTime(freq2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(master);
  s.start(t);
  s.stop(t + dur + 0.03);
}

const play = (fn) => (...a) => { if (ready()) { try { fn(...a); } catch (e) { /* 소리는 없어도 괜찮다 */ } } };

// ---------- 녹음한 효과음 (2026-12-09) ----------
// tools/make_sfx.py가 공개 저작권 효과음(CC0, CC BY, MIT)을 잘라 크기를 맞추고 audio/sfx.mp3 한 파일에 이어 붙였다.
// 자리표 audio/sfx.json: { clips: { 이름: [[시작 초, 길이 초], ...] }, onset: 첫 소리가 시작하는 자리 }.
// 처음 화면을 누를 때 한 번 받는다. mp3를 푸는 프로그램마다 앞에 붙는 빈 소리 길이가 달라서, 첫 소리 자리를 찾아 어긋난 만큼 옮긴다.
const SAMPLE_VOL = 0.3; // 녹음 소리 기본 크기 (만든 소리와 비슷하게 들리도록 맞췄다)
const SPRITE_Q = typeof window !== 'undefined' && window.KV_SFX_V ? `?v=${window.KV_SFX_V}` : '';
let sprite = null, clips = null, loopMap = null, shift = 0, spriteTry = 0;
const lastPick = {};
function loadSprite() {
  if (sprite || !ac || Date.now() - spriteTry < 15000) return; // 못 받았으면 15초 뒤에 다시 해 본다
  spriteTry = Date.now();
  Promise.all([
    fetch('audio/sfx.json' + SPRITE_Q).then((r) => (r.ok ? r.json() : Promise.reject(new Error('sfx.json ' + r.status)))),
    fetch('audio/sfx.mp3' + SPRITE_Q).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('sfx.mp3 ' + r.status)))),
  ]).then(([map, buf]) => new Promise((res, rej) => ac.decodeAudioData(buf, res, rej)).then((b) => {
    const d = b.getChannelData(0), end = Math.min(d.length, Math.floor(b.sampleRate * 1.0));
    let i = 0;
    while (i < end && Math.abs(d[i]) < 0.01) i++;
    if (i < end && Number.isFinite(map.onset)) shift = Math.max(-0.08, Math.min(0.12, i / b.sampleRate - map.onset));
    clips = map.clips;
    loopMap = map.loops || null;
    sprite = b;
  })).catch(() => { /* 만든 소리를 쓴다 */ });
}
// 녹음 소리 하나를 낸다. 여러 개 있는 소리는 지난번과 다른 것을 고른다. vol 크기, rate 빠르기(높낮이도 함께 바뀐다), delay 몇 초 뒤. 냈으면 true
// glide: 끝날 때 빠르기를 rate×glide로 (티라노처럼 소리가 점점 낮아지게)
function samp(name, { vol = 1, rate = 1, delay = 0, glide = 1 } = {}) {
  const list = sprite && clips && clips[name];
  if (!list || !list.length) return false;
  let k = Math.floor(Math.random() * list.length);
  if (list.length > 1 && k === lastPick[name]) k = (k + 1) % list.length;
  lastPick[name] = k;
  const [t0, d] = list[k];
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = sprite;
  const at = ac.currentTime + delay;
  s.playbackRate.value = rate;
  if (glide !== 1) { s.playbackRate.setValueAtTime(rate, at); s.playbackRate.linearRampToValueAtTime(rate * glide, at + d / rate); }
  g.gain.value = SAMPLE_VOL * vol;
  s.connect(g);
  g.connect(master);
  s.start(at, Math.max(0, t0 + shift - 0.004), d + 0.03);
  return true;
}
// 녹음이 있으면 녹음을, 없으면 만든 소리를
const either = (name, opts, synth) => { if (!samp(name, opts)) synth(); };
export function sfxReady() { return !!sprite; }

// ---------- 엔진 소리 (2026-12-09) ----------
// 녹음한 엔진 한 바퀴(audio/sfx.json의 loops: [시작, 길이, 앞 여유, 한 바퀴 길이])를 끊김 없이 돌리고,
// 빠르기(level 0~1, 부스터를 쓰면 1을 조금 넘는다)와 가속(throttle 0~1)에 따라 높낮이와 크기를 바꾼다.
// 내가 탄 오토바이·자동차(마을, 경주)와 비행기에만 쓴다. 자전거, 등에 타는 동물, 친구 탈것은 엔진 소리가 없다.
// rate: [서 있을 때, 가장 빠를 때] 빠르기(높낮이도 같이 바뀐다), vol: [서 있을 때, 가장 빠를 때] 크기, th: 가속을 누르면 더하는 높낮이
// wind: 녹음 대신 잡음으로 만드는 바람 소리 (빠를수록 크고 높다. 글라이더와 비행기)
// 크기: 엔진은 계속 나는 소리라 짧은 효과음(점프 같은 것)의 가장 큰 순간보다 4dB쯤 작게 맞췄다 (휴대폰 스피커 높이에서 잰 크기)
const ENGINES = {
  car: { layers: [['eng_car', 1]], rate: [0.72, 1.6], vol: [0.14, 0.32], th: 0.08 },
  moto: { layers: [['eng_moto', 1]], rate: [0.8, 1.8], vol: [0.13, 0.3], th: 0.1 },
  prop: { layers: [['eng_prop', 0.75], ['eng_buzz', 0.65]], rate: [0.62, 1.22], vol: [0.16, 0.36], th: 0 },
  wind: { wind: true, vol: [0, 0.035] },
};
const liveEngines = new Set();
let windBuf = null;
export function engine(kind) {
  const E = ENGINES[kind];
  if (!E) return null;
  let srcs = null, out = null, filt = null, dead = false, lvl = 0, thr = 0, lastAt = 0, idleAt = 0;
  const me = {};
  function build() {
    if (srcs || dead || !ready()) return;
    if (E.wind) {
      if (!windBuf) {
        windBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const d = windBuf.getChannelData(0);
        let b = 0;
        for (let i = 0; i < d.length; i++) { b = 0.8 * b + 0.2 * (Math.random() * 2 - 1); d[i] = b * 2.2; } // 아주 높은 쉬익 소리를 덜어 낸 잡음
      }
      const s = ac.createBufferSource();
      s.buffer = windBuf;
      s.loop = true;
      filt = ac.createBiquadFilter();
      filt.type = 'bandpass';
      filt.Q.value = 0.6;
      filt.frequency.value = 400;
      out = ac.createGain();
      out.gain.value = 0.0001;
      s.connect(filt);
      filt.connect(out);
      out.connect(master);
      s.start(0, Math.random() * 1.5);
      srcs = [s];
    } else {
      if (!sprite || !loopMap) { loadSprite(); return; }
      out = ac.createGain();
      out.gain.value = 0.0001;
      out.connect(master);
      srcs = [];
      for (const [name, v] of E.layers) {
        const L = loopMap[name];
        if (!L) continue;
        const s = ac.createBufferSource(), g = ac.createGain();
        s.buffer = sprite;
        s.loop = true;
        s.loopStart = L[0] + shift + L[2];
        s.loopEnd = s.loopStart + L[3];
        s.playbackRate.value = E.rate[0];
        g.gain.value = v;
        s.connect(g);
        g.connect(out);
        s.start(0, s.loopStart + Math.random() * L[3] * 0.9); // 겹친 소리가 같은 박자로 맞물리지 않게 아무 데서나 시작한다
        srcs.push(s);
      }
      if (!srcs.length) { out.disconnect(); out = null; srcs = null; return; }
    }
    liveEngines.add(me);
  }
  function apply(force = false) {
    if (!srcs) return;
    const t = ac.currentTime;
    if (!force && t - lastAt < 0.05) return; // 1초에 스무 번까지만 바꾼다
    lastAt = t;
    const on = sfxOn() && !document.hidden;
    const k = Math.max(0, Math.min(1.3, lvl));
    if (E.wind) {
      out.gain.setTargetAtTime(on ? Math.max(0.0001, E.vol[1] * k * k) : 0.0001, t, 0.15);
      filt.frequency.setTargetAtTime(300 + 1300 * Math.min(1.2, k), t, 0.15);
      return;
    }
    const rate = E.rate[0] + (E.rate[1] - E.rate[0]) * k + E.th * thr;
    let vol = E.vol[0] + (E.vol[1] - E.vol[0]) * Math.min(1, 0.65 * k + 0.35 * thr);
    // 서 있는 채로 5초가 지나면 엔진 소리를 줄인다 (탈것에 앉아 친구와 이야기할 때 시끄럽지 않게)
    if (k < 0.03 && thr < 0.05) { if (!idleAt) idleAt = t; else if (t - idleAt > 5) vol *= 0.4; } else idleAt = 0;
    for (const s of srcs) s.playbackRate.setTargetAtTime(rate, t, 0.12);
    out.gain.setTargetAtTime(on ? SAMPLE_VOL * vol : 0.0001, t, idleAt && t - idleAt > 5 ? 0.8 : 0.08);
  }
  me.set = (level, throttle = 0) => {
    lvl = Number.isFinite(level) ? level : 0;
    thr = Math.max(0, Math.min(1, throttle || 0));
    if (!srcs) build();
    apply();
  };
  me.hush = () => { if (srcs) out.gain.setTargetAtTime(0.0001, ac.currentTime, 0.05); lastAt = 0; };
  me.stop = () => {
    dead = true;
    liveEngines.delete(me);
    if (!srcs) return;
    const t = ac.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setTargetAtTime(0.0001, t, 0.07);
    for (const s of srcs) { try { s.stop(t + 0.45); } catch (e) { /* 이미 멈췄다 */ } }
    const o = out;
    setTimeout(() => { try { o.disconnect(); } catch (e) { /* 무시 */ } }, 700);
    srcs = null;
  };
  return me;
}
// 화면을 내리거나 다른 앱으로 가면 엔진 소리를 바로 줄인다 (돌아오면 다음 그림 때 다시 커진다)
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) liveEngines.forEach((e) => e.hush()); });

// ---------- 불꽃놀이 소리 ----------
// 불꽃 소리는 길게 끌리므로 3초짜리 잡음을 되풀이해 쓰고, 여러 개가 겹쳐도 깨지지 않게 압축기를 거친다.
// 휴대폰 스피커는 아주 낮은 소리를 잘 못 내서, '펑'과 '타닥' 소리는 귀에 잘 들리는 높이로 만든다.
let fxBus = null, longNoise = null;
function bus() {
  if (!fxBus) {
    fxBus = ac.createDynamicsCompressor();
    fxBus.threshold.value = -16;
    fxBus.knee.value = 12;
    fxBus.ratio.value = 4;
    fxBus.attack.value = 0.003;
    fxBus.release.value = 0.3;
    const g = ac.createGain();
    g.gain.value = FW_GAIN;
    fxBus.connect(g);
    g.connect(master);
  }
  return fxBus;
}
function fxNoise({ dur = 0.3, vol = 0.2, freq = 1200, freq2 = 0, q = 0.8, kind = 'bandpass', delay = 0, attack = 0.004, hold = 0 }) {
  if (!longNoise) {
    longNoise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const d = longNoise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  g.gain.value = 0.0001; // 시작하는 첫 점에서 크기가 처음 값(1)으로 튀어 '틱' 소리가 나지 않게
  s.buffer = longNoise;
  s.loop = true;
  f.type = kind;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (freq2) f.frequency.exponentialRampToValueAtTime(freq2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
  if (hold > attack) g.gain.setValueAtTime(Math.max(0.0002, vol), t + hold); // hold: 그때까지 소리를 그대로 낸다
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(bus());
  s.start(t, Math.random() * 2);
  s.stop(t + dur + 0.05);
}
function fxTone({ f = 440, f2 = 0, type = 'sine', dur = 0.3, vol = 0.1, delay = 0, attack = 0.005, vib = 0, hold = 0 }) {
  const t = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  g.gain.value = 0.0001; // 시작하는 첫 점에서 크기가 처음 값(1)으로 튀어 '틱' 소리가 나지 않게
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  if (vib) {
    const l = ac.createOscillator(), lg = ac.createGain();
    l.frequency.value = 9;
    lg.gain.value = vib;
    l.connect(lg);
    lg.connect(o.frequency);
    l.start(t);
    l.stop(t + dur + 0.05);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
  if (hold > attack) g.gain.setValueAtTime(Math.max(0.0002, vol), t + hold); // hold: 그때까지 소리를 그대로 낸다
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(bus());
  o.start(t);
  o.stop(t + dur + 0.05);
}
// 불꽃이 올라갈 때: 높아지는 휘파람과 쉭 소리 (vol: 멀면 작게)
function fwLaunch(vol = 1) {
  fxTone({ f: 520, f2: 1750, type: 'sine', dur: 1.25, vol: 0.055 * vol, attack: 0.12, hold: 0.85, vib: 22 });
  fxNoise({ dur: 1.15, vol: 0.045 * vol, freq: 2600, freq2: 6200, q: 0.7, attack: 0.06, hold: 0.7 });
}
// 불꽃이 터질 때: 펑(높은 잡음) + 쿵(낮은 울림과 들리는 배음) + 우르릉 잔향 + 메아리 + 타닥타닥
// 10연발: crackle(타닥타닥)은 작은 소리만, willow(금빛 버들)는 크게 터지고 쏴아 내려앉는 소리, mini(갈래 끝)는 작게
function fwBurst(kind = 'spark', vol = 1) {
  if (kind === 'crackle') {
    for (let i = 0; i < 26; i++) fxNoise({ dur: rnd(0.015, 0.04), vol: rnd(0.06, 0.15) * vol, freq: rnd(3000, 8000), q: 1.6, delay: rnd(0, 0.75), attack: 0.002 });
    return;
  }
  const v = vol * (kind === 'flower2' || kind === 'mini' ? 0.6 : kind === 'willow' ? 1.15 : 1);
  if (kind === 'willow') fxNoise({ dur: 3.2, vol: 0.08 * v, freq: 5200, freq2: 2400, q: 0.6, delay: 0.3, attack: 0.3 });
  fxNoise({ dur: 0.24, vol: 0.6 * v, freq: 1500, q: 0.5, attack: 0.002 });
  fxTone({ f: 160, f2: 48, type: 'sine', dur: 0.85, vol: 0.55 * v, attack: 0.004 });
  fxTone({ f: 320, f2: 110, type: 'triangle', dur: 0.45, vol: 0.2 * v, attack: 0.004 });
  fxNoise({ dur: 1.7, vol: 0.3 * v, freq: 2600, freq2: 220, q: 0.4, kind: 'lowpass', attack: 0.01 });
  fxNoise({ dur: 1.2, vol: 0.11 * v, freq: 900, freq2: 180, q: 0.5, kind: 'lowpass', delay: 0.36, attack: 0.04 });
  const n = kind === 'heart' ? 10 : kind === 'flower2' ? 8 : 18;
  const until = kind === 'spark' ? 1.9 : 1.5;
  for (let i = 0; i < n; i++) fxNoise({ dur: rnd(0.02, 0.05), vol: rnd(0.05, 0.13) * v, freq: rnd(3500, 7500), q: 1.6, delay: rnd(0.35, until), attack: 0.002 });
  if (kind === 'heart') [1568, 2093, 2637, 3136].forEach((f, i) => fxTone({ f, dur: 0.7, vol: 0.05 * v, delay: 0.45 + i * 0.13 }));
}
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- 피아노 (내 집 피아노) ----------
// 줄을 친 소리처럼: 배음이 많은 소리로 세게 시작해 금방 조금 줄고, 그다음 천천히 사라진다. 높은 음일수록 빨리 사라지고,
// 시간이 지나면 밝은 배음부터 먼저 줄어든다(낮은 거르개). 줄 두 개를 아주 조금 다르게 맞춰 울림을 만들고, 망치 소리를 살짝 섞는다.
let pianoWave = null;
const voices = [];
function pianoTimbre() {
  if (!pianoWave) {
    const amp = [0, 1, 0.5, 0.33, 0.22, 0.16, 0.1, 0.07, 0.05, 0.035, 0.025, 0.018, 0.012];
    const re = new Float32Array(amp.length), im = new Float32Array(amp.length);
    amp.forEach((a, i) => { im[i] = a; });
    pianoWave = ac.createPeriodicWave(re, im);
  }
  return pianoWave;
}
// 피아노 소리를 낼 수 있는지 (소리를 껐거나 아직 화면을 누르기 전이면 false)
export function pianoReady() { return ready(); }
// midi 번호(가운데 도 60)의 음을 친다. vel 세기(0~1), delay 몇 초 뒤. 돌려주는 함수를 부르면 건반에서 손을 뗀 것처럼 소리를 멈춘다.
export function pianoKey(midi, { vel = 1, delay = 0 } = {}) {
  if (!ready()) return () => {};
  try {
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    const t = ac.currentTime + delay;
    const tc = Math.max(0.35, Math.min(1.6, 1.25 - (midi - 60) * 0.03)); // 사라지는 빠르기 (낮은 음은 길게)
    const peak = 0.062 * Math.max(0.2, Math.min(1, vel)) * (midi < 52 ? 1.15 : midi > 76 ? 0.85 : 1);
    const g = ac.createGain(), lp = ac.createBiquadFilter();
    g.gain.value = 0.0001;
    lp.type = 'lowpass';
    lp.Q.value = 0.3;
    lp.frequency.setValueAtTime(Math.min(14000, f * 9), t);
    lp.frequency.setTargetAtTime(Math.min(9000, f * 3), t + 0.02, tc * 0.8);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.005);
    g.gain.setTargetAtTime(peak * 0.42, t + 0.005, 0.09);
    g.gain.setTargetAtTime(0.0001, t + 0.25, tc);
    const oscs = [1, 1.0011].map((k) => {
      const o = ac.createOscillator();
      o.setPeriodicWave(pianoTimbre());
      o.frequency.setValueAtTime(f * k, t);
      o.connect(lp);
      return o;
    });
    lp.connect(g);
    g.connect(master);
    const end = t + 0.25 + tc * 7;
    for (const o of oscs) { o.start(t); o.stop(end); }
    noise({ dur: 0.03, vol: 0.025 * vel, freq: Math.min(6000, f * 5), q: 1.2, delay }); // 망치가 줄을 치는 소리
    const voice = { g, oscs, done: false, end };
    const release = () => {
      if (voice.done) return;
      voice.done = true;
      const now = Math.max(ac.currentTime, t + 0.06);
      g.gain.cancelScheduledValues(now);
      g.gain.setTargetAtTime(0.0001, now, 0.07);
      for (const o of oscs) { try { o.stop(now + 0.5); } catch (e) { /* 이미 멈춤 */ } }
    };
    voice.release = release;
    voices.push(voice);
    // 너무 많이 겹치면 오래된 음부터 멈춘다
    while (voices.length && (voices.length > 28 || voices[0].end < ac.currentTime)) {
      const old = voices.shift();
      if (voices.length >= 28) old.release();
    }
    return release;
  } catch (e) { return () => {}; }
}

export const sfx = {
  // 천둥: 멀리서 우르릉 (휴대폰 스피커에도 들리게 낮은 소리에 조금 높은 소리를 섞는다). v: 크기 (비 올 때 치는 먼 번개는 0.6)
  thunder: play((v = 1) => {
    fxNoise({ dur: 2.6, vol: 0.5 * v, freq: 160, freq2: 70, q: 0.7, kind: 'lowpass', attack: 0.08, hold: 0.5 });
    fxNoise({ dur: 1.4, vol: 0.18 * v, freq: 900, freq2: 260, q: 0.6, kind: 'lowpass', attack: 0.02, delay: 0.05 });
    fxNoise({ dur: 1.8, vol: 0.28 * v, freq: 120, q: 0.8, kind: 'lowpass', attack: 0.2, delay: 0.6 });
  }),
  tap: play(() => tone({ f: 760, f2: 1050, dur: 0.07, vol: 0.09 })), // 단추 '톡'은 만든 소리 그대로 (녹음 '톡'은 낮은 소리라 휴대폰에서 잘 안 들렸다)
  pop: play((soft = false) => either('pop', { vol: soft ? 0.7 : 1.16, rate: rnd(0.95, 1.1) }, () => tone({ f: rnd(480, 560), f2: rnd(880, 980), dur: 0.09, vol: soft ? 0.07 : 0.14 }))),
  open: play(() => { tone({ f: 523, type: 'triangle', dur: 0.13, vol: 0.12 }); tone({ f: 784, type: 'triangle', dur: 0.16, vol: 0.12, delay: 0.07 }); }),
  close: play(() => { tone({ f: 784, type: 'triangle', dur: 0.1, vol: 0.09 }); tone({ f: 587, type: 'triangle', dur: 0.13, vol: 0.09, delay: 0.06 }); }),
  fruit: play(() => { if (samp('coin', { vol: 0.6 })) { samp('coin', { vol: 0.32, rate: 1.5, delay: 0.09 }); return; } tone({ f: 1047, type: 'triangle', dur: 0.11, vol: 0.13 }); tone({ f: 1568, type: 'triangle', dur: 0.18, vol: 0.13, delay: 0.08 }); tone({ f: 2093, dur: 0.2, vol: 0.04, delay: 0.14 }); }),
  success: play(() => {
    [523, 659, 784, 1047].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.24, vol: 0.12, delay: i * 0.09 }));
    tone({ f: 2093, dur: 0.5, vol: 0.04, delay: 0.36 });
  }),
  fail: play(() => { tone({ f: 392, f2: 330, type: 'triangle', dur: 0.16, vol: 0.11 }); tone({ f: 294, f2: 247, type: 'triangle', dur: 0.24, vol: 0.11, delay: 0.14 }); }),
  ding: play(() => { tone({ f: 1046, dur: 0.3, vol: 0.1 }); tone({ f: 1568, dur: 0.25, vol: 0.05, delay: 0.02 }); }),
  invite: play(() => { [0, 0.28].forEach((d) => { tone({ f: 1318, dur: 0.5, vol: 0.11, delay: d }); tone({ f: 1975, dur: 0.35, vol: 0.04, delay: d }); }); }),
  splash: play(() => { if (samp('splash', { vol: 0.67, rate: rnd(0.9, 1.1) })) return; noise({ dur: 0.38, vol: 0.22, freq: 1400, freq2: 500, q: 0.8 }); tone({ f: 320, f2: 120, dur: 0.2, vol: 0.1, delay: 0.05 }); }),
  bite: play(() => { tone({ f: 1400, dur: 0.06, vol: 0.12 }); tone({ f: 1860, dur: 0.08, vol: 0.12, delay: 0.07 }); }),
  tick: play(() => tone({ f: rnd(1700, 1950), dur: 0.03, vol: 0.06 })),
  stone: play(() => { noise({ dur: 0.05, vol: 0.28, freq: 2600, q: 1.5, kind: 'highpass' }); tone({ f: 210, f2: 160, type: 'triangle', dur: 0.07, vol: 0.13 }); }),
  blub: play(() => tone({ f: rnd(260, 320), f2: rnd(640, 760), dur: 0.09, vol: 0.12 })),
  // 바닷속 보글보글: 작은 방울 두세 개가 잇달아 올라간다
  bubble: play(() => { const n = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) tone({ f: rnd(420, 560), f2: rnd(900, 1250), dur: rnd(0.05, 0.08), vol: rnd(0.035, 0.06), delay: i * rnd(0.07, 0.13) }); }),
  whoosh: play(() => noise({ dur: 0.3, vol: 0.08, freq: 400, freq2: 2400, q: 0.7 })),
  // 레이싱 섬 부스터: 바람 소리가 높아지며 부웅
  boost: play(() => { noise({ dur: 0.55, vol: 0.12, freq: 300, freq2: 2600, q: 0.7 }); tone({ f: 220, f2: 880, type: 'sawtooth', dur: 0.45, vol: 0.04 }); tone({ f: 660, f2: 1320, type: 'triangle', dur: 0.3, vol: 0.05, delay: 0.1 }); }),
  // 칼질: 사각 소리와 도마에 닿는 통 소리
  chop: play(() => { noise({ dur: 0.06, vol: 0.22, freq: rnd(3200, 4200), q: 2, kind: 'bandpass' }); tone({ f: rnd(170, 210), f2: 110, type: 'triangle', dur: 0.08, vol: 0.16, delay: 0.02 }); }),
  // 부스럭: 잎사귀가 스치는 짧은 소리 몇 번 (숨바꼭질)
  rustle: play(() => { for (let i = 0; i < 4; i++) noise({ dur: 0.09 + Math.random() * 0.05, vol: 0.07, freq: rnd(2400, 3800), q: 1.4, kind: 'bandpass', delay: i * 0.11 + Math.random() * 0.04 }); }),
  // 쏙: 숨을 곳에 숨는 소리 (숨바꼭질)
  tuck: play(() => { noise({ dur: 0.18, vol: 0.08, freq: 1800, freq2: 600, q: 0.9 }); tone({ f: 520, f2: 260, type: 'triangle', dur: 0.14, vol: 0.07, delay: 0.05 }); }),
  // 지글지글
  sizzle: play(() => { noise({ dur: 0.5, vol: 0.09, freq: 5200, q: 0.6, kind: 'highpass' }); noise({ dur: 0.35, vol: 0.05, freq: 2600, freq2: 4200, q: 1.2, delay: 0.12 }); }),
  // 찰칵: 네컷 사진관 셔터 (짧은 딸깍 두 번과 높은 띠)
  shutter: play(() => { noise({ dur: 0.04, vol: 0.26, freq: 3200, q: 1.2, kind: 'bandpass' }); noise({ dur: 0.06, vol: 0.2, freq: 1900, q: 1, kind: 'bandpass', delay: 0.09 }); tone({ f: 2400, dur: 0.04, vol: 0.04 }); }),
  door: play(() => { tone({ f: 330, f2: 410, type: 'triangle', dur: 0.12, vol: 0.08 }); noise({ dur: 0.1, vol: 0.05, freq: 900, q: 1 }); }),
  // 집 넓히기 공사: 망치로 나무를 두드리는 소리 (통 하고 짧게 울린다)
  hammer: play(() => { noise({ dur: 0.04, vol: 0.26, freq: rnd(1500, 2100), q: 1.6, kind: 'bandpass' }); tone({ f: rnd(260, 320), f2: 150, type: 'triangle', dur: 0.09, vol: 0.15 }); tone({ f: rnd(900, 1100), dur: 0.05, vol: 0.04, delay: 0.01 }); }),
  // 범퍼카: 쿵 부딪히는 소리와 빵빵
  bonk: play(() => { tone({ f: 190, f2: 90, type: 'sine', dur: 0.16, vol: 0.14 }); noise({ dur: 0.08, vol: 0.12, freq: 700, q: 0.8, kind: 'lowpass' }); tone({ f: 620, f2: 880, type: 'triangle', dur: 0.08, vol: 0.06, delay: 0.05 }); }),
  honk: play(() => { [0, 0.18].forEach((d) => { tone({ f: 415, type: 'square', dur: 0.12, vol: 0.05, delay: d }); tone({ f: 523, type: 'square', dur: 0.12, vol: 0.04, delay: d }); }); }),
  // 탈것 경적 부품: 뿌우(큰 트럭), 삐뽀삐뽀(사이렌), 꽥꽥(오리), 노래(도미솔도)
  toot: play(() => { tone({ f: 147, type: 'sawtooth', dur: 0.62, vol: 0.06, attack: 0.04 }); tone({ f: 185, type: 'square', dur: 0.62, vol: 0.035, attack: 0.04 }); tone({ f: 220, type: 'triangle', dur: 0.62, vol: 0.05, attack: 0.04 }); }),
  siren: play(() => { [0, 0.3, 0.6, 0.9].forEach((d, i) => tone({ f: i % 2 ? 740 : 988, type: 'triangle', dur: 0.28, vol: 0.08, delay: d, attack: 0.02 })); }),
  quack: play(() => { [0, 0.22].forEach((d) => { tone({ f: 620, f2: 380, type: 'sawtooth', dur: 0.14, vol: 0.05, delay: d }); noise({ dur: 0.1, vol: 0.04, freq: 1200, q: 2, delay: d }); }); }),
  tune: play(() => { [523, 659, 784, 1046].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.2, vol: 0.09, delay: i * 0.13 })); }),
  // 열매 먹기: 아삭
  munch: play(() => { if (samp('eat', { vol: 0.73, rate: rnd(0.92, 1.12) })) return; noise({ dur: 0.08, vol: 0.3, freq: rnd(2400, 3200), q: 1.4 }); noise({ dur: 0.06, vol: 0.18, freq: rnd(1500, 2000), q: 1.2, delay: 0.06 }); }),
  // 동물 소리 (soft면 작게)
  // 강아지: 멍멍 (size: 품종 크기. 작은 강아지는 높고 빠르게, 큰 개는 낮게)
  bark: play((soft = false, size = 1) => {
    const r = Math.max(0.82, Math.min(1.45, 1.08 / Math.max(0.6, size)));
    if (samp('woof', { vol: soft ? 0.27 : 0.57, rate: r * rnd(0.96, 1.04) })) { samp('woof', { vol: soft ? 0.23 : 0.5, rate: r * rnd(0.96, 1.06), delay: 0.24 / r }); return; }
    const v = soft ? 0.07 : 0.13; tone({ f: 520, f2: 330, type: 'sawtooth', dur: 0.09, vol: v * 0.6 }); tone({ f: 470, f2: 300, type: 'triangle', dur: 0.1, vol: v, delay: 0.16 }); }),
  meow: play((soft = false) => { if (samp('meow', { vol: soft ? 0.35 : 0.7, rate: rnd(1.0, 1.12) })) return; const v = soft ? 0.06 : 0.11; tone({ f: 620, f2: 880, type: 'triangle', dur: 0.16, vol: v }); tone({ f: 880, f2: 520, type: 'triangle', dur: 0.26, vol: v, delay: 0.15 }); }),
  // 불꽃놀이: 올라가는 소리와 터지는 소리 (kind: spark, flower, flower2, heart / vol: 거리에 따라 0.3~1)
  fwLaunch: play((vol = 1) => fwLaunch(vol)),
  firework: play((kind = 'spark', vol = 1) => fwBurst(kind, vol)),
  boom: play((soft = false) => fwBurst(soft ? 'flower2' : 'spark', 1)),
  // 애완동물: 토끼 깡충, 병아리 삐약
  // 튜브끼리 부딪힐 때 '뽀잉'
  boing: play(() => { tone({ f: 260, f2: 640, type: 'sine', dur: 0.16, vol: 0.14 }); tone({ f: 640, f2: 380, type: 'triangle', dur: 0.16, vol: 0.06, delay: 0.13 }); }),
  // 토끼: 코를 킁킁 (녹음), 없으면 깡충 소리
  sniff: play(() => either('sniff', { vol: 0.54, rate: rnd(1.0, 1.15) }, () => sfx.hop())),
  hop: play(() => { tone({ f: 420, f2: 880, type: 'triangle', dur: 0.12, vol: 0.09 }); tone({ f: 560, f2: 1100, type: 'triangle', dur: 0.1, vol: 0.06, delay: 0.14 }); }),
  peep: play((soft = false) => { if (samp('chick', { vol: soft ? 0.24 : 0.45, rate: rnd(0.95, 1.1) })) { samp('chick', { vol: soft ? 0.21 : 0.39, rate: rnd(1.0, 1.15), delay: 0.17 }); return; } const v = soft ? 0.05 : 0.09; tone({ f: 2300, f2: 3000, dur: 0.07, vol: v }); tone({ f: 2400, f2: 3100, dur: 0.07, vol: v, delay: 0.12 }); }),
  // 폴짝 뛰기: 통 올라가는 소리
  jump: play(() => { if (samp('jump', { vol: 0.36, rate: rnd(0.96, 1.06) })) return; tone({ f: 330, f2: 760, type: 'triangle', dur: 0.14, vol: 0.1 }); tone({ f: 660, f2: 990, dur: 0.08, vol: 0.04, delay: 0.06 }); }),
  tweet: play(() => { [0, 0.13, 0.24].forEach((d, i) => tone({ f: 2600 + i * 300, f2: 3600 + i * 200, dur: 0.06, vol: 0.035, delay: d })); }),
  // 앵무새: 꽥 하고 높은 소리 두 번
  // 특별한 친구: 사자·호랑이 어흥, 곰 으르렁, 티라노 크아앙, 기린 킁킁 (무섭지 않게 작고 짧게)
  cubRoar: play((soft = false) => { if (samp('growl', { vol: soft ? 0.32 : 0.65, rate: rnd(1.18, 1.28) })) return; const v = soft ? 0.05 : 0.1; tone({ f: 330, f2: 190, type: 'sawtooth', dur: 0.34, vol: v * 0.45, attack: 0.03 }); tone({ f: 260, f2: 160, type: 'triangle', dur: 0.38, vol: v, attack: 0.03 }); noise({ dur: 0.3, vol: v * 0.5, freq: 800, freq2: 300, q: 0.9 }); }),
  grumble: play((soft = false) => { if (samp('growl', { vol: soft ? 0.28 : 0.56, rate: rnd(0.95, 1.05) })) return; const v = soft ? 0.05 : 0.1; tone({ f: 150, f2: 115, type: 'sawtooth', dur: 0.42, vol: v * 0.5, attack: 0.05 }); tone({ f: 125, f2: 100, type: 'triangle', dur: 0.46, vol: v, attack: 0.05 }); noise({ dur: 0.4, vol: v * 0.45, freq: 400, freq2: 200, q: 0.8, kind: 'lowpass' }); }),
  // 티라노 크아앙: 높게 시작해 점점 낮아진다 (2026-12-09 '잘 안 들리네'에 따라 휴대폰 스피커 높이에서 더 크게)
  dinoRoar: play((soft = false) => { if (samp('growl', { vol: soft ? 0.42 : 0.85, rate: rnd(0.92, 0.98), glide: 0.78 })) return; const v = soft ? 0.05 : 0.1; tone({ f: 420, f2: 170, type: 'sawtooth', dur: 0.5, vol: v * 0.45, attack: 0.04 }); tone({ f: 330, f2: 150, type: 'triangle', dur: 0.52, vol: v, attack: 0.04 }); noise({ dur: 0.46, vol: v * 0.55, freq: 1000, freq2: 260, q: 0.8 }); }),
  snort: play((soft = false) => { const v = soft ? 0.07 : 0.14; noise({ dur: 0.1, vol: v, freq: 900, q: 1 }); noise({ dur: 0.12, vol: v, freq: 800, q: 1, delay: 0.16 }); tone({ f: 140, f2: 110, type: 'triangle', dur: 0.1, vol: v * 0.3, delay: 0.16 }); }),
  squawk: play((soft = false) => { if (samp('parrot', { vol: soft ? 0.23 : 0.45, rate: rnd(0.95, 1.08) })) return; const v = soft ? 0.05 : 0.09; tone({ f: 1200, f2: 1700, type: 'sawtooth', dur: 0.09, vol: v * 0.5 }); tone({ f: 1500, f2: 1100, type: 'triangle', dur: 0.12, vol: v, delay: 0.12 }); }),
  // 바다 낚시: 릴 감는 드르륵, 줄 푸는 스르륵, 물고기가 당길 때 덜컥, 줄 끊김
  reel: play((n = 5) => { for (let i = 0; i < n; i++) noise({ dur: 0.018, vol: 0.12, freq: 3200, q: 2.5, delay: i * 0.035 }); }),
  unreel: play(() => { noise({ dur: 0.35, vol: 0.06, freq: 2600, freq2: 1500, q: 1.2 }); }),
  tug: play(() => { tone({ f: 150, f2: 90, type: 'triangle', dur: 0.14, vol: 0.12 }); noise({ dur: 0.09, vol: 0.08, freq: 600, q: 0.8, kind: 'lowpass' }); }),
  snap: play(() => { noise({ dur: 0.05, vol: 0.3, freq: 4200, q: 2, kind: 'highpass' }); tone({ f: 900, f2: 180, type: 'triangle', dur: 0.25, vol: 0.1, delay: 0.03 }); }),
  // 보드게임 섬: 종(땡!), 카드 넘기기, 윷가락 떨어지는 소리
  // 나눔 종탑 (2026-12-25): 큰 종이 두 번. v 크기(0~1), 멀수록 작다. 종은 바탕음 위로 단3도·5도·옥타브가 섞여 울린다
  church: play((v = 1) => {
    for (const [at, k] of [[0, 1], [1.6, 0.8]]) for (const [r, vol, dur] of [[0.5, 0.05, 4.6], [1, 0.07, 3.8], [1.19, 0.035, 2.8], [1.5, 0.022, 2.2], [2, 0.045, 1.9], [2.67, 0.014, 1.1], [4, 0.01, 0.6]]) tone({ f: 392 * r, dur, vol: Math.max(0.0004, vol * v * k), delay: at, attack: 0.004 });
  }),
  bell: play(() => { tone({ f: 2093, dur: 1.1, vol: 0.12 }); tone({ f: 3136, dur: 0.7, vol: 0.05 }); tone({ f: 4186, dur: 0.4, vol: 0.03 }); tone({ f: 1046, type: 'triangle', dur: 0.5, vol: 0.05 }); }),
  card: play(() => { noise({ dur: 0.08, vol: 0.12, freq: 2600, freq2: 4600, q: 0.9 }); tone({ f: 420, f2: 300, type: 'triangle', dur: 0.05, vol: 0.05, delay: 0.05 }); }),
  clack: play(() => { for (let i = 0; i < 4; i++) { const d = 0.32 + i * rnd(0.05, 0.09); noise({ dur: 0.035, vol: 0.22, freq: rnd(1800, 2800), q: 2, delay: d }); tone({ f: rnd(240, 340), type: 'triangle', dur: 0.06, vol: 0.08, delay: d }); } }),
  // 녹음 소리로 새로 생긴 것 (2026-12-09). 녹음이 없으면 소리를 내지 않거나 비슷한 만든 소리를 낸다
  // 땅에 내려앉기 (점프 끝)
  land: play(() => { samp('land', { vol: 0.51, rate: rnd(0.9, 1.05) }); }),
  // 발소리: surface 'water'(헤엄), 'sand'(모래), 'wood'(나무 바닥), 그 밖(흙·풀·돌길). 달리면 조금 크게
  step: play((surface = '', run = false) => {
    const v = run ? 0.52 : 0.38;
    if (surface === 'water') samp('splash', { vol: 0.17, rate: rnd(1.15, 1.35) });
    else if (surface === 'sand') samp('sand', { vol: v * 0.42, rate: rnd(0.95, 1.15) });
    else samp('step', { vol: v, rate: (surface === 'wood' ? 0.82 : 1) * rnd(0.92, 1.08) });
  }),
  // 부딪힘: 범퍼카, 경주차
  crash: play((soft = false) => either('crash', { vol: soft ? 0.49 : 0.82, rate: rnd(0.92, 1.1) }, () => sfx.bonk())),
  // 삽으로 모래 파기
  dig: play(() => either('dig', { vol: 0.85, rate: rnd(0.95, 1.1) }, () => sfx.chop())),
  // 고양이를 안아 줄 때 그르릉
  purr: play(() => either('purr', { vol: 0.63, rate: rnd(0.95, 1.05) }, () => sfx.meow(true))),
};

// ---------- 새벽 동굴 오락실: 옛날 오락실 같은 소리 (네모 물결과 잡음) ----------
// k: 연속으로 물리친 수에 따라 '뿅' 소리가 조금씩 높아진다 (0~7)
const semi = (f, n) => f * Math.pow(2, n / 12);
export const arcadeSfx = {
  shoot: play(() => tone({ f: rnd(1250, 1400), f2: 620, type: 'square', dur: 0.05, vol: 0.022, attack: 0.002 })),
  hit: play(() => { tone({ f: 420, f2: 210, type: 'square', dur: 0.045, vol: 0.05, attack: 0.002 }); noise({ dur: 0.035, vol: 0.08, freq: 3200, q: 1.2, kind: 'highpass' }); }),
  pop: play((k = 0) => {
    const s = Math.min(7, k) * 2;
    noise({ dur: 0.16, vol: 0.2, freq: 2400, freq2: 380, q: 0.9 });
    tone({ f: semi(660, s), f2: semi(1320, s), type: 'square', dur: 0.07, vol: 0.05, attack: 0.002 });
    tone({ f: semi(1320, s), type: 'triangle', dur: 0.09, vol: 0.06, delay: 0.05 });
  }),
  combo: play((m = 2) => { [0, 4, 7, 12].forEach((n, i) => tone({ f: semi(523, n + (m - 2) * 2), type: 'square', dur: 0.06, vol: 0.04, delay: i * 0.045, attack: 0.002 })); }),
  gem: play(() => { tone({ f: 1568, type: 'square', dur: 0.05, vol: 0.035, attack: 0.002 }); tone({ f: 2093, type: 'square', dur: 0.09, vol: 0.035, delay: 0.05, attack: 0.002 }); }),
  heart: play(() => { [784, 1047, 1319].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.12, vol: 0.1, delay: i * 0.07 })); }),
  hurt: play(() => { tone({ f: 260, f2: 70, type: 'sawtooth', dur: 0.28, vol: 0.09, attack: 0.003 }); noise({ dur: 0.22, vol: 0.16, freq: 900, freq2: 200, q: 0.7, kind: 'lowpass' }); }),
  power: play(() => { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone({ f: semi(523, n), type: 'square', dur: 0.07, vol: 0.04, delay: i * 0.05, attack: 0.002 })); }),
  bomb: play(() => {
    tone({ f: 220, f2: 1760, type: 'sine', dur: 0.55, vol: 0.12, attack: 0.02 });
    noise({ dur: 0.6, vol: 0.12, freq: 500, freq2: 5000, q: 0.6 });
    [1047, 1319, 1568, 2093].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.7, vol: 0.06, delay: 0.25 + i * 0.03 }));
  }),
  warn: play(() => { tone({ f: 990, type: 'square', dur: 0.04, vol: 0.03, attack: 0.002 }); tone({ f: 990, type: 'square', dur: 0.04, vol: 0.03, delay: 0.09, attack: 0.002 }); }),
  zap: play(() => tone({ f: 520, f2: 260, type: 'triangle', dur: 0.1, vol: 0.05 })),
  spawn: play(() => noise({ dur: 0.25, vol: 0.05, freq: 300, freq2: 900, q: 2 })),
  wave: play(() => { tone({ f: 784, type: 'square', dur: 0.09, vol: 0.045, attack: 0.002 }); tone({ f: 1047, type: 'square', dur: 0.16, vol: 0.045, delay: 0.1, attack: 0.002 }); }),
  bossIn: play(() => {
    tone({ f: 110, f2: 55, type: 'sawtooth', dur: 1.1, vol: 0.09, attack: 0.05 });
    noise({ dur: 1.2, vol: 0.12, freq: 220, freq2: 90, q: 0.8, kind: 'lowpass' });
    [392, 370, 349, 330].forEach((f, i) => tone({ f, type: 'square', dur: 0.16, vol: 0.035, delay: 0.25 + i * 0.18, attack: 0.002 }));
  }),
  bossHit: play(() => { tone({ f: 190, f2: 140, type: 'square', dur: 0.05, vol: 0.05, attack: 0.002 }); noise({ dur: 0.04, vol: 0.06, freq: 1800, q: 1 }); }),
  bossDown: play(() => {
    for (let i = 0; i < 7; i++) { noise({ dur: 0.3, vol: 0.2, freq: rnd(900, 2200), freq2: 200, q: 0.8, delay: i * 0.14 }); tone({ f: rnd(90, 140), f2: 50, type: 'triangle', dur: 0.25, vol: 0.12, delay: i * 0.14 }); }
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ f, type: 'square', dur: 0.2, vol: 0.045, delay: 1.1 + i * 0.09, attack: 0.002 }));
    tone({ f: 2093, type: 'triangle', dur: 0.8, vol: 0.06, delay: 1.55 });
  }),
  win: play(() => { [523, 659, 784, 1047].forEach((f, i) => { tone({ f, type: 'square', dur: 0.16, vol: 0.04, delay: i * 0.11, attack: 0.002 }); tone({ f: f / 2, type: 'triangle', dur: 0.18, vol: 0.08, delay: i * 0.11 }); }); tone({ f: 1568, type: 'square', dur: 0.4, vol: 0.04, delay: 0.46, attack: 0.002 }); }),
  // 갑주 기술과 큰 그림자 소리
  slash: play(() => { noise({ dur: 0.16, vol: 0.12, freq: 3000, freq2: 900, q: 0.8 }); tone({ f: 900, f2: 1600, type: 'triangle', dur: 0.1, vol: 0.04 }); }),
  block: play(() => tone({ f: 1500, f2: 1100, type: 'square', dur: 0.035, vol: 0.025, attack: 0.002 })),
  chain: play(() => { noise({ dur: 0.14, vol: 0.09, freq: 5000, q: 1.5, kind: 'highpass' }); tone({ f: 1800, f2: 600, type: 'square', dur: 0.12, vol: 0.025, attack: 0.002 }); }),
  radial: play(() => { [1047, 1319, 1568].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.12, vol: 0.05, delay: i * 0.03 })); }),
  guard: play(() => { tone({ f: 880, type: 'triangle', dur: 0.25, vol: 0.09 }); tone({ f: 1320, type: 'triangle', dur: 0.3, vol: 0.06, delay: 0.06 }); noise({ dur: 0.2, vol: 0.06, freq: 4000, q: 1, kind: 'highpass' }); }),
  stomp: play(() => { tone({ f: 120, f2: 40, type: 'sine', dur: 0.45, vol: 0.22 }); noise({ dur: 0.35, vol: 0.14, freq: 300, freq2: 80, q: 0.7, kind: 'lowpass' }); }),
  roar: play(() => { tone({ f: 160, f2: 90, type: 'sawtooth', dur: 0.6, vol: 0.07, attack: 0.04 }); noise({ dur: 0.6, vol: 0.1, freq: 500, freq2: 200, q: 0.8 }); }),
  tele: play(() => { tone({ f: 600, f2: 1400, type: 'sine', dur: 0.2, vol: 0.06 }); tone({ f: 1400, f2: 500, type: 'sine', dur: 0.2, vol: 0.05, delay: 0.18 }); }),
  // 물결 20부터 나오는 센 그림자: 빛줄기(미움 그림자), 떨어지는 걱정 덩이와 터지는 소리(걱정 그림자)
  laser: play(() => { tone({ f: 1800, f2: 260, type: 'sawtooth', dur: 0.42, vol: 0.045, attack: 0.002 }); noise({ dur: 0.4, vol: 0.07, freq: 2400, freq2: 600, q: 0.9 }); }),
  drop: play(() => tone({ f: 1100, f2: 320, type: 'triangle', dur: 0.3, vol: 0.045 })),
  boom: play(() => { tone({ f: 95, f2: 32, type: 'sine', dur: 0.4, vol: 0.2 }); noise({ dur: 0.32, vol: 0.13, freq: 700, freq2: 90, q: 0.7, kind: 'lowpass' }); }),
  over: play(() => { [784, 659, 523, 392].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.24, vol: 0.1, delay: i * 0.2 })); tone({ f: 196, f2: 130, type: 'square', dur: 0.6, vol: 0.03, delay: 0.8, attack: 0.002 }); }),
};

// ---------- 오락실 음악: 이 앱을 위해 새로 지은 짧은 곡 (가단조, 140bpm, 여덟 마디를 되풀이) ----------
// 한 칸은 8분음표. 숫자는 MIDI 음 번호, '-'는 앞 음을 늘이고 '.'는 쉰다. 배경음악을 끈 모드(효과음만, 모두 끔)에서는 울리지 않는다.
const CHIP_LEAD = [
  '76 81 - 79 76 - 74 76', '72 - 74 - 77 - 76 74', '76 79 - 76 72 - 74 76', '74 - 71 - 67 - . .',
  '69 72 76 81 - 79 76 -', '77 - 76 74 72 - 74 -', '76 - 79 - 84 - 83 79', '81 - - - 79 - . .',
].join(' ').split(' ');
const CHIP_BASS = [45, 41, 48, 43, 45, 41, 48, 43]; // 마디마다 근음 (Am F C G)
const CHIP_STEP = 60 / 140 / 2;
let chipTimer = null, chipNext = 0, chipI = 0;
const midiF = (n) => 440 * Math.pow(2, (n - 69) / 12);
function chipNote(i, at) {
  const d = Math.max(0, at - ac.currentTime);
  const tok = CHIP_LEAD[i % CHIP_LEAD.length];
  if (tok !== '-' && tok !== '.') {
    let len = 1;
    while (CHIP_LEAD[(i + len) % CHIP_LEAD.length] === '-' && len < 6) len++;
    tone({ f: midiF(+tok), type: 'square', dur: CHIP_STEP * len * 0.92, vol: 0.014, delay: d, attack: 0.004 });
  }
  const bar = Math.floor(i / 8) % 8, root = CHIP_BASS[bar];
  tone({ f: midiF(root + (i % 2 ? 12 : 0)), type: 'triangle', dur: CHIP_STEP * 0.85, vol: 0.036, delay: d, attack: 0.004 });
  noise({ dur: 0.035, vol: i % 2 ? 0.02 : 0.012, freq: 7000, q: 0.8, kind: 'highpass', delay: d });
  if (i % 4 === 0) tone({ f: 130, f2: 48, type: 'sine', dur: 0.14, vol: 0.07, delay: d, attack: 0.002 });
  if (i % 4 === 2) noise({ dur: 0.1, vol: 0.035, freq: 1800, q: 0.7, delay: d });
}
function chipPump() {
  if (!ac || ac.state !== 'running' || !musicOn() || document.hidden) { chipNext = 0; return; }
  if (!chipNext || chipNext < ac.currentTime) chipNext = ac.currentTime + 0.06;
  while (chipNext < ac.currentTime + 0.18) {
    try { chipNote(chipI, chipNext); } catch (e) { /* 소리는 없어도 괜찮다 */ }
    chipI = (chipI + 1) % CHIP_LEAD.length;
    chipNext += CHIP_STEP;
  }
}
export function startChip() {
  if (chipTimer) return;
  chipI = 0; chipNext = 0;
  chipTimer = setInterval(chipPump, 50);
  chipPump();
}
export function stopChip() { clearInterval(chipTimer); chipTimer = null; chipNext = 0; }
