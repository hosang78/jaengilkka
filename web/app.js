import { answer, best, biteNow, C, barks, calUrl, labelled, many, useDays, verdict, gauge, reasonOf, marts, aiHtml, pack, unpack, each, dealText, askForm, duoAsk, duoDone, tally, match, found, noteRow, oneStop, daily, chart, eun, won, esc, day, md, martName, mi, gUrl, Q, FUR, petName, packDog, readDog, ya, ga, wasAt, ago, nameTag } from './core.js';
import { setBase, pic, dress, thing, toy, icon, kind, KIND } from './art.js';
import { dog, rips } from './dog.js';
const $ = (s, r = document) => r.querySelector(s), $$ = s => document.querySelectorAll(s), root = document.documentElement, main = $('main'), { up, site, page } = main.dataset;
// 저장이 막힌 브라우저에서도 화면은 그대로 쓸 수 있다
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 이번 방문에만 쓴다 */ } } };
setBase(up);
let D, g, mart, sent = null, tag = 0, k1 = 1, own = false, off = false, friend = null, me = null, note = [];

const digits = t => +t.replace(/\D/g, '') || 0, one = () => each({ p: tag, k: k1 }), lines = t => esc(t).replace('\n', '<br>');
// 내 개: 털 색과 이름. 첫 화면을 친구가 보낸 주소로 열면 이번에는 친구네 개가 나온다
const mine = () => { const x = mem.get('my', null); return { f: FUR[x?.f] ? x.f : 0, n: petName(x?.n) }; }, guest = page === 'home' ? readDog(location.hash) : null, host = () => guest || mine();
const kin = new Set(), kept = d => { kin.add(d); return d; }; // 지금 화면에 있는 내 개들
const pet = $('#dog') && dog($('#dog'), $('#dog').dataset.act, null, host().f); if (pet && !guest) kept(pet);
const callName = () => $$('.cn').forEach(x => { x.textContent = ya(mine().n); }); callName();
/** 털 색이나 이름을 바꾸면 화면에 있는 내 개를 모두 바로 갈아입힌다 */
function groom() { const { f } = mine(); kin.forEach(d => { if (d.el.isConnected) d.wear(f).hop(26); else kin.delete(d); }); callName(); pals1(); }
addEventListener('pageshow', e => { if (e.persisted) groom(); });
// 빈 화면에는 갸우뚱하는 덥수를, 오류에는 울상인 덥수를 하나만 옮겨 다니며 쓴다
let blue; const lost = () => { const q = [...$$('[data-lost]')].find(x => x.offsetParent); if (!q) return; if (!blue) { blue = document.createElement('i'); blue.className = 'blue'; blue.setAttribute('aria-hidden', 'true'); q.prepend(blue); kept(dog(blue, q.id === 'fail' ? 'sad' : 'tilt', null, mine().f)); } else if (blue.parentNode !== q) q.prepend(blue); };
const today = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), stamp = d => d.slice(5).replace('-', '');
// ===== 덥수의 더미: 첫 화면에서만 불러온다 =====
const heapUp = () => $('#heap') && import('./heap.js').then(m => m.heap($('#heap'), { still: calm, follow: f => { addEventListener('tab', e => f(e.detail)); if (stage) f(stage.on()); }, fur: () => host().f, born: d => guest || kept(d), open: (id, sale) => { // 싼 까닭이 된 마트의 답으로 간다. 할인 스티커는 그 스티커를 붙인 마트로
  const x = D && good(id); return x ? to(x, (sale && D.deal.m.find(m => x.m[m])) || best(D, x).m) : `g/${id}.html`;
} }));
// ===== 첫 화면의 세 칸: 고른 칸의 물건을 덥수가 하나씩 물어 온다. 양옆 화살표를 누르거나 옆으로 밀어 넘기고, 물어 온 것을 누르면 그 물건 화면으로 간다 =====
let stage = null;
function yard() {
  const src = $('#feed'); if (!src || !pet) return;
  const F = JSON.parse(src.textContent), { day: d, week: w } = src.dataset, hero = $('.hero'), run = $('#run'), box = $('#stage'), tabs = [...$$('#tabs button')], order = tabs.map(b => b.dataset.tab), at = Object.fromEntries(Object.keys(F).map(k => [k, 0]));
  let on = order[0], busy = false, want = '', move = 0, later = 0, slid = false;
  const near = k => (k % F[on].length + F[on].length) % F[on].length, x = () => F[on][at[on]] || F[on][0], held = () => on === 'wait', it = () => ({ ...thing(`${up}img/goods/${x().i}.webp`, x().h), tag: !!x().t, lay: x().l ? x().l.length + 1 : 0 });
  /** 몇 번째인지. 찾던 물건이 이 묶음에 없는 것이면 세지 않고 앞에 둔다 */
  const count = i => { const a = F[on], own = a.filter(y => y.own).length; $('#nth').textContent = i < own ? '찾던 물건' : `${i - own + 1}/${a.length - own}`; };
  /** 이름, 값, 한마디. 바탕은 답의 색이다 */
  const tell = () => {
    const y = x(), q = $('#gotQ'); hero.dataset.k = y.k; $('#got').href = $('#what').href = `${up}g/${y.g}.html#m${y.m}`;
    $('#says').textContent = y.b; $('#says').classList.toggle('two', /할인 중/.test(y.b)); $('#what').innerHTML = `${nameTag(y.n, icon('go'))}<strong>${won(y.p)}<em>${esc(y.e)}</em></strong>`; $('#whatS').textContent = y.s;
    q.hidden = !y.a; if (y.a) { q.textContent = y.a; q.href = Q(y.q[0]); q.title = `GenRank 질문: ${y.q[1]}`; }
    $('#turn').hidden = F[on].length < 2; count(at[on]); again($('#what'), 'pop'); history.replaceState({ ...history.state, at: [on, at[on], Date.now()] }, '');
  };
  /** 스티커를 한 장씩 뜯을 때마다 값 옆의 때가 한 조사씩 거슬러 올라간다. 한 해 전에서 멈춘다 */
  let rolling = 0; const roll = y => {
    cancelAnimationFrame(rolling); const e = $('#what em'), t = $('#tell'); e.style.visibility = ''; if (calm || !y.l?.length) return;
    const R = rips(y.l.length + 1), t0 = performance.now(); let was = -1; t.setAttribute('aria-busy', 'true');
    const tick = now => { const s = (now - t0) / 1000, i = min(R.filter(r => r <= s).length, y.o || y.l.length); if (i !== was) { was = i; e.textContent = !i || i === (y.o || y.l.length) ? y.e : wasAt(...y.l[i - 1], y.p); e.style.visibility = i ? '' : 'hidden'; if (i && e.textContent === y.e) again(e, 'stop'); } if (s < R.at(-1) && x() === y) rolling = requestAnimationFrame(tick); else { if (x() === y) e.textContent = y.e; t.removeAttribute('aria-busy'); } };
    rolling = requestAnimationFrame(tick);
  };
  /** 기다릴 것은 머리에 얹고 꼼짝 않고, 나머지는 문다. 새 추천은 고개로 답하고 나서 문다 */
  const sit = () => {
    clearTimeout(later); again($('#says'), 'say1'); const y = x(), u = it(); if (held()) { pet.do('wait', u).hop(20); return; }
    if (y.t && !calm) { // 할인 스티커가 붙은 것은 먼저 맡아 본다. 진짜면 물고, 늘 붙어 있던 것이면 뜯는다
      const s = $('#says'), two = s.classList.contains('two'); s.textContent = '킁킁…'; s.classList.remove('two'); $('#tell').setAttribute('aria-busy', 'true'); pet.do('tear', u); roll(y);
      later = setTimeout(() => { s.textContent = y.b; s.classList.toggle('two', two); again(s, 'say1'); if (!y.l?.length) $('#tell').removeAttribute('aria-busy'); if (!y.l) pet.do('fetch', u).hop(34); }, 1000); return;
    }
    pet.do(y.l ? 'tear' : 'fetch', u).hop(34); if (on === 'new' && !calm) later = setTimeout(() => { pet.do(/^멍멍/.test(y.b) ? 'no' : 'yes', u); later = setTimeout(() => pet.do('fetch', u), 1100); }, 420);
  };
  // 누른 쪽 화면 밖으로 달려 나가 반대쪽에서 물고 들어온다. 컴퓨터에서는 제목 앞을 가로지른다
  const dash = (a, b, ms, ease) => run.animate([{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }], { duration: ms, easing: ease, fill: 'forwards' }).finished, side = k => { const r = $('#got').getBoundingClientRect(); return k > 0 ? innerWidth - r.left + 20 : -r.right - 20; };
  const go = async (f, k) => {
    if (busy) return; busy = true; clearTimeout(later);
    const swap = () => { f?.(); at[on] = near(at[on] + move); move = 0; hero.classList.toggle('lift', held()); tell(); };
    try {
      if (calm) swap(); else { pet.do('run'); $('#tell').classList.add('gone', 'hush'); await dash(0, side(k), 300, 'cubic-bezier(.6,0,.9,.6)'); swap(); $('#tell').classList.remove('gone'); pet.do('run', it()); const l = side(-k); await dash(l, 0, min(760, 330 + abs(l) * .4), 'cubic-bezier(.2,.7,.3,1)'); }
      $('#tell').classList.remove('hush'); sit();
    } finally { busy = false; $('#tell').classList.remove('gone', 'hush'); }
    const t = want; want = ''; if (t && t !== on) go(() => pick(t), to2(t)); else if (move) go(null, Math.sign(move)); // 달리는 동안 누른 것은 이어서 한다
  };
  const to2 = k => order.indexOf(k) - order.indexOf(on), mark = k => { tabs.forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === k)); dispatchEvent(new CustomEvent('tab', { detail: k })); }, pick = k => { on = k; mark(k); };
  const step = k => { move += k; if (!want) count(near(at[on] + move)); if (!busy) go(null, k); };
  $('#tabs').addEventListener('click', e => { const k = e.target.closest('button')?.dataset.tab; if (!k) return; mark(k); move = 0; if (busy) want = k; else if (k !== on) go(() => pick(k), to2(k)); });
  $('#more').addEventListener('click', () => step(1)); $('#prev').addEventListener('click', () => step(-1));
  // 옆으로 밀어도 넘어간다
  let px = 0, py = 0; box.addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; slid = false; });
  box.addEventListener('pointerup', e => { const x1 = e.clientX - px, y1 = e.clientY - py; if (F[on].length > 1 && abs(x1) > 40 && abs(x1) > abs(y1) * 1.5 && !e.target.closest('button')) { slid = true; step(x1 < 0 ? 1 : -1); } });
  for (const s of ['#got', '#what']) $(s).addEventListener('click', e => { if (busy || slid) e.preventDefault(); slid = false; }); // 달리는 동안에는 앞의 물건으로 가지 않는다
  // 지난번에 연 뒤로 새 자료가 나온 칸에는 그렇다고 적고, 그 칸부터 보인다
  const was = mem.get('sale', null), ids = F.now.map(y => y.g), offs = F.deal.map(y => `${y.g}:${y.p}`).join(), cheap = was?.d < d && ids.some(i => !was.i?.includes(i)), deal = !!was?.l && was.l !== offs, fresh = was?.w < w && F.new.length > 0;
  for (const t of tabs) if ({ deal, now: cheap, new: fresh }[t.dataset.tab]) { t.children[0].textContent = '새로 나왔어요'; t.classList.add('hot'); }
  if (was?.d !== d || was?.w !== w || was?.l !== offs) mem.set('sale', { d, w, i: ids, l: offs });
  // 물건 화면에 갔다 바로 돌아오면 보던 것부터. 새로 열거나 오래 지났으면 처음부터
  const [seen, i, t] = (performance.getEntriesByType('navigation')[0]?.type === 'back_forward' && history.state?.at) || []; stage = { F, at, x, tell, sit, pick, on: () => on, first: order.includes('now') ? 'now' : order[0], back: Date.now() - t < 18e5 && F[seen]?.[i] };
  if (stage.back) { pick(seen); at[seen] = i; hero.classList.toggle('lift', held()); sit(); tell(); } else if (fresh && !cheap && !deal && !guest) { pick('new'); sit(); tell(); } else { pet.do(held() ? 'wait' : x().l ? 'tear' : 'fetch', it()); roll(x()); }
}
const good = (id, m) => D.goods.find(x => x.id === id && (!m || x.m[m]));
const to = (x, m) => gUrl(D, up, x, m);
const { min, abs } = Math, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const again = (el, c) => { if (!el || calm) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };

