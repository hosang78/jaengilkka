// 말 한마디에서 물건, 본 값, 행사, 마트를 알아듣는다. "덥수야, 신라면 이마트에서 4,380원인데 사도 돼?"
// 받아쓰기는 브라우저가 하고, 여기서는 받아쓴 글자만 읽는다. 서버도 AI도 부르지 않는다

const NUM = { 영: 0, 공: 0, 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 륙: 6, 칠: 7, 팔: 8, 구: 9 }, UNIT = { 십: 10, 백: 100, 천: 1000 }, HAN = '영공일이삼사오육륙칠팔구십백천만';
/** "만 육천구백", "1만 6천 690", "16,690"을 수로 */
export function number(s) {
  let all = 0, part = 0, n = null;
  for (const t of s.replace(/[,\s]/g, '').match(/\d+|[가-힣]/g) || []) {
    if (/\d/.test(t)) n = +t;
    else if (t in NUM) n = (n ?? 0) * 10 + NUM[t];
    else if (t in UNIT) { part += (n ?? 1) * UNIT[t]; n = null; }
    else if (t === '만') { all += ((part + (n ?? 0)) || 1) * 1e4; part = 0; n = null; }
    else return 0;
  }
  return all + part + (n ?? 0);
}

// ===== 마트와 행사 =====
const MART = [[/이\s*마트(?!\s*(?:24|이십사))/i, '이마트'], [/롯데\s*[슈수]퍼(?:\s*마켓)?/, '롯데슈퍼'], [/(?:gs|지\s*에스|쥐\s*에스)\s*(?:더\s*)?(?:프레[시쉬]|후레[시쉬]|[슈수]퍼)|(?:gs|지에스|쥐에스)(?!\s*(?:25|이십오|\w|칼텍스))/i, 'GS더프레시'], [/농협(?:\s*하나로)?(?:\s*마트)?|하나로\s*마트/, '농협'], [/현대\s*백화점/, '현대백화점']];
// 가격 조사에 없는 곳. 알아는 듣고, 다른 마트 기록과 맞춰 본다고 말해 준다
const AWAY = /홈\s*플러스|트레이더스|코스트코|쿠팡|다이소|편의점|롯데\s*마트|이마트\s*24|gs\s*25|세븐\s*일레븐|노브랜드|마켓\s*컬리|컬리|씨유/i;
const PLUS = '\\s*(?:\\+|플러스|쁠러스|쁠|플|더하기)\\s*', ONE = '(?:1|일|원|하나|한\\s*개)';
const DEAL = [[new RegExp(`(?:2|이|투|둘|두\\s*개)${PLUS}${ONE}|두\\s*개\\s*사면\\s*${ONE}`), 3], [new RegExp(`${ONE}${PLUS}${ONE}|하나\\s*사면\\s*하나`), 2]];

