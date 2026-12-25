import { useDays, verdict, word, two, brief, reason, skin, hold, holdSay, marts, flowHtml, aiHtml, pack, unpack, each, dealText, duoAsk, duoDone, tally, CUT, match, found, noteRow, oneStop, daily, chart, eun, won, esc, day, md, martName, mi, gUrl } from './core.js';
import { setBase, pic, dress, icon, kind, KIND } from './art.js';
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), root = document.documentElement, main = $('main'), { up, site, page } = main.dataset;
// 저장이 막힌 브라우저에서도 화면은 그대로 쓸 수 있다
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 이번 방문에만 쓴다 */ } } };
setBase(up);
const price = $('#price');
let D, g, mart, sent = null, k1 = 1, own = false, friend = null, me = null, note = [];

const digits = t => +t.replace(/\D/g, '') || 0, typed = () => digits(price.value), one = (n = typed()) => each({ p: n, k: k1 });
const today = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), stamp = d => d.slice(5).replace('-', '');
const good = (id, m) => D.goods.find(x => x.id === id && (!m || x.m[m]));
const to = (x, m) => gUrl(D, up, x, m);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const again = (el, c) => { if (!el || calm) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };

// ===== 목록 저장. 다른 탭에서 넣은 것이 지워지지 않게, 고치기 바로 전에 저장된 것을 다시 읽는다 =====
const read = () => { const a = mem.get('note', note); note = Array.isArray(a) ? a : []; $$('.noteN').forEach(x => { x.textContent = note.length || ''; }); return note; };
const edit = f => { read(); f(note); mem.set('note', note); read(); };
addEventListener('storage', e => { if (e.key === 'note' && D) { read(); if (page === 'list') list(); if (page === 'price') keepText(); } });

