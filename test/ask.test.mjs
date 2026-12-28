import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ago, answer, deals, risen, howmuch, labelled, useDays, verdict, word, barks, act, each, apart, skin, tally, esc, feed, waits, moved, md, won } from '../web/core.js';
import { ask, number, martFor, options } from '../web/ask.js';
const D = useDays(JSON.parse(readFileSync('site/data.json', 'utf8'))), hear = (t, pet) => { const a = ask(D, t, pet); return { ...a, name: a.pick && `${a.pick.n} ${a.pick.z}` }; };
// 조사에서 빠진 물건이 생겨도 갱신이 멈추지 않게, 지금 있는 물건으로만 본다
const has = n => D.goods.some(g => `${g.n} ${g.z}`.startsWith(n));

test('말로 한 값을 수로 읽는다', () => {
  for (const [t, n] of [['만 육천구백', 16900], ['1만 6천 690', 16690], ['16,690', 16690], ['삼천삼백', 3300], ['이천', 2000], ['만', 10000], ['십이만 삼천', 123000], ['3천3백', 3300], ['삼삼공공', 3300]]) assert.equal(number(t), n, t);
});
test('부르는 말에서 물건을 알아듣는다', () => {
  for (const [t, n] of [['덥수야, 신라면 사도 돼?', '신라면 5개입'], ['접수야 콘프로스트 사도 되나요', '켈로그 콘푸로스트 600g'], ['우리 집 호두야 새우깡 사도 돼', '농심 새우깡 90g'], ['농심 신라면', '신라면 5개입'], ['신라면사도돼', '신라면 5개입'], ['신라면 큰사발', '농심 신라면 큰사발면 114g'], ['비비고 만두 사도 돼', '비비고 왕교자 1.12kg'], ['삼다수 이리터 여섯 개', '삼다수 2L*6개'], ['코디 휴지 살까 말까', '코디 순백 3겹 30롤'], ['우유 말고 삼육두유', '달콤한 삼육두유 B 16팩'], ['떡붕어싸만코', '빙그레 떡붕어 싸만코 150ml']]) if (has(n)) assert.equal(hear(t, '호두').name, n, t);
});
test('본 값, 1+1, 마트를 함께 말하면 모두 알아듣는다', () => {
  const a = hear('덥수야, 다우니 이마트에서 만 육천구백 원인데 사도 돼?'); assert.deepEqual([a.price, a.k, a.mart], [16900, 1, '이마트']); if (has('다우니')) assert.match(a.name, /^다우니/);
  const b = hear('도브 1+1에 14,900원인데 어때'); assert.deepEqual([b.price, b.k], [14900, 2]); if (has('도브')) assert.match(b.name, /^도브/);
  const c = hear('코카콜라 1.8리터 투플러스원 3,280원'); assert.deepEqual([c.price, c.k], [3280, 3]);
  assert.equal(hear('양조간장 501 9800원').price, 9800, '이름에 든 수는 값이 아니다'); assert.equal(hear('2080 치약 4950').price, 4950); assert.equal(hear('비타500 팔천원').price, 8000);
  assert.equal(hear('지에스 더 프레시 너구리').mart, 'GS더프레시'); assert.equal(hear('농협에서 도브').mart, '농협');
  const d = hear('홈플러스에서 맥심 모카골드 삼만 이천원'); assert.equal(d.away, '홈플러스'); assert.equal(d.mart, null, '조사에 없는 마트를 있는 것처럼 답하지 않는다');
});
test('할인이라고 하면 알아듣고, 그 말 때문에 물건을 놓치지 않는다', () => {
  for (const t of ['투게더 할인해서 8,000원인데 사도 돼?', '세일하는 투게더 팔천원', '투게더 특가 8000원', '할인 딱지 붙은 투게더 8,000원인데', '할인 스티커 붙은 투게더 8,000원인데', '투게더 할인한다는데 사도 돼?', '덥수야 투게더 반값이래']) { const a = hear(t); assert.ok(a.deal, t); if (has('투게더')) assert.match(a.name || '', /^투게더/, t); }
  for (const t of ['덥수야, 신라면 사도 돼?', '도브 1+1에 14,900원', '이마트에서 다우니 20,600원인데']) assert.ok(!hear(t).deal, t);
  for (const g of D.goods.filter(x => x.ai)) { const w = g.ai.line.split('·')[0], a = ask(D, `${w} 사도 돼?`), id = x => x.goods.map(y => y.id).join(); for (const t of [`${w} 할인하는데 사도 돼?`, `할인 딱지 붙은 ${w} 사도 돼?`, `할인 스티커 붙은 ${w} 사도 돼?`, `${w} 세일이라는데 사도 돼?`]) assert.equal(id(ask(D, t)), id(a), t); }
});
test('할인 스티커: 정말 싸면 한 번, 평소 값 그대로거나 더 비싸면 두 번 짖는다. 얼마인지 말하지 않으면 얼마부터 진짜인지 알려 준다', () => {
  for (const { g, m, A, t } of deals(D)) { const a = ask(D, `${m}에서 ${g.n} ${g.z} 할인해서 ${won(g.m[m].l)}인데 사도 돼?`); if (a.pick === g) assert.deepEqual([a.mart, a.price, a.deal, a.k], [m, g.m[m].l, true, 1], g.n); if (/same|up/.test(t)) assert.equal(A.n, 2, g.n); else if (!/^(go|wait)$/.test(A.v.kind)) assert.equal(A.n, 1, g.n); }
  for (const { g, m } of deals(D)) assert.equal(martFor(g, null, null, g.m[m].l, true), m, `${g.n}: 같은 값이면 스티커가 붙어 있던 곳`);
  for (const g of D.goods) { const m = martFor(g, null, null, 0, true), on = Object.keys(g.m).some(x => labelled(g.m[x])); assert.ok(on ? labelled(g.m[m]) : Object.values(g.m).every(x => x.u >= g.m[m].u), g.n); }
  for (const g of D.goods) for (const m in g.m) { const j = g.m[m], h = howmuch(g, m), p = +h.s.split('\n')[1].replace(/[^\d]/g, ''); assert.equal(h.n, 0); assert.ok(p <= j.u * .92 && p > j.u * .92 - 11, `${g.n} ${m} ${p}`); const a = answer(g, m, p, 1, true); assert.ok(a.t === 'real' || /odd|go|wait/.test(a.v.kind), `${g.n} ${m} ${p} ${a.w}`); }
});
test('이름을 잘못 받아써도 부른 이름으로 보인다', () => {
  for (const [t, x, pet] of [['접수야 신라면 사도 돼', '덥수야 신라면 사도 돼?'], ['더 수야 신라면 사도 되', '덥수야 신라면 사도 돼?'], ['덕수야, 신라면 4380원', '덥수야, 신라면 4380원'], ['덥수야 신라면', '덥수야 신라면'], ['우리 호두야 우유 살까', '우리 호두야 우유 살까?', '호두'], ['후두야 우유 살까', '호두야 우유 살까?', '호두'], ['복실아 우유', '복실아 우유'], ['신라면 사도 돼?', '신라면 사도 돼?']]) assert.equal(ask(D, t, pet).show, x);
});
test('여러 물건이 떠오르면 고르게 하고, 모르면 모른다고 한다', () => {
  for (const t of ['휴지', '콜라', '커피 사도 돼', '카누', '비비고', '우유']) { const a = hear(t); assert.ok(a.goods.length, t); if (options(a.goods).length > 1) assert.equal(a.pick, null, t); }
  if (has('비비고 소고기미역국')) { const a = hear('소고기 사도 돼'); assert.equal(a.pick, null); assert.ok(a.maybe, '이름 한 조각만 맞으면 되묻는다'); }
  assert.ok(hear('쌀').goods.every(g => /^쌀/.test(g.c)), '한 글자는 종류로만 찾는다');
  for (const t of ['아이폰 사도 돼', '이거 사도 돼', '덥수야', '', '원', '1+1']) { const a = hear(t); assert.equal(a.goods.length, 0, t); }
});
test('모든 물건은 제 이름으로 부르면 찾는다', () => {
  const bad = D.goods.filter(g => !ask(D, `${g.n} ${g.z} 사도 돼?`).goods.some(x => x.n === g.n)); assert.deepEqual(bad.map(g => g.n), []);
  const ai = D.goods.filter(g => g.ai && !ask(D, `덥수야, ${g.n} 사도 돼?`).goods.slice(0, 12).some(x => x.n === g.n)); assert.deepEqual(ai.map(g => g.n), []);
});
test('짖는 횟수는 큰 글자의 답과 늘 같은 뜻이다', () => {
  for (const g of D.goods) for (const m in g.m) for (const [P, k] of [[g.m[m].l, 1], [g.m[m].u, 1], [g.m[m].min, 1], [g.m[m].u * 1.2, 1], [each({ p: g.m[m].u, k: 2 }), 2]]) {
    const v = verdict(g, m, Math.round(P), k), n = barks(v), w = word(v); assert.equal(n === 1, /^(사 두세요|사세요|사도 돼요|(하나|\d개)만 사세요)$/.test(w), `${g.n} ${m} ${P} ${w} ${n}`); assert.equal(n === 2, /^(기다리세요|비싸요|급하면 .+만|.+ 싸요)$/.test(w), `${g.n} ${m} ${P} ${w} ${n}`);
    assert.equal(n === 2, /wait|bark|pull/.test(act(v)), '몸짓도 같은 뜻이다');
  }
});
test('마트를 말하지 않으면 본 값과 가장 가까운 기록으로 답한다', () => {
  const g = D.goods.filter(x => x.ai).sort((a, b) => Object.keys(b.m).length - Object.keys(a.m).length)[0], ms = Object.keys(g.m);
  for (const m of ms) { assert.equal(martFor(g, m, ms[0], 100), m, '말한 마트가 먼저'); assert.equal(martFor(g, null, m), m, '값이 없으면 마지막에 고른 마트'); assert.equal(g.m[martFor(g, null, null, g.m[m].l)].l, g.m[m].l, '본 값과 같은 기록'); }
  assert.equal(g.m[martFor(g, null, null)].l, Math.min(...ms.map(m => g.m[m].l)));
});
test('첫 화면: 보기 문장은 정말 알아듣고, 물건이 나온 질문마다 GenRank로 잇고, 못 알아들은 때의 말도 들어 있다', () => {
  const h = readFileSync('site/index.html', 'utf8'), ex = [...h.matchAll(/data-ex="([^"]+)"/g)].map(x => x[1]);
  assert.ok(ex.length > 0); for (const t of ex) assert.ok(ask(D, t).pick, t);
  for (const q of D.qs) assert.ok(h.includes(`href="https://www.genrank.com/ko-kr/q/${q.s}"`), q.s); for (const c of new Set(D.qs.map(q => q.c))) assert.ok(h.includes(`href="https://www.genrank.com/ko-kr/c/${c}"`), c);
  for (const k of ['none', 'what', 'quiet', 'deny', 'cannot', 'net']) assert.match(h, new RegExp(`data-why="${k}">[^|<]+\\|[^<]+<`)); assert.match(h, /id="none" hidden/); assert.doesNotMatch(h, /NaN|undefined/); for (const [, t, k, n, big] of h.matchAll(/data-ex="([^"]+)"><span>.*?<\/span><b data-k="(\w+)"><img[^>]+>(멍![^<]*?) <strong>([^<]+)</g)) { const a = ask(D, t), m = martFor(a.pick, a.mart, null, a.price), v = verdict(a.pick, m, each({ p: a.price, k: a.k }), a.k); assert.deepEqual([skin(v), n.split('멍').length - 1, word(v)], [k, barks(v), big], t); } for (const [m, n, p, k1, w1, k2, w2] of JSON.parse(h.match(/id="swing">(.*?)<\/script>/s)?.[1] || '[]')) for (const [k, s, big, c] of [['', k1, w1, 2], [' 1+1', k2, w2, 1]]) { const a = ask(D, `${m}에서 ${n} ${p.toLocaleString('ko-KR')}원${k}인데 사도 돼?`), v = verdict(a.pick, a.mart, each({ p: a.price, k: a.k }), a.k); assert.deepEqual([a.mart, a.price, skin(v), word(v), barks(v)], [m, p, s, big, c], `${m} ${n} ${p}${k}`); }
  const w = apart(D); if (w) assert.ok(h.includes(`<li><b>${w}개</b>`)); assert.ok(h.includes(`<li><b>${D.tip[0] - D.tip[1]}편</b>`), '할인 이야기가 없는 답의 수');
});
test('첫 화면의 단추 셋, 세 가지 사실, 같은 날 가격표, 그때 물었다면이 모두 자료와 같다', () => {
  const h = readFileSync('site/index.html', 'utf8'), T = tally(D), day = s => D.days.findIndex(d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일` === s), num = s => +s.replace(/\D/g, '');
  // 단추 셋: 서로 다른 물건이고, 기다릴 물건이 있으면 두 번 짖는 답이 꼭 하나 있다
  const say = [...h.match(/id="try">(.*?)<\/ul>/s)[1].matchAll(/data-ex="([^"]+)">.*?<span>([^<]+)\?</g)].map(([, t, n]) => { const a = ask(D, t), m = martFor(a.pick, a.mart, null, a.price); assert.ok(t.includes(n)); return [a.pick.id, barks(verdict(a.pick, m, a.pick.m[m].l))]; });
  assert.ok(say.length > 0 && new Set(say.map(x => x[0])).size === say.length); if (T.wait.length > 20) assert.ok(say.some(x => x[1] === 2) && say.some(x => x[1] === 1), '한 번 짖는 답과 두 번 짖는 답');
  // AI가 모두 추천한 물건 가운데 지금 싼 것
  const up = risen(D), six = D.goods.filter(g => g.ai?.m.length === D.ais.length), n = T.now.filter(x => six.includes(x.g)).length; if (up.length) assert.ok(h.includes(`<li><b>${up.length}개</b><span>${D.deal.m.map(m => D.marts.find(x => x[0] === m)[1]).join(', ')} 할인 스티커 ${deals(D).length}개 중, 할인 중인데 값이 오른 물건<br>`)); else if (six.length) assert.ok(h.includes(`<li><b>${n ? `${n}개` : '없음'}</b><span>AI ${D.ais.length}곳이 모두 추천한 ${six.length}개 중 지금 싼 물건`));
  // 같은 날 다른 값: 두 마트의 그날 값이 정말 그 값이고, 1.5배 넘게 벌어졌다
  for (const [id, , , , lo, p, hi, q, d, , , i, k] of JSON.parse(h.match(/id="gaps">(.*?)<\/script>/s)?.[1] || '[]')) { const g = D.goods.find(x => x.id === id), at = m => g.m[m].p[day(d)]; assert.deepEqual([at(lo), at(hi)], [p, q], g.n); assert.ok(q >= p * 1.5, g.n); assert.deepEqual([D.marts[i][0], D.marts[k][0]], [lo, hi]); }
  // 그때 물었다면: 그 마트의 두 조사 값이 맞고, 잇따른 조사다
  const r = h.match(/class="rec"><span>그때 물었다면\? (.*?), ([^,<]+)<\/span><b data-k="wait"><i>(.*?)<\/i>멍멍! (.*?)원<\/b><b data-k="stock"><i>(.*?)<\/i>멍! (.*?)원</);
  if (r) { const [, name, m, d, p, e, q] = r; assert.equal(day(e), day(d) + 1); assert.ok(D.goods.some(g => esc(g.n) === name && g.m[m]?.p[day(d)] === num(p) && g.m[m].p[day(e)] === num(q)), r[0]); assert.ok(num(q) <= num(p) * .85); }
});
test('첫 화면의 세 칸: 적은 수와 물건이 자료와 같고, 새 추천은 지난주에 없던 것이다', () => {
  const h = readFileSync('site/index.html', 'utf8'), F = JSON.parse(h.match(/id="feed"[^>]*>(.*?)<\/script>/s)[1]), T = tally(D), W = waits(D), O = deals(D), chips = [...h.matchAll(/data-tab="(\w+)" aria-pressed="(\w+)"><small>([^<]+)<\/small><b>([^<]+)</g)].map(x => x.slice(1));
  assert.deepEqual(F, JSON.parse(JSON.stringify(feed(D)))); assert.doesNotMatch(JSON.stringify(F), /null|NaN|undefined/);
  const want = [O.length && ['deal', '2주마다 새로', `할인 스티커 ${O.length}개`], T.now.length && ['now', `마트 ${D.marts.length}곳에서`, `싼 것 ${T.now.length}개`], D.moved.new.length && ['new', '매주 바뀌는', `AI 새 추천 ${D.moved.new.length}개`], W.length && ['wait', '기다리면', `싸지는 것 ${W.length}개`]].filter(Boolean).slice(0, 3);
  assert.deepEqual(chips, want.map(([k, a, b], i) => [k, String(!i), a, b])); const x0 = F[want[0][0]][0]; assert.ok(h.includes(`<a id="what" href="g/${x0.g}.html#m${x0.m}"><b>${esc(x0.n)}<`)); assert.ok(h.includes(`<b id="nth">1/${F[want[0][0]].length}</b>`));
  assert.deepEqual(F.now.map(x => x.g).sort(), T.now.map(x => x.g.id).sort()); assert.deepEqual(F.new.map(x => x.g).sort(), D.moved.new.map(x => x[0]).sort()); assert.deepEqual(F.wait.map(x => x.g).sort(), W.map(x => x.g.id).sort());
  for (const x of F.new) { const g = D.goods.find(y => y.id === x.g); assert.ok(g.ai.up.length && !g.ai.dn.length, g.n); }
  // 말풍선: 제목의 "사도 돼?"에 덥수가 바로 답한다. 짖는 횟수와 답이 물건 화면과 같고, 까닭 한 줄이 비지 않는다
  for (const x of Object.values(F).flat()) { const g = D.goods.find(y => y.id === x.g), m = D.marts[x.m][0], a = answer(g, m, x.p, 1, labelled(g.m[m])), say = x.b.replace(/^[멍!]+\s/, '').replace('\n', ' '); assert.equal(x.p, g.m[m].l); assert.equal(!!x.t, labelled(g.m[m]), g.n); assert.equal(x.b.split('멍').length - 1, a.n, g.n); assert.ok(x.b.split('\n').length === 2 && x.b.split('\n').every(l => l.length < 13), x.b); assert.equal(say, a.y?.up ? `할인 중인데 ${won(x.p - a.y.p)} 올랐어요` : a.w, g.n); assert.ok(x.e && x.e.length < 19 && !/undefined|NaN|0원/.test(x.e.replace(/\d0원/g, '')), `${g.n} ${x.e}`); }
  assert.ok(h.includes(`<p id="says"${/할인 중/.test(x0.b) ? ' class="two"' : ''}>${x0.b}</p>`)); if (O.length) assert.match(h, /class="when">할인 스티커, /); else assert.match(h, /class="when">할인, 1\+1 /);
  // 할인 스티커: 마지막 조사에 붙어 있던 것 모두이고, 진짜라고 한 것은 정말 평소보다 8% 넘게 싸다
  assert.deepEqual(F.deal.map(x => x.g).sort(), O.map(x => x.g.id).sort()); if (O.length) { const [d, real, all] = D.deal.days.at(-1); assert.deepEqual(O.map(x => x.g.id).sort(), [...all].sort()); assert.deepEqual(O.filter(x => x.t === 'real').map(x => x.g.id).sort(), [...real].sort()); assert.ok(O.every(x => x.v.j.d === d)); }
  for (const x of F.deal) { const j = D.goods.find(y => y.id === x.g).m[D.marts[x.m][0]]; if (/진짜 할인/.test(x.b)) assert.ok(x.p <= j.u * .92, x.n); if (/이 값|평소 값/.test(x.b)) assert.ok(x.p >= j.u * .98 && x.p <= j.u * 1.02, x.n); }
  // 싸지는 것: 지금 값에는 두 번 짖고, 적어 둔 할인 값은 지금보다 싸고 두 번 넘게 나온 값이다
  for (const x of F.wait) { const g = D.goods.find(y => y.id === x.g), m = D.marts[x.m][0], j = g.m[m], p = +x.e.replace(/\D/g, ''); assert.equal(word(verdict(g, m, x.p)), '기다리세요', g.n); if (!x.t) assert.ok(p === j.t && p < x.p && j.p.filter(y => y && y <= p * 1.02).length > 1, `${g.n} ${p}`); }
  // 찾기 화면의 "새로 나온 것"도 같은 물건이고, 주마다 센 수의 끝이 이번 주다
  assert.deepEqual(moved(D).up.map(x => x.g.id), D.moved.new.map(x => x[0]).slice(0, 18)); assert.equal(D.moved.each.at(-1) ?? 0, D.moved.new.length);
});
test('털어!: 고른 칸마다 남는 물건과 막대가 자료와 같다', () => {
  const h = readFileSync('site/index.html', 'utf8'), { g, k, n, s } = JSON.parse(h.match(/id="lit">(.*?)<\/script>/s)[1]), F = feed(D), ai = D.goods.filter(x => x.ai).map(x => x.id), id = a => a.map(i => g[i][0]);
  assert.equal(n, ai.length); assert.deepEqual(g.slice(0, n).map(x => x[0]), ai, '쏟아지는 것은 AI가 추천한 물건 모두'); assert.ok(g.every(x => k[x[1]]));
  for (const t of ['deal', 'now', 'new', 'wait']) {
    assert.equal(!!s[t], h.includes(`data-tab="${t}"`) || t === 'now', t); if (t === 'deal' && s[t]) { const { a, d, p } = s.deal, R = D.deal.days.slice(-15); assert.deepEqual(id(p).sort(), F.deal.map(x => x.g).sort(), '쏟아지는 것은 할인 스티커가 붙은 것 모두'); assert.equal(a[0], `할인 스티커 ${p.length}개 중`); assert.deepEqual(d.map(x => [x[0], id(x[2]), x[4]]), R.map(([y, real, all]) => [y, real, `할인 스티커 ${all.length}개 중`])); continue; } if (!s[t]) continue; const { a, d, e } = s[t], end = d.at(-1);
    assert.deepEqual(id(end[2]).sort(), F[t].map(x => x.g).sort(), `${t}: 털고 남는 것은 첫 화면의 그 묶음`); assert.ok(end[2].every(i => i < n)); assert.ok(a.length === 3 && e); for (const [y, z, l] of d) { assert.equal(md(y), z); assert.equal(new Set(l).size, l.length); }
  }
  const f = s[h.match(/id="heap" data-set="(\w+)"/)[1]]; assert.ok(h.includes(`<span id="f0">${f.a[0]}</span>`)); assert.equal([...h.match(/class="bars"[^>]*>(.*?)<input/s)[1].matchAll(/<b>(\d+)<\/b>/g)].map(x => x[1]).join(), f.d.map(x => x[3] ?? x[2].length).join()); assert.ok(Object.values(s).every(x => x.f.length === 3 && x.f.every(Boolean)));
  if (s.new) assert.deepEqual(s.new.d.map(x => x[2].length), D.moved.each, '주마다 새 추천의 수');
  // 싸지는 것의 막대: 그날 그 마트에서 정말 할인 값이던 물건만
  if (s.wait) { const W = waits(D); assert.equal(s.wait.d.at(-1)[3], 0, '지금은 하나도 할인이 아니다'); for (const [y, , l] of s.wait.d.slice(0, -1)) { const i = D.days.indexOf(y); assert.deepEqual(id(l).sort(), W.filter(x => x.v.j.p[i] && x.v.j.p[i] <= x.v.j.t * 1.04).map(x => x.g.id).sort(), y); } for (const x of W) assert.ok(x.v.j.l > x.v.j.t * 1.04, x.g.n); }
});
// 받아쓰기는 가끔 틀린다. AI가 추천한 157개의 이름에서 한 글자의 홀소리나 받침을 바꿔 세 번씩 부른다
test('한 글자를 잘못 받아써도 찾는다', t => {
  const near = { 0: [4, 2], 1: [5], 4: [8, 0], 5: [1], 8: [13, 4], 13: [18, 8], 18: [13, 20], 20: [18, 5] }; let s = 7, ok = 0, n = 0; const r = k => { s = (s * 48271) % 2147483647; return s % k; };
  const slip = w => {
    const c = [...w], at = c.map((x, i) => [x, i]).filter(([x]) => x >= '가' && x <= '힣'); if (!at.length) return w;
    const [x, i] = at[r(at.length)], k = x.charCodeAt(0) - 0xAC00, to = near[(k % 588) / 28 | 0];
    c[i] = String.fromCharCode(0xAC00 + (to ? (k / 588 | 0) * 588 + to[r(to.length)] * 28 + k % 28 : k - k % 28 + (k % 28 ? 0 : 4))); return c.join('');
  };
  for (const g of D.goods.filter(g => g.ai)) for (let k = 0; k < 3; k++) { n++; if (ask(D, `덥수야 ${slip(g.ai.line.split('·')[0])} 사도 돼`).goods.some(x => x.ai?.line === g.ai.line)) ok++; }
  t.diagnostic(`${n}번 가운데 ${ok}번 찾음`); assert.ok(ok > n * .95, `${ok}/${n}`);
});
test('할인 스티커 1년 기록: 화면의 수가 자료와 같고, 날마다 센 것을 더하면 전체와 같다', () => {
  const h = readFileSync('site/deal.html', 'utf8'), R = D.deal, N = n => n.toLocaleString('ko-KR'), no = R.same + R.up; assert.equal(R.real + R.bit + no, R.n); assert.equal(R.days.reduce((a, x) => a + x[2].length, 0), R.n); assert.equal(R.days.reduce((a, x) => a + x[1].length, 0), R.real);
  if (!R.n) { assert.match(h, /아직 셀 기록이 없어요/); assert.ok(!readFileSync('site/index.html', 'utf8').includes('deal.html')); return; }
  assert.ok(h.includes(`할인 스티커 ${N(R.n)}번 중 ${N(no)}번은<br>`)); for (const n of [R.same, R.real, R.up, R.bit]) assert.ok(h.includes(`<strong>${N(n)}번</strong>`)); assert.equal(R.age.length, 5); for (const [n, k] of R.age) assert.ok(k <= n && h.includes(`<strong>${Math.round(k / Math.max(n, 1) * 100)}%</strong>`)); assert.ok(R.age.reduce((a, x) => a + x[0], 0) <= R.n && R.age.reduce((a, x) => a + x[1], 0) <= R.real); assert.ok(h.includes(`${N(R.age[4][0])}번 중 ${N(R.age[4][1])}번만`)); assert.ok(readFileSync('site/index.html', 'utf8').includes(`<li><b>${N(no)}번</b>`));
  // 할인 중인데 오른 물건: 줄마다 그때 값이 정말 그 값이고, 지금이 2% 넘게 비싸다. 거의 늘 할인 중인 물건: 정말 열 번에 여덟 번 넘게 스티커가 붙어 있었다
  const up = risen(D), rows = [...h.matchAll(/<li class="ai">.*?href="g\/(\d+)\.html#m(\d)".*?<strong>([\d,]+)원<small>(.*?)<\/small>/gs)].map(([, id, m, p, t]) => [D.goods.find(g => g.id === id).m[D.marts[m][0]], +p.replaceAll(',', ''), t, id]), long = D.goods.filter(g => g.ai).flatMap(g => Object.values(g.m)).filter(j => j.s && j.s[0] >= j.n * .8).length;
  assert.equal(rows.length, up.length + long); assert.equal(h.includes(`할인 중인데 오른 물건 ${up.length}개</h2>`), up.length > 0); if (long) assert.ok(h.includes(`거의 늘 할인 중인 물건 ${long}개</h2>`));
  rows.forEach(([j, p, t, id], i) => { assert.equal(p, j.l, id); const w = t.match(/^(1년|\d+개월|2주) 전(엔|에도)? ([\d,]+)원$/); if (w) { const q = +w[3].replaceAll(',', ''), at = D.days.filter((d, k) => j.p[k] === q && ago((Date.parse(j.d) - Date.parse(d)) / 864e5) === `${w[1]} 전`); assert.ok(at.length, `${id} ${t}: 그때 그 값이 아님`); if (w[2] === '에도') assert.equal(q, p); if (i < up.length) assert.ok(q < p * .98, id); } else { assert.ok(i >= up.length); assert.equal(t, `${j.n}번 조사에 ${j.s[0]}번 할인`); } });
  const f = JSON.parse(h.match(/data-fact="(.*?)"/)[1].replaceAll('&quot;', '"')); assert.deepEqual(f.slice(0, 2), [R.n, no]); if (up.length) assert.deepEqual(f.slice(4), [up[0].A.y.p, up[0].v.P]); else assert.equal(f.length, 2);
});
test('화면마다 제목, 설명, 공유 글, 공유 그림이 모두 다르다', () => {
  const pages = ['site', 'site/g', 'site/q'].flatMap(d => readdirSync(d).filter(f => f.endsWith('.html')).map(f => `${d}/${f}`)), seen = {};
  for (const f of pages) { const h = readFileSync(f, 'utf8'); for (const [k, r] of Object.entries({ 제목: /<title>(.*?)</, 설명: /name="description" content="(.*?)"/, 공유제목: /og:title" content="(.*?)"/, 공유글: /og:description" content="(.*?)"/, 공유그림: /og:image" content="(.*?)"/ })) { const t = h.match(r)?.[1]; assert.ok(t?.length > 5, `${f} ${k}`); const a = seen[k] ??= new Map(); assert.ok(!a.has(t), `${k}이 같다: ${f}, ${a.get(t)}: ${t}`); a.set(t, f); } }
  assert.equal(seen.제목.size, pages.length); assert.ok(pages.length > D.goods.length + D.qs.length);
});
