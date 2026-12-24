import { pic, picUrl, icon, help, KIND, kind } from './art.js';
// 화면(브라우저)과 미리 만드는 페이지(scripts/build.mjs)가 함께 쓰는 계산과 그리기
export const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const day = d => { const [y, m, dd] = d.split('-'); return `${+y}년 ${+m}월 ${+dd}일`; };
const jong = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 ? c % 28 > 0 : /[013678lmnr]$/i.test(w); };
export const md = d => { const [, m, dd] = d.split('-'); return `${+m}월 ${+dd}일`; };
export const eun = w => w + (jong(w) ? '은' : '는');
export const martName = (D, k) => (D.marts.find(m => m[0] === k) || [k, k])[1];
export const C = k => `https://www.genrank.com/ko-kr/c/${k}`;
export const Q = s => `https://www.genrank.com/ko-kr/q/${s}`;

// 오래 두기 어려운 분류. 여기서는 많이 사 두라고 하지 않는다
const FRESH = /^(두부|콩나물|계란|우유|발효유|가공유|빵|어묵|맛살|단무지|유부초밥|연어|햄|베이컨|소시지|훈제오리|버섯|고등어|갈치|오징어|조기|새우|닭고기|돼지고기|쇠고기|젓갈|포기김치)$/;
export const short = g => FRESH.test(g.c) || /채소|수산물$|축산물\(/.test(g.h);

const QUIET = 26;
/** 가격표 숫자 하나로 판정한다. kind: stock 쟁이세요 / wait 버티세요 / need 필요한 만큼만 */
export function verdict(g, mart, price, weeksEach = 4) {
  const j = g.m[mart];
  if (!j) return null;
  const P = +price, off = 1 - P / j.u, r = { j, P, off };
  if (!P) return { ...r, kind: 'none' };
  if (j.k === 'sale') {
    if (P <= j.t * 1.02) {
      const n = Math.max(1, Math.ceil(j.g / weeksEach));
      return { ...r, kind: 'stock', why: 'low', n, save: (j.u - P) * n };
    }
    // 반년 넘게 할인이 없었으면 기다리라고 하지 않는다
    if (j.r > QUIET && P > j.u * .92) return P >= j.u * 1.05 ? { ...r, kind: 'wait', why: 'over', gap: P - j.u } : { ...r, kind: 'need', why: 'quiet' };
    return { ...r, kind: 'wait', why: P <= j.u * .92 ? 'more' : 'full', gap: P - j.t };
  }
  if (P <= j.u * .92) return { ...r, kind: 'stock', why: P < j.min ? 'new' : 'rare', n: null };
  if (P >= j.u * 1.05) return { ...r, kind: 'wait', why: 'over', gap: P - j.u };
  return { ...r, kind: 'need', why: j.k };
}

export const WORD = { stock: '지금 많이 사 두세요', wait: '지금 사지 마세요', need: '하나만 사세요', none: '가격을 넣어 주세요' };
/** 오래 못 두는 물건은 싸도 많이 사라고 하지 않는다 */
export const word = (g, k) => k === 'stock' && short(g) ? '지금 사기 좋아요' : WORD[k];
/** 답 아래 한 줄. 긴 까닭은 물음표 안(reason)에 둔다 */
/** AI가 부른 이름. 여러 종류를 묶은 이름은 이 물건의 종류로 바꾼다 */
const called = g => g.ai.line.replace(/화장지·티슈|장류/, g.c).split('·')[0];
/** 화면 맨 위의 물음. AI가 말한 물건이면 거기서 시작한다 */
export const ask = g => g.ai?.v ? `AI가 가성비라고 한 ${esc(called(g))}, 지금 사도 될까?` : g.ai ? `AI ${g.ai.m.length}개가 말한 ${esc(called(g))}, 지금 사도 될까?` : `${esc(g.n)}, 지금 사도 될까?`;
/** 물음의 근거. 말한 AI의 이름과 GenRank 질문을 바로 옆에 둔다 */
export const proof = (D, g) => g.ai?.v ? `<a href="${Q(g.ai.v[0][2])}">${g.ai.v.slice(0, 2).map(v => v[0]).join(', ')}${g.ai.v.length > 2 ? ` 등 ${g.ai.v.length}개` : ''}가 “가성비”${icon('go')}</a><b class="tf" id="tf"></b>` : g.ai ? `<a href="${Q(g.ai.q[0][0])}">${g.ai.m.slice(0, 2).join(', ')}${g.ai.m.length > 2 ? ` 등 ${g.ai.m.length}개` : ''}, GenRank ${md(D.week)} 주${icon('go')}</a>` : '<span>AI 답에는 안 나온 물건이에요</span>';
/** 가격 손잡이 왼쪽 이름표 */
export const goal = j => j.t ? `${won(j.t)}이면 많이` : '싼 값';
/** AI가 말한 물건을 셋으로 나눈다. 한 마트라도 지금 살 때면 now, 할인을 기다릴 만하면 wait, 나머지는 same */
export function tally(D) {
  const r = { now: [], wait: [], same: [] };
  for (const g of D.goods) if (g.ai) {
    const a = Object.keys(g.m).map(m => ({ g, m, v: verdict(g, m, g.m[m].l) })), pick = (k, by) => a.filter(x => x.v.kind === k).sort((x, y) => by(y.v) - by(x.v))[0];
    const now = pick('stock', v => v.off), wait = pick('wait', v => v.gap / v.P);
    if (now) r.now.push(now); else if (wait) r.wait.push(wait); else r.same.push(a[0]);
  }
  const said = x => x.g.ai.m.length;
  r.now.sort((x, y) => said(y) - said(x) || y.v.off - x.v.off);
  r.wait.sort((x, y) => said(y) - said(x) || y.v.gap / y.v.P - x.v.gap / x.v.P);
  r.same.sort((x, y) => said(y) - said(x) || y.g.ai.a - x.g.ai.a);
  r.all = r.now.length + r.wait.length + r.same.length;
  return r;
}
/** 답 셋을 물건 그림과 함께. 누르면 그 물건들로 간다 */
export function three(D, to) {
  const t = tally(D), row = (k, id, hash, h, p) => {
    const seen = new Set(), pics = t[id].filter(x => !seen.has(kind(x.g.c)) && seen.add(kind(x.g.c))).slice(0, 3);
    return `<li><a class="${k}" href="${to}${hash}"><span class="trio">${pics.map(x => pic(x.g)).join('')}</span><span class="tx"><b>${h}</b><small>${p}</small></span><strong>${t[id].length}개</strong>${icon('go')}</a></li>`;
  };
  return `<ul class="three">${row('stock', 'now', '', '지금 사세요', '보통 때보다 싸요')}${row('wait', 'wait', '#later', '기다리세요', '할인하면 더 싸요')}${row('need', 'same', '#same', '아무 때나 사세요', '값이 늘 비슷해요')}</ul>`;
}
export function brief(v) {
  const j = v.j;
  return { none: `보통 ${won(j.u)}이에요`, low: `보통보다 ${won(j.u - v.P)} 싸요`, full: `할인 때보다 ${won(v.gap)} 비싸요`, more: `할인 때보다 ${won(v.gap)} 비싸요`, new: '14개월 중 가장 싸요', rare: `보통보다 ${Math.round(v.off * 100)}% 싸요`,
    over: `보통보다 ${won(v.P - j.u)} 비싸요`, flat: '기다려도 값이 거의 같아요', once: '할인이 거의 없어요', quiet: '반년 넘게 할인이 없었어요', settled: '이제 이 값이 보통이에요' }[v.kind === 'none' ? 'none' : v.why];
}

export function reason(D, g, mart, v) {
  const m = martName(D, mart), j = v.j, period = `${Math.round(j.w / 4.345)}개월`;
  const per = `${period}간 ${j.n}번 조사`;
  if (v.kind === 'none') return `${m}에서 보통 ${won(j.u)}입니다.`;
  if (v.why === 'low') return `${m} 보통 값 ${won(j.u)}보다 ${won(j.u - v.P)} 쌉니다. ${per}하는 동안 이만큼 싼 때는 ${j.e}차례뿐이었습니다.`;
  if (v.why === 'full') return `기다리면 ${won(j.t)}까지 내려갑니다. ${m} 가격을 ${per}하는 동안 ${j.e}차례 그랬습니다. 평균 ${j.g}주에 한 번꼴입니다.`;
  if (v.why === 'more') return `평소보다 싸지만 더 내려갑니다. ${m}에서 ${won(j.t)}까지 내린 때가 ${j.e}차례 있었습니다. 급하면 하나만 사세요.`;
  if (v.why === 'new') return `${per}하는 동안 ${m}에서 이보다 싼 적이 없었습니다. 보통 값은 ${won(j.u)}입니다.`;
  if (v.why === 'rare') return `${m} 보통 값 ${won(j.u)}보다 ${Math.round(v.off * 100)}% 쌉니다. ${per}하는 동안 드물었던 값입니다.`;
  if (v.why === 'over') return `${m} 보통 값은 ${won(j.u)}입니다. 지금 가격표가 ${won(v.gap)} 더 비쌉니다.`;
  if (v.why === 'settled') return `${m}에서 예전에는 값이 오르내렸지만 이제는 ${won(j.u)}이 보통 값입니다. 많이 사 둘 까닭이 없습니다.`;
  if (v.why === 'quiet') return `${m}에서 ${won(j.t)}까지 내린 적이 있지만 마지막 할인이 ${Math.round(j.r / 4.345)}개월 전입니다. 언제 또 내릴지 알기 어려우니 필요한 만큼만 사세요.`;
  const was = j.p.find(Boolean);
  if (v.why === 'flat' && was < j.u * .98) return `${per}하는 동안 ${m}에서 내린 적은 없고, ${won(was)}에서 ${won(j.u)}으로 올랐습니다. 할인을 기다릴 물건이 아니니 떨어질 때 사세요.`;
  if (v.why === 'flat') return `${per}하는 동안 ${m}에서 8% 넘게 내린 적이 한 번도 없습니다. 늘 같은 값이라 미리 사 둬도 아끼는 돈이 없습니다.`;
  return `${per}하는 동안 ${m}에서 딱 한 차례 내렸습니다. 다음 할인을 기다리기는 어려우니 필요한 만큼만 사세요.`;
}

const holds = p => { let v = p.find(Boolean); return p.map(x => (v = x || v)); };
const span = j => { const v = j.p.filter(Boolean), lo = Math.min(...v), hi = Math.max(...v), pad = Math.max((hi - lo) * .16, hi * .07); return [lo - pad, hi + pad]; };
/** 값 하나의 세로 자리(%). 위아래에 이름표 놓을 자리를 남긴다 */
const yOf = (j, v) => { const [a, b] = span(j); return Math.max(3, Math.min(97, 16 + (b - v) / (b - a) * 62)); };
export const chartY = (g, m, P) => yOf(g.m[m], P).toFixed(1);
export const lower = (g, m, P, upto = 99) => { const p = g.m[m].p.slice(0, upto).filter(Boolean); return { n: p.length, low: p.filter(v => v < P).length }; };
export const lowText = (g, m, P, upto) => { const { n, low } = lower(g, m, P, upto); return !P ? `${n}번 조사했어요` : low ? `이보다 쌌던 때 <b>${low}번</b>` : '이보다 싼 적이 없어요'; };
/** 가격이 지나온 길. 내 가격 선 아래로 내려간 골짜기만 노랗게 채운다 */
export function chart(D, g, mart, P, upto = D.days.length, mark = -1) {
  const j = g.m[mart], raw = j.p.slice(0, upto), p = holds(raw), n = p.length, x = i => i / n * 100, y = v => yOf(j, v), w = 28 / n;
  let d = `M0 ${y(p[0]).toFixed(1)}`;
  for (let i = 1; i < n; i++) if (p[i] !== p[i - 1]) { const b = x(i), a = y(p[i - 1]).toFixed(1), c = y(p[i]).toFixed(1); d += `L${(b - w).toFixed(2)} ${a}C${b.toFixed(2)} ${a} ${b.toFixed(2)} ${c} ${(b + w).toFixed(2)} ${c}`; }
  d += `L100 ${y(p[n - 1]).toFixed(1)}`;
  const from = mark < 0 ? 0 : mark + 1, seen = raw.slice(from).filter(Boolean), lo = Math.min(...seen), li = raw.indexOf(lo, from), flat = new Set(raw.filter(Boolean)).size === 1, at = Math.max(11, Math.min(89, x(li + .5)));
  const said = i => `${day(D.days[i])} ${raw[i] ? won(raw[i]) : '조사 없음'}`;
  return `<div class="chart" style="--y:${chartY(g, mart, P || j.u)}%;--now:${mark < 0 ? 0 : x(mark + 1).toFixed(1)}%"${mark < 0 ? '' : ' data-after'}><div class="plot">
${mark < 0 ? '' : '<i class="then"></i>'}<div class="draw"><svg class="dip" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}V0H0z"/></svg><svg class="ln" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg></div>
<p class="mine"${P ? '' : ' hidden'}><span>${won(P)}</span></p>${flat ? '' : `<p class="lowest" style="left:${at.toFixed(1)}%;top:${y(lo).toFixed(1)}%">${won(lo)}</p>`}<i class="end" style="top:${y(p[n - 1]).toFixed(1)}%"></i>
<p class="cur" hidden><output></output></p><input class="scrub" type="range" min="0" max="${n - 1}" value="${n - 1}" data-v="${raw.map(v => v || 0).join()}" data-y="${p.map(v => y(v).toFixed(1)).join()}" aria-label="${esc(martName(D, mart))} 날짜별 가격" aria-valuetext="${said(n - 1)}"></div>
<p class="axis"><span>${ym(D.days[0])}</span><span>${ym(D.days[n >> 1])}</span><span>${ym(D.days[n - 1])}</span></p></div>`;
}
const ym = d => `${d.slice(2, 4)}년 ${+d.slice(5, 7)}월`;

/** 날짜로 고른 다섯 문제. 같은 날이면 누구에게나 같다.
 *  정답은 의견이 아니라 기록이다: 그 뒤 네 번 조사(약 두 달) 안에 12% 넘게 싸졌으면 기다린 쪽, 줄곧 8% 넘게 비쌌으면 사 둔 쪽이 맞다 */
export function daily(D, date) {
  const pool = { wait: [], stock: [] };
  // AI가 말한 물건만 낸다
  for (const g of D.goods) if (g.ai) for (const [m, j] of Object.entries(g.m)) for (let i = 5; i < D.days.length - 4; i++) {
    const P = j.p[i], next = j.p.slice(i + 1, i + 5), f = next.filter(Boolean);
    if (!P || f.length < 3) continue;
    const lo = Math.min(...f);
    if (lo <= P * .88) pool.wait.push({ g, m, i, P, lo, a: 'wait', d: P - lo });
    else if (lo >= P * 1.08 && !short(g)) pool.stock.push({ g, m, i, P, lo, a: 'stock', d: lo - P });
  }
  let s = +date.replaceAll('-', '') >>> 0;
  const r = n => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return Math.floor(s / 4294967296 * n); };
  const out = [], kinds = r(2) ? ['wait', 'stock', 'wait', 'stock', 'wait'] : ['stock', 'wait', 'stock', 'wait', 'stock'];
  for (let i = 4; i > 0; i--) { const k = r(i + 1); [kinds[i], kinds[k]] = [kinds[k], kinds[i]]; }
  for (const k of kinds) for (let t = 0; t < 400; t++) {
    const q = pool[k][r(pool[k].length)];
    if (q && !out.some(o => o.g.c === q.g.c)) { out.push(q); break; }
  }
  return out;
}

