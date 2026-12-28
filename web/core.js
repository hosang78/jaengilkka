import { pic, picUrl, icon, KIND, kind, art, tint } from './art.js';
// 화면(브라우저)과 미리 만드는 페이지(scripts/build.mjs)가 함께 쓰는 계산과 그리기
export const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** 첫 화면의 물건 이름. 스무 자가 넘으면 글자를 줄여 아래 칸이 밀리지 않게 한다 */
export const nameTag = (n, go) => `<b${n.length > 20 ? ' class="l"' : ''}>${esc(n)}${go}</b>`;
export const day = d => { const [y, m, dd] = d.split('-'); return `${+y}년 ${+m}월 ${+dd}일`; };
const jong = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 ? c % 28 > 0 : /[013678lmnr]$/i.test(w); };
export const md = d => { const [, m, dd] = d.split('-'); return `${+m}월 ${+dd}일`; };
export const ga = w => w + (jong(w) ? '이' : '가');
/** 부르는 말: 덥수야, 콩아 */
export const ya = w => w + (jong(w) ? '아' : '야');
export const eun = w => w + (jong(w) ? '은' : '는'), eul = w => w + (jong(w) ? '을' : '를');
export const martName = (D, k) => (D.marts.find(m => m[0] === k) || [k, k])[1];
export const C = k => `https://www.genrank.com/ko-kr/c/${k}`;
export const Q = s => `https://www.genrank.com/ko-kr/q/${s}`;
export const E = s => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(s)}`;

// 오래 두기 어려운 분류. 여기서는 많이 사 두라고 하지 않는다
const FRESH = /^(두부|콩나물|계란|우유|발효유|가공유|빵|어묵|맛살|단무지|유부초밥|연어|햄|베이컨|소시지|훈제오리|버섯|고등어|갈치|오징어|조기|새우|닭고기|돼지고기|쇠고기|젓갈|포기김치)$/;
export const short = g => FRESH.test(g.c) || /채소|수산물$|축산물\(/.test(g.h);

// 아래 기준은 scripts/calc.py 의 되짚어 보기(앞날을 모르는 채 답했다고 치고 맞춘 비율)로 정했다
const OFTEN = 15;  // 할인이 평균 15주에 한 번보다 잦을 때만 기다리라고 한다
const QUIET = 26;  // 반년 넘게 할인이 없었으면 기다리라고 하지 않는다
const EACH = 4;    // 하나를 4주 쓴다고 본다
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
let T = [], walls = new WeakMap(), DAYS = [], ON = {}; // ON: 마트마다 할인 스티커를 적은 조사일
export const useDays = D => { T = D.days.map(weekOf); walls = new WeakMap(); DAYS = D.days; ON = D.deal?.on || ON; return D; };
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
 *  싼 값인지는 다섯 마트의 보통 값 가운데에 비교한다. 그래서 어느 마트에서 봤든 같은 값이면 같은 자로 잰다.
 *  go 다른 마트가 훨씬 쌈 / stock 넉넉히 / good 사도 좋음 / wait 기다리기 / need 하나만 / odd 값이 이상함
 *  pack 행사로 한 번에 받는 개수(1+1이면 2) */
function judge(g, mart, price, pack = 1) {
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
  // 할인이 잦으면, 평소 값이거나 할인 값까지 12% 넘게 남은 동안은 기다린다. 이미 할인 값과 비슷하면(4% 안) 더 기다리지 않는다
  const close = often && P <= j.t * 1.04;
  if (drop || (often && !close && (P > j.u * .92 || P * .88 >= j.t))) return stays ? { ...r, kind: 'need', why: 'stay', h } : { ...r, kind: 'wait', why: 'full', gap: P - j.t };
  const alt = usualElse(g, mart), base = Math.min(j.u, alt?.p ?? j.u);
  if (alt && P <= j.u * .92 && P > alt.p * 1.08) return { ...r, kind: 'need', why: 'else', alt };
  // 다른 마트들보다 싸도 이 마트 평소 값보다 비싼 날에는 사도 된다고 하지 않는다
  if (P <= mid(Object.values(g.m).map(x => x.u)) * .92 && P <= j.u * 1.02 && !(alt && P > alt.p * 1.08)) {
    if (P >= wall(j)) return { ...r, kind: 'need', why: short(g) ? 'fresh' : 'held', h };
    if (j.t && P <= j.t * 1.02 && P <= base * .92 && !short(g)) {
      const n = Math.ceil(Math.max(1, Math.ceil(Math.min(j.g, KEEP) / EACH)) / pack) * pack;
      if (n > 1) return { ...r, kind: 'stock', why: 'low', n, alt, base };
    }
    return { ...r, kind: 'good', why: P > j.u * .92 ? 'here' : alt && P > alt.p * .92 ? 'same' : j.t && P > j.t * 1.02 ? 'more' : j.t ? 'low' : 'rare', alt, base };
  }
  if (j.t && short(g)) return { ...r, kind: 'need', why: 'fresh' };
  if (h.n > 1 && h.ok * 2 > h.n && !(j.t && j.r > QUIET)) return { ...r, kind: 'need', why: short(g) ? 'fresh' : 'held', h };
  if (P <= j.u * .92) return { ...r, kind: 'need', why: 'same', alt };
  if (close) return { ...r, kind: 'need', why: 'near' };
  if (stays) return { ...r, kind: 'need', why: 'stay', h };
  return { ...r, kind: 'need', why: P > j.u * 1.02 ? 'bit' : rose(j, P) ? 'rose' : j.t ? 'seldom' : j.k, gap: P - j.u };
}
/** 이 마트와 같은 날이나 더 새 조사에서 8% 넘게, 200원 넘게 쌌던 다른 마트. 다른 마트로 보낼 만큼은 아니어도 까닭에 적는다 */
function cheaper(g, mart, P) {
  const a = Object.entries(g.m).filter(([k, j]) => k !== mart && j.d >= g.m[mart].d && j.l <= P * .92 && P - j.l >= 200).sort((x, y) => x[1].l - y[1].l || (x[1].d < y[1].d ? 1 : -1))[0];
  return a ? { m: a[0], p: a[1].l, d: a[1].d } : null;
}
/** 답과, 답에 붙는 까닭 c(지금 더 싼 마트), ref(까닭에 적는 마트와 평소 값). 눈금도 같은 값을 쓴다 */
export function verdict(g, mart, price, pack = 1) {
  const v = judge(g, mart, price, pack); if (!v || !/^(stock|good|need)$/.test(v.kind)) return v;
  const c = cheaper(g, mart, v.P);
  if (c) return { ...v, ...(v.kind === 'stock' ? { kind: 'good' } : {}), c };
  if (v.why !== 'here') return v;
  // 가장 싼 다른 마트와도 차이가 나면 그 마트를, 아니면 평소 더 비싼 마트가 몇 곳인지를 적는다
  const up = Object.entries(g.m).filter(([k, x]) => k !== mart && x.u * .92 >= v.P).map(([m, x]) => ({ m, p: x.u })).sort((x, y) => x.p - y.p);
  return v.P < v.alt.p * .98 ? { ...v, ref: v.alt } : { ...v, ref: up[0], up: up.length };
}
/** 예전에는 이보다 쌌지만 요즘 여섯 번 조사에서는 한 번도 그렇지 않은 물건. 할인이 아니라 값이 오른 것이다 */
function rose(j, P) {
  const v = j.p.filter(Boolean), low = v.filter(x => x < P * .96).length;
  return low >= 5 && v.slice(-6).every(x => x >= P * .96);
}
/** 사도 되지만 반길 만큼은 아닌 값: 늘 싼 곳이거나, 지금 더 싼 마트가 있다 */
const mild = v => v.why === 'here' || !!v.c;
/** 답마다 쓰는 색. 노랑은 살 때, 하늘은 기다리거나 다른 마트로 갈 때, 연두는 필요한 만큼만 */
export const skin = v => ({ stock: 'stock', good: mild(v) ? 'need' : 'stock', need: v.why === 'held' ? 'wait' : 'need', wait: 'wait', go: 'wait' }[v.kind] || 'none');
/** 화면의 큰 답. 한 줄 */
export function word(v) {
  const n = v.pack > 1 ? `${v.pack}개만` : '하나만';
  return { stock: '사 두세요', good: mild(v) ? '사도 돼요' : '사세요', need: v.why === 'held' ? `급하면 ${n}` : `${n} 사세요`, wait: v.why === 'over' ? '비싸요' : '기다리세요', go: v.o && `${ga(v.o.m)} 싸요`, odd: '맞는 값인가요?' }[v.kind] || '얼마예요?';
}
/** 큰 답 바로 위의 한마디. 답과 한 문장으로 이어진다. GenRank 답에 나온 물건에만 있다 */
export const lead = g => g.ai ? `${ga(whoSaid(g))} 추천한 물건` : '';
/** AI가 부른 이름. 여러 종류를 묶은 이름은 이 물건의 종류로 바꾼다 */
const called = g => g.ai.line.replace(/화장지·티슈|장류/, g.c).split('·')[0];
export const fresh = (D, j) => j.d === D.days.at(-1);
const once = d => md(d).replace(' ', '\u00a0'); // 줄이 바뀌어도 날짜는 한 덩어리로
/** 마트 이름. 그 마트의 새 값이 아직 안 나왔으면 언제 값인지도 적는다 */
const seller = (g, m) => `${m}${weekOf(g.m[m].d) < T.at(-1) ? ` ${once(g.m[m].d)}` : ''}`;
/** AI 답에 나온 물건을 셋으로 나눈다. 마지막 조사에서 한 마트라도 평소보다 8% 넘게 쌌으면 now, 버티면 싸질 때가 많으면 wait, 나머지는 same */
export function tally(D, goods = D.goods.filter(g => g.ai)) {
  const r = { now: [], wait: [], same: [] }, said = x => x.g.ai.m.length;
  for (const g of goods) {
    const a = Object.keys(g.m).map(m => ({ g, m, v: verdict(g, m, g.m[m].l) })).sort((x, y) => g.m[x.m].l - g.m[y.m].l);
    const now = a.find(x => /stock|good/.test(x.v.kind) && x.v.P <= x.v.j.u * .92 && !x.v.c && fresh(D, x.v.j)), wait = a.find(x => x.v.why === 'full') || a.find(x => x.v.why === 'held');
    if (now) r.now.push(now); else if (wait) r.wait.push(wait); else r.same.push(a.find(x => x.v.kind === 'need') || a[0]);
  }
  // 어느 마트의 평소 값과 비교해도 싼 것부터, 그다음은 AI가 많이 추천한 것부터
  const real = x => x.v.P <= Math.min(...Object.values(x.g.m).map(j => j.u)) * .92; r.now.sort((x, y) => real(y) - real(x) || said(y) - said(x) || y.v.off - x.v.off);
  r.wait.sort((x, y) => said(y) - said(x) || y.v.gap / y.v.P - x.v.gap / x.v.P);
  r.same.sort((x, y) => said(y) - said(x) || y.g.ai.a - x.g.ai.a);
  r.all = r.now.length + r.wait.length + r.same.length;
  return r;
}
/** AI가 추천한 물건 가운데, 같은 조사일인데 마트에 따라 값이 k배 넘게 벌어진 적이 있는 것의 수 */
export const apart = (D, k = 1.5) => D.goods.filter(g => g.ai && D.days.some((_, i) => { const p = Object.values(g.m).map(j => j.p[i]).filter(Boolean); return p.length > 1 && Math.max(...p) > Math.min(...p) * k; })).length;
/** 같은 조사일인데 마트에 따라 값이 k배 넘게 벌어진 물건. 가장 새 조사부터, AI가 많이 추천한 것부터 */
export function gaps(D, k = 1.5, most = 12) {
  const out = [], seen = new Set();
  for (let i = D.days.length - 1; i >= Math.max(0, D.days.length - 3) && out.length < most; i--) out.push(...D.goods.filter(g => g.ai).map(g => { const p = Object.entries(g.m).map(([m, j]) => [m, j.p[i]]).filter(x => x[1]).sort((a, b) => a[1] - b[1]); return p.length > 1 && p.at(-1)[1] > p[0][1] * k && { g, d: D.days[i], lo: p[0], hi: p.at(-1) }; }).filter(Boolean)
    .sort((a, b) => b.g.ai.m.length - a.g.ai.m.length || b.hi[1] / b.lo[1] - a.hi[1] / a.lo[1]).filter(x => { const s = `${x.g.ai.line}${x.g.c}`; return !seen.has(s) && seen.add(s); }));
  // 같은 갈래가 잇따라 나오지 않게 번갈아 놓는다
  const pile = Object.values(Object.groupBy(out, x => x.g.h)), mix = []; while (mix.length < out.length) for (const p of pile) if (p.length) mix.push(p.shift());
  return mix.slice(0, most);
}
/** 기다리라는 답이면, 지난 기록으로 본 다음 할인 무렵을 적는 달력 주소. 앞날을 맞히는 것은 아니다 */
export function calUrl(D, g, m, v, site) {
  const j = v.j; if (!(v.kind === 'wait' && v.why === 'full' && j.g)) return '';
  const at = new Date(Math.max(Date.now() + 14 * 864e5, Date.parse(j.d) + (j.g - j.r) * 7 * 864e5)), f = d => d.toISOString().slice(0, 10).replaceAll('-', '');
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: `${g.n} 싸졌는지 보기`, dates: `${f(at)}/${f(new Date(+at + 864e5))}`, details: `할인하면 ${won(j.t)}쯤이었어요. 평균 ${j.g}주에 한 번 할인했어요.\n${site}g/${g.id}.html#m${mi(D, m)}` })}`;
}
/** 부르기 쉬운 짧은 이름. "해찬들 장류"는 해찬들 고추장, "도브"는 도브 바디워시 */
export const nick = g => { const n = g.ai.line.replace(/화장지·티슈|장류/, g.c).split('·')[0], c = g.c.replace(/\(.*/, '').replace(/^냉동|^종이/, '').replace('빙과류', '아이스크림').replace(/^스낵과자|^초코파이류/, '과자').replace('혼합조미료', '조미료'); return n.length > 4 || n.at(-1) === c.at(-1) || g.c.startsWith(n) ? n : `${n} ${c}`; };
/** 얼마나 싼지 한마디. 평소의 절반이면 값과 헷갈리지 않게 반값이라고 한다 */
export const cut = v => v.P * 2 <= v.j.u * 1.01 ? '반값이에요' : `${won(v.j.u - v.P)} 싸요`;
/** 물고 온 물건 옆에 쓰는 말: 평소보다 3,910원 싸요, 평소의 반값이에요 */
export const thanUsual = t => t.replace(/^반값/, '평소의 반값').replace(/^(?=\d)/, '평소보다 ');
// ===== 첫 화면의 세 칸: 할인 스티커와 싼 것은 새 마트 값이 나올 때마다, AI 새 추천은 매주 바뀐다. 할인 스티커가 하나도 없으면 기다리면 싸지는 것이 그 자리에 온다 =====
/** 이 물건을 볼 마트와 거기서의 답 */
export const best = (D, g) => { const t = tally(D, [g]); return [...t.now, ...t.wait, ...t.same][0]; };
/** 기다리면 싸지는 것: 할인이 넉 달에 한 번보다 잦은데 지금은 할인이 아닌 물건. 맛만 다르고 값이 같은 것은 하나만 */
export const waits = (D, goods) => uniq(tally(D, goods).wait.filter(x => x.v.why === 'full'));
/** 덥수의 대답. "덥수야, 사도 돼?"라는 제목에 첫 화면이 바로 답한다 */
export const says = A => { const m = A.w.match(/^(.*) (할인 중이에요)$/); return A.y?.up ? `멍멍! 할인 중인데\n${won(A.v.P - A.y.p)} 올랐어요` : m ? `멍멍! ${m[1]}\n${m[2]}` : `${A.n > 1 ? '멍멍!' : '멍!'}\n${A.w}`; }; // 키 큰 휴대폰에서는 두 줄, 나머지에서는 한 줄로 이어진다
/** 대답 아래에 붙는 까닭 한 줄 */
const since = ({ v, t, y }) => {
  const j = v.j;
  if (t) return t === 'same' ? y?.t || `평소에도 ${won(j.u)}` : `평소 ${won(j.u)}`;
  if (v.kind === 'go') return `${eun(v.o.m)} ${won(v.o.p)}`;
  if (v.c) return `${eun(v.c.m)} ${won(v.c.p)}`;
  if (v.why === 'here') return '여기는 늘 싸요';
  if (/stock|good/.test(v.kind)) return thanUsual(cut(v));
  return { full: `할인하면 ${won(j.t)}`, last: `${md(j.d)}에는 ${won(j.l)}`, over: `평소보다 ${won(v.gap)} 비싸요`, bit: `평소보다 ${won(v.gap)} 비싸요`, held: v.h?.n > 1 && v.h.ok * 2 > v.h.n ? `전에 ${v.h.n}번 중 ${v.h.ok}번 싸졌어요` : '전에는 싸질 때가 많았어요', stay: '기다려도 잘 안 내려요', near: '할인할 때 값이에요', fresh: '오래 두기 어려워요', rose: '기다려도 잘 안 내려요', else: `${eun(v.alt?.m || '')} 평소 ${won(v.alt?.p || 0)}`, same: `${v.alt?.m} 평소 값이에요`, once: '할인이 드물어요', seldom: '할인이 드물어요', settled: '요즘 평소 값이에요' }[v.why] || '늘 비슷한 값이에요';
};
/** 덥수가 물어 올 것 하나. g 번호, m 마트 번호, i 그림, h 그림 색, n 이름, p 값, b 덥수의 대답, e 까닭 한 줄, s 작은 글, a AI 추천, q GenRank 질문, k 답의 색, t 할인 스티커 */
const bite = (D, { g, m }, x) => { const A = survey(g, m); return { g: g.id, m: mi(D, m), i: art(g), h: tint(g), n: g.n, p: A.v.P, b: says(A), e: since(A), s: [g.z, seller(g, m)].filter(Boolean).join(', '), a: told(g), q: g.ai ? g.ai.q[0].slice(0, 2) : [], k: A.k, ...(A.deal && { t: 1 }), ...(A.act === 'tear' && { l: A.lay.slice(1), o: A.y?.i || 0 }), ...x }; };
const told = (g, w) => !g.ai ? '' : w ? `${ga(whoSaid(g))} ${w}` : `${whoSaid(g)} 추천`;
export const biteNow = (D, x) => bite(D, x);
const biteNew = (D, x) => bite(D, x, { n: nick(x.g), a: told(x.g, '새로 추천') });
/** 할인 스티커가 붙은 것. 다른 마트보다 많이 비싼데 늘 할인 중인 것부터, 평소 값 그대로인 것과 정말 싼 것을 번갈아 놓는다 */
function dealFeed(D, mix) {
  const all = deals(D), said = x => x.g.ai.m.length, far = x => { const o = x.v.kind === 'go' ? x.v.o : x.v.c; return o ? x.v.P - o.p : 0; }, no = x => /same|up/.test(x.t), off = x => x.v.j.u - x.v.P;
  const rise = x => x.A.y?.up ? (x.v.P - x.A.y.p) * Math.sqrt(said(x)) : 0; // 할인 중인데 값이 오른 것부터
  const a = mix(all.filter(no).sort((x, y) => rise(y) - rise(x) || far(y) - far(x) || y.v.j.s[0] - x.v.j.s[0] || said(y) - said(x) || y.v.P - x.v.P)), b = mix(all.filter(x => !no(x)).sort((x, y) => (y.t === 'real') - (x.t === 'real') || off(y) - off(x))), out = [];
  while (a.length || b.length) out.push(...a.splice(0, 1), ...b.splice(0, 1));
  return out;
}
/** 첫 화면의 칸에 차례로 나올 것들 */
export function feed(D) {
  const said = x => x.g.ai.m.length, one = (a, f) => a.filter((x, i) => a.findIndex(y => f(y) === f(x)) === i);
  const mix = a => { const f = one(a, x => art(x.g) + tint(x.g)); return [...f, ...a.filter(x => !f.includes(x))]; }; // 같은 그림이 잇따라 나오지 않게
  return {
    deal: dealFeed(D, a => { const r = [...a], out = []; while (r.length) out.push(...r.splice(Math.max(0, r.findIndex(x => !out.length || art(x.g) !== art(out.at(-1).g))), 1)); return out; }).map(x => bite(D, x)),
    now: mix(tally(D).now).map(x => biteNow(D, x)),
    new: mix(D.moved.new.map(([id]) => D.goods.find(g => g.id === id)).filter(g => g?.ai).map(g => best(D, g)).sort((x, y) => said(y) - said(x) || y.g.ai.a - x.g.ai.a)).map(x => biteNew(D, x)),
    wait: mix(waits(D)).map(x => bite(D, x)),
  };
}
/** 더미 아래의 막대. 막대마다 그날의 개수이고, 첫 화면에서 고른 묶음을 따라 바뀐다. d [날, 개수], end 마지막 막대의 이름 */
export function bars(d, end) {
  const last = d.length - 1, top = d.findIndex(x => x[1] === Math.max(...d.map(y => y[1]))), mon = i => +d[i][0].slice(5, 7);
  return d.map(([, n], i) => `<i style="--v:${n}"${i === last ? ' class="on"' : i === top ? ' class="top"' : ''}><b>${n}</b>${i === last ? `<u>${end}</u>` : (!i || mon(i) !== mon(i - 1)) && mon(i) === mon(i + 1) && last - i > 1 ? `<u>${mon(i)}월</u>` : ''}</i>`).join('');
}
/** 맛만 다르고 값이 같은 것은 하나만 */
const uniq = a => { const seen = new Set(); return a.filter(x => { const k = x.g.ai.line + x.g.c + x.m + x.v.P; return !seen.has(k) && seen.add(k); }); };
/** 물건 한 줄. 오른쪽에는 파는 값과 얼마나 싼지 */
export const row = (x, to, big, small) => `<li><a href="${to(x.g, x.m)}">${pic(x.g)}<span><b>${esc(x.g.n)}</b><small>${esc(x.g.z)}, ${x.m}${big ? '' : ` ${won(x.p ?? x.v.P)}`}</small></span>${big ? `<strong>${big}<small>${small}</small></strong>` : icon('go')}</a></li>`;
const more = (a, n, t) => `<ul class="rows">${a.slice(0, n).join('')}</ul>${a.length > n ? `<details class="more"><summary>${t}</summary><ul class="rows">${a.slice(n).join('')}</ul></details>` : ''}`;
/** 평소보다 싼 것, 기다리면 싸지는 것 */
export const saleRows = (D, to, goods) => uniq(tally(D, goods).now).map(x => row(x, to, won(x.v.P), cut(x.v)));
export const waitRows = (D, to, goods) => waits(D, goods).map(x => row(x, to, won(x.v.P), `할인하면 ${won(x.v.j.t)}`));
/** 물건 줄. 이름은 물건 화면으로, "AI n곳 추천"은 그 이름이 나온 GenRank 질문으로 간다 */
export const rowAi = (x, to, big, small) => `<li class="ai">${pic(x.g)}<span><a class="nme" href="${to(x.g, x.m)}"><b>${esc(x.g.n)}</b></a><small>${esc(x.g.z)}, ${seller(x.g, x.m)}</small>${x.g.ai ? `<a class="gr" href="${Q(x.g.ai.q[0][0])}" title="GenRank 질문: ${esc(x.g.ai.q[0][1])}">AI ${x.g.ai.m.length}곳 추천</a>` : ''}</span><strong>${big}${small ? `<small>${small}</small>` : ''}</strong></li>`;
/** 지난 조사일마다 그날 앱을 열었다면 불이 켜졌을 물건. 모두 다섯에 넷은 판정할 수 있던 날부터 */
export function lights(D, past) {
  const a = D.goods.filter(g => g.ai), out = [];
  for (const { days, m } of past) { useDays({ days }); const t = tally({ days }, a.filter(g => m[g.id]).map(g => ({ ...g, m: m[g.id] }))); if (t.all >= a.length * .8) out.push([days.at(-1), t.now.map(x => x.g.id)]); }
  useDays(D);
  return [...out.slice(-15), [D.days.at(-1), tally(D).now.map(x => x.g.id)]];
}
/** 답마다 덥수가 하는 일. 여러 개 사 둘 때는 셋을 쌓고, 하나면 하나만 물고, 기다릴 때는 머리에 얹고 꼼짝 않는다 */
export const act = v => ({ stock: 'stack', good: mild(v) ? 'hold' : 'dance', need: v.why === 'held' ? 'wait' : 'hold', wait: v.why === 'over' ? 'bark' : 'wait', go: 'pull' }[v.kind] || 'tilt');
/** 부르면 짖는 횟수. 이 값에 사도 되면 한 번, 기다리거나 다른 마트로 갈 때는 두 번. 답할 수 없으면 짖지 않고 갸우뚱한다 */
export const barks = v => ({ stock: 1, good: 1, need: v.why === 'held' ? 2 : 1, wait: 2, go: 2 }[v.kind] || 0);
// ===== 할인 스티커: 조사에 "할인"이라고 적힌 값. 스티커가 진짜인지는 그 마트의 평소 값과 견줘야 보인다 =====
/** 스티커가 붙은 값이 평소와 견줘 어떤지: up 더 비쌈, same 그대로, bit 조금 쌈, real 8% 넘게 쌈. scripts/calc.py 의 deal_kind 와 같은 자 */
export const dealKind = (j, P) => P > j.u * 1.02 ? 'up' : P >= j.u * .98 ? 'same' : P > j.u * .92 ? 'bit' : 'real';
/** 마지막 조사에 할인 스티커가 붙어 있던 값인지 */
export const labelled = j => !!j?.s?.[1];
/** 추천한 AI를 아는 이름 하나와 수로. "ChatGPT 등 AI 5곳" */
const whoSaid = g => { const m = g.ai.m, a = ['ChatGPT', 'Gemini', 'Claude'].find(x => m.includes(x)); return a && m.length > 1 ? `${a} 등 AI ${m.length}곳` : a || `AI ${m.length}곳`; };
const gap = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
/** 지난 날 수를 말로 */
export const ago = n => n < 20 ? '2주 전' : n < 350 ? `${Math.round(n / 30.4)}개월 전` : '1년 전';
/** 스티커 밑: 지금 스티커부터 끊이지 않고 붙어 있던 조사를 새것부터. [지난 날 수, 값] */
export function under(j, m) {
  if (!labelled(j)) return [];
  return (ON[m] || []).filter(d => d <= j.d && gap(j.d, d) <= j.s[2]).map(d => [gap(j.d, d), j.p[DAYS.indexOf(d)]]).filter(x => x[1]).reverse();
}
/** 스티커를 뜯어 내려가 만나는 한 해 전의 값(붙은 지 한 해가 안 됐으면 가장 오래된 것). 값이 내려와 자리 잡은 물건은 이 값이 된 때까지만 센다.
 *  i 몇 번째 스티커인지, p 그때 값, up 그 뒤로 2% 넘게 올랐는지, t 화면의 말 */
export function below(j, m, P = j.l) {
  const a = under(j, m), near = i => Math.abs(a[i][0] - 365); let i = a.reduce((b, _, k) => near(k) < near(b) ? k : b, 0);
  if (a[i]?.[1] > P * 1.02) for (i = 0; Math.abs((a[i + 1]?.[1] ?? 0) - P) <= P * .02;) i++;
  if (!i) return null;
  const [n, p] = a[i]; return { i, n, p, up: p < P * .98, t: wasAt(n, p, P) };
}
/** 그때의 값 한마디. "1년 전에도 8,000원", "1년 전엔 6,980원" */
export const wasAt = (n, p, P) => `${ago(n)}${p === P ? '에도' : '엔'} ${won(p)}`;
/** 조사 열 번에 여덟 번 넘게 이 값이었으면 "늘", 아니면 "평소" */
const always = (j, P) => { const a = j.p.filter(Boolean); return a.filter(x => Math.abs(x - P) <= P * .04).length >= a.length * .8; };
/** "할인이라는데 사도 돼?"의 답. 정말 싸면 한 번, 평소 값 그대로거나 더 비싸면 두 번 짖는다. 싸기는 한데 다른 마트가 훨씬 싸거나 기다리면 더 싸질 때는 원래 답을 한다 */
function dealSay(g, v, mart) {
  if (/none|odd/.test(v.kind)) return null;
  const j = v.j, t = dealKind(j, v.P), o = v.kind === 'go' ? v.o : v.c, at = o && `${eun(o.m)} ${md(o.d)}에\n${won(o.p)}이었어요`, less = `평소보다 ${won(j.u - v.P)} 싸요`, no = { t, n: 2, k: 'wait', act: 'wait' };
  if (t === 'up') return { ...no, w: '더 비싸요', s: `평소에는 ${won(j.u)}이에요`, act: 'bark' };
  if (t === 'same') { const lay = under(j, mart), y = below(j, mart, v.P), y1 = y && `${y.t}이었어요`; return { ...no, act: 'tear', lay, y, w: y?.up ? '할인 중인데 올랐어요' : labelled(j) && j.s[2] > 60 ? `${j.s[2] > 365 ? '1년 넘게' : `${Math.round(j.s[2] / 30.4)}개월째`} 할인 중이에요` : always(j, v.P) ? '늘 이 값이에요' : '평소 값이에요', s: y1 ? o ? `${y1}.\n${eun(o.m)} ${won(o.p)}(${md(o.d)})` : `${y1}.\n서두르지 않아도 돼요` : at || (/^(full|last)$/.test(v.why) ? why(v) : j.s?.[0] * 2 > j.n ? `조사 ${j.n}번 중 ${j.s[0]}번이\n할인이었어요` : '서두르지 않아도 돼요.\n필요할 때 사세요') }; }
  if (/^(go|wait)$/.test(v.kind)) return null;
  if (t === 'bit') return { t, n: 1, k: 'need', act: 'hold', w: '조금 싸요', s: at || less };
  return { t, n: 1, k: 'stock', w: '진짜 할인이에요', ...(v.kind === 'stock' ? { act: 'stack', s: why(v) } : { act: at ? 'hold' : 'dance', s: at || (v.why === 'held' ? `${less}.\n더 내린 때도 있었어요` : less) }) };
}
/** 화면에 보일 답 한 벌: w 큰 답, s 까닭, n 짖는 수, k 색, act 몸짓, lead 답 위의 한마디, t 할인 스티커를 따진 결과. 첫 화면, 부르기, 물건 화면이 모두 이것을 쓴다 */
export function answer(g, mart, P, pack = 1, deal = false) {
  const v = verdict(g, mart, P, pack), on = !!deal && pack === 1, d = v && on ? dealSay(g, v, mart) : null;
  return { v, w: word(v), s: why(v), n: barks(v), k: skin(v), act: act(v), lead: lead(g), deal: on, ...d };
}
/** 할인한다는데 얼마인지는 말하지 않았을 때: 얼마부터 진짜인지 알려 주고 되묻는다 */
export const howmuch = (g, m) => { const u = g.m[m].u; return { ...answer(g, m, 0, 1, true), w: '얼마예요?', s: `평소 ${won(u)}이에요.\n${won(Math.floor(u * .092) * 10)}까지면 진짜 할인이에요` }; };
/** 마지막 조사 값의 답. 할인 스티커가 붙어 있던 값이면 그 스티커가 진짜인지로 답한다 */
export const survey = (g, m) => answer(g, m, g.m[m].l, 1, labelled(g.m[m]));
/** 덥수가 물고 놓을 물건의 개수 */
export const many = ({ v, act: a, t }) => a === 'stack' ? v.n : !t && v.kind === 'need' && v.pack || 1;
/** 답 화면의 긴 설명 */
export function reasonOf(D, g, mart, A) {
  const { v, t } = A, j = v.j; if (!t) return reason(D, g, mart, v);
  const m = martName(D, mart), u = won(j.u), rec = j.s ? ` ${Math.round(j.w / 4.345)}개월 동안 ${j.n}번 조사했는데 ${j.s[0]}번이 할인이었어요.` : '', o = v.kind === 'go' ? v.o : v.c, at = o ? ` ${day(o.d)} 조사에서 ${eun(martName(D, o.m))} ${won(o.p)}이었어요.` : '';
  const was = A.y ? ` ${ago(A.y.n)}에도 할인 중이었고, 그때 값은 ${won(A.y.p)}이었어요.` : '';
  return { up: `${m} 평소 값은 ${u}이에요. 할인 스티커가 붙었어도 ${won(v.P - j.u)} 더 비싸요.${rec}`, same: `${m}에서는 평소에도 ${u}이에요.${was}${rec} 스티커를 보고 서두르거나 많이 사 둘 까닭은 없어요.`, bit: `${m} 평소 값 ${u}보다 ${won(j.u - v.P)} 싸요.${rec} 필요한 만큼만 사세요.`, real: `${m} 평소 값 ${u}보다 ${Math.round(v.off * 100)}% 싸요.${rec}${v.why === 'held' ? ' 이쯤에서 더 내린 때도 많았으니, 급하지 않으면 하나만 사세요.' : ''}` }[t] + at;
}
/** 할인 스티커가 붙어 있던 AI 추천 물건 */
export const deals = D => D.goods.filter(g => g.ai).flatMap(g => Object.keys(g.m).filter(m => labelled(g.m[m])).map(m => { const A = survey(g, m); return { g, m, v: A.v, A, t: dealKind(A.v.j, A.v.P) }; }));

/** 첫 화면. 싼 것은 센 개수와 줄 수가 같게 모두 보여 준다 */
export const homeSale = (D, to) => tally(D).now.map(x => rowAi(x, to, won(x.v.P), cut(x.v)));
/** 할인 중인데 오히려 오른 것: 마지막 조사까지 끊이지 않고 할인이었는데 그사이 2% 넘게 오른 물건. 많이 오른 것부터 */
export const risen = D => deals(D).filter(x => x.t === 'same' && x.A.y?.up).sort((x, y) => (y.v.P - y.A.y.p) - (x.v.P - x.A.y.p));
export const risenRows = (a, to) => a.map(x => rowAi(x, to, won(x.v.P), `${ago(x.A.y.n)} ${won(x.A.y.p)}`));
/** 거의 늘 할인 중인 물건: AI가 추천했고, 조사 열 번에 여덟 번 넘게 스티커가 붙어 있던 것. 스티커가 오래 이어진 것부터 */
export function dealRows(D, to) {
  const a = D.goods.filter(g => g.ai).flatMap(g => Object.entries(g.m).filter(([, j]) => j.s && j.s[0] >= j.n * .8).map(([m, j]) => ({ g, m, j, y: below(j, m) })));
  a.sort((x, y) => y.j.s[1] - x.j.s[1] || y.j.s[2] - x.j.s[2] || y.j.s[0] / y.j.n - x.j.s[0] / x.j.n || y.g.ai.m.length - x.g.ai.m.length);
  return a.map(({ g, m, j, y }) => rowAi({ g, m }, to, won(j.l), y ? y.t : `${j.n}번 조사에 ${j.s[0]}번 할인`));
}
export const homeWait = (D, to) => waits(D).map(x => rowAi(x, to, won(x.v.P), `할인하면 ${won(x.v.j.t)}`));
export const lists = (a, n, t) => a.length ? more(a, n, t || `${a.length}개 모두 보기`) : '';
/** GenRank 질문 하나의 답에 나온 물건 */
export function answers(D, goods, to) {
  const t = tally(D, goods), rest = [...t.wait.filter(x => x.v.why !== 'full'), ...t.same], sec = (h, a) => a.length ? `<h2>${h}</h2>${lists(a, 6)}` : '';
  return sec('평소보다 싼 것', saleRows(D, to, goods)) + sec('기다리면 싸지는 것', waitRows(D, to, goods)) + sec('필요할 때 살 것', uniq(rest).map(x => row(x, to)));
}
/** 큰 답 아래의 까닭. 한두 줄 */
export function why(v) {
  const j = v.j, w = v.why, less = won(j.u - v.P);
  if (v.kind === 'none') return '매장에서 본 값을 넣어 주세요';
  if (v.kind === 'odd') return `평소 ${won(j.u)}이에요.\n숫자를 확인해 주세요`;
  if (v.kind === 'go') return `${md(v.o.d)}에 ${won(v.o.p)}이었어요.\n${won(v.gap)} 차이예요`;
  if (v.c) return `${eun(v.c.m)} ${md(v.c.d)}에\n${won(v.c.p)}이었어요`;
  if (v.kind === 'stock') return `평소보다 ${less} 싸요.\n${v.n}개까지 사 둬도 좋아요`;
  if (w === 'here') return `여기는 평소에도 싸요.\n${v.up ? `다른 마트 ${v.up}곳은 평소 더 비싸요` : `${v.ref.m}보다 ${won(v.ref.p - v.P)} 싸요`}`;
  if (v.kind === 'good') return `평소보다 ${less} 싸요`;
  if (w === 'held') return v.h.n > 1 && v.h.ok * 2 > v.h.n ? `전에 이 값일 때 ${v.h.n}번 중 ${v.h.ok}번은\n반년 안에 더 내렸어요` : '전에 이 값일 때는\n더 내린 때가 많았어요';
  return { full: `평균 ${j.g}주에 한 번 할인해요.\n그때 ${won(v.gap)} 싸요`, last: `${md(j.d)}에는 여기서\n${won(j.l)}이었어요`, over: `평소보다 ${won(v.gap)} 비싸요`, bit: `평소보다 ${won(v.gap)} 비싸요`, else: `${v.alt?.m}에서는 평소 ${won(v.alt?.p || 0)}이에요`, same: `${v.alt?.m} 평소 값과\n비슷해요`, stay: '전에 기다려 봐도\n잘 안 내렸어요', near: '할인할 때 값과\n거의 같아요', fresh: '오래 두기 어려우니\n먹을 만큼만 사세요', rose: '예전보다 값이 올랐어요.\n기다려도 잘 안 내려요', flat: '늘 비슷한 값이라\n미리 살 까닭이 없어요', once: '할인이 드물어요.\n필요할 때 사세요', seldom: '할인이 드물어요.\n필요할 때 사세요', settled: '요즘 평소 값이에요.\n필요할 때 사세요' }[w];
}
/** 눈금 하나. 까닭에 적은 값과 같은 값을 쓴다. 지금 값이 싼 쪽인지 비싼 쪽인지 보인다. 비교할 값이 없으면 그리지 않는다 */
export function gauge(g, v) {
  if (/none|odd/.test(v.kind)) return '';
  const j = v.j, P = v.P, near = (a, b) => Math.abs(a - b) <= a * .02;
  let a = [v.c ? [v.c.p, v.c.m] : v.kind === 'go' ? [v.o.p, v.o.m] : v.why === 'last' ? [j.l, md(j.d)] : /else|same/.test(v.why) && v.kind === 'need' ? [v.alt.p, `${v.alt.m} 평소`] : j.t ? [j.t, '할인할 때'] : [j.min, '가장 쌀 때'], v.ref ? [v.ref.p, `${v.ref.m} 평소`] : [j.u, '평소']];
  const now = near(j.u, P) && !v.ref ? '지금, 평소 값' : '지금';
  a = a.filter(([p]) => !near(p, P)); if (!a.length) return '';
  const all = [P, ...a.map(x => x[0])], lo = Math.min(...all), hi = Math.max(...all), x = p => 8 + 84 * (p - lo) / (hi - lo);
  if (a.length > 1 && Math.abs(x(a[0][0]) - x(a[1][0])) < 32) a.splice(v.c || v.kind === 'go' || /last|full|else/.test(v.why) || (v.kind === 'need' && v.why === 'same') ? 1 : 0, 1);
  const put = t => Math.max(13, Math.min(87, t)).toFixed(1);
  return `<div class="gauge" role="img" aria-label="지금 ${won(P)}, ${a.map(([p, t]) => `${t} ${won(p)}`).join(', ')}">${a.map(([p, t]) => `<i style="left:${x(p).toFixed(1)}%"></i><p style="left:${put(x(p))}%"><b>${won(p)}</b>${t}</p>`).join('')}<i class="me" style="left:${x(P).toFixed(1)}%"></i><p class="up" style="left:${put(x(P))}%">${now}<b>${won(P)}</b></p></div>`;
}
/** 다른 마트 값 아래의 긴 설명. 큰 답과 같은 방향으로만 말한다 */
export function reason(D, g, mart, v) {
  const m = martName(D, mart), j = v.j, per = `${Math.round(j.w / 4.345)}개월 동안 ${j.n}번 조사`, u = won(j.u), last = `${m}의 마지막 조사는 ${md(j.d)}이에요.`;
  if (v.c) return `${day(v.c.d)} 조사에서 ${eun(martName(D, v.c.m))} ${won(v.c.p)}이라 이 값보다 ${won(v.P - v.c.p)} 쌌어요. 조사 뒤에 값이 바뀌었을 수 있어요.${v.kind === 'good' && v.why !== 'here' ? ` 여기서도 평소 값 ${u}보다는 싸니 필요하면 사도 돼요.` : ' 멀다면 여기서 필요한 만큼만 사세요.'}`;
  if (v.kind === 'none') return `${m}에서 평소 ${u}이에요. ${last}`;
  if (v.kind === 'odd') return `${m}에서 ${per}한 값은 ${won(Math.min(...j.p.filter(Boolean)))}부터 ${won(Math.max(...j.p))}까지예요. 숫자를 빠뜨렸거나 여러 개 묶음의 값이 아닌지 확인해 주세요.`;
  if (v.kind === 'go') return `이 값이면 ${v.o.m}보다 ${won(v.gap)} 비싸요. ${v.o.m}에서는 ${day(v.o.d)} 조사에서 ${won(v.o.p)}이었어요. 조사 뒤에 값이 바뀌었을 수 있으니, 멀다면 확인하고 가세요.`;
  if (v.kind === 'stock') return `${m} 평소 값 ${u}보다 ${won(j.u - v.P)} 싸요. ${per}하는 동안 이렇게 할인한 때는 ${j.e}차례였어요. 하나를 4주 쓴다고 보고 다음 할인 무렵까지, 길어도 석 달 쓸 만큼만 셌어요. ${last}`;
  if (v.why === 'here') return `${m}에서는 평소 ${u}이고, 다른 마트 대부분은 평소 이보다 8% 넘게 비싸요. 늘 싼 곳이라 한꺼번에 많이 사지 않아도 돼요. ${last}`;
  if (v.kind === 'good') return `${m} 평소 값 ${u}보다 ${Math.round(v.off * 100)}% 싸요. ${{ same: `${v.alt?.m}에서는 평소 ${won(v.alt?.p || 0)}이라, 여러 개 사 두지 않아도 돼요.`, more: `${won(j.t)}까지 내린 때도 ${j.e}차례 있었으니, 여러 개 사 두지는 마세요.`, low: '여러 개 사 두기보다 쓸 만큼만 사세요.', rare: '되풀이되는 할인인지는 기록이 모자라 알 수 없어요.' }[v.why]}`;
  return {
    last: `${m}의 ${day(j.d)} 조사에서는 ${won(j.l)}이었어요. 이 값은 그때보다 ${won(v.gap)} 비싸요. 급하지 않으면 다시 내릴 때를 보세요.`,
    over: `${m} 평소 값은 ${u}이에요. 이 값은 ${won(v.gap)} 더 비싸요.`,
    full: `${m}에서는 평균 ${j.g}주에 한 번 할인했고, 그때 ${won(j.t || 0)}까지 내렸어요. ${per}하는 동안 ${j.e}차례예요.${D.bt ? ` 할인이 이렇게 잦은 물건은 지난 기록에서 ${D.bt.n}번 가운데 ${D.bt.ok}번이 두 달 안에 할인 값까지 내렸어요.` : ''} 급하면 하나만 사세요.`,
    else: `${m} 평소 값 ${u}보다는 싸요. 하지만 ${v.alt?.m}에서는 평소 ${won(v.alt?.p || 0)}이라 이 값이 더 비싸요. 필요한 만큼만 사세요.`,
    same: `${m} 평소 값 ${u}보다는 싸요. 하지만 ${v.alt?.m}에서 평소 ${won(v.alt?.p || 0)}이라 많이 사 둘 만큼 싼 값은 아니에요.`,
    held: '지난 기록에서 값이 이쯤일 때 기다리면 반년 안에 8% 넘게 더 싸진 때가 많았어요. 다만 할인이 잦지 않아 몇 달이 걸리기도 해요. 급하면 쓸 만큼만 사세요.',
    stay: `지난 기록에서 값이 이쯤일 때 반년까지 기다린 ${v.h?.n}번 가운데 ${v.h?.ok}번만 8% 넘게 싸졌어요. 기다려도 아낄 때가 드무니 필요한 만큼만 사세요.`,
    near: `${m} 평소 값은 ${u}이고, 평균 ${j.g}주에 한 번 할인해 ${won(j.t || 0)}까지 내렸어요. 이 값은 그때와 거의 같아서 더 기다릴 까닭이 없어요. 필요한 만큼만 사세요.`,
    bit: `${m} 평소 값은 ${u}이에요. 조금 비싸지만 할인이 잦지 않으니 필요한 만큼만 사세요.`,
    rose: `${per}하는 동안 이보다 쌌던 때가 있지만 모두 예전이에요. 요즘은 ${u}이 평소 값이라 기다려도 예전 값으로 돌아온다고 보기 어려워요.`,
    fresh: `${m}에서 더 싸질 때도 있지만 오래 두기 어려운 물건이에요. 기다리지 말고 먹을 만큼만 사세요.`,
    seldom: `${j.r > QUIET ? `${m}에서 마지막으로 할인한 지 ${Math.round(j.r / 4.345)}개월이 지났어요.` : `${m}에서 할인은 평균 ${j.g}주에 한 번뿐이에요.`} 언제 또 내릴지 알기 어려우니 필요한 만큼만 사세요.`,
    once: `${per}하는 동안 ${m}에서 할인은 한 차례뿐이었어요. 필요한 만큼만 사세요.`,
    flat: `${per}하는 동안 ${m}에서는 거의 같은 값이었어요. 미리 사 둬도 아끼는 돈이 없어요.`,
  }[v.why] || `${m}에서 값이 오르내린 적은 있지만 요즘은 ${u}이 평소 값이에요. 되풀이되는 할인은 없었어요.`;
}

const holds = p => { let v = p.find(Boolean); return p.map(x => (v = x || v)); };
const span = j => { const v = j.p.filter(Boolean), lo = Math.min(...v), hi = Math.max(...v), pad = Math.max((hi - lo) * .16, hi * .07); return [lo - pad, hi + pad]; };
/** 값 하나의 세로 자리(%). 위아래에 이름표 놓을 자리를 남긴다 */
const yOf = (j, v) => { const [a, b] = span(j); return Math.max(3, Math.min(97, 16 + (b - v) / (b - a) * 62)); };
/** 가격이 지나온 길. 내 가격 선 아래로 내려간 골짜기만 노랗게 채운다 */
export function chart(D, g, mart, P, upto = D.days.length, mark = -1) {
  const j = g.m[mart], raw = j.p.slice(0, upto), p = holds(raw), n = p.length, x = i => i / n * 100, y = v => yOf(j, v), w = 28 / n;
  let d = `M0 ${y(p[0]).toFixed(1)}`;
  for (let i = 1; i < n; i++) if (p[i] !== p[i - 1]) { const b = x(i), a = y(p[i - 1]).toFixed(1), c = y(p[i]).toFixed(1); d += `L${(b - w).toFixed(2)} ${a}C${b.toFixed(2)} ${a} ${b.toFixed(2)} ${c} ${(b + w).toFixed(2)} ${c}`; }
  d += `L100 ${y(p[n - 1]).toFixed(1)}`;
  const from = mark < 0 ? 0 : mark + 1, seen = raw.slice(from).filter(Boolean), lo = Math.min(...seen), li = raw.indexOf(lo, from), flat = new Set(raw.filter(Boolean)).size === 1, at = Math.max(11, Math.min(89, x(li + .5)));
  const said = i => `${day(D.days[i])} ${raw[i] ? won(raw[i]) : '조사 없음'}`;
  return `<div class="chart" style="--y:${yOf(j, P || j.u).toFixed(1)}%;--now:${mark < 0 ? 0 : x(mark + 1).toFixed(1)}%"${mark < 0 ? '' : ' data-after'}><div class="plot">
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

/** 기저귀는 단계가 다르면 대신 살 수 없다 */
const step = n => (n.match(/\d단계|신생아/) || [''])[0];
// ===== AI가 말한 가성비, 이 값이면 맞나 =====
const wet = v => v === 'G' || v === 'ML' ? 'w' : v;
const maker = g => g.n.split(' ')[0];
/** 쓰임이 달라 값만으로 비교할 수 없는 갈래. 락토프리 우유는 락토프리끼리, 다크 초콜릿은 다크끼리 */
const SORT = { 우유: [/소화|락토/, /저지방|무지방/, /산양/], 초콜릿: [/다크|카카오/], 라면: [/신라면|열라면|틈새|매운/], 컵밥: [/국밥/], 즉석밥: [/현미|잡곡/] };
const sort = g => (SORT[g.c] || []).findIndex(r => r.test(g.n));
/** 같은 마트, 같은 종류와 갈래, 용량 차이가 두 배 안인 다른 회사 제품. i번째 조사 값, 없으면 마지막 값으로 같은 양의 값이 싼 순서 */
function rivals(D, g, mart, i) {
  return D.goods.filter(o => o.id !== g.id && o.c === g.c && wet(o.v) === wet(g.v) && o.q && o.m[mart] && o.ai?.line !== g.ai.line && maker(o) !== maker(g) && sort(o) === sort(g) && step(o.n) === step(g.n) && o.q < g.q * 2 && o.q > g.q / 2)
    .map(o => { const p = i == null ? o.m[mart].l : o.m[mart].p[i]; return { g: o, p, per: p / o.q }; }).filter(o => o.p).sort((a, b) => a.per - b.per);
}
const NEAR = 1.1, MIN = 2; // 10% 안은 비슷하다고 본다. 비교할 제품이 둘은 있어야 횟수에 넣는다
/** AI가 가성비가 좋다고 한 물건이 이 값이면 같은 양으로 따져 어디쯤인지. lv: best 가장 쌈 / near 비슷함 / more 더 싼 것이 있음. lim원까지는 가장 싸다 */
export function worth(D, g, mart, P) {
  if (!g.ai?.v || !g.q || !P) return null;
  const r = rivals(D, g, mart); if (!r.length) return null;
  const per = P / g.q, rank = 1 + r.filter(o => o.per < per).length;
  return { lv: rank === 1 ? 'best' : per <= r[0].per * NEAR ? 'near' : 'more', ok: rank === 1, rank, of: r.length + 1, d: r[0].g.m[mart].d, lim: Math.floor(r[0].per * g.q + 1e-6), over: per / r[0].per - 1, foe: r[0], solo: r.length < MIN, mix: r[0].g.v !== g.v };
}
/** 지난 조사에서 가장 쌌던 횟수. 비교할 물건이 둘 넘게 함께 조사된 날만 센다 */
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
/** 물건마다 마트별로 같은 양의 값이 어디쯤인지 */
export function auditList(D, to) {
  const { a } = audit(D), part = x => { const n = x.at.filter(y => y.w.ok).length; return !n ? 0 : n < x.at.length ? 2 : 1; }; // 마트마다 답이 갈리는 것부터
  const tag = { best: ['on', icon('ok'), ''], near: ['mid', '', '<span aria-hidden="true"> 비슷</span>'], more: ['', '', ''] };
  return `<ul class="aud">${[...a].sort((x, y) => part(y) - part(x) || y.g.ai.v.length - x.g.ai.v.length).map(({ g, at }) => `<li><a href="${to(g, (at.find(x => x.w.ok) || at[0]).m)}">${pic(g)}<span><b>${esc(g.n)}</b><small>${esc(g.z)}</small></span></a><p class="src">${g.ai.v.map(v => `<a href="${Q(v[2])}">${esc(v[0])}</a>`).join('')}</p><p>${at.map(x => { const [c, i, t] = tag[x.w.lv]; return `<a class="${c}" href="${to(g, x.m)}">${i}${x.m}${t}<span class="sr"> ${verdictOf(x.w)}</span></a>`; }).join('')}</p></li>`).join('')}</ul>`;
}
const pct = x => x < .01 ? '1% 미만' : `${Math.round(x * 100)}%`;
/** 가성비를 비교한 결과 한 줄 */
export const limText = w => `${w.ok ? w.solo ? `같은 양이면 ${esc(w.foe.g.n)}보다 <b>싸요</b>` : `같은 양이면 비교한 ${w.of}개 중 <b>가장 싸요</b>` : `같은 양이면 ${esc(w.foe.g.n)}보다 <b>${pct(w.over)}</b> 비싸요`}<small>${w.solo ? '비교할 제품이 하나뿐이에요. ' : ''}${w.mix ? '1g을 1mL로 보고 비교했어요. ' : ''}${md(w.d)} 조사 값</small>`;

// ===== 자세히: 마트 비교, 가격 흐름, AI 답변 =====
/** AI에게 물은 말에 쓰는 종류 이름 */
const TOPIC = [[/콜라|사이다|주스/, '음료'], [/이온음료/, '스포츠 음료'], [/에너지음료/, '에너지 드링크'], [/비타민음료/, '피로회복 음료'], [/단백질음료/, '식사 대용 음료'], [/과자|초코파이|에너지바/, '과자'], [/너겟|핫도그|돈가스|만두/, '냉동식품'], [/덮밥|컵밥|국\.탕/, '간편식'], [/컵라면/, '라면'], [/빙과/, '아이스크림'], [/기저귀/, '기저귀'], [/김치/, '김치'], [/혼합조미료/, '조미료'], [/쌈장/, '소스'], [/살균소독/, '곰팡이 제거제'], [/세탁세제/, '세탁세제'], [/청소용/, '청소 세제']];
export const topic = g => (TOPIC.find(x => x[0].test(g.c)) || [0, g.c])[1];
export function aiHtml(D, g, mart, P) {
  if (!g.ai) return `<p class="empty">AI에게 물었을 때 아직 안 나온 물건이에요</p>`;
  const a = g.ai, n = a.m.length, all = D.ais.length, w = worth(D, g, mart, P);
  return `<p class="qq">AI에게 ${eul(topic(g))} 추천해 달라고 했더니</p><ul class="who">${D.ais.map(x => a.m.includes(x) ? `<li class="on">${icon('ok')}${esc(x)}</li>` : `<li>${esc(x)}<span class="sr"> 답에는 없음</span></li>`).join('')}</ul>
<p class="so">${n === all ? `${all}곳 모두` : `${all}곳 중 <b>${n}곳</b>이`} ${esc(eul(called(g)))} 답했어요</p>${a.v ? `<div class="val"><p>${esc(ga(a.v[0][0]))} “가성비”라고 했어요</p>${w ? `<p>${limText(w)}</p>` : ''}</div>` : ''}
<p class="more1"><a href="${Q(a.q[0][0])}">GenRank에서 답 보기 (${md(D.week)} 주)${icon('go')}</a>${a.b ? `<a href="${E(a.b[0])}">GenRank에서 ‘${esc(a.b[1])}’ 보기${icon('go')}</a>` : ''}</p>`;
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
// ===== 달라진 AI 답 =====
/** 지난주에는 없다가 이번 주 AI 답에 나온 물건과, 이번 주에 빠진 물건 */
export function moved(D) {
  const all = a => a.map(([id]) => D.goods.find(g => g.id === id)).filter(Boolean).slice(0, 18).map(g => { const x = best(D, g); return { g, m: x.m, p: x.v.P }; });
  return { up: all(D.moved.new), gone: all(D.moved.gone) };
}

// ===== 친구와 비교 =====
/** 주소에 담는 값: m마트 p가격표 값 x받는 개수(1+1이면 2, 할인 스티커가 붙은 낱개면 1) t본 날(직접 보지 않은 조사 값이면 s조사한 날). 뒤에 f를 붙이면 상대가 먼저 보낸 값 */
const part = (D, x) => `${mi(D, x.m)}p${x.p}${x.k > 1 ? `x${x.k}` : x.y ? 'x1' : ''}${x.t ? `${x.s ? 's' : 't'}${x.t}` : ''}`;
export const pack = (D, me, fr, pet) => `#m${part(D, me)}${fr ? `f${part(D, fr)}` : ''}${pet ? packDog(pet) : ''}`;
/** 내 개: f 털 색 번호, n 이름. 이름은 글자마다 네 자리로 바꿔 적어, 대화창에서도 주소가 끊기지 않는다 */
export const FUR = [['황삽사리', '#E8A23A'], ['청삽사리', '#566880'], ['백삽사리', '#F9F2E6'], ['고동삽사리', '#855538'], ['딸기우유', '#FFBCCD']];
export const petName = t => String(t || '').replace(/[^가-힣a-zA-Z0-9]/g, '').slice(0, 6) || '덥수';
export const packDog = p => `d${p.f}${[...petName(p.n)].map(c => c.charCodeAt(0).toString(36).padStart(4, '0')).join('')}`;
const DOG = /d([0-4])((?:[0-9a-z]{4}){1,6})$/;
export function readDog(h) {
  const x = h.match(DOG), n = x && x[2].match(/.{4}/g).map(c => String.fromCharCode(parseInt(c, 36))).join('');
  return x && petName(n) === n ? { f: +x[1], n } : null;
}
export function unpack(D, h) {
  const x = h.replace(DOG, '').match(/^#(?:g(\d+))?m(\d)(?:p(\d{1,7})(?:x([123]))?(?:([ts])(\d{4}))?(?:f(\d)p(\d{1,7})(?:x([123]))?(?:([ts])(\d{4}))?)?)?$/);
  if (!x || !D.marts[x[2]]) return null;
  const v = i => x[i + 1] && +x[i + 1] && D.marts[x[i]] ? { m: D.marts[x[i]][0], p: +x[i + 1], k: +(x[i + 2] || 1), t: x[i + 4] || '', ...(x[i + 3] === 's' ? { s: 1 } : {}), ...(x[i + 2] === '1' ? { y: 1 } : {}) } : null;
  return { g: x[1], m: D.marts[x[2]][0], one: v(2), two: v(7) };
}
const seenOn = x => `${+x.t.slice(0, 2)}월 ${+x.t.slice(2)}일`;
export const each = x => Math.round(x.p * (x.k > 1 ? (x.k - 1) / x.k : 1));
const DEAL = { 1: '', 2: '1+1', 3: '2+1' };
const cash = x => x.p * Math.max(1, (x.k || 1) - 1);
/** 행사면 조건과 실제로 내는 돈. 보내는 말과 목록에도 똑같이 적는다 */
export const dealText = x => x.k > 1 ? `${DEAL[x.k]}, ${x.k}개에 ${won(cash(x))}` : '';
/** 값 넣기. 마트, 행사, 값 셋만 묻는다. k가 's'면 할인 스티커가 붙은 낱개. sale이 아니면 할인은 묻지 않는다(친구와 비교할 때) */
export const askForm = (D, g, m, k, p, go, sale) => `<form class="ask"><div class="ms">${D.marts.filter(x => g.m[x[0]]).map(x => `<button type="button" data-fm="${x[0]}" aria-pressed="${x[0] === m}">${x[0]}</button>`).join('')}</div>${deal('fd', k, sale)}<label class="inp"><input id="fprice" inputmode="numeric" autocomplete="off" aria-label="본 값" placeholder="0" value="${p ? p.toLocaleString('ko-KR') : ''}"><em>원</em></label><p id="oops" role="alert" hidden></p><button type="submit" class="go">${go}</button></form>`;
/** 친구가 보낸 링크를 연 화면. 친구 값과 물음 하나만 있다 */
export const duoAsk = (D, g, fr, m, k, pet) => `<section class="fr"><i id="pal" aria-hidden="true"></i><p>${fr.s ? `친구네 ${esc(ga(pet.n))} 물고 왔어요<small>${martName(D, fr.m)} ${seenOn(fr)} 값</small>` : `친구네 ${esc(ga(pet.n))} ${martName(D, fr.m)}에서 물고 왔어요`}</p><h2>${fr.k > 1 ? '하나에 ' : ''}${won(each(fr))}</h2>${dealText(fr) ? `<p>${dealText(fr)}</p>` : ''}</section><section class="fa"><h2>거기는 얼마예요?</h2>${askForm(D, g, m, k, 0, '어디가 싼지 보기')}</section>`;
export const deal = (k, on = 1, sale = false) => `<div class="deal" role="group" aria-label="행사">${[[1, '낱개'], ...(sale ? [['s', '할인']] : []), [2, '1+1'], [3, '2+1']].map(([v, t]) => `<button type="button" data-${k}="${v}" aria-pressed="${String(v) === String(on)}">${t}</button>`).join('')}</div>`;
/** 비교한 결과 */
export function duoDone(D, g, fr, me, pet, my) {
  const d = each(me) - each(fr), cell = (id, who, x, win) => `<div${win ? ' class="win"' : ''}><i id="${id}" data-act="${win ? 'dance' : d ? 'tilt' : 'hold'}" aria-hidden="true"></i><small>${esc(who)}, ${x.m}</small><b>${won(each(x))}</b>${dealText(x) || x.s ? `<small>${dealText(x) || `${seenOn(x)} 값`}</small>` : ''}</div>`;
  return `<section class="done" data-k="${!d ? 'need' : d > 0 ? 'wait' : 'stock'}"><h2 aria-live="polite">${!d ? '똑같아요' : d > 0 ? '친구 쪽이 싸요' : '여기가 싸요'}</h2><p>${!d ? '두 곳 값이 같아요' : `하나에 ${won(Math.abs(d))} 차이예요`}</p><div class="vs">${cell('pal', `친구네 ${pet.n}`, fr, d > 0)}${cell('mine', `우리 ${my.n}`, me, d < 0)}</div>
<div class="bt"><button type="button" class="go" data-reply>친구에게 답장하기</button><button type="button" class="lnk" data-solo>이 물건 자세히 보기</button></div></section>`;
}
/** 이름의 낱말이 모두 들어 있으면 찾은 것으로 본다. 용량까지 함께 찾는다 */
export const match = (g, w) => { const t = `${g.n}${g.z}${g.c}`.replace(/\s/g, '').toLowerCase(); return w.toLowerCase().split(/\s+/).filter(Boolean).every(x => t.includes(x)); };

/** 같은 물건의 마트별 값. 마지막 조사 값이 싼 순서 */
export function marts(D, g, mart) {
  const a = D.marts.filter(([k]) => g.m[k]).map(([k, n]) => ({ k, n, p: g.m[k].l, d: g.m[k].d })).sort((x, y) => x.p - y.p || (y.k === mart) - (x.k === mart) || (x.d < y.d ? 1 : -1));
  return `${race(a, x => `button type="button" data-m="${x.k}"${x.k === mart ? ' aria-current="true"' : ''}`)}`;
}
/** 가로 막대. 길이는 0원부터 잰다 */
const race = (a, tag) => { const hi = Math.max(...a.map(x => x.p)), lo = Math.min(...a.map(x => x.p)); return `<ul class="race">${a.map(x => `<li><${tag(x)}><b>${x.n}${x.d ? `<small>${md(x.d)}</small>` : ''}</b><span class="bar${x.p === lo ? ' best' : ''}" style="--w:${(x.p / hi * 100).toFixed(1)}%"></span><strong>${won(x.p)}</strong></${tag(x).split(' ')[0]}></li>`).join('')}</ul>`; };

/** 상품 페이지와 질문 페이지 주소 */
export const gUrl = (D, up, g, m) => `${up}g/${g.id}.html#m${mi(D, m)}`;
export const mi = (D, mart) => D.marts.findIndex(m => m[0] === mart);
/** GenRank가 AI에게 한 질문. 싼 물건이 많은 순서 */
export function questionList(D, up) {
  const a = D.qs.map(q => { const g = q.i.map(x => D.goods.find(o => o.id === x[0])).filter(x => x?.ai), t = tally(D, g); return { q, g: g[0], n: t.now.length, all: t.all }; }).filter(x => x.g).sort((x, y) => y.n - x.n || y.all - x.all);
  return more(a.map(x => `<li><a href="${up}q/${x.q.s}.html">${pic(x.g)}<span><b>${esc(x.q.t)}</b><small>${x.n ? `평소보다 싼 것 ${x.n}개` : `물건 ${x.all}개`}</small></span>${icon('go')}</a><a class="gr" href="${Q(x.q.s)}">GenRank 답 보기</a></li>`), 5, `질문 ${a.length}개 모두 보기`);
}

/** 장보기 목록 한 줄. 마트에서 가격표와 비교할 기준만 적는다 */
export function noteRow(D, x, sent, to) {
  const g = D.goods.find(o => o.id === x.g), j = g.m[x.m], d = Math.abs(j.l - x.p);
  const rule = j.t && !short(g) ? `<mark>${won(j.t)}</mark>이면 사세요` : `평소 <mark>${won(j.u)}</mark>`;
  return `<li${x.ok ? ' class="done"' : ''}><a href="${to(g, x.m)}${x.s && !sent ? 'my' : ''}">${pic(g)}<span><b>${esc(g.n)}</b><small>${esc(g.z)} ${martName(D, x.m)}</small><em>${rule}</em>${x.s ? `<em class="seen">내가 본 값 ${won(x.s)}${x.k > 1 ? ` (${dealText({ p: x.q, k: x.k })})` : ''}</em>` : ''}${x.p && x.d < j.d && d ? `<em class="mv ${j.l < x.p ? 'dn' : 'up'}">${md(j.d)} 조사에서 ${won(d)} ${j.l < x.p ? '내렸어요' : '올랐어요'}</em>` : ''}</span></a>${sent ? '' : `<button type="button" class="del" data-del="${g.id}" data-m="${x.m}" aria-label="${esc(g.n)} 목록에서 빼기">${icon('x')}</button><button type="button" class="chk" data-ok="${g.id}" data-m="${x.m}" aria-pressed="${!!x.ok}" aria-label="${esc(g.n)} 샀음">${icon('ok')}</button>`}</li>`;
}
/** 목록을 한 마트에서 모두 산다면. 모든 물건이 조사된 마트만 비교한다 */
export function oneStop(D, list) {
  const ids = [...new Set(list.filter(x => !x.ok).map(x => x.g))].map(id => D.goods.find(g => g.id === id));
  const a = D.marts.filter(([k]) => ids.every(g => g.m[k])).map(([k, n]) => ({ n, p: ids.reduce((s, g) => s + g.m[k].l, 0) })).sort((x, y) => x.p - y.p);
  return ids.length > 1 && a.length > 1 ? `<section class="sec"><h2>한 곳에서 다 산다면</h2>${race(a, () => 'div class="rw"')}</section>` : '';
}
/** 종류 그림 */
export function kinds(D) {
  const n = {}; for (const g of D.goods) n[kind(g.c)] = (n[kind(g.c)] || 0) + 1;
  return `<ul class="kinds">${KIND.filter(k => n[k[0]]).map(k => `<li><button type="button" data-kind="${k[0]}"><img src="${picUrl('goods/' + k[0])}" width="300" height="300" alt="" loading="lazy">${k[1]}</button></li>`).join('')}</ul>`;
}
/** 찾은 물건. AI 답에 나온 것이 먼저, 값은 가장 싼 마트 */
export function found(D, f, to, last) {
  const a = D.goods.filter(f).sort((x, y) => (y.ai?.m.length || 0) - (x.ai?.m.length || 0) || (y.ai?.a || 0) - (x.ai?.a || 0));
  return a.length ? `<ul class="rows">${a.slice(0, 80).map(g => { const m = g.m[last] ? last : Object.keys(g.m).sort((x, y) => g.m[x].l - g.m[y].l || (g.m[x].d < g.m[y].d ? 1 : -1))[0]; return `<li><a href="${to(g, m)}">${pic(g)}<span><b>${esc(g.n)}</b><small>${esc(g.z)}${g.ai ? `, AI ${g.ai.m.length}곳 추천` : ''}</small></span><strong>${won(g.m[m].l)}<small>${m}</small></strong></a></li>`; }).join('')}</ul>` : '<p class="empty" data-lost>아직 값을 모으지 않는 물건이에요<br>우유, 라면처럼 짧게 적어 보세요</p>';
}
