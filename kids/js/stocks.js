// 진숲 어린이 마을 — 열매 은행 주식 창구 (2026-12-09)
// 규칙과 숫자는 모두 서버(sql/2026-12-09-stocks.sql)가 정하고 셈한다. 화면은 서버가 돌려준 것을 보여 주기만 한다.
// 값: 회사 실적(통장과 지난 7일 이익)과 사고파는 양(우리 마을 친구와 다른 마을). 배당: 이익의 일부를 주식 수대로. 산 뒤 사흘은 못 판다.
import { h, toast, confetti, josa } from './ui.js';
import { sfx } from './sound.js';
import { message } from './api.js';
import { COMPANY } from './works-data.js';

const WHY = {
  sunday: '오늘은 주일이라 주식 창구도 쉬어요. 값과 기록은 볼 수 있어요.',
  hours: '주식 창구는 월요일부터 토요일까지 아침 7시부터 밤 10시까지 열어요. 지금은 값과 기록만 볼 수 있어요.',
  off: '선생님이 주식 창구를 잠시 닫아 두었어요.',
};
const NS = [1, 2, 3, 4, 5];

const fmt1 = (x) => { const n = Math.round(Number(x || 0) * 10) / 10; return Number.isInteger(n) ? String(n) : n.toFixed(1); };
const signed = (x) => { const n = Number(x || 0); return `${n > 0 ? '+' : ''}${fmt1(n)}`; };
function when(at) {
  const d = new Date(at);
  const hr = d.getHours(), ap = hr < 12 ? '오전' : '오후', h12 = hr % 12 === 0 ? 12 : hr % 12;
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${ap} ${h12}시${d.getMinutes() ? ` ${d.getMinutes()}분` : ''}`;
}
function clock(at) {
  const d = new Date(at), hr = d.getHours();
  return `${hr < 12 ? '오전' : '오후'} ${hr % 12 === 0 ? 12 : hr % 12}시쯤`;
}
const toTop = () => { const b = document.getElementById('modalBody'); if (b) b.scrollTop = 0; };
const sameDay = (a, b) => { const x = new Date(a), y = new Date(b); return x.toDateString() === y.toDateString(); };

// 오르면 빨강 ▲, 내리면 파랑 ▼
function change(now, prev) {
  const d = now - prev;
  if (!d) return h('span', { class: 'st-chg flat' }, '― 그대로');
  return h('span', { class: `st-chg ${d > 0 ? 'up' : 'down'}` }, `${d > 0 ? '▲' : '▼'} ${Math.abs(d)}`);
}

// 작은 꺾은선 (지난 마감 값들과 지금 값). 값이 정수라 작은 오르내림이 크게 보이지 않게 세로 폭을 평균의 절반 넘게 잡는다
function spark(vals, w = 92, ht = 30, big = false) {
  const v = vals.length ? vals : [0];
  const mean = v.reduce((a, x) => a + x, 0) / v.length;
  let lo = Math.min(...v), hi = Math.max(...v);
  const minSpan = Math.max(1, mean * 0.5);
  if (hi - lo < minSpan) { const mid = (hi + lo) / 2; lo = mid - minSpan / 2; hi = mid + minSpan / 2; }
  const span = hi - lo, padX = big ? 8 : 3, padY = big ? 10 : 3, right = big ? 44 : 0;
  const yOf = (y) => ht - padY - ((y - lo) / span) * (ht - 2 * padY);
  const pts = v.map((y, i) => [v.length === 1 ? (w - right) / 2 : padX + (i * (w - right - 2 * padX)) / (v.length - 1), yOf(y)]);
  const up = v[v.length - 1] >= v[0], col = up ? '#D9534F' : '#3B7DD8';
  let guide = '';
  if (big) {
    const mx = Math.max(...v), mn = Math.min(...v);
    for (const val of mx === mn ? [mx] : [mx, mn]) {
      const y = yOf(val).toFixed(1);
      guide += `<line x1="${padX}" x2="${w - right}" y1="${y}" y2="${y}" stroke="#E2D3B5" stroke-width="1" stroke-dasharray="4 4"/><text x="${w - right + 4}" y="${(Number(y) + 4).toFixed(1)}" font-size="12" fill="#8A7A5E">${val}개</text>`;
    }
  }
  const dots = pts.map((p, i) => (i === pts.length - 1 || big) ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i === pts.length - 1 ? (big ? 4.5 : 3) : 2.2}" fill="${col}"/>` : '').join('');
  const svg = `<svg viewBox="0 0 ${w} ${ht}" width="${w}" height="${ht}" aria-hidden="true">${guide}<polyline fill="none" stroke="${col}" stroke-width="${big ? 3 : 2}" stroke-linejoin="round" stroke-linecap="round" points="${pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')}"/>${dots}</svg>`;
  const el = h('span', { class: 'st-spark' });
  el.innerHTML = svg;
  return el;
}

