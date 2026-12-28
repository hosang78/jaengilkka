import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, labelled, survey, many, reasonOf, act, useDays, why, gauge, saleRows, waitRows, answers, skin, moved, aiHtml, topic, found, dealText, hold, pack, unpack, each, duoAsk, duoDone, match, limText, verdict, reason, word, lead, noteRow, esc, daily, chart, oneStop, won, tally, worth, record, audit, usual, packDog, readDog, petName, barks, ago, under, below } from '../web/core.js';
import { KIND, PROPS, MORE, art } from '../web/art.js';
const days = Array.from({ length: 16 }, (_, i) => new Date(Date.UTC(2026, 0, 2 + i * 14)).toISOString().slice(0, 10));
const j = (k, o) => ({ u: 10000, l: 10000, d: days[15], n: 16, w: 30, min: 5000, p: days.map((_, i) => i % 5 ? 10000 : 5000), k, ...o });
const G = { id: '1', n: '시험 치약', z: '3개', c: '치약', h: '위생용품', q: 3, b: 1, v: 'EA', ai: null, m: { 가: j('sale', { t: 5000, e: 3, g: 10, r: 4 }), 나: j('flat', { min: 10000, p: days.map(() => 10000) }) } };
const D = { days, marts: [['가', '가마트'], ['나', '나마트']], goods: [G], qs: [], week: days[15], nq: 1, na: 6, bt: { n: 4, ok: 3 } };
useDays(D);
const HODU = { f: 1, n: '호두' }, MINE = { f: 0, n: '덥수' };
const load = () => useDays(JSON.parse(readFileSync('site/data.json', 'utf8')));
const kindOf = (g, m, p) => verdict(g, m, p).kind;

