// 진숲 어린이 마을 — 해수욕장 모래놀이: 모래 파기, 쌓기, 틀로 찍기, 꾸미기 (2026-12-29). 자료는 js/sand-data.js, 3D는 js/sandbox.js
// 모래 마당 앞에 서면 화면이 마당을 내려다보고, 아래 판에서 할 일을 골라 칸을 누르거나 문지른다. '다 만들었어요'를 누르면 서버(kids_sand_save)에
// 남아 친구 화면에도 보이고, 하루가 지나면 밀물에 씻긴다. 열매는 주지 않는다. 놀이 마당처럼 그날 말씀 활동을 한 뒤에 한다.
import * as THREE from './three.module.min.js';
import { h, confetti } from './ui.js';
import { sfx } from './sound.js';
import { bendHit } from './bend.js';
import { message } from './api.js';
import { SAND_N, SAND_KINDS, SAND_ITEMS_MAX, SAND_MIN, SAND_MAX, SAND_RY, SAND_HOURS, flatSand, sandOk, cellH } from './sand-data.js';

const TOOLS = [['dig', '🕳️', '파기'], ['pile', '⛰️', '쌓기'], ['mold', '🏰', '틀 찍기'], ['deco', '🐚', '꾸미기'], ['erase', '🧹', '지우기']];

