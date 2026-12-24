"""GenRank 답변 원문에서 '어느 질문에서 AI 몇 곳이 이 제품군을 말했는지'만 뽑는다. 원문은 남기지 않는다."""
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


def clean(t):
    return re.sub(r"https?://[^\s)\]]+", "", t or "")


def derive(results, goods, kinds):
    """results: /questions/results 의 결과 묶음 → 화면에 쓸 만큼만"""
    kind = {g["goodId"]: kinds.get(g["goodSmlclsCode"], "") for g in goods}
    ids = {n: [g["goodId"] for g in goods if any(s in g["goodName"] for s in subs)] for n, _, subs in LINES}
    lines, qs, answers = {}, [], 0
    for q in results:
        text, slug = q["question"]["text"], q["question"]["slug"]
        said = [(a["model_id"], clean(a.get("response_text"))) for a in q["responses"] if a.get("response_text")]
        answers += len(said)
        want = None if re.search(SKIP, text) else next((k for p, k in TOPIC if re.search(p, text)), None)
        items = []
        for name, pat, _ in LINES:
            who = [m for m, t in said if re.search(pat, t)]
            if not who:
                continue
            x = lines.setdefault(name, {"a": 0, "m": set(), "q": []})
            x["a"] += len(who)
            x["m"] |= set(who)
            x["q"].append([slug, text, len(who)])
            fit = [i for i in ids[name] if want and re.search(want, kind[i])]
            if fit:
                items.append({"line": name, "n": len(who), "g": fit})
        if len(items) >= 2:
            qs.append({"s": slug, "t": text, "c": (q["question"].get("categories") or [q.get("from")])[0], "n": len(said), "i": sorted(items, key=lambda i: -i["n"])})
    for x in lines.values():
        x["m"] = len(x["m"])
        x["q"] = sorted(x["q"], key=lambda r: -r[2])[:3]
    return {"week": max(q["week_start"] for q in results), "nq": len(results), "na": answers, "lines": lines, "qs": qs}
