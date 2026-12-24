// 진숲 어린이 마을 — 마을 물가판: 마을 회사들의 오늘 장사, 지난 7일 이익, 마을 세금, 오늘 작물 시세 (2026-12-08)
// 숫자는 모두 서버가 셈한 것을 그대로 보여 준다: 회사 통장은 kids_works(accounts), 작물 시세는 kids_trade(market).
// 회사 통장은 열매를 0.1개까지 셈한다. 이익은 그날 들어온 열매에서 나간 열매(나눔 통장에 낸 것은 빼고)를 뺀 것이다.
import { h } from './ui.js';
import { message } from './api.js';
import { COMPANY } from './works-data.js';
import { HARVEST, CROP_IDS } from './homeitems.js';
import { cropIcon } from './trade.js';

const n1 = (x) => { const v = Math.round((Number(x) || 0) * 10) / 10; return Number.isInteger(v) ? String(v) : v.toFixed(1); };
const sign = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + n1(Math.abs(x));
const md = (d) => { const [, m, dd] = String(d).split('-'); return `${Number(m)}/${Number(dd)}`; };
const ORDER = ['wood', 'power', 'air', 'car', 'build', 'ship', 'bake', 'oil'];

export function createEcon({ rpc, getToken, openSheet, close, works, features, onSessionLost, openMarket = () => {}, openCompany = () => {} }) {
  let body = null;
  async function open() {
    body = h('div', { class: 'talk econ bank' }, h('p', { class: 'fb-empty' }, '물가판을 읽는 중…'));
    openSheet('📈 마을 물가판', body, 'bank-sheet');
    const F = features();
    let wd = null, market = null;
    try {
      if (F.works && works) { await works.load(); wd = works.data; }
      if (F.trade) { const r = await rpc('kids_trade', { p_token: getToken() }); market = r.market || null; }
    } catch (e) {
      if (e.code === 'SESSION') { close(); onSessionLost(); return; }
      if (body.isConnected) body.replaceChildren(h('p', { class: 'fb-empty' }, message(e)));
      return;
    }
    if (!body.isConnected) return;
    body.replaceChildren(...view(wd, market, F).filter(Boolean));
  }
  function dayList(today) {
    const out = [], t0 = new Date(String(today) + 'T12:00:00');
    for (let i = 6; i >= 0; i--) {
      const d = new Date(t0); d.setDate(d.getDate() - i);
      out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    }
    return out;
  }
  function view(wd, market, F) {
    const out = [h('p', { class: 'wk-lead' }, '마을 회사들이 오늘 열매를 얼마나 벌고 썼는지, 작물 값이 어떤지 한눈에 봐요.')];
    if (wd) {
      const accs = wd.accounts || [], acc = (id) => accs.find((a) => a.id === id);
      const ids = ORDER.filter((id) => acc(id) && (id !== 'air' || F.air) && (!['car', 'build', 'ship'].includes(id) || F.firms) && (id !== 'bake' || F.bakery) && (id !== 'oil' || F.oil));
      const todayOf = (a) => {
        let inn = 0, outn = 0, give = 0;
        for (const [k, v] of Object.entries(a.today || {})) { if (k === 'seed') continue; if (k === 'give') give -= v; else if (v > 0) inn += v; else outn -= v; }
        return { inn, outn, give, net: inn - outn };
      };
      const rows = ids.map((id) => {
        const a = acc(id), t = todayOf(a), C = COMPANY[id];
        return h('tr', {},
          h('th', { scope: 'row' }, h('button', { class: 'ec-co', type: 'button', onclick: () => { close(); openCompany(id); } }, `${C.icon} ${C.short}`)),
          h('td', {}, n1(t.inn)), h('td', {}, n1(t.outn)), h('td', { class: t.net > 0 ? 'up' : t.net < 0 ? 'down' : '' }, sign(t.net)), h('td', {}, n1(a.cash)));
      });
      out.push(h('section', { class: 'bank-sec' }, h('h3', {}, '🏢 오늘 회사 장사'),
        h('div', { class: 'ec-wrap' }, h('table', { class: 'ec-table' },
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, '회사'), h('th', { scope: 'col' }, '들어옴'), h('th', { scope: 'col' }, '나감'), h('th', { scope: 'col' }, '이익'), h('th', { scope: 'col' }, '가진 열매'))),
          h('tbody', {}, rows))),
        h('p', { class: 'note' }, '이익은 들어온 열매에서 나간 열매(품삯, 전기 값, 재료 값 같은 것)를 뺀 거예요. 회사 이름을 누르면 그 회사 통장을 봐요. 하루에 이익이 남으면 그 10분의 1을 밤에 나눔 통장에 내요.')));
      // 다른 나라 수출 주문 (2026-12-08): 오늘 들어온 수출 대금과 주문들
      if (F.export && works && works.exportCard && (wd.exports || []).length) {
        const exIn = ids.reduce((p, id) => p + (Number((acc(id).today || {}).export) || 0), 0);
        out.push(h('section', { class: 'bank-sec ex-sec' }, h('h3', {}, '🌏 다른 나라 수출'),
          h('p', {}, `오늘 회사들이 받은 수출 대금: 열매 ${n1(exIn)}개`),
          ...wd.exports.map((e) => works.exportCard(e))));
      }
      // 지난 7일 이익 (회사마다 작은 막대)
      const days = dayList(wd.today);
      const series = ids.map((id) => {
        const a = acc(id);
        return { id, v: days.map((d) => { const x = (a.days || []).find((q) => q.day === d); return x ? (Number(x.in) || 0) - (Number(x.out) || 0) : 0; }) };
      });
      const max = Math.max(1, ...series.flatMap((s) => s.v.map((x) => Math.abs(x))));
      out.push(h('section', { class: 'bank-sec' }, h('h3', {}, '📊 지난 7일 이익'),
        h('div', { class: 'ec-spark-list' }, series.map((s) => {
          const total = s.v.reduce((p, q) => p + q, 0);
          return h('div', { class: 'ec-spark-row' },
            h('span', { class: 'ec-name' }, `${COMPANY[s.id].icon} ${COMPANY[s.id].short}`),
            h('div', { class: 'ec-spark', role: 'img', 'aria-label': `${COMPANY[s.id].name} 지난 7일 이익: ${s.v.map((x, i) => `${md(days[i])} ${sign(x)}`).join(', ')}` },
              s.v.map((x) => h('span', {}, x ? h('i', { class: x > 0 ? 'up' : 'down', style: `height:${Math.max(4, Math.round((Math.abs(x) / max) * 48))}%;${x > 0 ? 'bottom:50%' : 'top:50%'}` }) : null))),
            h('b', { class: total > 0 ? 'up' : total < 0 ? 'down' : '' }, sign(total)));
        })),
        h('p', { class: 'note wk-legend' }, `${md(days[0])}부터 ${md(days[6])}까지. 가운데 줄 위는 남은 날, 아래는 모자란 날이에요.`)));
      // 마을 세금
      const vg = acc('village');
      if (vg) {
        const tax = Number((vg.today || {}).tax) || 0, fee = -(Number((vg.today || {}).fee) || 0), pw = -(Number((vg.today || {}).power) || 0);
        const week = (vg.days || []).filter((d) => days.includes(d.day)).reduce((p, d) => p + (Number(d.in) || 0), 0);
        out.push(h('section', { class: 'bank-sec' }, h('h3', {}, `${COMPANY.village.icon} 마을 살림`),
          h('ul', { class: 'fd-facts' },
            h('li', {}, `오늘 들어온 세금: 열매 ${n1(tax)}개 (상점 물건값의 ${(wd.conf && wd.conf.tax) || 10}%)`),
            h('li', {}, `오늘 낸 고친 값: 열매 ${n1(fee)}개 · 전기 값: 열매 ${n1(pw)}개`),
            h('li', {}, `지난 7일 들어온 열매: ${n1(week)}개 · 지금 가진 열매: ${n1(vg.cash)}개`)),
          h('p', { class: 'note' }, '세금은 모두가 함께 쓰는 길, 다리, 전기를 돌보는 데 쓰여요.')));
      }
    } else if (F.works) out.push(h('p', { class: 'fb-empty' }, '회사 통장을 읽지 못했어요.'));
    // 오늘 작물 시세: 많이 팔려 값이 내려간 작물
    if (market) {
      const list = CROP_IDS.filter((id) => market[id]);
      const down = list.filter((id) => market[id].now > market[id].base);
      const sold = list.filter((id) => market[id].sold > 0).sort((p, q) => market[q].sold - market[p].sold).slice(0, 4);
      const unit = (id) => (HARVEST[id] || {}).unit || '개', name = (id) => (HARVEST[id] || {}).name || id;
      const row = (id) => h('li', { class: 'ec-crop' }, cropIcon(id),
        h('span', {}, h('b', {}, name(id)), ` ${market[id].now}${unit(id)}에 열매 1개${market[id].now > market[id].base ? ` (처음 ${market[id].base}${unit(id)}) ↓` : ''} · 오늘 ${market[id].sold}${unit(id)} 팔림`));
      out.push(h('section', { class: 'bank-sec' }, h('h3', {}, '🥕 오늘 작물 시세'),
        down.length ? h('ul', { class: 'ec-crops' }, down.map(row)) : h('p', { class: 'bank-good' }, '오늘은 모든 작물이 처음 값 그대로예요.'),
        !down.length && sold.length ? h('ul', { class: 'ec-crops' }, sold.map(row)) : null,
        h('p', { class: 'note' }, '그날 마을에서 많이 팔린 작물은 열매 1개에 더 많이 내야 해요(값이 내려가요). 다음 날이면 처음 값으로 돌아가요.'),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { close(); openMarket(); } }, '⚓ 무역 항구 시세판으로 가기'))));
    }
    out.push(h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => close() }, '닫기')));
    return out;
  }
  return { open };
}