// ===== 말버릇 =====
/** 물건 이름이 아닌 말. 물건 이름에 들어 있는 말이면 지우지 않는다 */
const TALK = /^(?:지금|오늘|이번|이번주|주말|이거|요거|저거|그거|이게|요게|여기|거기|이|그|저|좀|더|또|나|내|우리|한번|매장.*|마트.*|행사.*|세일.*|할인.*|특가.*|반값.*|딱지.*|스티커.*|붙.*|가격.*|값.*|짜리.*|인데.*|이야|이에요|예요|하는데|한다는.*|있는데|있어|있나|하나.*|한개|한봉지?|한통|얼마.*|언제.*|사도.*|사두.*|사면.*|사야.*|사줘.*|사요?|살.*|말까.*|돼.*|되.*|될.*|된.*|괜찮.*|어때.*|어떤.*|싸.*|싼.*|비싸.*|비싼.*|맞아.*|알려.*|찾아.*|물어.*|가져.*|갖다.*|기다.*|쟁.*|추천.*|봐.*|봤.*|보여.*|줘|주세요|해줘|싶.*|에서|에|요|야)$/;
const SAME = { 휴지: '화장지', 두루마리: '화장지', 두루마리휴지: '화장지', 롤휴지: '화장지', 갑티슈: '미용티슈', 각티슈: '미용티슈', 곽티슈: '미용티슈', 달걀: '계란', 물: '생수', 이공팔공: '2080', 이영팔영: '2080', 비타오백: '비타500', 여명팔공팔: '여명808', 쓰리엠: '3m', 씨제이: 'cj', 음료수: '음료', 즉석밥: '즉석밥', 유연제: '섬유유연제', 요구르트: '발효유', 맥주: '맥주', 참치: '참치', 돈까스: '돈가스', 돈가스: '돈가스' };
const flat = s => s.toLowerCase().replace(/타올/g, '타월').replace(/케[챱찹첩]/g, '케첩').replace(/프레쉬|후레[시쉬]/g, '프레시').replace(/돈[까카]츠|돈까스/g, '돈가스').replace(/후로랄/g, '플로랄').replace(/(?<!\d)\.|\.(?!\d)|[()'’"“”·&!?~]/g, ' ');
const units = s => s.replace(/(\d+(?:\.\d+)?|[일이삼사오육칠팔구십백천]+)\s*(리터|엘|미리(?:리터)?|밀리(?:리터)?|그램|킬로(?:그램)?|키로)/g, (_, n, u) => ` ${/\d/.test(n) ? n : number(n)}${{ 리: 'l', 엘: 'l', 미: 'ml', 밀: 'ml', 그: 'g', 킬: 'kg', 키: 'kg' }[u[0]]} `);

// ===== 잘못 받아쓴 이름도 찾기: 자모로 풀어 몇 자나 다른지 센다 =====
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const jamo = s => [...s].map(c => { const k = c.charCodeAt(0) - 0xAC00; return k < 0 || k > 11171 ? c : CHO[k / 588 | 0].replace(/[ㅇ]/, '') + JUNG[(k % 588) / 28 | 0].replace('ㅔ', 'ㅐ') + (k % 28 ? String.fromCharCode(0x11A7 + k % 28) : ''); }).join('');
function apart(a, b, lim) {
  if (Math.abs(a.length - b.length) > lim) return lim + 1;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; }
  return p[b.length];
}
const common = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) for (let j = i + m + 1; j <= a.length && b.includes(a.slice(i, j)); j++) m = j - i; return m; };

