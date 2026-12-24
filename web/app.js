import { worth, worthHtml, tenK, limText, verdictOf, eun, word, brief, ask, proof, goal, plan, altHtml, aiHtml, histHtml, chart, chartY, lowText, marts, questionHtml, questionList, daily, martName, won, noteRow, oneStop, kinds, names, verdict, reason, mi, esc, day, range, zone, gUrl, qUrl } from './core.js';
import { stage, picUrl, setBase, pic, dress, icon, kind, KIND, help } from './art.js';
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), root = document.documentElement, main = $('main'), { up, site, page } = main.dataset;
// 저장이 막힌 브라우저에서도 화면은 그대로 쓸 수 있다
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 이번 방문에만 쓴다 */ } } };
setBase(up);
const price = $('#price'), slide = $('#slide');
let D, g, mart, weeks = 4, left = 0, note = mem.get('note', []), sent = null, now = null, demo = 0;
if (!Array.isArray(note)) note = [];

const typed = () => +price.value.replace(/\D/g, '') || 0;
const at = i => note.findIndex(x => x.g === i.id && x.m === mart);
const good = (id, m) => D.goods.find(x => x.id === id && (!m || x.m[m]));
const count = () => { $$('.noteN').forEach(x => { x.textContent = note.length || ''; }); };
const save = () => { mem.set('note', note); count(); };
const to = (x, m) => gUrl(D, up, x, m);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const again = (el, c) => { if (!el || calm) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };

// ===== 움직임 =====
/** 새 색이 손끝에서 동그랗게 번진다 */
function wipe(k, x = innerWidth / 2, y = 300) {
  const h = $('.front') || $('.hero');
  if (root.dataset.v === k) return;
  const old = getComputedStyle(h).backgroundColor;
  root.dataset.v = k;
  $('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(h).backgroundColor);
  if (calm || !h.animate) return;
  h.querySelectorAll(':scope>.wipe').forEach(e => e.remove());
  const e = document.createElement('i'), b = h.getBoundingClientRect(), r = Math.hypot(b.width, b.height);
  e.className = 'wipe'; h.prepend(e); h.style.background = old;
  e.animate({ clipPath: [`circle(0 at ${x - b.left}px ${y - b.top}px)`, `circle(${r}px at ${x - b.left}px ${y - b.top}px)`] }, { duration: 520, easing: 'cubic-bezier(.3,.1,.2,1)' }).finished.then(() => { if (e.isConnected) { h.style.background = ''; e.remove(); } }, () => {});
}
/** 눈동자가 (x, y)를 본다 */
function look(x, y) {
  $$('.eye').forEach(e => { const b = e.getBoundingClientRect(), a = x - b.left - b.width / 2, c = y - b.top - b.height / 2, d = Math.hypot(a, c) || 1, k = Math.min(1, d / 90); e.style.setProperty('--x', (a / d * k).toFixed(2)); e.style.setProperty('--e', (c / d * k).toFixed(2)); });
}
const thumb = () => { const b = slide.getBoundingClientRect(), t = (slide.value - slide.min) / (slide.max - slide.min); return [b.left + 17 + (b.width - 34) * t, b.top + b.height / 2]; };
let rolling = 0;
/** 숫자가 굴러서 바뀐다 */
function roll(a, b, put, ms = 420) {
  cancelAnimationFrame(rolling);
  if (calm || a === b || document.hidden) return put(b, true);
  const t0 = performance.now(), f = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3; put(k === 1 ? b : Math.round((a + (b - a) * e) / 10) * 10, k === 1); if (k < 1) rolling = requestAnimationFrame(f); };
  rolling = requestAnimationFrame(f);
}
const seen = 'IntersectionObserver' in window && !calm ? new IntersectionObserver(a => a.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .3 }) : null;
/** 차트와 막대는 보일 때 그려진다 */
const watch = () => { if (seen) $$('.chart:not(.in),.race:not(.in)').forEach(e => { e.classList.add('ready'); seen.observe(e); }); };

