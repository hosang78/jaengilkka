// 덥수 부르기: 말하거나 적으면 덥수가 달려와, 사도 되면 한 번, 아직이면 두 번 짖는다.
// 받아쓰기는 휴대폰 브라우저가 하고, 뜻은 ask.js가 읽고, 답은 물건 화면과 같은 계산(core.js)으로 낸다. 소리와 글자를 저장하지 않는다
import { dog } from './dog.js';
import { ask, options, martFor } from './ask.js';
import { answer as judge, howmuch, labelled, many, verdict, barks, each, won, esc, md, martName, mi, Q, ya } from './core.js';
import { toy, pic, icon } from './art.js';

const GAP = .46, CUT = [[.09, .32], [.545, .32]]; // 두 번 짖는 사이(초), 소리 파일에서 짖는 자리(시작, 길이)
const wait = ms => new Promise(r => setTimeout(r, ms)), CALLED = '이 물건으로 물어봤어요. 글자로도 물어보세요';
// 카카오톡이나 네이버 앱 안의 화면은 받아쓰기가 되지 않는다. 글자로 묻게 하고, 바깥 브라우저로 여는 길을 준다
const UA = navigator.userAgent, KAKAO = /KAKAOTALK/i.test(UA), INAPP = KAKAO || /NAVER\(inapp|Instagram|FBA[NV]|; wv\)|\bLine\//i.test(UA), HERE = location.host + location.pathname;
const OUT = KAKAO ? `kakaotalk://web/openExternal?url=${encodeURIComponent(`https://${HERE}`)}` : INAPP && /Android/.test(UA) ? `intent://${HERE}#Intent;scheme=https;package=com.android.chrome;end` : '';
/** 휴대폰에 따라 앞말을 되풀이해 준다("덥수야", "덥수야 신라면"). 겹친 앞말은 한 번만 쓴다 */
const tight = s => s.replace(/\s/g, ''), join = (a, b) => tight(b).startsWith(tight(a)) ? b : `${a} ${b}`;

