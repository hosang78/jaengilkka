import { pic, picUrl, icon, help, KIND, kind } from './art.js';
// 화면(브라우저)과 미리 만드는 페이지(scripts/build.mjs)가 함께 쓰는 계산과 그리기
export const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const day = d => { const [y, m, dd] = d.split('-'); return `${+y}년 ${+m}월 ${+dd}일`; };
const jong = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 ? c % 28 > 0 : /[013678lmnr]$/i.test(w); };
export const md = d => { const [, m, dd] = d.split('-'); return `${+m}월 ${+dd}일`; };
const ga = w => w + (jong(w) ? '이' : '가');
const wa = w => w + (jong(w) ? '과' : '와');
export const eun = w => w + (jong(w) ? '은' : '는');
export const martName = (D, k) => (D.marts.find(m => m[0] === k) || [k, k])[1];
export const C = k => `https://www.genrank.com/ko-kr/c/${k}`;
export const Q = s => `https://www.genrank.com/ko-kr/q/${s}`;

// 오래 두기 어려운 분류. 여기서는 많이 사 두라고 하지 않는다
const FRESH = /^(두부|콩나물|계란|우유|발효유|가공유|빵|어묵|맛살|단무지|유부초밥|연어|햄|베이컨|소시지|훈제오리|버섯|고등어|갈치|오징어|조기|새우|닭고기|돼지고기|쇠고기|젓갈|포기김치)$/;
export const short = g => FRESH.test(g.c) || /채소|수산물$|축산물\(/.test(g.h);

// 아래 기준은 scripts/calc.py 의 되짚어 보기(앞날을 모르는 채 답했다고 치고 맞춘 비율)로 정했다
const OFTEN = 15;  // 할인이 평균 15주에 한 번보다 잦을 때만 기다리라고 한다
const QUIET = 26;  // 반년 넘게 할인이 없었으면 기다리라고 하지 않는다
const KEEP = 12;   // 할인이 드물어도 석 달 쓸 만큼까지만 사 두라고 한다
/** 다른 마트가 15% 넘게, 500원 넘게 싼 곳. 이 마트보다 오래된 조사 값으로는 다른 곳에 보내지 않는다 */
const far = (p, P) => p <= P * .85 && P - p >= 500;
function elsewhere(g, mart, P) {
  const a = Object.entries(g.m).filter(([k, j]) => k !== mart && j.d >= g.m[mart].d && far(j.l, P)).sort((x, y) => x[1].l - y[1].l || (x[1].d < y[1].d ? 1 : -1))[0];
  return a ? { m: a[0], p: a[1].l, d: a[1].d } : null;
}
/** 다른 마트의 보통 값 가운데 가장 싼 것. 거기서 늘 이 값이면 쟁일 까닭이 없다 */
const usualElse = (g, mart) => Object.entries(g.m).filter(([k]) => k !== mart).map(([m, j]) => ({ m, p: j.u })).sort((a, b) => a.p - b.p)[0];
// 버티기 기록. 조사 날짜(주)는 자료를 읽을 때 한 번 정한다
const WK = 6048e5, weekOf = d => Date.parse(d) / WK;
const HALF = 26.5; // 반년까지만 버텨 본다
let T = [], walls = new WeakMap();
export const useDays = D => { T = D.days.map(weekOf); walls = new WeakMap(); return D; };
/** 값이 P쯤(4% 안)이던 날마다 반년까지 버텨 본다. 8% 넘게 싸지면 성공. 이어진 같은 값은 한 번으로 센다.
 *  any면 P보다 비싸던 날에서도 시작한다(P쯤이던 날이 없을 때 보여 주는 용도이고, 횟수로는 말하지 않는다) */
function tries(p, P, any) {
  const out = []; let was = false;
  for (let i = 0; i < p.length; i++) {
    if (!p[i]) continue;
    const at = p[i] >= P * .96 && (any || p[i] <= P * 1.04), go = at && !was; was = at;
    if (!go) continue;
    let k = i + 1, win = 0;
    for (; k < p.length && T[k] - T[i] <= HALF; k++) if (p[k] && p[k] <= P * .92) { win = k; break; }
    let end = win || k - 1; while (!p[end]) end--;
    out.push({ i, end, win, weeks: Math.round(T[end] - T[i]), over: !!win || k < p.length });
  }
  return out;
}
const count = a => { const b = a.filter(x => x.over); return { n: b.length, ok: b.filter(x => x.win).length }; };
/** 이 값부터는 버틴 때의 절반 넘게 더 싸졌다. 두 번 넘게 버틴 기록이 있을 때만 본다 */
function wall(j) {
  if (!walls.has(j)) {
    const at = [...new Set(j.p.filter(Boolean).flatMap(x => [Math.ceil(x / 1.04), Math.ceil(x / .92), Math.floor(x / .96) + 1]))].sort((a, b) => a - b);
    walls.set(j, at.find(P => { const c = count(tries(j.p, P)); return c.n > 1 && c.ok * 2 > c.n; }) ?? Infinity);
  }
  return walls.get(j);
}
const mid = a => { const b = [...a].sort((x, y) => x - y), k = b.length >> 1; return b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2; };
const OVER = 1.087; // 여기서 8% 내리면 보통 값이다
/** 하나에 얼마인지로 판정한다. 답은 하나다. 버티기 단추가 보여 주는 기록도 함께 본다.
 *  싼 값인지는 다섯 마트의 보통 값 가운데에 견준다. 그래서 어느 마트에서 봤든 같은 값이면 같은 자로 잰다.
 *  go 다른 마트가 훨씬 쌈 / stock 넉넉히 / good 사도 좋음 / wait 기다리기 / need 하나만 / odd 값이 이상함
 *  weeksEach 하나로 쓰는 주, left 집에 남은 개수, pack 행사로 한 번에 받는 개수(1+1이면 2) */
export function verdict(g, mart, price, weeksEach = 4, left = 0, pack = 1) {
  const j = g.m[mart];
  if (!j) return null;
  const P = +price, r = { j, P, off: 1 - P / j.u, gap: 0, pack };
  if (!P) return { ...r, kind: 'none' };
  const all = j.p.filter(Boolean), free = pack > 1 ? (pack - 1) / pack : 1; // 행사로 나눈 값은 그만큼 더 낮아도 이상하지 않다
  if (P < Math.min(...all) * .4 * free || P > Math.max(...all) * 2.5) return { ...r, kind: 'odd' };
  const o = elsewhere(g, mart, P), often = j.t && j.g <= OFTEN && j.r <= QUIET && !short(g), near = p => !o || p <= o.p * 1.05;
  const h = count(tries(j.p, P)), stays = h.n > 1 && h.ok * 2 < h.n;
  // 여기서도 그만큼 싸지면 다른 마트로 보내지 않고 이 마트의 때를 말한다
  const drop = far(j.l, P) && near(j.l);
  if (drop && !stays) return { ...r, kind: 'wait', why: 'last', gap: P - j.l };
  if (P >= j.u * OVER && near(j.u)) return { ...r, kind: 'wait', why: 'over', gap: P - j.u };
  if (o && !(often && near(j.t) && P > j.t * 1.02)) return { ...r, kind: 'go', why: 'go', o, gap: P - o.p };
  // 할인이 잦으면, 할인 값까지 8% 넘게 남은 동안은 기다린다
  if (drop || (often && (P > j.u * .92 || P * .92 >= j.t))) return stays ? { ...r, kind: 'need', why: 'stay', h } : { ...r, kind: 'wait', why: 'full', gap: P - j.t };
  const alt = usualElse(g, mart), base = Math.min(j.u, alt?.p ?? j.u);
  if (alt && P <= j.u * .92 && P > alt.p * 1.08) return { ...r, kind: 'need', why: 'else', alt };
  if (P <= mid(Object.values(g.m).map(x => x.u)) * .92 && !(alt && P > alt.p * 1.08)) {
    if (P >= wall(j)) return { ...r, kind: 'need', why: short(g) ? 'fresh' : 'held', h };
    if (j.t && P <= j.t * 1.02 && P <= base * .92 && !short(g)) {
      const all = Math.max(1, Math.ceil(Math.min(j.g, KEEP) / weeksEach)), n = Math.ceil(Math.max(0, all - left) / pack) * pack;
      if (!n) return { ...r, kind: 'need', why: 'enough', all, n, left };
      return { ...r, kind: 'stock', why: 'low', all, n, left, alt, base, save: (base - P) * n };
    }
    return { ...r, kind: 'good', why: P > j.u * .92 ? 'here' : alt && P > alt.p * .92 ? 'same' : j.t && P > j.t * 1.02 ? 'more' : j.t ? 'low' : 'rare', alt, base };
  }
  if (j.t && short(g)) return { ...r, kind: 'need', why: 'fresh' };
  if (h.n > 1 && h.ok * 2 > h.n && !(j.t && j.r > QUIET)) return { ...r, kind: 'need', why: 'held', h };
  if (P <= j.u * .92) return { ...r, kind: 'need', why: 'same', alt };
  if (stays) return { ...r, kind: 'need', why: 'stay', h };
  return { ...r, kind: 'need', why: P > j.u * 1.02 ? 'bit' : rose(j, P) ? 'rose' : j.t ? 'seldom' : j.k, gap: P - j.u };
}
/** 예전에는 이보다 쌌지만 요즘 여섯 번 조사에서는 한 번도 그렇지 않은 물건. 할인이 아니라 값이 오른 것이다 */
function rose(j, P) {
  const v = j.p.filter(Boolean), low = v.filter(x => x < P * .96).length;
  return low >= 5 && v.slice(-6).every(x => x >= P * .96);
}
/** 답마다 쓰는 색과 바구니 */
export const SKIN = { stock: 'stock', good: 'stock', need: 'need', wait: 'wait', go: 'wait' };
export const skin = v => SKIN[v.kind] || 'none';
/** 바구니에 들어가는 개수. 화면에 적힌 개수와 같다 */
export const fill = v => v.kind === 'stock' ? Math.min(5, v.n) : v.kind === 'good' ? v.pack : '';
/** 화면의 큰 답 */
export const word = v => ({ stock: '넉넉히 사 두세요', good: '지금 사도 좋아요', need: v.why === 'enough' ? '집에 있는 걸로 충분해요' : v.pack > 1 ? `${v.pack}개만 사세요` : '하나만 사세요', wait: v.why === 'over' ? '지금은 비싸요' : '기다려 보세요', go: v.o && `${ga(v.o.m)} 더 싸요`, odd: '가격이 맞나요?' }[v.kind] || '가격을 넣어 주세요');
/** 답 아래 한 줄. 긴 까닭은 물음표 안(reason)에 둔다 */
/** AI가 부른 이름. 여러 종류를 묶은 이름은 이 물건의 종류로 바꾼다 */
const called = g => g.ai.line.replace(/화장지·티슈|장류/, g.c).split('·')[0];
/** 화면 맨 위의 물음. AI가 말한 물건이면 거기서 시작한다 */
export const ask = g => g.ai?.v ? `AI가 가성비라고 한 ${esc(called(g))}, 지금 사도 될까?` : g.ai ? `AI ${g.ai.m.length}개가 말한 ${esc(called(g))}, 지금 사도 될까?` : `${esc(g.n)}, 지금 사도 될까?`;
/** 물음의 근거. 말한 AI의 이름과 GenRank 질문을 바로 옆에 둔다 */
export const proof = (D, g) => g.ai?.v ? `<a href="${Q(g.ai.v[0][2])}">${ga(g.ai.v.slice(0, 2).map(v => v[0]).join(', ') + (g.ai.v.length > 2 ? ` 등 ${g.ai.v.length}개` : ''))} “가성비”${icon('go')}</a><b class="tf" id="tf"></b>` : g.ai ? `<a href="${Q(g.ai.q[0][0])}">${g.ai.m.slice(0, 2).join(', ')}${g.ai.m.length > 2 ? ` 등 ${g.ai.m.length}개` : ''}, GenRank ${md(D.week)} 주${icon('go')}</a>` : '<span>AI 답에는 안 나온 물건이에요</span>';
/** 가격 손잡이 왼쪽 이름표. 오른쪽에는 보통 값을 적는다 */
export const goal = j => j.t ? `할인 값 ${won(j.t)}` : `가장 쌌던 값 ${won(j.min)}`;
export const fresh = (D, j) => j.d === D.days.at(-1);
/** AI가 말한 물건을 셋으로 나눈다. 마지막 조사에서 한 마트라도 쌌으면 now, 할인이 잦으면 wait, 나머지는 same */
export function tally(D) {
  const r = { now: [], wait: [], same: [] };
  for (const g of D.goods) if (g.ai) {
    const a = Object.keys(g.m).map(m => ({ g, m, v: verdict(g, m, g.m[m].l) })).sort((x, y) => g.m[x.m].l - g.m[y.m].l);
    const now = a.filter(x => (x.v.kind === 'stock' || x.v.kind === 'good') && fresh(D, x.v.j)).sort((x, y) => x.v.P - y.v.P)[0], wait = a.find(x => x.v.why === 'full') || a.find(x => x.v.why === 'held');
    if (now) r.now.push(now); else if (wait) r.wait.push(wait); else r.same.push(a.find(x => x.v.kind === 'need') || a[0]);
  }
  const said = x => x.g.ai.m.length;
  r.now.sort((x, y) => said(y) - said(x) || y.v.off - x.v.off);
  r.wait.sort((x, y) => said(y) - said(x) || y.v.gap / y.v.P - x.v.gap / x.v.P);
  r.same.sort((x, y) => said(y) - said(x) || y.g.ai.a - x.g.ai.a);
  r.all = r.now.length + r.wait.length + r.same.length;
  return r;
}
/** 이번 주 한 장에 올릴 물건. AI가 많이 말한 순서로, 같은 종류는 하나만. 셋째 줄은 버텨 본 기록이 있고 한 번도 안 내린 것 */
export function week(D) {
  const t = tally(D), seen = new Set();
  const top = a => { const out = []; for (const x of a) if (out.length < 3 && !seen.has(kind(x.g.c))) { seen.add(kind(x.g.c)); out.push(x); } return out; };
  const still = t.same.filter(x => { const h = hold(D, x.g, x.m, x.v.P); return x.v.kind === 'need' && h.n && !h.ok; });
  return [['stock', '지금 사도 좋아요', t.now, 'find.html'], ['wait', '버티면 싸질 때가 많아요', t.wait, 'find.html#later'], ['need', '버텨도 잘 안 내려요', t.same, 'find.html#same']].map(([k, h, a, to]) => ({ k, h, to, n: a.length, a: top(k === 'need' ? still : a) }));
}
export function sheet(D, to) {
  return `<div class="sheet1">${week(D).map(x => `<section class="${x.k}"><h3><a href="${x.to}">${x.h}<b>${x.n}개</b>${icon('go')}</a></h3><ul>${x.a.map(({ g, m, v }) => `<li><a href="${to(g, m)}">${pic(g)}<strong>${won(v.P)}</strong><b>${esc(g.n)}</b><small>${m}</small><em>AI ${g.ai.m.length}개</em></a></li>`).join('')}</ul></section>`).join('')}</div>`;
}
export function brief(v) {
  const j = v.j, u = won(j.u);
  if (v.kind === 'none') return `보통 ${u}이에요`;
  if (v.kind === 'odd') return `보통 ${u}이에요. 숫자를 확인해 주세요`;
  if (v.kind === 'go') return `${v.o.m}에서 ${md(v.o.d)}에 ${won(v.o.p)}이었어요`;
  // 다른 마트의 보통 값과 견줄 때는 어느 마트인지 적는다
  if (v.why === 'here' || ((v.kind === 'stock' || v.kind === 'good') && v.base < j.u)) return v.P < v.alt.p * .99 ? `${v.alt.m} 보통 값보다 ${won(v.alt.p - v.P)} 싸요` : v.why === 'here' ? `${wa(v.alt.m)} 함께 싼 곳이에요` : `${v.alt.m} 보통 값과 비슷해요`;
  if (v.kind === 'stock' || v.kind === 'good') return `보통 ${u}보다 ${won(j.u - v.P)} 싸요`;
  if (v.why === 'last') return `${md(j.d)}에는 여기서 ${won(j.l)}이었어요`;
  if (v.why === 'else') return `${v.alt.m}에서는 보통 ${won(v.alt.p)}이에요`;
  if (v.why === 'same') return `${v.alt.m}에서도 보통 이 값쯤이에요`;
  if (v.why === 'held') return v.h.n > 1 && v.h.ok * 2 > v.h.n ? `버틴 ${v.h.n}번 중 ${v.h.ok}번 더 싸졌어요` : '더 싸질 때가 많았어요';
  if (v.why === 'stay') return v.h.ok ? `버틴 ${v.h.n}번 중 ${v.h.n - v.h.ok}번은 안 내렸어요` : `${v.h.n}번 버텨도 안 내렸어요`;
  if (v.why === 'enough') return `집에 있는 ${v.left}개로 ${v.all}개 몫이 차요`;
  return { full: `할인하면 ${won(j.t)}까지 내려요`, over: `보통 ${u}보다 ${won(v.gap)} 비싸요`, bit: `보통 ${u}보다 ${won(v.gap)} 비싸요`, flat: '늘 이 값쯤이에요', once: '할인이 드물어요', seldom: j.r > QUIET ? `할인한 지 ${Math.round(j.r / 4.345)}개월 됐어요` : '할인이 드물어요', rose: '예전보다 값이 올랐어요', settled: '요즘 보통 값이에요', fresh: '오래 두기 어려워요' }[v.why];
}

export function reason(D, g, mart, v) {
  const m = martName(D, mart), j = v.j, per = `${Math.round(j.w / 4.345)}개월 동안 ${j.n}번 조사`, u = won(j.u), last = `${m}의 마지막 조사는 ${md(j.d)}입니다.`;
  if (v.kind === 'none') return `${m}에서 보통 ${u}입니다. ${last}`;
  if (v.kind === 'odd') return `${m}에서 ${per}한 값은 ${won(Math.min(...j.p.filter(Boolean)))}부터 ${won(Math.max(...j.p))}까지입니다. 숫자를 빠뜨렸거나 여러 개 묶음의 값이 아닌지 확인해 주세요.`;
  if (v.kind === 'go') return `이 값이면 ${v.o.m}보다 ${won(v.gap)} 비쌉니다. ${v.o.m}에서는 ${day(v.o.d)} 조사에서 ${won(v.o.p)}이었습니다. 조사 뒤에 값이 바뀌었을 수 있으니, 멀다면 확인하고 가세요.`;
  if (v.kind === 'stock') return `${m} 보통 값 ${u}보다 ${won(j.u - v.P)} 쌉니다. ${per}하는 동안 이렇게 할인한 때는 ${j.e}차례였습니다. ${last}`;
  if (v.why === 'last') return `${m}의 ${day(j.d)} 조사에서는 ${won(j.l)}이었습니다. 이 값은 그때보다 ${won(v.gap)} 비쌉니다. 급하지 않으면 다시 내릴 때를 보세요.`;
  if (v.why === 'else') return `${m} 보통 값 ${u}보다는 쌉니다. 하지만 ${v.alt.m}에서는 보통 ${won(v.alt.p)}이라 이 값이 더 비쌉니다. 필요한 만큼만 사세요.`;
  if (v.why === 'enough') return `할인 값이지만 집에 있는 것으로 다음 할인 무렵까지 쓸 수 있습니다. 더 사 두지 않아도 됩니다.`;
  if (v.why === 'rose') return `${per}하는 동안 이보다 쌌던 때가 있지만 모두 예전입니다. 요즘은 ${u}이 보통 값이라 기다려도 예전 값으로 돌아온다고 보기 어렵습니다.`;
  if (v.why === 'here') return `${m}에서는 보통 ${u}이고, 다른 마트 대부분은 보통 이보다 8% 넘게 비쌉니다. 늘 싼 곳이라 많이 사 둘 까닭은 없습니다. ${last}`;
  if (v.why === 'same') return `${m} 보통 값 ${u}보다 쌉니다. 하지만 ${v.alt.m}에서는 보통 ${won(v.alt.p)}이라 많이 사 둘 까닭은 없습니다.`;
  if (v.why === 'held') return `지난 기록에서 값이 이쯤일 때 버티면 반년 안에 8% 넘게 더 싸진 때가 많았습니다. 다만 할인이 잦지는 않아 몇 달이 걸리기도 합니다. 쓸 만큼만 사세요.`;
  if (v.why === 'stay') return `지난 기록에서 값이 이쯤일 때 반년까지 버틴 ${v.h.n}번 가운데 ${v.h.ok}번만 8% 넘게 싸졌습니다. 기다려도 아낄 때가 드무니 필요한 만큼만 사세요.`;
  if (v.why === 'bit') return `${m} 보통 값은 ${u}입니다. 조금 비싸지만 할인이 잦지 않아, 급하면 하나만 사세요.`;
  if (v.why === 'more') return `보통 값 ${u}보다 쌉니다. ${m}에서 ${won(j.t)}까지 내린 때도 ${j.e}차례 있었으니, 많이 사 두지는 마세요.`;
  if (v.why === 'low') return `보통 값 ${u}보다 쌉니다. 오래 두기 어려운 물건이라 먹을 만큼만 사세요.`;
  if (v.why === 'rare') return `${m} 보통 값 ${u}보다 ${Math.round(v.off * 100)}% 쌉니다. 되풀이되는 할인인지는 기록이 모자라 알 수 없습니다.`;
  if (v.why === 'full') return `${m}에서는 평균 ${j.g}주에 한 번 할인했고, 그때 ${won(j.t)}까지 내렸습니다. ${per}하는 동안 ${j.e}차례입니다.${D.bt ? ` 할인이 이렇게 잦은 물건은 지난 기록에서 ${D.bt.n}번 가운데 ${D.bt.ok}번이 두 달 안에 할인 값까지 내렸습니다.` : ''} 급하면 하나만 사세요.`;
  if (v.why === 'over') return `${m} 보통 값은 ${u}입니다. 이 값은 ${won(v.gap)} 더 비쌉니다.`;
  if (v.why === 'fresh') return `${m}에서 할인할 때도 있지만 오래 두기 어려운 물건입니다. 기다리지 말고 먹을 만큼만 사세요.`;
  if (v.why === 'seldom') return j.r > QUIET ? `${m}에서 마지막으로 할인한 지 ${Math.round(j.r / 4.345)}개월이 지났습니다. 언제 또 내릴지 알기 어려우니 필요한 만큼만 사세요.` : `${m}에서 할인은 평균 ${j.g}주에 한 번뿐입니다. 언제 또 내릴지 알기 어려우니 필요한 만큼만 사세요.`;
  if (v.why === 'once') return `${per}하는 동안 ${m}에서 할인은 한 차례뿐이었습니다. 필요한 만큼만 사세요.`;
  if (v.why === 'flat') return `${per}하는 동안 ${m}에서는 거의 같은 값이었습니다. 미리 사 둬도 아끼는 돈이 없습니다.`;
  return `${m}에서 값이 오르내린 적은 있지만 요즘은 ${u}이 보통 값입니다. 되풀이되는 할인은 없었습니다.`;
}

const holds = p => { let v = p.find(Boolean); return p.map(x => (v = x || v)); };
const span = j => { const v = j.p.filter(Boolean), lo = Math.min(...v), hi = Math.max(...v), pad = Math.max((hi - lo) * .16, hi * .07); return [lo - pad, hi + pad]; };
/** 값 하나의 세로 자리(%). 위아래에 이름표 놓을 자리를 남긴다 */
const yOf = (j, v) => { const [a, b] = span(j); return Math.max(3, Math.min(97, 16 + (b - v) / (b - a) * 62)); };
export const chartY = (g, m, P) => yOf(g.m[m], P).toFixed(1);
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

/** 그 무렵 보통 값: 앞선 조사 열 번에서 가장 자주 나온 값 */
export function usual(p) {
  const w = p.filter(Boolean).slice(-10), n = v => w.filter(x => Math.abs(x - v) <= .04 * v).length;
  return w.reduce((a, v) => n(v) > n(a) || (n(v) === n(a) && v > a) ? v : a, w[0]);
}
/** 날짜로 고른 다섯 문제. 같은 날이면 누구에게나 같다.
 *  정답은 의견이 아니라 기록이다: 그 뒤 네 번 조사(약 두 달) 안에 12% 넘게 싸졌으면 기다린 쪽, 줄곧 8% 넘게 비쌌으면 사 둔 쪽이 맞다 */
export function daily(D, date) {
  const pool = { wait: [], stock: [] };
  // AI가 말한 물건만 낸다
  for (const g of D.goods) if (g.ai) for (const [m, j] of Object.entries(g.m)) for (let i = 5; i < D.days.length - 4; i++) {
    const P = j.p[i], next = j.p.slice(i + 1, i + 5), f = next.filter(Boolean);
    if (!P || f.length < 3) continue;
    const lo = Math.min(...f);
    if (lo <= P * .88) pool.wait.push({ g, m, i, P, lo, k: f.length, u: usual(j.p.slice(0, i)), a: 'wait', d: P - lo });
    else if (lo >= P * 1.08 && !short(g)) pool.stock.push({ g, m, i, P, lo, k: f.length, u: usual(j.p.slice(0, i)), a: 'stock', d: lo - P });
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
/** 줄 그어 보일 보통 값. 늘 그 값인 곳이면 긋지 않는다 */
const cutFrom = j => j.u > j.l * 1.01 ? j.u : 0;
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

const unit = g => ({ G: 'g', ML: 'mL', LO: '롤', ME: '매', MA: '매' }[g.v] || '개');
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
const amount = (g, x) => `${x < 10 && !/^[GM]L?$/.test(g.v) ? x.toFixed(1) : Math.round(x).toLocaleString('ko-KR')}${unit(g)}`;
const wet = v => v === 'G' || v === 'ML' ? 'w' : v;
const maker = g => g.n.split(' ')[0];
/** 쓰임이 달라 값만으로 견줄 수 없는 갈래. 락토프리 우유는 락토프리끼리, 다크 초콜릿은 다크끼리 */
const SORT = { 우유: [/소화|락토/, /저지방|무지방/, /산양/], 초콜릿: [/다크|카카오/], 라면: [/신라면|열라면|틈새|매운/], 컵밥: [/국밥/], 즉석밥: [/현미|잡곡/] };
const sort = g => (SORT[g.c] || []).findIndex(r => r.test(g.n));
/** 같은 마트, 같은 종류와 갈래, 용량 차이가 두 배 안인 다른 회사 제품. i번째 조사 값, 없으면 마지막 값으로 같은 양의 값이 싼 순서 */
function rivals(D, g, mart, i) {
  return D.goods.filter(o => o.id !== g.id && o.c === g.c && wet(o.v) === wet(g.v) && o.q && o.m[mart] && o.ai?.line !== g.ai.line && maker(o) !== maker(g) && sort(o) === sort(g) && step(o.n) === step(g.n) && o.q < g.q * 2 && o.q > g.q / 2)
    .map(o => { const p = i == null ? o.m[mart].l : o.m[mart].p[i]; return { g: o, p, per: p / o.q }; }).filter(o => o.p).sort((a, b) => a.per - b.per);
}
const NEAR = 1.1, MIN = 2; // 10% 안은 비슷하다고 본다. 견줄 제품이 둘은 있어야 횟수에 넣는다
/** AI가 가성비가 좋다고 한 물건이 이 값이면 같은 양으로 따져 어디쯤인지. lv: best 가장 쌈 / near 비슷함 / more 더 싼 것이 있음. lim원까지는 가장 싸다 */
export function worth(D, g, mart, P) {
  if (!g.ai?.v || !g.q || !P) return null;
  const r = rivals(D, g, mart); if (!r.length) return null;
  const per = P / g.q, rank = 1 + r.filter(o => o.per < per).length;
  return { lv: rank === 1 ? 'best' : per <= r[0].per * NEAR ? 'near' : 'more', ok: rank === 1, rank, of: r.length + 1, d: r[0].g.m[mart].d, lim: Math.floor(r[0].per * g.q + 1e-6), over: per / r[0].per - 1, foe: r[0], solo: r.length < MIN, mix: r[0].g.v !== g.v };
}
/** 지난 조사에서 가장 쌌던 횟수. 견줄 물건이 둘 넘게 함께 조사된 날만 센다 */
export function record(D, g, mart) {
  const on = g.m[mart].p.map((p, i) => { const r = p && rivals(D, g, mart, i); return r?.length >= MIN ? p / g.q <= r[0].per : null; }).filter(x => x !== null);
  return { yes: on.filter(Boolean).length, n: on.length };
}
/** AI가 가성비라고 한 물건을 파는 마트마다 따져 본 결과 */
export function audit(D) {
  // 향만 다르고 용량과 값이 같은 상품은 한 번만 센다
  const key = g => g.ai.line + g.c + g.q + JSON.stringify(Object.keys(g.m).map(m => g.m[m].l)), seen = new Set();
  const all0 = D.goods.filter(g => (g.ai?.v || g.ai?.o) && !seen.has(key(g)) && seen.add(key(g)));
  const a = all0.filter(g => g.ai.v).map(g => ({ g, at: Object.keys(g.m).map(m => ({ m, w: worth(D, g, m, g.m[m].l), r: record(D, g, m) })).filter(x => x.w && !x.w.solo) })).filter(x => x.at.length);
  const all = a.flatMap(x => x.at), n = lv => all.filter(x => x.w.lv === lv).length;
  return { a, n: all.length, ok: n('best'), near: n('near'), more: n('more'), turn: all.filter(x => x.r.yes && x.r.yes < x.r.n).length,
    other: all0.filter(g => g.ai.o).length, few: all0.length - a.length - all0.filter(g => g.ai.o).length };
}
export const verdictOf = w => w ? { best: '다른 제품보다 싸요', near: '다른 제품과 비슷해요', more: '더 싼 제품이 있어요' }[w.lv] : '';
export const SEAL = { best: '가장<br>싸요', near: '비슷<br>해요', more: '더 싼 것<br>있어요' };
const heap = (g, x, u) => { const n = Math.min(8, x / u), f = Math.floor(n + .02), r = n - f; return `<span class="heap10" aria-hidden="true">${`<i>${pic(g)}</i>`.repeat(f)}${r > .05 ? `<i style="--w:${r.toFixed(2)}">${pic(g)}</i>` : ''}</span>`; };
/** 가격표에 적히는 단위 값(100g당, 1개당) */
const perUnit = (g, p) => { const b = g.b || (wet(g.v) === 'w' ? 100 : 1); return `${b}${unit(g)}당 ${won(p / g.q * b)}`; };
/** 만 원어치를 나란히 쌓는다 */
export function tenK(D, g, w, P) {
  const mine = 1e4 / P * g.q, foe = 1e4 / w.foe.p * w.foe.g.q, u = Math.max(mine, foe) / 6;
  const row = (o, x, p, me) => `<li${me ? ' class="me"' : ''}><p><b>${esc(o.n)}</b><strong>${amount(o, x)}</strong></p><small>${perUnit(o, p)}${me ? '' : `, ${md(w.d)} 조사`}</small>${heap(o, x, u)}</li>`;
  return row(g, mine, P, 1) + row(w.foe.g, foe, w.foe.p);
}
export function worthHtml(D, g, mart, P) {
  const w = worth(D, g, mart, P); if (!w) return '';
  const [[ai, t, s, q], ...more] = g.ai.v, r = record(D, g, mart);
  return `<section class="sec wide worth" data-lv="${w.lv}"><h2>AI가 말한 가성비, 정말일까?${help('worth', '가성비 따지기')}</h2>
<div class="talk"><p>“${esc(t)}”</p><i class="seal" id="seal">${SEAL[w.lv]}</i></div><p class="who1"><a href="${Q(s)}"><b>${esc(ai)}</b> ${esc(q)}${icon('go')}</a></p>${more.length ? `<p class="also">${more.map(v => `<a href="${Q(v[2])}">${esc(v[0])}</a>`).join(', ')}도 가성비라고 했어요</p>` : ''}
<h3>만 원어치를 견주면</h3><ul class="tenk" id="tenk">${tenK(D, g, w, P)}</ul><p class="lim" id="lim">${limText(w)}</p>
<p class="acts"><button type="button" class="soft" data-g="${w.foe.g.id}">${esc(w.foe.g.n)} 보기</button></p>
${r.n > 5 ? `<p class="rec">지난 조사 ${r.n}번 가운데 ${r.yes ? `<b>${r.yes}번</b> 가장 쌌어요` : '가장 쌌던 때는 <b>없어요</b>'}</p>` : ''}<ul class="asks"><li><a href="value.html" data-up>AI가 가성비라고 한 다른 물건${icon('go')}</a></li></ul></section>`;
}
/** 물건마다 마트별로 같은 양의 값이 어디쯤인지 */
export function auditList(D, to) {
  const { a } = audit(D), part = x => { const n = x.at.filter(y => y.w.ok).length; return !n ? 0 : n < x.at.length ? 2 : 1; }; // 마트마다 답이 갈리는 것부터
  const tag = { best: ['on', icon('ok'), ''], near: ['mid', '', '<span aria-hidden="true"> 비슷</span>'], more: ['', '', ''] };
  return `<ul class="aud">${[...a].sort((x, y) => part(y) - part(x) || y.g.ai.v.length - x.g.ai.v.length).map(({ g, at }) => `<li><a href="${to(g, (at.find(x => x.w.ok) || at[0]).m)}">${pic(g)}<span><b>${esc(g.n)}</b><small>${esc(g.z)}</small></span></a><p class="src">${g.ai.v.map(v => `<a href="${Q(v[2])}">${esc(v[0])}</a>`).join('')}</p><p>${at.map(x => { const [c, i, t] = tag[x.w.lv]; return `<a class="${c}" href="${to(g, x.m)}">${i}${x.m}${t}<span class="sr"> ${verdictOf(x.w)}</span></a>`; }).join('')}</p></li>`).join('')}</ul>`;
}
const pct = x => x < .01 ? '1% 미만' : `${Math.round(x * 100)}%`;
export const limText = w => (w.ok ? w.solo ? `${esc(w.foe.g.n)}보다 <b>싸요</b>. 하나에 ${won(w.lim)}까지는 그래요` : `견준 ${w.of}개 중 <b>가장 싸요</b>. 하나에 ${won(w.lim)}까지는 그래요` : `같은 양이면 ${esc(w.foe.g.n)}보다 <b>${pct(w.over)}</b> 비싸요`)
  + (w.solo ? '<small>견줄 제품이 이것 하나뿐이에요</small>' : '') + (w.mix ? '<small>한쪽은 g, 한쪽은 mL라 1g을 1mL로 보고 견줬어요</small>' : '');
const stepper = (k, x, l) => `<span class="step"><button type="button" data-${k}="-1" aria-label="${l} 줄이기">${icon('minus')}</button><output>${x}</output><button type="button" data-${k}="1" aria-label="${l} 늘리기">${icon('plus')}</button></span>`;
/** 몇 개 사 둘까. 넉넉히 살 때만 나온다. 행사면 실제로 받는 개수와 내는 돈을 함께 적는다 */
export function plan(g, v, weeks, left, tag = v.pack > 1 ? v.P * v.pack / (v.pack - 1) : v.P) {
  if (v.kind !== 'stock' && v.why !== 'enough') return '';
  const n = v.n, all = left + n, sum = v.pack > 1 ? tag * (v.pack - 1) * n / v.pack : v.P * n, pay = v.pack > 1 ? `${v.pack - 1}+1 ${n / v.pack}번, 내는 돈은 ${won(sum)}` : `모두 ${won(sum)}`;
  return `<section class="sec plan"><h2>${n ? `<b class="n">${n}개</b>${left ? `더 사면 ${all}개로 ${all * weeks}주` : `면 ${n * weeks}주`} 써요` : '집에 있는 걸로 충분해요'}${help('plan', '몇 개 살지')}</h2>
${n ? `<p class="heap" aria-hidden="true">${Array.from({ length: Math.min(n, 10) }, () => pic(g)).join('')}${n > 10 ? `<b>+${n - 10}</b>` : ''}</p><p class="save">${pic({ p: 'coins' })}<span>${v.base < v.j.u ? `${v.alt.m} 보통 값보다` : '보통 때보다'} ${won(v.base * n - sum)} 덜 내요<small>${pay}</small></span></p>` : ''}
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
  return `<section class="sec"><h2>지난 14개월 가격${help('chart', '가격 기록')}</h2>${chart(D, g, mart, P)}</section>`;
}
// ===== 버티기 =====
/** 이 값일 때 안 사고 버텼다면. at은 결과가 나온 것 가운데 가장 최근 것이고, 잘된 것만 고르지 않는다. n번 버텨 ok번 싸졌다.
 *  값이 P쯤이던 날이 없으면 더 비싸던 날에서 시작하고 from을 붙인다 */
export function hold(D, g, mart, P) {
  const p = g.m[mart].p, own = tries(p, P), all = own.length ? own : tries(p, P, true);
  return { at: all.filter(x => x.over).at(-1) || all.at(-1) || null, ...(own.length ? count(own) : { n: 0, ok: 0 }), from: !own.length };
}
/** AI가 말한 물건을 파는 곳마다 지금 조사 값으로 버텨 본 결과 */
export function holdAll(D) {
  const a = D.goods.filter(g => g.ai).flatMap(g => Object.keys(g.m).map(m => hold(D, g, m, g.m[m].l))).filter(h => h.at?.over);
  return { n: a.length, ok: a.filter(h => h.at.win).length };
}
/** 버틴 결과. [큰 글씨, 그날의 실제 값, 몇 번 중 몇 번]. 넣은 값을 기록인 것처럼 적지 않는다 */
export function holdSay(D, g, mart, P, h) {
  const x = h.at, p = g.m[mart].p, min = Math.min(...p.filter(Boolean));
  if (!x) return ['이보다 비싼 적이 없어요', `보통 ${won(g.m[mart].u)}이에요`, ''];
  if (h.from && P < min) return ['이보다 싼 적이 없어요', `가장 쌌던 값이 ${won(min)}이에요`, ''];
  const a = p[x.i], q = p[x.end], d = `${md(D.days[x.i])} ${won(a)}`;
  const n = h.from ? `이 값이던 날은 없었어요${x.win ? `. 이보다 ${won(P - q)} 싸요` : ''}` : h.n < 2 ? h.n ? '버틴 기록이 한 번뿐이에요' : '아직 결과가 다 나오지 않았어요' : `${h.ok ? `버틴 ${h.n}번 중 ${h.ok}번 더 싸졌어요` : `${h.n}번 버텨 한 번도 안 싸졌어요`}${h.n < 3 ? '. 기록이 적어요' : ''}`;
  if (x.win) return [`${won(q)} 됐어요`, `${d}에서 ${x.weeks}주 만이에요`, n];
  return [q > a * 1.04 ? '오히려 비싸졌어요' : q < a * .96 ? '조금만 내렸어요' : x.over ? '버텨도 안 내렸어요' : '아직 안 내렸어요', `${d}, ${x.weeks}주 ${x.over ? '뒤' : '지나'} ${Math.abs(q - a) <= a * .01 ? '그대로예요' : won(q)}`, n];
}

// ===== AI가 말한 주와 그때 값 =====
const bits = m => m > 0 ? m.toString(2).replaceAll('0', '').length : 0;
const list = a => a.join(', ');
/** 그 주에 가장 가까운 앞 조사 값 */
const priceAt = (D, j, w) => D.days.findLastIndex((d, i) => d <= w && j.p[i]);
/** 이 주에 이 물건을 말한 AI가 몇 개인지. 자료가 없으면 null */
export function saidOn(D, g, d) { const i = D.weeks.findLastIndex(w => w <= d); return !g.ai?.w || i < 0 || Date.parse(d) - Date.parse(D.weeks[i]) >= WK || g.ai.w[i] < 0 ? null : bits(g.ai.w[i]); }
export function change(D, g) {
  const a = g.ai, up = (a.up || []).map(i => D.names[i]).filter(Boolean), dn = (a.dn || []).map(i => D.names[i]).filter(Boolean);
  return !up.length && !dn.length ? '앞 주와 같은 AI가 말했어요' : [up.length && `<b>${ga(list(up))} 새로</b> 말했어요`, dn.length && `${eun(list(dn))} 안 말했어요`].filter(Boolean).join('. ');
}
/** 위 줄은 그 주에 말한 AI 수, 아래 줄은 같은 주의 값. 한 칸이 한 주다 */
export function weeksHtml(D, g, mart) {
  if (!g.ai?.w || D.weeks.length < 2) return '';
  const j = g.m[mart], n = D.weeks.length, at = D.weeks.map(w => priceAt(D, j, w)), q = at.map(i => j.p[i] || 0), v = q.filter(Boolean), hi = Math.max(...v), lo = Math.min(...v), c = g.ai.w.map(bits), move = lo <= hi * SALE, on = g.ai.w.filter(x => x > 0).length;
  const show = i => q[i] && q[i] !== q[i - 1], sl = d => `${+d.slice(5, 7)}/${+d.slice(8)}`;
  return `<section class="sec wide when2"><h2>AI는 언제 살지는 말 안 해요${help('weeks', 'AI 말과 가격')}</h2>
<p class="two2">${on === n ? `${n}주 내내 AI가 말했어요.` : `${n}주 가운데 ${on}주에 AI가 말했어요.`} 그동안 ${martName(D, mart)} 값은 ${move ? `<b>${won(lo)}에서 ${won(hi)}까지</b> 움직였어요` : `<b>거의 그대로</b>였어요`}</p>
<p class="wkey" aria-hidden="true"><span><i></i>그 주에 말한 AI</span><span><i class="v"></i>그때 값</span><span><i class="v lo"></i>쌌던 값</span></p><ol class="wks" style="--n:${n}">${D.weeks.map((w, i) => `<li${g.ai.w[i] < 0 ? ' class="no"' : ''}><span class="lamps" aria-hidden="true">${Array.from({ length: D.ais.length }, (_, k) => `<i${k < c[i] ? ' class="on"' : ''}></i>`).join('')}</span><span class="col${move && q[i] <= hi * SALE ? ' low' : ''}" style="--h:${q[i] ? Math.max(18, (q[i] / hi) * 100).toFixed(0) : 0}%" aria-hidden="true">${show(i) ? `<em>${q[i].toLocaleString('ko-KR')}</em>` : ''}</span><small>${sl(w)}</small><span class="sr">${md(w)} 주, ${g.ai.w[i] < 0 ? '묻지 않음' : `AI ${c[i]}개가 말함`}, ${q[i] ? won(q[i]) : '조사 없음'}</span></li>`).join('')}</ol>
<p class="rec">말한 횟수일 뿐, 좋은 물건이라는 뜻은 아니에요. 값은 ${[...new Set(at.filter(i => i >= 0))].map(i => sl(D.days[i])).join(', ')} 조사예요</p><p class="diff">${md(D.week)} 주: ${change(D, g)} <a href="${Q(g.ai.q[0][0])}">GenRank에서 보기</a></p>${D.tip ? `<p class="rec">이런 물건을 말한 AI 답 ${D.tip[0]}편 중 <b>${D.tip[0] - D.tip[1]}편</b>에는 할인 이야기가 한마디도 없었어요</p>` : ''}</section>`;
}
const SALE = .92;
/** 이번 주에 AI 말이 바뀐 물건 */
export function movedHtml(D, to) {
  const at = id => D.goods.find(g => g.id === id), cheap = g => Object.keys(g.m).sort((a, b) => g.m[a].l - g.m[b].l)[0];
  const row = (id, t) => { const g = at(id), m = cheap(g); return { g, href: to(g, m), p: g.m[m].l, t }; };
  const up = D.moved.new.map(([id]) => row(id, 'AI가 새로 말함')), more = D.goods.filter(g => g.ai?.up?.length && !D.moved.new.some(x => x[0] === g.id)), seen = new Set();
  const grown = more.filter(g => g.ai.up.length > (g.ai.dn?.length || 0) && !seen.has(g.ai.line + g.c) && seen.add(g.ai.line + g.c)).sort((a, b) => b.ai.up.length - a.ai.up.length).map(g => row(g.id, `AI ${g.ai.up.length}개가 더 말함`));
  const gone = D.moved.gone.map(([id, n]) => row(id, `지난주엔 ${n}개가 말함`)), a = [...up, ...grown].slice(0, 16);
  const sec = (h, l) => l.length ? `<section class="sec"><h2>${h}${help('moved', '달라진 AI 말')}</h2>${shelf(l)}</section>` : '';
  return D.weeks.length < 2 ? '' : sec('이번 주에 AI가 더 말한 물건', a) + sec('이번 주에는 안 말한 물건', gone.slice(0, 16));
}

// ===== 다음 할인 무렵 =====
/** 지난 할인 간격으로 어림한 다음 할인 무렵. 오늘에서 사흘 뒤부터 */
export function soon(g, mart, today) {
  const j = g.m[mart]; if (!j.t || j.g > OFTEN || j.r > QUIET || short(g)) return '';
  let t = Date.parse(j.d) - j.r * WK; const from = Date.parse(today) + 3 * 864e5;
  while (t < from) t += j.g * WK;
  return new Date(t).toISOString().slice(0, 10);
}
export function calHtml(D, g, mart, v, today) {
  const d = /^(wait|go)$/.test(v.kind) && soon(g, mart, today); if (!d) return '';
  const j = g.m[mart];
  return `<section class="sec cal"><h2>다음 할인은 ${md(d)}쯤?${help('cal', '다음 할인 무렵')}</h2><p class="two2">${martName(D, mart)}에서 평균 ${j.g}주에 한 번, ${won(j.t)}까지 내렸어요</p><p class="acts"><button type="button" class="soft" data-cal="${d}">휴대폰 달력에 넣기</button></p></section>`;
}
const utf = s => new TextEncoder().encode(s).length;
/** 달력 파일 한 줄은 75바이트까지. 글자가 깨지지 않게 접는다 */
const fold = l => { let out = '', n = 0; for (const c of l) { const b = utf(c); if (n + b > 73) { out += '\r\n '; n = 1; } out += c; n += b; } return out; };
export function ics(D, g, mart, d, url, stamp) {
  const e = s => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), a = d.replaceAll('-', ''), z = new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10).replaceAll('-', ''), j = g.m[mart];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//jaengilkka//KO', 'BEGIN:VEVENT', `UID:${g.id}-${mi(D, mart)}@jaengilkka`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${a}`, `DTEND;VALUE=DATE:${z}`,
    `SUMMARY:${e(`${g.n} 할인 무렵, ${won(j.t)} 이하인지 보기`)}`, `DESCRIPTION:${e(`${martName(D, mart)}에서 평균 ${j.g}주에 한 번 ${won(j.t)}까지 내렸어요. 정해진 날은 아니에요.\n${url}`)}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e(`${g.n} 할인 무렵`)}`, 'TRIGGER:PT10H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
}

// ===== 친구와 견주기 =====
/** 주소에 담는 값: m마트 p가격표 값 x받는 개수(1+1이면 2) t월일. 뒤에 f를 붙이면 상대가 먼저 보낸 값 */
const part = (D, x) => `${mi(D, x.m)}p${x.p}${x.k > 1 ? `x${x.k}` : ''}${x.t ? `t${x.t}` : ''}`;
export const pack = (D, me, fr) => `#m${part(D, me)}${fr ? `f${part(D, fr)}` : ''}`;
export function unpack(D, h) {
  const x = h.match(/^#(?:g(\d+))?m(\d)(?:p(\d{1,7})(?:x([23]))?(?:t(\d{4}))?(?:f(\d)p(\d{1,7})(?:x([23]))?(?:t(\d{4}))?)?)?$/);
  if (!x || !D.marts[x[2]]) return null;
  const v = i => x[i + 1] && +x[i + 1] && D.marts[x[i]] ? { m: D.marts[x[i]][0], p: +x[i + 1], k: +(x[i + 2] || 1), t: x[i + 3] || '' } : null;
  return { g: x[1], m: D.marts[x[2]][0], one: v(2), two: v(6) };
}
export const each = x => Math.round(x.p * (x.k > 1 ? (x.k - 1) / x.k : 1));
const DEAL = { 1: '', 2: '1+1', 3: '2+1' };
const cash = x => x.p * Math.max(1, (x.k || 1) - 1);
/** 행사면 조건과 실제로 내는 돈. 보내는 말과 목록에도 똑같이 적는다 */
export const dealText = x => x.k > 1 ? `${DEAL[x.k]}, ${x.k}개에 ${won(cash(x))}` : '';
/** 두 값이 나란히. 내 값을 넣기 전에는 결과를 비워 둔다 */
export function duoHtml(D, fr, me) {
  const slip = (who, x, cls) => `<div class="slip ${cls}"><small>${who}</small>${x ? `<b>${martName(D, x.m)}</b><strong>${won(each(x))}</strong><em>${dealText(x) || (x.t ? `${+x.t.slice(0, 2)}월 ${+x.t.slice(2)}일 하나 값` : '하나 값')}</em>` : '<b>여기는 얼마예요?</b><em>아래에 값을 넣어 보세요</em>'}</div>`;
  const d = me ? each(me) - each(fr) : 0;
  return `<div class="duo" data-win="${!me || !d ? '' : d > 0 ? 'fr' : 'me'}"><div class="slips">${slip('친구', fr, 'fr')}${slip('나', me, 'me')}</div><p class="duoT" aria-live="polite">${!me ? '' : !d ? '두 곳 값이 같아요' : `${d > 0 ? '친구' : '내'} 쪽이 하나에 <b>${won(Math.abs(d))}</b> 싸요`}</p>${me && (me.k !== fr.k) ? `<p class="pay">이번에 내는 돈은 친구 ${won(cash(fr))}, 나 ${won(cash(me))}</p>` : ''}</div>`;
}
/** 이름의 낱말이 모두 들어 있으면 찾은 것으로 본다. 용량까지 함께 찾는다 */
export const match = (g, w) => { const t = `${g.n}${g.z}${g.c}`.replace(/\s/g, '').toLowerCase(); return w.toLowerCase().split(/\s+/).filter(Boolean).every(x => t.includes(x)); };

/** 같은 물건의 마트별 값. 마지막 조사 값이 싼 순서 */
export function marts(D, g, mart) {
  const a = D.marts.filter(([k]) => g.m[k]).map(([k, n]) => ({ k, n, p: g.m[k].l, d: g.m[k].d })).sort((x, y) => x.p - y.p || (y.k === mart) - (x.k === mart) || (x.d < y.d ? 1 : -1));
  return a.length < 2 ? '' : `<section class="sec"><h2>마트별 조사 값${help('marts', '마트별 가격')}</h2>${race(a, x => `button type="button" data-m="${x.k}"${x.k === mart ? ' aria-current="true"' : ''}`)}
<p class="shops">조사에 없는 곳에서 찾기 <a href="https://www.coupang.com/np/search?q=${encodeURIComponent(`${g.n} ${g.z}`)}" rel="noopener nofollow" target="_blank">쿠팡</a> <a href="https://search.shopping.naver.com/search/all?query=${encodeURIComponent(`${g.n} ${g.z}`)}" rel="noopener nofollow" target="_blank">네이버 쇼핑</a></p></section>`;
}
/** 가로 막대. 길이는 0원부터 잰다 */
const race = (a, tag) => { const hi = Math.max(...a.map(x => x.p)), lo = Math.min(...a.map(x => x.p)); return `<ul class="race">${a.map(x => `<li><${tag(x)}><b>${x.n}${x.d ? `<small>${md(x.d)}</small>` : ''}</b><span class="bar${x.p === lo ? ' best' : ''}" style="--w:${(x.p / hi * 100).toFixed(1)}%"></span><strong>${won(x.p)}</strong></${tag(x).split(' ')[0]}></li>`).join('')}</ul>`; };

/** GenRank 질문 하나에 AI가 답한 물건을 이 마트의 마지막 조사 값으로 나눈다 */
const GROUP = { stock: 'stock', good: 'stock', go: 'go', wait: 'wait', need: 'need' };
export function sortPicks(D, q, mart) {
  const out = { stock: [], go: [], wait: [], need: [] };
  for (const [id, n] of q.i) {
    const g = D.goods.find(x => x.id === id), v = g && verdict(g, mart, g.m[mart]?.l);
    if (v) out[GROUP[v.kind]].push({ g, n, v, j: v.j });
  }
  out.all = out.stock.length + out.go.length + out.wait.length + out.need.length;
  return out;
}
/** 상품 페이지와 질문 페이지 주소 */
export const gUrl = (D, up, g, m) => `${up}g/${g.id}.html#m${mi(D, m)}`;
export const qUrl = (D, up, q, m) => `${up}q/${q.s}.html#m${mi(D, m)}`;
export const mi = (D, mart) => D.marts.findIndex(m => m[0] === mart);
export const CUT = { stock: '사도 좋은 것', go: '다른 마트가 싼 것', wait: '기다릴 것', need: '하나만 살 것' };
/** 이 마트 값이 언제 조사한 것인지 */
export const when = (D, m) => { const d = D.goods.reduce((a, g) => g.m[m]?.d > a ? g.m[m].d : a, ''); return `${martName(D, m)} ${md(d)} 조사 값`; };
export function questionHtml(D, q, mart, to) {
  const p = sortPicks(D, q, mart), m = martName(D, mart);
  if (!p.all) return `<section class="sec"><h2>${m} 조사에는 없어요</h2><p>다른 마트를 골라 보세요.</p></section>`;
  return `<p class="when">${when(D, mart)}</p>` + Object.keys(CUT).filter(k => p[k].length).map(k => `<section class="sec g-${k}"><h2><b class="n">${p[k].length}개</b>${CUT[k]}</h2>${shelf(p[k].map(({ g, n, j, v }) => ({ g, href: to(g, mart), p: j.l, was: k === 'stock' ? cutFrom(j) : 0, t: k === 'go' ? `${v.o.m} ${won(v.o.p)}` : v.why === 'full' ? `할인 때 ${won(j.t)}` : `AI ${n}개가 말함` })))}</section>`).join('');
}
/** 물건 하나가 구슬 하나 */
const beads = p => `<span class="beads" aria-hidden="true">${Object.keys(CUT).map(k => `<i class="${k}"></i>`.repeat(p[k].length)).join('')}</span>`;
export function questionList(D, mart, href) {
  const rows = D.qs.map(q => ({ q, p: sortPicks(D, q, mart) })).filter(x => x.p.all > 1)
    .sort((a, b) => b.p.stock.length - a.p.stock.length || b.p.wait.length - a.p.wait.length);
  const row = ({ q, p }) => `<li><a href="${href(q)}">${pic(D.goods.find(g => g.id === q.i[0][0]))}<span><b>${esc(q.t)}</b>${beads(p)}<span class="sr">${Object.keys(CUT).filter(k => p[k].length).map(k => `${CUT[k]} ${p[k].length}`).join(', ')}</span></span>${icon('go')}</a></li>`;
  return `<ul class="qs">${rows.slice(0, 5).map(row).join('')}</ul>${rows.length > 5 ? `<details><summary>질문 ${rows.length - 5}개 더${icon('down')}</summary><ul class="qs">${rows.slice(5).map(row).join('')}</ul></details>` : ''}`;
}
/** 마지막 조사에서 싼 물건. 가장 싼 마트를 함께 적는다 */
export const hot = (D, to) => shelf(tally(D).now.map(({ g, m }) => ({ g, href: to(g, m), p: g.m[m].l, was: cutFrom(g.m[m]), t: m })));
/** 기다릴 물건과 필요할 때 살 물건 */
export function rest(D, to) {
  const t = tally(D);
  return `<section class="sec" id="later"><h2><b class="n">${t.wait.length}개</b>기다려 볼 물건${help('wait', '기다릴 물건')}</h2>${shelf(t.wait.map(({ g, m }) => ({ g, href: to(g, m), p: g.m[m].l, t: g.m[m].t ? `${m}, 할인 때 ${won(g.m[m].t)}` : m })))}</section>
<section class="sec" id="same"><h2><b class="n">${t.same.length}개</b>하나만 살 물건${help('same', '필요할 때 살 물건')}</h2>${shelf(t.same.map(({ g, m }) => ({ g, href: to(g, m), p: g.m[m].l, t: m })))}</section>`;
}

/** 장보기 목록 한 줄. 마트에서 가격표와 견줄 기준만 적는다 */
export function noteRow(D, x, sent, to) {
  const g = D.goods.find(o => o.id === x.g), j = g.m[x.m], d = Math.abs(j.l - x.p);
  const rule = j.t && !short(g) ? `<mark>${won(j.t)}</mark> 이하면 사기 좋아요` : `보통 <mark>${won(j.u)}</mark>`;
  return `<li${x.ok ? ' class="done"' : ''}><a href="${to(g, x.m)}">${pic(g)}<span><b>${esc(g.n)}</b><small>${esc(g.z)} ${martName(D, x.m)}</small><em>${rule}</em>${x.s ? `<em class="seen">내가 본 값 ${won(x.s)}${x.k > 1 ? ` (${dealText({ p: x.q, k: x.k })})` : ''}</em>` : ''}${x.p && x.d < j.d && d ? `<em class="mv ${j.l < x.p ? 'dn' : 'up'}">${md(j.d)} 조사에서 ${won(d)} ${j.l < x.p ? '내렸어요' : '올랐어요'}</em>` : ''}</span></a>${sent ? '' : `<button type="button" class="del" data-del="${g.id}" data-m="${x.m}" aria-label="${esc(g.n)} 목록에서 빼기">${icon('x')}</button><button type="button" class="chk" data-ok="${g.id}" data-m="${x.m}" aria-pressed="${!!x.ok}" aria-label="${esc(g.n)} 샀음">${icon('ok')}</button>`}</li>`;
}
/** 목록을 한 마트에서 모두 산다면. 모든 물건이 조사된 마트만 견준다 */
export function oneStop(D, list) {
  const ids = [...new Set(list.filter(x => !x.ok).map(x => x.g))].map(id => D.goods.find(g => g.id === id));
  const a = D.marts.filter(([k]) => ids.every(g => g.m[k])).map(([k, n]) => ({ n, p: ids.reduce((s, g) => s + g.m[k].l, 0) })).sort((x, y) => x.p - y.p);
  return ids.length > 1 && a.length > 1 ? `<section class="sec"><h2>한 곳에서 다 산다면${help('onestop', '한 곳에서 살 때')}</h2>${race(a, () => 'div class="rw"')}</section>` : '';
}
/** 물건 고르기. 그림으로 종류를 고르고 이름을 누른다 */
export function kinds(D, mart) {
  const n = {}; for (const g of D.goods) if (g.m[mart]) n[kind(g.c)] = (n[kind(g.c)] || 0) + 1 + (g.ai?.a || 0) / 100;
  return `<ul class="kinds">${KIND.filter(k => n[k[0]]).map(k => `<li><button type="button" data-kind="${k[0]}"><img src="${picUrl('goods/' + k[0])}" width="300" height="300" alt="" loading="lazy">${k[1]}</button></li>`).join('')}</ul>`;
}
/** 이름으로 찾은 물건. mart 를 주면 그 마트에 있는 것을 먼저, 없는 것은 따로 보인다 */
export function names(D, mart, f, link) {
  const hit = D.goods.filter(f), a = hit.filter(g => !mart || g.m[mart]), away = hit.filter(g => mart && !g.m[mart]), by = {}; a.filter(g => !g.ai).forEach(g => (by[g.c] ||= []).push(g));
  const top = a.filter(g => g.ai).sort((x, y) => y.ai.a - x.ai.a);
  const row = g => { const t = `<b>${esc(g.n)}</b><small>${esc(g.z)}</small>${g.ai ? `<em>AI ${g.ai.m.length}개</em>` : ''}`; return `<li>${link ? `<a href="${link(g)}">${t}</a>` : `<button type="button" data-g="${g.id}">${t}</button>`}</li>`; };
  const sec = (h, l) => l.length ? `<h3>${h}</h3><ul class="names">${l.map(row).join('')}</ul>` : '';
  return sec('AI가 말한 것', top) + Object.entries(by).map(([c, l]) => sec(esc(c), l)).join('') + sec('다른 마트에만 있어요', away);
}
export const range = j => { const v = j.p.filter(Boolean), st = 10, f = x => Math.round(x / st) * st; return { min: Math.max(st, f(Math.min(...v) * .8)), max: f(Math.max(...v) * 1.15), step: st }; };
/** 가격 밀기 막대에서 사도 좋은 값까지의 자리. 답이 "사도 좋아요"나 "넉넉히"가 아닌 값으로 바뀌는 곳을 직접 찾는다 */
export const buyUnder = (g, mart) => { const r = range(g.m[mart]); let P = r.min; while (P <= r.max && /^(stock|good)$/.test(verdict(g, mart, P).kind)) P += r.step; return P === r.min ? r.min : P - r.step; };
export const zone = (g, mart) => { const r = range(g.m[mart]); return Math.max(0, Math.min(100, (buyUnder(g, mart) - r.min) / (r.max - r.min) * 100)).toFixed(1); };