// ===== 가격표 =====
function show(P, x, y) {
  const v = verdict(g, mart, P, weeks), changed = now !== v.kind;
  const c = $('.chart');
  if (P) { c.style.setProperty('--y', chartY(g, mart, P) + '%'); c.querySelector('.mine span').textContent = won(P); }
  c.querySelector('.mine').hidden = !P;
  $('.lows').innerHTML = lowText(g, mart, P);
  $('#sub').textContent = brief(v);
  $('#plan').innerHTML = plan(g, v, weeks, left);
  if (changed) {
    wipe(v.kind, x, y);
    $('.stage').dataset.k = v.kind;
    if (now) { again($('.bk'), 'bump'); if (v.kind === 'stock') again($('.rays'), 'on'); }
    $('#say').innerHTML = `<span>${word(g, v.kind)}</span>`;
    again($('#say'), 'up');
    $('#alt').innerHTML = altHtml(D, g, mart, v);
  }
  truth(P);
  now = v.kind;
}
/** 값을 밀면 AI가 말한 가성비가 맞는지도 함께 바뀐다 */
function truth(P) {
  const w = worth(D, g, mart, P), tf = $('#tf'), s = $('.worth');
  if (tf) { const t = verdictOf(w); tf.hidden = !w; if (tf.textContent !== t) { tf.textContent = t; tf.className = `tf ${w?.ok ? 'ok' : 'no'}`; again(tf, 'pop'); } }
  if (!w || !s) return;
  $('#tenk').innerHTML = tenK(D, g, w, P); $('#lim').innerHTML = limText(w);
  if (s.dataset.ok !== String(+w.ok)) { s.dataset.ok = +w.ok; $('#seal').textContent = w.ok ? '맞아요' : '아니에요'; again($('#seal'), 'pop'); }
}
const keepText = () => { const on = at(g) >= 0, b = $('[data-keep]'); b.innerHTML = on ? `${icon('ok')}담았어요` : '목록에 담기'; b.setAttribute('aria-pressed', on); };
function setPrice(n, from, x, y) {
  if (from !== 'type') price.value = n ? n.toLocaleString('ko-KR') : '';
  if (from !== 'slide') slide.value = n || slide.min;
  slide.setAttribute('aria-valuetext', won(n));
  show(n, x, y);
}
function pick(id, m = mart, top = true) {
  const old = typed();
  stopDemo();
  g = good(id) || g;
  if (!g.m[m]) m = D.marts.map(x => x[0]).find(k => g.m[k]);
  mart = m; mem.set('mart', mart); weeks = 4; left = 0;
  const j = g.m[mart], r = range(j);
  Object.assign(slide, r); $('.rail').style.setProperty('--z', zone(j) + '%');
  $('#name').innerHTML = `${pic(g)}<span><b>${esc(g.n)}</b><small>${esc(g.z)}</small></span>${icon('down')}`;
  $('#mart b').textContent = martName(D, mart);
  $('#ask').innerHTML = ask(g); $('#by').innerHTML = proof(D, g); $('#goal').textContent = goal(j);
  $$('.stage .it,.stage .aside').forEach(i => dress(i, g));
  $('#hist').innerHTML = histHtml(D, g, mart, j.l);
  $('#race').innerHTML = marts(D, g, mart);
  $('#worth').innerHTML = worthHtml(D, g, mart, j.l).replace('href="value.html"', `href="${up}value.html"`);
  $('#ai').innerHTML = aiHtml(D, g);
  const was = now; now = was && top ? was : null;
  if (now === null) $('.stage').dataset.k = '';
  show(j.l); $('#alt').innerHTML = altHtml(D, g, mart, verdict(g, mart, j.l));
  slide.value = j.l; slide.setAttribute('aria-valuetext', won(j.l));
  roll(old, j.l, n => { price.value = n.toLocaleString('ko-KR'); });
  keepText(); watch();
  history.replaceState(null, '', `#g${g.id}m${mi(D, mart)}`);
  if (top) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  requestAnimationFrame(() => look(...thumb()));
}
/** 처음 온 사람에게 손잡이를 한 번 밀어 보인다. 만지면 바로 멈춘다 */
function showHow() {
  const j = g.m[mart], a = j.l, b = j.t && a <= j.t ? j.u : j.t || Math.round(j.u * .9 / 10) * 10; // 이미 할인 중이면 보통 값으로 올려 보인다
  if (calm || mem.get('how') || a === b) return;
  mem.set('how', 1);
  const rail = $('.rail'), t0 = performance.now() + 900, st = +slide.step;
  rail.classList.add('demo');
  const f = t => {
    if (!demo) return;
    const k = (t - t0) / 1000, e = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x), p = e(k / .9) - e((k - 2.3) / .8);
    if (k > 0) { setPrice(k > 3.1 ? a : Math.round((a + (b - a) * p) / st) * st, '', ...thumb()); look(...thumb()); }
    if (k < 3.1) demo = requestAnimationFrame(f); else stopDemo();
  };
  demo = requestAnimationFrame(f);
}
function stopDemo() { if (demo) cancelAnimationFrame(demo); demo = 0; $('.rail')?.classList.remove('demo'); }

