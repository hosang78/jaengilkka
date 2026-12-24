// site/data.json 과 web/ 로 정적 페이지를 만든다. 첫 HTML에 답과 목록이 그대로 들어 있어 스크립트 없이도 읽힌다.
//   첫 화면, 오늘의 문제, 찾아보기, 장보기 목록, 상품별 g/<번호>.html, 질문별 q/<슬러그>.html, 404, sitemap.xml, robots.txt
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { useDays, sheet, holdAll, weeksHtml, movedHtml, hold, holdSay, word, skin, fill, when, CUT, md, brief, ask, proof, goal, tally, rest, worth, worthHtml, audit, auditList, verdictOf, plan, altHtml, aiHtml, histHtml, marts, hot, questionHtml, questionList, secretHtml, secrets, sortPicks, reason, verdict, Q, C, esc, day, martName, won, mi, range, zone } from '../web/core.js';
import { pic, stage, icon, help, setBase, KIND, PROPS, kind, tint } from '../web/art.js';
const SITE = process.env.SITE || 'https://hosang78.github.io/jaengilkka/';
const D = useDays(JSON.parse(readFileSync('site/data.json', 'utf8')));
for (const d of ['site', 'site/g', 'site/q', 'site/img', 'site/img/goods']) mkdirSync(d, { recursive: true });
// 내용이 바뀌면 주소도 바뀌게 해서, 브라우저에 남은 옛 파일과 새 페이지가 섞이지 않게 한다
const FILES = ['core.js', 'art.js', 'app.js', 'style.css', 'sign.woff2', 'body-r.woff2', 'body-b.woff2', 'body-eb.woff2'];
const ver = createHash('sha1'); for (const f of [...FILES.map(f => `web/${f}`), 'site/data.json']) ver.update(readFileSync(f));
const V = ver.digest('hex').slice(0, 8), stamp = t => t.replace(/\b(core\.js|art\.js|app\.js|style\.css|data\.json|[a-z-]+\.woff2)(?=["'`)])/g, `$1?v=${V}`);
for (const f of FILES) if (f.endsWith('woff2')) copyFileSync(`web/${f}`, `site/${f}`); else writeFileSync(`site/${f}`, stamp(readFileSync(`web/${f}`, 'utf8')));
for (const k of ['basket_back', 'basket_front', 'icon', ...KIND.map(k => `goods/${k[0]}`), ...PROPS.map(k => `goods/${k}`)]) copyFileSync(`web/img/${k}.webp`, `site/img/${k}.webp`);
copyFileSync('web/img/icon.png', 'site/icon.png');
// 마트마다 공개가 늦을 수 있다. 다른 마트보다 뒤처진 곳은 언제 값인지 밝힌다
const lag = Object.entries(Object.groupBy(D.marts.map(([k, n]) => [n, D.goods.reduce((a, g) => g.m[k]?.d > a ? g.m[k].d : a, '')]).filter(x => x[1] && x[1] < D.days.at(-1)), x => x[1]))
  .map(([d, a]) => `${a.map(x => x[0]).join(', ')}: ${day(d)} 조사까지 나왔어요.`).join(' ');
const A = audit(D);

const head = ({ up, title, desc, path, og, v }) => `<!doctype html>
<html lang="ko" data-v="${v}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="쟁일까, 버틸까">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${{ stock: '#FFD84A', wait: '#A9D6FF' }[v] || '#BDEBD3'}"><link rel="icon" href="${up}icon.png"><link rel="apple-touch-icon" href="${up}icon.png"><link rel="preload" href="${up}sign.woff2?v=${V}" as="font" type="font/woff2" crossorigin><link rel="manifest" href="${up}app.webmanifest"><link rel="stylesheet" href="${up}style.css?v=${V}">
<script>/* 화면 넘김 효과를 못 쓰면 효과만 건너뛴다 */for(const k of["pageswap","pagereveal"])addEventListener(k,e=>{const v=e.viewTransition;v&&[v.ready,v.finished,v.updateCallbackDone].forEach(p=>p.catch(()=>{}))})</script>${path ? '' : `<script type="application/ld+json">${LD}</script>`}</head>`;
const FAQ = [
  ['쟁일까, 버틸까는 무엇을 알려 주나요?', 'AI가 추천한 생필품을 지금 이 값에 사도 되는지, 기다릴지, 다른 마트가 싼지 알려 줍니다. 마트 가격표에 적힌 값을 넣으면 14개월 가격 기록과 견줘 답합니다.'],
  ['AI가 말한 물건은 어디에서 가져오나요?', `GenRank.com이 매주 AI ${D.ais.length}개에 같은 질문을 하고 모은 답입니다. 질문 ${D.nq}개, 답 ${D.na}편을 읽어 물건 이름이 나온 것만 셉니다.`],
  ['가격은 실시간인가요?', `아닙니다. 한국소비자원이 약 2주마다 조사해 공개하는 값이고, 가장 새 조사는 ${day(D.days.at(-1))}입니다. 그래서 매장에서 본 값을 직접 넣어 견주게 했습니다.`],
  ['기다리라는 답은 얼마나 맞나요?', `지난 기록에 대입하면 ${D.bt.n}번 가운데 ${D.bt.ok}번이 두 달 안에 할인 값까지 내렸습니다. 앞날을 보장하지는 않습니다.`],
  ['어느 마트를 볼 수 있나요?', `${D.marts.map(m => m[1]).join(', ')}입니다. 노브랜드 같은 마트 자체 상품과 온라인 몰은 조사에 없습니다.`],
];
const LD = JSON.stringify({ '@context': 'https://schema.org', '@graph': [{ '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }, { '@type': 'WebApplication', name: '쟁일까, 버틸까', url: SITE, applicationCategory: 'ShoppingApplication', operatingSystem: 'Web', inLanguage: 'ko', isAccessibleForFree: true, description: 'AI가 추천한 물건을 마트 가격 기록과 견줘 지금 사도 될지, 버티면 싸지는지 알려 주는 웹앱', isBasedOn: ['https://www.genrank.com/ko-kr', 'https://www.data.go.kr/data/15083256/fileData.do'] }] });
const top = (up, k = 'how') => `<header><a class="logo" href="${up}index.html"><img src="${up}img/icon.webp" width="96" height="96" alt="">쟁일까, 버틸까</a><a class="from" href="https://www.genrank.com/ko-kr">출처: GenRank.com</a>${help(k, '이 화면')}</header>`;
const nav = (up, on) => `<nav class="nav" aria-label="메뉴"><div>${[['index', '가격표'], ['quiz', '퀴즈'], ['find', '찾기'], ['list', '목록']].map(([k, t]) => `<a href="${up}${k}.html"${k === on ? ' aria-current="page"' : ''}><span>${icon(k)}${k === 'list' ? '<b class="noteN"></b>' : ''}</span>${t}</a>`).join('')}</div></nav>`;
const say = `<div class="msg"><p id="wait" role="status" hidden><i class="dots3" aria-hidden="true"><i></i><i></i><i></i></i>가격 기록을 불러오는 중</p>
<p id="fail" role="alert" hidden>가격 기록을 못 불러왔어요. <button type="button" id="again">다시 불러오기</button></p><p id="old" role="status" hidden></p></div>`;
const martPill = mart => `<button type="button" class="pill" id="mart" aria-haspopup="dialog"><b>${martName(D, mart)}</b>${icon('down')}</button>`;
// 물음표를 눌러야 나오는 설명. 첫 HTML에 들어 있어 검색에서도 읽힌다
const HELP = {
  how: ['이렇게 써요', `<ol><li><b>마트와 물건</b>을 고르세요.</li><li>진열대 <b>가격표에 적힌 값</b>을 누르거나 손잡이로 넣으세요. 1+1이면 그 단추도 눌러 주세요.</li><li>답이 나와요. 바구니에 든 개수만큼 사면 돼요. 비어 있으면 기다리거나 다른 마트로 갈 때예요.</li></ol><p><b>꾹 눌러 버텨 보기</b>를 누르고 있으면 지난 가격 기록에서 시간이 흘러요. 안 사고 버텼다면 싸졌을지 볼 수 있어요.</p><p>처음 보이는 값은 마지막 조사 값이에요. AI가 “가성비”라고 한 물건은 다른 제품과 견줘서도 싼지 함께 알려 줘요.</p><p>목록에 넣어 마트에 가져가세요. 한 번 열면 신호가 약해도 열려요. 휴대폰 메뉴에서 ‘홈 화면에 추가’를 누르면 앱처럼 쓸 수 있어요.</p>`],
  why: ['왜 이렇게 답했나요', '<p id="whyText"></p>'],
  hold: ['버텨 보기', '<p>이 값에 안 사고 버텼다면 어땠을지, 지난 14개월 기록에서 다시 봐요. 누르고 있는 동안 시간이 가고 떼면 멈춰요. 톡 누르면 끝까지 저절로 가요.</p><p>값이 이쯤(4% 안)이던 날부터 반년까지 버텨 보고, 8% 넘게 싸지면 거기서 멈춰요. 가장 최근에 결과가 나온 때를 보여 주고, 안 내린 때도 그대로 보여 줘요. 그런 날이 없으면 더 비싸던 날부터 보고, 횟수는 말하지 않아요.</p><p>큰 답을 정할 때도 이 기록을 함께 봐요.</p><p><b>앞날을 맞히는 것이 아니라 지난 일이에요.</b></p>'],
  weeks: ['AI 말과 가격을 겹쳐 봤어요', `<p>위의 점은 그 주에 이 물건을 말한 AI의 수, 아래 막대는 그때 알려져 있던 마지막 조사 값이에요. 노란 막대는 가장 비쌀 때보다 8% 넘게 쌌던 주예요.</p><p>GenRank가 매주 같은 질문을 AI ${D.ais.length}개에 하고 모은 답에서 물건 이름을 셌어요. 이번 주와 지난주는 두 주 모두 답이 있는 질문과 AI끼리만 견줬어요.</p><p>AI는 제품 이름까지만 말할 때가 많아, 맛과 용량이 다른 상품도 함께 셌어요. 많이 말했다고 좋은 물건이라는 뜻은 아니에요.</p>`],
  moved: ['달라진 AI 말', '<p>지난주와 이번 주에 모두 답이 있는 질문과 AI끼리만 견줘, 물건 이름이 새로 나오거나 빠진 것을 모았어요.</p><p>이름이 나왔는지만 봤어요. 좋아졌다거나 나빠졌다는 뜻은 아니에요.</p>'],
  cal: ['다음 할인 무렵', `<p>지난 할인 날짜에 평균 간격을 더해 어림한 날이에요. <b>정해진 할인 날이 아니에요.</b></p><p>할인이 잦은 물건은 지난 기록에서 ${D.bt.n}번 가운데 ${D.bt.ok}번이 두 달 안에 할인 값까지 내렸어요. 달력에 넣으면 그날 아침 휴대폰이 알려 줘요.</p>`],
  slide: ['가격 넣기', '<p>숫자를 눌러 가격표에 적힌 값을 넣거나 손잡이를 미세요.</p><p>1+1이나 2+1이면 단추를 누르세요. 하나에 얼마인지로 바꿔 답하고, 실제로 내는 돈도 적어요.</p><p>노란 구간까지 내려가면 사도 좋은 값이에요.</p><p>친구와 견주기를 누르면 이 값이 담긴 주소를 보내요. 친구가 자기 마트 값을 넣어 답장하면 두 값이 나란히 보여요.</p>'],
  plan: ['몇 개를 사 둘까', '<p>다음 할인 무렵까지, 길어도 석 달 동안 쓸 만큼만 셌어요. 집에 남은 것은 뺐어요.</p><p>덜 내는 돈은 다섯 마트 가운데 보통 값이 가장 싼 곳과 견준 값이에요.</p><p>소비기한 안에 쓸 수 있는지는 꼭 확인하세요.</p>'],
  worth: ['가성비는 이렇게 따졌어요', `<p>AI가 “가성비”라고 말한 문장을 GenRank 답에서 찾고, 같은 마트에서 파는 <b>다른 회사의 같은 종류</b>와 같은 양의 값을 견줬어요. 가장 싼 것과 10% 안이면 “비슷해요”예요.</p><p>AI가 다른 맛이나 다른 용량을 말했으면 따지지 않아요. 락토프리 우유와 보통 우유처럼 쓰임이 다를 때도 따지지 않아요. 견줄 제품이 하나뿐이면 그렇다고 적고 횟수에는 넣지 않아요.</p><p><b>값만 견준 것이라 AI의 말이 맞다 틀리다는 뜻은 아니에요.</b> 품질은 따지지 않았고, 노브랜드 같은 마트 자체 상품은 조사에 없어요. 견준 제품의 값은 마지막 조사 값이에요.</p>`],
  value: ['체크는 이런 뜻이에요', `<p>AI가 가성비라고 한 물건이 그 마트에서 같은 양으로 따져 가장 싸면 체크, 가장 싼 것과 10% 안이면 “비슷”이에요. 마지막 조사 값으로 봤어요.</p><p>AI가 다른 맛이나 용량을 말한 물건 ${A.other}개, 견줄 제품이 모자란 물건 ${A.few}개는 뺐어요.</p>`],
  three: ['이번 주 한 장', `<p>${D.ais.join(', ')}. 이 AI ${D.ais.length}개에게 "좋은 화장지 추천해 줘" 같은 질문을 하고 받은 답에서 물건 이름을 모았어요. 많이 말한 것부터 종류마다 하나씩 보여 줘요.</p><p><b>지금 사도 좋아요</b>: ${md(D.days.at(-1))} 조사 값이 다섯 마트의 보통 값 가운데보다 8% 넘게 싸요.</p><p><b>버티면 싸질 때가 많아요</b>: 할인이 넉 달에 한 번보다 잦거나, 지난 기록에서 버틴 때의 절반 넘게 더 싸졌어요.</p><p><b>버텨도 잘 안 내려요</b>: 나머지예요. 필요할 때 하나씩 사면 돼요.</p><p>GenRank가 매주 다시 묻고 마트 조사도 약 2주마다 새로 나와서, 이 한 장도 바뀌어요.</p>`],
  wait: ['기다릴 물건', `<p>할인이 넉 달에 한 번보다 잦거나, 지난 기록에서 버틴 때의 절반 넘게 더 싸진 물건이에요. 큰 글씨가 마지막 조사 값, 아래가 되풀이된 할인 값이에요.</p><p>할인이 잦은 물건을 지난 기록에 대입해 보니 ${D.bt.n}번 가운데 <b>${D.bt.ok}번</b>이 두 달 안에 할인 값까지 내렸어요. 날짜가 정해져 있지는 않아요.</p>`],
  same: ['필요할 때 살 물건', '<p>값이 거의 안 변했거나 할인이 드물어요. 필요할 때 하나씩 사면 돼요.</p>'],
  chart: ['가격이 지나온 길', '<p>빨간 점선이 지금 넣은 값이에요. 그 아래 노란 골짜기는 지금보다 쌌던 때예요.</p><p>차트를 손가락으로 훑으면 날짜마다 값이 나와요. 조사는 약 2주에 한 번이에요.</p>'],
  marts: ['마트별 가격', `<p>마트마다 마지막으로 조사한 값이에요. 지금 넣은 값은 여기에 들어 있지 않아요. 누르면 그 마트로 다시 답해요.</p>${lag ? `<p>${lag}</p>` : ''}`],
  alt: ['급할 때 대신 살 것', '<p>같은 종류이면서 같은 양으로 따졌을 때 더 싼 물건이에요. AI가 많이 말한 것부터 보여 줘요.</p>'],
  ai: ['어떤 AI에게 물었나요', `<p>GenRank가 매주 AI ${D.ais.length}개에 같은 질문을 하고 답을 모아요. ${D.ais.join(', ')}예요.</p><p>체크한 AI의 답에 이 이름이 나왔어요. 좋게 말했는지까지는 가르지 않았으니, 질문을 눌러 GenRank에서 답을 직접 보세요.</p>`],
  quiz: ['문제는 이렇게 풀어요', '<p>AI가 말한 물건의 실제 마트 가격으로 만든 다섯 문제예요. 날마다 바뀌고, 같은 날이면 누구에게나 같아요.</p><p>그 뒤 네 번 조사 안에 12% 넘게 싸졌으면 기다린 쪽이, 모두 8% 넘게 비쌌으면 사 둔 쪽이 맞아요.</p>'],
  find: ['찾기', `<p>AI ${D.ais.length}개에 물어서 나온 물건을 마트 가격 기록과 맞춰 봤어요. 구슬 하나가 물건 하나예요.</p><p>AI가 말한 것은 제품 이름까지라, 맛과 용량이 다른 상품도 함께 넣었어요.</p>`],
  depart: ['백화점이 더 싼 물건', '<p>마지막 조사에서 현대백화점 값이 다른 마트보다 모두 10% 넘게 낮았어요. 줄 그은 값은 가장 비싼 마트예요.</p>'],
  half: ['반값까지 내려가는 물건', '<p>따로 떨어진 때에 두 번 넘게 이 값까지 내렸어요. 줄 그은 값은 보통 값이에요.</p>'],
  gap: ['마트만 바꿔도 싼 물건', '<p>마지막 조사 값끼리 견줬어요. 줄 그은 값은 가장 비싼 마트예요.</p>'],
  still: ['값이 그대로인 물건', '<p>지난 14개월 동안 조사한 마트 모두에서 값이 한 번도 안 바뀌었어요. 할인을 기다릴 까닭이 없어요.</p>'],
  list: ['목록 쓰는 법', '<p>마트에서 진열대 가격표를 노란 값과 견줘 보세요. 산 물건은 동그라미를 누르세요.</p><p>목록은 이 휴대폰에만 저장돼요.</p>'],
  onestop: ['한 곳에서 다 살 때', '<p>하나씩 산 값을 더했어요. 목록의 물건이 모두 조사된 마트만 견줘요.</p>'],
  src: ['자료와 한계', `<p><a href="https://www.genrank.com/ko-kr">GenRank.com</a> AI 답: ${day(D.week)} 주 측정, 질문 ${D.nq}개와 답 ${D.na}편. 매주 새로 받아요.</p><p><a href="https://www.data.go.kr/data/15083256/fileData.do">한국소비자원 생필품 가격 정보</a>: ${day(D.days[0])}부터 ${day(D.days.at(-1))}까지 ${D.days.length}번 조사.${lag ? ` ${lag}` : ''}</p><p>조사한 지점들의 가운데 값이라 지점과 날짜에 따라 달라요. 카드 할인과 1+1 행사는 대부분 빠져 있어요. 보통 값은 최근 열 번 조사에서 가장 자주 나온 값이에요. 그보다 8% 넘게 내렸다가 다시 오른 때만 할인으로 세요.</p><p><b>AI를 쓴 곳</b>: 코드와 글은 Claude, 그림은 ChatGPT로 만들었어요. 앱을 쓰는 동안에는 AI를 부르지 않아요. 답은 모두 가격 기록을 계산한 것이에요.</p>`],
};
const SHOW = { hold: 'piggy', weeks: 'lens', moved: 'lens', cal: 'calendar', how: 'tag', worth: 'coins', value: 'lens', three: 'lens', wait: 'coins', same: 'piggy', why: 'tag', slide: 'tag', plan: 'coins', chart: 'lens', marts: 'shelf', alt: 'shelf', ai: 'lens', quiz: 'calendar', find: 'lens', depart: 'shelf', half: 'coins', gap: 'coins', still: 'piggy', list: 'note', onestop: 'shelf', src: 'lens' };
const dialogs = up => `<dialog id="help" aria-labelledby="helpT"><div class="grab"><h2 id="helpT"></h2><button type="button" class="q" data-close aria-label="닫기">${icon('x')}</button></div>${Object.entries(HELP).map(([k, [t, h]]) => `<section data-topic="${k}" data-t="${t}" hidden><img class="hp" src="${up}img/goods/${SHOW[k]}.webp" width="300" height="300" alt="" loading="lazy">${h}</section>`).join('')}</dialog>
<dialog id="pick" aria-labelledby="pickT"><div class="grab"><h2 id="pickT"></h2><button type="button" class="q" data-close aria-label="닫기">${icon('x')}</button></div><div id="pickList"></div></dialog>`;
const foot = (up, on) => `<footer><p>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>, 한국소비자원 ${help('src', '자료와 한계')}</p><p><a href="https://github.com/hosang78/jaengilkka">만든 방법과 코드</a></p></footer></main>${dialogs(up)}${nav(up, on)}
<script type="module" src="${up}app.js?v=${V}"></script></body></html>`;
const shell = (o, attr, body, on, cls = '') => `${head(o)}
<body${cls ? ` class="${cls}"` : ''}><main data-up="${o.up}" data-site="${SITE}" ${attr}>${body}${foot(o.up, on)}`;

function tool(g, mart, o) {
  setBase(o.up);
  const j = g.m[mart], P = j.l, v = verdict(g, mart, P), r = range(j);
  return shell({ ...o, v: skin(v) }, `data-page="price" data-g="${g.id}" data-m="${mart}"`, `
<div class="front"><div class="hero"><div class="w">${top(o.up)}
<div class="picks"><button type="button" class="pill" id="name" aria-haspopup="dialog">${pic(g)}<span><b>${esc(g.n)}</b><small>${esc(g.z)}</small></span>${icon('down')}</button>${martPill(mart)}</div>
<div class="ans"><h1 id="ask">${ask(g)}</h1><p id="say" class="say" aria-live="polite"><span>${word(v)}</span></p><p class="sub"><span id="sub">${brief(v)}</span>${help('why', '이 답')}</p><p class="by" id="by">${proof(D, g)}</p></div>
${stage(g, skin(v), fill(v))}</div></div>
<form class="sheet"><div id="duo"></div><p class="lab"><label for="price" id="lab">${md(j.d)} 조사 값. <b>본 값을 넣으세요</b></label>${help('slide', '가격 밀기')}</p>
<div class="price"><input id="price" inputmode="numeric" autocomplete="off" value="${P.toLocaleString('ko-KR')}"><span>원</span></div>
<p class="deal" role="group" aria-label="행사">${[['1', '낱개'], ['2', '1+1'], ['3', '2+1']].map(([k, n]) => `<button type="button" data-deal="${k}" aria-pressed="${k === '1'}">${n}</button>`).join('')}<output id="one"></output></p>
<div class="rail" style="--z:${zone(g, mart)}%"><input id="slide" type="range" min="${r.min}" max="${r.max}" step="${r.step}" value="${P}" aria-label="가격 밀어서 바꾸기"><p aria-hidden="true"><span id="goal">${goal(j)}</span><span id="usual">보통 ${won(j.u)}</span></p></div>
<div class="acts"><button type="button" class="go hold" id="hold"><i aria-hidden="true"></i><span>꾹 눌러 버텨 보기</span></button><button type="button" class="round" id="mute" data-mute aria-label="소리 끄기">${icon('sound')}</button></div>
<div class="acts two3"><button type="button" class="soft" data-keep>목록에 넣기</button><button type="button" class="soft" id="tell" data-tell>친구와 견주기</button></div></form></div>
${say}<div class="paper"><div class="w cols">${o.extra || ''}<div id="when2" class="wide">${weeksHtml(D, g, mart)}</div><div id="cal"></div><div id="worth" class="wide">${worthHtml(D, g, mart, P).replace('href="value.html"', `href="${o.up}value.html"`)}</div><div id="plan">${plan(g, v, 4, 0)}</div><div id="hist">${histHtml(D, g, mart, P)}</div><div id="alt">${altHtml(D, g, mart, v)}</div><div id="race">${marts(D, g, mart)}</div><div id="ai">${aiHtml(D, g)}</div></div></div>`, 'index');
}
function question(q) {
  setBase('../');
  const mart = D.marts.map(m => m[0]).sort((a, b) => n(b) - n(a))[0], p = sortPicks(D, q, mart), up = '../';
  function n(m) { return sortPicks(D, q, m).all + (m === '이마트' ? .5 : 0); }
  const names = [...new Set(q.i.map(([id]) => D.goods.find(g => g.id === id).ai.line))];
  const title = `${q.t.replace(/[?]$/, '')}: AI가 답한 물건, 지금 살 때일까`;
  const desc = `AI ${q.n}개가 말한 ${names.slice(0, 4).join(', ')}. ${martName(D, mart)} 가격 기록으로 ${Object.keys(CUT).filter(k => p[k].length).map(k => `${CUT[k]} ${p[k].length}개`).join(', ')}로 나눴습니다.`;
  const near = D.qs.filter(x => x.c === q.c && x.s !== q.s).slice(0, 5);
  return shell({ up, title, desc, path: `q/${q.s}.html`, og: `og/q-${q.s}.png`, v: 'need' }, `data-page="question" data-q="${q.s}" data-m="${mart}"`, `
<div class="hero"><div class="w">${top(up, 'find')}<h1 class="big">${esc(q.t)}</h1><p class="sub">AI ${q.n}개가 답한 물건</p><div class="picks">${martPill(mart)}</div></div></div>
${say}<div class="paper"><div class="w"><div id="picks" aria-live="polite">${questionHtml(D, q, mart, (g, m) => `../g/${g.id}.html#m${mi(D, m)}`)}</div>
<section class="sec"><h2>GenRank에서 더 보기</h2><ul class="asks"><li><a href="${Q(q.s)}">AI 답 원문${icon('go')}</a></li><li><a href="${C(q.c)}">같은 분류 순위${icon('go')}</a></li></ul></section>
${near.length ? `<section class="sec"><h2>비슷한 질문</h2><ul class="asks">${near.map(x => `<li><a href="${x.s}.html">${esc(x.t)}${icon('go')}</a></li>`).join('')}</ul></section>` : ''}</div></div>`, 'find');
}
const ogs = [], urls = ['', 'quiz.html', 'find.html'];
const T = tally(D), H = holdAll(D);
const AT = D.goods.filter(g => g.ai?.v).flatMap(g => Object.keys(g.m).map(m => ({ g, m, v: verdict(g, m, g.m[m].l), w: worth(D, g, m, g.m[m].l) }))).filter(x => x.w);
// 첫 화면: AI가 말했고, 지금은 기다리거나 다른 마트로 갈 값이며, 최근 9주 안에 버티니 싸졌던 때가 있는 물건. 여러 AI가 말하고 값이 크게 움직인 것부터
const show1 = D.goods.filter(g => g.ai).flatMap(g => Object.keys(g.m).map(m => { const j = g.m[m], v = verdict(g, m, j.l), h = hold(D, g, m, j.l); return { g, m, v, h, r: h.at?.win ? 1 - j.p[h.at.win] / j.l : 0 }; }))
  .filter(x => x.r && x.v.j.d === D.days.at(-1) && /^(wait|go)$/.test(x.v.kind) && x.v.why !== 'over' && x.h.ok === x.h.n && Date.parse(D.days.at(-1)) - Date.parse(D.days[x.h.at.i]) < 9 * 6048e5);
const { g: first, m: fm } = show1.sort((x, y) => y.g.ai.m.length - x.g.ai.m.length || y.r - x.r)[0]
  || AT.filter(x => x.w.ok && worth(D, x.g, x.m, x.v.j.u)?.lv === 'more')[0] || AT[0] || { g: D.goods.find(g => g.ai), m: Object.keys(D.goods.find(g => g.ai).m)[0] };
setBase('');
const extra = `<section class="sec wide" id="tally"><h2>이번 주 한 장${help('three', '이번 주 한 장')}</h2><p class="two2">${md(D.week)} 주에 AI가 말한 물건 ${T.all}개를 셋으로 나눴어요</p>${sheet(D, (g, m) => `g/${g.id}.html#m${mi(D, m)}`)}<p class="acts"><button type="button" class="soft" data-week>이번 주 한 장 보내기</button></p><ul class="asks">${D.weeks.length > 1 ? `<li><a href="find.html#moved">이번 주에 달라진 AI 말${icon('go')}</a></li>` : ''}<li><a href="value.html">AI가 말한 가성비, 정말일까?${icon('go')}</a></li></ul></section>`;
writeFileSync('site/index.html', tool(first, fm, { up: '', path: '', og: 'og/home.png', extra, title: '쟁일까, 버틸까: AI가 추천한 물건, 지금 이 값에 사도 될까', desc: `AI는 무엇을 살지 말해 주지만 언제 살지는 말해 주지 않아요. 가격표 숫자를 넣으면 사도 좋은지, 버티면 싸지는지, 다른 마트가 싼지 14개월 가격 기록으로 답합니다. AI가 말한 물건 ${T.all}개.` }));
setBase('');
const S = secrets(D), em = '이마트';
writeFileSync('site/quiz.html', shell({ up: '', path: 'quiz.html', og: 'og/quiz.png', v: 'need', title: '오늘의 문제: 그날 그 가격, 사 뒀어야 했을까', desc: '실제 마트 가격 기록으로 만든 다섯 문제가 날마다 바뀝니다. 살 때와 기다릴 때를 가려 보고 친구에게 같은 문제를 보내세요.' }, 'data-page="quiz"', `
<div class="hero"><div class="w">${top('', 'quiz')}<div id="quiz"><h1 class="big">AI가 말한 그 물건, 그날 사 둘까?</h1><p class="sub">날마다 새 문제 다섯 개</p>${stage(first, 'need')}</div></div></div>${say}<div class="paper"><div class="w" id="after"></div></div>`, 'quiz'));
ogs.push({ f: 'quiz', k: 'need', a: '오늘의 문제', b: '그날 그 가격, 사 뒀어야 했을까', c: '날마다 새 문제 다섯 개', i: 'snack' });
const toG = (g, m) => `g/${g.id}.html#m${mi(D, m)}`;
writeFileSync('site/find.html', shell({ up: '', path: 'find.html', og: 'og/find.png', v: 'stock', title: '찾아보기: AI가 말한 물건, 지금 사도 될까', desc: `AI 답에서 나온 물건 ${T.all}개 중 ${md(D.days.at(-1))} 조사 값으로 사도 좋은 것은 ${T.now.length}개입니다. 백화점이 더 싼 물건 ${S.depart.length}개, 14개월 내내 1원도 안 움직인 물건 ${S.still.length}개도 있습니다.` }, `data-page="find" data-m="${em}"`, `
<div class="hero"><div class="w">${top('', 'find')}<h1 class="big">AI가 말한 ${T.all}개 중<br>사도 좋은 건 ${T.now.length}개</h1><p class="sub">${day(D.days.at(-1))} 조사</p><div>${hot(D, toG)}</div></div></div>
${say}<div class="paper"><div class="w"><section class="sec"><label class="seek"><span class="sr">물건 이름</span>${icon('find')}<input id="seek" type="search" placeholder="물건 이름으로 찾기" autocomplete="off"></label><div id="found"></div></section><section class="sec"><a class="ban" href="value.html">${pic({ p: 'coins' })}<span><b>AI가 말한 가성비, 정말일까?</b><small>${A.n}번 견줘 ${A.ok}번 가장 쌌어요</small></span>${icon('go')}</a></section><section class="sec"><h2>AI에게 이렇게 물었더니${help('find', '질문 목록')}</h2><div class="picks">${martPill(em)}</div><p class="key">${Object.entries(CUT).map(([k, n]) => `<span><i class="${k}"></i>${n}</span>`).join('')}</p><p class="when" id="when">${when(D, em)}</p><div id="qs">${questionList(D, em, q => `q/${q.s}.html#m0`)}</div></section><div id="moved">${movedHtml(D, toG)}</div>${rest(D, toG)}${secretHtml(D, toG)}</div></div>`, 'find'));
ogs.push({ f: 'find', k: 'stock', i: 'packet', a: `AI가 말한 ${T.all}개 중`, b: `사도 좋은 건 ${T.now.length}개`, c: '마트 다섯 곳 가격 기록과 맞춰 봤어요' });
writeFileSync('site/list.html', shell({ up: '', path: 'list.html', og: 'og/home.png', v: 'need', title: '장보기 목록: 얼마일 때 살지', desc: '물건마다 얼마일 때 사면 좋은지 적어 두고, 마트에서 가격표와 견줘 보는 목록입니다.' }, 'data-page="list"', `
<div class="hero"><div class="w">${top('', 'list')}<div id="head"><h1 class="big">장보기 목록</h1></div></div></div>${say}<div class="paper"><div class="w"><div id="list"></div><p class="acts"><button type="button" class="soft" id="put" hidden>휴대폰 홈 화면에 두기</button></p></div></div>`, 'list'));
ogs.push({ f: 'home', k: 'stock', i: 'roll', a: 'AI는 뭘 살지만 말해 줘요', b: '지금 이 값에 사도 될까?', c: '버티면 싸질지 14개월 가격 기록으로 봐요' });
for (const g of D.goods) {
  const mart = D.marts.map(m => m[0]).find(k => g.m[k]), j = g.m[mart], v = verdict(g, mart, j.l), name = `${g.n} ${g.z}`.trim(), ps = Object.values(g.m).map(x => x.l), lo = Math.min(...ps), hi = Math.max(...ps), all = `${ps.length > 1 ? `마트 ${ps.length}곳` : martName(D, mart)} ${lo === hi ? won(lo) : `${lo.toLocaleString('ko-KR')}~${won(hi)}`}`;
  writeFileSync(`site/g/${g.id}.html`, tool(g, mart, { up: '../', path: `g/${g.id}.html`, og: `og/g-${g.id}.png`,
    title: `${name}, 지금 사도 될까? ${all}`, desc: `${word(v)}. ${reason(D, g, mart, v)}${g.ai ? ` AI ${g.ai.m.length}개가 말한 물건입니다.` : ''}` }));
  ogs.push({ f: `g-${g.id}`, k: skin(v), n: fill(v) || (v.kind === 'need' ? 1 : 0), a: `${name}, ${martName(D, mart)} ${won(j.l)}`, b: word(v), i: kind(g.c), h: tint(g), c: brief(v) });
  urls.push(`g/${g.id}.html`);
}
for (const q of D.qs) {
  writeFileSync(`site/q/${q.s}.html`, question(q));
  ogs.push({ f: `q-${q.s}`, k: 'need', i: kind(D.goods.find(g => g.id === q.i[0][0]).c), a: 'AI에게 물어본 물건', b: q.t, c: '지금 사도 될까' });
  urls.push(`q/${q.s}.html`);
}
setBase('');
writeFileSync('site/value.html', shell({ up: '', path: 'value.html', og: 'og/value.png', v: 'need', title: `AI가 가성비라고 한 물건, ${A.n}번 견줘 ${A.ok}번 가장 쌌어요`, desc: `ChatGPT, Gemini, Claude 같은 AI가 가성비라고 한 물건 ${A.a.length}개를 같은 양의 값으로 견줬습니다. ${A.near}번은 비슷했고 ${A.more}번은 더 싼 제품이 있었습니다.` }, 'data-page="value"', `
<div class="hero"><div class="w">${top('', 'value')}<h1 class="big">AI가 가성비라고 한 물건,<br>정말 가장 쌀까?</h1><p class="sub">마트마다 ${A.n}번 견줘 ${A.ok}번 가장 쌌어요</p></div></div>
<div class="paper"><div class="w"><section class="sec"><h2>체크한 곳에서 가장 싸요${help('value', '체크')}</h2>${auditList(D, toG)}<p class="rec">비슷한 것 ${A.near}번, 더 싼 제품이 있던 것 ${A.more}번. 지난 14개월에는 ${A.turn}번이 할인에 따라 가장 쌌다가 아니었다가 했어요</p></section></div></div>${say}`, 'find'));
ogs.push({ f: 'value', k: 'wait', i: 'pump', a: 'AI가 말한 가성비, 정말일까', b: `${A.n}번 중 ${A.ok}번 가장 쌌어요`, c: '같은 양의 값으로 견줬어요' });
urls.push('value.html');
setBase(SITE);
writeFileSync('site/404.html', `${head({ up: SITE, title: '없는 주소입니다. 쟁일까, 버틸까', desc: '주소가 바뀌었거나 조사에서 빠진 상품입니다.', path: '404.html', og: 'og/home.png', v: 'wait' })}
<body><main class="hero"><div class="w"><h1 class="big">여기는 빈 진열대예요</h1><p class="sub">주소가 바뀌었거나 조사에서 빠진 물건이에요.</p>${stage({ p: 'shelf' }, 'wait')}<a class="go" href="${SITE}">물건 고르러 가기</a></div></main></body></html>`);
writeFileSync('site/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
// AI 검색이 읽기 쉬운 안내
writeFileSync('site/llms.txt', `# 쟁일까, 버틸까

> AI가 추천한 생필품을 지금 이 값에 사도 되는지, 버티면 싸지는지, 다른 마트가 싼지 답하는 무료 웹앱. 출처: GenRank.com(AI 답), 한국소비자원 생필품 가격 정보.

- AI 답: ${day(D.week)} 주, 질문 ${D.nq}개, 답 ${D.na}편. AI ${D.ais.length}개(${D.ais.join(', ')})
- 가격: ${day(D.days[0])}부터 ${day(D.days.at(-1))}까지 ${D.days.length}번 조사, 상품 ${D.goods.length}개, ${D.marts.map(m => m[1]).join(', ')}
- 실시간 가격이 아니며, 많이 말한 물건이 좋은 물건이라는 뜻도 아닙니다.

## 화면

- [가격표](${SITE}): 가격을 넣으면 답이 나오고, 꾹 누르면 지난 기록에서 버텨 볼 수 있음
- [찾기](${SITE}find.html): AI가 말한 물건 ${T.all}개 가운데 ${md(D.days.at(-1))} 조사 값으로 사도 좋은 것 ${T.now.length}개, 이번 주에 달라진 AI 말
- [가성비](${SITE}value.html): AI가 가성비라고 한 물건을 같은 양의 값으로 ${A.n}번 견줘 ${A.ok}번 가장 쌈
- [퀴즈](${SITE}quiz.html): 그날 그 가격에 샀어야 했는지 맞히는 다섯 문제

## 자주 묻는 말

${FAQ.map(([q, a]) => `- ${q} ${a}`).join('\n')}

## 질문별 페이지

${D.qs.map(q => `- [${q.t}](${SITE}q/${q.s}.html)`).join('\n')}
`);
writeFileSync('site/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${SITE}${u}</loc><lastmod>${D.week > D.days.at(-1) ? D.week : D.days.at(-1)}</lastmod></url>`).join('')}</urlset>\n`);
writeFileSync('site/app.webmanifest', JSON.stringify({ name: '쟁일까, 버틸까', short_name: '쟁일까', description: 'AI가 추천한 물건, 지금 이 값에 사도 될까', lang: 'ko', start_url: './index.html', scope: './', display: 'standalone', background_color: '#FFD84A', theme_color: '#FFD84A',
  icons: [192, 512].map(s => ({ src: `app${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any maskable' })) }));
for (const s of [192, 512]) copyFileSync(`web/img/app${s}.png`, `site/app${s}.png`);
writeFileSync('site/sw.js', readFileSync('web/sw.js', 'utf8').replace('__V__', V).replace('__IMG__', JSON.stringify(['basket_back', 'basket_front', 'icon', ...KIND.map(k => `goods/${k[0]}`)].map(k => `img/${k}.webp`))));
writeFileSync('site/og.json', JSON.stringify(ogs));
console.log('버티기', H);
console.log(`첫 화면 1, 상품 ${D.goods.length}, 질문 ${D.qs.length} 페이지`);