/** 기록에서 찾은 뜻밖의 사실 네 가지 */
export function secrets(D) {
  const depart = [], still = [], half = [], gap = [], seen = new Set();
  for (const g of D.goods) {
    const e = Object.entries(g.m).filter(([, j]) => j.d >= D.days.at(-3)).sort((a, b) => a[1].l - b[1].l);
    if (!e.length) continue;
    const [lm, lo] = e[0], [hm, hi] = e.at(-1), r = 1 - lo.l / hi.l;
    if (lm === '현대백화점' && e.length > 1 && e[1][1].l >= lo.l * 1.1) depart.push({ g, m: lm, r, a: lo.l, b: hi.l, bm: hm });
    if (e.length > 1 && r >= .3) gap.push({ g, m: lm, r, a: lo.l, b: hi.l, bm: hm });
    const s = e.filter(([, j]) => j.n >= 26 && new Set(j.p.filter(Boolean)).size === 1);
    if (s.length && s.length === e.length) still.push({ g, m: s[0][0], r: g.ai?.a || 0, k: s.length, a: Math.min(...s.map(x => x[1].l)), one: new Set(s.map(x => x[1].l)).size === 1 });
    const h = e.filter(([, j]) => j.t && j.t <= j.u * .55).sort((a, b) => a[1].t / a[1].u - b[1].t / b[1].u)[0];
    if (h) half.push({ g, m: h[0], r: 1 - h[1].t / h[1].u, a: h[1].t, b: h[1].u });
  }
  const top = a => a.sort((x, y) => (y.g.ai ? 1 : 0) - (x.g.ai ? 1 : 0) || y.r - x.r);
  return { depart: top(depart), still: top(still), half: top(half), gap: top(gap).filter(x => x.m !== '현대백화점') };
}
/** 같은 그림이 이어지지 않게 종류를 섞는다. 앞 순서는 되도록 지킨다 */
const mix = (a, n) => { const rest = [...a], out = []; while (rest.length && out.length < n) { const used = out.slice(-4).map(x => kind(x.g.c)), i = rest.findIndex(x => !used.includes(kind(x.g.c))); out.push(...rest.splice(Math.max(0, i), 1)); } return out; };
/** 진열대. 물건이 선반에 서 있고 아래에 가격표가 붙는다 */
export const shelf = a => `<ul class="shelf" tabindex="0">${a.map(x => `<li>${x.href ? `<a href="${x.href}">` : `<button type="button" data-g="${x.g.id}">`}${pic(x.g)}<span class="tk">${x.was ? `<s>${won(x.was)}</s>` : ''}<strong>${won(x.p)}</strong>${x.t ? `<em>${x.t}</em>` : ''}</span><b>${esc(x.g.n)}</b><small>${esc(x.g.z)}</small>${x.href ? '</a>' : '</button>'}</li>`).join('')}</ul>`;
export function secretHtml(D, to) {
  const s = secrets(D), m = k => martName(D, k).replace('하나로마트', '');
  const sec = (h, k, a, f) => a.length ? `<section class="sec"><h2><b class="n">${a.length}개</b>${h}${help(k, h)}</h2>${shelf(mix(a, 12).map(x => ({ g: x.g, href: to(x.g, x.m), ...f(x) })))}</section>` : '';
  return sec('현대백화점이 더 싸요', 'depart', s.depart, x => ({ p: x.a, was: x.b, t: `${m(x.bm)}보다` }))
    + sec('반값까지 내려가요', 'half', s.half, x => ({ p: x.a, was: x.b, t: m(x.m) }))
    + sec('마트만 바꿔도 30% 싸요', 'gap', s.gap, x => ({ p: x.a, was: x.b, t: m(x.m) }))
    + sec('값이 한 번도 안 변했어요', 'still', s.still, x => ({ p: x.a, t: x.k > 1 ? `마트 ${x.k}곳` : m(x.m) }));
}