const books = new WeakMap(), SIZE = /^\d+(?:\.\d+)?(?:l|ml|g|kg|단계|개입?|입|매|롤|팩|봉|캔|병)$/;
/** 물건마다 찾을 때 쓰는 이름. 한 번만 만든다 */
function book(D) {
  if (books.has(D)) return books.get(D);
  const cut = s => s.split(/\s+/).filter(Boolean);
  const items = D.goods.map(g => { const n = flat(g.n), c = flat(g.c).trim(), line = g.ai ? flat(g.ai.line) : ''; return { g, n: n.replace(/\s/g, ''), c, t: `${n} ${flat(g.z)} ${c} ${line}`.replace(/\s/g, ''), head: cut(n)[0], words: [...new Set([...cut(n), ...cut(line), ...cut(c), n.replace(/\s/g, '')].filter(w => w.length > 1))] }; });
  // 회사 이름: 여러 물건 앞에 붙고, 그 자체로는 물건 이름이 아닌 말. "농심 신라면"처럼 덧붙여 말해도 신라면을 찾게 한다
  const tails = {}; for (const x of items) (tails[x.head] ??= new Set()).add(x.n.slice(x.head.length));
  const b = { items, all: items.map(x => x.t).join('|'), nums: new Set(items.flatMap(x => x.t.match(/\d+/g) || [])), kinds: new Set(items.flatMap(x => [x.c, x.c.split(' ')[0]])), brands: new Set(Object.entries(tails).filter(([w, t]) => t.size > 1 && !t.has('') && w.length > 1).map(x => x[0])), sound: new Map() };
  books.set(D, b); return b;
}
const jam = (b, w) => { if (!b.sound.has(w)) b.sound.set(w, jamo(w)); return b.sound.get(w); };
/** 낱말 하나가 이 물건 이름에 얼마나 들어맞는지. 0부터 1까지 */
function near(b, x, w) {
  if (w.length === 1) return x.c.split(' ')[0] === w || (!b.kinds.has(w) && new RegExp(`(^|\\s)${w}(\\s|$)`).test(flat(x.g.n))) ? 1 : 0; // 쌀, 무처럼 한 글자는 종류로 찾는다
  if (x.t.includes(w)) return 1;
  const k = common(w, x.t); let s = k > 1 && k / w.length >= .5 ? k / w.length * .9 : 0;
  return Math.max(s, like(b, x, w));
}
/** 이름의 낱말 하나와 같거나, 받아쓰다 조금 틀린 만큼만 다르면 0보다 크다 */
function like(b, x, w) {
  if (x.words.includes(w)) return 1; const a = jam(b, w), lim = Math.floor(a.length / 4); let s = 0;
  for (const y of x.words) if (Math.min(w.length, y.length) > 2 || w.length === y.length) { const d = apart(a, jam(b, y), lim); if (d <= lim) s = Math.max(s, 1 - d / a.length * .9); }
  return s;
}
/** 화면에 보일 말. 잘못 받아쓴 이름("접수야", "더 수야")은 부르려던 이름으로 고치고, 받아쓰기가 빼먹는 물음표를 붙인다 */
function shown(said, w, at, pet) {
  const t = said.replace(/사도 되$/, '사도 돼'), end = /(?:돼|되나요|돼요|될까|될까요|살까|어때|얼마야|얼마)$/.test(t) ? `${t}?` : t, names = [call(pet), '덥수야'];
  if (at < 0 || [...names, pet, '덥수'].includes(w[at])) return end;
  for (const n of at ? [1, 0] : [0]) {
    const heard = jamo(w.slice(at - n, at + 1).join('')), [d, name] = names.map(x => [apart(heard, jamo(x), 3), x]).sort((a, b) => a[0] - b[0])[0], i = end.indexOf(w[at]);
    if (d <= 3 && i >= 0) return `${n ? end.slice(0, end.indexOf(w[at - 1])) : end.slice(0, i)}${name}${end.slice(i + w[at].length)}`;
  }
  return end;
}
const call = w => w + ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? '아' : '야');
const family = g => `${g.ai?.line || g.n.split(' ')[0]}|${g.c}`;
const COUNT = { 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 열: 10, 열두: 12, 열두어: 12, 스무: 20, 서른: 30 };

