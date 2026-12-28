// site/data.json 과 web/ 로 정적 페이지를 만든다. 첫 HTML에 답과 목록이 그대로 들어 있어 스크립트 없이도 읽힌다.
//   첫 화면, 오늘의 문제, 찾아보기, 장보기 목록, 할인 스티커 1년 기록, 상품별 g/<번호>.html, 질문별 q/<슬러그>.html, 404, sitemap.xml, robots.txt
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { answer, survey, reasonOf, deals, dealRows, risen, risenRows, ago, feed, says, eul, eun, useDays, holdAll, waits, bars, word, gauge, skin, md, tally, homeSale, homeWait, lights, rowAi, aiHtml, lists, answers, moved, row, audit, auditList, questionList, kinds, verdict, Q, C, esc, day, martName, won, mi, barks, each, apart, gaps, nick, nameTag } from '../web/core.js';
import { ask, martFor } from '../web/ask.js';
import { pic, icon, help, setBase, KIND, PROPS, MORE, art, tint } from '../web/art.js';
const NAME = '덥수야', FULL = '덥수야, 사도 돼?'; // 부르는 말이 곧 이름이다. 덥수룩한 삽살개, 덥석 사기 전에 부르는 개
const SITE = process.env.SITE || 'https://hosang78.github.io/jaengilkka/';
const D = useDays(JSON.parse(readFileSync('site/data.json', 'utf8')));
for (const d of ['site', 'site/g', 'site/q', 'site/img', 'site/img/goods']) mkdirSync(d, { recursive: true });
// 내용이 바뀌면 주소도 바뀌게 해서, 브라우저에 남은 옛 파일과 새 페이지가 섞이지 않게 한다
const FILES = ['dog.js', 'heap.js', 'core.js', 'art.js', 'ask.js', 'call.js', 'app.js', 'bark.mp3', 'style.css', 'body-r.woff2', 'body-b.woff2', 'body-eb.woff2'];
const ver = createHash('sha1'); for (const f of [...FILES.map(f => `web/${f}`), 'site/data.json']) ver.update(readFileSync(f));
const V = ver.digest('hex').slice(0, 8), stamp = t => t.replace(/\b(dog\.js|heap\.js|core\.js|art\.js|ask\.js|call\.js|app\.js|bark\.mp3|style\.css|data\.json|[a-z-]+\.woff2)(?=["'`)])/g, `$1?v=${V}`);
for (const f of FILES) if (/woff2|mp3/.test(f)) copyFileSync(`web/${f}`, `site/${f}`); else writeFileSync(`site/${f}`, stamp(readFileSync(`web/${f}`, 'utf8')));
for (const k of [...KIND.map(k => `goods/${k[0]}`), ...MORE.map(k => `goods/${k}`), ...PROPS.map(k => `goods/${k}`)]) copyFileSync(`web/img/${k}.webp`, `site/img/${k}.webp`);
copyFileSync('web/img/icon.png', 'site/icon.png'); copyFileSync('web/img/torn.svg', 'site/img/torn.svg'); copyFileSync('web/img/dog/tilt.webp', 'site/img/lost.webp'); copyFileSync('web/img/dog/face.webp', 'site/img/face.webp');
// 마트마다 공개가 늦을 수 있다. 다른 마트보다 뒤처진 곳은 언제 값인지 밝힌다
const lag = Object.entries(Object.groupBy(D.marts.map(([k, n]) => [n, D.goods.reduce((a, g) => g.m[k]?.d > a ? g.m[k].d : a, '')]).filter(x => x[1] && x[1] < D.days.at(-1)), x => x[1]))
  .map(([d, a]) => `${a.map(x => x[0]).join(', ')}: ${day(d)} 조사까지 나왔어요.`).join(' ');
const A = audit(D);
// 할인 스티커: 지난 1년 동안 AI가 추천한 물건에 붙은 때를 모두 센 것과, 마지막 조사에 붙어 있던 것
const N = n => n.toLocaleString('ko-KR'), rate = ([n, k]) => Math.round(k / Math.max(n, 1) * 100), R0 = D.deal, OFF = deals(D), NO = R0.same + R0.up, HIT = OFF.filter(x => x.t === 'real'), OFFM = R0.m.map(m => martName(D, m)).join(', '), OFFD = OFF[0]?.v.j.d || '', span = R0.days.length ? `${day(R0.days[0][0]).replace(/ \d+일$/, '')}부터 ${day(R0.days.at(-1)[0]).replace(/ \d+일$/, '')}까지` : '';
// 할인 중인데 오른 물건: 그때도 지금도 조사에 할인이라고 적혀 있는데 값은 오른 것
const UP = risen(D), whole = g => `${g.n} ${g.z}`.trim(), topic1 = g => `${g.n}${g.z ? `(${g.z})` : ''}${eun(g.n).slice(-1)}`, UP0 = UP[0] && { g: UP[0].g, n: whole(UP[0].g), when: ago(UP[0].A.y.n), was: UP[0].A.y.p, now: UP[0].v.P };
const dull = a => { const x = a.filter(y => /same|up/.test(y.t)).length; return x ? `나머지 ${x}개는 평소 값${a.some(y => y.t === 'up') ? '이거나 더 비싸요' : '이에요'}` : '모두 평소보다 싸요'; };
// 지난 주마다 새로 추천된 물건이 몇 개였나. 매주 다시 볼 것이 있는지를 기록으로 말한다
const NEWS = D.moved.each, weekly = NEWS.length > 3 ? `지난 ${NEWS.length}주에는 매주 ${[...new Set([Math.min(...NEWS), Math.max(...NEWS)])].join('~')}개였어요.` : '';

// 주소에 마트나 친구 값이 적혀 있으면, 자료가 올 때까지 이 페이지의 기본 답을 가려 둔다. 다른 마트의 답이 잠깐 보이지 않게
const TOKEN = `:root{--yel:#FFD84A;/* 살 때 */--sky:#A9D6FF;/* 기다릴 때 */--mint:#BDEBD3;/* 필요한 만큼 */--ink:#1B2440;/* 글자 */--red:#D3342B;/* 아끼는 돈 */--edge:22px;/* 양끝 여백 */--tap:44px;/* 가장 작은 단추 */--say:46px;/* 답 */}`;
const WIDE1 = `
/* 낮은 휴대폰: 덥수와 글을 나란히 */#stage{display:grid;grid-template-columns:minmax(0,1.16fr) minmax(0,1fr);align-items:center}
/* 키 큰 휴대폰: 덥수를 가운데 크게 */@media(min-height:760px){#stage{display:block;text-align:center}}
/* 컴퓨터: 왼쪽에 부르기, 오른쪽에 덥수 */@media(min-width:900px){.hero{display:grid;grid-template-columns:1.1fr 1fr;padding:0 max(40px,50vw - 560px)}}`;
const BUSY = 'if(location.hash){const r=document.documentElement;r.dataset.busy=1;setTimeout(()=>delete r.dataset.busy,9e3)}';
/** 화면마다 다른 제목과 설명. 새 자료에 이름까지 같은 물건이 들어와 겹치면 주소를 덧붙인다 */
const USED = new Set(), only = (k, t, path) => { const s = USED.has(k + t) ? `${t} (${path})` : t; USED.add(k + s); return esc(s); };
const head = ({ up, goods, title, desc, path, og, v, ot = title, od = desc }) => `<!doctype html>
<html lang="ko" data-v="${v}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,interactive-widget=resizes-content">
<title>${only('제목', title, path)}</title><meta name="description" content="${only('설명', desc, path)}"><link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${only('공유 제목', ot, path)}"><meta property="og:description" content="${only('공유 글', od, path)}"><meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${'#FFFFFF'}"><link rel="icon" href="${up}icon.png"><link rel="apple-touch-icon" href="${up}icon.png"><link rel="preload" href="${up}body-eb.woff2?v=${V}" as="font" type="font/woff2" crossorigin><link rel="manifest" href="${up}app.webmanifest"><style>${TOKEN}${path ? '' : WIDE1}</style><link rel="stylesheet" href="${up}style.css?v=${V}">
<script>/* 화면 넘김 효과를 못 쓰면 효과만 건너뛴다 */for(const k of["pageswap","pagereveal"])addEventListener(k,e=>{const v=e.viewTransition;v&&[v.ready,v.finished,v.updateCallbackDone].forEach(p=>p.catch(()=>{}))});${goods ? BUSY : ''}</script>${goods ? `<link rel="preload" href="${up}data.json?v=${V}" as="fetch" crossorigin>` : ''}</head>`;
const FAQ = [
  [`‘${FULL}’는 무엇을 알려 주나요?`, 'AI에게 물으면 나오는 생필품을 지금 이 값에 사도 되는지, 기다릴지, 다른 마트가 싼지 알려 줍니다. 마트 가격표에 적힌 값을 넣으면 14개월 가격 기록과 비교해 답합니다.'],
  ['덥수를 부르면 어떻게 답하나요?', '“덥수야, 신라면 사도 돼?”처럼 말하거나 적으면 삽살개 덥수가 달려와, 사도 되면 한 번 짖고 아직이면 두 번 짖습니다. 다른 마트가 더 싸도 두 번 짖습니다. 본 값, 1+1, 마트 이름을 함께 말해도 알아듣습니다. 말소리는 브라우저의 받아쓰기가 글자로 바꾸고, 앱은 저장하지 않습니다.'],
  ...(R0.n ? [['할인 스티커가 붙어 있으면 정말 싼가요?', `열에 ${['영', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'][Math.round(NO / Math.max(R0.n, 1) * 10)]}은 아니었습니다. ${span} ${OFFM} 조사에서 AI가 추천한 물건에 할인 스티커가 붙은 때는 ${N(R0.n)}번이고, 그중 ${N(NO)}번은 평소 값 그대로이거나 더 비쌌습니다. 8% 넘게 쌌던 때는 ${N(R0.real)}번입니다. 오래 붙은 스티커일수록 그랬습니다. 처음 보인 조사에서는 ${rate(R0.age[0])}%가 정말 쌌지만, 석 달 넘게 붙어 있던 스티커는 ${rate(R0.age.at(-1))}%뿐입니다. 스티커만 봐서는 언제 붙었는지 알 수 없습니다. 덥수는 그 마트의 기록을 보고 진짜면 한 번, 아니면 두 번 짖습니다.`]] : []),
  ...(UP0 ? [['할인 중인데 값이 오른 물건도 있나요?', `있습니다. ${md(OFFD)} 조사에서 할인 스티커가 붙어 있던 AI 추천 물건 ${OFF.length}개 중 ${UP.length}개입니다. ${topic1(UP0.g)} ${UP0.when}에도 할인 중이었고 그때 값은 ${won(UP0.was)}인데, 지금은 할인해서 ${won(UP0.now)}입니다. 덥수가 스티커를 한 장씩 뜯으면 그 전 조사 때의 할인 값이 차례로 나옵니다.`]] : []),
  ['언제 다시 열면 되나요?', `첫 화면의 세 칸에 적혀 있습니다. 할인 스티커와 싼 것은 새 마트 값이 나오는 2주마다, AI 새 추천은 매주 바뀝니다. “아직”이라고 답한 물건은 싸진 뒤에 다시 열면 덥수가 물고 있습니다.${weekly ? ` AI 새 추천은 ${weekly.replace('였어요', '였습니다')}` : ''}`],
  ['기다리라고 한 물건이 싸지면 어떻게 아나요?', '새 값이 나온 뒤 앱을 다시 열면 덥수가 “찾던 도브, 싸졌어요!”라며 그 물건을 물고 있습니다. 물건은 그 휴대폰에만 적어 두고 알림은 보내지 않습니다.'],
  ['AI 답은 어디에서 가져오나요?', `GenRank.com이 매주 AI ${D.ais.length}개에 같은 질문을 하고 모은 답입니다. 질문 ${D.nq}개, 답 ${D.na}편을 읽어 물건 이름이 나온 것만 셉니다.`],
  ['가격은 실시간인가요?', `아닙니다. 한국소비자원이 약 2주마다 조사해 공개하는 값이고, 가장 새 조사는 ${day(D.days.at(-1))}입니다. 그래서 매장에서 본 값을 직접 넣어 비교하게 했습니다.`],
  ['기다리라는 답은 얼마나 맞나요?', `지난 기록에 대입하면 ${D.bt.n}번 가운데 ${D.bt.ok}번이 두 달 안에 할인 값까지 내렸습니다. 앞날을 보장하지는 않습니다.`],
  ['어느 마트를 볼 수 있나요?', `${D.marts.map(m => m[1]).join(', ')}입니다. 노브랜드 같은 마트 자체 상품과 온라인 몰은 조사에 없습니다.`],
];
const LDQ = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const LD = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: FULL, alternateName: NAME, url: SITE, applicationCategory: 'ShoppingApplication', operatingSystem: 'Web', inLanguage: 'ko', isAccessibleForFree: true, description: '할인 스티커를 뜯으면 1년 전 할인 값이 나오고, AI에게 물으면 나오는 물건을 지금 사도 될지 짖어서 알려 주는 웹앱', isBasedOn: ['https://www.genrank.com/ko-kr', 'https://www.data.go.kr/data/15083256/fileData.do'] });
const from = `<a class="from" href="${C('products')}" title="GenRank 제품 분류">출처 GenRank.com</a>`;
const top = (up, k, t) => `<header>${t ? `<a class="back" href="${up}index.html" aria-label="처음으로">${icon('back')}</a><h1>${t}</h1>` : from}${help(k, '이 화면')}</header>`;
/** 이름표. 첫 화면에서는 제목이 이름이고, 다른 화면에서는 바닥줄에 붙인다. 친구가 보낸 화면에서는 위에도 보인다 */
const mark = (up, c = '') => `<a class="mark${c}" href="${up}index.html" aria-label="${FULL} 처음으로">${NAME}<i>, 사도 돼?</i></a>`;
const nav = (up, on) => `<nav class="nav" aria-label="메뉴"><div>${[['index', '처음'], ['find', '찾기'], ['list', '내 목록'], ['quiz', '퀴즈']].map(([k, t]) => `<a href="${up}${k}.html"${k === on ? ' aria-current="page"' : ''}><span>${icon(k)}${k === 'list' ? '<b class="noteN"></b>' : ''}</span>${t}</a>`).join('')}</div></nav>`;
const say = `<div class="msg"><p id="wait" role="status" hidden>가격 기록을 불러오는 중</p><p id="fail" role="alert" data-lost hidden>가격 기록을 못 불러왔어요. <button type="button" id="again">다시 불러오기</button></p><p id="old" role="status" hidden></p></div>`;
const seek = `<label class="seek">${icon('find')}<span class="sr">물건 이름</span><input id="seek" type="search" enterkeyhint="go" placeholder="물건 이름을 적어 보세요" autocomplete="off"></label>`;
// 물음표를 눌러야 나오는 설명. 첫 HTML에 들어 있어 검색에서도 읽힌다
const HELP = {
  home: ['이렇게 써요', `<p>1. “덥수야, 신라면 사도 돼?” 하고 부르거나, 이름을 적으세요.</p><p>2. 한 번 짖으면 사도 돼요, 두 번 짖으면 아직이에요. 다른 마트가 더 싸도 두 번 짖어요.</p><p>3. “신라면 4,380원인데”, “도브 1+1에”, “투게더 할인해서 8,000원인데”처럼 본 값과 행사까지 말하면 그 값으로 답해요.</p><p>말소리는 휴대폰의 받아쓰기가 글자로 바꿔요. 그동안 소리가 브라우저 회사(크롬은 구글)로 갈 수 있어요. 덥수는 글자만 보고, 어디에도 저장하지 않아요.</p><h3>제목 아래 세 칸</h3>${OFF.length ? `<p><b>할인 스티커</b>: ${OFFM}의 ${md(OFFD)} 조사에 “할인”이라고 적힌 물건이에요. 평소 값보다 8% 넘게 싸면 “진짜 할인이에요” 하고 한 번 짖어요. 평소 값 그대로면 스티커를 뜯어요. 한 장 뜯을 때마다 그 전 조사에서도 할인이던 때의 값이 나오고, 할인이 끊긴 때에서 멈춰요. 할인을 꾸준히 적는 마트가 여기뿐이라 이곳만 봐요. 1+1을 할인이라고 적은 것일 수 있는 값은 뺐어요.</p>` : ''}<p><b>싼 것</b>: 두 주마다 나오는 새 마트 값에서 평소보다 싼 물건이에요.</p><p><b>AI 새 추천</b>: 지난주 답에는 없다가 이번 주 답에 나온 물건이에요. 두 주 모두 답이 있는 질문끼리만 비교했어요. ${weekly}</p><p>양옆 화살표를 누르거나 옆으로 밀면 다음 물건이 나와요. 여기서 고른 것이 아래 “다시 털어!”에도 이어져요.</p><p>“아직”이라고 답한 물건은 이 휴대폰에만 적어 둬요. 알림은 보내지 않아요. 싸진 뒤 다시 열면 덥수가 물고 있어요.</p><h3>아래 물건들</h3><p>GenRank가 매주 AI ${D.ais.length}곳(${D.ais.join(', ')})에 “좋은 화장지 추천해 줘” 같은 질문을 해요. 그 답에 이름이 나온 물건만 모아 마트 가격 기록과 맞춰 봤어요. “AI ${D.ais.length}곳이 추천”은 추천해 달라는 질문의 답에 이름이 나왔다는 뜻이고, 품질이나 판매 순위는 아니에요.</p><p><b>평소보다 싼 것</b>: ${md(D.days.at(-1))} 값이 평소보다 8% 넘게 싸요. 평소 값은 최근 열 번 조사에서 가장 자주 나온 값이에요.</p><p><b>기다리면 싸지는 것</b>: 할인이 넉 달에 한 번보다 잦아요. 지난 기록에서 이런 물건은 ${D.bt.n}번 중 ${D.bt.ok}번이 두 달 안에 할인 값까지 내렸어요. 앞날은 다를 수 있어요.</p>`],
  find: ['찾기', `<p>종류를 누르거나 이름을 적으면 물건이 나와요.</p><p>AI에게 한 질문은 GenRank가 매주 AI ${D.ais.length}곳에 하는 질문이에요. 새로 나온 것과 빠진 것은 지난주와 이번 주에 모두 답이 있는 질문끼리만 비교했어요.</p>`],
  deal: ['할인 스티커', `<p>한국소비자원의 마트 가격 조사에는 지점마다 “할인”인지가 적혀 있어요. 꾸준히 적는 곳은 ${OFFM}뿐이라 그곳만 셌고, 지점 절반 넘게 할인이라고 적은 때를 스티커가 붙은 것으로 봤어요.</p><p>평소 값은 그날까지 최근 열 번 조사에서 가장 자주 나온 값이에요. 그보다 8% 넘게 싸면 정말 쌌던 때, 2% 안이면 평소 값 그대로예요.</p><p>할인 중인데 오른 물건은 마지막 조사까지 끊이지 않고 할인이었고, 1년 전 할인 값보다 2% 넘게 오른 것이에요. 할인이 이어진 지 1년이 안 됐으면 처음 붙은 때와 비교했어요.</p><p>같은 값에 1+1이라고 적은 지점이 있던 때는 1+1을 할인이라고 적은 것일 수 있어 뺐어요. 여러 개를 사야 할인인지는 조사에 없어요.</p><p>유통기한은 스티커가 처음 보인 조사부터 지난 날로 나눴어요. 첫 조사부터 붙어 있어 언제 붙었는지 모르는 것은 석 달이 넘은 뒤에만 셌어요.</p>`],
  value: ['가장 싼 곳', `<p>AI가 “가성비”라고 한 물건이 그 마트에서 같은 양으로 따져 가장 싸면 체크, 가장 싼 것과 10% 안이면 “비슷”이에요. 마지막 조사 값으로 봤어요.</p><p>값만 비교한 것이라 AI의 말이 맞다 틀리다는 뜻은 아니에요. AI가 다른 맛이나 용량을 말한 물건 ${A.other}개, 비교할 제품이 모자란 물건 ${A.few}개는 뺐어요.</p>`],
  quiz: ['퀴즈', '<p>실제 마트 가격으로 만든 다섯 문제예요. 날마다 바뀌고, 같은 날이면 누구에게나 같아요.</p><p>그 뒤 네 번 조사 안에 12% 넘게 싸졌으면 기다린 쪽이, 모두 8% 넘게 비쌌으면 사 둔 쪽이 맞아요.</p>'],
  list: ['내 목록', '<p>마트 가격표를 노란 값과 비교해 보세요. 산 물건은 동그라미를 누르세요. 목록은 이 휴대폰에만 저장돼요.</p>'],
  src: ['자료와 한계', `<p><a href="https://www.genrank.com/ko-kr">GenRank.com</a> AI 답: ${day(D.week)} 주, 질문 ${D.nq}개와 답 ${D.na}편.</p><p><a href="https://www.data.go.kr/data/15083256/fileData.do">한국소비자원 생필품 가격 정보</a>: ${day(D.days[0])}부터 ${day(D.days.at(-1))}까지 ${D.days.length}번 조사.${lag ? ` ${lag}` : ''}</p><p>조사한 지점들의 가운데 값이라 지점과 날짜에 따라 달라요. 카드 할인과 1+1 행사는 대부분 빠져 있고, 할인 표시는 ${OFFM}만 꾸준히 적혀 있어요. 평소 값은 최근 열 번 조사에서 가장 자주 나온 값이에요. 그보다 8% 넘게 내렸다가 다시 오른 때만 할인으로 세요.</p><p><b>AI를 쓴 곳</b>: 코드와 글은 Claude, 그림은 ChatGPT로 만들었어요. 짖는 소리는 진짜 개 소리예요(UnderlinedDesigns, CC0). 앱을 쓰는 동안에는 AI를 부르지 않아요. 답은 모두 가격 기록을 계산한 것이에요.</p>`],
};
const dialogs = `<dialog id="help" aria-labelledby="helpT"><div class="grab"><h2 id="helpT"></h2><button type="button" class="q" data-close aria-label="닫기">${icon('x')}</button></div>${Object.entries(HELP).map(([k, [t, h]]) => `<section data-topic="${k}" data-t="${t}" hidden>${h}</section>`).join('')}</dialog>
<dialog id="pick" aria-labelledby="pickT"><div class="grab"><h2 id="pickT"></h2><button type="button" class="q" data-close aria-label="닫기">${icon('x')}</button></div><div id="pickList"></div></dialog>`;
const foot = (up, on, g) => `<footer><p>${on === 'index' ? '' : mark(up)}출처 <a id="gq" href="${g?.ai ? Q(g.ai.q[0][0]) : C('products')}">GenRank.com${g?.ai ? ' 답 보기' : ''}</a>, 한국소비자원 ${help('src', '자료와 한계')}</p><p><a href="https://github.com/hosang78/jaengilkka">만든 방법과 코드</a></p></footer></main>${g ? dialogs.replace('<div id="pickList">', `<div id="pickList">${o1(g)}`) : dialogs}${on ? nav(up, on) : ''}
<script type="module" src="${up}app.js?v=${V}"></script></body></html>`;
const shell = (o, attr, body, on) => `${head(o)}
<body><main data-up="${o.up}" data-site="${SITE}" ${attr}>${body}${foot(o.up, on, o.g)}`;
// 물건 화면의 AI 추천은 누르기 전에도 첫 HTML에 들어 있다
const o1 = g => { const m = D.marts.map(x => x[0]).find(k => g.m[k]); return aiHtml(D, g, m, g.m[m].l); };

function tool(g, mart, o) {
  setBase(o.up);
  const a = survey(g, mart), { v } = a, j = g.m[mart];
  return shell({ ...o, g, goods: true, v: a.k }, `data-page="price" data-g="${g.id}" data-m="${mart}"`, `
<header class="it"><a class="back" href="${o.up}index.html" aria-label="처음으로">${icon('back')}</a><h1 id="name">${esc(g.n)} <small>${esc(g.z)}</small></h1><button type="button" id="keep" aria-pressed="false">목록에 담기</button>${mark(o.up, ' hd')}</header>${say}
<div id="duo"></div>
<section class="ans" id="ans" data-k="${a.k}"><div class="stg"><i id="dog" data-act="${a.act === 'tear' ? 'hold' : a.act}" aria-hidden="true"></i></div><button type="button" id="aiN"${g.ai ? '' : ' hidden'}>${a.lead}</button><p id="say" aria-live="polite"${a.w.length > 6 ? ' class="long"' : ''}>${a.w}</p><p id="sub">${esc(a.s).replace('\n', '<br>')}</p><div id="gauge">${gauge(g, v)}</div>
<div class="bt"><button type="button" id="price"><span id="lab"><b>${mart}</b>${md(j.d)} ${a.deal ? '할인 값' : '값'}</span><span id="val"><b>${won(v.P)}</b>눌러서 고치기</span></button>
<p class="lks"><button type="button" class="lnk" id="other">다른 마트 값</button><button type="button" class="lnk" id="ask">친구에게 묻기</button><a class="lnk" id="cal" target="_blank" rel="noopener" hidden>달력에 적기</a></p></div></section>`, '');
}
const byId = q => q.i.map(([id]) => D.goods.find(g => g.id === id)).filter(g => g?.ai);
function question(q) {
  const up = '../'; setBase(up);
  const gs = byId(q), t = tally(D, gs), names = [...new Set(gs.map(g => g.ai.line))];
  return shell({ up, title: `${q.t.replace(/[?]$/, '')}: AI가 답한 물건, 지금 살 때일까`, desc: `“${q.t}”에 AI ${q.n}곳이 답한 ${names.slice(0, 4).join(', ')}. 마트 가격 기록으로 평소보다 싼 것 ${t.now.length}개, 기다리면 싸질 것 ${t.wait.length}개를 골랐습니다.`, path: `q/${q.s}.html`, og: `og/q-${q.s}.jpg`, v: 'need' }, `data-page="question"`, `
${top(up, 'home', 'AI에게 물었더니')}${say}<section class="sec"><p class="qt">“${esc(q.t)}”</p>${answers(D, gs, (g, m) => `../g/${g.id}.html#m${mi(D, m)}`)}
<ul class="rows pl"><li><a href="${Q(q.s)}"><span><b>GenRank에서 답 보기</b></span>${icon('go')}</a></li><li><a href="${C(q.c)}"><span><b>같은 분류 순위</b></span>${icon('go')}</a></li></ul></section>`, 'find');
}
const ogs = [], urls = ['', 'quiz.html', 'find.html'];
const T = tally(D), H = holdAll(D);
const toG = (g, m) => `g/${g.id}.html#m${mi(D, m)}`, first = T.now[0] || T.wait[0] || T.same[0];
setBase('');
const month = d => `${+d.slice(5, 7)}월 ${+d.slice(8) < 11 ? '초' : +d.slice(8) < 21 ? '중순' : '말'}`;
const NEXT = new Date(Date.parse(D.days.at(-1)) + 26 * 864e5).toISOString().slice(0, 10); // 가격 조사는 두 주에 한 번이고, 한두 주 뒤에 공개된다
const again1 = `새 값은 ${month(NEXT)}쯤 나와요. 다시 열면, 찾던 물건 중 싸진 것을 물고 있을게요`;
// ===== 첫 화면의 세 칸. 무엇을 묻는지, 언제 바뀌는지를 단추에 적는다. 할인 스티커가 하나도 없으면 싸지는 것이 셋째 칸이 된다 =====
const FEED = feed(D), TABS = [['deal', '2주마다 새로', `할인 스티커 ${FEED.deal.length}개`], ['now', `마트 ${D.marts.length}곳에서`, `싼 것 ${FEED.now.length}개`], ['new', '매주 바뀌는', `AI 새 추천 ${FEED.new.length}개`], ['wait', '기다리면', `싸지는 것 ${FEED.wait.length}개`]].filter(([k]) => FEED[k].length).slice(0, 3), HOT = TABS[0][0], X0 = FEED[HOT][0], to0 = `g/${X0.g}.html#m${X0.m}`;
// 덥수의 더미: 쏟아지는 물건과, 첫 화면에서 고른 칸마다 날짜별로 남는 것
const LIT = lights(D, JSON.parse(readFileSync('.cache/past.json', 'utf8'))), ROW = D.goods.filter(g => g.ai), ALL = [...ROW], face = g => `${art(g)}:${tint(g)}`;
/** 더미에서의 번호. 지난주들에만 새로 나왔던 물건은 뒤에 붙인다. 157개를 쏟을 때는 쓰지 않는다 */
const seat = id => { let i = ALL.findIndex(g => g.id === id); if (i < 0) i = ALL.push(D.goods.find(g => g.id === id)) - 1; return i; };
const WAITS = waits(D), low = (x, d) => { const p = x.v.j.p[D.days.indexOf(d)]; return p && p <= x.v.j.t * 1.04; }; // 그날 할인 값이던 것
const asOf = `AI 답 ${md(D.week)} 주, 마트 값 ${md(D.days.at(-1))}.`, mine = `AI가 추천한 ${ROW.length}개 중`, SETS = {
  deal: { t: 1, p: OFF.map(x => seat(x.g.id)), a: [`할인 스티커 ${OFF.length}개 중`, '진짜 할인은', HIT.length * 2 <= OFF.length ? '뿐' : ''], b: ['', '엔', ''], c: '그때는 몇 개였을까?', e: OFFD && md(OFFD), f: [`석 달 넘게 붙은 스티커는 ${N(R0.age.at(-1)[0])}번 중 ${N(R0.age.at(-1)[1])}번만 진짜였어요`, `평소보다 8% 넘게 싼 것만 남겼어요. ${dull(OFF)}.`, `AI 답 ${md(D.week)} 주, ${OFFM} 값 ${OFFD && md(OFFD)}.`], d: OFF.length ? R0.days.slice(-15).map(([d, a, of]) => [d, md(d), a.map(seat), null, `할인 스티커 ${of.length}개 중`]) : [] },
  now: { a: [mine, '지금 싼 건', LIT.at(-1)[1].length <= ROW.length / 10 ? '뿐' : ''], b: [mine, '엔', ''], c: '그때는 몇 개였을까?', e: '지금', f: [again1, '평소보다 8% 넘게 싼 것만 남겼어요.', asOf], d: LIT.map(([d, a]) => [d, md(d), a.map(seat)]) },
  new: { a: [mine, '이번 주 새 추천은', ''], b: ['AI가 새로 추천한 건', ' 주에', ''], c: '그때는 몇 개였을까?', e: '이번 주', f: ['AI의 새 추천은 매주 바뀌어요', '지난주 답에는 없다가 이번 주 답에 나온 물건만 남겼어요.', asOf], d: D.moved.new.length ? [...D.moved.weeks, [D.week, D.moved.new.map(x => x[0])]].map(([d, a]) => [d, md(d), a.map(seat)]) : [] },
  wait: { a: [mine, '기다리면 싸지는 건', ''], b: [`기다리면 싸지는 ${WAITS.length}개 중`, '엔', ' 할인'], c: '그때는 몇 개가 할인했을까?', e: '지금', f: [again1, `자주 할인하는데 지금은 아닌 것만 남겼어요. 이런 물건은 지난 기록 ${D.bt.n}번 중 ${D.bt.ok}번이 두 달 안에 할인 값까지 내렸어요.`, asOf], d: WAITS.length ? LIT.map(([d], i) => i < LIT.length - 1 ? [d, md(d), WAITS.filter(x => low(x, d)).map(x => seat(x.g.id))] : [d, md(d), WAITS.map(x => seat(x.g.id)), 0]) : [] },
};
for (const k of Object.keys(SETS)) if (k !== 'now' && (!SETS[k].d.length || !TABS.some(x => x[0] === k))) delete SETS[k]; // 첫 화면에 칸이 있는 것만
const CELL = [...new Set(ALL.map(face))]; writeFileSync('.cache/heap.json', JSON.stringify(CELL));
const PILE = JSON.stringify({ k: CELL.map(c => c.split(':').map((x, i) => i ? +x : x)), g: ALL.map(g => [g.id, CELL.indexOf(face(g))]), n: ROW.length, s: SETS });
const tabs = `<div class="tabs" id="tabs" role="group" aria-label="덥수가 물어 올 것">${TABS.map(([k, a, b]) => `<button type="button" data-tab="${k}" aria-pressed="${k === HOT}"><small>${a}</small><b>${b}</b></button>`).join('')}</div>`;
const stage = `${tabs}<a id="got" href="${to0}" tabindex="-1" aria-hidden="true"><span id="run"><i id="dog" data-act="${HOT === 'wait' ? 'wait' : 'fetch'}" aria-hidden="true"></i></span></a><div id="tell" aria-live="polite"><p id="says"${/할인 중/.test(X0.b) ? ' class="two"' : ''}>${X0.b}</p><a id="what" href="${to0}">${nameTag(X0.n, icon('go'))}<strong>${won(X0.p)}<em>${esc(X0.e)}</em></strong></a><p class="gm"><span id="whatS">${esc(X0.s)}</span><a class="gr" id="gotQ"${X0.a ? ` href="${Q(X0.q[0])}" title="GenRank 질문: ${esc(X0.q[1])}"` : ' hidden'}>${X0.a}</a></p><p class="ord" id="turn"${FEED[HOT].length > 1 ? '' : ' hidden'}><button type="button" id="prev" aria-label="앞 물건">${icon('go')}</button><b id="nth">1/${FEED[HOT].length}</b><button type="button" id="more" aria-label="다음 물건">${icon('go')}</button></p></div>`;
// ===== 덥수 부르기 =====
/** 말해 볼 보기. 그 말로 정말 그 물건을 알아듣고, 하려는 답이 나오는 것만 쓴다 */
const brief = g => [g.ai.line, g.n.split(' ').slice(1).join(' '), g.n.split(' ').slice(0, 2).join(' '), g.n].find(t => t && t.length < 9 && ask(D, t).pick?.id === g.id), sure = (t, n, w) => { const a = ask(D, t), g = a.pick, m = g && martFor(g, a.mart, null, a.price), v = g && verdict(g, m, each({ p: a.price || g.m[m].l, k: a.k }), a.k); return v && barks(v) === n && (!w || word(v) === w); };
const fame = (a, b) => b.g.ai.m.length - a.g.ai.m.length || b.g.ai.a - a.g.ai.a, firstOf = (a, f) => { for (const x of a) { const t = f(x); if (t) return t; } return null; };
const said1 = new Set(), plain = n => x => { const w = brief(x.g), t = `${w} 사도 돼?`; return w && !said1.has(w) && sure(t, n) && said1.add(w) && t; };
const told = t => { const a = ask(D, t), m = a.pick && martFor(a.pick, a.mart, null, a.price); return a.pick && { g: a.pick, v: verdict(a.pick, m, each({ p: a.price || a.pick.m[m].l, k: a.k }), a.k) }; };
/** 같은 가격표인데 낱개면 아직이고 1+1이면 살 때인 물건들. [마트, 이름, 값, 낱개일 때의 색과 답, 1+1일 때의 색과 답]. 앱을 열 때마다 하나씩 넘긴다 */
const swung = x => {
  const n = brief(x.g); if (!n || /[\d%]/.test(n)) return [];
  for (const [m, j] of Object.entries(x.g.m)) { const [a, b] = ['', ' 1+1'].map(k => told(`${m}에서 ${n} ${j.u}원${k}인데 사도 돼?`)); if (a?.g === x.g && b?.g === x.g && barks(a.v) === 2 && barks(b.v) === 1) return [[m, n, j.u, skin(a.v), word(a.v), skin(b.v), word(b.v)]]; }
  return [];
};
const swings = (() => { // 까닭이 다른 것끼리 번갈아 나오게 섞는다
  const seen = new Set(), all = [...[...T.now].sort(fame), ...[...T.same, ...T.wait].sort(fame)].flatMap(swung).filter(x => !seen.has(x[1]) && seen.add(x[1])), pile = Object.values(Object.groupBy(all, x => (/싸요$/.test(x[4]) ? '싸요' : x[4]))), out = [];
  while (out.length < Math.min(30, all.length)) for (const p of pile) if (p.length) out.push(p.shift());
  return out;
})();
const line2 = ([m, n, p], k = '') => `${m}에서 ${n} ${won(p)}${k}인데 사도 돼?`, PAIR = swings[0] && [line2(swings[0]), line2(swings[0], ' 1+1')]; if (PAIR) said1.add(swings[0][1]);
const EX = [
  firstOf(FEED.deal.map(x => OFF.find(o => o.g.id === x.g)), x => { const w = brief(x.g), t = `${w} 할인해서 ${won(x.v.P)}인데 사도 돼?`, a = w && ask(D, t); return a?.pick === x.g && a.deal && a.price === x.v.P && martFor(x.g, null, null, a.price, true) === x.m && x.A.n === 2 && said1.add(w) && t; }),
  firstOf([...T.wait].sort(fame), x => { const w = brief(x.g), t = `${x.m}에서 ${w} 사도 돼?`; return w && sure(t, 2, '기다리세요') && said1.add(w) && t; }), firstOf([...T.now].sort(fame), plain(1)),
  PAIR?.[1],
].filter(Boolean).slice(0, 3);
const bub = (t, k, n, w) => `<button type="button" data-ex="${t}"><span>“${t.replace(/ (?=[\d,]+원)/, ' <br>').replace('1+1', '<em>1+1</em>')}”</span><b data-k="${k}"><img src="img/face.webp" width="40" height="40" alt="덥수" loading="lazy">${n} <strong>${w}</strong></b></button>`;
const talk = PAIR ? `<section class="sec rest talk" id="talk"><div class="th"><h2>같은 가격표, 다른 답</h2><button type="button" class="lnk" id="swap" hidden>다른 가격표</button></div>${bub(PAIR[0], swings[0][3], '멍! 멍!', swings[0][4])}${bub(PAIR[1], swings[0][5], '멍!', swings[0][6])}</section>` : '';
const CALL = ask(D, '신라면').pick ? '신라면 사도 돼?' : EX[0] || '이거 사도 돼?';
/** 말하지 않아도 눌러서 불러 보는 물건 셋. 만들 때마다 답을 확인해 노랑(사도 돼요), 하늘(기다리세요), 연두(하나만)를 하나씩 고른다. 한 번 물어본 뒤에는 내가 물어본 물건으로 바뀐다 */
const TRY = (() => {
  const used = new Set([art(T.now[0]?.g || T.same[0].g)]), short = g => [...new Set([g.ai.line, g.n.split(' ')[0]])].filter(t => t.length < 6 && !/[\d%]/.test(t) && !CALL.startsWith(t) && ask(D, t).pick?.id === g.id).sort((a, b) => a.length - b.length)[0];
  const one = (a, f, say = () => '') => firstOf([...a].sort(fame), x => { const t = short(x.g); if (!t || used.has(art(x.g))) return; const q = `${say(x)}${t} 사도 돼?`, y = told(q); return y?.g === x.g && f(y.v) && used.add(art(x.g)) && [t, x.g, q]; }), at = x => `${x.m.replace('더프레시', '')}에서 `, home = /생수|즉석밥|우유|화장지|라면|두부|계란|김치/, bath = /워시|샴푸|치약|세제|유연제|티슈|시리얼|콜라|과자|커피믹스/;
  const daily = [...T.now, ...T.wait, ...T.same].filter(x => home.test(x.g.c)), yes = v => skin(v) === 'stock' && barks(v) === 1;
  return [one(T.now.filter(x => home.test(x.g.c) || bath.test(x.g.c)), yes) || one([...T.now, ...T.wait, ...T.same], yes), one(T.wait, v => word(v) === '기다리세요', at) || one(T.wait, v => barks(v) === 2, at), one(daily, v => skin(v) === 'need' && barks(v) === 1) || one(T.same, v => barks(v) === 1), one(T.same, barks), one(T.same, barks)].filter(Boolean).slice(0, 3); // 싼 것도 기다릴 것도 없는 날에는 남은 물건으로 셋을 채운다
})();
const tries = `<ul class="try" id="try">${TRY.map(([t, g, q]) => `<li><button type="button" data-ex="${q}">${pic(g)}<span>${t}?</span></button></li>`).join('')}</ul>`;
const rule = '<p class="rule"><span><b>멍!</b> 사도 돼요</span><span><b>멍멍!</b> 아직이에요</span></p>';
const bell = `<dialog id="call" aria-labelledby="hear" data-s="listen"><div class="cT"><button type="button" class="q" id="mute" aria-pressed="false" aria-label="짖는 소리 끄기">${icon('sound')}</button><button type="button" class="q" data-close aria-label="닫기">${icon('x')}</button></div>
<p id="hear" class="dim" aria-live="polite">“<span class="cn">덥수야</span>, ${CALL}”</p><div id="cS"><div id="cR"><i id="dog3" aria-hidden="true"></i></div><b class="woof" aria-hidden="true">멍!</b><b class="woof" aria-hidden="true">멍!</b></div><div id="cA" role="status"></div>
<div id="cE">${rule}<ul>${EX.map(t => `<li><button type="button" data-ex="${t}">“${t}”</button></li>`).join('')}</ul></div>
<form id="cF"><label class="seek">${icon('find')}<span class="sr">글자로 묻기</span><input id="cI" type="text" enterkeyhint="go" placeholder="글자로 물어봐도 돼요" autocomplete="off"></label></form><button type="button" id="mic" autofocus><i>${icon('mic')}</i><b>듣고 있어요</b></button>
<ul hidden><li data-why="none">덥수도 모르는 물건이에요|아직 값을 모으지 않아요. 우유, 라면처럼 짧게 불러 보세요</li><li data-why="what">어떤 물건이에요?|물건 이름도 함께 말해 주세요</li><li data-why="quiet">잘 못 들었어요|아래 단추를 누르고 한 번 더 불러 주세요</li><li data-why="deny">마이크가 막혀 있어요|주소창 옆 설정에서 허락하거나, 글자로 물어봐 주세요</li><li data-why="cannot">여기서는 말을 못 들어요|글자로 물어보거나, 크롬이나 사파리로 열어 주세요</li><li data-why="net">신호가 약해서 못 들었어요|글자로 물어보면 신호 없이도 답해요</li></ul></dialog>`;
const none = '<section class="sec" id="none" hidden><p class="empty" data-lost>아직 값을 모으지 않는 물건이에요<br>우유, 라면처럼 짧게 적어 보세요</p></section>';
// ===== 157개가 나온 GenRank 질문. 분류마다 묶고, 분류와 질문마다 GenRank로 잇는다 =====
const CAT = { 'products-food': '식품과 음료', 'products-food-softdrinks': '탄산음료와 주스', 'products-food-condiments': '소스와 조미료', 'products-food-frozen': '아이스크림과 냉동식품', 'products-food-coffee': '커피', 'products-food-energy-drinks': '에너지와 스포츠 음료', 'products-food-chocolate': '초콜릿과 젤리', 'products-food-snacks': '과자', 'products-food-instant': '라면과 간편식', 'products-food-breakfast': '시리얼', 'products-food-dairy': '우유와 유제품', 'products-food-kimchi': '김치', 'products-food-water': '생수', 'products-beauty-haircare': '샴푸와 머릿결', 'products-beauty-bath': '바디워시', 'products-beauty-oral': '치약과 가글', 'products-home-cleaning': '세제와 청소', 'products-home-paper': '화장지' };
const asked = D.qs.map(q => ({ q, n: byId(q).length })).filter(x => x.n), groups = Object.entries(Object.groupBy(asked, x => x.q.c)).sort((a, b) => b[1].length - a[1].length);
const sources = `<details class="qs"><summary><b>이 ${T.all}개가 나온 GenRank 질문 ${asked.length}개</b>${icon('down')}</summary>${groups.map(([c, a]) => `<h3><a href="${C(c)}">${CAT[c] || 'GenRank 분류'}<small>GenRank 순위</small></a></h3><ul>${a.map(({ q, n }) => `<li><a href="${Q(q.s)}"><span>“${esc(q.t)}”</span><small>물건 ${n}개</small></a></li>`).join('')}</ul>`).join('')}</details>`;
const WIDE = apart(D); // 같은 조사일에 마트끼리 1.5배 넘게 벌어진 적이 있는 물건 수
const GAPS = gaps(D).map(x => [x.g.id, nick(x.g), art(x.g), tint(x.g), x.lo[0], x.lo[1], x.hi[0], x.hi[1], md(x.d), x.g.ai.m.length, x.g.ai.q[0][0], mi(D, x.lo[0]), mi(D, x.hi[0])]);
const times = (a, b) => `${(b / a).toFixed(1).replace('.0', '')}배`, tagOf = (x, k) => `<a class="tag ${k ? 'hi' : 'lo'}" href="g/${x[0]}.html#m${x[k ? 12 : 11]}"><b>${x[k ? 6 : 4]}${icon('go')}</b><img src="img/goods/${x[2]}.webp" width="300" height="300" alt="" loading="lazy"${x[3] ? ` style="filter:hue-rotate(${x[3]}deg)"` : ''}><strong>${won(x[k ? 7 : 5])}</strong></a>`;
const mute = D.tip[0] - D.tip[1], SIX = D.goods.filter(g => g.ai?.m.length === D.ais.length), sixNow = T.now.filter(x => SIX.includes(x.g));
const ALLSIX = SIX.length ? `<li><b>${sixNow.length ? `${sixNow.length}개` : '없음'}</b><span>AI ${D.ais.length}곳이 모두 추천한 ${SIX.length}개 중 지금 싼 물건${sixNow.length === 1 ? `, ${esc(nick(sixNow[0].g))}` : ''}</span></li>` : '';
const gap1 = GAPS.length ? (x => `<section class="sec rest gap" id="gap"><div class="th"><h2>같은 날, 다른 값</h2><button type="button" class="lnk" id="flip" hidden>다른 물건</button></div><p class="cap"><a class="gr" href="${Q(x[10])}">AI ${x[9]}곳이 추천한</a> <span>${esc(x[1])}, ${x[8]}</span></p><div class="tags">${tagOf(x, 0)}${tagOf(x, 1)}<i class="times">${times(x[5], x[7])}</i></div><button type="button" class="lnk" data-gap>친구에게 보내기</button></section>`)(GAPS[0]) : '';
const know = `<ul class="know">${UP0 ? `<li><b>${UP.length}개</b><span>${OFFM} 할인 스티커 ${OFF.length}개 중, 할인 중인데 값이 오른 물건<br><a href="deal.html">어떤 물건인지 보기</a></span></li>` : ''}${R0.n ? `<li><b>${N(NO)}번</b><span>${OFFM} 할인 스티커 ${N(R0.n)}번 중 평소 값이거나 더 비쌌던 때<br><a href="deal.html">1년 기록 보기</a></span></li>` : ''}${UP0 ? '' : ALLSIX}<li><b>${WIDE}개</b><span>AI가 추천한 ${T.all}개 중 같은 날 1.5배 넘게 벌어진 적이 있는 물건</span></li><li><b>${mute}편</b><span>이런 물건을 말한 AI 답 ${D.tip[0]}편 중 할인이나 행사 이야기가 없는 답</span></li></ul>`;
/** 그때 물었다면 두 번 짖었고, 다음 조사에서 정말 싸져 한 번 짖는 실제 기록 하나. 그날까지의 값만 보고 답을 다시 냈다. 그날 다른 마트가 더 싸지 않았던 것 가운데 AI가 많이 추천하고, 가장 새것이고, 2,000원 넘게 내린 비율이 큰 것 */
const REC = (() => {
  const past = [...JSON.parse(readFileSync('.cache/past.json', 'utf8')), { days: D.days, m: Object.fromEntries(D.goods.map(g => [g.id, g.m])) }], out = [];
  past.slice(0, -1).forEach(({ days, m }, i) => {
    const d = days.at(-1), nx = past[i + 1], e = nx.days.at(-1);
    for (const g of D.goods.filter(g => g.ai)) for (const [k, j] of Object.entries(m[g.id] || {})) {
      const n = nx.m[g.id]?.[k], p = j.l; if (j.d !== d || n?.d !== e || n.l > p * .85 || p - n.l < 2000 || Object.entries(m[g.id]).some(([o, x]) => o !== k && x.d === d && x.l <= p * .95)) continue;
      useDays({ days }); const v = verdict({ ...g, m: m[g.id] }, k, p); useDays({ days: nx.days }); const w = verdict({ ...g, m: nx.m[g.id] }, k, n.l);
      if (barks(v) === 2 && v.kind !== 'go' && barks(w) === 1) out.push({ g, k, d, e, p, q: n.l });
    }
  });
  useDays(D); const x = out.sort((a, b) => b.g.ai.m.length - a.g.ai.m.length || b.e.localeCompare(a.e) || a.q / a.p - b.q / b.p)[0];
  return x ? `<p class="rec"><span>그때 물었다면? ${esc(x.g.n)}, ${x.k}</span><b data-k="wait"><i>${md(x.d)}</i>멍멍! ${won(x.p)}</b><b data-k="stock"><i>${md(x.e)}</i>멍! ${won(x.q)}</b></p>` : '';
})();
const S0 = SETS[HOT] ? HOT : 'now', P0 = SETS[S0], K0 = P0.d.map(x => x[3] ?? x[2].length); // 첫 HTML에 그려 두는 더미는 첫 칸의 것
const sale = homeSale(D, toG), later = homeWait(D, toG), link1 = (h, p, t, b) => `<li><a href="${h}">${pic({ p })}<span><b>${t}</b>${b ? `<small>${b}</small>` : ''}</span>${icon('go')}</a></li>`;
writeFileSync('site/index.html', shell({ up: '', path: '', og: 'og/home.jpg', v: 'stock', title: `${FULL} 할인 스티커를 뜯어 1년 전 값을 찾아 주는 삽살개`, od: OFF.length ? `할인 스티커 ${OFF.length}개를 뜯어 보니 진짜는 ${HIT.length}개${UP.length ? `, 할인 중인데 오른 것이 ${UP.length}개` : ''}. 부르면 덥수가 짖어서 알려 줘요.` : `“덥수야, ${CALL}” 사도 되면 한 번, 아직이면 두 번 짖어요.`, desc: `${OFF.length ? '할인 스티커를 뜯으면 1년 전 할인 값이 나옵니다. ' : ''}마트에서 “덥수야, ${CALL}” 하고 부르면 삽살개가 달려와 사도 되면 한 번, 아직이면 두 번 짖습니다. AI가 추천한 물건 ${T.all}개를 14개월 마트 가격 기록과 맞췄습니다.${OFF.length ? ` 할인 스티커 ${OFF.length}개 중 진짜는 ${HIT.length}개입니다.` : ''} 싼 것 ${T.now.length}개는 2주마다, AI 새 추천 ${FEED.new.length}개는 매주 바뀝니다.` }, 'data-page="home"', `
<div class="hero${HOT === 'wait' ? ' lift' : ''}" data-k="${X0.k}">${top('', 'home')}<p class="when">${OFF.length ? '할인 스티커, 덥석 사기 전에 덥수가 뜯어 봐요' : '할인, 1+1 앞에서 덥석 사기 전에, 덥수를 부르세요'}</p><h1>${FULL}</h1><div class="rest" id="stage">${stage}</div>
<div class="rest bell"><button type="button" id="callme"><i>${icon('mic')}</i><span><small>눌러서 말해 보세요</small>“<span class="cn">덥수야</span>, ${CALL}”</span></button>${tries}</div>${seek}</div>${say}<section class="sec" id="found"></section>${none}
<section class="heap rest" id="heap" data-set="${S0}" data-sheet="img/heap.webp?v=${V}"><h2><span id="f0">${P0.a[0]}</span> <br><span id="fw">${P0.a[1]}</span> <mark id="fn">${K0.at(-1) ? `${K0.at(-1)}개` : '없어요'}</mark><span id="fe">${K0.at(-1) ? P0.a[2] : ''}</span></h2>
<div class="st" id="st"><i id="dog2" aria-hidden="true"></i></div>
<div class="ctl"><div id="then"><p class="tq"><b id="fq">${P0.c}</b><button type="button" class="lnk" id="redo">다시 털어!</button></p><div class="bars" style="--m:${Math.max(...K0)};--c:${K0.length}">${bars(P0.d.map(([d], i) => [d, K0[i]]), P0.e)}<input type="range" id="wr" min="0" max="${K0.length - 1}" value="${K0.length - 1}" aria-label="조사한 날"></div></div><button type="button" class="go" id="shake" hidden>탈탈 털어!<small id="tip" hidden>휴대폰을 흔들어도 돼요</small></button></div>
<p class="fp"><b id="f1">${P0.f[0]}</b><span id="f2">${P0.f[1]}</span> <span id="f3">${P0.f[2]}</span> <span>월요일과 목요일 아침마다 새 자료를 받아요.</span></p></section>
<div class="pair rest top">${gap1}${know}${sources}${talk}</div><section class="sec rest"><div class="pair">${sale.length ? `<div><h2>지금 살 때예요</h2><div id="sale">${lists(sale, 8)}</div></div>` : ''}${later.length ? `<div><h2>기다리면 싸지는 것</h2>${REC}${lists(later, 6)}</div>` : ''}</div>
<div class="yard"><h2 id="palN">우리 마당</h2><p id="palT">털 색과 이름을 골라 우리 집 개를 만드세요. 친구에게 물건을 보내면 그 개가 물고 달려가고, 친구가 보낸 개는 여기 모여요.</p><ul id="pals"></ul></div>
<ul class="rows pl">${link1('find.html', 'shelf', '종류로 찾기')}${link1('quiz.html', 'calendar', '오늘의 퀴즈', '그날 그 가격, 사 뒀어야 했을까?')}<li><button type="button" data-week>${pic({ p: 'tag' })}<span><b>친구에게 싼 것 보내기</b></span>${icon('send')}</button></li></ul>
<h2>덥수는 비싼 값을 쫓는 삽살개예요</h2><p class="who2">AI는 무엇을 살지 추천하고, 덥수는 언제 어디서 살지 짖어서 알려 줘요. 삽살개라는 이름에는 나쁜 기운을 쫓는 개라는 뜻이 있어요.</p></section>${bell}`, 'index').replace('<script type="module"', `<script type="application/ld+json">${LD}</script>\n<script type="application/ld+json">${LDQ}</script>\n<script type="application/json" id="lit">${PILE}</script>\n<script type="application/json" id="feed" data-next="${month(NEXT)}" data-day="${D.days.at(-1)}" data-week="${D.week}">${JSON.stringify(FEED)}</script>\n<script type="application/json" id="swing">${JSON.stringify(swings)}</script>\n<script type="application/json" id="gaps">${JSON.stringify(GAPS)}</script>\n<script type="module"`));
// 신호가 없을 때 아무 물건이나 열 수 있는 빈 틀. 주소의 g번호로 물건을 정한다
writeFileSync('site/item.html', tool(first.g, first.m, { up: '', path: `g/${first.g.id}.html`, og: 'og/item.jpg', title: `이 물건, 지금 사도 될까? ${NAME}`, desc: '신호가 없을 때도 한 번 받은 가격 기록으로 물건마다 지금 사도 되는지 답합니다.' }).replace('<title>', '<meta name="robots" content="noindex"><title>'));
setBase('');
writeFileSync('site/quiz.html', shell({ up: '', path: 'quiz.html', og: 'og/quiz.jpg', v: 'need', title: `오늘의 퀴즈: 그날 그 가격, 사 뒀어야 했을까. ${NAME}`, desc: '실제 마트 가격 기록으로 만든 다섯 문제가 날마다 바뀝니다. 살 때와 기다릴 때를 가려 보고 친구에게 같은 문제를 보내세요.' }, 'data-page="quiz"', `
${top('', 'quiz', '오늘의 퀴즈')}${say}<div id="quiz"><section class="qz"><h1>그날 그 가격, 사 둘까?</h1><p class="sub">날마다 새 문제 다섯 개</p></section></div>`, 'quiz'));
ogs.push({ f: 'quiz', k: 'need', tilt: 1, a: '오늘의 퀴즈', b: '그날 그 가격, 사 둘까?', c: '날마다 새 문제 다섯 개' });
const M = moved(D), mr = a => a.map(x => rowAi(x, toG, won(x.p))), mv = (M.up.length ? `<h2>이번 주 AI 추천에 새로 나온 것</h2>${lists(mr(M.up), 4)}` : '') + (M.gone.length ? `<h2>이번 주에는 빠진 것</h2>${lists(mr(M.gone), 4)}` : '');
writeFileSync('site/find.html', shell({ up: '', path: 'find.html', og: 'og/find.jpg', v: 'need', title: `물건 찾기: AI에게 물으면 나오는 물건 ${T.all}개. ${NAME}`, desc: `물건 ${D.goods.length}개를 종류와 이름으로 찾습니다. AI에게 한 질문 ${D.qs.length}개마다 답에 나온 물건을 지금 사도 되는지 볼 수 있습니다.` }, 'data-page="find"', `
${top('', 'find', '찾기')}${say}<div class="pad0">${seek}</div><section class="sec" id="found"></section>${none}<section class="sec rest">${kinds(D)}<h2>AI에게 이렇게 물었어요</h2>${questionList(D, '')}${mv}
<ul class="rows pl">${R0.n ? link1('deal.html', 'tag', '할인 스티커 1년 기록', UP.length ? `할인 중인데 오른 물건 ${UP.length}개` : `${N(R0.n)}번 중 ${N(R0.real)}번만 정말 쌌어요`) : ''}${link1('value.html', 'coins', 'AI가 말한 가성비, 정말일까?', `${A.n}번 비교해 ${A.ok}번 가장 쌌어요`)}</ul></section>${bell}`, 'find'));
ogs.push({ f: 'find', k: 'need', pile: 1, a: `AI가 추천한 ${T.all}개 중`, b: T.now.length ? `지금 싼 건 ${T.now.length}개${T.now.length <= T.all / 10 ? '뿐' : ''}` : '지금 싼 건 없어요' });
writeFileSync('site/list.html', shell({ up: '', path: 'list.html', og: 'og/list.jpg', v: 'need', title: `장보기 목록: 얼마일 때 살지. ${NAME}`, desc: '물건마다 얼마일 때 사면 좋은지 적어 두고, 마트에서 가격표와 비교해 보는 목록입니다.' }, 'data-page="list"', `
${top('', 'list', '<span id="head">내 목록</span>')}${say}<div id="list"></div><section class="sec" id="putBox"><button type="button" class="soft" id="put" hidden>휴대폰 홈 화면에 두기</button></section>`, 'list'));
const called = ask(D, CALL).pick || first.g;
ogs.push({ f: 'home', k: OFF.length ? X0.k : 'stock', ...(OFF.length ? { torn: 1, i: X0.i, h: X0.h, a: '할인 스티커, 뜯어 볼까?', c: '밑에서 1년 전 값이 나와요' } : { bark: 1, i: art(called), h: tint(called), a: '1+1 앞에서 덥석 사기 전에', c: '사도 되면 한 번, 아직이면 두 번 짖어요' }), b: FULL }, { f: 'list', k: 'need', i: 'note', a: '장보기 목록', b: '얼마일 때 살까?', c: '물건마다 사기 좋은 값' });
/** 공유 글: 종류와 값의 폭. 맛만 달라 글이 같아지는 물건은 이름을 쓴다 */
const card0 = new Set(), card1 = (g, all) => { const f = w => `${w}, ${all}. 매장에서 본 값을 넣으면 덥수가 짖어서 답해요.`, t = [g.c, g.n, `${g.n} ${g.z}`].map(f).find(x => !card0.has(x)) || f(g.n); card0.add(t); return t; };
for (const g of D.goods) {
  const mart = D.marts.map(m => m[0]).find(k => g.m[k]), j = g.m[mart], a = survey(g, mart), name = `${g.n} ${g.z}`.trim(), ps = Object.values(g.m).map(x => x.l), lo = Math.min(...ps), hi = Math.max(...ps), all = `${ps.length > 1 ? `마트 ${ps.length}곳` : martName(D, mart)} ${lo === hi ? won(lo) : `${lo.toLocaleString('ko-KR')}~${won(hi)}`}`;
  writeFileSync(`site/g/${g.id}.html`, tool(g, mart, { up: '../', path: `g/${g.id}.html`, og: `og/g-${g.id}.jpg`,
    title: `${name}, 지금 사도 될까? ${all}`, desc: `${name}, ${mart} ${won(j.l)}(${md(j.d)} 조사${a.deal ? ', 할인' : ''})이면 ${says(a).replace('\n', ' ')}. ${reasonOf(D, g, mart, a)}${g.ai ? ` AI ${g.ai.m.length}곳의 답에 나온 물건입니다.` : ''}`,
    // 친구에게 물으며 보낸 링크의 미리보기가 답을 먼저 말하지 않게 한다
    ot: `${name}, 지금 사도 될까?`, od: card1(g, all) }));
  ogs.push({ f: `g-${g.id}`, k: 'stock', a: name, b: '지금 사도 될까?', most: 1, i: art(g), h: tint(g), c: '14개월 마트 가격으로 답해요' });
  urls.push(`g/${g.id}.html`);
}
for (const q of D.qs) {
  writeFileSync(`site/q/${q.s}.html`, question(q));
  ogs.push({ f: `q-${q.s}`, k: 'need', i: art(D.goods.find(g => g.id === q.i[0][0])), a: 'AI에게 물었더니', b: q.t, c: '답에 나온 물건, 언제 살까' });
  urls.push(`q/${q.s}.html`);
}
setBase('');
writeFileSync('site/value.html', shell({ up: '', path: 'value.html', og: 'og/value.jpg', v: 'need', title: `AI가 가성비라고 한 물건, ${A.n}번 비교해 ${A.ok}번 가장 쌌어요`, desc: `ChatGPT, Gemini, Claude 같은 AI가 가성비라고 한 물건 ${A.a.length}개를 같은 양의 값으로 비교했습니다. ${A.near}번은 비슷했고 ${A.more}번은 더 싼 제품이 있었습니다.` }, 'data-page="value"', `
${top('', 'value', 'AI가 말한 가성비, 정말일까?')}${say}<section class="sec"><h2>${A.n}번 비교해 ${A.ok}번 가장 쌌어요</h2>${auditList(D, toG)}</section>`, 'find'));
ogs.push({ f: 'value', k: 'need', i: 'coins', a: 'AI가 말한 가성비, 정말일까', b: `${A.n}번 중 ${A.ok}번 가장 쌌어요`, c: '같은 양의 값으로 비교했어요' });
urls.push('value.html');
// 할인 스티커 1년 기록: 모두 센 수와, 거의 늘 할인 중인 물건
const bar3 = (a, full) => `<ul class="race">${a.map(([t, n, c, u]) => `<li><p class="rw"><b>${t}</b><span class="bar ${c}" style="--w:${(n / full * 100).toFixed(1)}%"></span><strong>${N(n)}${u}</strong></p></li>`).join('')}</ul>`, LONG = dealRows(D, toG);
const tell = `<button type="button" class="go" data-fact="${esc(JSON.stringify([R0.n, NO, ...(UP0 ? [UP0.n, UP0.when, UP0.was, UP0.now] : [])]))}">친구에게 보내기</button>`;
writeFileSync('site/deal.html', shell({ up: '', path: 'deal.html', og: 'og/deal.jpg', v: 'need', title: `할인 스티커 1년 기록${UP.length ? `: 할인 중인데 오른 물건 ${UP.length}개` : ''}. ${NAME}`, desc: `${UP0 ? `${topic1(UP0.g)} ${UP0.when}에도 지금도 할인 중인데 ${won(UP0.was)}에서 ${won(UP0.now)}으로 올랐습니다. ` : ''}AI가 추천한 물건에 할인 스티커가 붙은 ${N(R0.n)}번 중 ${N(NO)}번은 평소 값 그대로이거나 더 비쌌습니다. 스티커가 처음 보인 날은 ${rate(R0.age[0])}%가 정말 쌌지만, 석 달 넘게 붙어 있으면 ${rate(R0.age.at(-1))}%뿐입니다. 거의 늘 할인 중인 물건도 보여 줍니다.`, od: UP0 ? `${UP0.n}, 할인 중인데 ${won(UP0.now - UP0.was)} 올랐어요. ${UP0.when} ${won(UP0.was)}, 지금 ${won(UP0.now)}.` : `할인 스티커 ${N(R0.n)}번 중 ${N(NO)}번은 평소 값이거나 더 비쌌어요.` }, 'data-page="deal"', `
${top('', 'deal', '할인 스티커 1년 기록')}${say}<section class="sec">${R0.n ? `${UP.length ? `<h2>할인 중인데 오른 물건 ${UP.length}개</h2><p class="cp">그때도 지금도 할인인데, 값은 올랐어요</p><div class="long">${lists(risenRows(UP, toG), 5)}</div><p class="why">할인이 거짓이라는 뜻은 아니에요. 정가는 조사에 없어서 할인 값끼리 비교했어요.</p>${tell}` : ''}<h2>할인 스티커 ${N(R0.n)}번 중 ${N(NO)}번은<br>평소 값이거나 더 비쌌어요</h2>
${bar3([['평소 값 그대로', R0.same, 'sky', '번'], ['정말 쌌던 때', R0.real, 'best', '번'], ['더 비쌌던 때', R0.up, 'red', '번'], ['조금 쌌던 때', R0.bit, '', '번']].sort((x, y) => y[1] - x[1]), Math.max(R0.same, R0.real, R0.up, R0.bit, 1))}
<p class="why">${span}, ${OFFM}에서 AI가 추천한 물건에 스티커가 붙은 때를 모두 셌어요.</p>${UP.length ? '' : tell}
<h2>할인 스티커에도 유통기한이 있어요</h2><p class="cp">붙은 지 오래될수록 정말 싼 때가 줄어요</p>
${bar3(['처음 보인 날', '한 달 안', '두 달 안', '석 달 안', '석 달 넘게'].map((t, i, a) => [t, rate(R0.age[i]), i < a.length - 1 ? 'best' : 'sky', '%']), 100)}
<p class="why">석 달 넘게 붙어 있던 스티커는 ${N(R0.age.at(-1)[0])}번 중 ${N(R0.age.at(-1)[1])}번만 정말 쌌어요. 그 값이 곧 평소 값이 된 거예요. 스티커만 봐서는 언제 붙었는지 알 수 없으니, 덥수가 기록을 보고 짖어 줘요.</p>
${LONG.length ? `<h2>거의 늘 할인 중인 물건 ${LONG.length}개</h2><div class="long">${lists(LONG, 8)}</div>` : ''}` : '<p class="empty" data-lost>아직 셀 기록이 없어요</p>'}</section>`, 'find'));
ogs.push({ f: 'deal', k: 'wait', ...(UP0 ? { torn: 1, i: art(UP0.g), h: tint(UP0.g), a: UP0.g.n, b: `할인 중인데\n${won(UP0.now - UP0.was)} 올랐어요`, c: `${UP0.when} ${won(UP0.was)}, 지금 ${won(UP0.now)}` } : { torn: 1, i: 'tag', h: 0, a: '마트 할인 스티커, 진짜일까?', b: `${N(R0.n)}번 중 ${N(R0.real)}번만 진짜`, c: `${N(NO)}번은 평소 값이거나 더 비쌌어요` }) });
urls.push('deal.html');
ogs.push({ f: 'item', k: 'stock', i: art(first.g), h: tint(first.g), a: '물건마다', b: '지금 사도 될까?', c: '14개월 마트 가격으로 답해요' }, { f: 'lost', k: 'need', tilt: 1, a: '없는 주소', b: '덥수도 못 찾았어요', c: '물건 이름으로 다시 찾아 보세요' });
setBase(SITE);
writeFileSync('site/404.html', `${head({ up: SITE, title: `없는 주소입니다. ${NAME}`, desc: '주소가 바뀌었거나 조사에서 빠진 상품입니다.', path: '404.html', og: 'og/lost.jpg', v: 'need' })}
<body><main><header>${mark(SITE, ' lg')}${from}</header><section class="sec pad nf"><img src="${SITE}img/lost.webp" width="250" height="280" alt=""><h1>덥수도 못 찾은 주소예요</h1><p>주소가 바뀌었거나 조사에서 빠진 물건이에요.</p><a class="go" href="${SITE}">물건 고르러 가기</a></section></main></body></html>`);
writeFileSync('site/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
// AI 검색이 읽기 쉬운 안내
writeFileSync('site/llms.txt', `# ${FULL}

> AI에게 물으면 나오는 생필품을 지금 이 값에 사도 되는지, 기다리면 싸지는지, 다른 마트가 싼지 답하는 무료 웹앱. 출처: GenRank.com(AI 답), 한국소비자원 생필품 가격 정보.

- AI 답: ${day(D.week)} 주, 질문 ${D.nq}개, 답 ${D.na}편. AI ${D.ais.length}개(${D.ais.join(', ')})
- 가격: ${day(D.days[0])}부터 ${day(D.days.at(-1))}까지 ${D.days.length}번 조사, 상품 ${D.goods.length}개, ${D.marts.map(m => m[1]).join(', ')}
- 실시간 가격이 아니며, AI 답에 나온 물건이 좋은 물건이라는 뜻도 아닙니다.

## 화면

- [처음](${SITE}): 열면 덥수가 ${X0.l?.length ? `${X0.n}의 할인 스티커를 한 장씩 뜯고(${X0.e}), ` : `${eul(X0.n)} 물고 `}“${X0.b.replace('\n', ' ')}”라고 답하고 있음. “덥수야, ${CALL}”처럼 말하거나 적으면 사도 되면 한 번, 아직이면 두 번 짖어 답함. AI 추천에 나온 물건 ${T.all}개 중 할인 스티커가 붙은 것 ${OFF.length}개(진짜 할인은 ${HIT.length}개), 2주마다 바뀌는 싼 것 ${T.now.length}개(${md(D.days.at(-1))} 조사), 매주 바뀌는 AI 새 추천 ${FEED.new.length}개(${md(D.week)} 주), 기다리면 싸지는 것 ${FEED.wait.length}개(물건마다 할인 값). “아직”이라고 답한 물건은 싸진 뒤 다시 열면 덥수가 물고 있음
- 물건 화면(예: ${SITE}g/${first.g.id}.html): 매장에서 본 값을 넣으면 사세요, 기다리세요 가운데 하나로 답하고 까닭을 한 줄로 적음
- [찾기](${SITE}find.html): 종류, AI에게 한 질문, 지난주와 달라진 답
${R0.n ? `- [할인 스티커 1년 기록](${SITE}deal.html): ${UP.length ? `할인 중인데 오른 물건 ${UP.length}개(${UP.map(x => `${whole(x.g)} ${ago(x.A.y.n)} ${won(x.A.y.p)}, 지금 ${won(x.v.P)}`).join('; ')}). ` : ''}AI가 추천한 물건에 할인 스티커가 붙은 ${N(R0.n)}번 중 ${N(NO)}번은 평소 값이거나 더 비쌌고, 정말 쌌던 때는 ${N(R0.real)}번. 스티커가 처음 보인 조사에서는 ${rate(R0.age[0])}%, 석 달 넘게 붙어 있으면 ${rate(R0.age.at(-1))}%만 정말 쌈
` : ''}- [가성비](${SITE}value.html): AI가 가성비라고 한 물건을 같은 양의 값으로 ${A.n}번 비교해 ${A.ok}번 가장 쌈
- [퀴즈](${SITE}quiz.html): 그날 그 가격에 샀어야 했는지 맞히는 다섯 문제

## 자주 묻는 말

${FAQ.map(([q, a]) => `- ${q} ${a}`).join('\n')}

## 질문별 페이지

${D.qs.map(q => `- [${q.t}](${SITE}q/${q.s}.html)`).join('\n')}
`);
writeFileSync('site/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${SITE}${u}</loc><lastmod>${D.week > D.days.at(-1) ? D.week : D.days.at(-1)}</lastmod></url>`).join('')}</urlset>\n`);
writeFileSync('site/app.webmanifest', JSON.stringify({ name: FULL, short_name: NAME, description: '할인 스티커를 뜯어 1년 전 값을 찾아 주는 삽살개', lang: 'ko', start_url: './index.html', scope: './', display: 'standalone', background_color: '#FFFFFF', theme_color: '#FFFFFF',
  icons: [192, 512].map(s => ({ src: `app${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any maskable' })) }));
for (const s of [192, 512]) copyFileSync(`web/img/app${s}.png`, `site/app${s}.png`);
writeFileSync('site/sw.js', readFileSync('web/sw.js', 'utf8').replace('__V__', V).replace('__IMG__', JSON.stringify([...new Set(['face', 'lost', 'goods/coins', 'goods/tag', ...KIND.map(k => `goods/${k[0]}`), ...MORE.map(k => `goods/${k}`)])].map(k => `img/${k}.webp`).concat('img/torn.svg'))));
// 카카오톡은 그림을 주소로 기억한다. 그림이 달라지면 파일 이름도 달라지게 해서 옛 그림이 나오지 않게 한다
const look = readFileSync('scripts/og.py', 'utf8');
for (const o of ogs) o.n = `${o.f}-${createHash('sha1').update(look + JSON.stringify(o)).digest('hex').slice(0, 6)}`;
const card = Object.fromEntries(ogs.map(o => [o.f, o.n]));
for (const f of ['404.html', 'item.html', 'list.html', ...urls.map(u => u || 'index.html')]) writeFileSync(`site/${f}`, readFileSync(`site/${f}`, 'utf8').replace(/(content="[^"]*og\/)([\w-]+)\.jpg"/, (_, a, k) => { if (!card[k]) throw new Error(`공유 그림 없음: ${k}`); return `${a}${card[k]}.jpg"`; }));
writeFileSync('site/og.json', JSON.stringify(ogs));
console.log('버티기', H);
console.log(`첫 화면 1, 상품 ${D.goods.length}, 질문 ${D.qs.length} 페이지`);
