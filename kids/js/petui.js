// 진숲 어린이 마을 — 동물 돌보기 화면 (2026-12-24): 산책, 재주, 옷 입히기, 상점 '동물 옷' 칸
// 물건과 재주 목록은 js/petwear-data.js, 모양은 js/petwear.js, 움직임은 js/critters.js(Follower)와 js/world.js(leashPet, petTrick)
import { PET_ITEMS, makeAnyPet } from './critters.js';
import { dressPet } from './petwear.js';
import { PETWEAR, PETWEAR_IDS, PW_SLOTS, cleanWear, bondLevel, BOND_LEVELS, TRICKS, TRICK } from './petwear-data.js';
import { objThumb, renderObj } from './home.js';

export function createPetUI(o) {
  const { h, rpc, token, state, toast, josa, sfx, message } = o;
  let care = { wear: {}, bond: {} };
  const on = () => !!(state.features && state.features.petcare2);
  const wearOf = (it) => cleanWear(care.wear[it]);
  const bondOf = (it) => care.bond[it] || { pts: 0, hug: false, feed: false, walk: false };
  const levelOf = (it) => bondLevel(bondOf(it).pts);
  const has = (id) => ((o.shop() || {}).items || {})[id] > 0;
  const hearts = (n) => '❤️'.repeat(n) + '🤍'.repeat(BOND_LEVELS.length - n);
  function reset() { care = { wear: {}, bond: {} }; }
  async function load() {
    if (!on()) return;
    const r = await rpc('kids_pet_care', { p_token: token() });
    care = { wear: r.wear || {}, bond: r.bond || {} };
    o.showPets();
    if (o.village.atHome && o.refreshRest) o.refreshRest();
  }
  const bad = (e, ms = 3200) => { if (e.code === 'SESSION') o.sessionLost(); else toast(message(e), ms); };

  // ---------- 돌본 만큼 친해지기 ----------
  async function bond(kind, it) {
    if (!on() || bondOf(it)[kind]) return; // 오늘 벌써 센 돌보기
    const before = levelOf(it);
    try {
      const r = await rpc('kids_pet_bond', { p_token: token(), p_pet: it, p_kind: kind });
      care.bond = r.bond || care.bond;
      const now = levelOf(it), nm = o.petCall(it);
      if (now > before && now > 1) {
        const t = TRICKS[now - 1];
        sfx.success();
        setTimeout(() => toast(`🎉 ${josa(nm, '과', '와')} 더 친해졌어요! 새 재주 '${josa(t.name, "'을", "'를")} 배웠어요. ${josa(nm, '을', '를')} 눌러 '재주'를 골라 봐요.`, 5200), kind === 'walk' ? 0 : 2700);
        return true;
      }
    } catch (e) { if (e.code === 'SESSION') o.sessionLost(); }
    return false;
  }

  // ---------- 동물을 누르면 나오는 단추 줄에 더하는 것 ----------
  function barHead(it) {
    const b = bondOf(it), n = levelOf(it), next = BOND_LEVELS[n], left = [!b.hug && '안아 주기', !b.feed && '먹이 주기', !b.walk && '산책'].filter(Boolean);
    return h('span', { class: 'pb-bond' }, h('span', { class: 'pb-hearts', role: 'img', 'aria-label': `친한 정도 ${n}단계` }, hearts(n)),
      h('small', {}, next == null ? '가장 친한 친구예요!' : left.length ? `오늘 더 친해지려면 ${left.join(', ')}` : '오늘은 다 돌봐 줬어요. 내일 또 만나요!'));
  }
  function barButtons(it, back) {
    const walking = o.village.leashItem === it, riding = o.village.ride > 0;
    const btn = (icon, text, onclick, cls = '') => h('button', { type: 'button', class: cls, onclick }, h('span', { 'aria-hidden': 'true' }, icon), ` ${text}`);
    return [
      riding || o.village.atHome ? null : btn('🦮', walking ? '산책 마치기' : '산책', () => { o.hideBar(); if (walking) o.village.leashPet(null, 'end'); else walk(it); }),
      riding ? null : btn('🎪', '재주', () => tricks(it, back)),
      btn('👕', '옷', () => { o.hideBar(); openWear(it); }),
    ];
  }
  // 재주 고르기: 배운 재주는 바로 하고, 아직 못 배운 재주는 자물쇠
  function tricks(it, back) {
    const n = levelOf(it);
    o.drawBar([h('span', { class: 'pb-name' }, `${o.petCall(it)} 재주`), h('button', { type: 'button', class: 'pb-x', 'aria-label': '뒤로', onclick: back }, '‹'),
      h('div', { class: 'pb-btns' }, TRICKS.map((t) => h('button', { type: 'button', class: t.level > n ? 'lock' : '', onclick: () => {
        if (t.level > n) { toast(`'${josa(t.name, "'은", "'는")} 친한 정도가 ${t.level}단계가 되면 배워요. 날마다 안아 주고, 먹이 주고, 산책해요.`, 3600); return; }
        const r = o.village.petTrick(it, t.k);
        if (r !== 'ok') { toast('지금 하는 일이 끝나면 다시 시켜 봐요.', 2200); return; }
        o.petSound(PET_ITEMS[it].kind, it);
        if (o.net()) o.net().send('pc', { k: `t_${t.k}`, i: it });
        o.keepBar(t.sec + 6);
      } }, h('span', { 'aria-hidden': 'true' }, t.level > n ? '🔒' : t.icon), ` ${t.name}`)))]);
  }

  // ---------- 산책 ----------
  function walk(it) {
    if (!has('pw_leash')) {
      toast('산책 목줄이 있어야 해요. 열매 상점 동물 칸의 \'동물 옷\'에서 살 수 있어요.', 3600);
      o.openWearShop();
      return;
    }
    const r = o.village.leashPet(it);
    if (r === 'ok') return;
    toast({ ride: '탈것에서 내리면 산책할 수 있어요.', pool: '물 밖으로 나오면 산책할 수 있어요.', home: '산책은 마을에 나가서 해요.', busy: '지금 하던 일을 마치고 산책해요.' }[r] || '함께 다니는 동물과 산책할 수 있어요.', 2600);
  }
  function onLeash(it, was, why) {
    if (o.net()) o.net().send('lsh', { i: it || '' });
    if (it) { sfx.pop(); o.petSound(PET_ITEMS[it].kind, it); toast(`${josa(o.petCall(it), '과', '와')} 산책해요!${bondOf(it).walk ? '' : ' 한참 걸으면 더 친해져요.'}`, 3000); }
    else if (was && why === 'ride') toast('탈것에 타서 산책을 마쳤어요.', 2200);
    else if (was && why === 'end') toast(`${josa(o.petCall(was), '과', '와')} 산책을 마쳤어요. 참 즐거웠대요!`, 2600);
  }
  async function onWalked(it) {
    if (bondOf(it).walk) return;
    const up = await bond('walk', it);
    if (!up) toast(`${josa(o.petCall(it), '이', '가')} 신나게 걸었어요! 오늘 산책으로 더 친해졌어요.`, 3200);
    sfx.success();
  }

  // ---------- 옷 그림 ----------
  const build = (pet, wear, yaw) => () => { const d = PET_ITEMS[pet], p = makeAnyPet(d); dressPet(p, d, wear); p.root.rotation.y = yaw; return p.root; };
  // 물건 그림: 그 동물이 그것만 걸친 모습
  function wearIcon(id, pet = 'pet_dog') {
    const s = PETWEAR[id].slot, ic = h('div', { class: 'fw-ic pet pw', 'aria-hidden': 'true' });
    if (!s) { ic.append(h('span', { class: 'pw-emoji' }, PETWEAR[id].icon)); return ic; }
    const src = objThumb(`pw:${pet}:${id}`, build(pet, { [s]: id }, s === 'b' ? 2.3 : 0.55));
    if (src) ic.append(h('img', { src, alt: '' }));
    return ic;
  }

  // ---------- 옷 입히기 창 ----------
  let saving = false;
  function openWear(it) {
    const body = h('div', { class: 'talk pet-wear' }, h('p', { class: 'fb-empty' }, '옷장을 여는 중…'));
    o.openSheet('동물 옷장', body, 'shop-sheet');
    const draw = () => {
      const items = (o.shop() || {}).items || {}, w = wearOf(it), pets = o.myPets().length ? [...new Set([it, ...o.myPets()])] : [it];
      const pic = h('div', { class: 'pw-pic', 'aria-hidden': 'true' });
      const src = renderObj(build(it, w, 0.5), [0.15, 0.4, 1], 256);
      if (src) pic.append(h('img', { src, alt: '' }));
      const pick = pets.length > 1 ? h('div', { class: 'pet-groups', role: 'tablist', 'aria-label': '옷 입힐 동물' }, pets.map((p) => h('button', { class: 'pet-group', type: 'button', role: 'tab', 'aria-selected': String(p === it),
        onclick: () => { it = p; draw(); } }, o.petCall(p)))) : null;
      const secs = Object.entries(PW_SLOTS).map(([s, label]) => h('section', { class: 'pw-sec' }, h('h4', {}, `${label}에 하는 것`), h('div', { class: 'pw-grid' },
        PETWEAR_IDS.filter((id) => PETWEAR[id].slot === s).map((id) => {
          const own = items[id] > 0, on1 = w[s] === id;
          return h('button', { type: 'button', class: 'pw-card' + (on1 ? ' on' : ''), 'aria-pressed': String(on1), onclick: () => (own ? put(it, s, on1 ? '' : id, draw) : buy(id, it, draw)) },
            wearIcon(id, it), h('b', {}, PETWEAR[id].name), h('small', {}, own ? (on1 ? '벗기' : '입히기') : `🍎 ${o.priceOf(id)}개로 사기`));
        }))));
      body.replaceChildren(...[pick, h('div', { class: 'pw-top' }, pic, h('div', {}, h('b', {}, o.petCall(it)), h('p', {}, '한 번 산 옷은 우리 집 동물 모두가 입을 수 있어요. 목, 머리, 등에 하나씩 입혀 봐요.'), h('p', { class: 'note' }, `내 열매 🍎 ${(o.shop() || {}).fruits ?? 0}개`))), ...secs,
        h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => o.modal.close() }, '다 입혔어요'))].filter(Boolean));
    };
    o.loadShop().then(() => { if (o.modal.isOpen && body.isConnected) draw(); }).catch(() => {});
  }
  async function put(it, slot, id, after) {
    if (saving) return;
    saving = true;
    try {
      const w = { ...wearOf(it), [slot]: id };
      const r = await rpc('kids_pet_wear', { p_token: token(), p_pet: it, p_wear: w });
      care.wear = r.wear || {};
      sfx.pop();
      o.showPets();
      if (o.net()) o.net().send('av', {});
      if (o.refreshRest) o.refreshRest();
      if (after) after();
      if (id) toast(`${josa(o.petCall(it), '이', '가')} ${josa(PETWEAR[id].name, '을', '를')} 했어요! 잘 어울려요.`, 2400);
    } catch (e) { bad(e); } finally { saving = false; }
  }
  async function buy(id, it, after) {
    if (saving) return;
    const p = o.priceOf(id), me = (o.shop() || {}).fruits || 0;
    if (me < p) { toast(`열매가 ${p - me}개 모자라요. 말씀 활동을 하면 모을 수 있어요.`, 2800); return; }
    saving = true;
    try {
      const r = await rpc('kids_shop_buy', { p_token: token(), p_item: id, p_n: 1 });
      o.setShop(r);
      sfx.success();
      saving = false;
      const s = PETWEAR[id].slot;
      if (s && it) await put(it, s, id, after);
      else { toast(`${josa(PETWEAR[id].name, '을', '를')} 샀어요!`, 2600); if (after) after(); }
    } catch (e) { bad(e); } finally { saving = false; }
  }

  // ---------- 상점 동물 칸의 '동물 옷' ----------
  function shopRows(shop, redraw) {
    const items = shop.items || {}, mine = o.myPets()[0] || Object.keys(PET_ITEMS).find((id) => items[id] > 0) || null, show = mine || 'pet_dog';
    return PETWEAR_IDS.map((id) => {
      const it = PETWEAR[id], own = items[id] > 0, acts = h('div', { class: 'acts' });
      if (!own) acts.append(o.buyBtn(id, shop, '사기', () => buy(id, it.slot ? mine : null, redraw)));
      else if (id === 'pw_leash') acts.append(h('button', { class: 'btn btn-soft btn-small', type: 'button', disabled: !mine, onclick: () => { o.modal.close(); walk(mine); } }, '🦮 산책하기'));
      else acts.append(h('button', { class: 'btn btn-soft btn-small', type: 'button', disabled: !mine, onclick: () => openWear(mine) }, '👕 입히기'));
      return h('div', { class: 'shop-item' }, wearIcon(id, show), h('div', {}, h('b', {}, it.name), h('p', {}, it.desc), h('p', {}, own ? '우리 집 동물 모두가 함께 써요' : it.slot ? `${PW_SLOTS[it.slot]}에 해요` : '')), acts);
    });
  }
  return { on, load, reset, wearOf, bondOf, levelOf, bond, barHead, barButtons, openWear, onLeash, onWalked, shopRows, TRICK };
}