/** box: 부르기 창. env: data() 가격 자료, pet() 내 개, keep() 목록에 담기, mem 저장, calm 움직임 줄이기, up과 bark는 주소 */
export function caller(box, env) {
  const $ = s => box.querySelector(s), hear = $('#hear'), run = $('#cR'), out = $('#cA'), input = $('#cI'), mute = $('#mute'), ask1 = hear.textContent.replace(/^[^,]*,/, ''), woofs = [...box.querySelectorAll('.woof')], { calm, mem } = env;
  const SR = !INAPP && (window.SpeechRecognition || window.webkitSpeechRecognition), prompt = () => `“${ya(env.pet().n)},${ask1}`;
  let rec = null, turn = 0, buddy = null, fur = -1, ac = null, clip = null, now = null, stood = false;
  const scene = s => { box.dataset.s = s; if (!/run|said/.test(s)) delete box.dataset.tall; if (s !== 'said') { delete box.dataset.k; woofs.forEach(w => w.classList.remove('on')); } $('#mic b').textContent = s === 'listen' ? '듣고 있어요' : s === 'said' ? '또 부르기' : '눌러서 말하기'; };

  // ===== 짖는 소리: 부른 때에만 난다 =====
  const hush = () => !!mem.get('hush', 0), paint = () => { mute.setAttribute('aria-pressed', hush()); mute.innerHTML = icon(hush() ? 'mute' : 'sound'); };
  mute.addEventListener('click', () => { mem.set('hush', hush() ? 0 : 1); paint(); }); paint();
  /** 단추를 누른 그때 준비해 둬야 휴대폰에서 소리가 난다 */
  function tune() { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.(); clip ??= fetch(env.bark).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).catch(() => { clip = null; }); } catch { /* 소리가 안 나도 글자로 짖는다 */ } }
  async function sound(n) {
    if (hush() || !ac || !clip) return; const b = await Promise.race([clip, wait(300)]); if (!b) return;
    const t = ac.currentTime + .04; for (let i = 0; i < n; i++) { const s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(t + i * GAP, ...CUT[i % 2]); }
  }

  // ===== 달려오기 =====
  const dash = (a, b, ms, e) => run.animate([{ transform: `translateX(${a})` }, { transform: `translateX(${b})` }], { duration: ms, easing: e, fill: 'forwards' }).finished.catch(() => {});
  async function bring(u, me) {
    if (calm) { buddy.do('fetch', u); return true; }
    buddy.do('run', 0); await dash('0', '130%', 340, 'cubic-bezier(.6,0,.9,.6)'); if (me !== turn) return false;
    buddy.do('run', u); await dash('-130%', '0', 540, 'cubic-bezier(.2,.7,.3,1)'); return me === turn;
  }

  // ===== 답 =====
  async function reply(me, D, a, g) {
    const m = martFor(g, a.mart, mem.get('mart'), a.price, a.deal && a.k === 1), j = g.m[m], tag = a.price || j.l, P = each({ p: tag, k: a.k }), sold = !a.price && labelled(j), off = a.k === 1 && (a.deal || sold); // 할인이라고 말했거나, 조사 때 할인 스티커가 붙어 있던 값
    const A = off && !a.price && !sold ? howmuch(g, m) : judge(g, m, P, a.k, off), { v, n, w, act: end } = A, u = { ...toy(g), tag: off, n: many(A), lay: A.lay?.length || +(A.act === 'tear') };
    now = { a, g, D, m, tag, own: !!a.price }; out.innerHTML = ''; scene('run');
    const up = /dance|wait|stack/.test(end); if (up) box.dataset.tall = 1; else delete box.dataset.tall; // 머리에 얹을 때는 위에 자리를 남긴다
    if (!await bring(u, me)) return;
    const names = [g.ai?.line, ...g.n.split(' ')].filter(t => t && t.length < 7 && ask(D, `${t} 사도 돼?`).pick?.id === g.id), vow = !a.mic && env.asked?.(g, names.find(t => a.show.includes(t)) || names[0], v, g.m[a.mart] ? a.mart : ''); // 기다리라고 한 물건은 적어 두었다가, 싸지면 물고 있는다
    const to = `${env.up}g/${g.id}.html#m${mi(D, m)}${a.price ? `p${tag}${a.k > 1 ? `x${a.k}` : off ? 'x1' : ''}my` : ''}`;
    const flip = a.k === 1 && n && barks(verdict(g, m, each({ p: tag, k: 2 }), 2)) !== n, cal = env.cal?.(g, m, v), todo = [a.goods.length > 1 && '<button type="button" class="lnk" data-not>이거 말고</button>', flip && '<button type="button" class="lnk" data-deal>1+1이면?</button>', cal && `<a class="lnk" href="${esc(cal)}" target="_blank" rel="noopener">달력에 적기</a>`, '<button type="button" class="lnk" data-note>목록에 담기</button>'].filter(Boolean); if (todo.length < 3) todo.push(`<a class="lnk" href="${to}">자세히 보기</a>`);
    out.innerHTML = `${g.ai ? `<a class="gr" href="${Q(g.ai.q[0][0])}" title="GenRank 답 보기: ${esc(g.ai.q[0][1])}">${A.lead}</a>` : ''}<p class="say${w.length > 6 ? ' long' : ''}">${w}</p><p class="sub">${esc(A.s).replace('\n', '<br>')}</p>${vow ? '<p class="vow">다시 열 때 싸졌으면 물고 있을게요</p>' : ''}
<a class="it2" href="${to}">${pic(g)}<span><b>${esc(g.n)}</b><small>${esc(g.z)}, ${m}</small></span><strong>${won(P)}<small>${a.k > 1 ? `${a.k === 2 ? '1+1' : '2+1'}, 하나에` : a.price ? '내가 말한 값' : `${md(j.d)} ${sold ? '할인' : '값'}`}</small></strong>${icon('go')}</a>${a.away ? `<p class="aw">${esc(a.away)} 값은 조사에 없어서 ${martName(D, m)} 기록으로 답했어요</p>` : ''}
${a.mic ? `<p class="aw">${a.mic === 'deny' ? '마이크가 막혀 있어서' : '여기서는 말을 못 들어서'} ${CALLED}${OUT ? ` <a href="${OUT}">다른 브라우저로 열기</a>` : ''}</p>` : ''}<p class="lks">${todo.join('')}</p>`;
    scene('said'); box.dataset.k = A.k; woofs.forEach((x, i) => { x.classList.remove('on'); void x.offsetWidth; x.classList.toggle('on', n > 1 || (n === 1 && i === 1)); x.style.setProperty('--w', n > 1 && i ? `${GAP}s` : '0s'); });
    if (n) { buddy.do(n > 1 ? 'no' : 'yes', { ...u, up }); sound(n); await wait(n * GAP * 1000 + 120); if (me !== turn) return; }
    buddy.do(end, u);
  }
  /** 떠오르는 물건이 여럿이면 고르게 한다 */
  function choose(D, a) {
    now = { a, D }; buddy.do('tilt', 0); scene('pick');
    out.innerHTML = `<p class="say s2">${a.maybe ? '혹시 이거예요?' : '어느 것일까요?'}</p><ul class="rows">${options(a.goods, 12).map(g => `<li><button type="button" data-one="${g.id}">${pic(g)}<span><b>${esc(g.n)}</b><small>${esc(g.z)}${g.ai ? `, AI ${g.ai.m.length}곳 추천` : ''}</small></span></button></li>`).join('')}</ul>`;
  }
  const fail = k => { const [t, s] = $(`[data-why=${k}]`).innerHTML.split('|'); buddy.do(k === 'what' || k === 'none' ? 'tilt' : 'listen', 0); scene('fail'); out.innerHTML = `<p class="say s2">${t}</p><p class="sub">${s}</p>${k === 'cannot' && OUT ? `<p class="lks"><a class="lnk" href="${OUT}">다른 브라우저로 열기</a></p>` : ''}`; };
  /** 마이크를 못 쓰는 곳에서도 막다른 길이 되지 않게, 처음 한 번은 단추에 적힌 물건으로 대신 묻는다. 그 뒤로는 답 아래에도 글자 칸을 둔다 */
  function stand(k) { box.dataset.nomic = k; if (stood) { fail(k); return; } stood = true; hear.textContent = `“${ask1.trim().replace(/”$/, '')}”`; hear.classList.remove('dim'); answer([ask1.replace(/”$/, '')], k); }
  /** 받아쓴 글이 여러 가지면 물건을 알아듣는 것을 고른다 */
  async function answer(said, mic) {
    const me = ++turn, D = await env.data(); if (me !== turn) return;
    const all = said.map(t => ask(D, t, env.pet().n)), a = all.find(x => x.pick) || all.find(x => x.goods.length) || all[0]; a.mic = mic; hear.textContent = `“${a.show}”`; hear.classList.remove('dim');
    if (a.pick) reply(me, D, a, a.pick); else if (a.goods.length) choose(D, a); else fail(a.words.length ? 'none' : 'what');
  }

  // ===== 듣기 =====
  const stop = () => { const r = rec; rec = null; ac?.resume?.(); try { r?.abort(); } catch { /* 이미 멈췄다 */ } };
  function listen() {
    stop(); turn++; run.getAnimations?.().forEach(x => x.cancel()); buddy.do('listen', 0); out.innerHTML = ''; hear.textContent = prompt(); hear.classList.add('dim');
    if (!SR) { stand('cannot'); return; }
    ac?.suspend?.(); scene('listen'); const r = rec = new SR(); // 듣는 동안에는 소리 장치를 비워 둔다
    let got = [], bad = '', cap = 0, t = setTimeout(() => { if (rec === r) { stop(); fail('quiet'); } }, 25000); r.lang = 'ko-KR'; r.interimResults = true; r.maxAlternatives = 5; // 아무 신호도 안 오는 기기에서 마냥 기다리지 않는다
    const done = () => { if (rec !== r) return; rec = null; clearTimeout(t); clearTimeout(cap); ac?.resume?.(); if (got.length) { delete box.dataset.nomic; answer(got); } else if (/deny|cannot/.test(bad)) stand(bad); else fail(bad || 'quiet'); };
    const halt = () => { try { r.stop(); } catch { /* 이미 멈췄다 */ } t = setTimeout(done, 900); }; // 멈췄다는 말이 안 와도 답은 한다
    r.onresult = e => {
      if (rec !== r) return; const x = e.results[e.results.length - 1], head = [...e.results].slice(0, -1).map(y => y[0].transcript.trim()).reduce(join, '');
      got = [...x].map(y => join(head, y.transcript.trim()).trim()).filter(Boolean); if (got[0]) { hear.textContent = `“${got[0]}”`; hear.classList.remove('dim'); }
      // 말이 끊기면 그만 듣는다. 안드로이드는 듣는 도중의 글도 끝났다고 하면서 확신을 0으로 준다. 그때는 조금 더 듣는다
      cap ||= setTimeout(halt, 8000); // 매장이 시끄러워 말이 끊기지 않아도 8초면 답한다
      clearTimeout(t); if (x.isFinal && x[0].confidence > 0) { try { r.stop(); } catch { /* 곧 멈춘다 */ } done(); } else t = setTimeout(halt, x.isFinal ? 1100 : 1500);
    };
    r.onerror = e => { bad = { 'not-allowed': 'deny', 'service-not-allowed': 'deny', 'audio-capture': 'deny', 'language-not-supported': 'cannot', network: 'net' }[e.error] || 'quiet'; };
    r.onend = done; try { r.start(); } catch { bad = 'cannot'; done(); }
  }

  $('#mic').addEventListener('click', () => { tune(); if (rec) { stop(); fail('quiet'); } else listen(); });
  $('#cF').addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); const t = input.value.trim(); if (!t) return; input.blur(); input.value = ''; tune(); stop(); answer([t]); });
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.ex) { tune(); stop(); answer([d.ex]); }
    else if (d.one) reply(++turn, now.D, now.a, now.D.goods.find(g => g.id === d.one));
    else if ('not' in d) choose(now.D, { ...now.a, goods: now.a.goods.filter(g => g !== now.g) });
    else if ('deal' in d) { hear.textContent = '“1+1이면 사도 돼?”'; reply(++turn, now.D, { ...now.a, price: now.tag, k: 2, mart: now.m, goods: [now.g], mic: '' }, now.g); }
    else if ('note' in d) env.keep(now);
  });
  box.addEventListener('close', () => { stop(); turn++; run.getAnimations?.().forEach(x => x.cancel()); });
  return { open(text) {
    if (!box.open) box.showModal(); if (fur !== env.pet().f) { fur = env.pet().f; buddy = dog($('#dog3'), 'listen', null, fur); }
    tune(); if (text) { run.getAnimations?.().forEach(x => x.cancel()); buddy.do('listen', 0); hear.textContent = `“${text}”`; hear.classList.remove('dim'); out.innerHTML = ''; scene('run'); answer([text]); } else listen();
  } };
}