// ===== 고르는 창 =====
const open = (id, t) => { $(`#${id} h2`).textContent = t; const d = $('#' + id); if (!d.open) d.showModal(); d.scrollTop = 0; };
function openGoods(k) {
  const l = $('#pickList');
  l.innerHTML = k ? `<button type="button" class="back" data-back>${icon('go')}종류 다시 고르기</button>${names(D, mart, x => kind(x.c) === k)}` : `<label class="seek"><span class="sr">물건 이름</span>${icon('find')}<input id="seek" type="search" placeholder="이름으로 찾기" autocomplete="off"></label><div id="found">${kinds(D, mart)}</div>`;
  open('pick', k ? KIND.find(x => x[0] === k)[1] : '무엇을 사세요?');
}
function openMarts() {
  const has = k => page !== 'price' || g.m[k];
  $('#pickList').innerHTML = `<ul class="names">${D.marts.filter(([k]) => has(k)).map(([k, n]) => `<li><button type="button" data-m="${k}"${k === mart ? ' aria-current="true"' : ''}><b>${n}</b>${page === 'price' ? `<small>${won(g.m[k].l)}</small>` : ''}</button></li>`).join('')}</ul>`;
  open('pick', '어느 마트인가요?');
}
function openHelp(k) {
  if (k === 'why' && D) $('#whyText').textContent = reason(D, g, mart, verdict(g, mart, typed(), weeks));
  $$('#help [data-topic]').forEach(s => { s.hidden = s.dataset.topic !== k; });
  open('help', $(`#help [data-topic=${k}]`).dataset.t);
}

