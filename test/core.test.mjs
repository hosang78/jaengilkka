import test from 'node:test';
import assert from 'node:assert/strict';
import { verdict, reason, brief, word, sortPicks, questionHtml, plan, noteRow, esc, daily, chart, lowText, oneStop, tally, proof, ask, worth, record, audit, usual, buyUnder } from '../web/core.js';
import { KIND, PROPS } from '../web/art.js';
const days = Array.from({ length: 16 }, (_, i) => new Date(Date.UTC(2026, 0, 2 + i * 14)).toISOString().slice(0, 10));
const j = (k, o) => ({ u: 10000, l: 10000, d: days[15], n: 16, w: 30, min: 5000, p: days.map((_, i) => i % 5 ? 10000 : 5000), k, ...o });
const G = { id: '1', n: '시험 치약', z: '3개', c: '치약', h: '위생용품', q: 3, b: 1, v: 'EA', ai: null, m: { 가: j('sale', { t: 5000, e: 3, g: 10, r: 4 }), 나: j('flat', { min: 10000, p: days.map(() => 10000) }) } };
const D = { days, marts: [['가', '가마트'], ['나', '나마트']], goods: [G], qs: [], week: days[15], nq: 1, na: 6, bt: { n: 4, ok: 3 } };
const kindOf = (g, m, p) => verdict(g, m, p).kind;

test('가격표 숫자에 따라 답이 바뀐다', () => {
  assert.equal(verdict(G, '가', 10000).why, 'full');
  assert.equal(kindOf(G, '가', 5000), 'stock');
  assert.equal(verdict(G, '가', 8000).why, 'more');
  assert.equal(kindOf(G, '가', 8000), 'good', '보통보다 싸면 사지 말라고 하지 않는다');
  assert.equal(kindOf(G, '나', 10000), 'need');
  assert.equal(verdict(G, '나', 11000).why, 'over');
});
test('다른 마트가 훨씬 싸면 그곳을 알린다', () => {
  const g = { ...G, m: { ...G.m, 나: j('flat', { l: 6000, u: 6000, p: days.map(() => 6000) }) } }, v = verdict(g, '가', 10000);
  assert.equal(v.kind, 'go'); assert.equal(v.o.p, 6000); assert.match(word(v), /^나[가이] 더 싸요$/);
  assert.equal(verdict(g, '가', 6300).why, 'same', '다른 마트의 보통 값과 비슷하면 쟁이라고 하지 않는다');
  assert.notEqual(kindOf(G, '가', 10000), 'go');
});
test('빈 값, 없는 마트, 이상한 값', () => {
  assert.equal(kindOf(G, '가', 0), 'none');
  assert.equal(verdict(G, '다', 1000), null);
  assert.equal(kindOf(G, '가', 100), 'odd'); assert.equal(kindOf(G, '가', 999999), 'odd');
  assert.match(word(verdict(G, '가', 100)), /맞나요/);
});
test('사 둘 개수는 다음 할인까지, 길어도 석 달 쓸 만큼', () => {
  assert.equal(verdict(G, '가', 5000, 4).n, 3);
  assert.equal(verdict(G, '가', 5000, 4).save, 15000);
  const rare = { ...G, m: { ...G.m, 가: { ...G.m['가'], g: 32 } } };
  assert.equal(verdict(rare, '가', 5000, 4).n, 3);
  assert.equal(kindOf(rare, '가', 10000), 'need', '할인이 드물면 기다리라고 하지 않는다');
});
test('설명에 빈 값이 새지 않는다', () => {
  for (const m of ['가', '나']) for (const p of [0, 1, 5000, 8000, 10000, 20000, 90000]) assert.doesNotMatch(word(verdict(G, m, p)) + reason(D, G, m, verdict(G, m, p)) + brief(verdict(G, m, p)) + chart(D, G, m, p) + noteRow(D, { g: '1', m, s: p }, false, () => 'x'), /NaN|undefined|null|Infinity/);
});
test('질문의 물건을 나누고, 없으면 안내한다', () => {
  const q = { s: 'x', t: '질문', n: 6, i: [['1', 3], ['없는것', 2]] };
  assert.equal(sortPicks(D, q, '가').wait.length, 1); assert.equal(sortPicks(D, q, '가').all, 1);
  assert.match(questionHtml(D, { ...q, i: [] }, '가', () => ''), /조사에는 없어요/);
});
test('이름에 든 기호는 글자로만 나온다', () => assert.equal(esc('<b>"&'), '&lt;b&gt;&quot;&amp;'));
test('그 무렵 보통 값은 가장 자주 나온 값, 횟수가 같으면 비싼 쪽', () => { assert.equal(usual([5, 9, 9, 5]), 9); assert.equal(usual([5, 5, 0, 9]), 5); });

