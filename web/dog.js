// 덥수: 싼 물건을 물어 오는 삽살개. 그림 파일 없이 털 한 가닥까지 SVG 코드로 그린다(전호상이 Claude로 만든 「코드 캐릭터 도감」에서 가져와 몸짓을 새로 붙임)
/* 코드 캐릭터 그림 도구. 외부 라이브러리 없음 */
const CC = (() => {
  const { sin, cos, abs, min, max, hypot, atan2, sqrt, floor, round, PI } = Math;
  const TAU = PI * 2;
  const n = v => { const r = round(v * 10) / 10; return r === 0 ? 0 : r; };
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  // 같은 씨앗이면 늘 같은 그림이 나온다
  const rng = seed => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // 색: OKLab에서 섞어 탁해지지 않게 한다
  const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  const srgb = c => c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055;
  const labs = {};
  const lab = h => labs[h] || (labs[h] = (() => {
    const v = parseInt(h.slice(1), 16), r = lin((v >> 16) / 255), g = lin((v >> 8 & 255) / 255), b = lin((v & 255) / 255);
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
    const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
    const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
  })());
  const hex = ([L, a, b]) => {
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    const c = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    return '#' + c.map(x => round(clamp(srgb(max(0, x))) * 255).toString(16).padStart(2, '0')).join('');
  };
  const mix = (a, b, t) => { const A = lab(a), B = lab(b); return hex(A.map((v, i) => lerp(v, B[i], clamp(t)))); };
  const ramp = (cols, t) => { const k = clamp(t) * (cols.length - 1), i = min(cols.length - 2, floor(k)); return mix(cols[i], cols[i + 1], k - i); };

  // 자주 쓰는 도형
  const g = (body, attr = '') => `<g${attr ? ' ' + attr : ''}>${body}</g>`;
  const path = (d, attr) => `<path d="${d}" ${attr}/>`;
  const ell = (x, y, rx, ry, attr) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" ${attr}/>`;
  const line = (d, col, w, more = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const stops = list => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');
  const rad = (id, x, y, r, list, more = '') => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}" ${more}>${stops(list)}</radialGradient>`;
  const linear = (id, x1, y1, x2, y2, list) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
  const clip = (id, d) => `<clipPath id="${id}"><path d="${d}"/></clipPath>`;

  // 점들을 지나는 부드러운 선 (Catmull-Rom → 베지어)
  const curve = (p, closed = false, k = 6) => {
    const m = p.length, at = i => closed ? p[(i + m) % m] : p[clamp(i, 0, m - 1)];
    let d = `M${n(p[0][0])} ${n(p[0][1])}`;
    for (let i = 0; i < (closed ? m : m - 1); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
      d += `C${n(b[0] + (c[0] - a[0]) / k)} ${n(b[1] + (c[1] - a[1]) / k)} ${n(c[0] - (e[0] - b[0]) / k)} ${n(c[1] - (e[1] - b[1]) / k)} ${n(c[0])} ${n(c[1])}`;
    }
    return d + (closed ? 'z' : '');
  };

  const shadow = (id, x, y, rx, ry, a = .34, col = '#1a1030') =>
    `<radialGradient id="${id}"><stop offset="0" stop-color="${col}" stop-opacity="${a}"/><stop offset=".55" stop-color="${col}" stop-opacity="${a * .62}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>` +
    ell(x, y, rx, ry, `fill="url(#${id})"`);

  // 같은 재료(색, 정밀도)로 만든 무거운 부분은 기억해 둔다
  const kept = new Map();
  const memo = (key, make) => { if (kept.has(key)) return kept.get(key); if (kept.size > 40) kept.delete(kept.keys().next().value); const v = make(); kept.set(key, v); return v; };

  const list = [];
  const add = c => { list.push(c); return c; };
  return { sin, cos, abs, min, max, hypot, atan2, sqrt, floor, round, PI, TAU, n, clamp, lerp, smooth, rng, mix, ramp, lab, hex, g, path, ell, line, stops, rad, linear, clip, curve, shadow, memo, list, add };
})();
/* 표정: 눈, 눈썹, 입, 눈물 같은 덧그림. 캐릭터마다 크기와 색만 다르게 넘긴다 */
CC.moods = [
  { id: 'calm', name: '평온' }, { id: 'joy', name: '신남' }, { id: 'wow', name: '깜짝' },
  { id: 'sleepy', name: '졸림' }, { id: 'sulk', name: '삐침' }, { id: 'sad', name: '울컥' }
];
CC.face = (() => {
  const { n, ell, line, path, sin, cos, PI, mix } = CC;

  // 타원을 비스듬한 눈꺼풀로 자른 모양. a, b: 왼쪽/오른쪽에서 잘리는 높이(-1 위 ~ 1 아래)
  const cut = (x, y, rx, ry, a, b) => {
    const L = [x - rx * Math.sqrt(1 - a * a), y + ry * a], R = [x + rx * Math.sqrt(1 - b * b), y + ry * b];
    const big = a + b < 0 ? 1 : 0;
    return { d: `M${n(L[0])} ${n(L[1])}A${n(rx)} ${n(ry)} 0 ${big} 0 ${n(R[0])} ${n(R[1])}z`, L, R };
  };

  // 눈 하나. s: -1 왼쪽, 1 오른쪽
  const eye = (x, y, r, s, m, o) => {
    const ink = o.ink || '#1d1523', glow = o.glow || '#7a5b8f', rx = r * (o.w || .84), sw = n(r * .3);
    const shine = (k = 1, wob = 0) =>
      ell(x - rx * .28, y - r * .36, rx * .36 * k, r * .32 * k, 'fill="#fff"') +
      ell(x + rx * .36, y + r * .38, rx * .17 * k, r * .16 * k, 'fill="#fff" opacity=".9"') +
      (wob ? ell(x - rx * .1, y + r * .5, rx * .34, r * .2, 'fill="#fff" opacity=".45"') : '');
    const ball = (k = 1) => ell(x, y, rx * k, r * k, `fill="${ink}"`) + ell(x, y + r * .36 * k, rx * .66 * k, r * .5 * k, `fill="${glow}" opacity=".6"`) + ell(x, y + r * .22 * k, rx * .5 * k, r * .44 * k, `fill="${ink}" opacity=".55"`);
    if (m === 'shut') return line(`M${n(x + s * rx * .95)} ${n(y - r * .62)}L${n(x - s * rx * .62)} ${n(y)}L${n(x + s * rx * .95)} ${n(y + r * .62)}`, ink, n(r * .36));
    if (m === 'joy') return line(`M${n(x - rx)} ${n(y + r * .3)}Q${n(x)} ${n(y - r * 1.02)} ${n(x + rx)} ${n(y + r * .3)}`, ink, n(r * .36));
    if (m === 'wow') return ball(1.14) + ell(x - rx * .26, y - r * .42, rx * .46, r * .42, 'fill="#fff"') + ell(x + rx * .4, y + r * .42, rx * .2, r * .19, 'fill="#fff"');
    if (m === 'sleepy') return line(`M${n(x - rx * 1.05)} ${n(y + r * .02)}Q${n(x)} ${n(y + r * .92)} ${n(x + rx * 1.05)} ${n(y + r * .02)}`, ink, n(r * .32)) +
      line(`M${n(x - rx * .62)} ${n(y + r * .42)}l${n(-r * .2)} ${n(r * .26)}M${n(x)} ${n(y + r * .52)}v${n(r * .3)}M${n(x + rx * .62)} ${n(y + r * .42)}l${n(r * .2)} ${n(r * .26)}`, ink, n(r * .17));
    if (m === 'sulk') {
      const c = cut(x, y, rx, r, s < 0 ? -.62 : -.02, s < 0 ? -.02 : -.62);
      return path(c.d, `fill="${ink}"`) + ell(x, y + r * .46, rx * .6, r * .36, `fill="${glow}" opacity=".6"`) + ell(x + s * rx * .22 - rx * .1, y + r * .08, rx * .25, r * .2, 'fill="#fff"') + ell(x + rx * .36, y + r * .5, rx * .13, r * .12, 'fill="#fff" opacity=".9"') +
        line(`M${n(c.L[0] - r * .1)} ${n(c.L[1] - r * .04)}L${n(c.R[0] + r * .1)} ${n(c.R[1] - r * .04)}`, ink, sw);
    }
    if (m === 'sad') return ball(1.04) + shine(1.12, 1) + ell(x + rx * .02, y + r * .74, rx * .5, r * .17, 'fill="#fff" opacity=".7"');
    return ball() + shine();
  };

  const eyes = (o, m) => eye(o.x - o.gap, o.y, o.r, -1, m, o) + eye(o.x + o.gap, o.y, o.r, 1, m, o);

  const brows = (o, m) => {
    const c = o.brow, r = o.r, w = o.browW || r * .3; if (!c) return '';
    const by = o.y - r * (o.browUp || 1.75), one = s => {
      const x = o.x + s * o.gap, k = { calm: [0, -.12, 0], joy: [-.18, -.3, -.18], wow: [-.55, -.8, -.55], sleepy: [.18, .06, .3], sulk: [.55, .3, -.2], sad: [-.5, -.18, .22] }[m];
      return line(`M${n(x - s * r * .72)} ${n(by + k[0] * r)}Q${n(x)} ${n(by + k[1] * r - r * .18)} ${n(x + s * r * .72)} ${n(by + k[2] * r)}`, c, n(w));
    };
    return one(-1) + one(1);
  };

  // 입. o.mx, o.my: 입 가운데, o.mw: 폭
  const mouth = (o, m) => {
    const x = o.mx ?? o.x, y = o.my, w = o.mw, c = o.lip || o.ink || '#1d1523', sw = n(o.lipW || w * .17), tongue = o.tongue || '#ff7d86', inn = o.inside || '#5b1a2c';
    if (m === 'joy') {
      const a = `M${n(x - w * .62)} ${n(y - w * .16)}Q${n(x)} ${n(y - w * .02)} ${n(x + w * .62)} ${n(y - w * .16)}C${n(x + w * .6)} ${n(y + w * .86)} ${n(x - w * .6)} ${n(y + w * .86)} ${n(x - w * .62)} ${n(y - w * .16)}z`;
      return path(a, `fill="${inn}"`) + path(`M${n(x - w * .34)} ${n(y + w * .4)}Q${n(x)} ${n(y + w * .1)} ${n(x + w * .34)} ${n(y + w * .4)}Q${n(x)} ${n(y + w * .72)} ${n(x - w * .34)} ${n(y + w * .4)}z`, `fill="${tongue}"`) + line(a, c, n(sw * .8));
    }
    if (m === 'wow') return ell(x, y + w * .2, w * .25, w * .34, `fill="${inn}" stroke="${c}" stroke-width="${n(sw * .8)}"`) + ell(x, y + w * .38, w * .14, w * .1, `fill="${tongue}"`);
    if (m === 'sleepy') return ell(x, y + w * .14, w * .2, w * .17, `fill="${inn}" stroke="${c}" stroke-width="${n(sw * .7)}"`);
    if (m === 'sulk') return line(`M${n(x - w * .3)} ${n(y + w * .2)}Q${n(x)} ${n(y - w * .16)} ${n(x + w * .3)} ${n(y + w * .2)}`, c, sw);
    if (m === 'sad') return line(`M${n(x - w * .36)} ${n(y + w * .2)}Q${n(x - w * .2)} ${n(y - w * .08)} ${n(x - w * .04)} ${n(y + w * .1)}T${n(x + w * .36)} ${n(y + w * .16)}`, c, sw);
    if (o.cat) return line(`M${n(x - w * .5)} ${n(y - w * .02)}Q${n(x - w * .46)} ${n(y + w * .3)} ${n(x - w * .22)} ${n(y + w * .3)}Q${n(x)} ${n(y + w * .28)} ${n(x)} ${n(y)}Q${n(x)} ${n(y + w * .28)} ${n(x + w * .22)} ${n(y + w * .3)}Q${n(x + w * .46)} ${n(y + w * .3)} ${n(x + w * .5)} ${n(y - w * .02)}`, c, sw);
    return line(`M${n(x - w * .4)} ${n(y)}Q${n(x)} ${n(y + w * .4)} ${n(x + w * .4)} ${n(y)}`, c, sw);
  };

  const cheeks = (o, m) => {
    if (!o.cheek) return '';
    const k = m === 'joy' ? 1.15 : m === 'sulk' ? 1.2 : 1, x = o.gap + (o.cx ?? o.r * 1.5), y = o.y + (o.cy ?? o.r * 1.25), a = (o.cheekA ?? .5) * (m === 'sad' ? .7 : 1);
    return [-1, 1].map(s => ell(o.x + s * x, y, o.r * .82 * k, o.r * .5 * k, `fill="${o.cheek}" opacity="${a}"`)).join('');
  };

  // 눈물, 땀, 졸음 표시
  const drop = (x, y, s, c = '#8fd8ff') => path(`M${n(x)} ${n(y - s)}C${n(x + s * .3)} ${n(y - s * .4)} ${n(x + s * .62)} ${n(y)} ${n(x + s * .62)} ${n(y + s * .32)}A${n(s * .62)} ${n(s * .62)} 0 0 1 ${n(x - s * .62)} ${n(y + s * .32)}C${n(x - s * .62)} ${n(y)} ${n(x - s * .3)} ${n(y - s * .4)} ${n(x)} ${n(y - s)}z`, `fill="${c}"`) + ell(x - s * .22, y + s * .3, s * .14, s * .22, 'fill="#fff" opacity=".85"');
  const extra = (o, m) => {
    const r = o.r;
    if (m === 'sad') return drop(o.x - o.gap - r * .5, o.y + r * 1.55, r * .5) + drop(o.x + o.gap + r * .62, o.y + r * 1.95, r * .42);
    return '';
  };
  const rim = (d, c, w, fill = 'none') => `<path d="${d}" fill="${fill === 'none' ? 'none' : '#fff'}" stroke="#fff" stroke-width="${n(w + 5.5)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // at: [오른쪽 위 x, y], 크기 s
  const fx = (m, [x, y], s = 1) => {
    const t = (dx, dy, k, b, a = 0) => `<g transform="translate(${n(x + dx * s)} ${n(y + dy * s)}) scale(${n(k * s * 10) / 10}) rotate(${a})">${b}</g>`;
    if (m === 'sleepy') return [[0, 0, 1, 0], [21, -21, .74, 1], [38, -37, .5, 2]].map(([a, b, k, i]) => `<g data-z="${i}">${t(a, b, k, rim('M-9 -9H9L-9 9H9', '#4a3fc0', 5.4))}</g>`).join('');
    if (m === 'wow') return [[-6, -12, -14], [12, 0, 28], [20, 20, 72]].map(([a, b, r]) => t(a, b, 1, rim('M0 6V-9', '#ff5a2f', 6.4), r)).join('');
    if (m === 'sulk') return t(6, 0, 1, rim('M-13 -4Q-4 -4 -4 -13M4 -13Q4 -4 13 -4M13 4Q4 4 4 13M-4 13Q-4 4 -13 4', '#e8283c', 5), 12);
    if (m === 'joy') { const st = 'M0 -13Q2 -2 13 0Q2 2 0 13Q-2 2 -13 0Q-2 -2 0 -13z'; return t(4, 0, 1, rim(st, '#ff9500', 1, '#ff9500')) + t(24, 21, .55, rim(st, '#ff9500', 1, '#ff9500')); }
    return '';
  };

  return { eye, eyes, brows, mouth, cheeks, extra, drop, fx, cut };
})();
/* 덥수: 삽살개. 털을 한 가닥씩 계산해 심는다 */
CC.fur = (() => {
  const { hypot, round, clamp, ramp, path } = CC;
  // 뿌리 R에서 C를 거쳐 끝 T까지, 양 끝이 가는 털 한 가닥. 좌표는 2배 정수로 적어 글자 수를 줄인다
  const blade = (rx, ry, cx, cy, tx, ty, w) => {
    const dx = tx - rx, dy = ty - ry, l = hypot(dx, dy) || 1, px = -dy / l * w, py = dx / l * w, i = v => round(v * 2);
    const ax = i(rx + px * .28), ay = i(ry + py * .28), bx = i(tx), by = i(ty);
    const j = (a, b) => (b < 0 ? '' + b : ' ' + b), pt = (x, y) => x + j(0, y);
    return `M${pt(ax, ay)}Q${pt(i(cx + px * .8), i(cy + py * .8))} ${pt(bx, by)} ${pt(i(cx - px * .8), i(cy - py * .8))} ${pt(i(rx - px * .28), i(ry - py * .28))}z`;
  };
  // q: {r:[x,y], c:[x,y], t:[x,y], w 뭉치 폭, s 밝기, m 가닥 수}
  const fur = (locks, cols, r, per = 9) => {
    let out = '';
    for (let i = 0; i < locks.length; i += per) {
      const A = {}, B = {}, put = (o, s, d) => { const k = round(clamp(s) * 9); (o[k] = o[k] || []).push(d); };
      for (const q of locks.slice(i, i + per)) {
        const m = q.m || 4, dx = q.t[0] - q.r[0], dy = q.t[1] - q.r[1], l = hypot(dx, dy) || 1, px = -dy / l, py = dx / l;
        put(A, q.s - .16, blade(...q.r, ...q.c, ...q.t, q.w * 1.1));
        for (let j = 0; j < m; j++) {
          const o = (j / (m - 1) - .5) * q.w, e = .78 + r() * .26, tx = q.r[0] + dx * e + px * o * .3, ty = q.r[1] + dy * e + py * o * .3;
          const lit = (q.lit ?? -1) * o / q.w;
          put(B, q.s + lit * .2 + (r() - .5) * .16, blade(q.r[0] + px * o * .8, q.r[1] + py * o * .8, q.c[0] + px * o + (r() - .5) * 3, q.c[1] + py * o + (r() - .5) * 3, tx, ty, q.w / m * 1.15));
        }
      }
      for (const o of [A, B]) out += Object.keys(o).sort((a, b) => a - b).map(k => path(o[k].join(''), `fill="${ramp(cols, k / 9)}"`)).join('');
    }
    return `<g transform="scale(.5)">${out}</g>`;
  };
  return fur;
})();
{
  const { sin, cos, abs, PI, n, lerp, rng, mix, path, ell, line, rad, fur } = CC;
  CC.add({
    id: 'dog', name: '덥수', kind: '삽살개', view: [400, 440],
    palettes: [
      { name: '황삽사리', fur: ['#8a4710', '#c4781f', '#e8a23a', '#fdc765', '#ffe8a8'], pale: ['#c08a48', '#e6bd80', '#fbe2b4', '#fffaf0'], nose: '#2b1a1a' },
      { name: '청삽사리', fur: ['#1d2431', '#344357', '#566880', '#8a9db6', '#cbd8e6'], pale: ['#59687d', '#8c9db3', '#c5d2e0', '#f5f9fd'], nose: '#15131c' },
      { name: '백삽사리', fur: ['#9c8b78', '#c8b9a4', '#e6dbc9', '#f9f2e6', '#ffffff'], pale: ['#c6b39b', '#e8dcc9', '#fcf6ec', '#ffffff'], nose: '#2b1f24' },
      { name: '고동삽사리', fur: ['#3b2014', '#613a24', '#855538', '#a97750', '#d6ab82'], pale: ['#8f6a4c', '#b99270', '#dfc3a4', '#f6e8d6'], nose: '#20130f' },
      { name: '딸기우유', fur: ['#a23a5c', '#d05f84', '#ef8dab', '#ffbccd', '#ffe6ed'], pale: ['#dc87a0', '#fcc2d0', '#ffe7ed', '#ffffff'], nose: '#4a1a30' }
    ],
    build(p, m, o) {
      const u = o.uid, D = o.detail || 1, F = p.fur, B = p.pale, cnt = v => Math.round(v * D), fat = 1 / Math.sqrt(D);
      const jit = (r, a) => (r() - .5) * a;

      const S = CC.memo(o.key + '|fur', () => {
      // 꼬리: 등뼈 곡선을 따라 끝에서 뿌리 쪽으로 심는다
      let r = rng(11); const T = [], N = cnt(40);
      const spine = t => [284 + 60 * sin(t * 2.3), 360 - t * 118 - 22 * sin(t * 2.6)];
      for (let i = 0; i < N; i++) {
        const t = 1 - i / N, a = spine(t), b = spine(t + .02), d = Math.atan2(b[1] - a[1], b[0] - a[0]), s = i % 2 ? 1 : -1, L = (28 + 28 * sin(PI * Math.min(1, t * .8 + .15))) * (.85 + r() * .3), e = d + s * (.3 + r() * .5);
        const root = [a[0] - cos(d) * 14, a[1] - sin(d) * 14];
        T.push({ r: root, c: [a[0] + cos(d + s * .15) * L * .45, a[1] + sin(d + s * .15) * L * .45], t: [a[0] + cos(e) * L, a[1] + sin(e) * L], w: 15 * fat, s: .5 - s * .12 + jit(r, .1) });
      }
      const tail = path('M270 384Q296 356 322 318Q342 286 330 250Q356 280 346 322Q328 366 292 388z', `fill="${F[1]}"`) + fur(T, F, r);

      // 몸: 아래 줄부터 위 줄 순서로 덮는다
      r = rng(5); const A = [], rows = 8, per = cnt(17);
      for (let j = 0; j < rows; j++) for (let i = 0; i < per; i++) {
        const t = j / (rows - 1), half = lerp(98, 66, t), q = ((i + .5 + jit(r, .8)) / per) * 2 - 1, x = 200 + q * half, y = lerp(362, 236, t) + abs(q) * 14 + jit(r, 14), L = lerp(40, 58, t) + r() * 14;
        A.push({ r: [x, y], c: [x + q * 12, y + L * .5], t: [x + q * lerp(22, 14, t) + jit(r, 8), Math.min(410, y + L)], w: 16 * fat, s: .5 + t * .06 - q * .2 - q * q * .1 + jit(r, .1), lit: -1 });
      }
      const C = [];
      for (let j = 0; j < 5; j++) for (let i = 0; i < cnt(7); i++) {
        const t = j / 4, q = ((i + .5 + jit(r, .7)) / cnt(7)) * 2 - 1, x = 200 + q * lerp(30, 48, t), y = lerp(346, 252, t) + jit(r, 10), L = 40 + r() * 14;
        C.push({ r: [x, y], c: [x + q * 6, y + L * .5], t: [x + q * 4 + jit(r, 6), y + L], w: 15 * fat, s: .6 - q * .16 + jit(r, .14) });
      }
      const paw = s => {
        const x = 200 + s * 48, P = [];
        for (let i = 0; i < cnt(9); i++) { const q = (i + .5) / cnt(9) * 2 - 1, y = 356 + jit(r, 8); P.push({ r: [x + q * 26, y], c: [x + q * 34, y + 14], t: [x + q * 38, y + 32 - abs(q) * 5], w: 15 * fat, s: .56 - q * .12 - s * .06 + jit(r, .1) }); }
        const toe = [-21, 0, 21].map(d => ell(x + d, 398 - abs(d) * .06, 14.5, 12, `fill="${B[2]}"`) + ell(x + d - 3, 393, 8, 5, `fill="${B[3]}" opacity=".7"`)).join('');
        return path(`M${x - 38} 398C${x - 38} 376 ${x + 38} 376 ${x + 38} 398Q${x} 416 ${x - 38} 398z`, `fill="${B[1]}"`) + toe + line(`M${x - 10.5} 396v9M${x + 10.5} 396v9`, F[1], 2.6, 'opacity=".6"') + fur(P, F, r);
      };
      const body = path('M110 392C96 330 124 236 200 232S304 330 290 392Q200 412 110 392z', `fill="${mix(F[0], F[1], .5)}"`) + fur(A, F, r, 17), pawL = paw(-1), pawR = paw(1), chest = fur(C, B, r) + path('M132 250Q200 214 268 250Q284 292 270 312Q200 330 130 312Q116 292 132 250z', `fill="url(#${u}ao)"`);

      // 귀: 머리털 밑에서 길게 늘어진다
      const ear = s => {
        const q = rng(s < 0 ? 21 : 27), E = [];
        for (let j = 0; j < 5; j++) for (let i = 0; i < cnt(7); i++) {
          const t = j / 4, k = ((i + .5 + jit(q, .7)) / cnt(7)) * 2 - 1, x = 200 + s * (lerp(116, 80, t) + k * lerp(21, 16, t)), y = lerp(214, 112, t) + jit(q, 10), L = lerp(48, 72, t) + q() * 16;
          E.push({ r: [x, y], c: [x + s * 13, y + L * .42], t: [x + s * (3 + k * 5), y + L], w: 15 * fat, s: (s < 0 ? .46 : .3) + t * .1 - k * .06 + jit(q, .1) });
        }
        return path(`M${200 + s * 72} 112C${200 + s * 122} 116 ${200 + s * 146} 190 ${200 + s * 126} 262C${200 + s * 104} 262 ${200 + s * 92} 220 ${200 + s * 78} 108z`, `fill="${F[1]}"`) + fur(E, F, q, 7);
      };

      // 얼굴 털: 코를 가운데 두고 국화처럼 퍼진다
      r = rng(31); const H = [];
      for (let j = 0; j < 4; j++) for (let i = 0; i < cnt(26 - j * 4); i++) {
        const cn = cnt(26 - j * 4), a = (i + .5 + jit(r, .7)) / cn * PI * 2, R = lerp(74, 26, j / 3), x = 200 + cos(a) * R * 1.08, y = 196 + sin(a) * R * .8, L = 40 + r() * 10;
        H.push({ r: [x, y], c: [x + cos(a) * L * .55, y + sin(a) * L * .45], t: [x + cos(a) * L, y + sin(a) * L * .7 + 12], w: 15 * fat, s: .5 - cos(a) * .14 - sin(a) * .1 + jit(r, .1) });
      }
      // 가르마에서 양옆으로 흘러내리는 머리털
      const dome = (s, N, lo, hi, seed, w, up) => {
        const q = rng(seed), G = [];
        for (let i = 0; i < N; i++) {
          const t = i / (N - 1), e = lerp(hi, lo, t), x = 200 + s * lerp(118, 26, t) + jit(q, 7), y = e + jit(q, 12);
          const root = [200 + s * (2 + (1 - t) * 6) + jit(q, 3), lerp(74, 88, t) + jit(q, 3)];
          G.push({ r: root, c: [200 + s * lerp(112, 30, t) * 1.02, lerp(62, 84, t) + up + jit(q, 5)], t: [x, y], w: w * fat * lerp(1.15, .9, t), s: .66 - s * .12 - (1 - t) * .12 + jit(q, .1), lit: s, m: 5 });
        }
        return G;
      };
      const rr = rng(3);
      const head = ell(200, 172, 106, 86, `fill="${mix(F[0], F[1], .6)}"`) + fur(H, F, r, 13);
      const back = fur([...dome(-1, cnt(17), 150, 222, 61, 21, 0), ...dome(1, cnt(17), 150, 222, 62, 21, 0)].sort((a, b) => abs(b.t[0] - 200) - abs(a.t[0] - 200)), F, rr, 4);

      const Q = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) { const t = j / 4, q = i - 1, y = lerp(164, 86, t); Q.push({ r: [200 + q * lerp(8, 3, t) + jit(rr, 3), y], c: [200 + q * lerp(13, 9, t), y + 18], t: [200 + q * lerp(17, 14, t) + jit(rr, 4), y + 40], w: 13 * fat, s: .66 - q * .1 + jit(rr, .14) }); }
      const blaze = fur(Q, B, rr, 6);

      // 주둥이와 수염
      r = rng(41); const Z = [];
      for (let j = 0; j < 5; j++) for (let i = 0; i < cnt(12 - j); i++) {
        const cn = cnt(12 - j), t = j / 4, q = ((i + .5 + jit(r, .6)) / cn) * 2 - 1, x = 200 + q * lerp(42, 20, t), y = lerp(242, 200, t) + abs(q) * 8, L = 34 + r() * 14;
        Z.push({ r: [x, y], c: [x + q * lerp(12, 34, t), y + lerp(18, 6, t)], t: [x + q * lerp(12, 46, t) + jit(r, 5), y + lerp(L, L * .9, t)], w: 13 * fat, s: .66 - q * .14 - (1 - t) * .16 + jit(r, .16) });
      }
      // 윗입술 털: 입에 문 물건 위로 내려온다
      const M1 = []; for (let i = 0; i < 9; i++) { const q = i / 4 - 1; M1.push({ r: [200 + q * 13, 205 + abs(q) * 3], c: [200 + q * 30, 214 + abs(q) * 3], t: [200 + q * 42, 233 - abs(q) * 3 + jit(r, 4)], w: 13 * fat, s: .72 - q * .12 + jit(r, .1) }); }
      // 앞머리: 눈 위를 살짝 덮는다
      const bang = s => dome(s, cnt(11), 158, 170, s < 0 ? 71 : 72, 15, 4).map((l, i, a) => { const t = i / (a.length - 1); return { ...l, t: [200 + s * lerp(92, 15, t), lerp(176, 163, t) + jit(rr, 8)], c: [200 + s * lerp(74, 20, t), lerp(74, 92, t)] }; });
      const fringe = fur([...bang(-1), ...bang(1)].sort((a, b) => abs(b.t[0] - 200) - abs(a.t[0] - 200)), F, rr, 4);

      const stray = [[-30, 80, -58, 62, -76, 74], [-14, 76, -30, 46, -50, 44], [2, 78, 2, 48, 18, 34], [12, 76, 32, 48, 52, 50], [34, 80, 58, 64, 78, 78]].map(([a, b, c, e, x, y], i) => { const w = 9, d = `M${200 + a - w / 2} ${b + 4}Q${200 + c - 2} ${e} ${200 + x} ${y}Q${200 + c + 3} ${e + 7} ${200 + a + w / 2} ${b + 6}z`; return path(d, `fill="${CC.ramp(F, i < 3 ? .74 : .5)}"`); }).join('');
      return { tail, body, pawL, pawR, chest, earL: ear(-1), earR: ear(1), head: head + blaze, beard: fur(Z, B, r, 12), lip: fur(M1, B, r, 12), top: back + fringe + stray };
      });
      const f = { x: 200, y: 178, gap: 44, r: 18, ink: '#1c1118', glow: '#a8662c', my: 228, mw: 34, lipW: 5, cheek: '#ff6f5e', cheekA: .4, cy: 27, cx: 30 };
      const nose = path('M179 200C179 189 190 186 200 186S221 189 221 200C221 212 208 220 200 220S179 212 179 200z', `fill="${p.nose}"`) + ell(191, 195, 8, 4, 'fill="#fff" opacity=".75"') + ell(202, 213, 9, 3, 'fill="#fff" opacity=".14"');

      const defs = rad(u + 'ao', 200, 268, 100, [[0, F[0], .8], [.6, F[0], .34], [1, F[0], 0]], 'gradientTransform="translate(200 268) scale(1 .4) translate(-200 -268)"');
      return {
        defs,
        layers: [
          { id: 'tail', pivot: [292, 372], parent: 'body', svg: S.tail },
          { id: 'body', pivot: [200, 408], svg: S.body },
          { id: 'pawL', pivot: [152, 352], parent: 'body', svg: S.pawL },
          { id: 'pawR', pivot: [248, 352], parent: 'body', svg: S.pawR },
          { id: 'chest', parent: 'body', svg: S.chest },
          { id: 'earL', pivot: [112, 118], parent: 'head', svg: S.earL },
          { id: 'earR', pivot: [288, 118], parent: 'head', svg: S.earR },
          { id: 'head', pivot: [200, 250], parent: 'body', svg: S.head },
          { id: 'muzzle', parent: 'head', look: .5, svg: S.beard + CC.face.cheeks(f, m) + CC.face.mouth(f, m) + (m === 'joy' || m === 'wow' || m === 'sad' ? nose : '') },
          { id: 'bite', pivot: [200, 226], parent: 'head', look: .5, img: '' },
          { id: 'nose', parent: 'head', look: .5, svg: m === 'joy' || m === 'wow' || m === 'sad' ? '<g/>' : S.lip + nose },
          { id: 'eyes', parent: 'head', look: .7, blink: 178, svg: CC.face.eyes(f, m) },
          { id: 'fringe', parent: 'head', look: .2, svg: S.top + CC.face.extra(f, m) },
          { id: 'top', pivot: [200, 74], parent: 'head', img: '' },
          { id: 'left', pivot: [52, 408], img: '' },
          { id: 'right', pivot: [348, 408], img: '' }
        ]
      };
    }
  });
}
/* 몸짓. 표정(m)과 따로, 답마다 하는 일(a)이 다르다. t: 초, k: 시선 */
{
  const { sin, cos, abs, max, PI } = CC;
  const FACE = { fetch: 'calm', hold: 'calm', dance: 'joy', stack: 'joy', wait: 'calm', pull: 'calm', tilt: 'calm', bark: 'sulk', sad: 'sad', shake: 'shut', tear: 'calm', peek: 'calm', listen: 'calm', yes: 'joy', no: 'wow' };
  CC.faceOf = a => FACE[a] || 'calm';
  // 한 번 짖을 때의 몸짓: 재빨리 튀어 올랐다가 내려온다. u는 짖기 시작한 뒤 지난 초
  CC.WOOF = .46; /** 스티커 n장이 떨어지는 때(초). 처음 몇 장은 천천히, 나머지는 파헤치듯 빠르게 */ CC.rips = n => { const a = []; let t = .95, d = .42; for (let i = 0; i < n; i++) { a.push(t); t += d; d = max(.05, d * .74); } return a; }; const woof = (u, n) => { let q = 0; for (let i = 0; i < n; i++) { const v = u - .06 - i * CC.WOOF; if (v > 0) q = max(q, Math.min(1, v / .05) * Math.exp(-max(0, v - .05) / .1)); } return q; };
  const breath = (t, w = 2.1, a = 1) => { const s = sin(t * w) * .011 * a; return { sy: 1 + s, sx: 1 - s * .7 }; };
  CC.pose = { dog: (t, m, k, a = 'hold', u = 9, n = 0) => {
    const o = { body: breath(t), head: { r: 1.4 * sin(t * 1.1) + k.x * 3, x: k.x * 3, y: k.y * 2 }, earL: { r: 2 * sin(t * 1.1 - .6) }, earR: { r: -2 * sin(t * 1.1 - .9) }, tail: { r: 6 * sin(t * 3.2) }, pawL: {}, pawR: {}, bite: { r: 2.5 * sin(t * 1.1 - .4) }, top: {}, left: {}, right: {} };
    if (a === 'dance' || a === 'stack') { // 좌우로 몸을 흔들며 발을 번갈아 들고, 머리 위 물건은 박자마다 튀어 오른다
      const w = 5.6, s = sin(t * w), up = abs(cos(t * w)), k2 = a === 'stack' ? .7 : 1;
      o.body = { r: 7 * s * k2, x: 9 * s * k2, y: -9 * up * k2, sy: 1 + .035 * up, sx: 1 - .02 * up }; o.head = { r: -11 * s * k2, x: 5 * s, y: -4 * up };
      o.earL = { r: 9 + 13 * sin(t * w - .7) }; o.earR = { r: -9 + 13 * sin(t * w - .7) }; o.tail = { r: 16 * sin(t * w * 2) };
      o.pawL = { y: -30 * max(0, s) * k2, r: 9 * max(0, s) }; o.pawR = { y: -30 * max(0, -s) * k2, r: -9 * max(0, -s) };
      o.top = { y: -26 * up, r: 10 * s }; o.left = { y: -10 * max(0, sin(t * w + 1)), r: 3 * s }; o.right = { y: -10 * max(0, -sin(t * w + 1)), r: 3 * s };
    }
    if (a === 'wait') { // "기다려": 머리에 물건을 얹고 꼼짝 않는다. 눈만 위를 본다
      o.body = breath(t, 1.6, .8); o.head = { r: .7 * sin(t * .9), y: 3 }; o.top = { r: 1.6 * sin(t * 1.7) }; o.tail = { r: 4 + 2 * sin(t * 1.3) }; o.earL = { r: -2 }; o.earR = { r: 2 };
    }
    if (a === 'pull') { // 싼 마트 쪽으로 옷자락 끌듯 당긴다
      const q = max(0, sin(t * 3.4)); o.body = { r: 5 + 5 * q, x: 10 * q, sy: 1 - .02 * q }; o.head = { r: 6 + 5 * q, x: 8 + 6 * q, y: 2 * q }; o.earL = { r: 10 + 8 * q }; o.earR = { r: 6 + 6 * q }; o.tail = { r: 13 * sin(t * 11) }; o.pawR = { y: -12 * max(0, sin(t * 6.8)) }; o.pawL = { y: -12 * max(0, -sin(t * 6.8)) }; o.bite = { r: 5 * q };
    }
    if (a === 'tear') { // 할인 스티커: 킁킁 맡고, 몇 장은 물어뜯고, 나머지는 앞발로 파헤친 다음 고개를 들고 두 번 짖는다. 뜯지 않을 것(n 0)은 맡기만 한다
      const R = CC.rips(n), end = R.at(-1) ?? 9, s = (a, b) => Math.min(1, max(0, (u - a) / (b - a))), e = q => q * q * (3 - 2 * q), down = e(s(.1, .5)) * (1 - e(s(end + .1, end + .34))), sn = u > .45 && u < .85 ? 1 : 0;
      const at = R.filter(x => x <= u).at(-1) ?? -9, tug = at > 0 ? Math.exp(-(u - at) / .1) : 0, dig = n > 4 ? e(s(R[3] - .1, R[3] + .16)) * (1 - e(s(end, end + .12))) : 0, w = sin(u * 36), bit = tug * (1 - dig), q = n ? woof(u - end - .3, 2) : 0;
      o.body = { ...breath(t), r: 13 * down - 5 * bit + 1.5 * dig * w, x: 14 * down - 6 * bit, y: -13 * q, ...(q ? { sy: 1 + .05 * q, sx: 1 - .03 * q } : {}) };
      o.head = { r: 24 * down - 21 * bit + 4 * dig * w + 1.4 * sin(t * 1.1) + k.x * 3 * (1 - down) - 4 * q, x: 46 * down + sn * 1.5 * sin(u * 40) - 16 * bit - 6 * dig, y: 58 * down + sn * 3 * sin(u * 34) - 22 * bit - 10 * dig + 4 * dig * w - 20 * q };
      o.earL = { r: 10 * down + 20 * bit + dig * (16 + 14 * w) + 2 * sin(t * 1.1 - .6) + 28 * q }; o.earR = { r: 6 * down + 14 * bit - dig * (10 - 12 * w) - 2 * sin(t * 1.1 - .9) - 28 * q };
      o.tail = { r: 6 * sin(t * 3.2) + (dig + (u > end ? 1 : 0)) * 11 * sin(t * 13) };
      o.pawR = { x: dig * (34 + 12 * w), y: -dig * (26 + 20 * w), r: -dig * (20 + 16 * w) }; o.pawL = { x: dig * (30 - 12 * w), y: -dig * (24 - 20 * w), r: -dig * (16 - 16 * w) };
      o.right = { r: 7 * bit + 3 * dig * w, x: 4 * bit + 2 * dig * w };
    }
    if (a === 'fetch') { o.tail = { r: 15 * sin(t * 12) }; o.head.r = 3 * sin(t * 2.4) + k.x * 3; o.bite = { r: 4 * sin(t * 2.4 - .5) }; }
    if (a === 'tilt') { o.head = { r: 15 + 1.5 * sin(t * 1.3), x: 6, y: 4 }; o.earL = { r: 8 }; o.earR = { r: 6 }; }
    if (a === 'bark') { const q = Math.pow(max(0, sin(t * 4.4)), 3); o.body = { r: 2 * q, y: -7 * q, x: 6 * q }; o.head = { r: 5 - 4 * q, x: 7 + 7 * q, y: 3 - 13 * q }; o.earL = { r: 6 + 18 * q }; o.earR = { r: -4 - 14 * q }; o.tail = { r: -9 + 3 * sin(t * 5) }; o.right = { r: 5 * q, x: 4 * q }; }
    if (a === 'run') { const w = 15, s = sin(t * w); o.body = { r: 5 * s, y: -14 * abs(cos(t * w)) }; o.head = { r: -5 * s, y: -5 * abs(s) }; o.pawL = { y: -26 * max(0, s) }; o.pawR = { y: -26 * max(0, -s) }; o.earL = { r: 16 + 12 * s }; o.earR = { r: -16 + 12 * s }; o.tail = { r: 14 * sin(t * 16) }; }
    if (a === 'shake') { // 물 묻은 개처럼 몸을 부르르 턴다. 몸통과 머리가 반대로 돌고 귀가 펄럭인다
      const w = 46, s = sin(t * w), c = sin(t * w - 1); o.body = { r: 6 * s, x: 9 * s, sx: 1 + .03 * abs(c) }; o.head = { r: -15 * c, x: -7 * c, y: 5 };
      o.earL = { r: 46 + 34 * sin(t * w - 1.7) }; o.earR = { r: -46 + 34 * sin(t * w - 1.7) }; o.tail = { r: 24 * sin(t * w - 2) }; o.pawL = { x: -5 }; o.pawR = { x: 5 };
    }
    if (a === 'listen') { // 부르면 귀를 세우고 고개를 갸웃거리며 듣는다
      const q = Math.tanh(3 * sin(t * 1.7)); o.head = { r: 9 * q, x: 4 * q, y: -3 }; o.earL = { r: 17 + 3 * sin(t * 3.4) }; o.earR = { r: -17 - 3 * sin(t * 3.4) }; o.tail = { r: 14 * sin(t * 11) };
    }
    if (a === 'yes' || a === 'no') { // 한 번 짖으면 살 때, 두 번 짖으면 기다릴 때
      const q = woof(u, a === 'yes' ? 1 : 2); o.body = { y: -13 * q, sy: 1 + .05 * q, sx: 1 - .03 * q }; o.head = { r: -4 * q, y: -20 * q }; o.earL = { r: 8 + 28 * q }; o.earR = { r: -8 - 28 * q }; o.tail = { r: 15 * sin(t * 12) }; o.top = { y: -30 * q, r: 6 * q }; o.right = { y: -10 * q };
    }
    if (a === 'peek') { o.head = { r: 3 * sin(t * 1.3), x: 3 * sin(t * .8), y: 2 }; o.tail = { r: 2 }; }
    if (a === 'sad') { o.head = { r: 3 + 1.2 * sin(t * 1.2), y: 9 }; o.earL = { r: -5 }; o.earR = { r: 5 }; o.tail = { r: 17 + sin(t) }; o.body = { sy: .975, sx: 1.015 }; }
    return o;
  } };
  CC.fxAt = { dog: [[322, 70], 1] };
  CC.stay = a => ({ dance: .28, stack: .28, pull: .46 }[a] ?? 0);
}
/* 층을 쌓아 SVG 하나로 합친다. 저장하거나 복사하는 코드가 이것이다 */
{
  const { sin, cos, PI, round } = CC;
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const local = (p, [px, py]) => { const a = (p.r || 0) * PI / 180, c = cos(a), s = sin(a), sx = p.sx ?? 1, sy = p.sy ?? 1, A = c * sx, B = s * sx, C = -s * sy, D = c * sy; return [A, B, C, D, px + (p.x || 0) - A * px - C * py, py + (p.y || 0) - B * px - D * py]; };
  const ID = [1, 0, 0, 1, 0, 0];
  // 부모를 따라가며 층마다 행렬을 구한다
  CC.matrices = (c, layers, pose, look, root = ID) => {
    const L = {}, W = {}; layers.forEach(l => { L[l.id] = l; });
    const of = id => {
      if (W[id]) return W[id]; const l = L[id]; let m = l.parent ? of(l.parent) : root; const p = pose[id];
      if (p) m = mul(m, local(p, l.pivot || [200, 408]));
      if (l.look) m = mul(m, l.look === 'led' ? [1, 0, 0, 1, round(look.x * 1.3) * 9.8, 0] : [1, 0, 0, 1, look.x * 8 * l.look, look.y * 5 * l.look]);
      return W[id] = m;
    };
    layers.forEach(l => of(l.id)); return W;
  };
  CC.ID = ID;
  const f = v => { const r = round(v * 1000) / 1000; return r === 0 ? 0 : r; };
  const find = id => CC.list.find(c => c.id === id);
  const pal = (c, p) => p && typeof p === 'object' ? p : c.palettes[p || 0];
  CC.find = find; CC.pal = pal;

  // 그림 조각은 색과 기분마다 한 번만 만든다. '§' 자리에 나중에 고유 이름을 넣는다
  CC.parts = (c, p, m, o = {}) => {
    const key = [c.id, p.name || JSON.stringify(p), m, o.detail || 1, o.yaw || 0, o.pitch || 0, o.t || 0].join('|');
    return CC.memo(key, () => c.build(p, m, { ...o, uid: '§', key: c.id + '|' + (p.name || JSON.stringify(p)) + '|' + (o.detail || 1) }));
  };
  // 크기를 맞추는 배율과 위치
  CC.fit = c => { const [s, dx, dy] = c.fit || [1, 0, 0]; return [s, 0, 0, s, 200 - 200 * s + dx, 220 - 220 * s + dy]; };
  CC.mul = mul; CC.local = local;
  CC.BOX = [-20, -18, 440, 456];

}
/* 화면에서 살아 움직이게 한다
   const d = dog(요소, 'dance', 그림주소); d.do('wait', 그림주소); d.hop(); */
{
  const { sin, cos, exp, random, PI, min, max, hypot } = Math, { mul, local, clamp } = CC, NS = 'http://www.w3.org/2000/svg';
  const all = new Set(), P = { x: 0, y: 0, at: -1e9 }, still = matchMedia('(prefers-reduced-motion: reduce)');
  let n = 0, last = 0, ticking = 0;
  for (const e of ['pointermove', 'pointerdown']) addEventListener(e, v => { P.x = v.clientX; P.y = v.clientY; P.at = performance.now(); }, { passive: true });

  // 폴짝: 웅크렸다 뛰어올라 내려앉는다
  const hopAt = (q, h) => {
    if (q < .16) return [0, 1 - .16 * sin(q / .16 * PI / 2)];
    if (q < .76) { const u = (q - .16) / .6; return [-h * 4 * u * (1 - u), .84 + min(1, u * 5) * .24 - max(0, u - .2) * .1]; }
    const u = (q - .76) / .24; return [0, 1 - .13 * sin(u * PI)];
  };

  // 물건을 입, 머리 위, 발 옆에 놓는다. u: { src, hue, top, low, n } top과 low는 그림 위아래 여백(%), n은 살 개수
  const hold = (a, u) => {
    if (!u) return [];
    const at = (x, y, w, r = 0) => ({ img: u.src, hue: u.hue, r, tag: u.tag ? 45 + (u.top || 0) * .263 : 0, side: x > 300 ? 38 : 58, box: [x - w / 2, y, w, w] }), on = (x, y, w) => at(x, y - w * (1 - (u.low || 0) / 100), w), under = (x, y, w, r) => at(x, y - w * (u.top || 0) / 100, w, r);
    if (a === 'dance' || a === 'wait' || (u.up && /yes|no/.test(a))) return [['top', on(200, 74, 164)]];
    if (a === 'stack') return [['top', on(200, 74, 142)], ['left', on(34, 414, 136)], ['right', on(366, 414, 136)]].slice(u.n === 2 ? 1 : 0);
    if (a === 'tear') return [['right', on(334, 424, 158)]];
    if (/fetch|hold|pull|run/.test(a)) return [['bite', under(200, 214, 172, -11)], ['right', on(366, 414, 136)], ['left', on(34, 414, 136)]].slice(0, u.n || 1);
    if (/tilt|bark|yes|no/.test(a)) return [['right', on(366, 414, 158)]];
    return [];
  };
  const gust = 'M34 250Q6 214 30 176M-2 232Q-20 208 -4 184M366 250Q394 214 370 176M402 232Q420 208 404 184', wind = `<g fill="none" stroke-linecap="round"><path d="${gust}" stroke="#fff" stroke-width="15"/><path d="${gust}" stroke="#1B2440" stroke-width="7"/></g>`;
  const ask = `<g transform="translate(330 78) rotate(12)"><path d="M-13 -14Q-12 -30 2 -30Q17 -30 17 -16Q17 -6 7 -1Q1 3 1 11M1 25v1" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M-13 -14Q-12 -30 2 -30Q17 -30 17 -16Q17 -6 7 -1Q1 3 1 11M1 25v1" fill="none" stroke="#1B2440" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  CC.mount = (el, id, o = {}) => {
    const c = CC.find(id), B = CC.BOX, L = new Map(), t0 = random() * 20;
    let act = o.act || 'hold', load = [], uid = '', drawn = '', m = CC.faceOf(act), p = CC.pal(c, o.palette), list = [], k = 1, from = null, cur = {}, changed = -9, hop = null, blinkAt = 1 + random() * 4, look = { x: 0, y: 0 }, aim = { x: 0, y: 0, next: 0 }, turned = '', live = null, bits = [], lay = 0;
    el.replaceChildren(); el.style.position = 'relative'; el.style.aspectRatio = B[2] + ' / ' + B[3];
    const defs = document.createElementNS(NS, 'svg'); defs.setAttribute('aria-hidden', 'true'); defs.style.cssText = 'position:absolute;width:0;height:0'; el.append(defs);

    const seat = (r, b) => { r.b = b; Object.assign(r.s.style, { left: (b[0] - B[0]) / B[2] * 100 + '%', top: (b[1] - B[1]) / B[3] * 100 + '%', width: b[2] / B[2] * 100 + '%', height: b[3] / B[3] * 100 + '%' }); return r; };
    const layer = l => {
      let r = L.get(l.id);
      if (l.img !== undefined) { // 물건 그림
        if (!r) { const s = document.createElement('div'); s.style.cssText = 'position:absolute;transform-origin:0 0;pointer-events:none'; s.append(new Image()); s.firstChild.alt = ''; s.firstChild.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain'; el.append(s); L.set(l.id, r = { s, b: B }); }
        const i = r.s.firstChild; r.s.style.display = l.img ? '' : 'none'; if (!l.img) return r;
        if (i.getAttribute('src') !== l.img) i.src = l.img; i.style.filter = l.hue ? `hue-rotate(${l.hue}deg)` : ''; i.style.transform = l.r ? `rotate(${l.r}deg)` : ''; if (l.tag && !r.s.children[1]) r.s.append(Object.assign(document.createElement('b'), { className: 'dc' })); const dc = r.s.children[1]; if (dc) { dc.hidden = !l.tag; dc.style.top = `${l.tag}%`; dc.style.left = `${l.side}%`; } // 할인 스티커. 납작한 물건일수록 아래에, 오른쪽에 놓은 물건은 안쪽에 붙인다
        return seat(r, l.box);
      }
      const src = l.svg.replaceAll('§', uid);
      if (!r) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('aria-hidden', 'true'); s.style.cssText = 'position:absolute;overflow:visible;transform-origin:0 0;pointer-events:none'; el.append(s); L.set(l.id, r = { s, src: null }); }
      if (r.src !== src) {
        r.src = src; r.s.innerHTML = '<g>' + src + '</g>'; let b = l.box;
        if (!b) { let q; try { q = r.s.firstChild.getBBox(); } catch { } b = q && q.width ? [q.x - 12, q.y - 12, q.width + 24, q.height + 24] : B; }
        r.s.setAttribute('viewBox', b.map(v => Math.round(v * 10) / 10).join(' ')); seat(r, b);
      }
      return r;
    };
    const draw = () => {
      const b = CC.parts(c, p, m), sh = CC.shadow('§gs', 200, c.float ? 424 : 408, c.float ? 74 : 118, c.float ? 8 : 15, c.float ? .22 : .4);
      // 그라데이션이 바뀌면 이름도 새로 지어 모든 층이 새 색을 쓰게 한다
      if (drawn !== b.defs || !uid) { drawn = b.defs; uid = id + (++n).toString(36) + '_'; defs.innerHTML = '<defs>' + b.defs.replaceAll('§', uid) + '</defs>'; }
      list = [{ id: 'shadow', svg: sh, ground: 1 }, ...b.layers.map(l => ({ ...l })), { id: 'fx', svg: act === 'dance' || act === 'stack' ? CC.face.fx('joy', ...CC.fxAt[id]) : act === 'shake' ? wind : act === 'bark' ? CC.face.fx('sulk', ...CC.fxAt[id]) : act === 'tilt' ? ask : '<g/>' }];
      for (const [at, q] of load) Object.assign(list.find(l => l.id === at), q);
      list.forEach(layer); turned = '';
      const q = s => [...el.querySelectorAll(s)];
      live = { d: q('[data-d]'), b: q('[data-b]'), h: q('[data-h]'), base: el.querySelector('[data-turn=base]'), eyes: el.querySelector('[data-turn=eyes]'), pupil: q('[data-pupil]'), open: el.querySelector('[data-open]'), shut: el.querySelector('[data-shut]') };
    };

    // 뜯긴 스티커: 물건에서 떨어져 발치에 쌓인다. 내려앉을 자리는 차례마다 정해져 있다. 오래된 것일수록 색이 바랜다
    const SZ = 78, old = (i, n) => min(1, i / 26), land = (i, n) => { const f = (i * .618 + .22) % 1, g = (i * .377 + .4) % 1, up = i / max(n, 16), w = 122 * (1 - .62 * up); return { x: 74 + (f - .5) * 2 * w, y: 399 - 74 * up * (1 - abs(f - .5)) - 7 * g, r: (g - .5) * 120 }; }; let lo = -48; // lo: 더미의 왼쪽 끝. 화면 밖으로 나가지 않게 당긴다
    const abs = Math.abs, litter = u => {
      bits.forEach(q => { q.style.transition = 'opacity .18s'; q.style.opacity = 0; setTimeout(() => q.remove(), 200); }); bits = []; lay = act === 'tear' && u?.lay || 0; const d = L.get('right')?.s.children[1]; if (d) { d.style.opacity = d.style.rotate = ''; d.style.removeProperty('--red'); d.k = 0; }
      for (let i = 0; i < lay; i++) { const q = document.createElement('i'); q.className = 'rip'; q.style.cssText = `position:absolute;left:0;top:0;width:${SZ / B[2] * 100}%;aspect-ratio:1;opacity:0;pointer-events:none;background:url(${u.torn}) ${min(2, old(i) * 3 | 0) * 50}% 0/300% 100%`; if (i % 4 === 1) el.insertBefore(q, L.get('body').s); else el.append(q); bits.push(q); }
      if (lay) lo = max(-48, SZ / 2 + 6 + B[0] - (el.getBoundingClientRect().left + scrollX) / (el.clientWidth / B[2] || 1));
    };
    const fade = v => `rgb(${[[213, 227], [56, 167], [47, 147]].map(([a, b]) => Math.round(a + (b - a) * v)).join()})`; // 붙어 있는 스티커도 밑으로 갈수록 바랜다
    /** 뜯기 시작한 지 u초의 스티커들 */
    const strew = u => {
      if (u > CC.rips(lay).at(-1) + .7 && bits.k === k) return; // 다 내려앉은 뒤에는 크기가 바뀔 때만 다시 놓는다
      bits.k = k;
      const R = CC.rips(lay), { b } = L.get('right'), d = L.get('right').s.children[1], sx = b[0] + b[2] * .66, sy = b[1] + b[3] * .76, n = R.filter(x => x <= u).length;
      if (d) { d.style.opacity = n < lay ? 1 : 0; if (d.k !== n) { d.k = n; d.style.setProperty('--red', fade(old(n))); d.style.rotate = `${n ? (n % 2 ? -1 : 1) * (5 + n * 7 % 9) : 0}deg`; } }
      bits.forEach((q, i) => {
        const p = clamp((u - R[i]) / (i < 3 ? .62 : .5)), e = land(i, lay), ex = lo + (e.x + 48) * (196 - lo) / 244, x = sx + (ex - sx) * p, y = sy + (e.y - sy) * p - (150 + i * 37 % 90) * 4 * p * (1 - p), r = 10 + (e.r - 10 - 360) * p;
        q.style.opacity = u < R[i] ? 0 : 1; q.style.transform = `translate(${((x - SZ / 2 - B[0]) * k).toFixed(1)}px,${((y - SZ / 2 - B[1]) * k).toFixed(1)}px) rotate(${r.toFixed(1)}deg)`;
      });
    };
    const frame = (now, dt) => {
      const s = now / 1000, t = s + t0, w = el.clientWidth; if (!w) return; k = w / B[2];
      // 시선: 손가락이나 마우스를 보다가, 멈추면 두리번거린다
      if (now - P.at < 3200) { const r = el.getBoundingClientRect(), dx = P.x - r.left - r.width / 2, dy = P.y - r.top - r.height * .42, d = hypot(dx, dy) || 1, f = min(1, d / 170); aim.x = dx / d * f; aim.y = dy / d * f; aim.next = 0; }
      else if (s > aim.next) { const idle = random() < .45; aim.x = idle ? 0 : random() * 1.6 - .8; aim.y = idle ? 0 : random() * .9 - .4; aim.next = s + 1.2 + random() * 2.6; }
      const e = 1 - exp(-dt * 8); look.x += (aim.x - look.x) * e; look.y += (aim.y - look.y) * e;
      const lk = act === 'wait' ? { x: look.x * .25, y: -1.1 } : look;

      const pose = CC.pose[id](t, m, lk, act, s - changed, lay), mix = clamp((s - changed) / .38), z = 1 - (1 - mix) ** 3;
      if (from && z < 1) for (const a in pose) { const q = pose[a], f = from[a] || {}; for (const v of ['r', 'x', 'y', 'sx', 'sy']) if (q[v] !== undefined || f[v] !== undefined) { const d = v[0] === 's' ? 1 : 0; q[v] = (f[v] ?? d) + ((q[v] ?? d) - (f[v] ?? d)) * z; } }
      cur = pose; pose.fx = { y: 3 * sin(t * 2.6) };

      let y = 0, sy = 1; if (hop) { const q = (s - hop.t) / hop.d; if (q >= 1) hop = null; else [y, sy] = hopAt(q, hop.h); }
      if (z < 1) sy *= 1 - .05 * sin(mix * PI);
      const root = mul(local({ y, sy, sx: 1 / Math.sqrt(sy) }, [200, 408]), CC.fit(c)), W = CC.matrices(c, list, pose, lk, root);

      // 눈 깜빡임
      let bl = 1; if (m !== 'joy' && m !== 'sleepy') { const q = (s - blinkAt) / .17; if (q > 1) blinkAt = s + (random() < .18 ? .12 : 1.8 + random() * 3.6); else if (q > 0) bl = 1 - .93 * sin(q * PI); }
      for (const l of list) {
        const r = L.get(l.id); let M = W[l.id], b = r.b;
        if (l.ground) M = local({ sx: 1 + y / 170, sy: 1 + y / 170 }, [200, 408]);
        if (l.blink && bl < 1) M = mul(M, local({ sy: bl }, [200, l.blink]));
        const tx = (M[0] * b[0] + M[2] * b[1] + M[4] - b[0]) * k, ty = (M[1] * b[0] + M[3] * b[1] + M[5] - b[1]) * k;
        r.s.style.transform = `matrix(${M[0].toFixed(4)},${M[1].toFixed(4)},${M[2].toFixed(4)},${M[3].toFixed(4)},${tx.toFixed(2)},${ty.toFixed(2)})`;
      }
      if (lay) strew(s - changed);
      if (live.shut) { const c2 = bl < .5; live.open.setAttribute('opacity', c2 ? 0 : 1); live.shut.setAttribute('opacity', c2 ? 1 : 0); }
      if (live.pupil.length) { const T = `translate(${(lk.x * 8).toFixed(1)} ${(lk.y * 6).toFixed(1)})`; live.pupil.forEach(q => q.setAttribute('transform', T)); }
      if (c.turn) { const a = lk.x * .5, b = lk.y * .2, key = a.toFixed(2) + b.toFixed(2) + m + p.name; if (key !== turned) { turned = key; const h = c.head(p, m, a, b); live.base.innerHTML = h.base; live.eyes.innerHTML = h.eyes; } }
      if (c.live) {
        const v = c.live(t, m); live.d.forEach(q => q.setAttribute('d', v[q.dataset.d]));
        live.b.forEach(q => { const [i, j] = q.dataset.b.split(','), a = v['bd' + i][j]; q.setAttribute('cx', CC.n(a[0])); q.setAttribute('cy', CC.n(a[1])); });
        live.h.forEach(q => { const a = v.hem[q.dataset.h]; q.setAttribute('cx', CC.n(a[0])); q.setAttribute('cy', CC.n(a[1] - 4)); });
      }
    };
    const set = (v, things) => { const q = things ? hold(v, things) : things === 0 ? [] : load; if (v === act && JSON.stringify(q) === JSON.stringify(load)) return; from = cur; changed = performance.now() / 1000; act = v; m = CC.faceOf(v); load = q; draw(); litter(things); rest(); };
    const rest = () => { // 움직임을 줄인 설정에서는 멈춘 그림
      const w = el.clientWidth || 300; k = w / B[2]; const W = CC.matrices(c, list, CC.pose[id](CC.stay(act), m, { x: 0, y: act === 'wait' ? -1.1 : 0 }, act, act === 'tear' ? 0 : .1), { x: 0, y: act === 'wait' ? -1.1 : 0 }, CC.fit(c));
      for (const l of list) { const { s, b } = L.get(l.id), M = l.ground ? CC.ID : W[l.id]; s.style.transform = `matrix(${M.slice(0, 4).map(v => v.toFixed(4))},${((M[0] * b[0] + M[2] * b[1] + M[4] - b[0]) * k).toFixed(2)},${((M[1] * b[0] + M[3] * b[1] + M[5] - b[1]) * k).toFixed(2)})`; }
      if (lay) strew(still.matches ? 99 : performance.now() / 1000 - changed); // 멈춘 그림에서는 다 뜯은 뒤의 모습
    };
    const me = {
      el, id, frame, rest, on: false,
      do(v, things) { set(v, things); return me; },
      wear(v) { p = CC.pal(c, v); draw(); rest(); return me; }, // 털 색을 바로 갈아입힌다
      hop(h = 44, d = .62) { if (!still.matches) hop = { t: performance.now() / 1000, d, h }; return me; },
      show(v) { me.on = v; L.forEach(r => { r.s.style.willChange = v && !still.matches ? 'transform' : ''; }); if (v) wake(); }
    };
    if (o.thing) load = hold(act, o.thing); draw(); rest(); all.add(me); see.observe(el); own.set(el, me);
    return me;
  };
  const own = new WeakMap(), see = new IntersectionObserver(v => v.forEach(e => own.get(e.target)?.show(e.isIntersecting)), { rootMargin: '40px' });
  const loop = now => {
    ticking = 0; const dt = min(.05, (now - last) / 1000 || .016); last = now; let any = 0;
    if (still.matches) { all.forEach(a => a.rest()); return; }
    all.forEach(a => { if (!a.el.isConnected) { all.delete(a); return; } if (a.on) { any = 1; a.frame(now, dt); } });
    if (any) wake();
  };
  const wake = () => { if (!ticking) ticking = requestAnimationFrame(loop); };
  addEventListener('resize', wake); still.addEventListener?.('change', wake);
}

export const rips = n => CC.rips(n);
export const dog = (el, act, thing, palette = 0) => CC.mount(el, 'dog', { act, thing, palette });