// ===== 목록 저장. 다른 탭에서 넣은 것이 지워지지 않게, 고치기 바로 전에 저장된 것을 다시 읽는다 =====
const read = () => { const a = mem.get('note', note); note = Array.isArray(a) ? a : []; $$('.noteN').forEach(x => { x.textContent = note.length || ''; }); return note; };
const edit = f => { read(); f(note); mem.set('note', note); read(); };
addEventListener('storage', e => { if (e.key === 'note' && D) { read(); if (page === 'list') list(); if (page === 'price') keepText(); } });

// ===== 물건 화면: 답 하나 =====
const sureOf = v => !/^(none|odd)$/.test(v.kind), said = () => answer(g, mart, one(), k1, off); // off: 할인 스티커가 붙은 값
function show() {
  const P = one(), A = said(), { v, w } = A, a = $('#ans');
  a.dataset.k = root.dataset.v = A.k; $('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(a).backgroundColor);
  $('#say').textContent = w; $('#say').classList.toggle('long', w.length > 6); $('#aiN').textContent = A.lead; $('#aiN').hidden = !g.ai; $('#sub').innerHTML = lines(A.s); $('#gauge').innerHTML = gauge(g, v); pet?.do(A.act, { ...toy(g), tag: A.deal, n: many(A), lay: A.lay?.length || +(A.act === 'tear') }); plan(v);
  $('#lab').innerHTML = `<b>${mart}</b>${own ? off ? '내가 본 할인 값' : '내가 본 값' : `${md(g.m[mart].d)} ${off ? '할인 값' : '값'}`}`;
  $('#val').innerHTML = `<b>${won(P)}</b>${k1 > 1 ? dealText({ p: tag, k: k1 }) : '눌러서 고치기'}`;
  again($('#say'), 'pop');
}
const plan = v => { const e = $('#cal'), u = calUrl(D, g, mart, v, site); e.hidden = !u; if (u) e.href = u; };
const press = (k, v) => $$(`[data-${k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === String(v)));
const keepText = () => { const on = read().some(x => x.g === g.id && x.m === mart); $('#keep').setAttribute('aria-pressed', on); $('#keep').textContent = on ? '목록에 있어요' : '목록에 담기'; };
function item(id, m, x) {
  g = good(id) || g; if (!g.m[m]) m = D.marts.map(y => y[0]).find(k => g.m[k]);
  mart = m; mem.set('mart', m); tag = x ? x.p : g.m[m].l; k1 = x ? x.k : 1; own = !!x; off = x ? !!x.y : labelled(g.m[m]);
  $('#name').innerHTML = `${esc(g.n)} <small>${esc(g.z)}</small>`; 
  const q = $('#gq'); q.href = g.ai ? Q(g.ai.q[0][0]) : C('products'); q.textContent = `GenRank.com${g.ai ? ' 답 보기' : ''}`;
  show(); keepText();
}

// ===== 친구와 비교 =====
let fm = null, fk = 1, ft = false, pal = { f: 0, n: '덥수' };
const duo = (h, k) => { root.dataset.duo = k; $('#duo').innerHTML = h; if (k === 'done') root.dataset.v = $('.done').dataset.k; scrollTo(0, 0); };
/** 내가 있는 마트는 마지막에 고른 곳. 친구와 같은 곳이면 다른 마트부터 */
function askDuo() { const a = [mem.get('mart'), ...D.marts.map(x => x[0])].filter(k => g.m[k]); fm = a.find(k => k !== friend.m) || a[0]; fk = 1; duo(duoAsk(D, g, friend, fm, fk, pal), 'ask'); const p = dog($('#pal'), calm ? 'fetch' : 'run', toy(g), pal.f); if (!calm) $('#pal').animate([{ transform: 'translateX(-130%)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.7,.3,1)' }).finished.then(() => p.do('fetch', toy(g)).hop(30)).catch(() => {}); }
/** 비교한 결과. 싼 쪽의 개가 춤춘다 */
function doneDuo() { duo(duoDone(D, g, friend, me, pal, mine()), 'done'); for (const [id, f] of [['pal', pal.f], ['mine', mine().f]]) { const e = $('#' + id), d = dog(e, e.dataset.act, toy(g), f); if (id === 'mine') kept(d); } }
function solo() { delete root.dataset.duo; $('#duo').innerHTML = ''; const x = me; friend = me = null; history.replaceState(null, '', location.pathname); item(g.id, x ? x.m : mart, x); }
const link = h => `${site}g/${g.id}.html${h}`, name = () => `${g.n} ${g.z}`;
function tell() {
  const { y } = said(), dug = !y ? '' : y.up ? ` 할인 중인데 ${ago(y.n)}보다 ${won(one() - y.p)} 올랐대.` : ` ${y.t}이었대.`; // 스티커 밑에서 나온 것도 함께 알린다
  const x = { m: mart, p: tag, k: k1, t: stamp(own ? today() : g.m[mart].d), ...(own ? {} : { s: 1 }) }, w = martName(D, mart);
  send(`${ga(mine().n)} ${name()} 물고 갔어!\n${own ? `여기 ${eun(w)}` : `${w} ${md(g.m[mart].d)} 조사 값은`} ${k1 > 1 ? '하나에 ' : ''}${won(one())}${dealText(x) ? ` (${dealText(x)})` : ''}.${dug} 거기는 얼마야?`, link(pack(D, x, null, mine())));
}
function reply() {
  const d = each(me) - each(friend);
  send(`${ga(mine().n)} 답장 물고 갔어!\n${name()}, 여기 ${eun(martName(D, me.m))} ${me.k > 1 ? '하나에 ' : ''}${won(each(me))}${dealText(me) ? ` (${dealText(me)})` : ''}. ${!d ? '두 곳이 같아.' : `${d < 0 ? '여기' : '거기'}가 하나에 ${won(Math.abs(d))} 싸!`}`, link(pack(D, me, friend, mine())));
}
let toastT;
function toast(t) { let e = $('.toast'); if (!e) { e = document.createElement('p'); e.className = 'toast'; e.setAttribute('role', 'status'); document.body.append(e); } e.textContent = t; again(e, 'on'); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2400); }
/** 글과 링크만 보낸다. 그림 파일을 붙이면 카카오톡이 글과 링크를 버린다. 물건 그림은 링크 미리보기로 나온다 */
async function send(text, url) {
  try {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ text: `${text}\n${url}` });
    else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('복사했어요. 대화창에 붙여 넣으세요'); }
  } catch (e) { if (e.name !== 'AbortError') toast('보내지 못했어요. 주소창의 주소를 복사해 주세요'); }
}

// ===== 창 =====
const open = (id, t) => { $(`#${id} h2`).textContent = t; const d = $('#' + id); if (!d.open) d.showModal(); d.scrollTop = 0; };
function openBox(h, t) { $('#pickList').innerHTML = h; open('pick', t); }
function openPrice() { fm = mart; fk = k1; ft = off; openBox(askForm(D, g, fm, ft ? 's' : fk, 0, '사도 될까?', true), '매장에서는 얼마예요?'); $('#pick').classList.add('up'); $('#fprice').focus(); }
$('#pick')?.addEventListener('close', () => $('#pick').classList.remove('up'));
/** 내 개 고르기. 고른 개는 이 휴대폰에만 적어 두고, 친구에게 보낼 때 주소 끝에 붙인다 */
let my = null, pup = null;
function openPet(t, go, u) {
  my = mine(); openBox(`<div class="mk"><i id="pup" aria-hidden="true"></i><div class="fur" role="group" aria-label="털 색">${FUR.map(([n, c], i) => `<button type="button" data-fur="${i}" aria-pressed="${i === my.f}" aria-label="${n}" style="--c:${c}"></button>`).join('')}</div><label class="nm"><span>이름</span><input id="nm" maxlength="6" autocomplete="off" value="${esc(my.n)}"></label><button type="button" class="go" data-pet="${go}">${go === 'send' ? '친구에게 보내기' : '이 개로 할게요'}</button></div>`, t);
  pup = dog($('#pup'), u ? 'fetch' : 'dance', u, my.f);
}
function savePet() { my.n = petName($('#nm').value); mem.set('my', my); $('#pick').close(); groom(); }
function openHelp(k) { $$('#help [data-topic]').forEach(s => { s.hidden = s.dataset.topic !== k; }); open('help', $(`#help [data-topic=${k}]`).dataset.t); }

// ===== 오늘의 문제 =====
let quiz = null;
const played = () => { const p = mem.get('days', {}); return p && typeof p === 'object' && !Array.isArray(p) ? p : {}; };
function streak() { const p = played(); let n = 0, d = Date.parse(today()); if (!p[today()]) d -= 864e5; while (p[new Date(d).toISOString().slice(0, 10)]) { n++; d -= 864e5; } return n; }
const sign = qs => qs.map(q => q.g.id + q.m[0] + q.i).join('.');
function openQuiz(date, fr = null) {
  // 자료가 갱신돼 문제가 달라졌으면 예전 답을 새 문제에 붙이지 않는다
  const [old, key] = String(played()[date] || '').split('|'), qs = daily(D, date);
  quiz = { date, fr, qs, a: key === sign(qs) && old.length === qs.length ? [...old].map(x => x === 's' ? 'stock' : 'wait') : [] };
  drawQuiz();
}
const steps = (ok, i, n) => `<ol class="steps">${Array.from({ length: n }, (_, k) => `<li class="${k < ok.length ? ok[k] ? 'ok' : 'no' : k === i ? 'here' : ''}"><span class="sr">${k + 1}번 ${k < ok.length ? ok[k] ? '맞음' : '틀림' : ''}</span>${k < ok.length ? icon(ok[k] ? 'ok' : 'x') : k + 1}</li>`).join('')}</ol>`;
const oks = () => quiz.a.map((x, k) => x === quiz.qs[k].a);
const about = (q, art = pic(q.g), more = '') => `<div class="about">${art}<p><b>${esc(q.g.n)}</b><small>${esc(q.g.z)}, ${martName(D, q.m)}${more}</small><small>${day(D.days[q.i])}</small></p></div>`;
const whose = g => g.ai ? `, <a href="${Q(g.ai.q[0][0])}" title="GenRank 질문: ${esc(g.ai.q[0][1])}">AI ${g.ai.m.length}곳 추천</a>` : '';
/** 퀴즈에서도 덥수가 묻고, 다 풀면 함께 기뻐하거나 아쉬워한다 */
const BUD = '<i class="bud" aria-hidden="true"></i>', bud = (a, g) => kept(dog($('#quiz .bud'), a, g && toy(g), mine().f));
function drawQuiz() {
  const { fr, qs, a } = quiz, i = a.length, q = qs[i];
  if (!q) { drawScore(); return; }
  root.dataset.v = 'need';
  $('#quiz').innerHTML = `${steps(oks(), i, qs.length)}<section class="qz">${about(q, BUD)}<h1>${won(q.P)}, 사 둘까?</h1><p class="sub">그 무렵 평소 ${won(q.u)}${fr != null && !i ? `. 친구는 ${fr}개 맞혔어요` : ''}</p>
<div class="choice"><button type="button" class="s" data-say="stock">사 둔다</button><button type="button" class="b" data-say="wait">기다린다</button></div></section>`; bud('tilt', q.g);
}
/** 정답, 아낀 돈, 그 뒤의 값, 다음 단추까지 한 화면에 */
function answerQuiz(said) {
  const { qs, a } = quiz, q = qs[a.length]; if (!q) return;
  a.push(said); const right = said === q.a, last = a.length === qs.length;
  root.dataset.v = right ? 'stock' : 'wait';
  $('#quiz').innerHTML = `${steps(oks(), -1, qs.length)}<section class="qz" data-k="${right ? 'stock' : 'wait'}">${about(q, pic(q.g), whose(q.g))}<h1 tabindex="-1">${right ? '맞았어요!' : '아쉬워요'} <b>${won(q.d)}</b> ${right ? '아꼈어요' : '놓쳤어요'}</h1><p class="sub">${q.a === 'wait' ? `두 달 안에 ${won(q.lo)}까지 내렸어요` : `그 뒤 ${q.k}번 조사에서 모두 ${won(q.lo)} 이상이었어요`}</p>
${chart(D, q.g, q.m, q.P, Math.min(D.days.length, q.i + 5), q.i)}<button type="button" class="go" data-next>${last ? '결과 보기' : '다음 문제'}</button></section>`;
  $('#quiz h1').focus({ preventScroll: true }); scrollTo(0, 0);
  if (last) saveDay();
}
function saveDay() { const { date, qs, a } = quiz, p = played(); if (!p[date]) { p[date] = `${a.map(x => x[0]).join('')}|${sign(qs)}`; mem.set('days', p); } }
function drawScore() {
  const { date, fr, qs } = quiz, ok = oks(), n = ok.filter(Boolean).length; saveDay();
  const saved = qs.reduce((x, q, i) => x + (ok[i] ? q.d : -q.d), 0), st = streak();
  root.dataset.v = n > 2 ? 'stock' : 'need';
  $('#quiz').innerHTML = `${steps(ok, -1, qs.length)}<section class="qz" data-k="${n > 2 ? 'stock' : 'need'}">${BUD}<h1>5개 중 ${n}개 맞혔어요</h1><p class="sub">${fr != null ? (n > fr ? '친구를 이겼어요' : n < fr ? '친구에게 졌어요' : '친구와 비겼어요') : saved > 0 ? `${won(saved)} 아낀 셈이에요` : saved < 0 ? `${won(-saved)} 더 쓴 셈이에요` : '내일 다시 풀어 봐요'}${st > 1 ? `. ${st}일째 푸는 중` : ''}</p>
<button type="button" class="go" data-dare>친구에게 같은 문제 보내기</button>${date !== today() ? '<button type="button" class="soft" data-today>오늘 문제 풀기</button>' : ''}</section>
<section class="sec"><ul class="rows">${qs.map((q, i) => `<li><a href="${to(q.g, q.m)}">${pic(q.g)}<span><b>${esc(q.g.n)}</b><small>${won(q.P)}, 그 뒤 ${won(q.lo)}${q.a === 'wait' ? '까지' : ' 이상'}</small></span><i class="mk ${ok[i] ? 'ok' : 'no'}">${icon(ok[i] ? 'ok' : 'x')}</i></a></li>`).join('')}</ul></section>`; bud(n > 2 ? 'dance' : 'sad');
}

// ===== 찾기와 목록 =====
/** 찾는 동안에는 결과만 보인다 */
function seek(w) { main.classList.toggle('seeking', !!w); const h = w ? found(D, x => match(x, w), to, mem.get('mart')) : '', no = !!w && !h.startsWith('<ul'); $('#found').innerHTML = no ? '' : h; $('#none').hidden = !no; lost(); }
const code = a => a.map(x => `${x.g}m${mi(D, x.m)}`).join('.');
function list() {
  const a = (sent || read()).filter(x => good(x.g, x.m)), done1 = a.filter(x => x.ok).length;
  $('#head').innerHTML = `${sent ? '받은 목록' : '내 목록'}<small>${!a.length ? '' : sent ? `${a.length}개` : `${a.length}개 중 ${done1}개 샀어요`}</small>`;
  $('#list').innerHTML = a.length ? `<section class="sec"><ul class="notes">${a.map(x => noteRow(D, x, !!sent, to)).join('')}</ul><div class="pad"><button type="button" class="go" ${sent ? 'data-take>내 목록에 담기' : 'data-send>목록 보내기'}</button></div></section>${oneStop(D, a)}` : `<section class="sec pad"><p class="empty" data-lost>아직 담은 물건이 없어요</p><a class="go" href="${up}index.html">물건 고르러 가기</a></section>`; lost();
}

document.addEventListener('click', e => {
  // 뒤로: 앱 안에서 왔으면 보던 자리로 돌아간다
  const bk = e.target.closest('.back'); if (bk && document.referrer.startsWith(location.origin) && history.length > 1) { e.preventDefault(); history.back(); return; }
  const b = e.target.closest('button'); if (!b) { if (e.target.matches?.('dialog')) e.target.close(); return; }
  if (b.id === 'again') { load(); return; }
  const d = b.dataset;
  if (d.help) { openHelp(d.help); return; }
  if ('close' in d) { b.closest('dialog').close(); return; }
  if (!D) return;
  if (d.del) { if (sent) return; edit(a => { const i = a.findIndex(x => x.g === d.del && x.m === d.m); if (i >= 0) a.splice(i, 1); }); list(); }
  else if (d.ok) { edit(a => { const x = a.find(y => y.g === d.ok && y.m === d.m); if (x) x.ok = !x.ok; }); list(); $(`[data-ok="${d.ok}"][data-m="${d.m}"]`)?.focus(); }
  else if (d.kind) openBox(found(D, x => kind(x.c) === d.kind, to, mem.get('mart')), KIND.find(x => x[0] === d.kind)[1]);
  else if (d.fm) { fm = d.fm; press('fm', fm); $('#fprice').focus(); }
  else if (d.fd) { ft = d.fd === 's'; fk = ft ? 1 : +d.fd; press('fd', d.fd); }
  else if (d.m) { $('#pick').close(); item(g.id, d.m); }
  else if (b.id === 'price') openPrice();
  else if (b.id === 'other') openBox(`${marts(D, g, mart)}<p class="why">${esc(reasonOf(D, g, mart, said()))}</p>`, '다른 마트 값');
  else if (b.id === 'aiN') openBox(aiHtml(D, g, mart, sureOf(verdict(g, mart, one(), k1)) ? one() : 0), 'AI 추천');
  else if (b.id === 'keep') {
    const had = read().some(x => x.g === g.id && x.m === mart), sure = sureOf(verdict(g, mart, one(), k1));
    edit(a => { const i = a.findIndex(x => x.g === g.id && x.m === mart), x = { g: g.id, m: mart, p: g.m[mart].l, d: g.m[mart].d, ...(own && sure ? { s: one(), q: tag, k: k1, y: +off } : {}) }; if (i < 0) a.push(x); else a[i] = { ...a[i], ...x }; });
    keepText(); toast(had ? `이미 목록에 있어요 (${note.length}개)` : `목록에 담았어요 (${note.length}개)`);
  }
  else if (b.id === 'ask') openPet('누가 물고 갈까요?', 'send', toy(g));
  else if (d.fur) { my.f = +d.fur; press('fur', d.fur); const u = page === 'price' ? toy(g) : null; pup = dog($('#pup'), u ? 'fetch' : 'dance', u, my.f); pup.hop(24); }
  else if (d.pet) { savePet(); if (d.pet === 'send') tell(); else toast(`${ga(my.n)} 됐어요`); }
  else if (b.id === 'myPet') openPet('우리 집 개', 'keep');
  else if (b.id === 'callme' || (d.ex && !b.closest('#call'))) ring(d.ex);
  else if ('reply' in d) reply();
  else if ('solo' in d) solo();
  else if (d.say) answerQuiz(d.say);
  else if ('next' in d) { drawQuiz(); scrollTo(0, 0); }
  else if ('today' in d) { history.replaceState(null, '', location.pathname); openQuiz(today()); scrollTo(0, 0); }
  else if ('dare' in d) { const ok = oks(), n = ok.filter(Boolean).length; send(`마트 가격 문제 다섯 개 중 ${n}개 맞혔어. 너는?\n${ok.map(x => x ? '●' : '○').join('')}`, `${site}quiz.html#d${quiz.date.replaceAll('-', '')}s${n}`); }
  else if ('gap' in d) { const x = JSON.parse($('#gaps').textContent)[+$('#gap').dataset.i || 0]; send(`${x[8]}에 똑같은 ${x[1]}, ${x[4]} ${won(x[5])}인데 ${x[6]} ${won(x[7])}이었대!`, `${site}g/${x[0]}.html#m${x[11]}`); }
  else if (d.fact) { const [n, no, name, when, was, now] = JSON.parse(d.fact); send(name ? `덥수가 할인 스티커를 뜯어 봤더니 ${name}, 할인 중인데 ${won(now - was)} 올랐대!\n${when} ${won(was)}, 지금 ${won(now)}` : `마트 할인 스티커 ${n}번을 세어 보니 ${no}번은 평소 값이거나 더 비쌌대!`, `${site}deal.html`); }
  else if ('week' in d) { const a = tally(D).now; send(`${md(D.days.at(-1))} 조사에서 평소보다 싼 것\n${a.slice(0, 5).map(x => `${x.g.n} ${won(x.v.P)}(${x.m}), ${won(x.v.j.u - x.v.P)} 싸요`).join('\n')}`, `${site}#${packDog(mine())}`); }
  else if ('send' in d) { const a = read(); send(`장보기 목록 ${a.length}개\n${a.slice(0, 5).map(x => good(x.g)?.n).filter(Boolean).join(', ')}${a.length > 5 ? ' 등' : ''}`, `${site}list.html#l${code(a)}`); }
  else if ('take' in d) { edit(a => sent.forEach(x => { if (!a.some(y => y.g === x.g && y.m === x.m)) a.push({ ...x, p: good(x.g).m[x.m].l, d: good(x.g).m[x.m].d }); })); sent = null; history.replaceState(null, '', location.pathname); list(); scrollTo(0, 0); }
});
const comma = t => { const n = Math.min(9999999, digits(t.value)); t.value = n ? n.toLocaleString('ko-KR') : ''; return n; };
document.addEventListener('input', e => {
  const t = e.target;
  if (!D) return;
  if (t.id === 'seek') seek(t.value.trim());
  if (t.id === 'fprice') { comma(t); $('#oops').hidden = true; }
  if (t.className === 'scrub') { const i = +t.value, v = +t.dataset.v.split(',')[i], c = t.closest('.plot').querySelector('.cur'), x = (i + .5) / (+t.max + 1) * 100, s = v ? won(v) : '조사 없음'; c.hidden = false; c.style.setProperty('--cx', x + '%'); c.style.setProperty('--cy', t.dataset.y.split(',')[i] + '%'); c.classList.toggle('rt', x > 66); c.classList.toggle('lf', x < 34); c.firstChild.innerHTML = `<b>${s}</b> ${day(D.days[i]).slice(2)}`; t.setAttribute('aria-valuetext', `${day(D.days[i])} ${s}`); }
});
// 찾기 칸에서 바로 물어도 덥수가 답한다: "신라면 4,380원"
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing || e.target.id !== 'seek' || !$('#call')) return; const t = e.target.value.trim(); if (t) { e.preventDefault(); e.target.blur(); e.target.value = ''; if (D) seek(''); ring(t); } });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = $('#fprice');
  if (!f || !D) { document.activeElement?.blur(); return; }
  const p = digits(f.value), x = { m: fm, p, k: fk, t: stamp(today()), ...(ft && !friend && { y: 1 }) };
  if (!sureOf(verdict(g, fm, each(x), fk))) { const o = $('#oops'); o.hidden = false; o.textContent = p ? `맞는 값인가요? 평소 ${fk > 1 ? '하나에 ' : ''}${won(g.m[fm].u)}이에요` : '본 값을 넣어 주세요'; again(o, 'pop'); f.focus(); return; }
  f.blur(); mem.set('mart', fm);
  if (friend) { me = x; doneDuo(); } else { $('#pick').close(); item(g.id, fm, x); keepText(); }
});