// ===== 오늘의 문제 =====
const today = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
let quiz = null;
const played = () => { const p = mem.get('days', {}); return p && typeof p === 'object' && !Array.isArray(p) ? p : {}; };
function streak() { const p = played(); let n = 0, d = Date.parse(today()); if (!p[today()]) d -= 864e5; while (p[new Date(d).toISOString().slice(0, 10)]) { n++; d -= 864e5; } return n; }
const sign = qs => qs.map(q => q.g.id + q.m[0] + q.i).join('.');
function openQuiz(date, friend = null) {
  // 자료가 갱신돼 문제가 달라졌으면 예전 답을 새 문제에 붙이지 않는다
  const [old, key] = String(played()[date] || '').split('|'), qs = daily(D, date);
  quiz = { date, friend, qs, a: key === sign(qs) && old.length === qs.length ? [...old].map(x => x === 's' ? 'stock' : 'wait') : [], open: false };
  drawQuiz();
}
const steps = (ok, i, n) => `<ol class="steps">${Array.from({ length: n }, (_, k) => `<li class="${k < ok.length ? ok[k] ? 'ok' : 'no' : k === i ? 'here' : ''}"><span class="sr">${k + 1}번 ${k < ok.length ? ok[k] ? '맞음' : '틀림' : ''}</span>${k < ok.length ? icon(ok[k] ? 'ok' : 'x') : ''}</li>`).join('')}</ol>`;
function drawQuiz() {
  const { friend, qs, a } = quiz, i = a.length, q = qs[i], ok = a.map((x, k) => x === qs[k].a);
  if (!q) return drawScore(ok);
  wipe('need');
  $('#after').innerHTML = '';
  $('#quiz').innerHTML = `${steps(ok, i, qs.length)}<p class="what">${friend != null && !i ? `친구는 ${friend}개 맞혔어요. ` : ''}<a href="https://www.genrank.com/ko-kr/q/${q.g.ai.q[0][0]}">AI ${q.g.ai.m.length}개</a>가 말한 <b>${esc(q.g.n)}</b> <small>${esc(q.g.z)}</small></p><h1 class="big">${won(q.P)}, 사 둘까?</h1><p class="sub">${day(D.days[q.i])} ${martName(D, q.m)}</p>
<div class="duel">${stage(q.g, 'ask')}</div>
<div class="choice"><button type="button" class="s" data-say="stock">사 둔다</button><button type="button" class="b" data-say="wait">기다린다</button></div><div id="out"></div>`;
  again($('#quiz'), 'enter');
}
function answerQuiz(said, x, y) {
  const { qs, a } = quiz, i = a.length, q = qs[i]; if (!q || quiz.open) return;
  a.push(said); quiz.open = true;
  const right = said === q.a, last = a.length === qs.length;
  $('.steps').outerHTML = steps(a.map((s, k) => s === qs[k].a), -1, qs.length);
  $('.stage').dataset.k = said; again($('.bk'), 'bump');
  wipe(said, x, y);
  $('.choice').remove();
  $('#quiz h1').textContent = right ? '맞았어요!' : '아쉬워요'; $('#quiz h1').tabIndex = -1; $('#quiz h1').focus({ preventScroll: true });
  $('#quiz .sub').innerHTML = q.a === 'wait' ? `두 달 안에 <b>${won(q.lo)}</b>까지 내렸어요` : `두 달 내내 <b>${won(q.lo)}</b> 이상이었어요`;
  if (right) again($('.rays'), 'on');
  $('#out').innerHTML = `<button type="button" class="go" data-next>${last ? '결과 보기' : '다음 문제'}</button>`;
  $('#after').innerHTML = `<section class="sec"><h2>${right ? '아낀 돈' : '놓친 돈'} <b class="n">${won(q.d)}</b>${help('chart', '가격 기록')}</h2>${chart(D, q.g, q.m, q.P, Math.min(D.days.length, q.i + 5), q.i)}<ul class="asks"><li><a href="${to(q.g, q.m)}">요즘 값으로 보기${icon('go')}</a></li></ul></section>`;
  watch();
  if (last) saveDay();
}
function saveDay() { const { date, qs, a } = quiz, p = played(); if (!p[date]) { p[date] = `${a.map(x => x[0]).join('')}|${sign(qs)}`; mem.set('days', p); } }
function drawScore(ok) {
  const { date, friend, qs, a } = quiz, n = ok.filter(Boolean).length;
  saveDay();
  const s = a.filter(x => x === 'stock').length - qs.filter(x => x.a === 'stock').length;
  const [who, t] = n === 5 ? ['stock', '가격표를 꿰뚫어 봐요'] : s > 0 ? ['stock', '일단 쟁이는 편이에요'] : s < 0 ? ['wait', '너무 참는 편이에요'] : ['need', '반은 사고 반은 참아요'];
  const saved = qs.reduce((x, q, i) => x + (ok[i] ? q.d : 0), 0), st = streak();
  wipe(who);
  $('#quiz').innerHTML = `${steps(ok, -1, qs.length)}<p class="score"><strong>${n}</strong><span>/ 5</span></p><h1 class="big type">${t}</h1><p class="sub">${friend != null ? (n > friend ? '친구를 이겼어요' : n < friend ? '친구에게 졌어요' : '친구와 비겼어요') : saved ? `${won(saved)} 아낀 셈이에요` : '내일 다시 풀어 봐요'}</p>${stage({ p: n === 5 ? 'trophy' : 'coins' }, who)}
<div class="acts"><button type="button" class="go" data-dare>친구에게 같은 문제 보내기</button></div>`;
  again($('#quiz'), 'enter'); if (n > 2) again($('.rays'), 'on');
  $('#after').innerHTML = `<section class="sec"><h2>${st > 1 ? `<b class="n">${st}</b>일째 푸는 중` : `${pic({ p: 'calendar' })}새 문제는 자정에`}</h2><ul class="qs">${qs.map((q, i) => `<li><a href="${to(q.g, q.m)}">${pic(q.g)}<span><b>${esc(q.g.n)}</b><em>${won(q.P)}, 그 뒤 ${won(q.lo)}${q.a === 'wait' ? '까지' : ' 이상'}</em></span><i class="mk ${ok[i] ? 'ok' : 'no'}">${icon(ok[i] ? 'ok' : 'x')}</i></a></li>`).join('')}</ul>${date !== today() ? '<p class="acts"><button type="button" class="go" data-today>오늘 문제 풀기</button></p>' : ''}</section>`;
}