const unit = g => ({ G: 'g', ML: 'mL', EA: '개', LO: '롤', SH: '매' }[g.v] || '');
/** 기저귀는 단계가 다르면 대신 살 수 없다 */
const step = n => (n.match(/\d단계|신생아/) || [''])[0];
/** 같은 분류에서 이 마트가 지금(마지막 조사) 싸게 파는 것. AI가 많이 말한 순서 */
export function instead(D, g, mart) {
  const per = (o, p) => o.q ? p / o.q * (o.b || 1) : null, mine = per(g, g.m[mart].l);
  return D.goods.filter(o => o.id !== g.id && o.c === g.c && wet(o.v) === wet(g.v) && o.m[mart] && o.q && g.q)
    .map(o => ({ g: o, j: o.m[mart], per: per(o, o.m[mart].l), u: unit(o) }))
    .filter(o => step(o.g.n) === step(g.n) && o.per < mine * .97 && o.g.q <= g.q * 3 && o.g.q >= g.q / 3)
    .sort((a, b) => (b.g.ai?.a || 0) - (a.g.ai?.a || 0) || a.per - b.per).slice(0, 3);
}

// ===== AI가 말한 가성비, 이 값이면 맞나 =====
const amount = (v, x) => v === 'G' || v === 'ML' ? `${Math.round(x).toLocaleString('ko-KR')}${v === 'G' ? 'g' : 'mL'}` : `${x < 10 ? x.toFixed(1) : Math.round(x)}${{ LO: '롤', ME: '매' }[v] || '개'}`;
const wet = v => v === 'G' || v === 'ML' ? 'w' : v;
/** 같은 마트, 같은 종류, 비슷한 용량(3배 안, g과 mL는 같은 양으로)의 다른 제품. i번째 조사 값, 없으면 마지막 값으로 같은 양의 값이 싼 순서 */
function rivals(D, g, mart, i) {
  return D.goods.filter(o => o.id !== g.id && o.c === g.c && wet(o.v) === wet(g.v) && o.q && o.m[mart] && o.ai?.line !== g.ai.line && step(o.n) === step(g.n) && o.q <= g.q * 3 && o.q >= g.q / 3)
    .map(o => { const p = i == null ? o.m[mart].l : o.m[mart].p[i]; return { g: o, p, per: p / o.q }; }).filter(o => o.p).sort((a, b) => a.per - b.per);
}
/** AI가 가성비가 좋다고 한 물건이 이 값이면 같은 양으로 따져 정말 가장 싼지. lim원까지는 맞다 */
export function worth(D, g, mart, P) {
  if (!g.ai?.v || !g.q || !P) return null;
  const r = rivals(D, g, mart); if (!r.length) return null;
  const per = P / g.q, rank = 1 + r.filter(o => o.per < per).length;
  return { ok: rank === 1, rank, of: r.length + 1, lim: Math.floor(r[0].per * g.q / 10) * 10, foe: r[0] };
}
/** 지난 조사에서 AI의 말이 맞았던 횟수. 견줄 물건이 함께 조사된 날만 센다 */
export function record(D, g, mart) {
  const on = g.m[mart].p.map((p, i) => { const r = p && rivals(D, g, mart, i); return r?.length ? p / g.q <= r[0].per : null; }).filter(x => x !== null);
  return { yes: on.filter(Boolean).length, n: on.length };
}
/** AI가 가성비라고 한 물건을 파는 마트마다 따져 본 결과 */
export function audit(D) {
  // 향만 다르고 용량과 값이 같은 상품은 한 번만 센다
  const key = g => g.ai.line + g.c + g.q + JSON.stringify(Object.keys(g.m).map(m => g.m[m].l)), seen = new Set();
  const a = D.goods.filter(g => g.ai?.v && !seen.has(key(g)) && seen.add(key(g))).map(g => ({ g, at: Object.keys(g.m).map(m => ({ m, w: worth(D, g, m, g.m[m].l), r: record(D, g, m) })).filter(x => x.w) })).filter(x => x.at.length);
  const all = a.flatMap(x => x.at);
  return { a, all: { always: all.filter(x => x.r.yes === x.r.n).length, never: all.filter(x => !x.r.yes).length }, n: all.length, ok: all.filter(x => x.w.ok).length, turn: all.filter(x => x.r.yes && x.r.yes < x.r.n).length };
}
export const verdictOf = w => w ? w.ok ? '이 값이면 맞아요' : '지금 값엔 아니에요' : '';
const heap = (g, x, u) => { const n = Math.min(8, x / u), f = Math.floor(n + .02), r = n - f; return `<span class="heap10" aria-hidden="true">${`<i>${pic(g)}</i>`.repeat(f)}${r > .05 ? `<i style="--w:${r.toFixed(2)}">${pic(g)}</i>` : ''}</span>`; };
/** 만 원으로 살 수 있는 양을 나란히 쌓는다 */
export function tenK(D, g, w, P) {
  const mine = 1e4 / P * g.q, foe = 1e4 / w.foe.p * w.foe.g.q, u = Math.max(mine, foe) / 6;
  const row = (o, x, me) => `<li${me ? ' class="me"' : ''}><p><b>${esc(o.n)}</b><strong>${amount(g.v, x)}</strong></p>${heap(o, x, u)}</li>`;
  return row(g, mine, 1) + row(w.foe.g, foe);
}
export function worthHtml(D, g, mart, P) {
  const w = worth(D, g, mart, P); if (!w) return '';
  const [[ai, t, s, q], ...more] = g.ai.v, r = record(D, g, mart);
  return `<section class="sec wide worth" data-ok="${w.ok ? 1 : 0}"><h2>AI가 말한 가성비, 정말일까?${help('worth', '가성비 따지기')}</h2>
<div class="talk"><p>“${esc(t)}”</p><i class="seal" id="seal">${w.ok ? '맞아요' : '아니에요'}</i></div><p class="who1"><a href="${Q(s)}"><b>${esc(ai)}</b> ${esc(q)}${icon('go')}</a></p>${more.length ? `<p class="also">${more.map(v => `<a href="${Q(v[2])}">${esc(v[0])}</a>`).join(', ')}도 가성비라고 했어요</p>` : ''}
<h3>만 원으로 사면</h3><ul class="tenk" id="tenk">${tenK(D, g, w, P)}</ul><p class="lim" id="lim">${limText(w)}</p>
<p class="acts"><button type="button" class="soft" data-g="${w.foe.g.id}">${esc(w.foe.g.n)} 보기</button></p>
${r.n > 5 ? `<p class="rec">${r.n}번 조사하는 동안 ${r.yes ? `<b>${r.yes}번</b> 맞았어요` : '<b>한 번도</b> 안 맞았어요'}</p>` : ''}<ul class="asks"><li><a href="value.html" data-up>AI가 가성비라고 한 다른 물건${icon('go')}</a></li></ul></section>`;
}
/** 물건마다 마트별로 AI의 말이 맞는지 */
export function auditList(D, to) {
  const { a } = audit(D), part = x => { const n = x.at.filter(y => y.w.ok).length; return !n ? 0 : n < x.at.length ? 2 : 1; }; // 마트마다 답이 갈리는 것부터
  return `<ul class="aud">${[...a].sort((x, y) => part(y) - part(x) || y.g.ai.v.length - x.g.ai.v.length).map(({ g, at }) => `<li><a href="${to(g, (at.find(x => x.w.ok) || at[0]).m)}">${pic(g)}<span><b>${esc(g.n)}</b><small>${esc(g.z)}</small></span></a><p class="src">${g.ai.v.map(v => `<a href="${Q(v[2])}">${esc(v[0])}</a>`).join('')}</p><p>${at.map(x => `<a class="${x.w.ok ? 'on' : ''}" href="${to(g, x.m)}">${icon(x.w.ok ? 'ok' : 'x')}${martName(D, x.m).replace('하나로마트', '')}</a>`).join('')}</p></li>`).join('')}</ul>`;
}
export const limText = w => w.ok ? `${w.of}개 중 <b>가장 싸요</b>. ${won(w.lim)} 넘으면 아니에요` : `<b>${won(w.lim)}</b> 아래여야 가장 싸요`;
const stepper = (k, x, l) => `<span class="step"><button type="button" data-${k}="-1" aria-label="${l} 줄이기">${icon('minus')}</button><output>${x}</output><button type="button" data-${k}="1" aria-label="${l} 늘리기">${icon('plus')}</button></span>`;
/** 몇 개 사 둘까. 많이 살 때만 나온다 */
export function plan(g, v, weeks, left) {
  if (v.kind !== 'stock' || !v.n || short(g)) return '';
  const n = Math.max(0, v.n - left);
  return `<section class="sec plan"><h2>${n ? `<b class="n">${n}</b>개면 다음 할인까지` : '집에 있는 걸로 충분해요'}${help('plan', '몇 개 살지')}</h2>
${n ? `<p class="heap" aria-hidden="true">${Array.from({ length: Math.min(n, 10) }, () => pic(g)).join('')}${n > 10 ? `<b>+${n - 10}</b>` : ''}</p><p class="save">${pic({ p: 'coins' })}${won((v.j.u - v.P) * n)} 아껴요</p>` : ''}
<div class="two"><p>하나로 쓰는 기간${stepper('step', `${weeks}주`, '쓰는 기간')}</p><p>집에 남은 것${stepper('left', `${left}개`, '남은 개수')}</p></div></section>`;
}
export function altHtml(D, g, mart, v) {
  if (worth(D, g, mart, g.m[mart].l)) return ''; // 가성비를 따진 곳에서 더 싼 물건을 이미 보여 준다
  const o = v.kind === 'wait' ? instead(D, g, mart) : [];
  return o.length ? `<section class="sec"><h2>급하면 이걸로${help('alt', '대신 살 것')}</h2>${shelf(o.map(x => ({ g: x.g, p: x.j.l, t: x.g.ai ? `AI 답 ${x.g.ai.a}편` : '' })))}</section>` : '';
}
export function aiHtml(D, g) {
  return g.ai ? `<section class="sec ai"><h2>AI ${D.ais.length}개 중 ${g.ai.m.length}개가 말했어요${help('ai', 'AI 답')}</h2><ul class="who">${D.ais.map(n => g.ai.m.includes(n) ? `<li class="on">${icon('ok')}${esc(n)}</li>` : `<li>${esc(n)}<span class="sr"> 말하지 않음</span></li>`).join('')}</ul><p class="asked">이렇게 물었을 때</p><ul class="asks">${g.ai.q.slice(0, 3).map(q => `<li><a href="${Q(q[0])}">${esc(q[1])}${icon('go')}</a></li>`).join('')}</ul></section>` : '';
}
export function histHtml(D, g, mart, P) {
  return `<section class="sec"><h2><span class="lows">${lowText(g, mart, P)}</span>${help('chart', '가격 기록')}</h2>${chart(D, g, mart, P)}</section>`;
}
/** 같은 물건의 마트별 값. 마지막 조사 값이 싼 순서 */
export function marts(D, g, mart) {
  const a = D.marts.filter(([k]) => g.m[k]).map(([k, n]) => ({ k, n, p: g.m[k].l })).sort((x, y) => x.p - y.p || (y.k === mart) - (x.k === mart));
  // 값이 같은 마트가 있으면 어느 한 곳이 더 싸다고 하지 않는다
  const tie = a.filter(x => x.p === a[0]?.p).length;
  return a.length < 2 ? '' : `<section class="sec"><h2>${tie === a.length ? '어느 마트나 값이 같아요' : a[0].k === mart ? tie > 1 ? '여기도 가장 싸요' : '여기가 가장 싸요' : `${a[0].n}가 더 싸요`.replace(/(점)가/, '$1이')}${help('marts', '마트별 가격')}</h2>${race(a, x => `button type="button" data-m="${x.k}"${x.k === mart ? ' aria-current="true"' : ''}`)}</section>`;
}
/** 가로 막대. 길이는 0원부터 잰다 */
const race = (a, tag) => { const hi = Math.max(...a.map(x => x.p)), lo = Math.min(...a.map(x => x.p)); return `<ul class="race">${a.map(x => `<li><${tag(x)}><b>${x.n}</b><span class="bar${x.p === lo ? ' best' : ''}" style="--w:${(x.p / hi * 100).toFixed(1)}%"></span><strong>${won(x.p)}</strong></${tag(x).split(' ')[0]}></li>`).join('')}</ul>`; };