function start() {
  // 끝의 my는 내 목록에서 열었다는 표시. 그때 넣은 값과 행사를 그대로 보여 준다
  const saved = /^#m\dmy$/.test(location.hash), h = location.hash.replace(/my$/, ''), just = h !== location.hash && !saved, x = unpack(D, h), known = k => D.marts.some(y => y[0] === k), m = mem.get('mart');
  read();
  if (page === 'home') { const id = h.match(/^#g(\d+)/)?.[1]; if (good(id)) location.replace(`${up}g/${id}.html${x ? h.replace(/^#g\d+/, '#') : ''}`); }
  else if (page === 'price') {
    g = good(x?.g || h.match(/^#g(\d+)$/)?.[1]) || good(main.dataset.g); delete root.dataset.duo; $('#duo').innerHTML = ''; friend = me = null;
    // 주소에 값이 있으면 친구가 보낸 것이다. 답장이면 내가 먼저 보낸 값도 함께 있다
    if (!just && x?.one && g.m[x.one.m]) friend = x.one;
    if (friend && x.two && g.m[x.two.m]) me = x.two;
    item(g.id, x?.one && !just ? me?.m || (known(m) ? m : main.dataset.m) : x?.m || (known(m) && g.m[m] ? m : main.dataset.m));
    if (just && x?.one && g.m[x.one.m]) item(g.id, x.one.m, x.one); // 부르기에서 말한 값
    const n = saved && note.find(y => y.g === g.id && y.m === mart && y.s), was = n && { m: mart, p: n.q || n.s, k: n.q ? n.k || 1 : 1, y: n.y };
    if (was && sureOf(verdict(g, mart, each(was), was.k))) item(g.id, mart, was);
    if (friend) { pal = readDog(h) || { f: 0, n: '덥수' }; meet(pal, { g: g.id, ...friend }); me ? doneDuo() : askDuo(); }
    delete root.dataset.busy;
  }
  else if (page === 'list') { sent = /^#l/.test(h) ? h.slice(2).split('.').map(y => y.match(/^(\d+)m(\d)$/)).filter(Boolean).map(y => ({ g: y[1], m: D.marts[y[2]]?.[0] })).filter(y => good(y.g, y.m)) : null; if (!sent?.length) sent = null; list(); }
  else if (page === 'quiz') { const q = h.match(/^#d(20\d\d)(\d\d)(\d\d)s([0-5])$/), d = q && `${q[1]}-${q[2]}-${q[3]}`, fine = d && !isNaN(Date.parse(d)) && d <= today(); openQuiz(fine ? d : today(), fine ? +q[4] : null); }
  if ($('#seek')?.value) seek($('#seek').value.trim());
}
/** 자료 갱신이 멈추면 숨기지 않고 알린다 */
function stale() {
  const ago = d => (Date.parse(today()) - Date.parse(d)) / 864e5, a = [ago(D.days.at(-1)) > 45 && `가격은 ${day(D.days.at(-1))} 조사까지예요`, ago(D.week) > 16 && `AI 답은 ${day(D.week)} 주까지예요`].filter(Boolean);
  const e = $('#old'); e.hidden = !a.length; e.textContent = a.length ? `${a.join('. ')}. 새 자료를 기다리고 있어요.` : '';
}
function load() {
  $('#fail').hidden = true;
  const slow = setTimeout(() => { $('#wait').hidden = false; }, 1500), stop1 = new AbortController(), t = setTimeout(() => stop1.abort(), 20000);
  fetch(`${up}data.json`, { signal: stop1.signal }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { D = useDays(d); gotData(D); stale(); start(); if (page === 'home') { visit(); tries(); watch(); new IntersectionObserver((v, o) => { if (v[0].isIntersecting) { o.disconnect(); pals1(); } }, { rootMargin: '300px' }).observe($('#pals')); } }).catch(e => { console.warn(e); $('#fail').hidden = false; pet && page !== 'home' ? pet.do('sad') : lost(); delete root.dataset.busy; })
    .finally(() => { clearTimeout(slow); clearTimeout(t); $('#wait').hidden = true; });
}
addEventListener('hashchange', () => { if (D && /^#[gldm]/.test(location.hash)) start(); });
// ===== 친구네 개들. 링크를 열 때마다 이 휴대폰에만 적어 둔다 =====
function pals() { const a = mem.get('pals', []); return Array.isArray(a) ? a.filter(p => FUR[p?.f]) : []; }
function meet(p, x = {}) { mem.set('pals', [{ ...x, ...p }, ...pals().filter(y => y.n !== p.n || y.f !== p.f)].slice(0, 8)); }
/** 우리 마당: 내 개와, 물건을 물고 놀러 온 친구네 개 */
function pals1() {
  const box = $('#pals'); if (!box || !D) return; const a = pals().map(p => ({ p, x: p.g && good(p.g, p.m) })), my = mine();
  box.innerHTML = `<li><button type="button" id="myPet"><i data-f="${my.f}" data-act="${a.length ? 'dance' : 'hold'}"></i><b>${esc(my.n)}</b><small>털 색, 이름 고르기</small></button></li>${a.map(({ p, x }) => `<li><a href="${x ? `${up}g/${x.id}.html${pack(D, p, null, p)}` : '#heap'}"><i data-f="${p.f}" data-act="fetch"${x ? ` data-g="${x.id}"` : ''}></i><b>친구네 ${esc(petName(p.n))}</b><small>${x ? `${esc(x.n)} ${won(each(p))}` : '놀러 왔어요'}</small></a></li>`).join('')}`;
  $('#palN').textContent = a.length ? `우리 마당에 ${a.length + 1}마리` : '우리 마당'; $('#palT').hidden = !!a.length;
  box.querySelectorAll('i').forEach(e => dog(e, e.dataset.act, e.dataset.g && toy(good(e.dataset.g)), +e.dataset.f));
}
// ===== 덥수 부르기 =====
let bell = null, gotData; const data = new Promise(r => { gotData = r; });
const bellUp = () => bell ??= import('./call.js').then(m => m.caller($('#call'), { up, bark: `${up}bark.mp3`, calm, mem, pet: mine, data: () => data, cal: (g, m, v) => calUrl(D, g, m, v, site), asked: (g, n, v, m) => { // 물어본 물건을 적어 둔다. 적지 못하는 브라우저에서는 기억하겠다고 하지 않는다
  if (!n) return false; const c = tally(D, [g]).now.length, w = +(!c && barks(v) > 1 && v.kind !== 'go'); mem.set('asked', [{ g: g.id, n, c, w, ...(m && { m }) }, ...asks().filter(x => x.g !== g.id)].slice(0, 20)); dispatchEvent(new Event('asked')); return !!w && asks()[0]?.g === g.id;
}, keep: x => {
  const P = each({ p: x.tag, k: x.a.k }), y = { g: x.g.id, m: x.m, p: x.g.m[x.m].l, d: x.g.m[x.m].d, ...(x.own ? { s: P, q: x.tag, k: x.a.k, y: +(x.a.deal && x.a.k === 1) } : {}) }; edit(a => { const i = a.findIndex(z => z.g === y.g && z.m === y.m); if (i < 0) a.push(y); else a[i] = { ...a[i], ...y }; }); toast(`목록에 담았어요 (${note.length}개)`);
} }));
let bell1 = null; if ($('#call')) (window.requestIdleCallback || (f => setTimeout(f, 600)))(() => bellUp().then(b => { bell1 = b; })); // 누른 그때 바로 듣도록 미리 받아 둔다
const ring = t => { if (bell1) bell1.open(t); else bellUp().then(b => { bell1 = b; b.open(t); }); };
/** 친구가 보낸 주소로 열면 친구네 개가 놀러 온다 */
function visit() { if (!guest) return; const e = $('.when'); e.textContent = `친구네 ${ga(guest.n)} 놀러 왔어요`; e.classList.add('on'); meet(guest); }
/** 같은 가격표, 다른 답: 열 때마다 다음 물건을 보이고, 단추를 눌러도 넘어간다 */
function swing() {
  const box = $('#talk'), a = box ? JSON.parse($('#swing').textContent) : []; if (a.length < 2) return;
  const next = () => {
    const i = (a.findIndex(x => x[1] === mem.get('swing', '')) + 1) % a.length, [m, n, p, k1, w1, k2, w2] = a[i]; mem.set('swing', n);
    box.querySelectorAll('[data-ex]').forEach((b, j) => { const t = `${m}에서 ${n} ${won(p)}${j ? ' 1+1' : ''}인데 사도 돼?`, c = b.querySelector('b'); b.dataset.ex = t; b.querySelector('span').innerHTML = `“${esc(t).replace(/ (?=[\d,]+원)/, ' <br>').replace('1+1', '<em>1+1</em>')}”`; c.dataset.k = j ? k2 : k1; c.querySelector('strong').textContent = j ? w2 : w1; if (j) { const e = [...$$('#call [data-ex]')].at(-1); e.dataset.ex = t; e.textContent = `“${t}”`; } }); // 부르기 창의 보기 문장도 함께 바뀐다
  };
  next(); $('#swap').hidden = false; $('#swap').addEventListener('click', () => { next(); box.querySelectorAll('[data-ex]').forEach(b => again(b, 'pop')); });
}
/** 덥수에게 물어본 물건들. c 물었을 때 이미 싸던 것이나 소식을 본 것, w "아직"이라고 답한 것 */
const asks = () => { const a = mem.get('asked', []); return Array.isArray(a) ? a.filter(x => x?.n && good(x.g)) : []; };
/** 찾던 물건: 물어본 뒤로 싸진 것이 있으면, 다시 열 때 덥수가 그것부터 물고 있다. "아직"이라고 답한 것은 싸지는 것 묶음의 앞에 온다. 알림은 보내지 않는다 */
function watch() {
  if (!stage) return; const { F, at, x, tell, sit, pick, on, first } = stage, base = { ...F }, line = $('.when'), usual = line.textContent; // 싼 것이 하나도 없어 칸이 빠졌으면 첫 칸의 앞에 둔다
  const paint = () => {
    const a = asks().filter(y => !y.c), got = a.map(y => ({ n: y.n, z: tally(D, [good(y.g)]).now[0] })).filter(y => y.z).map(({ n, z }) => ({ ...biteNow(D, z), by: n, own: !base[first].some(y => y.g === z.g.id) })).sort((p, q) => q.own - p.own), held = y => a.some(z => z.w && z.g === y.g);
    F.wait = [...base.wait.filter(held), ...base.wait.filter(y => !held(y))]; F[first] = [...got, ...(first === 'wait' ? F.wait : base[first]).filter(y => !got.some(z => z.g === y.g))];
    if (!guest) { line.textContent = got.length ? `찾던 ${got.length > 1 ? `물건 ${got.length}개` : got[0].by}, 싸졌어요!` : usual; for (const c of ['on', 'got']) line.classList.toggle(c, !!got.length); }
    return got.length;
  };
  if (paint() && !guest && !stage.back) { if (on() !== first) pick(first); at[first] = 0; sit(); tell(); }
  for (const s of ['#got', '#what']) $(s).addEventListener('click', e => { const y = x(); if (y.by && !e.defaultPrevented) mem.set('asked', asks().map(z => z.g === y.g ? { ...z, c: 1 } : z)); }); // 본 소식은 되풀이하지 않는다
  /** 물어보거나 다른 화면에서 돌아오면 다시 센다. 보던 물건은 그대로 보인다 */
  const redo = () => { const k = on(), g = x().g; paint(); at[first] = at.wait = 0; at[k] = Math.max(0, F[k].findIndex(y => y.g === g)); sit(); tell(); }; addEventListener('asked', redo); addEventListener('pageshow', e => { if (e.persisted) redo(); });
}
/** 눌러서 물어보는 물건 셋. 지난번에 물어본 물건이 있으면 그것부터 놓는다. 다음 장보기에는 한 번만 누르면 된다 */
function tries() {
  const box = $('#try'), a = asks().slice(0, 3), base = [...box.children].filter(li => !a.some(x => li.textContent === `${x.n}?`)).map(li => li.outerHTML);
  if (a.length) box.innerHTML = [...a.map(x => `<li><button type="button" data-ex="${esc(`${good(x.g).m[x.m] ? `${x.m.replace('더프레시', '')}에서 ` : ''}${x.n}`)} 사도 돼?">${pic(good(x.g))}<span>${esc(x.n)}?</span></button></li>`), ...base].slice(0, 3).join('');
}
/** 같은 날, 다른 값: 열 때마다 다음 물건 */
function flip() {
  const box = $('#gap'), a = $('#gaps') ? JSON.parse($('#gaps').textContent) : []; if (!box || a.length < 2) return;
  const next = (n = 1) => {
    const i = (a.findIndex(x => x[0] === mem.get('gap', '')) + n) % a.length, x = a[i]; mem.set('gap', x[0]);
    box.querySelectorAll('.tag').forEach((e, k) => { e.href = `${up}g/${x[0]}.html#m${x[11 + k]}`; e.querySelector('b').firstChild.data = x[k ? 6 : 4]; const p = e.querySelector('img'); p.src = `${up}img/goods/${x[2]}.webp`; p.style.filter = x[3] ? `hue-rotate(${x[3]}deg)` : ''; e.querySelector('strong').textContent = won(x[k ? 7 : 5]); });
    $('.times').textContent = `${(x[7] / x[5]).toFixed(1).replace('.0', '')}배`; const q = $('.cap .gr'); q.href = Q(x[10]); q.textContent = `AI ${x[9]}곳이 추천한`; $('.cap span').textContent = `${x[1]}, ${x[8]}`; box.dataset.i = i;
  };
  next(); $('#flip').hidden = false; $('#flip').addEventListener('click', () => { next(); box.querySelectorAll('.tag,.times').forEach(e => again(e, 'pop')); });
}
yard(); heapUp(); swing(); flip();
load();
// 한 번 열면 신호가 약한 곳에서도 열린다
if ('serviceWorker' in navigator) navigator.serviceWorker.register(`${up}sw.js`).catch(() => {});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); const b = $('#put'); if (!b) return; b.hidden = false; b.onclick = () => { b.hidden = true; e.prompt(); }; });