import { existsSync, readFileSync } from 'node:fs';
test('집에 남은 것은 빼고 센다', () => {
  const v = verdict(G, '가', 5000, 4);
  assert.match(plan(G, v, 4, 1), /2<\/b>개면 12주/);
  assert.match(plan(G, v, 4, 9), /집에 있는 걸로/);
  assert.equal(plan(G, verdict(G, '가', 8000), 4, 0), '');
});
test('기록은 가격표보다 쌌던 때를 센다', () => {
  const g = { ...G, m: { 가: { ...G.m['가'], p: [5000, 0, 8000, 8000, 9000] } } };
  assert.match(lowText(g, '가', 8000), /1번/);
  assert.match(lowText(g, '가', 5000), /싼 적이 없어요/);
  assert.match(chart({ ...D, days: days.slice(0, 5) }, g, '가', 8000), /data-v="5000,0,8000,8000,9000"/);
});
test('한 곳에서 산 값은 모두 조사된 마트만 견준다', () => assert.equal(oneStop(D, [{ g: '1', m: '가' }]), ''));
test('오래 못 두는 물건은 쟁이라고도 기다리라고도 하지 않는다', () => { const g = { ...G, c: '우유' }; assert.equal(kindOf(g, '가', 5000), 'good'); assert.equal(kindOf(g, '가', 10000), 'need'); });
test('물건마다 그림이 있다', { skip: !existsSync('site/data.json') }, () => {
  for (const k of [...KIND.map(k => k[0]), ...PROPS]) assert.ok(existsSync(`web/img/goods/${k}.webp`), k);
  for (const g of JSON.parse(readFileSync('site/data.json', 'utf8')).goods) assert.ok(KIND.some(k => k[2].test(g.c)), g.c);
});
test('오늘의 문제는 같은 날이면 같고, 정답은 기록과 맞는다', { skip: !existsSync('site/data.json') }, () => {
  const R = JSON.parse(readFileSync('site/data.json', 'utf8')), key = q => q.map(x => x.g.id + x.m + x.i).join();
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
  const R = JSON.parse(readFileSync('site/data.json', 'utf8')), t = tally(R);
  assert.equal(t.all, R.goods.filter(g => g.ai).length);
  assert.ok(t.now.every(x => x.g.ai && /stock|good/.test(x.v.kind) && x.v.j.d === R.days.at(-1)), '지난 조사 값을 지금 싸다고 하지 않는다');
  assert.match(proof(R, R.goods.find(g => g.ai)), /genrank\.com/);
  assert.ok(daily(R, '2026-12-24').every(x => x.g.ai));
  assert.match(ask(R.goods.find(g => g.ai)), /^AI(가 가성비라고 한| \d개가 말한)/);
});

test('반년 넘게 할인이 없으면 기다리라고 하지 않는다', () => {
  const q = { ...G, m: { ...G.m, 가: { ...G.m['가'], r: 30 } } };
  assert.equal(kindOf(q, '가', 10000), 'need');
  assert.match(reason(D, q, '가', verdict(q, '가', 10000)), /7개월/);
});

test('가성비: 같은 제품만, 견줄 제품이 둘은 있을 때만 따진다', () => {
  const R = JSON.parse(readFileSync('site/data.json', 'utf8')), A = audit(R);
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

// 평가에서 지적받은 모순이 다시 나오지 않는지, 모든 상품과 마트를 가격을 바꿔 가며 훑는다
test('모든 상품·마트에서 답이 서로 어긋나지 않는다', () => {
  const R = JSON.parse(readFileSync('site/data.json', 'utf8'));
  for (const g of R.goods) for (const m in g.m) {
    const x = g.m[m], ps = x.p.filter(Boolean), lo = Math.min(...ps), hi = Math.max(...ps);
    for (let i = 0; i <= 24; i++) {
      const P = Math.round(lo * .8 + (hi * 1.15 - lo * .8) * i / 24), v = verdict(g, m, P), at = `${g.n} ${g.z} ${m} ${P}원`;
      const far = Object.entries(g.m).some(([k, y]) => k !== m && y.l <= P * .85 && P - y.l >= 500);
      assert.equal(/stock|good/.test(v.kind), v.kind !== 'odd' && P <= x.u * .92 && !far, `${at}: 노란 구간과 답이 다름`);
      if (v.kind !== 'odd' && Math.abs(P - buyUnder(g, m)) > 1) assert.equal(/stock|good/.test(v.kind), P < buyUnder(g, m), `${at}: 노란 구간 끝 ${buyUnder(g, m)}`);
      if (v.kind !== 'odd') assert.equal(v.kind === 'go', far, `${at}: 다른 마트가 훨씬 싸면 꼭 알린다`);
      if (v.why === 'full') { assert.ok(P > x.u * .92, `${at}: 보통보다 싼데 기다리라고 함`); assert.ok(x.e >= 3 && x.g <= 15, at); assert.ok(!/^(우유|빵|두부|계란)$/.test(g.c), at); }
      if (v.kind === 'stock') { assert.ok(P <= x.u * .92 && x.e >= 2, at); assert.ok(v.n * 4 <= 12, at); assert.ok(Object.values(g.m).every(y => P <= y.u * .92), `${at}: 다른 마트에서 늘 이 값인데 쟁이라고 함`); }
      assert.doesNotMatch(word(v) + brief(v) + reason(R, g, m, v), /NaN|undefined|null|Infinity/, at);
    }
  }
});