/** GenRank 질문 하나에 AI가 답한 물건을 이 마트의 마지막 조사 값으로 나눈다 */
export function sortPicks(D, q, mart) {
  const out = { stock: [], wait: [], need: [] };
  for (const [id, n] of q.i) {
    const g = D.goods.find(x => x.id === id);
    if (g?.m[mart]) out[verdict(g, mart, g.m[mart].l).kind].push({ g, n, j: g.m[mart] });
  }
  return out;
}
/** 상품 페이지와 질문 페이지 주소 */
export const gUrl = (D, up, g, m) => `${up}g/${g.id}.html#m${mi(D, m)}`;
export const qUrl = (D, up, q, m) => `${up}q/${q.s}.html#m${mi(D, m)}`;
export const mi = (D, mart) => D.marts.findIndex(m => m[0] === mart);
const CUT = { stock: '지금 살 것', wait: '기다릴 것', need: '하나만 살 것' };
export function questionHtml(D, q, mart, to) {
  const p = sortPicks(D, q, mart), m = martName(D, mart), all = p.stock.length + p.wait.length + p.need.length;
  if (!all) return `<section class="sec"><h2>${m} 조사에는 없어요</h2><p>다른 마트를 골라 보세요.</p></section>`;
  return ['stock', 'wait', 'need'].filter(k => p[k].length).map(k => `<section class="sec g-${k}"><h2><b class="n">${p[k].length}개</b>${CUT[k]}</h2>${shelf(p[k].map(({ g, n, j }) => ({ g, href: to(g, mart), p: j.l, was: k === 'stock' && j.u > j.l ? j.u : 0, t: k === 'wait' && j.t ? `${won(j.t)}까지 내려요` : `AI ${n}개가 말함` })))}</section>`).join('');
}
/** 물건 하나가 구슬 하나 */
const beads = p => `<span class="beads" aria-hidden="true">${['stock', 'wait', 'need'].map(k => `<i class="${k}"></i>`.repeat(p[k].length)).join('')}</span>`;
export function questionList(D, mart, href) {
  const rows = D.qs.map(q => ({ q, p: sortPicks(D, q, mart) })).filter(x => x.p.stock.length + x.p.wait.length + x.p.need.length > 1)
    .sort((a, b) => b.p.stock.length - a.p.stock.length || b.p.wait.length - a.p.wait.length);
  const row = ({ q, p }) => `<li><a href="${href(q)}">${pic(D.goods.find(g => g.id === q.i[0][0]))}<span><b>${esc(q.t)}</b>${beads(p)}<span class="sr">${Object.keys(CUT).filter(k => p[k].length).map(k => `${CUT[k]} ${p[k].length}`).join(', ')}</span></span>${icon('go')}</a></li>`;
  return `<ul class="qs">${rows.slice(0, 5).map(row).join('')}</ul>${rows.length > 5 ? `<details><summary>질문 ${rows.length - 5}개 더${icon('down')}</summary><ul class="qs">${rows.slice(5).map(row).join('')}</ul></details>` : ''}`;
}
/** 지금 살 때인 물건. 가장 많이 내린 마트를 함께 적는다 */
const at = (D, m) => martName(D, m).replace('하나로마트', '');
export const hot = (D, to) => shelf(tally(D).now.map(({ g, m }) => ({ g, href: to(g, m), p: g.m[m].l, was: g.m[m].u, t: at(D, m) })));
/** 기다릴 물건과 아무 때나 살 물건 */
export function rest(D, to) {
  const t = tally(D);
  return `<section class="sec" id="later"><h2><b class="n">${t.wait.length}개</b>기다리면 싸져요${help('wait', '기다릴 물건')}</h2>${shelf(t.wait.map(({ g, m }) => ({ g, href: to(g, m), p: g.m[m].l, t: g.m[m].t ? `할인 때 ${won(g.m[m].t)}` : `보통 ${won(g.m[m].u)}` })))}</section>
<section class="sec" id="same"><h2><b class="n">${t.same.length}개</b>아무 때나 사세요${help('same', '아무 때나 살 물건')}</h2>${shelf(t.same.map(({ g, m }) => ({ g, href: to(g, m), p: g.m[m].l, t: at(D, m) })))}</section>`;
}

