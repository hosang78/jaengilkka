import test from 'node:test';
import assert from 'node:assert/strict';
import { useDays, week, sheet, dealText, hold, holdSay, soon, ics, pack, unpack, each, duoHtml, match, weeksHtml, movedHtml, limText, verdict, reason, brief, word, sortPicks, questionHtml, plan, noteRow, esc, daily, chart, oneStop, won, tally, proof, ask, worth, record, audit, usual, buyUnder } from '../web/core.js';
import { KIND, PROPS } from '../web/art.js';
const days = Array.from({ length: 16 }, (_, i) => new Date(Date.UTC(2026, 0, 2 + i * 14)).toISOString().slice(0, 10));
const j = (k, o) => ({ u: 10000, l: 10000, d: days[15], n: 16, w: 30, min: 5000, p: days.map((_, i) => i % 5 ? 10000 : 5000), k, ...o });
const G = { id: '1', n: '시험 치약', z: '3개', c: '치약', h: '위생용품', q: 3, b: 1, v: 'EA', ai: null, m: { 가: j('sale', { t: 5000, e: 3, g: 10, r: 4 }), 나: j('flat', { min: 10000, p: days.map(() => 10000) }) } };
const D = { days, marts: [['가', '가마트'], ['나', '나마트']], goods: [G], qs: [], week: days[15], nq: 1, na: 6, bt: { n: 4, ok: 3 } };
useDays(D);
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
  assert.equal(v.kind, 'go'); assert.equal(v.o.p, 6000); assert.match(word(v), /^나[가이] 더 싸요$/);
  assert.equal(verdict(g, '가', 6300).why, 'same', '다른 마트의 보통 값과 비슷하면 쟁이라고 하지 않는다');
  assert.equal(verdict(g, '가', 6900).why, 'else', '다른 마트에서 늘 더 싸면 사도 좋다고 하지 않는다');
  assert.notEqual(kindOf(G, '가', 10000), 'go');
});
test('더 오래된 조사 값이나, 여기서도 나오는 값으로는 다른 마트에 보내지 않는다', () => {
  const na = j('flat', { l: 6000, u: 6000, p: days.map(() => 6000) });
  assert.equal(kindOf({ ...G, m: { 가: j('flat', { min: 10000, p: days.map(() => 10000) }), 나: { ...na, d: days[14] } } }, '가', 10000), 'need', '앞선 조사 값');
  assert.equal(verdict({ ...G, m: { ...G.m, 나: na } }, '가', 10000).why, 'full', '여기도 할인하면 더 싸다');
  const now = { ...G, m: { 가: { ...G.m['가'], l: 6000 }, 나: na } };
  assert.equal(verdict(now, '가', 9000).why, 'last'); assert.match(brief(verdict(now, '가', 9000)), /여기서 6,000원/);
});
test('1+1은 실제로 받는 개수와 내는 돈으로 답한다', () => {
  const v = verdict(G, '가', 5000, 4, 1, 2);
  assert.equal(v.n, 2); assert.equal(v.save, 10000); assert.match(plan(G, v, 4, 1), /2개.*더 사면 3개로 12주/s); assert.match(plan(G, v, 4, 1), /1\+1 1번, 내는 돈은 10,000원/);
  assert.equal(kindOf(G, '가', 1500), 'odd'); assert.notEqual(verdict(G, '가', 1500, 4, 0, 2).kind, 'odd', '행사로 나눈 값은 의심하지 않는다');
  assert.equal(each({ p: 10000, k: 2 }), 5000); assert.equal(each({ p: 9000, k: 3 }), 6000);
});
test('집에 충분하면 큰 답도 사지 말라고 한다', () => { const v = verdict(G, '가', 5000, 4, 3); assert.equal(v.why, 'enough'); assert.match(word(v), /충분/); assert.match(plan(G, v, 4, 3), /충분/); });
test('버티기: 이 값이 된 날부터 반년, 잘된 때와 안 된 때를 모두 센다', () => {
  const h = hold(D, G, '가', 10000);
  assert.equal(D.days[h.at.i], days[11]); assert.equal(h.at.win, 15); assert.equal(h.at.weeks, 8); assert.equal(h.ok, h.n);
  assert.match(holdSay(D, G, '가', 10000, h)[0], /^5,000원 됐어요/);
  const f = hold(D, G, '나', 10000); assert.equal(f.ok, 0); assert.match(holdSay(D, G, '나', 10000, f)[0], /안 내렸어요/);
  assert.equal(hold(D, G, '가', 30000).at, null);
  // 그 값이던 날이 없으면 실제 값을 적고 횟수를 말하지 않는다
  const x = hold(D, G, '가', 7000), t = holdSay(D, G, '가', 7000, x); assert.ok(x.from); assert.equal(x.n, 0); assert.match(t[1], /10,000원에서/); assert.match(t[2], /이 값이던 날은 없었어요\. 이보다 2,000원 싸요/);
  assert.match(holdSay(D, G, '나', 7000, hold(D, G, '나', 7000))[0], /싼 적이 없어요/);
});
test('보낸 값은 행사와 날짜까지 그대로 돌아온다', () => {
  const me = { m: '나', p: 14900, k: 2, t: '1225' }, fr = { m: '가', p: 8000, k: 1, t: '1224' }, x = unpack(D, pack(D, me, fr));
  assert.deepEqual(x.one, me); assert.deepEqual(x.two, fr);
  assert.equal(unpack(D, '#g12m0p14900').one.p, 14900); assert.equal(unpack(D, '#m0').one, null); assert.equal(unpack(D, '#m9p1'), null); assert.equal(unpack(D, '#<script>'), null);
  assert.match(duoHtml(D, fr, me), /내 쪽이 하나에 <b>550원<\/b> 싸요.*친구 8,000원, 나 14,900원/s); assert.doesNotMatch(duoHtml(D, fr, null), /싸요/);
});
test('달력 파일: 한 줄 75바이트, 사흘 뒤부터', () => {
  const d = soon(G, '가', '2026-08-02'); assert.ok(d >= '2026-08-05', d);
  const t = ics(D, G, '가', d, 'https://hosang78.github.io/jaengilkka/g/1.html#m0', '20260802T000000Z');
  assert.ok(t.split('\r\n').every(l => Buffer.byteLength(l) <= 75)); assert.match(t, /BEGIN:VALARM/); assert.equal(soon(G, '나', '2026-08-02'), '');
});
test('이름의 낱말과 용량이 섞여도 찾는다', () => { assert.ok(match(G, '치약 시험')); assert.ok(match(G, '시험 치약 3개')); assert.ok(!match(G, '칫솔')); });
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
  const v = verdict(G, '가', 5000, 4, 1);
  assert.match(plan(G, v, 4, 1), /2개<\/b>더 사면 3개로 12주/);
  assert.match(plan(G, verdict(G, '가', 5000, 4, 9), 4, 9), /집에 있는 걸로/);
  assert.equal(plan(G, verdict(G, '가', 8000), 4, 0), '');
});
test('2+1은 가격표 값 그대로 더한다', () => { assert.match(plan(G, verdict(G, '가', each({ p: 7400, k: 3 }), 4, 0, 3), 4, 0, 7400), /2\+1 1번, 내는 돈은 14,800원/); assert.equal(dealText({ p: 7400, k: 3 }), '2+1, 3개에 14,800원'); assert.equal(dealText({ p: 7400, k: 1 }), ''); });
test('이번 주 한 장: 세 칸에 서로 다른 물건, 말과 기록이 맞는다', () => {
  const R = load(), w = week(R), all = w.flatMap(x => x.a);
  assert.equal(new Set(all.map(x => x.g.id)).size, all.length); assert.ok(w.every(x => x.a.length)); assert.equal(w.reduce((n, x) => n + x.n, 0), tally(R).all);
  assert.ok(w[2].a.every(x => hold(R, x.g, x.m, x.v.P).ok === 0), '안 내린다고 한 것은 내린 적이 없다');
  assert.doesNotMatch(sheet(R, () => ''), /NaN|undefined|null/);
});
test('한 곳에서 산 값은 모두 조사된 마트만 견준다', () => assert.equal(oneStop(D, [{ g: '1', m: '가' }]), ''));
test('오래 못 두는 물건은 쟁이라고도 기다리라고도 하지 않는다', () => { const g = { ...G, c: '우유' }; assert.equal(kindOf(g, '가', 5000), 'good'); assert.equal(kindOf(g, '가', 10000), 'need'); });
test('물건마다 그림이 있다', { skip: !existsSync('site/data.json') }, () => {
  for (const k of [...KIND.map(k => k[0]), ...PROPS]) assert.ok(existsSync(`web/img/goods/${k}.webp`), k);
  for (const g of JSON.parse(readFileSync('site/data.json', 'utf8')).goods) assert.ok(KIND.some(k => k[2].test(g.c)), g.c);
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
    const x = g.m[m], ps = x.p.filter(Boolean), lo = Math.min(...ps), hi = Math.max(...ps), under = buyUnder(g, m);
    for (let i = 0; i <= 24; i++) {
      const P = Math.round(lo * .8 + (hi * 1.15 - lo * .8) * i / 24), v = verdict(g, m, P), at = `${g.n} ${g.z} ${m} ${P}원`;
      const buy = /stock|good/.test(v.kind);
      if (buy) { assert.ok(P <= mid(Object.values(g.m).map(y => y.u)) * .92 + 1, `${at}: 마트들의 보통 값인데 사라고 함`); assert.ok(!Object.entries(g.m).some(([k, y]) => k !== m && P > y.u * 1.08), `${at}: 다른 마트에서 늘 더 싼데 사라고 함`); }
      if (v.kind !== 'odd' && Math.abs(P - under) > 10) assert.equal(buy, P < under, `${at}: 노란 구간 끝 ${under}`);
      if (v.kind === 'go') { assert.ok(g.m[v.o.m].d >= x.d, `${at}: 더 오래된 값으로 보냄`); assert.ok(v.o.p <= P * .85 && (x.l > v.o.p * 1.05 || x.l > P * .85 || P - x.l < 500 || hold(R, g, m, P).ok * 2 < hold(R, g, m, P).n), `${at}: 여기도 그 값인데 다른 곳으로 보냄`); }
      if (/할인이 드물/.test(brief(v))) assert.ok(x.p.filter(Boolean).filter(y => y < P * .96).length < 5 || x.p.filter(Boolean).slice(-6).some(y => y < P * .96), `${at}: 오른 물건인데 할인이 드물다고 함`);
      { const h = hold(R, g, m, P), z = holdSay(R, g, m, P, h).join(); assert.doesNotMatch(z, /NaN|undefined|null/, at); assert.ok(h.ok <= h.n, at); if (h.n > 1 && buy) assert.ok(h.ok * 2 <= h.n, `${at}: 버티면 더 싸진 때가 많은데 사라고 함`); if (h.n > 1 && /full|last/.test(v.why)) assert.ok(h.ok * 2 >= h.n, `${at}: 버텨도 안 내렸는데 기다리라고 함`); if (h.at) assert.ok(z.includes(won(x.p[h.at.i])) || /적이 없어요/.test(z), `${at}: 그날의 실제 값을 적지 않음`); if (h.at?.win) assert.ok(x.p[h.at.win] <= P * .92, at); }
      if (v.why === 'full') { assert.ok(P > x.u * .92 || P * .92 >= x.t, `${at}: 할인 값과 다름없는데 기다리라고 함`); assert.ok(x.e >= 3 && x.g <= 15, at); assert.ok(!/^(우유|빵|두부|계란)$/.test(g.c), at); }
      if (v.kind === 'stock') { assert.ok(P <= x.u * .92 && x.e >= 2, at); assert.ok(v.n * 4 <= 12, at); assert.ok(Object.values(g.m).every(y => P <= y.u * .92), `${at}: 다른 마트에서 늘 이 값인데 쟁이라고 함`); }
      assert.doesNotMatch(word(v) + brief(v) + reason(R, g, m, v), /NaN|undefined|null|Infinity/, at);
    }
  }
});
test('같은 물건 같은 값이면 어느 마트에서 봐도 답이 같다. 다르면 그 마트의 기록 때문이다', () => {
  const R = load(), buy = v => /stock|good/.test(v.kind);
  for (const g of R.goods) for (const P of new Set(Object.values(g.m).map(x => x.l))) {
    const a = Object.keys(g.m).map(m => verdict(g, m, P)).filter(v => v.kind !== 'odd'); if (!a.some(buy)) continue;
    for (const v of a) if (!buy(v)) assert.match(v.why, /^(held|fresh|full|last|over|else|go|enough|stay)$/, `${g.n} ${P}원: ${v.why}`);
  }
});