// ===== 물건 화면 =====
const sureOf = v => !/^(none|odd)$/.test(v.kind);
/** 답 칸. 버티는 동안에도 같은 자리를 쓴다 */
function paint(k, say, sub, chip) {
  const a = $('#ans'); a.dataset.k = k; root.dataset.v = k;
  $('#say').innerHTML = two(say); $('#sub').textContent = sub; $('#chip').textContent = chip; $('#chip').hidden = !chip;
}
const chipText = () => g.ai ? `AI ${g.ai.m.length}곳의 답에 나와요` : '';
function show() {
  const P = one(), v = verdict(g, mart, P, k1), sure = sureOf(v);
  paint(skin(v), word(v), brief(v), chipText());
  $('#one').textContent = k1 > 1 && sure ? `${k1}개에 ${won(typed() * (k1 - 1))}, 하나에 ${won(P)}` : '';
  $('#hold').disabled = !sure; $('#ask').disabled = !sure;
  $('#p-ai').innerHTML = aiHtml(D, g, mart, sure ? P : 0);
}
const whose = () => { $('#lab').textContent = own ? '내가 본 값' : `${md(g.m[mart].d)} 조사 값`; };
const press = (k, v) => $$(`[data-${k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === String(v)));
const keepText = () => { const on = read().some(x => x.g === g.id && x.m === mart); $('#keep').setAttribute('aria-pressed', on); $('#keep b').textContent = on ? '담았어요' : '담기'; };
function item(id, m) {
  stop(); k1 = 1; own = false; press('deal', 1);
  g = good(id) || g; if (!g.m[m]) m = D.marts.map(x => x[0]).find(k => g.m[k]);
  mart = m; mem.set('mart', m);
  $('#name').innerHTML = `${esc(g.n)} <small>${esc(g.z)}</small>`; $('#mart b').textContent = mart;
  dress($('#ans .pic'), g);
  $('#p-marts').innerHTML = marts(D, g, mart); $('#p-flow').innerHTML = flowHtml(D, g, mart);
  price.value = g.m[mart].l.toLocaleString('ko-KR'); whose(); show(); keepText();
}

// ===== 안 사고 버티면? =====
let run = 0, done = false;
const btn = (t, off) => { const b = $('#hold'); b.textContent = t; b.disabled = !!off; b.classList.toggle('soft', done); };
/** 한 번 누르면 그날부터 결과가 나온 날까지 시간이 간다. 2초쯤 걸린다 */
function start1() {
  const P = one(), h = hold(D, g, mart, P), [say, sub, note1] = holdSay(D, g, mart, P, h), x = h.at;
  const end = () => { clearInterval(run); run = 0; done = true; paint(x?.win ? 'stock' : 'need', say, sub, note1); again($('#say'), 'pop'); btn('처음으로'); };
  if (!x || calm || /적이 없어요/.test(say)) { end(); return; }
  const t0 = Date.parse(D.days[x.i]), all = Date.parse(D.days[x.end]) - t0, N = 16; let n = 0;
  btn('시간이 가는 중', true);
  const step = () => {
    const d = new Date(t0 + all * n / N).toISOString().slice(0, 10); let i = x.i; while (i < x.end && D.days[i + 1] <= d) i++; while (!g.m[mart].p[i]) i--;
    const w = Math.round((Date.parse(d) - t0) / 864e5);
    paint('wait', `${w < 14 ? `${w}일째` : `${Math.floor(w / 7)}주째`}\n${won(g.m[mart].p[i])}`, day(d), '');
    if (n++ >= N) end();
  };
  step(); run = setInterval(step, 115);
}
function stop() { if (run) { clearInterval(run); run = 0; } if (done || $('#hold')?.textContent !== '안 사고 버티면?') { done = false; if ($('#hold')) btn('안 사고 버티면?'); } }

// ===== 친구와 견주기 =====
let fm = null, fk = 1;
const duo = h => { root.dataset.duo = 1; $('#duo').innerHTML = h; scrollTo(0, 0); };
function askDuo() { fm = g.m[mem.get('mart')] ? mem.get('mart') : Object.keys(g.m)[0]; fk = 1; duo(duoAsk(D, g, friend, fm, fk)); }
function solo() { delete root.dataset.duo; $('#duo').innerHTML = ''; friend = null; history.replaceState(null, '', location.pathname); if (me) { item(g.id, me.m); k1 = me.k; press('deal', k1); price.value = me.p.toLocaleString('ko-KR'); own = true; whose(); show(); } else item(g.id, mart); }
const link = h => `${site}g/${g.id}.html${h}`, name = () => `${g.n} ${g.z}`;
function tell() {
  const x = { m: mart, p: typed(), k: k1, t: stamp(own ? today() : g.m[mart].d) }, w = martName(D, mart);
  send(`${name()}\n${own ? `여기 ${eun(w)}` : `${w} ${md(g.m[mart].d)} 조사 값은`} ${k1 > 1 ? '하나에 ' : ''}${won(one())}${dealText(x) ? ` (${dealText(x)})` : ''}. 거기는 얼마야?`, link(pack(D, x)));
}
function reply() {
  const d = each(me) - each(friend);
  send(`${name()}\n여기 ${eun(martName(D, me.m))} ${me.k > 1 ? '하나에 ' : ''}${won(each(me))}${dealText(me) ? ` (${dealText(me)})` : ''}. ${!d ? '두 곳이 같아.' : `${d < 0 ? '여기' : '거기'}가 하나에 ${won(Math.abs(d))} 싸!`}`, link(pack(D, me, friend)));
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
function openMarts() {
  $('#pickList').innerHTML = `<ul class="names">${D.marts.filter(([k]) => g.m[k]).map(([k, n]) => `<li><button type="button" data-m="${k}"${k === mart ? ' aria-current="true"' : ''}><b>${n}</b><span>${won(g.m[k].l)}</span></button></li>`).join('')}</ul>`;
  open('pick', '어느 마트인가요?');
}
function openHelp(k) {
  if (k === 'why' && D) $('#whyText').textContent = reason(D, g, mart, verdict(g, mart, one(), k1));
  $$('#help [data-topic]').forEach(s => { s.hidden = s.dataset.topic !== k; });
  open('help', $(`#help [data-topic=${k}]`).dataset.t);
}
const pickTab = b => { const l = b.closest('[role=tablist]'); l.querySelectorAll('[role=tab]').forEach(x => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; }); };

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
const about = q => `<div class="about">${pic(q.g)}<p><b>${esc(q.g.n)}</b><small>${esc(q.g.z)}, ${martName(D, q.m)}</small><small>${day(D.days[q.i])}</small></p></div>`;
function drawQuiz() {
  const { fr, qs, a } = quiz, i = a.length, q = qs[i];
  if (!q) { drawScore(); return; }
  root.dataset.v = 'need';
  $('#quiz').innerHTML = `${steps(oks(), i, qs.length)}<section class="p qz">${about(q)}<h1>${won(q.P)}, 사 둘까?</h1><p class="sub">그 무렵 보통 ${won(q.u)}${fr != null && !i ? `. 친구는 ${fr}개 맞혔어요` : ''}</p>
<div class="choice"><button type="button" class="s" data-say="stock">사 둔다</button><button type="button" class="b" data-say="wait">기다린다</button></div></section>`;
}
/** 정답, 아낀 돈, 그 뒤의 값, 다음 단추까지 한 화면에 */
function answerQuiz(said) {
  const { qs, a } = quiz, q = qs[a.length]; if (!q) return;
  a.push(said); const right = said === q.a, last = a.length === qs.length;
  root.dataset.v = right ? 'stock' : 'wait';
  $('#quiz').innerHTML = `${steps(oks(), -1, qs.length)}<section class="p qz" data-k="${right ? 'stock' : 'wait'}">${about(q)}<h1 tabindex="-1">${right ? '맞았어요!' : '아쉬워요'} <b>${won(q.d)}</b> ${right ? '아꼈어요' : '놓쳤어요'}</h1><p class="sub">${q.a === 'wait' ? `두 달 안에 ${won(q.lo)}까지 내렸어요` : `그 뒤 ${q.k}번 조사에서 모두 ${won(q.lo)} 이상이었어요`}</p>
${chart(D, q.g, q.m, q.P, Math.min(D.days.length, q.i + 5), q.i)}<button type="button" class="go" data-next>${last ? '결과 보기' : '다음 문제'}</button></section>`;
  $('#quiz h1').focus({ preventScroll: true }); scrollTo(0, 0);
  if (last) saveDay();
}
function saveDay() { const { date, qs, a } = quiz, p = played(); if (!p[date]) { p[date] = `${a.map(x => x[0]).join('')}|${sign(qs)}`; mem.set('days', p); } }
function drawScore() {
  const { date, fr, qs } = quiz, ok = oks(), n = ok.filter(Boolean).length; saveDay();
  const saved = qs.reduce((x, q, i) => x + (ok[i] ? q.d : -q.d), 0), st = streak();
  root.dataset.v = n > 2 ? 'stock' : 'need';
  $('#quiz').innerHTML = `${steps(ok, -1, qs.length)}<section class="p qz" data-k="${n > 2 ? 'stock' : 'need'}"><h1>5개 중 ${n}개 맞혔어요</h1><p class="sub">${fr != null ? (n > fr ? '친구를 이겼어요' : n < fr ? '친구에게 졌어요' : '친구와 비겼어요') : saved > 0 ? `${won(saved)} 아낀 셈이에요` : saved < 0 ? `${won(-saved)} 더 쓴 셈이에요` : '내일 다시 풀어 봐요'}${st > 1 ? `. ${st}일째 푸는 중` : ''}</p>
<button type="button" class="go" data-dare>친구에게 같은 문제 보내기</button>${date !== today() ? '<button type="button" class="soft" data-today>오늘 문제 풀기</button>' : ''}</section>
<section class="p"><ul class="rows">${qs.map((q, i) => `<li><a href="${to(q.g, q.m)}">${pic(q.g)}<span><b>${esc(q.g.n)}</b><small>${won(q.P)}, 그 뒤 ${won(q.lo)}${q.a === 'wait' ? '까지' : ' 이상'}</small></span><i class="mk ${ok[i] ? 'ok' : 'no'}">${icon(ok[i] ? 'ok' : 'x')}</i></a></li>`).join('')}</ul></section>`;
}

