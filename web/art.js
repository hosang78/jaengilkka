// 물건 그림과 아이콘
let base = '';
/** 페이지에서 그림 폴더까지의 길('' 또는 '../') */
export const setBase = b => { base = b || ''; };
// 물건 그림 35종. 앞에 있는 것부터 견준다
export const KIND = [
  ['cup', '컵라면, 컵밥', /컵라면|컵밥|즉석죽|떡볶이|스프/], ['packet', '라면, 면', /라면$|국수|파스타|당면|우동|냉면/], ['bowl', '즉석밥, 덮밥', /즉석밥|볶음밥|덮밥|국\.탕|마라탕|카레/],
  ['pouch', '냉동, 어묵', /만두|돈가스|너겟|핫도그|유부|어묵|맛살|밀키트/], ['coffee', '커피, 차', /커피믹스|캡슐|^차$|코코아/], ['can', '캔음료, 맥주', /캔커피|맥주|에너지음료|비타민음료|단백질음료/],
  ['bottle', '물, 음료, 술', /생수|탄산수|이온음료|콜라|사이다|주스|소주|막걸리|숙취/], ['carton', '우유, 두유', /우유|두유|발효유|가공유/], ['snack', '과자, 간식', /스낵|크래커|과자|사탕|젤리|^껌|견과|초코파이|맛김|건포/],
  ['choco', '초콜릿, 바', /초콜릿|초코바|에너지바/], ['bar', '아이스크림', /아이스크림|빙과/], ['bread', '빵', /^빵/], ['cbox', '시리얼', /시리얼/], ['sack', '쌀, 가루, 소금', /쌀|밀가루|부침|설탕|소금|고춧|미역|사료/],
  ['oil', '기름, 소스', /식용유|참기름|간장|식초|액젓|물엿|드레싱|케첩|마요/], ['tub', '장, 김치', /된장|고추장|쌈장|청국장|김치|단무지/], ['jar', '잼, 병조림', /잼|꿀|조미료|참깨|젓갈|이유식|분유/], ['tin', '통조림, 햄', /참치|과일가공|^햄$/],
  ['cheese', '치즈, 버터', /치즈|버터|마가린/], ['tofu', '두부', /두부/], ['eggs', '계란', /계란/], ['tray', '고기, 생선', /고기|오리|베이컨|소시지|연어|갈치|조기|고등어|오징어|삼치|새우/], ['veg', '채소', /배추|^무$|양파|콩나물|시금치|당근|감자|고구마|버섯|오이|고추$|호박|[대쪽]파|마늘|깻잎|상추|^가지$|샐러드/],
  ['roll', '휴지', /화장지|키친타월/], ['tissue', '티슈, 청소포', /티슈|청소포/], ['pad', '기저귀, 패드', /기저귀|생리대|패드/], ['jug', '세탁, 청소', /유연제|세탁세제|주방세제|청소용|살균|표백/],
  ['pump', '샴푸, 바디, 로션', /샴푸|트리트|바디|로션|세정|구강/], ['tube', '치약, 크림', /치약|냉이|립밤|선크림|염색/], ['brush', '칫솔, 면도날', /칫솔|면도/], ['soap', '비누', /비누/],
  ['spray', '살충, 탈취, 부탄', /살충|부탄|탈취|습기/], ['wrap', '랩, 호일, 장갑', /호일|^랩$|위생백|장갑/], ['battery', '건전지', /건전지/], ['medi', '반창고, 마스크', /반창고|마스크/],
];
/** 처음 보는 종류가 조사에 들어와도 멈추지 않게, 맞는 그림이 없으면 가격표를 보인다 */
export const kind = c => (KIND.find(k => k[2].test(c)) || ['tag'])[0];
export const picUrl = k => `${base}img/${k}.webp`;
// 갈래 그림보다 더 꼭 맞는 그림이 있는 물건. [그림, 종류, 이름이나 용량(없으면 모두)]. 앞에 있는 것부터 견준다
const OWN = [
  ['cola', /^콜라/, /코카/], ['pepsi', /^콜라/], ['packet', /^라면/, /신라면|틈새|열라면/], ['packet2', /^라면/, /삼양|안성|너구리|매운/], ['packet3', /^라면/], ['cupbap', /컵밥/], ['curry', /덮밥|카레/], ['rice', /즉석밥|즉석죽/], ['soup', /국\.탕|마라탕/], ['nugget', /너겟/], ['cutlet', /돈가스/], ['hotdog', /핫도그/],
  ['water', /생수/, /2L/], ['spark', /탄산수/], ['ion', /이온/], ['cider', /사이다/], ['juice', /주스/], ['energy', /에너지음료/], ['vita', /비타민음료/], ['protein', /단백질/], ['cancoffee', /캔커피/], ['coffeebox', /커피믹스|코코아/], ['capsule', /캡슐/], ['soy', /두유/], ['yogurt', /발효유/, /떠먹|요거트|요플레/],
  ['chip', /스낵/, /칩/], ['pie', /초코파이/], ['jelly', /젤리/], ['nutbar', /에너지바/], ['icetub', /아이스크림/, /투게더/], ['fish', /아이스크림/, /붕어/], ['cone', /아이스크림/, /콘/],
  ['ssam', /쌈장/], ['doen', /된장|청국장/], ['kimchi', /포기김치/], ['soysauce', /간장/], ['season', /조미료/], ['butter', /버터/],
  ['towel', /키친타월/], ['wipe', /물티슈|청소포/], ['diaper', /종이기저귀/], ['shampoo', /샴푸/], ['treat', /트리트/], ['mouth', /구강/], ['dye', /염색/], ['dish', /주방세제/], ['powder', /가루형/], ['bleach', /살균|청소용|표백/],
];
export const MORE = [...new Set(OWN.map(x => x[0]))];
export const art = g => g.p || (OWN.find(([, c, n]) => c.test(g.c) && (!n || n.test(`${g.n} ${g.z}`))) || [kind(g.c)])[0];
// 포장 물건은 상품 번호에 따라 색을 돌려, 같은 종류라도 달라 보이게 한다. 먹거리 제 색은 그대로 둔다
const TINT = { can: [0, 65, 215], tube: [0, 60, 195], pump: [0, 60, 195], jug: [0, 215, 140], tin: [0, 290, 160], pad: [0, 225], tissue: [0, 290, 140], carton: [0, 290], shampoo: [0, 215, 280], treat: [0, 60, 300], diaper: [0, 290], dish: [0, 60] };
export const tint = g => { const t = !g.p && TINT[art(g)] || [0]; return t[(+g.id >> 1) % t.length]; };
/** 상품이 아닌 그림: trophy coins piggy calendar tag lens note shelf */
export const PROPS = ['trophy', 'coins', 'piggy', 'calendar', 'tag', 'lens', 'note', 'shelf'];
const file = g => picUrl('goods/' + art(g));
/** 물건 그림. 화면을 바꿀 때 dress()로 옷만 갈아입힌다 */
export const pic = (g, cls = 'pic') => `<img class="${cls}" src="${file(g)}" width="300" height="300" alt="" loading="lazy" draggable="false"${tint(g) ? ` style="filter:hue-rotate(${tint(g)}deg)"` : ''}>`;
export const dress = (i, g) => { i.src = file(g); i.style.filter = tint(g) ? `hue-rotate(${tint(g)}deg)` : ''; };

