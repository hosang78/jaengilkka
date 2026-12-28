"""GenRank 답변 원문에서 '어느 AI가 어느 질문에서 이 제품군을 말했는지'만 뽑는다. 원문은 남기지 않는다.

그 종류를 물은 질문의 답만 센다. 키친타월을 물은 답에 나온 크리넥스를 화장지에 더하지 않는다.
이름이 나왔는지만 보고, 좋게 말했는지는 가르지 않는다. 그래서 화면에는 '권한'이 아니라 '말한'이라고 쓴다.
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lines import LINES  # noqa: E402

# 질문에 이 말이 있으면 이 분류의 상품만 잇는다. 위에서부터 먼저 맞는 것을 쓴다
TOPIC = [
    (r"키친타월", "키친타월"), (r"미용티슈", "미용티슈"), (r"화장지|휴지", "화장지"), (r"물티슈", "물티슈"), (r"기저귀", "종이기저귀"),
    (r"치약|잇몸|시린 이", "치약"), (r"칫솔", "칫솔"), (r"구강청결제", "구강청결제"), (r"염색약", "염색약"), (r"트리트먼트", "트리트먼트"),
    (r"샴푸", "샴푸"), (r"헤어케어", "샴푸|트리트먼트"), (r"바디워시", "바디워시"), (r"바디케어", "바디워시|비누|로션"),
    (r"섬유유연제", "섬유유연제"), (r"주방세제", "주방세제"), (r"욕실|곰팡이", "청소용세제|살균소독제"), (r"세탁세제", "세탁세제"), (r"세제와 청소", "세제|유연제|소독제"),
    (r"버터", "버터"), (r"락토프리|유제품", "우유|발효유|치즈|버터"), (r"요구르트|요거트", "발효유"), (r"두유|식물성", "두유"),
    (r"탄산수", "탄산수"), (r"제로 (탄산|음료)", "콜라|사이다"), (r"탄산음료와 주스", "콜라|사이다|주스|탄산수"), (r"주스", "주스"), (r"생수", "생수"),
    (r"수분 보충|전해질", "이온음료"), (r"에너지 드링크|피로회복|스포츠 음료", "에너지음료|비타민음료|이온음료"), (r"음료 브랜드", "콜라|사이다|이온음료|에너지음료|탄산수|주스"),
    (r"젤리", "젤리"), (r"초콜릿|캔디", "초콜릿|젤리|사탕"), (r"아이스크림|젤라또|파인트", "아이스크림|빙과류"), (r"감자칩", "스낵과자"), (r"과자|스낵", "스낵과자|초코파이류|에너지바|초코바|크래커"),
    (r"시리얼", "시리얼"), (r"그래놀라|오트밀", "시리얼"), (r"셰이크", "단백질음료"), (r"매운 라면|저칼로리 라면", "라면"),
    (r"즉석밥", "즉석밥"), (r"냉동식품", "냉동|핫도그|너겟|볶음밥"), (r"간편식", "라면|즉석|컵밥|냉동만두|국.탕|너겟|돈가스|볶음밥|우동|냉면|떡볶이"),
    (r"캡슐 커피", "캡슐커피"), (r"컵커피", "캔커피"), (r"스틱 커피|디카페인|홈카페|커피 브랜드", "커피믹스|캡슐커피"), (r"김치|깍두기", "포기김치"),
    (r"간장", "간장"), (r"된장이나 고추장", "된장|고추장"), (r"드레싱", "드레싱"), (r"코인육수|조미료", "혼합조미료|간장|고추장|된장|마요네즈|케첩"), (r"소스", "쌈장|드레싱"),
    (r"식품 브랜드", "라면|즉석밥|우유|포기김치|두유"),
]


# 소비자원 조사에 없는 변형(제로, 저당, 백김치 등)을 묻는 질문은 상품과 잇지 않는다
SKIP = r"제로|저당|무가당|저칼로리|디카페인|락토프리|백김치|깍두기|캡슐 세탁|노워시|단백질 과자"


# GenRank의 model_id → 화면에 쓰는 이름. 많이 쓰는 순서
AIS = [("openai/", "ChatGPT"), ("google/", "Gemini"), ("anthropic/", "Claude"), ("naver-ai-overview", "네이버 AI 브리핑"), ("naver-ai-mode", "네이버 AI탭"),
       ("google-ai-overview", "구글 AI 개요"), ("google-ai-mode", "구글 AI 모드"), ("copilot", "Copilot")]


def ai_name(m):
    return next((n for k, n in AIS if k in m), m.split("/")[-1])


def in_order(names):
    o = [n for _, n in AIS]
    return sorted(set(names), key=lambda n: (o.index(n) if n in o else 99, n))


def clean(t):
    return re.sub(r"https?://[^\s)\]]+", "", t or "")


# 가성비가 좋다고 한 말만 모은다. 비싸다, 할인할 때만, 다른 물건과 견준 말은 뺀다
CHEAP = r"가성비|가격 ?대비 ?(만족|가치)|경제적|합리적인 가격|저렴하게 언급"
NOT = r"떨어|비싸|비싼|높으나|들쭉|정가|할인|행사|쿠폰|에 비해|\]\(|\]\s*$|덜 경제|피크|지역/특화"
# 조사 상품과 이름만 같고 다른 물건. 이 말이 함께 있으면 잇지 않는다
OTHER = {"핫식스": r"킹|제로", "하기스": r"보송|베베|네이처|맥스|[가-힣]*라인", "온더바디": r"로션", "해피바스": r"로션", "도브": r"도브[^,.]{0,12}(?:로션|비누)", "미쟝센": r"세럼|트리트먼트",
         "서울우유": r"버터|요거트|요구르트|순수무가당|위탁|가공유", "순창 장류": r"해표", "빅토리아 탄산수": r"과일맛|청포도", "종가 김치": r"노리면"}


SALE_WORD = r"할인|행사|세일|특가|타임딜|1\+1|2\+1"


# "가성비만 보면 가, 무난한 것은 나"에서 가성비가 좋다고 한 것은 가뿐이다
IF = r"가성비[가-힣]{0,2} ?(?:보면|생각하면|따지면|고려하면|중시한다면|중시하면)"


# AI가 콕 집어 말한 맛·종류. 조사 상품 이름에 없으면 다른 제품으로 본다. 새로 보이면 여기에 더한다
VARIANT = r"리밸런싱|화이트피치|클린앤리프레시|덴탈 ?화이트|미백|플레인|레몬|매운맛|순한맛|저지방|무지방|제로|실내건조|초고농축|센서티브|센스티브|뷰티 ?너리싱|딥 ?모이스처"
UNIT = {"kg": ("G", 1000), "g": ("G", 1), "L": ("ML", 1000), "l": ("ML", 1000), "리터": ("ML", 1000), "mL": ("ML", 1), "ml": ("ML", 1), "ML": ("ML", 1), "롤": ("LO", 1)}


def spec(s, name):
    """이름 바로 뒤에서 AI가 집어 말한 용량, 맛, 묶음. 견주려면 조사 상품과 같아야 한다"""
    m = re.search(name, s)
    tail = re.split(r",\s|\.\s|[·;/]|와 |과 (?=[가-힣])", s[m.end():m.end() + 34])[0] if m else ""
    x = {}
    size = [[UNIT[u][0], float(n) * UNIT[u][1]] for n, u in re.findall(r"(\d+(?:\.\d+)?) ?(kg|mL|ml|ML|리터|L|롤|g)(?![a-zA-Z당])", tail)]
    if size:
        x["s"] = size
    if v := [re.sub(" ", "", w) for w in re.findall(VARIANT, tail)]:
        x["v"] = v
    if re.search(r"\d종|세트|묶음|박스", tail):
        x["b"] = 1
    return x


def same(x, g):
    """AI가 말한 것이 이 조사 상품과 같은 제품인지"""
    name, unit, q = g["goodName"].replace(" ", ""), g.get("goodUnitDivCode", ""), float(g.get("goodTotalCnt") or 0)
    # "매운맛"은 그 라면의 설명일 때가 많아, 상품이 순한맛일 때만 다른 제품으로 본다(반대도 같다)
    other = {"매운맛": "순한맛", "순한맛": "매운맛"}
    if x.get("b") or any(other.get(v, "") in name if v in other else v not in name for v in x.get("v", [])):
        return False
    wet = lambda u: "w" if u in ("G", "ML") else u  # noqa: E731
    return all(wet(u) != wet(unit) or abs(n - q) <= .15 * q for u, n in x.get("s", []))


def quote(t, name, at):
    """화면에 옮길 짧은 한마디. 이름과 가성비라는 말이 함께 보이게 자른다"""
    t = re.sub(r"\[\d+\]|\[강조 표시 (시작|끝)\]|[*#`_]+|➡️", "", t)
    t = re.sub(r"^\s*(?:[-•|]|\d+\.)\s*", "", t.strip()).strip(" |-")
    t = re.sub(r"\s{2,}", " ", re.sub(r"\s*\|\s*", ", ", t))
    if len(t) <= 54:
        return t
    w = re.search(at, t)
    n = min(re.finditer(name, t), key=lambda m: abs(m.start() - w.start()))
    lo, hi = min(n.start(), w.start()), max(n.end(), w.end())

    def cut(i, j, keep):
        i = 0 if i <= 3 else (t.rfind(" ", 0, i) + 1)
        j = len(t) if j >= len(t) - 3 else max(t.rfind(" ", 0, j), keep)
        return ("…" if i else "") + t[i:j].strip(" ,·") + ("…" if j < len(t) else "")
    if hi - lo <= 40:
        return cut(lo, lo + 52, hi)[:80]
    return (t[n.start():n.end()] + "… " + cut(w.start(), w.start() + 32, w.end()).lstrip("…"))[:80]  # 이름이 한참 뒤에 나와도 그 사이를 다 옮기지 않는다


def claims(said, name, pat):
    """이 답들에서 가성비가 좋다고 말한 AI와 그 말"""
    out = {}
    for ai, t in said:
        for line in t.replace("**", "").split("\n"):
            for s in re.split(r"(?<=[다요음됨함]\.)\s+|(?<=[!?])\s+", line):
                if not (re.search(CHEAP, s) and re.search(pat, s)) or re.search(NOT, s) or (name in OTHER and re.search(OTHER[name], s)):
                    continue
                c = re.search(IF, s)
                if c and not re.search(pat, re.split(r"[,.]", s[c.end():])[0]):
                    continue
                x = quote(s, pat, CHEAP)
                good = lambda q: (bool(re.search(pat, q)), "…" not in q, -len(q))  # noqa: E731
                if ai not in out or good(x) > good(out[ai][0]):
                    out[ai] = [x, spec(s, pat)]
    return out


def derive(results, goods, kinds):
    """results: /questions/results 의 결과 묶음 → 화면에 쓸 만큼만"""
    kind = {g["goodId"]: kinds.get(g["goodSmlclsCode"], "") for g in goods}
    ids = {n: [g["goodId"] for g in goods if any(s in g["goodName"] for s in subs)] for n, _, subs in LINES}
    lines, qs, answers, ais, tip = {}, [], 0, set(), [0, 0]
    for q in results:
        text, slug = q["question"]["text"], q["question"]["slug"]
        said = [(ai_name(a["model_id"]), clean(a.get("response_text"))) for a in q["responses"] if a.get("response_text")]
        answers += len(said)
        ais |= {m for m, _ in said}
        # 물건 이름을 말한 답과, 그 가운데 할인 이야기가 한마디라도 든 답
        named = [t for _, t in said if any(re.search(p, t) for _, p, _ in LINES)]
        tip = [tip[0] + len(named), tip[1] + sum(bool(re.search(SALE_WORD, t)) for t in named)]
        want = None if re.search(SKIP, text) else next((k for p, k in TOPIC if re.search(p, text)), None)
        items = []
        for name, pat, _ in LINES:
            who = [m for m, t in said if re.search(pat, t)]
            if not who:
                continue
            fit = [i for i in ids[name] if want and re.search(want, kind[i])]
            for k in sorted({kind[i] for i in fit}):
                x = lines.setdefault(name, {}).setdefault(k, {"a": 0, "m": [], "q": []})
                x["a"] += len(who)
                x["m"] = in_order(x["m"] + who)
                x["q"].append([slug, text, len(who)])
                # GenRank가 답에서 뽑아 둔 이름 가운데 이 제품군인 것. 그 이름의 GenRank 페이지로 잇는다
                for e in (e for a in q["responses"] for e in a.get("entities") or [] if e.get("slug") and re.search(pat, e.get("name") or "")):
                    x.setdefault("b", {}).setdefault(e["slug"], [0, e["name"]])[0] += 1
                for ai, (t, sp) in claims(said, name, pat).items():
                    if re.search(r"액체", t) and "가루" in k:
                        continue
                    old = x.setdefault("v", {}).get(ai)
                    if not old or ("가성비" in text and "가성비" not in old[2]) or ("…" in old[0] and "…" not in t):
                        x["v"][ai] = [t, slug, text, sp]
            if fit:
                items.append({"line": name, "n": len(who), "g": fit})
        if len(items) >= 2:
            qs.append({"s": slug, "t": text, "c": (q["question"].get("categories") or [q.get("from")])[0], "n": len(said), "i": sorted(items, key=lambda i: -i["n"])})
    for x in (k for v in lines.values() for k in v.values()):
        if "v" in x:
            x["v"] = [[ai, *x["v"][ai]] for ai in in_order(x["v"])]
        x["q"] = sorted(x["q"], key=lambda r: -r[2])[:3]
        # 가장 자주 나온 이름. 같으면 짧은 이름. 한 번만 나온 이름은 다른 물건일 수 있어 잇지 않는다
        if (top := min(((-n, len(name), slug, name) for slug, (n, name) in x.pop("b", {}).items()), default=(0,)))[0] < -1:
            x["b"] = top[2:]
    return {"week": max(q["week_start"] for q in results), "nq": len(results), "na": answers, "ais": in_order(ais), "tip": tip, "lines": lines, "qs": qs}


def fits(text, name, ids, kind):
    """이 질문에서 이 제품군이 가리키는 상품 번호. 질문이 묻는 종류의 상품만 잇는다"""
    want = None if re.search(SKIP, text) else next((k for p, k in TOPIC if re.search(p, text)), None)
    return [i for i in ids[name] if want and re.search(want, kind[i])]


def week_of(results, goods, kinds):
    """한 주의 답에서 '어느 질문에 어느 AI가 답했고 어느 제품군을 말했는지'만 남긴다. 답의 글은 남기지 않는다.

    {질문: {"on": [답한 AI 번호], "say": {제품군: [말한 AI 번호]}}}. AI 번호는 AIS 의 순서다.
    """
    kind = {g["goodId"]: kinds.get(g["goodSmlclsCode"], "") for g in goods}
    ids = {n: [g["goodId"] for g in goods if any(s in g["goodName"] for s in subs)] for n, _, subs in LINES}
    no = {n: i for i, (_, n) in enumerate(AIS)}
    out = {}
    for q in results:
        text, said = q["question"]["text"], {}
        if re.search(SKIP, text) or not any(re.search(p, text) for p, _ in TOPIC):
            continue
        for a in q.get("responses") or []:
            if a.get("response_text") and ai_name(a["model_id"]) in no:
                said[no[ai_name(a["model_id"])]] = clean(a["response_text"])
        if not said:
            continue
        say = {name: sorted(i for i, t in said.items() if re.search(pat, t)) for name, pat, _ in LINES if fits(text, name, ids, kind)}
        out[q["question"]["slug"]] = {"on": sorted(said), "say": {k: v for k, v in say.items() if v}}
    return out