/** 장보기 목록 한 줄. 마트에서 가격표와 견줄 기준만 적는다 */
export function noteRow(D, x, sent, to) {
  const g = D.goods.find(o => o.id === x.g), j = g.m[x.m];
  return `<li${x.ok ? ' class="done"' : ''}><a href="${to(g, x.m)}">${pic(g)}<span><b>${esc(g.n)}</b><small>${esc(g.z)} ${martName(D, x.m)}</small><em>${j.t ? `<mark>${won(j.t)}</mark> 이하면 많이` : '<mark>하나만</mark>'}</em>${x.p && x.d < j.d && x.p !== j.l ? `<em class="mv ${j.l < x.p ? 'dn' : 'up'}">담은 뒤 ${won(Math.abs(j.l - x.p))} ${j.l < x.p ? '내렸어요' : '올랐어요'}</em>` : ''}</span></a>${sent ? '' : `<button type="button" class="del" data-del="${g.id}" data-m="${x.m}" aria-label="${esc(g.n)} 빼기">${icon('x')}</button><button type="button" class="chk" data-ok="${g.id}" data-m="${x.m}" aria-pressed="${!!x.ok}" aria-label="${esc(g.n)} 담음">${icon('ok')}</button>`}</li>`;
}
/** 목록을 한 마트에서 모두 산다면. 모든 물건이 조사된 마트만 견준다 */
export function oneStop(D, list) {
  const ids = [...new Set(list.map(x => x.g))].map(id => D.goods.find(g => g.id === id));
  const a = D.marts.filter(([k]) => ids.every(g => g.m[k])).map(([k, n]) => ({ n, p: ids.reduce((s, g) => s + g.m[k].l, 0) })).sort((x, y) => x.p - y.p);
  return ids.length > 1 && a.length > 1 ? `<section class="sec"><h2>한 곳에서 다 산다면${help('onestop', '한 곳에서 살 때')}</h2>${race(a, () => 'div class="rw"')}</section>` : '';
}
/** 물건 고르기. 그림으로 종류를 고르고 이름을 누른다 */
export function kinds(D, mart) {
  const n = {}; for (const g of D.goods) if (g.m[mart]) n[kind(g.c)] = (n[kind(g.c)] || 0) + 1 + (g.ai?.a || 0) / 100;
  return `<ul class="kinds">${KIND.filter(k => n[k[0]]).map(k => `<li><button type="button" data-kind="${k[0]}"><img src="${picUrl('goods/' + k[0])}" width="300" height="300" alt="" loading="lazy">${k[1]}</button></li>`).join('')}</ul>`;
}
export function names(D, mart, f) {
  const a = D.goods.filter(g => g.m[mart] && f(g)), by = {}; a.filter(g => !g.ai).forEach(g => (by[g.c] ||= []).push(g));
  const top = a.filter(g => g.ai).sort((x, y) => y.ai.a - x.ai.a);
  const sec = (h, l) => l.length ? `<h3>${h}</h3><ul class="names">${l.map(g => `<li><button type="button" data-g="${g.id}"><b>${esc(g.n)}</b><small>${esc(g.z)}</small>${g.ai ? `<em>AI ${g.ai.m.length}개</em>` : ''}</button></li>`).join('')}</ul>` : '';
  return sec('AI가 말한 것', top) + Object.entries(by).map(([c, l]) => sec(esc(c), l)).join('');
}
export const range = j => { const v = j.p.filter(Boolean), st = j.u < 3000 ? 10 : j.u < 15000 ? 50 : 100, f = x => Math.round(x / st) * st; return { min: Math.max(st, f(Math.min(...v) * .8)), max: f(Math.max(...v) * 1.15), step: st }; };
/** 가격 밀기 막대에서 '많이 살 값' 자리(%) */
export const zone = j => { const r = range(j), t = j.t ? j.t * 1.02 : j.u * .92; return Math.max(0, Math.min(100, (t - r.min) / (r.max - r.min) * 100)).toFixed(1); };