/** 물건 그림의 위, 아래 여백(%). 덥수가 물고 얹는 자리를 맞춘다 */
const SEAT = { bowl: 14, curry: 14, bread: 18, calendar: 14, cheese: 9, medi: 12, packet: 20, soap: 21, tin: 8, tissue: 15, tofu: 33, tray: 12, tub: 33, wrap: 26, roll: 6, butter: 16, packet2: 14, packet3: 14, rice: 12, cutlet: 29, pie: 7, fish: 24, capsule: 21, kimchi: 20, wipe: 41 };
export const thing = (src, hue) => ({ src, hue: +hue || 0, top: SEAT[src.match(/(\w+)\.webp/)?.[1]] ?? 4, low: 1, torn: `${base}img/torn.svg` });
export const toy = g => thing(file(g), tint(g));

const I = { index: '<path d="M4 11l8-7 8 7v9H4z"/>', back: '<path d="M14 5l-7 7 7 7"/>', quiz: '<path d="M7 4v3M17 4v3M4 6h16v14H4z"/><path d="M9 14l2 2 4-4"/>', find: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', keep: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 114 2c-1 .7-1.500 1.200-1.500 2M12 17h.01"/>', send: '<path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7"/>', down: '<path d="M7 10l5 5 5-5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', go: '<path d="M10 6l6 6-6 6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0013 0M12 18v3"/>', sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/>', mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 10l5 5M21 10l-5 5"/>' };
export const icon = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
/** 물음표. 누르면 그 자리의 설명만 연다 */
export const help = (k, t) => `<button type="button" class="q" data-help="${k}" aria-label="${t} 설명 보기">${icon('help')}</button>`;