// ===== 찾기, 질문, 목록 =====
function find() { $('#mart b').textContent = martName(D, mart); $('#qs').innerHTML = questionList(D, mart, x => qUrl(D, up, x, mart)); }
function question() { $('#mart b').textContent = martName(D, mart); $('#picks').innerHTML = questionHtml(D, D.qs.find(x => x.s === main.dataset.q), mart, to); }
const code = a => a.map(x => `${x.g}m${mi(D, x.m)}`).join('.');
function list() {
  const a = (sent || note).filter(x => good(x.g, x.m)), done = a.filter(x => x.ok).length, k = a.length ? done === a.length ? 'stock' : 'need' : 'wait';
  wipe(k);
  if (!$('#head .stage')) $('#head').innerHTML = `<h1 class="big">${sent ? '받은 목록' : '장보기 목록'}</h1><p class="sub"></p>${stage({ p: 'note' }, 'list')}`;
  $('#head .sub').textContent = !a.length ? '담은 물건이 아직 없어요' : sent ? `물건 ${a.length}개` : done === a.length ? '다 담았어요' : `${a.length}개 중 ${done}개 담았어요`;
  // 담은 것부터 바구니에 들어간다
  const inside = sent ? a : a.filter(x => x.ok), st = $('#head .stage'); st.dataset.k = a.length ? 'list' : 'wait'; st.dataset.n = Math.min(5, inside.length);
  $$('#head .it').forEach((e, i) => { if (inside[i]) dress(e, good(inside[i].g)); });
  $('#list').innerHTML = a.length ? `<ul class="notes">${a.map(x => noteRow(D, x, !!sent, to)).join('')}</ul><div class="acts"><button type="button" class="go" ${sent ? 'data-take>내 목록에 넣기' : 'data-send>목록 보내기'}</button></div>${oneStop(D, a)}` : `<div class="acts"><a class="go" href="${up}index.html">물건 고르러 가기</a></div>`;
  watch();
}