// ===== 찾기와 목록 =====
/** 찾는 동안에는 결과만 보인다 */
function seek(w) { main.classList.toggle('seeking', !!w); $('#found').innerHTML = w ? found(D, x => match(x, w), to) : ''; }
const code = a => a.map(x => `${x.g}m${mi(D, x.m)}`).join('.');
function list() {
  const a = (sent || read()).filter(x => good(x.g, x.m)), done1 = a.filter(x => x.ok).length;
  $('#head').innerHTML = `${sent ? '받은 목록' : '내 목록'}<small>${!a.length ? '' : sent ? `${a.length}개` : `${a.length}개 중 ${done1}개 샀어요`}</small>`;
  $('#list').innerHTML = a.length ? `<section class="p"><ul class="notes">${a.map(x => noteRow(D, x, !!sent, to)).join('')}</ul><div class="pad"><button type="button" class="go" ${sent ? 'data-take>내 목록에 담기' : 'data-send>목록 보내기'}</button></div></section>${oneStop(D, a)}` : `<section class="p pad"><p class="empty">아직 담은 물건이 없어요</p><a class="go" href="${up}index.html">물건 고르러 가기</a></section>`;
}

document.addEventListener('click', e => {
  // 뒤로: 앱 안에서 왔으면 보던 자리로 돌아간다
  const bk = e.target.closest('.back'); if (bk && document.referrer.startsWith(location.origin) && history.length > 1) { e.preventDefault(); history.back(); return; }
  const b = e.target.closest('button'); if (!b) { if (e.target.matches?.('dialog')) e.target.close(); return; }
  if (b.id === 'again') { load(); return; }
  const d = b.dataset;
  if (b.getAttribute('role') === 'tab') { pickTab(b); return; }
  if (d.help) { openHelp(d.help); return; }
  if ('close' in d) { b.closest('dialog').close(); return; }
  if (!D) return;
  if (d.del) { if (sent) return; edit(a => { const i = a.findIndex(x => x.g === d.del && x.m === d.m); if (i >= 0) a.splice(i, 1); }); list(); }
  else if (d.ok) { edit(a => { const x = a.find(y => y.g === d.ok && y.m === d.m); if (x) x.ok = !x.ok; }); list(); $(`[data-ok="${d.ok}"][data-m="${d.m}"]`)?.focus(); }
  else if (d.kind) { $('#pickList').innerHTML = found(D, x => kind(x.c) === d.kind, to); open('pick', KIND.find(x => x[0] === d.kind)[1]); }
  else if (d.fm) { fm = d.fm; press('fm', fm); $('#fprice').focus(); }
  else if (d.fd) { fk = +d.fd; press('fd', fk); }
  else if (d.m) { if ($('#pick').open) $('#pick').close(); item(g.id, d.m); }
  else if (d.deal) { stop(); k1 = +d.deal; press('deal', k1); show(); }
  else if (b.id === 'hold') { if (done) { stop(); show(); } else start1(); }
  else if (b.id === 'mart') openMarts();
  else if (b.id === 'chip') { if (done || run) return; pickTab($('#t-ai')); $('.tabs').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'end' }); }
  else if (b.id === 'keep') {
    const had = read().some(x => x.g === g.id && x.m === mart), sure = sureOf(verdict(g, mart, one(), k1));
    edit(a => { const i = a.findIndex(x => x.g === g.id && x.m === mart), x = { g: g.id, m: mart, p: g.m[mart].l, d: g.m[mart].d, ...(own && sure ? { s: one(), q: typed(), k: k1 } : {}) }; if (i < 0) a.push(x); else a[i] = { ...a[i], ...x }; });
    keepText(); toast(had ? `이미 목록에 있어요 (${note.length}개)` : `목록에 담았어요 (${note.length}개)`);
  }
  else if (b.id === 'ask') tell();
  else if ('reply' in d) reply();
  else if ('solo' in d) solo();
  else if (d.say) answerQuiz(d.say);
  else if ('next' in d) { drawQuiz(); scrollTo(0, 0); }
  else if ('today' in d) { history.replaceState(null, '', location.pathname); openQuiz(today()); scrollTo(0, 0); }
  else if ('dare' in d) { const ok = oks(), n = ok.filter(Boolean).length; send(`마트 가격 문제 다섯 개 중 ${n}개 맞혔어. 너는?\n${ok.map(x => x ? '●' : '○').join('')}`, `${site}quiz.html#d${quiz.date.replaceAll('-', '')}s${n}`); }
  else if ('week' in d) { const t = tally(D); send(`이번 주 AI에게 물으면 나오는 물건\n${Object.keys(CUT).map(k => `${CUT[k]} ${t[k].length}개: ${t[k].slice(0, 2).map(x => `${x.g.n} ${won(x.v.P)}`).join(', ')}`).join('\n')}`, site); }
  else if ('send' in d) { const a = read(); send(`장보기 목록 ${a.length}개\n${a.slice(0, 5).map(x => good(x.g)?.n).filter(Boolean).join(', ')}${a.length > 5 ? ' 등' : ''}`, `${site}list.html#l${code(a)}`); }
  else if ('take' in d) { edit(a => sent.forEach(x => { if (!a.some(y => y.g === x.g && y.m === x.m)) a.push({ ...x, p: good(x.g).m[x.m].l, d: good(x.g).m[x.m].d }); })); sent = null; history.replaceState(null, '', location.pathname); list(); scrollTo(0, 0); }
});
document.addEventListener('keydown', e => { const t = e.target; if (t.getAttribute?.('role') !== 'tab' || !/^Arrow(Left|Right)$/.test(e.key)) return; const a = [...t.parentNode.children], n = a[(a.indexOf(t) + (e.key === 'ArrowRight' ? 1 : a.length - 1)) % a.length]; pickTab(n); n.focus(); });
const comma = t => { const n = Math.min(9999999, digits(t.value)); t.value = n ? n.toLocaleString('ko-KR') : ''; return n; };
document.addEventListener('input', e => {
  const t = e.target;
  if (!D) return;
  if (t.id === 'seek') seek(t.value.trim());
  if (t.id === 'fprice') comma(t);
  if (t.id === 'price') { stop(); comma(t); own = true; whose(); show(); }
  if (t.className === 'scrub') { const i = +t.value, v = +t.dataset.v.split(',')[i], c = t.closest('.plot').querySelector('.cur'), x = (i + .5) / (+t.max + 1) * 100, s = v ? won(v) : '조사 없음'; c.hidden = false; c.style.setProperty('--cx', x + '%'); c.style.setProperty('--cy', t.dataset.y.split(',')[i] + '%'); c.classList.toggle('rt', x > 66); c.classList.toggle('lf', x < 34); c.firstChild.innerHTML = `<b>${s}</b> ${day(D.days[i]).slice(2)}`; t.setAttribute('aria-valuetext', `${day(D.days[i])} ${s}`); }
});
document.addEventListener('focusin', e => { if (/^f?price$/.test(e.target.id)) { if (e.target === price && (done || run)) { stop(); show(); } e.target.select(); } });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = $('#fprice');
  if (!f || !D) { document.activeElement?.blur(); return; }
  const p = digits(f.value), x = { m: fm, p, k: fk, t: stamp(today()) };
  if (!sureOf(verdict(g, fm, each(x), fk))) { toast(p ? '가격이 맞나요? 숫자를 확인해 주세요' : '본 값을 넣어 주세요'); f.focus(); return; }
  me = x; mem.set('mart', fm); f.blur(); duo(duoDone(D, g, friend, me));
});