/** 알아들은 것. show는 화면에 보일 말, goods는 맞을 것 같은 순서, pick은 하나로 정해졌을 때 그 물건, price는 가격표 값, k는 받는 개수(1+1이면 2), deal은 할인이라고 했는지, sure는 얼마나 들어맞는지 */
export function ask(D, said, pet = '덥수') {
  const b = book(D), out = { said: said.trim(), show: said.trim(), words: [], goods: [], pick: null, price: 0, k: 1, deal: /할인|세일|특가|반값|딱지|스티커/.test(said), mart: null, away: '', sure: 0, maybe: false };
  const known = x => x.length > 1 && b.all.includes(flat(x).replace(/\s/g, ''));
  let s = ` ${said.replace(/삼\s*분/g, '3분')} `;
  // 1. 부른 이름: "덥수야", "우리 호두야". 잘못 받아써도(덕수야, 접수야) 물건 이름에 없는 말이면 부른 것으로 본다
  const w0 = s.trim().split(/[\s,.!]+/).filter(Boolean), at = w0.slice(0, 4).findIndex((x, i) => (x === pet && i < 2) || (/.[야아]$/.test(x) && (x.startsWith(pet) || !known(x.slice(0, -1)))));
  out.show = shown(out.said, w0, at, pet);
  if (at >= 0) { const all = said.trim().replace(/삼\s*분/g, '3분').split(/\s+/), after = all.slice(at + 1); s = ` ${(after.some(x => known(x.replace(/[?!.,]/g, ''))) ? after : [...w0.slice(0, at), ...after]).join(' ')} `; }
  s = s.replace(/\S+\s*말고(?=\s)/g, ' '); // "우유 말고 두유"
  // 2. 마트와 행사
  const far = s.match(AWAY); if (far) { out.away = far[0].replace(/\s/g, ''); s = s.replace(new RegExp(`${far[0]}\\s*(?:에서|에)?`), ' '); }
  for (const [r, k] of MART) { const m = s.match(r); if (m && D.marts.some(x => x[0] === k)) { out.mart = k; s = s.replace(new RegExp(`${r.source}\\s*(?:에서|에)?`, 'i'), ' '); break; } }
  for (const [r, k] of DEAL) if (r.test(s)) { out.k = k; s = s.replace(r, ' '); break; }
  // 3. 본 값: "원"이 붙은 수가 먼저, 없으면 세 자리가 넘는 수
  s = units(s).replace(new RegExp(`(^|\\s)(${Object.keys(COUNT).join('|')})\\s*(개입?|봉지?|팩|롤|캔|병|입)`, 'g'), (_, a, n, u) => `${a}${COUNT[n]}${u[0] === '봉' ? '봉' : u}`);
  s = s.replace(new RegExp(`((?:[\\d,.\\s${HAN}])+)원(?:짜리|인데|이면|이야|이에요|에|이)?`), (m, a) => {
    const w = a.trim().split(/\s+/); let t = w.pop() || ''; while (w.length && /[만천백십]$/.test(w.at(-1))) t = w.pop() + t;
    const n = number(t); if (n < 50) return m; out.price = Math.min(n, 9999999); return ` ${w.join(' ')} `;
  });
  if (!out.price) s = s.replace(/(^|\s)(\d{1,3}(?:,\d{3})+|\d{3,6})(?=인데|이면|에|\s|$)(?:인데|이면|에)?/g, (m, a, n) => { const v = +n.replace(/,/g, ''); if (out.price || b.nums.has(n) || v < 100) return m; out.price = v; return a; });
  // 4. 남은 말 가운데 물건 이름. 어느 물건에도 없는 말은 버린다
  const each = out.price && Math.round(out.price * (out.k > 1 ? (out.k - 1) / out.k : 1)), fair = g => !each || Object.values(g.m).some(j => { const p = j.p.filter(Boolean); return each >= Math.min(...p) * .35 / out.k && each <= Math.max(...p) * 2.5; });
  const tail = /(?:이랑|하고|으로|인데|이야|을|를|은|는|이|가|도|만|요|야)$/, q = flat(s).replace(/(사도\s*(?:돼|되|될)|살까|어때).*$/, ' ').split(/[\s,]+/).filter(Boolean).map(x => SAME[x] || x)
    .map(x => { const z = x.replace(tail, ''); return known(x) || b.kinds.has(x) || !z || !(known(z) || b.kinds.has(z)) ? x : SAME[z] || z; }).filter(x => known(x) || b.kinds.has(x) || !TALK.test(x)).filter(x => !/^[\d,.]+$/.test(x) || b.nums.has(x));
  const size = q.filter(x => SIZE.test(x)), rest = q.filter(x => !SIZE.test(x)).flatMap(x => { const c = [...b.brands].find(y => x.startsWith(y) && x.length > y.length + 1 && !b.items.some(i => i.n === x) && known(x.slice(y.length))); return c ? [c, x.slice(c.length)] : x; });
  const best = new Map(rest.map(x => [x, Math.max(0, ...b.items.map(i => near(b, i, x)))])), heard = rest.filter(x => best.get(x) >= .6), brand = heard.filter(x => b.brands.has(x)), core = heard.filter(x => !b.brands.has(x)), main = core.length ? core : heard;
  out.words = q; if (!main.length) return out;
  // 5. 점수: 말한 낱말이 물건 이름에 들어 있는 만큼. 붙여 말한 것으로도 한 번 더 본다
  const whole = main.join(''), len = whole.length;
  let got = b.items.map(x => { const e = main.reduce((t, y) => t + near(b, x, y) * y.length, 0) / len; return { x, s: main.length > 1 ? Math.max(e, near(b, x, whole)) : e }; }).filter(o => o.s >= .62);
  if (core.length && brand.length) { const mine = got.filter(o => brand.some(y => o.x.t.includes(y))); if (mine.length && main.every(y => b.kinds.has(y) || [...b.kinds].some(k => k.includes(y)))) got = mine; }
  if (got.some(o => fair(o.x.g))) got = got.filter(o => fair(o.x.g)); // 본 값을 말했으면 그 값과 터무니없이 먼 물건은 뺀다
  if (!got.length) return out;
  const top = out.sure = Math.max(...got.map(o => o.s)), kind = [...b.kinds].some(k => k === whole || k.includes(whole));
  const fit = ({ n }) => Math.min(1, main.reduce((a, y) => a + (n.includes(y) ? y.length : common(y, n) * .8), 0) / n.length);
  const rank = o => { const { g, c, t } = o.x, hit = fit(o.x); return hit + (whole.includes(c) || c.includes(whole) ? .3 : 0) + (brand.some(y => t.includes(y)) ? .35 : 0) + (size.length ? size.filter(y => t.includes(y)).length / size.length * .6 - .1 : 0) + (g.ai ? .35 + g.ai.m.length / 20 : 0); };
  const list = got.filter(o => o.s >= top - .08).map(o => ({ x: o.x, g: o.x.g, r: rank(o) })).sort((a, z) => z.r - a.r || (z.g.ai?.a || 0) - (a.g.ai?.a || 0));
  out.goods = list.map(o => o.g);
  // 이름을 통째로 말했으면 바로 그 물건이다
  const full = q.filter(x => !SIZE.test(x)).join(''), same = list.filter(o => full.length > 3 && full.includes(o.x.n)).sort((a, z) => z.x.n.length - a.x.n.length)[0]; if (same) { out.pick = same.g; return out; }
  const first = list[0], other = list.find(o => family(o.g) !== family(first.g));
  // 이름의 한 조각만 맞으면(소고기 → 소고기미역국) 답하지 않고 되묻는다
  if (!main.every(y => y.length === 1 || first.x.c.includes(y) || like(b, first.x, y)) && fit(first.x) < .5) out.maybe = true;
  else if (!other || other.r < first.r * (kind && !brand.length ? .5 : .8)) out.pick = first.g;
  return out;
}