// ===== 보내기 =====
const load1 = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function picture(k, c, a, b, d) {
  const S = 1080, cv = Object.assign(document.createElement('canvas'), { width: S, height: S }), x = cv.getContext('2d'), ink = '#1B2440';
  await Promise.all(['64px Sign', '700 40px Body'].map(f => document.fonts.load(f, '가1'))).catch(() => {});
  const [bk, fr, it] = await Promise.all([picUrl('basket_back'), picUrl('basket_front'), picUrl('goods/' + kind(c))].map(load1));
  x.fillStyle = { stock: '#FFD84A', wait: '#A9D6FF' }[k] || '#BDEBD3'; x.fillRect(0, 0, S, S);
  const put = (t, y, f, w = 940) => { x.font = f; x.fillStyle = ink; x.textAlign = 'center'; let s = +f.match(/(\d+)px/)[1]; while (x.measureText(t).width > w && s > 28) x.font = f.replace(/\d+px/, `${s -= 2}px`); x.fillText(t, S / 2, y); };
  put(a, 120, '700 44px Body, sans-serif'); put(b, 240, '108px Sign, sans-serif'); put(d, 312, '700 42px Body, sans-serif');
  const W = k === 'wait' ? 620 : 700, H = W * 769 / 900, X = k === 'wait' ? 70 : 190, Y = 980 - H;
  x.drawImage(bk, X, Y, W, H);
  for (const [px, py, r] of { stock: [[.35, .47, .05], [.2, .53, -.19], [.51, .53, .19], [.25, .64, -.09], [.45, .64, .1]], need: [[.35, .51, .05]] }[k] || []) { x.save(); x.translate(X + W * (px + .15), Y + H * py - W * .15); x.rotate(r); x.drawImage(it, -W * .15, -W * .15, W * .3, W * .3); x.restore(); }
  x.drawImage(fr, X, Y, W, H);
  for (const e of [.401, .599]) { x.fillStyle = ink; x.beginPath(); x.arc(X + W * (e + (k === 'wait' ? .018 : 0)), Y + H * .735, W * .029, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(X + W * (e + (k === 'wait' ? .027 : .009)), Y + H * .717, W * .009, 0, 7); x.fill(); }
  if (k === 'wait') x.drawImage(it, 740, 720, 260, 260);
  put('쟁일까, 버틸까', 1040, '34px Sign, sans-serif');
  return new Promise(ok => cv.toBlob(ok, 'image/png'));
}
let toastT;
function toast(t) { let e = $('.toast'); if (!e) { e = document.createElement('p'); e.className = 'toast'; e.setAttribute('role', 'status'); document.body.append(e); } e.textContent = t; again(e, 'on'); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
async function send(text, url, p) {
  try {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) {
      const f = p && new File([await picture(...p)], 'price.png', { type: 'image/png' });
      await navigator.share(f && navigator.canShare?.({ files: [f] }) ? { files: [f], text: `${text}\n${url}` } : { text, url });
    } else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('복사했어요. 대화창에 붙여 넣으세요'); }
  } catch (e) { if (e.name !== 'AbortError') toast('보내지 못했어요. 주소창의 주소를 복사해 주세요'); }
}
function tell() {
  const v = verdict(g, mart, typed()), j = g.m[mart], m = martName(D, mart), w = word(g, v.kind);
  let t = j.k === 'flat' ? `${g.n}, ${m}에서는 미리 사 둘 필요 없대요. ${j.n}번 조사하는 동안 할인이 없었어요.` : j.t ? `${g.n}, ${m}에서 ${won(j.t)} 이하일 때 ${word(g, 'stock').includes('많이') ? '많이 사 두래요' : '사면 좋대요'}. 보통은 ${won(j.u)}이에요.` : `${g.n} ${won(v.P)}, ${m}에서는 “${w}”래요.`;
  const q = worth(D, g, mart, v.P);
  if (q) t = `${eun(g.ai.v[0][0])} ${g.ai.line.split('·')[0]} 가성비 좋다는데, ${m} ${won(v.P)}이면 ${q.ok ? `정말 같은 양으로 ${q.of}개 중 가장 싸대요.` : `같은 양으로 ${q.of}개 중 ${q.rank}번째래요. ${won(q.lim)} 아래여야 가장 싸대요.`}`;
  send(t, `${site}g/${g.id}.html#m${mi(D, mart)}`, v.kind === 'none' ? null : [v.kind, g.c, `${g.n}, ${m} ${won(v.P)}`, w, q ? `AI가 말한 가성비, ${verdictOf(q)}` : brief(v)]);
}

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (e.target.matches?.('dialog')) e.target.close(); return; }
  if (b.id === 'again') { load(); return; }
  const d = b.dataset;
  if (d.help) { openHelp(d.help); return; }
  if ('close' in d) { b.closest('dialog').close(); return; }
  if (!D) return;
  if (d.del) { const a = sent || note, i = a.findIndex(x => x.g === d.del && x.m === d.m); if (i >= 0) a.splice(i, 1); save(); list(); }
  else if (d.ok) { const x = note.find(y => y.g === d.ok && y.m === d.m); if (x) x.ok = !x.ok; save(); list(); again($('#head .bk'), 'bump'); $(`[data-ok="${d.ok}"][data-m="${d.m}"]`)?.focus(); }
  else if (d.kind) openGoods(d.kind);
  else if ('back' in d) openGoods();
  else if (d.g) { $('#pick').close(); pick(d.g); }
  else if (d.m) { $('#pick').close(); if (page === 'price') pick(g.id, d.m, true); else { mart = d.m; mem.set('mart', mart); page === 'find' ? find() : question(); } }
  else if (d.step) { weeks = Math.min(26, Math.max(1, weeks + +d.step)); show(typed()); $(`[data-step="${d.step}"]`)?.focus(); }
  else if (d.left) { left = Math.min(50, Math.max(0, left + +d.left)); show(typed()); $(`[data-left="${d.left}"]`)?.focus(); }
  else if ('keep' in d) { const i = at(g); i >= 0 ? note.splice(i, 1) : note.push({ g: g.id, m: mart, p: g.m[mart].l, d: g.m[mart].d }); save(); keepText(); again($('.bk'), 'bump'); if (i < 0) again($('.nav .noteN'), 'hop'); }
  else if (d.say) answerQuiz(d.say, e.clientX || undefined, e.clientY || undefined);
  else if ('next' in d) { quiz.open = false; drawQuiz(); scrollTo(0, 0); }
  else if ('today' in d) { history.replaceState(null, '', location.pathname); openQuiz(today()); scrollTo(0, 0); }
  else if ('dare' in d) { const n = quiz.a.filter((x, k) => x === quiz.qs[k].a).length; send(`마트 가격표 다섯 개, 나는 ${n}개 맞혔어. 사 둘까, 기다릴까?\n${quiz.a.map((x, k) => x === quiz.qs[k].a ? '●' : '○').join('')}`, `${site}quiz.html#d${quiz.date.replaceAll('-', '')}s${n}`, [root.dataset.v, quiz.qs[0].g.c, `${day(quiz.date)} 문제`, `5개 중 ${n}개`, $('.type').textContent]); }
  else if ('tell' in d) tell();
  else if ('send' in d) send(`장보기 목록 ${note.length}개. 물건마다 얼마일 때 많이 사야 하는지 적혀 있어요.`, `${site}list.html#l${code(note)}`);
  else if ('take' in d) { sent.forEach(x => { if (!note.some(y => y.g === x.g && y.m === x.m)) note.push({ ...x, p: good(x.g).m[x.m].l, d: good(x.g).m[x.m].d }); }); sent = null; $('#head').innerHTML = ''; history.replaceState(null, '', location.pathname); save(); list(); scrollTo(0, 0); }
  else if (b.id === 'name') openGoods();
  else if (b.id === 'mart') openMarts();
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'seek') { const w = t.value.replace(/\s/g, '').toLowerCase(); $('#found').innerHTML = w ? names(D, mart, x => `${x.n}${x.c}`.replace(/\s/g, '').toLowerCase().includes(w)) || '<p class="empty">이 마트 조사에는 없어요.</p>' : kinds(D, mart); }
  if (t.className === 'scrub') { const i = +t.value, v = +t.dataset.v.split(',')[i], y = t.dataset.y.split(',')[i], c = t.closest('.plot').querySelector('.cur'), x = (i + .5) / (+t.max + 1) * 100, s = v ? won(v) : '조사 없음'; c.hidden = false; c.style.setProperty('--cx', x + '%'); c.style.setProperty('--cy', y + '%'); c.classList.toggle('rt', x > 66); c.classList.toggle('lf', x < 34); c.firstChild.innerHTML = `<b>${s}</b> ${day(D.days[i]).slice(2)}`; t.setAttribute('aria-valuetext', `${day(D.days[i])} ${s}`); }
});
document.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' && !e.buttons) { look(e.clientX, e.clientY); const t = e.target; if (t.className === 'scrub') { const b = t.getBoundingClientRect(), i = Math.min(+t.max, Math.floor((e.clientX - b.left) / b.width * (+t.max + 1))); if (i !== +t.value) { t.value = i; t.dispatchEvent(new Event('input', { bubbles: true })); } } }
}, { passive: true });
if (price) {
  ['pointerdown', 'keydown'].forEach(k => addEventListener(k, () => { if (demo) { stopDemo(); setPrice(g.m[mart].l); } }, { capture: true }));
  price.addEventListener('focus', () => price.select());
  price.addEventListener('input', () => { if (!D) return; cancelAnimationFrame(rolling); const n = Math.min(9999999, typed()); price.value = n ? n.toLocaleString('ko-KR') : ''; setPrice(n, 'type'); });
  slide.addEventListener('input', () => { if (D) { cancelAnimationFrame(rolling); const p = thumb(); setPrice(+slide.value, 'slide', ...p); look(...p); } });
  price.closest('form').addEventListener('submit', e => { e.preventDefault(); price.blur(); });
}

