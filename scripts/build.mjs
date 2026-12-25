// site/data.json 과 web/ 로 정적 페이지를 만든다. 첫 HTML에 답과 목록이 그대로 들어 있어 스크립트 없이도 읽힌다.
//   첫 화면, 오늘의 문제, 찾아보기, 장보기 목록, 상품별 g/<번호>.html, 질문별 q/<슬러그>.html, 404, sitemap.xml, robots.txt
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { useDays, holdAll, word, lead, why, gauge, skin, md, tally, homeSale, homeWait, rowAi, aiHtml, lists, answers, moved, row, audit, auditList, questionList, kinds, reason, verdict, Q, C, esc, day, martName, won, mi } from '../web/core.js';
import { pic, icon, help, setBase, KIND, PROPS, COLA, art, tint } from '../web/art.js';
const NAME = '살 때';
const SITE = process.env.SITE || 'https://hosang78.github.io/jaengilkka/';
const D = useDays(JSON.parse(readFileSync('site/data.json', 'utf8')));
for (const d of ['site', 'site/g', 'site/q', 'site/img', 'site/img/goods']) mkdirSync(d, { recursive: true });
// 내용이 바뀌면 주소도 바뀌게 해서, 브라우저에 남은 옛 파일과 새 페이지가 섞이지 않게 한다
const FILES = ['core.js', 'art.js', 'app.js', 'style.css', 'body-r.woff2', 'body-b.woff2', 'body-eb.woff2'];
const ver = createHash('sha1'); for (const f of [...FILES.map(f => `web/${f}`), 'site/data.json']) ver.update(readFileSync(f));
const V = ver.digest('hex').slice(0, 8), stamp = t => t.replace(/\b(core\.js|art\.js|app\.js|style\.css|data\.json|[a-z-]+\.woff2)(?=["'`)])/g, `$1?v=${V}`);
for (const f of FILES) if (f.endsWith('woff2')) copyFileSync(`web/${f}`, `site/${f}`); else writeFileSync(`site/${f}`, stamp(readFileSync(`web/${f}`, 'utf8')));
for (const k of ['icon', ...KIND.map(k => `goods/${k[0]}`), ...COLA.map(k => `goods/${k}`), ...PROPS.map(k => `goods/${k}`)]) copyFileSync(`web/img/${k}.webp`, `site/img/${k}.webp`);
copyFileSync('web/img/icon.png', 'site/icon.png');
// 마트마다 공개가 늦을 수 있다. 다른 마트보다 뒤처진 곳은 언제 값인지 밝힌다
const lag = Object.entries(Object.groupBy(D.marts.map(([k, n]) => [n, D.goods.reduce((a, g) => g.m[k]?.d > a ? g.m[k].d : a, '')]).filter(x => x[1] && x[1] < D.days.at(-1)), x => x[1]))
  .map(([d, a]) => `${a.map(x => x[0]).join(', ')}: ${day(d)} 조사까지 나왔어요.`).join(' ');
const A = audit(D);

// 주소에 마트나 친구 값이 적혀 있으면, 자료가 올 때까지 이 페이지의 기본 답을 가려 둔다. 다른 마트의 답이 잠깐 보이지 않게
const BUSY = 'if(location.hash){const r=document.documentElement;r.dataset.busy=1;setTimeout(()=>delete r.dataset.busy,9e3)}';
const head = ({ up, goods, title, desc, path, og, v, ot = title, od = desc }) => `<!doctype html>
<html lang="ko" data-v="${v}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,interactive-widget=resizes-content">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(ot)}"><meta property="og:description" content="${esc(od)}"><meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${'#FFFFFF'}"><link rel="icon" href="${up}icon.png"><link rel="apple-touch-icon" href="${up}icon.png"><link rel="preload" href="${up}body-eb.woff2?v=${V}" as="font" type="font/woff2" crossorigin><link rel="manifest" href="${up}app.webmanifest"><link rel="stylesheet" href="${up}style.css?v=${V}">
<script>/* 화면 넘김 효과를 못 쓰면 효과만 건너뛴다 */for(const k of["pageswap","pagereveal"])addEventListener(k,e=>{const v=e.viewTransition;v&&[v.ready,v.finished,v.updateCallbackDone].forEach(p=>p.catch(()=>{}))});${goods ? BUSY : ''}</script>${goods ? `<link rel="preload" href="${up}data.json?v=${V}" as="fetch" crossorigin>` : ''}${path ? '' : `<script type="application/ld+json">${LD}</script>`}</head>`;
const FAQ = [
  [`${NAME}는 무엇을 알려 주나요?`, 'AI에게 물으면 나오는 생필품을 지금 이 값에 사도 되는지, 기다릴지, 다른 마트가 싼지 알려 줍니다. 마트 가격표에 적힌 값을 넣으면 14개월 가격 기록과 비교해 답합니다.'],
  ['AI 답은 어디에서 가져오나요?', `GenRank.com이 매주 AI ${D.ais.length}개에 같은 질문을 하고 모은 답입니다. 질문 ${D.nq}개, 답 ${D.na}편을 읽어 물건 이름이 나온 것만 셉니다.`],
  ['가격은 실시간인가요?', `아닙니다. 한국소비자원이 약 2주마다 조사해 공개하는 값이고, 가장 새 조사는 ${day(D.days.at(-1))}입니다. 그래서 매장에서 본 값을 직접 넣어 비교하게 했습니다.`],
  ['기다리라는 답은 얼마나 맞나요?', `지난 기록에 대입하면 ${D.bt.n}번 가운데 ${D.bt.ok}번이 두 달 안에 할인 값까지 내렸습니다. 앞날을 보장하지는 않습니다.`],
  ['어느 마트를 볼 수 있나요?', `${D.marts.map(m => m[1]).join(', ')}입니다. 노브랜드 같은 마트 자체 상품과 온라인 몰은 조사에 없습니다.`],
];
const LD = JSON.stringify({ '@context': 'https://schema.org', '@graph': [{ '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }, { '@type': 'WebApplication', name: NAME, url: SITE, applicationCategory: 'ShoppingApplication', operatingSystem: 'Web', inLanguage: 'ko', isAccessibleForFree: true, description: 'AI에게 물으면 나오는 물건을 마트 가격 기록과 비교해 지금 사도 될지, 기다리면 싸지는지 알려 주는 웹앱', isBasedOn: ['https://www.genrank.com/ko-kr', 'https://www.data.go.kr/data/15083256/fileData.do'] }] });
const from = '<a class="from" href="https://www.genrank.com/ko-kr">출처 GenRank.com</a>';
const top = (up, k, t) => `<header>${t ? `<a class="back" href="${up}index.html" aria-label="처음으로">${icon('back')}</a><h1>${t}</h1>` : `<a class="logo" href="${up}index.html">${NAME}</a>${from}`}${help(k, '이 화면')}</header>`;
const nav = (up, on) => `<nav class="nav" aria-label="메뉴"><div>${[['index', '처음'], ['find', '찾기'], ['list', '내 목록'], ['quiz', '퀴즈']].map(([k, t]) => `<a href="${up}${k}.html"${k === on ? ' aria-current="page"' : ''}><span>${icon(k)}${k === 'list' ? '<b class="noteN"></b>' : ''}</span>${t}</a>`).join('')}</div></nav>`;
const say = `<div class="msg"><p id="wait" role="status" hidden>가격 기록을 불러오는 중</p><p id="fail" role="alert" hidden>가격 기록을 못 불러왔어요. <button type="button" id="again">다시 불러오기</button></p><p id="old" role="status" hidden></p></div>`;
const seek = `<label class="seek">${icon('find')}<span class="sr">물건 이름</span><input id="seek" type="search" placeholder="물건 이름을 적어 보세요" autocomplete="off"></label>`;
// 물음표를 눌러야 나오는 설명. 첫 HTML에 들어 있어 검색에서도 읽힌다
const HELP = {
  home: ['이렇게 써요', `<p>1. 물건 이름을 찾으세요.</p><p>2. 매장에서 본 값을 넣으세요.</p><p>3. 살지, 기다릴지 바로 답해요.</p><h3>아래 물건들</h3><p>GenRank가 매주 AI ${D.ais.length}곳(${D.ais.join(', ')})에 “좋은 화장지 추천해 줘” 같은 질문을 해요. 그 답에 이름이 나온 물건만 모아 마트 가격 기록과 맞춰 봤어요. “AI ${D.ais.length}곳이 추천”은 추천해 달라는 질문의 답에 이름이 나왔다는 뜻이고, 품질이나 판매 순위는 아니에요.</p><p><b>평소보다 싼 것</b>: ${md(D.days.at(-1))} 값이 평소보다 8% 넘게 싸요. 평소 값은 최근 열 번 조사에서 가장 자주 나온 값이에요.</p><p><b>기다리면 싸지는 것</b>: 할인이 넉 달에 한 번보다 잦아요. 지난 기록에서 이런 물건은 ${D.bt.n}번 중 ${D.bt.ok}번이 두 달 안에 할인 값까지 내렸어요. 앞날은 다를 수 있어요.</p>`],
  find: ['찾기', `<p>종류를 누르거나 이름을 적으면 물건이 나와요.</p><p>AI에게 한 질문은 GenRank가 매주 AI ${D.ais.length}곳에 하는 질문이에요. 새로 나온 것과 빠진 것은 지난주와 이번 주에 모두 답이 있는 질문끼리만 비교했어요.</p>`],
  value: ['가장 싼 곳', `<p>AI가 “가성비”라고 한 물건이 그 마트에서 같은 양으로 따져 가장 싸면 체크, 가장 싼 것과 10% 안이면 “비슷”이에요. 마지막 조사 값으로 봤어요.</p><p>값만 비교한 것이라 AI의 말이 맞다 틀리다는 뜻은 아니에요. AI가 다른 맛이나 용량을 말한 물건 ${A.other}개, 비교할 제품이 모자란 물건 ${A.few}개는 뺐어요.</p>`],
  quiz: ['퀴즈', '<p>실제 마트 가격으로 만든 다섯 문제예요. 날마다 바뀌고, 같은 날이면 누구에게나 같아요.</p><p>그 뒤 네 번 조사 안에 12% 넘게 싸졌으면 기다린 쪽이, 모두 8% 넘게 비쌌으면 사 둔 쪽이 맞아요.</p>'],
  list: ['내 목록', '<p>마트 가격표를 노란 값과 비교해 보세요. 산 물건은 동그라미를 누르세요. 목록은 이 휴대폰에만 저장돼요.</p>'],
  src: ['자료와 한계', `<p><a href="https://www.genrank.com/ko-kr">GenRank.com</a> AI 답: ${day(D.week)} 주, 질문 ${D.nq}개와 답 ${D.na}편.</p><p><a href="https://www.data.go.kr/data/15083256/fileData.do">한국소비자원 생필품 가격 정보</a>: ${day(D.days[0])}부터 ${day(D.days.at(-1))}까지 ${D.days.length}번 조사.${lag ? ` ${lag}` : ''}</p><p>조사한 지점들의 가운데 값이라 지점과 날짜에 따라 달라요. 카드 할인과 1+1 행사는 대부분 빠져 있어요. 평소 값은 최근 열 번 조사에서 가장 자주 나온 값이에요. 그보다 8% 넘게 내렸다가 다시 오른 때만 할인으로 세요.</p><p><b>AI를 쓴 곳</b>: 코드와 글은 Claude, 그림은 ChatGPT로 만들었어요. 앱을 쓰는 동안에는 AI를 부르지 않아요. 답은 모두 가격 기록을 계산한 것이에요.</p>`],
};
const dialogs = `<dialog id="help" aria-labelledby="helpT"><div class="grab"><h2 id="helpT"></h2><button type="button" class="q" data-close aria-label="닫기">${icon('x')}</button></div>${Object.entries(HELP).map(([k, [t, h]]) => `<section data-topic="${k}" data-t="${t}" hidden>${h}</section>`).join('')}</dialog>
<dialog id="pick" aria-labelledby="pickT"><div class="grab"><h2 id="pickT"></h2><button type="button" class="q" data-close aria-label="닫기">${icon('x')}</button></div><div id="pickList"></div></dialog>`;
const foot = (up, on, g) => `<footer><p>출처 <a id="gq" href="${g?.ai ? Q(g.ai.q[0][0]) : 'https://www.genrank.com/ko-kr'}">GenRank.com${g?.ai ? ' 답 보기' : ''}</a>, 한국소비자원 ${help('src', '자료와 한계')}</p><p><a href="https://github.com/hosang78/jaengilkka">만든 방법과 코드</a></p></footer></main>${g ? dialogs.replace('<div id="pickList">', `<div id="pickList">${o1(g)}`) : dialogs}${on ? nav(up, on) : ''}
<script type="module" src="${up}app.js?v=${V}"></script></body></html>`;
const shell = (o, attr, body, on) => `${head(o)}
<body><main data-up="${o.up}" data-site="${SITE}" ${attr}>${body}${foot(o.up, on, o.g)}`;
// 물건 화면의 AI 추천은 누르기 전에도 첫 HTML에 들어 있다
const o1 = g => { const m = D.marts.map(x => x[0]).find(k => g.m[k]); return aiHtml(D, g, m, g.m[m].l); };

function tool(g, mart, o) {
  setBase(o.up);
  const P = g.m[mart].l, v = verdict(g, mart, P), j = g.m[mart];
  return shell({ ...o, g, goods: true, v: skin(v) }, `data-page="price" data-g="${g.id}" data-m="${mart}"`, `
<header class="it"><a class="back" href="${o.up}index.html" aria-label="처음으로">${icon('back')}</a><h1 id="name">${esc(g.n)} <small>${esc(g.z)}</small></h1><button type="button" id="keep" aria-pressed="false">목록에 담기</button></header>${say}
<div id="duo"></div>
<section class="ans" id="ans" data-k="${skin(v)}">${pic(g).replace(' loading="lazy"', '')}<button type="button" id="aiN"${g.ai ? '' : ' hidden'}>${lead(g, v)}</button><p id="say" aria-live="polite"${word(v).length > 6 ? ' class="long"' : ''}>${word(v)}</p><p id="sub">${esc(why(v)).replace('\n', '<br>')}</p><div id="gauge">${gauge(g, v)}</div>
<div class="bt"><button type="button" id="price"><span id="lab"><b>${mart}</b>${md(j.d)} 값</span><span id="val"><b>${won(P)}</b>눌러서 고치기</span></button>
<p class="lks"><button type="button" class="lnk" id="other">다른 마트 값</button><button type="button" class="lnk" id="ask">친구에게 묻기</button></p></div></section>`, '');
}
const byId = q => q.i.map(([id]) => D.goods.find(g => g.id === id)).filter(g => g?.ai);
function question(q) {
  const up = '../'; setBase(up);
  const gs = byId(q), t = tally(D, gs), names = [...new Set(gs.map(g => g.ai.line))];
  return shell({ up, title: `${q.t.replace(/[?]$/, '')}: AI가 답한 물건, 지금 살 때일까`, desc: `AI ${q.n}곳이 답한 ${names.slice(0, 4).join(', ')}. 마트 가격 기록으로 평소보다 싼 것 ${t.now.length}개, 기다리면 싸질 것 ${t.wait.length}개를 골랐습니다.`, path: `q/${q.s}.html`, og: `og/q-${q.s}.png`, v: 'need' }, `data-page="question"`, `
${top(up, 'home', 'AI에게 물었더니')}${say}<section class="sec"><p class="qt">“${esc(q.t)}”</p>${answers(D, gs, (g, m) => `../g/${g.id}.html#m${mi(D, m)}`)}
<ul class="rows pl"><li><a href="${Q(q.s)}"><span><b>GenRank에서 답 보기</b></span>${icon('go')}</a></li><li><a href="${C(q.c)}"><span><b>같은 분류 순위</b></span>${icon('go')}</a></li></ul></section>`, 'find');
}
const ogs = [], urls = ['', 'quiz.html', 'find.html'];
const T = tally(D), H = holdAll(D);
const toG = (g, m) => `g/${g.id}.html#m${mi(D, m)}`, first = T.now[0] || T.wait[0] || T.same[0];
setBase('');
const sale = homeSale(D, toG), later = homeWait(D, toG), link1 = (h, p, t, b) => `<li><a href="${h}">${pic({ p })}<span><b>${t}</b>${b ? `<small>${b}</small>` : ''}</span>${icon('go')}</a></li>`;
writeFileSync('site/index.html', shell({ up: '', path: '', og: 'og/home.png', v: 'stock', title: `${NAME}: 마트에서 본 그 값, 지금 사도 될까`, desc: `매장에서 본 값을 넣으면 살지 기다릴지 14개월 마트 가격 기록으로 바로 답합니다. AI 추천에 나온 물건 ${T.all}개 중 ${md(D.days.at(-1))} 조사에서 평소보다 싼 것 ${T.now.length}개를 골라 보여 줍니다.` }, 'data-page="home"', `
<div class="hero">${top('', 'home')}<p class="when">1+1 앞에서 망설일 때</p><h1>마트에서 본 그 값,<br>지금 사도 될까?</h1>${seek}</div>${say}<section class="sec" id="found"></section>
<section class="sec rest"><div class="fact"><h2>AI가 추천한 ${T.all}개 중<br>${T.now.length ? `지금 싼 건 <mark>${T.now.length}개</mark>${T.now.length <= T.all / 10 ? '뿐' : ''}` : '지금 싼 건 없어요'}</h2><p><b>2주마다 새로 바뀌어요</b><br>AI 답 ${md(D.week)} 주, 마트 값 ${md(D.days.at(-1))}</p></div>${lists(sale, 8)}${later.length ? `<h2>기다리면 싸지는 것</h2>${lists(later, 4)}` : ''}
<ul class="rows pl">${link1('find.html', 'shelf', '종류로 찾기')}${link1('quiz.html', 'calendar', '오늘의 퀴즈', '그날 그 가격, 사 뒀어야 했을까?')}<li><button type="button" data-week>${pic({ p: 'tag' })}<span><b>친구에게 싼 것 보내기</b></span>${icon('send')}</button></li></ul></section>`, 'index'));
// 신호가 없을 때 아무 물건이나 열 수 있는 빈 틀. 주소의 g번호로 물건을 정한다
writeFileSync('site/item.html', tool(first.g, first.m, { up: '', path: `g/${first.g.id}.html`, og: 'og/home.png', title: NAME, desc: '물건마다 지금 사도 되는지 봅니다.' }).replace('<title>', '<meta name="robots" content="noindex"><title>'));
setBase('');
writeFileSync('site/quiz.html', shell({ up: '', path: 'quiz.html', og: 'og/quiz.png', v: 'need', title: `오늘의 퀴즈: 그날 그 가격, 사 뒀어야 했을까. ${NAME}`, desc: '실제 마트 가격 기록으로 만든 다섯 문제가 날마다 바뀝니다. 살 때와 기다릴 때를 가려 보고 친구에게 같은 문제를 보내세요.' }, 'data-page="quiz"', `
${top('', 'quiz', '오늘의 퀴즈')}${say}<div id="quiz"><section class="qz"><h1>그날 그 가격, 사 둘까?</h1><p class="sub">날마다 새 문제 다섯 개</p></section></div>`, 'quiz'));
ogs.push({ f: 'quiz', k: 'need', a: '오늘의 퀴즈', b: '그날 그 가격, 사 둘까?', c: '날마다 새 문제 다섯 개', i: 'calendar' });
const M = moved(D), mr = a => a.map(x => rowAi(x, toG, won(x.p))), mv = (M.up.length ? `<h2>이번 주 AI 추천에 새로 나온 것</h2>${lists(mr(M.up), 4)}` : '') + (M.gone.length ? `<h2>이번 주에는 빠진 것</h2>${lists(mr(M.gone), 4)}` : '');
writeFileSync('site/find.html', shell({ up: '', path: 'find.html', og: 'og/find.png', v: 'need', title: `물건 찾기: AI에게 물으면 나오는 물건 ${T.all}개. ${NAME}`, desc: `물건 ${D.goods.length}개를 종류와 이름으로 찾습니다. AI에게 한 질문 ${D.qs.length}개마다 답에 나온 물건을 지금 사도 되는지 볼 수 있습니다.` }, 'data-page="find"', `
${top('', 'find', '찾기')}${say}<div class="pad0">${seek}</div><section class="sec" id="found"></section><section class="sec rest">${kinds(D)}<h2>AI에게 이렇게 물었어요</h2>${questionList(D, '')}${mv}
<ul class="rows pl">${link1('value.html', 'coins', 'AI가 말한 가성비, 정말일까?', `${A.n}번 비교해 ${A.ok}번 가장 쌌어요`)}</ul></section>`, 'find'));
ogs.push({ f: 'find', k: 'need', i: 'packet', a: `AI 추천에 나온 ${T.all}개 중`, b: `지금 싼 것 ${T.now.length}개`, c: '마트 다섯 곳 가격 기록과 맞춰 봤어요' });
writeFileSync('site/list.html', shell({ up: '', path: 'list.html', og: 'og/list.png', v: 'need', title: `장보기 목록: 얼마일 때 살지. ${NAME}`, desc: '물건마다 얼마일 때 사면 좋은지 적어 두고, 마트에서 가격표와 비교해 보는 목록입니다.' }, 'data-page="list"', `
${top('', 'list', '<span id="head">내 목록</span>')}${say}<div id="list"></div><section class="sec" id="putBox"><button type="button" class="soft" id="put" hidden>휴대폰 홈 화면에 두기</button></section>`, 'list'));
ogs.push({ f: 'home', k: 'stock', i: 'roll', a: '마트에서 본 그 값', b: '지금 사도 될까?', most: 1, c: '14개월 마트 가격으로 답해요' }, { f: 'list', k: 'need', i: 'note', a: '장보기 목록', b: '얼마일 때 살까?', c: '물건마다 사기 좋은 값' });
for (const g of D.goods) {
  const mart = D.marts.map(m => m[0]).find(k => g.m[k]), j = g.m[mart], v = verdict(g, mart, j.l), name = `${g.n} ${g.z}`.trim(), ps = Object.values(g.m).map(x => x.l), lo = Math.min(...ps), hi = Math.max(...ps), all = `${ps.length > 1 ? `마트 ${ps.length}곳` : martName(D, mart)} ${lo === hi ? won(lo) : `${lo.toLocaleString('ko-KR')}~${won(hi)}`}`;
  writeFileSync(`site/g/${g.id}.html`, tool(g, mart, { up: '../', path: `g/${g.id}.html`, og: `og/g-${g.id}.png`,
    title: `${name}, 지금 사도 될까? ${all}`, desc: `${word(v)}. ${reason(D, g, mart, v)}${g.ai ? ` AI ${g.ai.m.length}곳의 답에 나온 물건입니다.` : ''}`,
    // 친구에게 물으며 보낸 링크의 미리보기가 답을 먼저 말하지 않게 한다
    ot: `${name}, 지금 사도 될까?`, od: '매장에서 본 값을 넣으면 살지 기다릴지 바로 답해요.' }));
  ogs.push({ f: `g-${g.id}`, k: 'stock', a: name, b: '지금 사도 될까?', most: 1, i: art(g), h: tint(g), c: '14개월 마트 가격으로 답해요' });
  urls.push(`g/${g.id}.html`);
}
for (const q of D.qs) {
  writeFileSync(`site/q/${q.s}.html`, question(q));
  ogs.push({ f: `q-${q.s}`, k: 'need', i: art(D.goods.find(g => g.id === q.i[0][0])), a: 'AI에게 물었더니', b: q.t, c: '답에 나온 물건, 언제 살까' });
  urls.push(`q/${q.s}.html`);
}
setBase('');
writeFileSync('site/value.html', shell({ up: '', path: 'value.html', og: 'og/value.png', v: 'need', title: `AI가 가성비라고 한 물건, ${A.n}번 비교해 ${A.ok}번 가장 쌌어요`, desc: `ChatGPT, Gemini, Claude 같은 AI가 가성비라고 한 물건 ${A.a.length}개를 같은 양의 값으로 비교했습니다. ${A.near}번은 비슷했고 ${A.more}번은 더 싼 제품이 있었습니다.` }, 'data-page="value"', `
${top('', 'value', 'AI가 말한 가성비, 정말일까?')}${say}<section class="sec"><h2>${A.n}번 비교해 ${A.ok}번 가장 쌌어요</h2>${auditList(D, toG)}</section>`, 'find'));
ogs.push({ f: 'value', k: 'need', i: 'coins', a: 'AI가 말한 가성비, 정말일까', b: `${A.n}번 중 ${A.ok}번 가장 쌌어요`, c: '같은 양의 값으로 비교했어요' });
urls.push('value.html');
setBase(SITE);
writeFileSync('site/404.html', `${head({ up: SITE, title: `없는 주소입니다. ${NAME}`, desc: '주소가 바뀌었거나 조사에서 빠진 상품입니다.', path: '404.html', og: 'og/home.png', v: 'need' })}
<body><main>${top(SITE, 'src').replace(/<button.*?<\/button>/, '')}<section class="sec pad nf">${pic({ p: 'shelf' })}<h1>여기는 빈 진열대예요</h1><p>주소가 바뀌었거나 조사에서 빠진 물건이에요.</p><a class="go" href="${SITE}">물건 고르러 가기</a></section></main></body></html>`);
writeFileSync('site/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
// AI 검색이 읽기 쉬운 안내
writeFileSync('site/llms.txt', `# ${NAME}

> AI에게 물으면 나오는 생필품을 지금 이 값에 사도 되는지, 기다리면 싸지는지, 다른 마트가 싼지 답하는 무료 웹앱. 출처: GenRank.com(AI 답), 한국소비자원 생필품 가격 정보.

- AI 답: ${day(D.week)} 주, 질문 ${D.nq}개, 답 ${D.na}편. AI ${D.ais.length}개(${D.ais.join(', ')})
- 가격: ${day(D.days[0])}부터 ${day(D.days.at(-1))}까지 ${D.days.length}번 조사, 상품 ${D.goods.length}개, ${D.marts.map(m => m[1]).join(', ')}
- 실시간 가격이 아니며, AI 답에 나온 물건이 좋은 물건이라는 뜻도 아닙니다.

## 화면

- [처음](${SITE}): AI 추천에 나온 물건 ${T.all}개 중 ${md(D.days.at(-1))} 조사에서 평소보다 싼 것 ${T.now.length}개와 기다리면 싸지는 것
- 물건 화면(예: ${SITE}g/${first.g.id}.html): 매장에서 본 값을 넣으면 사세요, 기다리세요 가운데 하나로 답하고 까닭을 한 줄로 적음
- [찾기](${SITE}find.html): 종류, AI에게 한 질문, 지난주와 달라진 답
- [가성비](${SITE}value.html): AI가 가성비라고 한 물건을 같은 양의 값으로 ${A.n}번 비교해 ${A.ok}번 가장 쌈
- [퀴즈](${SITE}quiz.html): 그날 그 가격에 샀어야 했는지 맞히는 다섯 문제

## 자주 묻는 말

${FAQ.map(([q, a]) => `- ${q} ${a}`).join('\n')}

## 질문별 페이지

${D.qs.map(q => `- [${q.t}](${SITE}q/${q.s}.html)`).join('\n')}
`);
writeFileSync('site/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${SITE}${u}</loc><lastmod>${D.week > D.days.at(-1) ? D.week : D.days.at(-1)}</lastmod></url>`).join('')}</urlset>\n`);
writeFileSync('site/app.webmanifest', JSON.stringify({ name: NAME, short_name: NAME, description: '마트에서 본 그 값, 지금 사도 될까', lang: 'ko', start_url: './index.html', scope: './', display: 'standalone', background_color: '#FFFFFF', theme_color: '#FFFFFF',
  icons: [192, 512].map(s => ({ src: `app${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any maskable' })) }));
for (const s of [192, 512]) copyFileSync(`web/img/app${s}.png`, `site/app${s}.png`);
writeFileSync('site/sw.js', readFileSync('web/sw.js', 'utf8').replace('__V__', V).replace('__IMG__', JSON.stringify(['icon', 'goods/coins', ...KIND.map(k => `goods/${k[0]}`), ...COLA.map(k => `goods/${k}`)].map(k => `img/${k}.webp`))));
// 카카오톡은 그림을 주소로 기억한다. 그림이 달라지면 파일 이름도 달라지게 해서 옛 그림이 나오지 않게 한다
const look = readFileSync('scripts/og.py', 'utf8');
for (const o of ogs) o.n = `${o.f}-${createHash('sha1').update(look + JSON.stringify(o)).digest('hex').slice(0, 6)}`;
const png = Object.fromEntries(ogs.map(o => [o.f, o.n]));
for (const f of ['404.html', 'item.html', 'list.html', ...urls.map(u => u || 'index.html')]) writeFileSync(`site/${f}`, readFileSync(`site/${f}`, 'utf8').replace(/(content="[^"]*og\/)([\w-]+)\.png"/, (_, a, k) => { if (!png[k]) throw new Error(`공유 그림 없음: ${k}`); return `${a}${png[k]}.png"`; }));
writeFileSync('site/og.json', JSON.stringify(ogs));
console.log('버티기', H);
console.log(`첫 화면 1, 상품 ${D.goods.length}, 질문 ${D.qs.length} 페이지`);