/** 여러 물건이 떠오를 때 고르게 할 것. 같은 이름은 하나만 */
export const options = (a, n = 6) => { const seen = new Set(); return a.filter(g => { const k = g.n + g.z; return !seen.has(k) && seen.add(k); }).slice(0, n); };
/** 어느 마트의 기록으로 답할지. 말한 곳이 먼저다. 본 값만 말했으면 마지막 조사 값이 그 값과 가장 가까운 곳(마지막에 고른 곳은 더 가깝게 친다), 값도 없으면 마지막에 고른 곳이나 가장 싼 곳. 같으면 더 새로 조사한 곳.
 *  할인이라고 했으면(deal) 같은 값 가운데 할인 스티커가 붙어 있던 곳, 값도 없으면 스티커가 붙어 있던 곳이나 평소 값이 가장 싼 곳 */
export function martFor(g, said, last, price = 0, deal = false) {
  const a = Object.keys(g.m), far = m => Math.abs(g.m[m].l / price - 1) - (m === last ? .1 : 0), late = (x, y) => (g.m[x].d === g.m[y].d ? 0 : g.m[x].d < g.m[y].d ? 1 : -1), off = m => +(deal && !!g.m[m].s?.[1]);
  if (said && g.m[said]) return said;
  if (price) return a.sort((x, y) => far(x) - far(y) || off(y) - off(x) || late(x, y))[0];
  if (last && g.m[last]) return last;
  return deal ? a.find(off) || a.sort((x, y) => g.m[x].u - g.m[y].u)[0] : a.sort((x, y) => g.m[x].l - g.m[y].l || late(x, y))[0];
}