function start() {
  const h = location.hash, hm = h.match(/m(\d)$/), m = mem.get('mart');
  mart = (/^#[gm]/.test(h) && hm && D.marts[hm[1]]?.[0]) || (D.marts.some(x => x[0] === m) ? m : main.dataset.m);
  count();
  if (page === 'price') { const id = h.match(/^#g(\d+)/)?.[1]; pick(id && good(id) ? id : main.dataset.g, mart, false); showHow(); }
  else if (page === 'find') { find(); watch(); }
  else if (page === 'question') question();
  else if (page === 'value') return;
  else if (page === 'list') { sent = /^#l/.test(h) ? h.slice(2).split('.').map(x => x.match(/^(\d+)m(\d)$/)).filter(Boolean).map(x => ({ g: x[1], m: D.marts[x[2]]?.[0] })).filter(x => good(x.g, x.m)) : null; if (!sent?.length) sent = null; list(); }
  else { const q = h.match(/^#d(20\d\d)(\d\d)(\d\d)s([0-5])$/), d = q && `${q[1]}-${q[2]}-${q[3]}`, fine = d && !isNaN(Date.parse(d)) && d <= today(); openQuiz(fine ? d : today(), fine ? +q[4] : null); }
}
function load() {
  $('#fail').hidden = true;
  const slow = setTimeout(() => { $('#wait').hidden = false; }, 1500), stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000);
  fetch(`${up}data.json`, { signal: stop.signal }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { D = d; start(); }).catch(e => { console.warn(e); $('#fail').hidden = false; })
    .finally(() => { clearTimeout(slow); clearTimeout(t); $('#wait').hidden = true; });
}
addEventListener('hashchange', () => { if (D && /^#[gld]/.test(location.hash)) start(); });
load();
// 한 번 열면 신호가 약한 곳에서도 열린다
if ('serviceWorker' in navigator) navigator.serviceWorker.register(`${up}sw.js`).catch(() => {});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); const b = $('#put'); if (!b) return; b.hidden = false; b.onclick = () => { b.hidden = true; e.prompt(); }; });
