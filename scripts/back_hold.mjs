// 되짚어 보기: 조사 날마다 그날까지의 기록만으로 "버티면 싸질 때가 많다"고 말했다면 반년 안에 정말 8% 넘게 싸졌는지 센다
import { readFileSync } from 'node:fs';
import { useDays, hold } from '../web/core.js';
const D = useDays(JSON.parse(readFileSync('site/data.json', 'utf8'))), T = D.days.map(d => Date.parse(d) / 6048e5), r = { many: [0, 0], few: [0, 0] };
for (const g of D.goods) for (const { p } of Object.values(g.m)) for (let i = 8; i < p.length; i++) {
  if (!p[i] || T.at(-1) - T[i] < 26.5) continue; // 반년 뒤까지 본 날만
  const h = hold(D, { m: { x: { p: p.slice(0, i + 1) } } }, 'x', p[i]); if (h.n < 2) continue;
  const a = r[h.ok * 2 > h.n ? 'many' : 'few']; a[0]++;
  if (p.some((v, k) => k > i && v && v <= p[i] * .92 && T[k] - T[i] <= 26.5)) a[1]++;
}
for (const [k, [n, ok]] of Object.entries(r)) console.log(k === 'many' ? '절반 넘게 싸졌던 값' : '그렇지 않은 값', `${n}번 중 ${ok}번 (${Math.round(ok / n * 100)}%)`);
