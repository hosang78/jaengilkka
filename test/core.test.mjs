import test from 'node:test';
import assert from 'node:assert/strict';
import { verdict, reason, brief, word, sortPicks, questionHtml, plan, noteRow, esc, daily, chart, lowText, oneStop, WORD, tally, proof, ask, worth, record, audit } from '../web/core.js';
import { KIND, PROPS } from '../web/art.js';
const days = Array.from({ length: 16 }, (_, i) => new Date(Date.UTC(2026, 0, 2 + i * 14)).toISOString().slice(0, 10));
const j = (k, o) => ({ u: 10000, l: 10000, d: days[15], n: 16, w: 30, min: 5000, p: days.map(() => 10000), k, ...o });
const G = { id: '1', n: '시험 치약', z: '3개', c: '치약', h: '위생용품', q: 3, b: 1, v: 'EA', ai: null, m: { 가: j('sale', { t: 5000, e: 2, g: 15, o: [3, 9] }), 나: j('flat', { min: 10000 }) } };
const D = { days, marts: [['가', '가마트'], ['나', '나마트']], goods: [G], qs: [], week: days[15], nq: 1, na: 6 };

test('가격표 숫자에 따라 답이 바뀐다', () => {
  assert.equal(verdict(G, '가', 10000).kind, 'wait');
  assert.equal(verdict(G, '가', 5000).kind, 'stock');
  assert.equal(verdict(G, '가', 5100).kind, 'stock');
  assert.equal(verdict(G, '가', 8000).why, 'more');
  assert.equal(verdict(G, '나', 10000).kind, 'need');
  assert.equal(verdict(G, '나', 7000).kind, 'stock');
  assert.equal(verdict(G, '나', 12000).why, 'over');
});
test('빈 값과 없는 마트', () => {
  assert.equal(verdict(G, '가', 0).kind, 'none');
  assert.equal(verdict(G, '다', 1000), null);
  assert.equal(word(G, verdict(G, '가', 0).kind), WORD.none);
});
test('사 둘 개수는 다음 할인까지 쓸 만큼', () => {
  assert.equal(verdict(G, '가', 5000, 4).n, 4);
  assert.equal(verdict(G, '가', 5000, 15).n, 1);
  assert.equal(verdict(G, '가', 5000, 4).save, 20000);
});
test('설명에 빈 값이 새지 않는다', () => {
  for (const m of ['가', '나']) for (const p of [1, 5000, 8000, 10000, 20000]) assert.doesNotMatch(reason(D, G, m, verdict(G, m, p)) + brief(verdict(G, m, p)) + chart(D, G, m, p) + noteRow(D, { g: '1', m }, false, () => 'x'), /NaN|undefined|null|Infinity/);
});
test('질문의 물건을 셋으로 나누고, 없으면 안내한다', () => {
  const q = { s: 'x', t: '질문', n: 6, i: [['1', 3], ['없는것', 2]] };
  assert.equal(sortPicks(D, q, '가').wait.length, 1);
  assert.match(questionHtml(D, { ...q, i: [] }, '가', () => ''), /조사에는 없어요/);
});
test('이름에 든 기호는 글자로만 나온다', () => assert.equal(esc('<b>"&'), '&lt;b&gt;&quot;&amp;'));

import { existsSync, readFileSync } from 'node:fs';
test('집에 남은 것은 빼고 센다', () => {
  const v = verdict(G, '가', 5000, 4);
  assert.match(plan(G, v, 4, 1), /3<\/b>개면/);
  assert.match(plan(G, v, 4, 9), /집에 있는 걸로/);
  assert.equal(plan({ ...G, c: '두부' }, v, 4, 0), '');
});
test('기록은 가격표보다 쌌던 때를 센다', () => {
  const g = { ...G, m: { 가: { ...G.m['가'], p: [5000, 0, 8000, 8000, 9000] } } };
  assert.match(lowText(g, '가', 8000), /1번/);
  assert.match(lowText(g, '가', 5000), /싼 적이 없어요/);
  assert.match(chart({ ...D, days: days.slice(0, 5) }, g, '가', 8000), /data-v="5000,0,8000,8000,9000"/);
});
test('한 곳에서 산 값은 모두 조사된 마트만 견준다', () => assert.equal(oneStop(D, [{ g: '1', m: '가' }]), ''));
test('오래 못 두는 물건은 많이 사라고 하지 않는다', () => assert.doesNotMatch(word({ ...G, c: '두부' }, 'stock'), /많이/));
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
  assert.ok(t.now.every(x => x.g.ai && x.v.kind === 'stock'));
  assert.match(proof(R, R.goods.find(g => g.ai)), /genrank\.com/);
  assert.ok(daily(R, '2026-12-24').every(x => x.g.ai));
  assert.match(ask(R.goods.find(g => g.ai)), /^AI(가 가성비라고 한| \d개가 말한)/);
});

test('반년 넘게 할인이 없으면 기다리라고 하지 않는다', () => {
  const q = { ...G, m: { 가: { ...G.m['가'], r: 30 } } };
  assert.equal(verdict(q, '가', 10000).kind, 'need');
  assert.equal(verdict(q, '가', 5000).kind, 'stock');
  assert.match(reason(D, q, '가', verdict(q, '가', 10000)), /7개월 전/);
});

test('AI가 말한 가성비: 같은 양의 값으로 가장 쌀 때만 맞다', () => {
  const R = JSON.parse(readFileSync('site/data.json', 'utf8')), A = audit(R);
  assert.ok(A.ok <= A.n);
  for (const { g, at } of A.a) for (const { m, w } of at) {
    assert.equal(worth(R, g, m, w.lim).ok, true, `${g.n} ${m}: 경계 값에서는 맞아야 한다`);
    assert.equal(worth(R, g, m, w.lim + 20).ok, false);
    assert.equal(w.foe.g.c, g.c); assert.ok(w.foe.g.m[m]); assert.notEqual(w.foe.g.ai?.line, g.ai.line);
    const r = record(R, g, m); assert.ok(r.yes <= r.n);
    assert.ok(g.ai.v.every(v => v[1].length <= 80 && v[2]), '한마디는 짧게, 질문 주소와 함께');
  }
});