test('가격표 숫자에 따라 답이 바뀐다', () => {
  assert.equal(verdict(G, '가', 10000).why, 'full');
  assert.equal(kindOf(G, '가', 5000), 'stock');
  assert.equal(verdict(G, '가', 5300).why, 'more');
  assert.equal(verdict(G, '가', 8000).why, 'full', '보통보다 싸도 할인이 잦고 할인 값이 훨씬 낮으면 기다린다');
  assert.equal(kindOf(G, '나', 10000), 'need');
  assert.equal(verdict(G, '나', 11000).why, 'over');
});
test('다른 마트가 훨씬 싸면 그곳을 알린다', () => {
  const g = { ...G, m: { 가: j('flat', { min: 10000, p: days.map(() => 10000) }), 나: j('flat', { l: 6000, u: 6000, p: days.map(() => 6000) }) } }, v = verdict(g, '가', 10000);
  assert.equal(v.kind, 'go'); assert.equal(v.o.p, 6000); assert.match(word(v), /^나[가이] 싸요$/);
  assert.equal(verdict(g, '가', 6300).why, 'same', '다른 마트의 보통 값과 비슷하면 쟁이라고 하지 않는다');
  assert.equal(verdict(g, '가', 6900).why, 'else', '다른 마트에서 늘 더 싸면 사도 좋다고 하지 않는다');
  assert.notEqual(kindOf(G, '가', 10000), 'go');
});
test('더 오래된 조사 값이나, 여기서도 나오는 값으로는 다른 마트에 보내지 않는다', () => {
  const na = j('flat', { l: 6000, u: 6000, p: days.map(() => 6000) });
  assert.equal(kindOf({ ...G, m: { 가: j('flat', { min: 10000, p: days.map(() => 10000) }), 나: { ...na, d: days[14] } } }, '가', 10000), 'need', '앞선 조사 값');
  assert.equal(verdict({ ...G, m: { ...G.m, 나: na } }, '가', 10000).why, 'full', '여기도 할인하면 더 싸다');
  const now = { ...G, m: { 가: { ...G.m['가'], l: 6000 }, 나: na } };
  assert.equal(verdict(now, '가', 9000).why, 'last'); assert.match(why(verdict(now, '가', 9000)), /여기서\n6,000원/);
});
test('버티기: 이 값이 된 날부터 반년, 잘된 때와 안 된 때를 모두 센다', () => {
  const h = hold(D, G, '가', 10000);
  assert.equal(D.days[h.at.i], days[11]); assert.equal(h.at.win, 15); assert.equal(h.at.weeks, 8); assert.equal(h.ok, h.n);
  const f = hold(D, G, '나', 10000); assert.equal(f.ok, 0);
  assert.equal(hold(D, G, '가', 30000).at, null);
  const x = hold(D, G, '가', 7000); assert.ok(x.from); assert.equal(x.n, 0, '그 값이던 날이 없으면 횟수를 말하지 않는다');
});
test('보낸 값은 행사와 날짜까지 그대로 돌아온다', () => {
  const me = { m: '나', p: 14900, k: 2, t: '1225' }, fr = { m: '가', p: 8000, k: 1, t: '1224' }, x = unpack(D, pack(D, me, fr));
  assert.deepEqual(x.one, me); assert.deepEqual(x.two, fr);
  assert.equal(unpack(D, '#g12m0p14900').one.p, 14900); assert.equal(unpack(D, '#m0').one, null); assert.equal(unpack(D, '#m9p1'), null); assert.equal(unpack(D, '#<script>'), null);
  assert.match(duoDone(D, G, fr, me, HODU, MINE), /여기가 싸요.*하나에 550원 차이.*친구네 호두.*우리 덥수.*1\+1, 2개에 14,900원/s); assert.match(duoAsk(D, G, me, '가', 1, HODU), /친구네 호두가 나마트에서 물고 왔어요.*하나에 7,450원.*거기는 얼마예요/s); assert.doesNotMatch(duoAsk(D, G, me, '가', 1, HODU), /싸요/);
});
test('직접 보지 않은 조사 값을 보내면 봤다고 하지 않는다', () => {
  const fr = { m: '가', p: 8000, k: 1, t: '1218', s: 1 }, me = { m: '나', p: 9000, k: 1, t: '1225' }, x = unpack(D, pack(D, me, fr));
  assert.match(pack(D, fr), /s1218$/); assert.deepEqual(unpack(D, pack(D, fr)).one, fr); assert.deepEqual(x.two, fr); assert.deepEqual(x.one, me);
  assert.match(duoAsk(D, G, fr, '나', 1, HODU), /가마트 12월 18일 값/); assert.doesNotMatch(duoAsk(D, G, fr, '나', 1, HODU), /가마트에서 물고/);
  assert.match(duoAsk(D, G, me, '가', 1, HODU), /나마트에서 물고 왔어요/); assert.match(duoDone(D, G, fr, me, HODU, MINE), /12월 18일 값/);
});
test('보낸 개의 털 색과 이름이 그대로 가고, 이상한 이름은 받지 않는다', () => {
  const me = { m: '나', p: 14900, k: 2, t: '1225' }, h = pack(D, me, null, HODU);
  assert.match(h, /^#[0-9a-z]+$/, '대화창에서 주소가 끊기지 않는 글자만 쓴다'); assert.deepEqual(readDog(h), HODU); assert.deepEqual(unpack(D, h).one, me); assert.equal(readDog(pack(D, me)), null, '개를 붙이지 않은 예전 주소도 열린다');
  assert.deepEqual(readDog(`#${packDog({ f: 4, n: '우리집콩이' })}`), { f: 4, n: '우리집콩이' }); assert.equal(readDog('#d0' + '<'.charCodeAt(0).toString(36).padStart(4, '0')), null); assert.equal(readDog('#d20261225s3'), null, '퀴즈 주소와 헷갈리지 않는다');
  assert.equal(petName('  <b>콩!</b> 이'), 'b콩b이'); assert.equal(petName(''), '덥수'); assert.equal(petName('아주아주긴이름이에요').length, 6);
});
test('이름의 낱말과 용량이 섞여도 찾는다', () => { assert.ok(match(G, '치약 시험')); assert.ok(match(G, '시험 치약 3개')); assert.ok(!match(G, '칫솔')); });
test('1+1은 받는 개수에 맞추고, 행사로 나눈 값은 의심하지 않는다', () => {
  assert.equal(verdict(G, '가', 5000, 2).n, 4); assert.equal(verdict(G, '가', 5000).n, 3); assert.match(why(verdict(G, '가', 5000)), /3개까지/);
  assert.equal(kindOf(G, '가', 1500), 'odd'); assert.notEqual(verdict(G, '가', 1500, 2).kind, 'odd');
  assert.equal(each({ p: 10000, k: 2 }), 5000); assert.equal(each({ p: 9000, k: 3 }), 6000); assert.equal(dealText({ p: 7400, k: 3 }), '2+1, 3개에 14,800원'); assert.equal(dealText({ p: 7400, k: 1 }), '');
});
test('빈 값, 없는 마트, 이상한 값', () => {
  assert.equal(kindOf(G, '가', 0), 'none');
  assert.equal(verdict(G, '다', 1000), null);
  assert.equal(kindOf(G, '가', 100), 'odd'); assert.equal(kindOf(G, '가', 999999), 'odd');
  assert.match(word(verdict(G, '가', 100)), /맞는 값/);
});
test('사 둘 개수는 다음 할인까지, 길어도 석 달 쓸 만큼', () => {
  const rare = { ...G, m: { ...G.m, 가: { ...G.m['가'], g: 32 } } };
  assert.equal(verdict(rare, '가', 5000).n, 3);
  assert.equal(kindOf(rare, '가', 10000), 'need', '할인이 드물면 기다리라고 하지 않는다');
});
test('설명에 빈 값이 새지 않는다', () => {
  for (const m of ['가', '나']) for (const p of [0, 1, 5000, 8000, 10000, 20000, 90000]) assert.doesNotMatch(word(verdict(G, m, p)) + reason(D, G, m, verdict(G, m, p)) + why(verdict(G, m, p)) + gauge(G, verdict(G, m, p)) + chart(D, G, m, p) + noteRow(D, { g: '1', m, s: p }, false, () => 'x'), /NaN|undefined|null|Infinity/);
});
test('AI 추천: 답한 곳만 체크한다', () => {
  const R = load();
  for (const g of R.goods) for (const m in g.m) { const a = aiHtml(R, g, m, g.m[m].l); assert.doesNotMatch(a, /NaN|undefined|null|Infinity/, g.n + m); if (g.ai) assert.equal(a.split('class="on"').length - 1, g.ai.m.length); }
  assert.equal(topic({ c: '콜라' }), '음료'); assert.equal(topic({ c: '치약' }), '치약');
});
test('첫 화면: 싼 것은 정말 평소보다 싸고, 한 번만 나온다', () => {
  const R = load(), t = tally(R), a = saleRows(R, g => g.id), b = waitRows(R, g => g.id), id = x => x.match(/<a href="(\d+)">/)[1];
  assert.ok(t.now.every(x => x.v.P <= x.v.j.u * .92 && x.v.j.d === R.days.at(-1))); assert.ok(t.wait.filter(x => x.v.why === 'full').every(x => x.v.gap > 0));
  assert.equal(new Set([...a, ...b].map(id)).size, a.length + b.length); assert.doesNotMatch([...a, ...b].join(''), /NaN|undefined|null|>-/);
  for (const q of R.qs) assert.doesNotMatch(answers(R, q.i.map(x => R.goods.find(g => g.id === x[0])).filter(g => g?.ai), g => g.id), /NaN|undefined|null/);
  const v = moved(R); assert.ok([...v.up, ...v.gone].every(x => x.p > 0 && x.g.m[x.m]));
});
test('찾은 물건은 AI 답에 나온 것부터', () => { const R = load(), h = found(R, x => match(x, '라면'), g => g.id); assert.match(h, /신라면/); assert.match(found(R, () => false, () => ''), /않는 물건이에요/); });
test('이름에 든 기호는 글자로만 나온다', () => assert.equal(esc('<b>"&'), '&lt;b&gt;&quot;&amp;'));
test('그 무렵 보통 값은 가장 자주 나온 값, 횟수가 같으면 비싼 쪽', () => { assert.equal(usual([5, 9, 9, 5]), 9); assert.equal(usual([5, 5, 0, 9]), 5); });

import { existsSync, readFileSync } from 'node:fs';
test('한 곳에서 산 값은 모두 조사된 마트만 비교한다', () => assert.equal(oneStop(D, [{ g: '1', m: '가' }]), ''));
test('오래 못 두는 물건은 쟁이라고도 기다리라고도 하지 않는다', () => { const g = { ...G, c: '우유' }; assert.match(kindOf(g, '가', 5000), /good|need/); assert.equal(kindOf(g, '가', 10000), 'need'); });
test('물건마다 그림이 있다', { skip: !existsSync('site/data.json') }, () => {
  for (const k of [...KIND.map(k => k[0]), ...PROPS, ...MORE]) assert.ok(existsSync(`web/img/goods/${k}.webp`), k);
  // 자료에서 처음 보는 종류가 몇 개 생겨도 갱신은 멈추지 않는다. 그런 물건은 가격표 그림으로 나온다
  for (const a of JSON.parse(readFileSync('data/goods.json', 'utf8'))) assert.ok(existsSync(`web/img/goods/${art({ id: a.goodId, n: a.goodName, z: '', c: '처음 보는 종류' })}.webp`));
  const G = JSON.parse(readFileSync('site/data.json', 'utf8')).goods, odd = [...new Set(G.filter(g => !KIND.some(k => k[2].test(g.c))).map(g => g.c))]; assert.ok(odd.length < 6, odd.join());
});
test('오늘의 문제는 같은 날이면 같고, 정답은 기록과 맞는다', { skip: !existsSync('site/data.json') }, () => {
  const R = load(), key = q => q.map(x => x.g.id + x.m + x.i).join();
  assert.equal(key(daily(R, '2026-12-24')), key(daily(R, '2026-12-24')));
  assert.notEqual(key(daily(R, '2026-12-24')), key(daily(R, '2026-12-25')));
  for (let d = 0; d < 400; d++) {
    const q = daily(R, new Date(Date.UTC(2026, 11, 24 + d)).toISOString().slice(0, 10));
    assert.equal(q.length, 5);
    assert.equal(new Set(q.map(x => x.g.c)).size, 5);
    for (const x of q) {
      const f = x.g.m[x.m].p.slice(x.i + 1, x.i + 5).filter(Boolean), P = x.g.m[x.m].p[x.i];
      assert.ok(x.a === 'wait' ? Math.min(...f) <= P * .88 : Math.min(...f) >= P * 1.08);
    }
  }
});

test('첫 화면: AI가 말한 물건만 세고, 셋을 더하면 전체와 같다', () => {
  const R = load(), t = tally(R);
  assert.equal(t.all, R.goods.filter(g => g.ai).length);
  assert.ok(t.now.every(x => x.g.ai && /stock|good/.test(x.v.kind) && x.v.j.d === R.days.at(-1)), '지난 조사 값을 지금 싸다고 하지 않는다');
  assert.ok(daily(R, '2026-12-24').every(x => x.g.ai));
});

test('할인 값에 거의 닿은 값이면 몇백 원 때문에 더 기다리라고 하지 않는다', () => {
  const g = { ...G, m: { 가: j('sale', { t: 9100, min: 9100, e: 3, g: 10, r: 4, p: days.map((_, i) => i % 5 ? 10000 : 9100) }) } };
  assert.equal(verdict(g, '가', 10000).why, 'full'); assert.equal(verdict(g, '가', 9600).why, 'full');
  const v = verdict(g, '가', 9300); assert.equal(v.why, 'near'); assert.equal(word(v), '하나만 사세요'); assert.equal(barks(v), 1); assert.match(why(v), /할인할 때 값과/); assert.match(reason(D, g, '가', v), /9,100원까지/);
});
test('반년 넘게 할인이 없으면 기다리라고 하지 않는다', () => {
  const q = { ...G, m: { ...G.m, 가: { ...G.m['가'], r: 30 } } };
  assert.equal(kindOf(q, '가', 10000), 'need');
  assert.match(reason(D, q, '가', verdict(q, '가', 10000)), /7개월/);
});

test('가성비: 같은 제품만, 비교할 제품이 둘은 있을 때만 따진다', () => {
  const R = load(), A = audit(R);
  assert.equal(A.ok + A.near + A.more, A.n);
  for (const { g, at } of A.a) for (const { m, w } of at) {
    assert.ok(w.of >= 3, `${g.n} ${m}`);
    assert.equal(worth(R, g, m, w.lim).lv, 'best', `${g.n} ${m}: 적힌 값에서는 가장 싸야 한다`);
    assert.notEqual(worth(R, g, m, w.lim + 1).lv, 'best');
    assert.equal(worth(R, g, m, Math.round(w.lim * 1.05)).lv, 'near');
    assert.equal(w.foe.g.c, g.c); assert.ok(w.foe.g.m[m]); assert.notEqual(w.foe.g.n.split(' ')[0], g.n.split(' ')[0]);
    const r = record(R, g, m); assert.ok(r.yes <= r.n);
    assert.ok(g.ai.v.every(v => v[1].length <= 80 && v[2]), '한마디는 짧게, 질문 주소와 함께');
  }
});

const mid = a => { const b = [...a].sort((x, y) => x - y), k = b.length >> 1; return b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2; };
// 평가에서 지적받은 모순이 다시 나오지 않는지, 모든 상품과 마트를 가격을 바꿔 가며 훑는다
test('모든 상품·마트에서 답이 서로 어긋나지 않는다', () => {
  const R = load();
  for (const g of R.goods) for (const m in g.m) {
    const x = g.m[m], ps = x.p.filter(Boolean), lo = Math.min(...ps), hi = Math.max(...ps);
    let end = 0;
    for (let i = 0; i <= 24; i++) {
      const P = Math.round(lo * .8 + (hi * 1.15 - lo * .8) * i / 24), v = verdict(g, m, P), at = `${g.n} ${g.z} ${m} ${P}원`;
      const buy = /stock|good/.test(v.kind);
      if (buy) { assert.ok(P <= mid(Object.values(g.m).map(y => y.u)) * .92 + 1, `${at}: 마트들의 보통 값인데 사라고 함`); assert.ok(!Object.entries(g.m).some(([k, y]) => k !== m && P > y.u * 1.08), `${at}: 다른 마트에서 늘 더 싼데 사라고 함`); }
      if (v.kind !== 'odd') { assert.ok(!(buy && end), `${at}: ${end}원에서는 말렸는데 더 비싼 값에 사라고 함`); if (!buy) end ||= P; }
      if (v.kind === 'go') { assert.ok(g.m[v.o.m].d >= x.d, `${at}: 더 오래된 값으로 보냄`); assert.ok(v.o.p <= P * .85 && (x.l > v.o.p * 1.05 || x.l > P * .85 || P - x.l < 500 || hold(R, g, m, P).ok * 2 < hold(R, g, m, P).n), `${at}: 여기도 그 값인데 다른 곳으로 보냄`); }
      if (/할인이 드물/.test(why(v))) assert.ok(x.p.filter(Boolean).filter(y => y < P * .96).length < 5 || x.p.filter(Boolean).slice(-6).some(y => y < P * .96), `${at}: 오른 물건인데 할인이 드물다고 함`);
      { const h = hold(R, g, m, P), z = gauge(g, v); assert.doesNotMatch(z, /NaN|undefined|null|Infinity/, at); assert.ok(why(v).split('\n').every(l => l && l.length <= 24), `${at}: ${why(v)}`); assert.ok(h.ok <= h.n, at); if (h.n > 1 && buy) assert.ok(h.ok * 2 <= h.n, `${at}: 버티면 더 싸진 때가 많은데 사라고 함`); if (h.n > 1 && /full|last/.test(v.why)) assert.ok(h.ok * 2 >= h.n, `${at}: 버텨도 안 내렸는데 기다리라고 함`); if (h.at?.win) assert.ok(x.p[h.at.win] <= P * .92, at); }
      if (v.why === 'full') { assert.ok(P > x.u * .92 || P * .88 >= x.t, `${at}: 할인 값과 다름없는데 기다리라고 함`); assert.ok(x.e >= 3 && x.g <= 15, at); assert.ok(!/^(우유|빵|두부|계란)$/.test(g.c), at); }
      if (v.kind === 'stock') { assert.ok(P <= x.u * .92 && x.e >= 2, at); assert.ok(v.n >= 1 && v.n <= 3, at); assert.ok(Object.values(g.m).every(y => P <= y.u * .92), `${at}: 다른 마트에서 늘 이 값인데 쟁이라고 함`); }
      assert.doesNotMatch(word(v) + why(v) + reason(R, g, m, v), /NaN|undefined|null|Infinity/, at);
    }
  }
});
// 4차 평가에서 지적받은 것: 답, 까닭, 눈금, 다른 마트 값, 긴 설명이 모두 같은 말을 하는지
test('답, 까닭, 눈금, 긴 설명이 같은 값과 같은 방향을 말한다', () => {
  const R = load(), seen = {};
  for (const g of R.goods) for (const m in g.m) for (const k of [1, 2, 3]) {
    const x = g.m[m], ps = x.p.filter(Boolean), lo = Math.min(...ps), hi = Math.max(...ps), list = [x.l, x.u, x.t, ...Object.values(g.m).map(y => y.l), ...Array.from({ length: 21 }, (_, i) => Math.round(lo * .6 + (hi * 1.2 - lo * .6) * i / 20))].filter(Boolean);
    for (const P of new Set(list)) {
      const v = verdict(g, m, P, k), w = word(v), y = why(v), z = gauge(g, v), q = reason(R, g, m, v), at = `${g.n} ${g.z} ${m} ${P}원 x${k}: ${w} / ${y.replace('\n', ' ')}`;
      seen[v.kind + '/' + v.why + (v.c ? '+c' : '')] = 1;
      if (/none|odd/.test(v.kind)) continue;
      const dots = [...z.matchAll(/<b>([\d,]+)원<\/b>/g)].map(a => +a[1].replaceAll(',', '')), amt = [...y.matchAll(/([\d,]+)원/g)].map(a => +a[1].replaceAll(',', ''));
      assert.ok(y.split('\n').every(l => l && l.length <= 24) && y.split('\n').length <= 2, at);
      // 까닭에 적은 값은 눈금의 점이거나, 지금 값과 어느 점의 차이다
      for (const a of amt) assert.ok(dots.some(d => Math.abs(d - a) <= 1 || Math.abs(Math.abs(d - P) - a) <= 1), `${at}: 까닭의 ${a}원이 눈금(${dots})에 없음`);
      if (/더 내렸어요|더 내린 때/.test(y)) { assert.match(w, /^급하면/, at); assert.ok(!/^(우유|빵|두부|계란)$/.test(g.c), at); }
      if (/^급하면/.test(w)) assert.equal(skin(v), 'wait', at);
      if (/비싸요/.test(y) && !/곳은 평소 더 비싸요/.test(y)) assert.doesNotMatch(w, /^사/, at);
      const near = Object.entries(g.m).filter(([n, o]) => n !== m && o.d >= x.d && o.l <= P * .92 && P - o.l >= 200);
      if (near.length && /stock|good|need/.test(v.kind)) { assert.ok(v.c && y.includes(v.c.m), `${at}: 더 싼 마트를 말하지 않음`); assert.equal(v.c.p, Math.min(...near.map(n => n[1].l)), at); assert.doesNotMatch(w, /^(사세요|사 두세요)$/, at); }
      if (/^(사세요|사 두세요)$/.test(w)) { assert.doesNotMatch(q, /까닭은 없/, at); assert.ok(P <= x.u * .92 + 1, at); assert.equal(skin(v), 'stock', at); }
      if (/^사도/.test(w)) assert.ok(P <= x.u * 1.02 + 1, `${at}: 평소보다 비싼 날인데 사도 된다고 함`);
      if (v.up) assert.equal(v.up, Object.entries(g.m).filter(([n, o]) => n !== m && P <= o.u * .92).length, at);
      assert.doesNotMatch(q + y + z + w, /NaN|undefined|null|Infinity|니다|\[object/, at);
      assert.equal(!!lead(g, v), !!g.ai); if (g.ai) assert.match(lead(g, v), WHO);
    }
  }
  assert.ok(Object.keys(seen).length > 12, Object.keys(seen).join());
});
const WHO = /^((ChatGPT|Gemini|Claude)( 등 AI [2-9]곳이|가)|AI \d곳이) 추천한 물건$/; // 추천한 AI는 아는 이름 하나와 수로 적는다
test('스티커 밑: 지금 스티커부터 끊이지 않고 할인이던 조사를 새것부터 거슬러 가고, 한 해 전 값은 그 조사의 값 그대로다', () => {
  const R = load(); assert.deepEqual([13, 28, 84, 349, 350, 364, 427].map(ago), ['2주 전', '1개월 전', '3개월 전', '11개월 전', '1년 전', '1년 전', '1년 전']);
  for (const g of R.goods) for (const m in g.m) {
    const j = g.m[m], a = under(j, m), y = below(j, m), at = `${g.n} ${g.z} ${m}`; if (!labelled(j)) { assert.deepEqual([a.length, y], [0, null], at); continue; } // 마지막 조사에 스티커가 하나도 없으면 모두 여기서 끝난다
    assert.deepEqual(a[0], [0, j.l], at); assert.equal(a.at(-1)[0], j.s[2], at); assert.ok(a.length <= j.s[0] && a.every(([d], i) => !i || d > a[i - 1][0]), at);
    for (const [d, p] of a) { const k = R.days.findIndex(x => (Date.parse(j.d) - Date.parse(x)) / 864e5 === d); assert.equal(j.p[k], p, at); assert.ok(R.deal.on[m].includes(R.days[k]), at); }
    if (!y) continue; assert.deepEqual(a[y.i], [y.n, y.p], at); assert.ok(y.i > 0 && y.p <= j.l * 1.02 && y.up === (y.p < j.l * .98), at); assert.equal(y.t, `${ago(y.n)}${y.p === j.l ? '에도' : '엔'} ${won(y.p)}`, at);
    if (y.up) assert.ok(a.every(([d]) => Math.abs(d - 365) >= Math.abs(y.n - 365)), `${at}: 한 해 전에 가장 가까운 조사`);
  }
});
test('할인 스티커의 답: 큰 답, 까닭, 짖는 수, 색, 몸짓이 같은 방향이고, 까닭에 적은 값은 눈금에 있다', () => {
  const R = load(), seen = {};
  for (const g of R.goods) for (const m in g.m) {
    const x = g.m[m], ps = x.p.filter(Boolean), lo = Math.min(...ps), hi = Math.max(...ps), list = [x.l, x.u, x.t, ...ps, ...Array.from({ length: 21 }, (_, i) => Math.round(lo * .6 + (hi * 1.2 - lo * .6) * i / 20))].filter(Boolean);
    for (const P of new Set(list)) {
      const a = answer(g, m, P, 1, true), { v, w, s: y, n, k, t } = a, q = reasonOf(R, g, m, a), at = `${g.n} ${g.z} ${m} ${P}원: ${w} / ${y.replace('\n', ' ')}`; if (/none|odd/.test(v.kind)) continue; seen[t || v.kind] = 1;
      assert.ok(y.split('\n').every(l => l && l.length <= 24) && y.split('\n').length <= 2, at); assert.doesNotMatch(w + y + q + a.lead, /NaN|undefined|null|Infinity|니다|\[object/, at); assert.ok(a.deal);
      if (!t) { assert.match(v.kind, /^(go|wait)$/, at); assert.deepEqual([w, y, n, k], [word(v), why(v), 2, skin(v)], at); assert.ok(P < x.u * .98, `${at}: 평소 값인데 스티커를 말하지 않음`); continue; }
      assert.equal(n, /same|up/.test(t) ? 2 : 1, at); assert.equal(k, n === 2 ? 'wait' : t === 'real' ? 'stock' : 'need', at); assert.match(a.act, n === 2 ? /^(tear|bark)$/ : /^(dance|hold|stack)$/, at); assert.equal(/진짜 할인/.test(w), t === 'real' && P <= x.u * .92, at); if (g.ai) assert.match(a.lead, WHO, at); if (/올랐어요$/.test(w)) assert.ok(a.y.up && a.y.p < P * .98 && y.includes(`${a.y.t}이었어요`), at); if (/^1년 넘게/.test(w)) assert.ok(x.s[2] > 365, at);
      if (w === '늘 이 값이에요') assert.ok(ps.filter(p => Math.abs(p - P) <= P * .04).length >= ps.length * .8, at); if (t === 'real') assert.ok(!Object.entries(g.m).some(([o, z]) => o !== m && z.d >= x.d && z.l <= P * .85 && P - z.l >= 500 && v.kind === 'go'), at); assert.equal(many(a), v.kind === 'stock' ? v.n : 1, at);
      const dots = [...gauge(g, v).matchAll(/<b>([\d,]+)원<\/b>/g)].map(z => +z[1].replaceAll(',', '')); for (const z of [...y.matchAll(/([\d,]+)원/g)].map(z => +z[1].replaceAll(',', ''))) assert.ok([...dots, x.u, a.y?.p].some(d => Math.abs(d - z) <= 1 || Math.abs(Math.abs(d - P) - z) <= 1), `${at}: 까닭의 ${z}원이 눈금(${dots})에 없음`);
      if (/번 중/.test(y)) assert.ok(y.includes(`${x.n}번 중 ${x.s[0]}번`) && x.s[0] <= x.n && x.n === ps.length, at);
    }
    // 마지막 조사 값의 답: 스티커가 붙어 있던 값만 스티커로 답한다
    assert.equal(survey(g, m).deal, labelled(x)); if (!labelled(x)) assert.equal(survey(g, m).w, word(verdict(g, m, x.l)));
  }
  for (const t of ['up', 'same', 'bit', 'real']) assert.ok(seen[t], t);
  assert.equal(answer(G, '가', 5000, 2, true).deal, false, '1+1이면 행사로 답한다');
});
test('할인 스티커가 붙은 값으로 보낸 주소는 그대로 돌아온다', () => { const me = { m: '가', p: 8000, k: 1, t: '1225', y: 1 }; assert.match(pack(D, me), /p8000x1t1225$/); assert.deepEqual(unpack(D, pack(D, me)).one, me); assert.equal(unpack(D, '#m0p8000x1').one.k, 1); });
test('목록에서 내가 본 값으로 다시 열 주소', () => {
  assert.match(noteRow(D, { g: '1', m: '가', p: 10000, d: days[15], s: 5000, q: 10000, k: 2 }, false, () => 'g/1.html#m0'), /href="g\/1\.html#m0my"/);
  assert.match(noteRow(D, { g: '1', m: '가', p: 10000, d: days[15] }, false, () => 'g/1.html#m0'), /href="g\/1\.html#m0"/);
});
test('만든 페이지에 빈 값이나 옛말이 없다', () => {
  for (const f of ['index.html', 'find.html', 'quiz.html', 'list.html', 'value.html', 'deal.html', 'item.html', 'llms.txt', 'g/143.html', 'g/1304.html', 'og.json']) if (existsSync(`site/${f}`)) assert.doesNotMatch(readFileSync(`site/${f}`, 'utf8').replace(/<script[\s\S]*?<\/script>/g, ''), /\[object|undefined|NaN|버티면|딱지/, f);
});
test('같은 물건 같은 값이면 어느 마트에서 봐도 답이 같다. 다르면 그 마트의 기록 때문이다', () => {
  const R = load(), buy = v => /stock|good/.test(v.kind);
  for (const g of R.goods) for (const P of new Set(Object.values(g.m).map(x => x.l))) {
    const a = Object.keys(g.m).map(m => verdict(g, m, P)).filter(v => v.kind !== 'odd'); if (!a.some(buy)) continue;
    for (const v of a) if (!buy(v)) assert.match(v.why, /^(held|fresh|full|last|over|bit|else|go|enough|stay)$/, `${g.n} ${P}원: ${v.why}`);
  }
});

test('AI 추천을 보여 주는 곳마다 그 GenRank 질문으로 가는 링크가 첫 HTML에 있다', { skip: !existsSync('site/index.html') }, () => {
  const R = load(), T = tally(R), h = readFileSync('site/index.html', 'utf8'), known = readFileSync('data/ai.json', 'utf8');
  const li = h.match(/<li class="ai">.*?<\/li>/gs) || [];
  assert.ok(li.length >= T.now.length); for (const x of li) assert.match(x, /class="gr" href="https:\/\/www\.genrank\.com\/ko-kr\/q\/[\w-]+"[^>]*>AI \d곳 추천</);
  // 크게 적은 개수와 "싸요"가 붙은 줄 수가 같다
  assert.equal(li.filter(x => /(?:원 싸요|반값이에요)</.test(x)).length, T.now.length);
  for (const g of R.goods) {
    const p = readFileSync(`site/g/${g.id}.html`, 'utf8');
    if (g.ai) { assert.equal(p.split(`href="https://www.genrank.com/ko-kr/q/${g.ai.q[0][0]}"`).length, 3, g.n); assert.ok(known.includes(`"${g.ai.q[0][0]}"`), g.n); }
    else assert.ok(!/ko-kr\/q\//.test(p), g.n);
  }
  for (const q of R.qs) assert.ok(readFileSync('site/find.html', 'utf8').includes(`https://www.genrank.com/ko-kr/q/${q.s}"`) || !q.i.some(([id]) => R.goods.find(g => g.id === id)?.ai), q.s);
});
test('덥수의 몸짓은 큰 답과 짝이 맞고, dog.js에 모두 있다', { skip: !existsSync('site/data.json') }, () => {
  const R = load(), src = readFileSync('web/dog.js', 'utf8'), known = [...src.match(/const FACE = \{([^}]*)\}/)[1].matchAll(/(\w+):/g)].map(m => m[1]);
  const want = { '사 두세요': 'stack', 사세요: 'dance', '사도 돼요': 'hold', 기다리세요: 'wait', 비싸요: 'bark', '맞는 값인가요?': 'tilt', '얼마예요?': 'tilt' };
  for (const g of R.goods) for (const m in g.m) for (const k of [.3, .6, .8, .92, 1, 1.05, 1.2, 3]) {
    const v = verdict(g, m, Math.round(g.m[m].u * k)), w = word(v), a = act(v); assert.ok(known.includes(a), `${a} 몸짓이 없음`);
    assert.equal(a, want[w] || (/^급하면/.test(w) ? 'wait' : /만 사세요$/.test(w) ? 'hold' : 'pull'), `${g.n} ${m} ${w}`);
  }
  for (const a of ['stack', 'dance', 'hold', 'wait', 'bark', 'pull', 'tilt', 'fetch', 'listen', 'yes', 'no', 'peek', 'shake']) assert.ok(known.includes(a), `${a} 몸짓이 없음`);
  // 여러 개 사 두라고 할 때는 둘이나 셋. 덥수가 그 수만큼 놓는다
  const many = new Set(R.goods.flatMap(g => Object.keys(g.m).flatMap(m => [.4, .5, .6, .7, .8].map(k => verdict(g, m, Math.round(g.m[m].u * k)))).filter(v => v.kind === 'stock').map(v => v.n))); assert.ok([...many].every(n => n === 2 || n === 3), [...many].join());
});
test('덥수의 더미: 쏟아지는 수, 남는 수, 막대가 모두 계산과 같다', { skip: !existsSync('site/index.html') }, () => {
  const R = load(), T = tally(R), h = readFileSync('site/index.html', 'utf8'), { k, g, n, s } = JSON.parse(h.match(/id="lit">(.*?)<\/script>/s)[1]), d = s.now.d, f = s[h.match(/data-set="(\w+)"/)[1]].d;
  assert.equal(n, T.all); assert.equal(new Set(g.map(x => x[0])).size, g.length); assert.ok(g.every(x => R.goods.some(y => y.id === x[0])));
  for (const [name] of k) assert.ok(existsSync(`web/img/goods/${name}.webp`), name);
  for (const x of Object.values(s)) for (const [, , a] of x.d) for (const i of a) assert.ok(g[i]);
  assert.deepEqual(d.at(-1)[2].map(i => g[i][0]).sort(), T.now.map(x => x.g.id).sort());
  assert.deepEqual([...h.matchAll(/<i style="--v:(\d+)"/g)].map(m => +m[1]), f.map(x => x[3] ?? x[2].length));
});
test('앱을 이루는 코드는 모두 신호 없이도 열리게 저장한다', { skip: !existsSync('site/sw.js') }, () => {
  const sw = readFileSync('site/sw.js', 'utf8'), img = JSON.parse(sw.match(/IMG = (\[.*?\])/)[1]); assert.ok(img.length > 40);
  assert.equal(new Set(img).size, img.length, '같은 파일을 두 번 적으면 브라우저가 저장을 통째로 그만둔다');
  // 하나라도 없는 파일이어도 그렇다
  for (const f of [...img, ...sw.match(/CORE = \[(.*?)\.\.\.\[/)[1].match(/[\w-]+\.html/g), ...sw.match(/\.\.\.\[(.*?)\]\.map/)[1].match(/[\w.-]+/g)]) assert.ok(existsSync(`site/${f}`), f);
  for (const f of ['app.js', 'dog.js', 'heap.js', 'core.js', 'art.js', 'style.css']) { assert.ok(sw.includes(`'${f}'`), f); assert.ok(existsSync(`site/${f}`), f); }
  for (const f of ['app.js', 'heap.js']) for (const [, u] of readFileSync(`site/${f}`, 'utf8').matchAll(/(?:from|import\() ?'(\.\/[^']+)'/g)) assert.match(u, /\?v=[0-9a-f]{8}$/, `${f}: ${u}`);
});
test('설명서의 그림과 파일 링크가 모두 있고, 물결표 사이의 글에 줄이 그어지지 않는다', { skip: !existsSync('README.md') }, () => {
  for (const f of ['README.md', 'docs/how.md', 'docs/more.md', 'docs/phone.md']) {
    const s = readFileSync(f, 'utf8'), at = f.includes('/') ? 'docs/' : '';
    for (const [, u] of s.matchAll(/\]\((?!https?:|#)([^)\s]+)\)/g)) assert.ok(existsSync(at + u.split('#')[0]), `${f}: ${u}`);
    for (const l of s.replace(/```[\s\S]*?```/g, '').split('\n')) assert.ok(l.replace(/`[^`]*`/g, '').split('~').length < 3, `${f}: ${l.slice(0, 60)}`); // GitHub는 한 문단의 물결표 둘 사이를 지운 글로 본다
  }
});
