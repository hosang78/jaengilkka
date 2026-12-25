// 덥수의 더미. AI가 추천한 물건이 덥수 위로 모두 쏟아지고, 덥수가 몸을 털면 지금 평소보다 싼 것만 남는다.
// 날짜 막대를 누르면 그 조사일에 쌌던 만큼 다시 쌓인다. 물건은 저마다 공 하나로 셈하고, 다 멈추면 계산도 멈춘다
import { dog } from './dog.js';

const G = 2600, STEP = 1 / 120, CELL = 80, { random, hypot, min, max, sin, cos, abs, sqrt } = Math;
const rnd = (a, b) => a + random() * (b - a);

/** open(id): 물건을 눌렀을 때 갈 주소. still: 움직임을 줄인 설정 */
export function heap(box, { open, still, fur, born }) {
  const $ = s => box.querySelector(s), st = $('#st'), bars = [...box.querySelectorAll('.bars i')], range = $('#wr');
  const { k: kinds, g: goods, d: days } = JSON.parse(document.querySelector('#lit').textContent), last = days.length - 1, now = new Set(days[last][1]);
  const cv = box.appendChild(document.createElement('canvas')), c2 = cv.getContext('2d'), layer = box.appendChild(document.createElement('div')), sheet = new Image();
  layer.className = 'its'; layer.setAttribute('aria-hidden', 'true');
  let W = 0, tall = 0, floor = 0, face = {}, dpr = 1, pet = null, all = [], raf = 0, prev = 0, left = 0, slow = 0, calm = 0, turn = 0, full = false, busy = false, seen = false;

  // ===== 크기 =====
  const small = () => sqrt(W * st.clientHeight * .74 / goods.length / 3.7);
  const big = n => min(W > 800 ? 62 : 33, (W - 14) / 12, sqrt(.45 * W * st.clientHeight / max(n, 1) / 4.3));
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
      if (b.el) { b.el.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px) rotate(${b.a.toFixed(3)}rad) scale(${(b.r / b.R0).toFixed(3)})`; continue; }
      if (!sheet.naturalWidth) continue; const s = sin(b.a) * dpr, c = cos(b.a) * dpr, q = b.r * 1.2; c2.setTransform(c, s, -s, c, b.x * dpr, b.y * dpr); c2.drawImage(sheet, goods[b.i][1] * CELL, 0, CELL, CELL, -q, -q, q * 2, q * 2);
    }
  }
  const tick = t => { raf = 0; const gap = (t - prev) / 1000 || .016; left += min(.12, gap); prev = t; if (gap > .05 && dpr > 1 && ++slow > 12) { dpr = 1; cv.width = W; cv.height = tall; } // 느린 기기에서는 그림을 덜 촘촘히
    while (left > STEP) { step(); left -= STEP; } draw(); if (busy && !full) tell(); if (calm < 50) raf = requestAnimationFrame(tick); };
  const stir = () => { calm = 0; if (!raf) { prev = performance.now(); raf = requestAnimationFrame(tick); } };

  /** 남는 물건은 크게 키워 누를 수 있게 한다 */
  function grow(b) {
    const [k, h] = kinds[goods[b.i][1]], e = document.createElement('a'), n = all.filter(x => x.keep).length; b.R = b.R0 = big(n); b.A = n > 6 ? rnd(-.3, .3) : 0;
    e.href = open(goods[b.i][0]); e.tabIndex = -1; e.style.setProperty('--r', `${b.R0 * 1.18}px`); e.innerHTML = `<img src="img/goods/${k}.webp" alt="" draggable="false"${h ? ` style="filter:hue-rotate(${h}deg)"` : ''}>`;
    e.addEventListener('click', v => { v.preventDefault(); location.href = open(goods[b.i][0]); }); b.el = layer.appendChild(e);
  }
  /** 여섯 개까지는 덥수 앞에 한 줄로 선다 */
  const line = () => { const a = all.filter(b => b.keep && !b.gone).sort((p, q) => p.x - q.x), n = a.length; layer.classList.toggle('row', n < 7); a.forEach((b, i) => { if (n > 6) delete b.slot; else b.slot = W / 2 + (i - (n - 1) / 2) * min(W / max(n, 4), (W - 6) / n); }); };

  // ===== 말 =====
  const say = (a, n, z) => { $('#fw').textContent = a; $('#fn').textContent = n; $('#fe').textContent = z; };
  const tell = () => say('지금 싼 건', `${all.filter(b => !b.out).length}개`, '');
  const show = k => {
    const n = days[k][1].length, d = k === last; bars.forEach((b, i) => b.classList.toggle('on', i === k)); range.value = k; range.setAttribute('aria-valuetext', `${days[k][0]}, ${n}개`);
    if (!n) say(d ? '지금 싼 건' : `${days[k][0]}엔`, '없어요', ''); else say(d ? '지금 싼 건' : `${days[k][0]}엔`, `${n}개`, d && n <= goods.length / 10 ? '뿐' : '');
  };
  const mood = n => pet?.do(n > 14 ? 'dance' : n ? 'hold' : 'tilt');
  const ready = v => { $('#then').classList.toggle('off', !v); $('#shake').hidden = v; };

  // ===== 장면 =====
  /** 그 조사일에 쌌던 물건만 남긴다 */
  function pick(k, at) {
    const on = new Set(days[k][1]), R = big(on.size); turn++; busy = full = false; ready(true); show(k); mood(on.size);
    for (const b of all) if (!on.has(b.i) || !b.keep) { b.gone = 1; delete b.wait; }
    const have = new Set(all.filter(b => !b.gone).map(b => b.i)); let j = 0;
    for (const b of all) if (!b.gone) { b.R = R; b.A = on.size > 6 ? rnd(-.3, .3) : 0; delete b.wait; }
    for (const i of on) if (!have.has(i)) { const b = make(i, rnd(R, W - R), at ?? st.offsetTop - R - 34 * j++, R); b.keep = 1; all.push(b); }
    for (const b of all) if (b.keep && !b.gone && !b.el) grow(b);
    line(); stir();
  }
  /** 셈을 미리 끝낸 멈춘 그림 */
  const rest = () => { all.splice(0).forEach(b => b.el?.remove()); pick(last); for (let i = 0; i < 700; i++) step(); draw(); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function rain() {
    const me = ++turn; all.splice(0).forEach(b => b.el?.remove()); full = busy = true; ready(false); say('지금 싼 건', '몇 개', '?'); pet.do('hold');
    const r = small(); goods.map((_, i) => i).sort(() => random() - .5).forEach((i, n) => all.push(make(i, rnd(r, W - r), -20 - n * 5.6, r))); stir();
    await wait(1150); if (me !== turn) return; pet.do('peek'); busy = false;
    await wait(6500); if (me === turn) shake(); // 직접 털어 볼 시간을 준다. 누르지 않으면 스스로 턴다
  }
  async function shake() {
    const me = ++turn; busy = true; full = false; pet.do('shake'); $('#shake').hidden = true;
    for (const b of all) { b.keep = now.has(b.i) ? 1 : 0; b.wait = b.keep ? rnd(.5, .75) : rnd(.08, .78); } line(); stir();
    await wait(1250); if (me !== turn) return; busy = false; show(last); ready(true); mood(now.size); pet.hop(26);
  }
  const again = () => { if (busy) return; full ? shake() : rain(); };

  // ===== 손짓 =====
  range.addEventListener('input', () => pick(+range.value));
  $('#shake').addEventListener('click', () => { if (full) shake(); });
  $('#redo').addEventListener('click', again); st.addEventListener('click', again);
  // 휴대폰을 흔들면 덥수도 몸을 턴다. 허락을 받아야 하는 기기에서는 묻지 않으며, 신호가 오는 기기에서만 안내를 보인다
  let hits = [], near = false;
  const jolt = e => {
    const a = e.acceleration, t = performance.now(); if (!a || a.x === null) return; $('#tip').hidden = false; if (!near || hypot(a.x, a.y, a.z) < 14) return;
    hits = [...hits.filter(x => t - x < 800), t]; if (hits.length > 4) { hits = []; again(); }
  };

  new IntersectionObserver(async (v, o) => { // 가까이 오면 준비하고
    if (!v[0].isIntersecting) return; o.disconnect(); sheet.src = box.dataset.sheet; pet = dog($('#dog2'), 'hold', null, fur()); born(pet); fit(); try { await sheet.decode(); } catch { seen = true; } try { seen ||= !!sessionStorage.getItem('heap'); } catch { /* 저장이 막혀도 볼 수 있다 */ }
    if (seen || still) rest(); else { ready(false); say('지금 싼 건', '몇 개', '?'); }
    new IntersectionObserver(w => { // 눈에 들어오면 쏟는다
      near = w[0].isIntersecting; if (!near || seen || still) return; seen = true; try { sessionStorage.setItem('heap', 1); } catch { /* 다음에 또 보여도 괜찮다 */ } rain();
    }, { threshold: .55 }).observe(st);
    if (!still) addEventListener('devicemotion', jolt);
  }, { rootMargin: '300px' }).observe(st);
  let w0 = innerWidth; addEventListener('resize', () => { if (innerWidth === w0 || !pet) return; w0 = innerWidth; turn++; busy = full = false; fit(); rest(); });
}