export function createSand({ v, ui, begin, stopAll, portrait, rpc, getToken, lost, toast, onCelebrate }) {
  let state = null; // 서버에서 받은 것 { plots: [{ slot, by, me, data, left }], mine, cleared }
  let loading = null, lastLoad = 0;

  // 모래 마당들을 서버에서 받아 다시 그린다 (해수욕장 가까이 있을 때 app.js가 가끔 부른다)
  async function refresh(force = false) {
    if (!v.sandPlots || !getToken()) return null;
    if (!force && (loading || performance.now() - lastLoad < 20000)) return loading || state;
    loading = (async () => {
      try {
        state = await rpc('kids_sand', { p_token: getToken() });
        lastLoad = performance.now();
        const shown = new Set();
        for (const p of state.plots || []) {
          if (!sandOk(p.data) || !v.sandPlots.plots[p.slot]) continue;
          shown.add(p.slot);
          if (!(cur && cur.slot === p.slot)) v.sandPlots.render(p.slot, p.data, p.by || '친구');
        }
        for (const p of v.sandPlots.plots) if (!shown.has(p.slot) && !(cur && cur.slot === p.slot)) v.sandPlots.render(p.slot, null, '');
      } catch (e) { if (e.code === 'SESSION') lost(); }
      loading = null;
      return state;
    })();
    return loading;
  }

  let cur = null; // 만드는 중 { slot, d, tool, kind, turn, dirty, stroke }
  async function open(id) {
    const S = v.sandPlots;
    const slot = S ? S.slotOf(id) : -1;
    if (slot < 0) return;
    const st = await refresh(true);
    if (!st) { toast('모래 마당을 불러오지 못했어요. 잠시 뒤에 다시 해 봐요.', 2600); return; }
    const here = (st.plots || []).find((p) => p.slot === slot);
    if (here && !here.me) { toast(`${here.by || '친구'}의 모래상이에요. 빈 모래 마당에서 만들어 봐요. 하루가 지나면 밀물에 씻겨요.`, 3400); return; }
    if (st.mine != null && st.mine !== slot) { toast(`모래 마당 ${st.mine + 1}에 내 모래상이 있어요. 거기서 고쳐 만들어요.`, 3000); return; }
    if (!st.cleared) { toast('놀이 마당이 아직 닫혀 있어요. 오늘 말씀 활동을 마치면 모래놀이를 할 수 있어요.', 3200); return; }
    start(slot, here && sandOk(here.data) ? here.data : null);
  }

  function start(slot, data) {
    stopAll();
    const S = v.sandPlots, p = S.plots[slot], c = S.centerOf(slot), far = portrait() ? 2.4 : 2.0;
    const d = data ? { h: data.h, it: data.it.map((q) => q.slice()) } : { h: flatSand(), it: [] };
    cur = { slot, d, tool: 'dig', kind: 0, turn: 0, dirty: false, stroke: null, saving: false };
    const pl = v.player;
    // 내 주민은 마당 바다 쪽에 서서 마당을 보고, 화면은 땅 쪽 위에서 바다를 바라보며 마당을 내려다본다
    const side = S.toWorld(slot, 0.55, (SAND_N * 0.27) / 2 + 0.55);
    if (pl) { pl.drop && pl.drop(); v.placePlayer(side.x, side.z, SAND_RY + Math.PI, 0); }
    // 아래 판에 가리지 않게 마당보다 조금 앞(땅 쪽)을 보아 마당이 화면 위쪽에 오게 한다
    const back = S.toWorld(slot, 0, -2.6 * far), lk = S.toWorld(slot, 0, -0.3 * far);
    const game = {
      cam: { look: new THREE.Vector3(lk.x, c.y, lk.z), pos: new THREE.Vector3(back.x, c.y + 2.7 * far, back.z) },
      hideTag: true,
      camSpeed: 3,
      cover: { top: 110, bottom: 230 },
      ownsDrag: () => true, // 문질러 파고 쌓는다 (화면 돌리기는 두 손가락이나 '시점')
      onPointer: (type, x, y) => pointer(type, x, y),
      onTap: () => {},
      update: () => {},
      onExit: () => leave(),
      stop: () => { S.showMark(-1); const was = cur; cur = null; if (was && was.dirty && !was.saved) restore(was.slot); },
    };
    begin('sand', `모래 마당 ${slot + 1}`, game, [], -1, []);
    ui.say('할 일을 고르고 모래를 누르거나 문질러요.', `모래 마당 ${slot + 1}`);
    ui.setMain('다 만들었어요', { onClick: save });
    S.render(slot, cur.d, '');
    panel();
  }
  // 그만할 때 만든 것을 남기지 않았으면 서버에 있던 모습으로 되돌린다
  function restore(slot) {
    const p = state && (state.plots || []).find((q) => q.slot === slot);
    v.sandPlots.render(slot, p && sandOk(p.data) ? p.data : null, p ? p.by || '친구' : '');
  }
  function leave() {
    if (cur && cur.dirty && !cur.saved) toast("만든 모래상은 남기지 않았어요. 남기려면 '다 만들었어요'를 눌러요.", 3000);
    stopAll();
  }

  // 아래 판: 할 일 다섯, 틀과 꾸밀 것, 돌리기, 놓은 개수
  function panel() {
    if (!cur) return;
    const tools = h('div', { class: 'sand-tools', role: 'group', 'aria-label': '할 일' }, TOOLS.map(([id, ic, name]) => h('button', { class: 'sand-tool', type: 'button', 'aria-pressed': String(cur.tool === id), onclick: () => { cur.tool = id; if (id === 'mold' && SAND_KINDS[cur.kind].mold !== true) cur.kind = 0; if (id === 'deco' && SAND_KINDS[cur.kind].mold) cur.kind = 6; sfx.tap(); panel(); } }, h('b', { 'aria-hidden': 'true' }, ic), name)));
    let kinds = null;
    if (cur.tool === 'mold' || cur.tool === 'deco') {
      const list = SAND_KINDS.map((k, i) => [k, i]).filter(([k]) => !!k.mold === (cur.tool === 'mold'));
      kinds = h('div', { class: 'sand-kinds', role: 'group', 'aria-label': cur.tool === 'mold' ? '틀' : '꾸밀 것' },
        list.map(([k, i]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(cur.kind === i), onclick: () => { cur.kind = i; sfx.tap(); panel(); } }, `${k.icon} ${k.name}`)),
        SAND_KINDS[cur.kind].turn ? h('button', { class: 'chip', type: 'button', onclick: () => { cur.turn = (cur.turn + 1) % 4; sfx.tap(); panel(); } }, `↻ 돌리기 ${['↑', '→', '↓', '←'][cur.turn]}`) : null);
    }
    const tip = { dig: '누르거나 문지르면 모래를 파요. 깊이 파면 바닷물이 고여요.', pile: '누르거나 문지르면 모래를 쌓아 올려요.', mold: '틀을 고르고 칸을 누르면 모래를 찍어 세워요.', deco: '꾸밀 것을 고르고 칸을 누르면 놓아요.', erase: '누르면 놓은 것을 치우고, 한 번 더 누르면 모래를 반듯하게 해요.' }[cur.tool];
    ui.setPanel(h('div', { class: 'sand-panel' }, tools, kinds, h('p', { class: 'sand-tip' }, tip, h('small', {}, ` · 놓은 것 ${cur.d.it.length}/${SAND_ITEMS_MAX}`))));
  }

  // 누른 자리의 칸
  function cellFrom(x, y) {
    const rc = v.rayAt(x, y), o = rc.ray || rc, c = v.sandPlots.centerOf(cur.slot), t = bendHit(o, c.y, 40);
    if (t < 0) return -1;
    const q = o.origin.clone().addScaledVector(o.direction, t);
    return v.sandPlots.cellAt(cur.slot, q.x, q.z);
  }
  function pointer(type, x, y) {
    if (!cur || cur.saving) return;
    if (type === 'up' || type === 'cancel') { cur.stroke = null; v.sandPlots.showMark(cur.slot, -1); return; }
    const c = cellFrom(x, y);
    if (type === 'down') cur.stroke = new Set();
    if (!cur.stroke || c < 0) return;
    v.sandPlots.showMark(cur.slot, c, cur.d);
    if (cur.stroke.has(c)) return;
    const paint = cur.tool === 'dig' || cur.tool === 'pile';
    if (!paint && type !== 'down') return; // 틀, 꾸미기, 지우기는 누를 때 한 번
    cur.stroke.add(c);
    if (apply(c)) { cur.dirty = true; v.sandPlots.render(cur.slot, cur.d, ''); v.sandPlots.showMark(cur.slot, c, cur.d); panel(); }
  }
  function setH(c, n) { const d = cur.d; d.h = d.h.slice(0, c) + String(n + 2) + d.h.slice(c + 1); }
  function apply(c) {
    const d = cur.d, hh = cellH(d, c), at = d.it.findIndex((q) => q[1] === c);
    if (cur.tool === 'dig') { if (hh <= SAND_MIN) return false; setH(c, hh - 1); sfx.dig(); return true; }
    if (cur.tool === 'pile') { if (hh >= SAND_MAX) return false; setH(c, hh + 1); sfx.dig(); return true; }
    if (cur.tool === 'erase') {
      if (at >= 0) { d.it.splice(at, 1); sfx.pop(true); return true; }
      if (hh !== 0) { setH(c, 0); sfx.dig(); return true; }
      return false;
    }
    // 틀 찍기와 꾸미기: 같은 칸에 같은 것이 있으면 돌리고, 다른 것이 있으면 바꾼다
    const turn = SAND_KINDS[cur.kind].turn ? cur.turn : 0;
    if (at >= 0) {
      const q = d.it[at];
      if (q[0] === cur.kind) { if (!SAND_KINDS[cur.kind].turn) return false; q[2] = (q[2] + 1) % 4; cur.turn = q[2]; } else { q[0] = cur.kind; q[2] = turn; }
      sfx.pop(); return true;
    }
    if (d.it.length >= SAND_ITEMS_MAX) { toast(`놓을 수 있는 것은 ${SAND_ITEMS_MAX}개까지예요. 지우기로 치우고 놓아 봐요.`, 2600); return false; }
    d.it.push([cur.kind, c, turn]);
    sfx.pop();
    return true;
  }

  async function save() {
    if (!cur || cur.saving) return;
    const was = cur;
    was.saving = true;
    ui.setMain('남기는 중…', { disabled: true });
    let r = null;
    try { r = await rpc('kids_sand_save', { p_token: getToken(), p_slot: was.slot, p_h: was.d.h, p_items: was.d.it }); } catch (e) {
      if (e.code === 'SESSION') { lost(); return; }
      toast(message(e), 3000);
    }
    if (cur !== was) return;
    was.saving = false;
    if (!r) { ui.setMain('다 만들었어요', { onClick: save }); return; }
    state = r; lastLoad = performance.now(); was.saved = true;
    confetti(); sfx.success(); if (onCelebrate) onCelebrate();
    stopAll();
    const me = (r.plots || []).find((p) => p.slot === was.slot);
    v.sandPlots.render(was.slot, was.d, (me && me.by) || '');
    toast(`모래상을 다 만들었어요! 친구들도 볼 수 있어요. ${SAND_HOURS}시간이 지나면 밀물에 씻겨요.`, 3600);
  }

  return { open, refresh, get active() { return !!cur; } };
}