function start() {
  const h = location.hash, x = unpack(D, h), known = k => D.marts.some(y => y[0] === k), m = mem.get('mart');
  read();
  if (page === 'home') { if (x?.g && good(x.g)) location.replace(`${up}g/${x.g}.html${h.replace(/^#g\d+/, '#')}`); }
  else if (page === 'price') {
    g = good(x?.g || h.match(/^#g(\d+)$/)?.[1]) || good(main.dataset.g); delete root.dataset.duo; $('#duo').innerHTML = ''; friend = me = null;
    // 주소에 값이 있으면 친구가 보낸 것이다. 답장이면 내가 먼저 보낸 값도 함께 있다
    if (x?.one && g.m[x.one.m]) friend = x.one;
    if (friend && x.two && g.m[x.two.m]) me = x.two;
    item(g.id, x?.one ? me?.m || (known(m) ? m : main.dataset.m) : x?.m || (known(m) && g.m[m] ? m : main.dataset.m));
    if (friend) me ? duo(duoDone(D, g, friend, me)) : askDuo();
  }
  else if (page === 'list') { sent = /^#l/.test(h) ? h.slice(2).split('.').map(y => y.match(/^(\d+)m(\d)$/)).filter(Boolean).map(y => ({ g: y[1], m: D.marts[y[2]]?.[0] })).filter(y => good(y.g, y.m)) : null; if (!sent?.length) sent = null; list(); }
  else if (page === 'quiz') { const q = h.match(/^#d(20\d\d)(\d\d)(\d\d)s([0-5])$/), d = q && `${q[1]}-${q[2]}-${q[3]}`, fine = d && !isNaN(Date.parse(d)) && d <= today(); openQuiz(fine ? d : today(), fine ? +q[4] : null); }
  if (h && /^#t-/.test(h) && $(h)) pickTab($(h));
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
    .then(d => { D = useDays(d); stale(); start(); }).catch(e => { console.warn(e); $('#fail').hidden = false; })
    .finally(() => { clearTimeout(slow); clearTimeout(t); $('#wait').hidden = true; });
}
addEventListener('hashchange', () => { if (D && /^#[gldm]/.test(location.hash)) start(); });
load();
// 한 번 열면 신호가 약한 곳에서도 열린다
if ('serviceWorker' in navigator) navigator.serviceWorker.register(`${up}sw.js`).catch(() => {});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); const b = $('#put'); if (!b) return; b.hidden = false; b.onclick = () => { b.hidden = true; e.prompt(); }; });
