// 덥수의 더미. 물건이 덥수 위로 모두 쏟아지고, 덥수가 몸을 털면 첫 화면에서 고른 것만 남는다. 할인 스티커는 스티커가 붙은 것들이 쏟아져 진짜 할인만, 나머지는 AI가 추천한 물건이 모두 쏟아져 그 칸의 것만.
// 저절로 털지 않는다. 손님이 털어야 보이고, 화면을 벗어났다 오면 다시 쏟아져서 또 털어야 한다. 날짜 막대를 누르면 그날의 것만 다시 쌓인다. 물건은 저마다 공 하나로 셈하고, 다 멈추면 계산도 멈춘다
import { dog } from './dog.js';
import { bars } from './core.js';

const G = 2600, STEP = 1 / 120, CELL = 80, { random, hypot, min, max, sin, cos, abs, sqrt } = Math;
const rnd = (a, b) => a + random() * (b - a);

/** open(id, 할인): 물건을 눌렀을 때 갈 주소. still: 움직임을 줄인 설정. follow(f): 첫 화면에서 고른 묶음이 바뀔 때마다 f(이름) */
export function heap(box, { open, still, fur, born, follow }) {
  const $ = s => box.querySelector(s), st = $('#st'), row = $('.bars'), range = $('#wr');
  // 칸마다 a 지금의 말, b 지난 날의 말, c 막대 위의 말, e 마지막 막대의 이름, f 맨 아래 설명 셋, d [날, 날의 이름, 물건들, 막대의 개수, 그날의 첫 줄], p 쏟을 물건(없으면 AI가 추천한 것 모두), t 할인 스티커를 붙일지
  const { k: kinds, g: goods, n: total, s: sets } = JSON.parse(document.querySelector('#lit').textContent); let set = sets[box.dataset.set], days, last, now;
  const load = () => { days = set.d; last = days.length - 1; now = new Set(days[last][2]); }; load();
  const cv = box.appendChild(document.createElement('canvas')), c2 = cv.getContext('2d'), layer = box.appendChild(document.createElement('div')), sheet = new Image();
  layer.className = 'its'; layer.setAttribute('aria-hidden', 'true');
  let W = 0, tall = 0, floor = 0, face = {}, dpr = 1, pet = null, all = [], raf = 0, prev = 0, left = 0, slow = 0, calm = 0, turn = 0, full = false, busy = false, near = false;

  // ===== 크기 =====
  const poured = () => set.p || goods.slice(0, total).map((_, i) => i), small = () => min(W > 800 ? 72 : 42, sqrt(W * st.clientHeight * .74 / poured().length / 3.7));
  const big = n => min(W > 800 ? 62 : 33, (W - 14) / 12, sqrt(.45 * W * st.clientHeight / max(n, 1) / 4.3));
  const flat = n => n < 7 || n * big(n) * 1.9 < W;
  const fit = () => {
    W = box.clientWidth; tall = box.clientHeight; dpr = min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = tall * dpr;
    const d = $('#dog2'), w = d.offsetWidth, foot = d.offsetTop + st.offsetTop + w * 426 / 440; floor = foot + w * .05;
    face = { x: W / 2, y: foot - w * .47, r: w * .235 };
  };

  // ===== 공 세계 =====
  const make = (i, x, y, r) => ({ i, x, y, px: x, py: y, r, R: r, a: rnd(-.6, .6), A: rnd(-.45, .45), w: 0 });
  const push = (b, vx, vy) => { b.px = b.x - vx * STEP; b.py = b.y - vy * STEP; };
  const fly = b => { const x = b.x - W / 2 + rnd(-30, 30), y = b.y - floor + st.clientHeight * .3, d = hypot(x, y) || 1, v = rnd(750, 1500); b.out = 1; b.w = rnd(-16, 16); push(b, x / d * v, y / d * v * .8 - rnd(350, 900)); };
  const drop = b => { b.el?.remove(); all.splice(all.indexOf(b), 1); };
  // 가까운 짝은 모눈으로 한 번만 찾고, 겹친 만큼 여러 번 나눠 밀어낸다
  const first = new Int16Array(4096), next = new Int16Array(1024), pair = new Int16Array(8192), live = [];
  function step() {
    let far = 0, r1 = 1, n = 0; live.length = 0;
    for (let i = all.length - 1; i >= 0; i--) {
      const b = all[i]; if (b.wait !== undefined && (b.wait -= STEP) <= 0) { delete b.wait; b.keep ? grow(b) : fly(b); }
      const vx = (b.x - b.px) * .994, vy = (b.y - b.py) * .994; b.px = b.x; b.py = b.y; b.x += vx; b.y += vy + (b.out ? .55 : 1) * G * STEP * STEP;
      if (b.gone || b.out) far = 1; // 날아가는 것이 남아 있으면 멈추지 않는다
      if (b.gone) { b.r *= .86; if (b.r < 2) drop(b); continue; }
      b.r += (b.R - b.r) * .07; b.a += b.w * STEP;
      if (b.out) { if (b.y < -80 || b.y > tall + 60 || b.x < -60 || b.x > W + 60) drop(b); continue; }
      b.w += (vx / STEP * .05 - (b.a - b.A) * 90 - b.w * 11) * STEP; if (b.slot !== undefined) b.x += (b.slot - b.x) * .045; else if (b.y > 0 && (b.n = (b.n || 0) + 1) < 480) { const e = b.r * 2.6; if (b.x < e) b.x += .08; else if (b.x > W - e) b.x -= .08; } // 양끝에 탑처럼 쌓이지 않게, 떨어진 뒤 4초 동안 안쪽으로 살짝 민다
      far = max(far, abs(vx) + abs(vy), abs(b.R - b.r) * .2); if (b.y > -40) { live.push(b); r1 = max(r1, b.r); }
    }
    const size = r1 * 2.1, wide = (W / size | 0) + 3, cell = b => min(4095, ((b.y + 40) / size | 0) * wide + (b.x / size | 0) + 1); first.fill(-1);
    live.forEach((b, i) => {
      const q = cell(b); // 먼저 들어온 것들 가운데 이웃 아홉 칸만 본다
      for (let y = -wide; y <= wide; y += wide) for (let x = -1; x < 2; x++) for (let k = q + x + y < 0 || q + x + y > 4095 ? -1 : first[q + x + y]; k >= 0; k = next[k]) { const o = live[k], m = b.r + o.r + 3; if (abs(o.x - b.x) < m && abs(o.y - b.y) < m && n < 8190) { pair[n++] = i; pair[n++] = k; } }
      next[i] = first[q]; first[q] = i;
    });
    for (let t = 0; t < 5; t++) {
      for (let k = 0; k < n; k += 2) {
        const b = live[pair[k]], o = live[pair[k + 1]], x = o.x - b.x, y = o.y - b.y, m = (b.r + o.r) * .97, dd = x * x + y * y; if (dd >= m * m) continue;
        const d = sqrt(dd) || .01, lap = (m - d) * .9 / d, w = o.r * o.r / (o.r * o.r + b.r * b.r); b.x -= x * lap * w; b.y -= y * lap * w; o.x += x * lap * (1 - w); o.y += y * lap * (1 - w);
      }
      for (const b of live) {
        if (b.slot === undefined) { const x = b.x - face.x, y = b.y - face.y, m = face.r + b.r * .55, dd = x * x + y * y; if (dd < m * m) { const d = sqrt(dd) || .01, z = (m - d) * .5 / d; b.x += x * z; b.y += y * z; } } // 얼굴은 가리지 않는다
        if (b.x < b.r + 2) b.x = b.r + 2; else if (b.x > W - b.r - 2) b.x = W - b.r - 2;
        if (b.y > floor - b.r) { b.y = floor - b.r; b.px += (b.x - b.px) * .12; }
      }
    }
    calm = far < .05 ? calm + 1 : 0;
  }
  function draw() {
    const off = all.every(b => b.el); if (off !== cv.hidden) cv.hidden = off; c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, cv.width, cv.height);
    for (const b of all) {
      if (b.el) { b.el.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px) rotate(${b.a.toFixed(3)}rad) scale(${(b.r / b.R0).toFixed(3)})`; b.el.classList.toggle('l', b.x > W - b.r * 1.55); continue; } // 오른쪽 끝에서는 스티커를 왼쪽에 붙여 잘리지 않게
      if (!sheet.naturalWidth) continue; const s = sin(b.a) * dpr, c = cos(b.a) * dpr, q = b.r * 1.2; c2.setTransform(c, s, -s, c, b.x * dpr, b.y * dpr); c2.drawImage(sheet, goods[b.i][1] * CELL, 0, CELL, CELL, -q, -q, q * 2, q * 2);
    }
  }
  const tick = t => { raf = 0; const gap = (t - prev) / 1000 || .016; left += min(.12, gap); prev = t; if (gap > .05 && dpr > 1 && ++slow > 12) { dpr = 1; cv.width = W; cv.height = tall; } // 느린 기기에서는 그림을 덜 촘촘히
    while (left > STEP) { step(); left -= STEP; } draw(); if (busy && !full) tell(); if (calm < 50) raf = requestAnimationFrame(tick); };
  const stir = () => { calm = 0; if (!raf) { prev = performance.now(); raf = requestAnimationFrame(tick); } };

  /** 남는 물건은 크게 키워 누를 수 있게 한다 */
  function grow(b) { const n = all.filter(x => x.keep).length; b.R = big(n); b.A = flat(n) ? 0 : rnd(-.3, .3); if (!b.el) body(b, b.R); }
  /** 그림 한 장짜리 몸. 작은 것은 캔버스에 그리고, 크거나 눌러야 하는 것만 이렇게 만든다 */
  function body(b, R) {
    const [k, h] = kinds[goods[b.i][1]], e = document.createElement('a'); b.R0 = R;
    e.href = open(goods[b.i][0], set.t); e.tabIndex = -1; e.style.setProperty('--r', `${b.R0 * 1.18}px`); e.innerHTML = `<img src="img/goods/${k}.webp" alt="" draggable="false"${h ? ` style="filter:hue-rotate(${h}deg)"` : ''}>${set.t ? '<b class="dc"></b>' : ''}`;
    e.addEventListener('click', v => { v.preventDefault(); location.href = open(goods[b.i][0], set.t); }); b.el = layer.appendChild(e);
  }
  /** 화면 폭에 들어가면 덥수 앞에 한 줄로 선다. 휴대폰에서는 여섯 개까지 */
  const line = () => { const a = all.filter(b => b.keep && !b.gone).sort((p, q) => p.x - q.x), n = a.length; layer.classList.toggle('row', flat(n)); a.forEach((b, i) => { if (!flat(n)) delete b.slot; else b.slot = W / 2 + (i - (n - 1) / 2) * min(W / max(n, 4), (W - 6) / n); }); };

  // ===== 말 =====
  const say = (a, n, z, t = set.a[0]) => { $('#f0').textContent = t; $('#fw').textContent = a; $('#fn').textContent = n; $('#fe').textContent = z; }, ask = () => say(set.a[1], '몇 개', '?');
  const tell = () => say(set.a[1], `${all.filter(b => !b.out).length}개`, '');
  const show = k => {
    const [, t, a, v, top0] = days[k], [top, head, tail] = k === last ? set.a : [top0 || set.b[0], `${t}${set.b[1]}`, set.b[2]]; row.querySelectorAll('i').forEach((b, i) => b.classList.toggle('on', i === k)); range.value = k; range.setAttribute('aria-valuetext', `${t}, ${v ?? a.length}개`);
    if (a.length) say(head, `${a.length}개`, tail, top); else say(head, '없어요', '', top);
  };
  const mood = n => pet?.do(n > 14 ? 'dance' : n ? 'hold' : 'tilt');
  const ready = v => { $('#then').classList.toggle('off', !v); $('#shake').hidden = v; layer.classList.toggle('rain', !v); };

  // ===== 장면 =====
  /** 그 조사일에 쌌던 물건만 남긴다 */
  function pick(k, at) {
    const on = new Set(days[k][2]), R = big(on.size); turn++; busy = full = false; ready(true); show(k); mood(on.size);
    for (const b of all) if (!on.has(b.i) || !b.keep) { b.gone = 1; delete b.wait; }
    const have = new Set(all.filter(b => !b.gone).map(b => b.i)); let j = 0;
    for (const b of all) if (!b.gone) { b.R = R; b.A = flat(on.size) ? 0 : rnd(-.3, .3); delete b.wait; }
    for (const i of on) if (!have.has(i)) { const b = make(i, rnd(R, W - R), at ?? st.offsetTop - R - 34 * j++, R); b.keep = 1; all.push(b); }
    for (const b of all) if (b.keep && !b.gone && !b.el) grow(b);
    line(); stir();
  }
  /** 셈을 미리 끝낸 멈춘 그림 */
  const rest = () => { all.splice(0).forEach(b => b.el?.remove()); pick(last); for (let i = 0; i < 700; i++) step(); draw(); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const clear = () => { turn++; busy = full = false; all.splice(0).forEach(b => b.el?.remove()); draw(); ready(false); ask(); pet.do('hold', 0); };
  /** 물건이 덥수 위로 쏟아진다. 털기 전에는 답을 보이지 않는다 */
  async function rain() {
    clear(); const me = turn, r = small(); full = true;
    [...poured()].sort(() => random() - .5).forEach((i, n) => { const b = make(i, rnd(r, W - r), -r - 6 - n * (set.p ? r * 1.1 : 5.6), r); all.push(b); if (set.p) body(b, r); }); stir();
    await wait(1150); if (me === turn) pet.do('peek');
  }
  async function shake() {
    const me = ++turn; busy = true; full = false; pet.do('shake'); $('#shake').hidden = true;
    for (const b of all) { b.keep = now.has(b.i) ? 1 : 0; b.wait = b.keep ? rnd(.5, .75) : rnd(.08, .78); } line(); stir();
    await wait(1250); if (me !== turn) return; busy = false; show(last); $('#fn').animate({ scale: [1.35, 1] }, { duration: 420, easing: 'cubic-bezier(.2,1.6,.4,1)' }); ready(true); pet.do('dance').hop(30);
    await wait(1500); if (me === turn) mood(now.size);
  }
  const again = () => { if (busy) return; full ? shake() : rain(); };

  /** 첫 화면에서 다른 칸을 고르면 여기도 그 칸으로 바뀐다 */
  function use(k) {
    if (!sets[k] || sets[k] === set) return; set = sets[k]; load();
    row.style.setProperty('--c', days.length); row.style.setProperty('--m', max(...days.map(d => d[3] ?? d[2].length))); row.querySelectorAll('i').forEach(b => b.remove()); row.insertAdjacentHTML('afterbegin', bars(days.map(d => [d[0], d[3] ?? d[2].length]), set.e)); range.max = last; $('#fq').textContent = set.c; [$('#f1').textContent, $('#f2').textContent, $('#f3').textContent] = set.f;
    if (!pet) show(last); else if (still) rest(); else if (near) rain(); else clear();
  }

  // ===== 손짓 =====
  range.addEventListener('input', () => pick(+range.value));
  for (const e of [$('#shake'), $('#redo'), st]) e.addEventListener('click', () => { if (near) again(); else st.scrollIntoView({ block: 'center', behavior: 'smooth' }); }); // 단추만 보이는 자리에서 누르면 덥수부터 보인다
  // 휴대폰을 흔들면 덥수도 몸을 턴다. 허락을 받아야 하는 기기에서는 묻지 않으며, 신호가 오는 기기에서만 안내를 보인다
  let hits = [];
  const jolt = e => {
    const a = e.acceleration, t = performance.now(); if (!a || a.x === null) return; $('#tip').hidden = false; if (!near || hypot(a.x, a.y, a.z) < 14) return;
    hits = [...hits.filter(x => t - x < 800), t]; if (hits.length > 4) { hits = []; if (full) shake(); }
  };

  new IntersectionObserver(async (v, o) => { // 가까이 오면 준비하고
    if (!v[0].isIntersecting) return; o.disconnect(); sheet.src = box.dataset.sheet; pet = dog($('#dog2'), 'hold', null, fur()); born(pet); fit(); let lost = false; try { await sheet.decode(); } catch { lost = true; }
    if (still || lost) { near = true; rest(); return; } clear(); // 그림을 못 받았으면 쏟지 않고 답을 보인다
    // 덥수가 눈에 들어오면 쏟고, 덥수와 막대가 모두 화면을 벗어나면 치운다
    new IntersectionObserver(w => { const e = w.at(-1); if (!near && (e.intersectionRatio >= .55 || e.intersectionRect.height > innerHeight * .45)) { near = true; rain(); } }, { threshold: [.2, .3, .4, .55] }).observe(st);
    const on = new Set(), out = new IntersectionObserver(w => { for (const e of w) e.isIntersecting ? on.add(e.target) : on.delete(e.target); if (!on.size && near) { near = false; clear(); } }); out.observe(st); out.observe($('.ctl'));
    addEventListener('devicemotion', jolt); addEventListener('pageshow', e => { if (e.persisted) near ? rain() : clear(); });
  }, { rootMargin: '300px' }).observe(st);
  let w0 = innerWidth; addEventListener('resize', () => { if (innerWidth === w0 || !pet) return; w0 = innerWidth; const done = !full && all.length; fit(); if (still || done) { turn++; busy = full = false; rest(); } else near ? rain() : clear(); });
  follow(use);
}