export function createStocks({ rpc, getToken, onFruits, onSessionLost, redraw, guide = null, demo = false }) {
  let data = null, busy = false, sel = null, n = 1, confirm = null, loading = false;

  async function load() {
    if (loading) return;
    loading = true;
    try {
      data = await rpc('kids_stocks', { p_token: getToken() });
      if (Number.isInteger(data.fruits)) onFruits(data.fruits);
      newDividend();
    } catch (e) {
      if (e.code === 'SESSION') { onSessionLost(); return; }
      toast(message(e), 3200);
    } finally { loading = false; redraw(); }
  }

  async function call(fn, args) {
    if (busy) return null;
    busy = true;
    redraw();
    try {
      const r = await rpc(fn, { p_token: getToken(), ...args });
      data = r;
      if (Number.isInteger(r.fruits)) onFruits(r.fruits);
      return r;
    } catch (e) {
      if (e.code === 'SESSION') { onSessionLost(); return null; }
      toast(message(e), 3400);
      if (['STOCK_LEFT', 'STOCK_CAP', 'STOCK_LOCKED', 'NO_SHARES', 'STOCK_OFF', 'STOCK_SUNDAY', 'STOCK_HOURS'].includes(e.code)) load();
      return null;
    } finally { busy = false; confirm = null; redraw(); }
  }

  // 지난번에 온 뒤 받은 배당을 알려 준다 (기기마다 한 번)
  function newDividend() {
    const dv = data && data.div;
    if (!dv || !dv.day) return;
    let seen = '';
    try { seen = localStorage.getItem('kv.stock.div') || ''; localStorage.setItem('kv.stock.div', dv.day); } catch (e) { /* 저장이 안 되면 그냥 넘어간다 */ }
    if (seen >= dv.day) return;
    if (dv.last_day === dv.day && dv.last_paid > 0) {
      sfx.fruit();
      confetti();
      toast(`💰 배당 열매 ${dv.last_paid}개를 받았어요! 주식을 가진 회사가 이익을 냈어요.`, 4200);
    } else if (Number(dv.got) > 0) {
      toast(`💰 배당 ${fmt1(dv.got)}개가 쌓였어요. 모여서 1개가 되면 열매로 받아요.`, 3800);
    }
  }

  const co = (id) => (data.cos || []).find((c) => c.id === id);
  const value = () => (data.cos || []).reduce((a, c) => a + c.mine.n * c.price, 0);
  const owned = () => (data.cos || []).reduce((a, c) => a + c.mine.n, 0);

  function top() {
    const dv = data.div || {};
    return h('div', { class: 'bank-top' },
      h('span', { class: 'pill' }, `🍎 가진 열매 ${data.fruits}개`),
      h('span', { class: 'pill' }, `📈 내 주식 ${owned()}주 · 지금 값 ${value()}개`),
      dv.paid > 0 || Number(dv.carry) > 0 ? h('span', { class: 'pill' }, `💰 받은 배당 ${dv.paid || 0}개${Number(dv.carry) > 0 ? ` (+${fmt1(dv.carry)} 쌓임)` : ''}`) : null);
  }
  function status() {
    if (data.open) return h('p', { class: 'st-open' }, '🟢 주식 창구가 열려 있어요. 월~토 아침 7시부터 밤 10시까지 사고팔아요.');
    return h('p', { class: 'st-closed' }, `🔒 ${WHY[data.why] || '지금은 주식 창구가 닫혀 있어요.'}`);
  }

  // ---------- 회사 목록 ----------
  function listView() {
    const out = [top(), status()];
    const list = h('section', { class: 'bank-sec' }, h('h3', {}, '📈 마을 회사 주식'),
      h('p', { class: 'note' }, '회사를 누르면 실적과 거래를 보고 사고팔 수 있어요. 값은 열매 수예요.'));
    const ul = h('div', { class: 'st-list' });
    for (const c of data.cos || []) {
      const C = COMPANY[c.id] || { name: c.id, icon: '🏢' };
      ul.append(h('button', { class: 'st-row', type: 'button', onclick: () => { sel = c.id; n = 1; confirm = null; redraw(); toTop(); } },
        h('span', { class: 'st-ic', 'aria-hidden': 'true' }, C.icon),
        h('span', { class: 'st-name' }, h('b', {}, C.name), c.mine.n ? h('small', {}, `내 주식 ${c.mine.n}주`) : h('small', {}, `남은 주식 ${c.left}주`)),
        spark([...c.hist, c.price]),
        h('span', { class: 'st-px' }, h('b', {}, `${c.price}개`), change(c.price, c.prev))));
    }
    list.append(ul, h('p', { class: 'note' }, '▲는 어제 마지막 값보다 오른 것, ▼는 내린 것이에요.'));
    out.push(list, learn());
    if (demo) out.push(h('section', { class: 'bank-sec' }, h('p', { class: 'note' }, '체험판에서만: 사흘이 지난 것처럼 하고, 밤 마감(배당과 다음 날 값)을 한 번 해요. 진짜 마을에는 없어요.'),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', disabled: busy, onclick: () => call('kids_stock_demo_days', {}).then((r) => r && (newDividend(), toast('사흘이 지난 것처럼 했어요. 이제 산 주식을 팔 수 있어요.', 3200))) }, '⏩ 사흘 지나게 하기'))));
    return out;
  }

  // ---------- 회사 하나 ----------
  function detailView(c) {
    const C = COMPANY[c.id] || { name: c.id, icon: '🏢' };
    const cf = data.conf || {};
    const out = [h('div', { class: 'row', style: 'justify-content:flex-start' },
      h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => { sel = null; confirm = null; redraw(); toTop(); } }, '← 회사 목록')), top(), status()];

    // 값
    const hist = [...c.hist, c.price];
    out.push(h('section', { class: 'bank-sec' },
      h('h3', {}, `${C.icon} ${C.name}`),
      h('div', { class: 'st-head' }, h('p', { class: 'big-n' }, `한 주 ${c.price}개`), change(c.price, c.prev)),
      h('p', { class: 'note' }, `어제 마지막 값 ${c.prev}개 · 오늘 처음 값 ${c.open}개`),
      hist.length > 1 ? h('div', { class: 'st-chart' }, spark(hist, 300, 90, true), h('p', { class: 'note' }, `지난 ${hist.length - 1}일 마지막 값과 지금 값`)) : h('p', { class: 'note' }, '오늘 처음 연 주식이라 지난 값은 아직 없어요. 밤마다 하루 값이 쌓여요.')));

    // 실적
    const L = c.last;
    out.push(h('section', { class: 'bank-sec' }, h('h3', {}, '🧾 회사 실적'),
      h('ul', { class: 'log' },
        h('li', {}, h('span', {}, '회사 통장'), h('span', {}, `${fmt1(c.cash)}개`)),
        h('li', {}, h('span', {}, '오늘 지금까지 번 열매'), h('span', { class: c.today > 0 ? 'wk-in' : '' }, `${signed(c.today)}개`)),
        h('li', {}, h('span', {}, '지난 7일 번 열매'), h('span', { class: c.week > 0 ? 'wk-in' : '' }, `${signed(c.week)}개`)),
        L ? h('li', {}, h('span', {}, '지난 마감 배당 (한 주)'), h('span', {}, Number(L.div_ps) > 0 ? `${Number(L.div_ps).toFixed(2)}개` : '없었어요')) : null),
      h('p', { class: 'note' }, `회사가 열매를 많이 벌수록 주식 값이 오르기 쉬워요. 이익이 난 날 밤에는 이익의 ${cf.div}%를 주식 ${c.shares}주에 똑같이 나눠 배당해요.`)));

    // 오늘 거래
    const V = c.vol || {};
    const feed = (c.feed || []).map((t) => {
      const who = t.who === 'town' ? t.town : t.me ? '내가' : '우리 마을 친구가';
      const verb = t.side === 'buy' ? '샀어요' : '팔았어요';
      return h('li', {}, h('span', {}, `${t.who === 'town' ? '🌏' : t.me ? '🙋' : '🏘️'} ${t.who === 'town' ? josa(who, '이', '가') : who} ${t.n}주를 ${verb}`),
        h('span', {}, `${t.price}개 · ${sameDay(t.at, data.now) ? clock(t.at) : when(t.at).replace(/ 오[전후].*$/, '')}`));
    });
    out.push(h('section', { class: 'bank-sec' }, h('h3', {}, '🔁 오늘 거래'),
      h('div', { class: 'st-vol' },
        h('div', {}, h('small', {}, '우리 마을 친구들'), h('b', {}, `산 ${V.k_buy || 0}주 · 판 ${V.k_sell || 0}주`)),
        h('div', {}, h('small', {}, '다른 마을'), h('b', {}, `산 ${V.o_buy || 0}주 · 판 ${V.o_sell || 0}주`))),
      h('p', { class: 'st-sub' }, '최근 거래'),
      feed.length ? h('ul', { class: 'log' }, feed) : h('p', { class: 'note' }, '아직 거래가 없어요.'),
      h('p', { class: 'note' }, `사려는 쪽이 많으면 값이 오르고, 팔려는 쪽이 많으면 내려요. 한 주마다 오늘 처음 값의 ${cf.step}%씩 움직이고, 하루에 ${cf.band}%보다 더 오르내리지 않아요. 다른 마을은 놀이 속 마을이에요. 컴퓨터가 회사 실적을 보고 한 시간마다 사고팔아요.`)));

    // 내 주식과 사고팔기
    const M = c.mine || { n: 0, ok: 0, cost: 0, lots: [] };
    const mine = h('section', { class: 'bank-sec st-trade' }, h('h3', {}, '🙋 내 주식'));
    if (M.n) {
      const now = M.n * c.price, diff = now - M.cost;
      mine.append(h('p', {}, `${M.n}주 · 산 값 ${M.cost}개 · 지금 값으로 ${now}개 `, h('b', { class: diff > 0 ? 'st-up' : diff < 0 ? 'st-down' : '' }, diff ? `(${diff > 0 ? '+' : ''}${diff}개)` : '(같아요)')),
        h('ul', { class: 'log' }, M.lots.map((l) => h('li', {}, h('span', {}, `${l.n}주 · 한 주 ${l.price}개에 샀어요`),
          h('span', {}, new Date(l.free) <= new Date(data.now) ? '팔 수 있어요' : `${when(l.free)}부터 팔아요`)))));
    } else mine.append(h('p', { class: 'note' }, `아직 ${C.short || C.name} 주식이 없어요. 한 친구는 이 회사 주식을 ${cf.cap}주까지 가질 수 있어요.`));

    const room = Math.max(0, Math.min(cf.cap - M.n, c.left));
    const canBuy = (k) => data.open && !busy && k <= room && data.fruits >= k * c.price;
    const canSell = (k) => data.open && !busy && k <= M.ok;
    if (confirm) {
      const buying = confirm.side === 'buy', k = confirm.n;
      mine.append(h('div', { class: 'sv-break' },
        h('p', {}, buying ? `${C.name} 주식 ${k}주를 열매 ${k * c.price}개에 살까요? 산 주식은 사흘(72시간) 동안 팔 수 없어요.` : `${C.name} 주식 ${k}주를 열매 ${k * c.price}개에 팔까요?`),
        h('div', { class: 'row' },
          h('button', { class: `btn ${buying ? 'btn-go' : 'btn-sun'} btn-small`, type: 'button', disabled: busy, onclick: () => trade(confirm.side, k) }, buying ? `${k}주 사기` : `${k}주 팔기`),
          h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { confirm = null; redraw(); } }, '그만두기'))));
    } else {
      mine.append(h('div', { class: 'gift-nums' }, NS.map((k) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(n === k), onclick: () => { n = k; redraw(); } }, `${k}주`))),
        h('div', { class: 'row' },
          h('button', { class: 'btn btn-go btn-small', type: 'button', disabled: !canBuy(n), onclick: () => { confirm = { side: 'buy', n }; redraw(); } }, `${n}주 사기 (열매 ${n * c.price}개)`),
          h('button', { class: 'btn btn-sun btn-small', type: 'button', disabled: !canSell(n), onclick: () => { confirm = { side: 'sell', n }; redraw(); } }, `${n}주 팔기 (열매 ${n * c.price}개)`)));
      const why = [];
      if (data.open) {
        if (n > room) why.push(c.left < cf.cap - M.n ? `우리 마을 친구들이 살 수 있는 ${C.short || C.name} 주식이 ${c.left}주 남았어요.` : `한 친구는 이 회사 주식을 ${cf.cap}주까지 가질 수 있어요. 지금 ${M.n}주가 있어요.`);
        else if (data.fruits < n * c.price) why.push(`${n}주를 사려면 열매 ${n * c.price}개가 있어야 해요.`);
        if (M.n && n > M.ok) why.push(M.ok ? `지금 팔 수 있는 주식은 ${M.ok}주예요.` : `산 지 사흘이 지나야 팔 수 있어요.${M.next ? ` ${when(M.next)}부터 팔 수 있어요.` : ''}`);
      }
      why.forEach((t) => mine.append(h('p', { class: 'note' }, t)));
    }
    mine.append(h('p', { class: 'note' }, '사면 값이 조금 오르고, 팔면 조금 내려요. 거래는 누른 때의 값으로 해요.'));
    out.push(mine);
    return out;
  }

  async function trade(side, k) {
    const C = COMPANY[sel] || { name: sel };
    const r = await call(side === 'buy' ? 'kids_stock_buy' : 'kids_stock_sell', { p_co: sel, p_n: k });
    if (!r) return;
    if (side === 'buy') { sfx.pop(); toast(`${C.name} 주식 ${k}주를 열매 ${r.spent}개에 샀어요. 이제 ${C.short || C.name}의 주주예요!`, 3400); }
    else { sfx.fruit(); toast(`${C.name} 주식 ${k}주를 팔아 열매 ${r.got}개를 받았어요.`, 3000); }
    n = 1;
  }

  // ---------- 배우는 말 ----------
  function learn() {
    const cf = (data && data.conf) || {};
    return h('section', { class: 'bank-sec st-learn' }, h('h3', {}, '📖 주식 배우기'),
      h('ul', { class: 'st-words' },
        h('li', {}, h('b', {}, '주식과 주주 '), '회사의 몫을 여러 조각으로 나눈 것이 주식이에요. 주식을 가진 사람을 주주라고 해요. 우리 마을 회사는 회사마다 주식이 20주예요.'),
        h('li', {}, h('b', {}, '배당 '), `회사가 번 이익 가운데 일부를 주주에게 나눠 주는 것이에요. 우리 마을 회사는 이익이 난 날 밤에 이익의 ${cf.div}%를 나눠요.`),
        h('li', {}, h('b', {}, '값이 오르내리는 까닭 '), '회사가 열매를 잘 벌면 오르고, 손해를 보면 내려요. 사려는 쪽이 많으면 오르고, 팔려는 쪽이 많으면 내려요.'),
        h('li', {}, h('b', {}, '손해도 날 수 있어요 '), '주식은 산 값보다 내려서 열매를 덜 받을 수도 있어요. 은행에 맡긴 열매처럼 늘 늘어나지는 않아요. 한 회사에만 몰아 두지 않고 여러 회사에 나눠 두면 한 회사가 어려울 때 덜 흔들려요.'),
        h('li', {}, h('b', {}, '하루에 오르내리는 폭 '), `우리 마을 주식은 하루에 처음 값의 ${cf.band}%보다 더 오르내리지 않아요. 우리나라 진짜 주식 시장(한국거래소)도 하루에 움직일 수 있는 폭을 정해 두었는데, 정규 시간에는 전날 마지막 값의 30%까지예요.`)),
      h('p', { class: 'st-verse' }, '"부지런한 자의 경영은 풍부함에 이를 것이나 조급한 자는 궁핍함에 이를 따름이니라" (잠언 21장 5절)'),
      h('p', { class: 'note' }, '산 주식을 사흘 동안 팔 수 없게 한 것도 서두르지 않고 회사를 지켜보는 연습이에요.'),
      h('p', { class: 'st-verse' }, '"일곱에게나 여덟에게 나눠줄찌어다 무슨 재앙이 땅에 임할는지 네가 알지 못함이니라" (전도서 11장 2절)'),
      h('p', { class: 'note' }, '내일 무슨 일이 생길지는 아무도 다 알지 못해요. 마을 주식은 회사와 열매가 어떻게 흐르는지 배우는 놀이예요.'),
      guide ? h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: guide }, '주식 창구는 어떻게 써요?')) : null);
  }

  function view() {
    if (!data) { if (!loading) load(); return [h('p', { class: 'fb-empty' }, '주식 창구를 여는 중…')]; }
    const c = sel && co(sel);
    return c ? detailView(c) : listView();
  }

  return { view, load, reset: () => { sel = null; confirm = null; n = 1; }, pick: (id) => { sel = id; }, get data() { return data; } };
}
