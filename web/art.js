// 물건 그림과 아이콘
let base = '';
/** 페이지에서 그림 폴더까지의 길('' 또는 '../') */
export const setBase = b => { base = b || ''; };
// 물건 그림 35종. 앞에 있는 것부터 견준다
export const KIND = [
  ['cup', '컵라면, 컵밥', /컵라면|컵밥|즉석죽|떡볶이|스프/], ['packet', '라면, 면', /라면$|국수|파스타|당면|우동|냉면/], ['bowl', '즉석밥, 덮밥', /즉석밥|볶음밥|덮밥|국\.탕|카레/],
  ['pouch', '냉동, 어묵', /만두|돈가스|너겟|핫도그|유부|어묵|맛살/], ['coffee', '커피, 차', /커피믹스|캡슐|^차$/], ['can', '캔음료, 맥주', /캔커피|맥주|에너지음료|비타민음료|단백질음료/],
  ['bottle', '물, 음료, 술', /생수|탄산수|이온음료|콜라|사이다|주스|소주|막걸리|숙취/], ['carton', '우유, 두유', /우유|두유|발효유|가공유/], ['snack', '과자, 간식', /스낵|크래커|과자|사탕|젤리|^껌|견과|초코파이|맛김/],
  ['choco', '초콜릿, 바', /초콜릿|초코바|에너지바/], ['bar', '아이스크림', /아이스크림|빙과/], ['bread', '빵', /^빵/], ['cbox', '시리얼', /시리얼/], ['sack', '쌀, 가루, 소금', /쌀|밀가루|부침|설탕|소금|고춧|미역|사료/],
  ['oil', '기름, 소스', /식용유|참기름|간장|식초|액젓|물엿|드레싱|케첩|마요/], ['tub', '장, 김치', /된장|고추장|쌈장|김치|단무지/], ['jar', '잼, 병조림', /잼|꿀|조미료|참깨|젓갈|이유식|분유/], ['tin', '통조림, 햄', /참치|과일가공|^햄$/],
  ['cheese', '치즈, 버터', /치즈|버터|마가린/], ['tofu', '두부', /두부/], ['eggs', '계란', /계란/], ['tray', '고기, 생선', /고기|오리|베이컨|소시지|연어/], ['veg', '채소', /배추|^무$|양파|콩나물/],
  ['roll', '휴지', /화장지|키친타월/], ['tissue', '티슈, 청소포', /티슈|청소포/], ['pad', '기저귀, 패드', /기저귀|생리대|패드/], ['jug', '세탁, 청소', /유연제|세탁세제|주방세제|청소용|살균/],
  ['pump', '샴푸, 바디, 로션', /샴푸|트리트|바디|로션|세정|구강/], ['tube', '치약, 크림', /치약|냉이|립밤|선크림|염색/], ['brush', '칫솔, 면도날', /칫솔|면도/], ['soap', '비누', /비누/],
  ['spray', '살충, 탈취, 부탄', /살충|부탄|탈취|습기/], ['wrap', '랩, 호일, 장갑', /호일|^랩$|위생백|장갑/], ['battery', '건전지', /건전지/], ['medi', '반창고, 마스크', /반창고|마스크/],
];
export const kind = c => (KIND.find(k => k[2].test(c)) || ['cbox'])[0];
export const picUrl = k => `${base}img/${k}.webp`;
// 포장 물건은 상품 번호에 따라 색을 돌려, 같은 종류라도 달라 보이게 한다. 먹거리 제 색은 그대로 둔다
const TINT = { can: [0, 65, 215], bottle: [0, 290], tub: [0], tube: [0, 60, 195], pump: [0, 60, 195], jug: [0, 215, 140], tin: [0, 290, 160], pad: [0, 225], tissue: [0, 290, 140], carton: [0, 290] };
export const tint = g => { if (g.c === '주스') return 180; if (g.c === '콜라') return 0; const t = !g.p && TINT[kind(g.c)] || [0]; return t[(+g.id >> 1) % t.length]; };
/** 상품이 아닌 그림: trophy coins piggy calendar tag lens note shelf */
export const PROPS = ['trophy', 'coins', 'piggy', 'calendar', 'tag', 'lens', 'note', 'shelf'];
/** 콜라와 카레는 그림을 따로 쓴다 */
export const COLA = ['cola', 'pepsi', 'curry'];
export const art = g => g.p || (g.c === '콜라' ? COLA[/펩시/.test(g.n) ? 1 : 0] : /카레/.test(g.n) && kind(g.c) === 'bowl' ? COLA[2] : kind(g.c));
const file = g => picUrl('goods/' + art(g));
/** 물건 그림. 화면을 바꿀 때 dress()로 옷만 갈아입힌다 */
export const pic = (g, cls = 'pic') => `<img class="${cls}" src="${file(g)}" width="300" height="300" alt="" loading="lazy" draggable="false"${tint(g) ? ` style="filter:hue-rotate(${tint(g)}deg)"` : ''}>`;
export const dress = (i, g) => { i.src = file(g); i.style.filter = tint(g) ? `hue-rotate(${tint(g)}deg)` : ''; };

const I = { index: '<path d="M4 11l8-7 8 7v9H4z"/>', back: '<path d="M14 5l-7 7 7 7"/>', quiz: '<path d="M7 4v3M17 4v3M4 6h16v14H4z"/><path d="M9 14l2 2 4-4"/>', find: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', keep: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 114 2c-1 .7-1.500 1.200-1.500 2M12 17h.01"/>', send: '<path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7"/>', down: '<path d="M7 10l5 5 5-5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', go: '<path d="M10 6l6 6-6 6"/>' };
export const icon = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
/** 물음표. 누르면 그 자리의 설명만 연다 */
export const help = (k, t) => `<button type="button" class="q" data-help="${k}" aria-label="${t} 설명 보기">${icon('help')}</button>`;
