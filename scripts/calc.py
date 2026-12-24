"""가격 기록과 GenRank 답변으로 상품·마트별 '쟁일 값'을 계산해 site/data.json 을 만든다."""
import collections
import csv
import gzip
import json
import re
import statistics as st
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from lines import LINES  # noqa: E402

D = ROOT / "data"
MARTS = [("이마트", "이마트"), ("롯데슈퍼", "롯데슈퍼"), ("GS더프레시", "GS더프레시"), ("농협", "농협하나로마트"), ("현대백화점", "현대백화점")]
SALE = 0.92       # 그 무렵 보통 값보다 8% 넘게 싸면 할인으로 본다
MIN_STORES = 3    # 세 지점 넘게 조사된 값만 쓴다
MIN_DAYS = 14     # 조사 14번(약 7개월)은 있어야 판정한다


def load_prices():
    chain = {}
    for s in json.loads((D / "stores.json").read_text()):
        n = s["entpName"].replace(" ", "")
        chain[s["entpId"]] = next((c for c, _ in MARTS if c in n), None)
    days, hist = [], collections.defaultdict(dict)
    for f in sorted((D / "price").glob("*.csv.gz")):
        day = f.name[:10]
        days.append(day)
        t = collections.defaultdict(list)
        for r in csv.reader(gzip.open(f, "rt")):
            if chain.get(r[1]) and int(r[2]) > 0:
                t[r[0], chain[r[1]]].append(int(r[2]))
        for k, v in t.items():
            if len(v) >= MIN_STORES:
                hist[k][day] = round(st.median_low(v))
    return days, hist


def judge(days, h):
    """한 상품이 한 마트에서 언제 얼마나 내렸는지.

    보통 값: 앞뒤 4번 조사에서 위에서 넷째 자리쯤(75번째 백분위) 값. 할인이 잦아도 제값을 잡는다.
    쟁일 값: 따로 떨어진 때 두 번 이상 나온 할인 값 가운데 가장 낮은 값. 계산으로 만든 값은 쓰지 않는다.
    """
    seen = [d for d in days if d in h]
    if len(seen) < MIN_DAYS or seen[-1] < days[-3]:
        return None
    p = [h[d] for d in seen]
    reg = []
    for i in range(len(p)):
        w = sorted(p[max(0, i - 4):i + 5])
        reg.append(w[min(len(w) - 1, int(len(w) * .75))])
    r = [a / b for a, b in zip(p, reg)]
    sale = [x <= SALE for x in r]

    def runs(on):
        return sum(x and (i == 0 or not on[i - 1]) for i, x in enumerate(on))
    weeks = (date.fromisoformat(seen[-1]) - date.fromisoformat(seen[0])).days / 7
    now = reg[-1]
    out = {"u": now, "l": p[-1], "d": seen[-1], "n": len(p), "w": round(weeks)}
    ep = runs(sale)
    # 쟁일 값은 실제로 있었던 할인 값 가운데서만 고른다. 지금 보통 값보다도 싸야 한다
    pool = sorted({a for a, x in zip(p, sale) if x and a <= now * SALE})
    hit = lambda t: [a <= t * 1.02 and x for a, x in zip(p, sale)]  # noqa: E731
    t = next((a for a in pool if runs(hit(a)) >= 2), None)
    if ep == 0:
        out["k"], on = "flat", []
    elif t:
        on = hit(t)
        out.update(k="sale", t=t, e=runs(on), g=max(2, round(weeks / runs(on))))
    elif not pool:
        out["k"], on = "settled", []  # 예전 할인 값이 이제 보통 값이 됐다
    else:
        out["k"], on = "once", [x and a <= now * SALE for a, x in zip(p, sale)]
        if runs(on) > 1:
            out["k"] = "sale"
            out.update(t=max(pool), e=runs(on), g=max(2, round(weeks / runs(on))))
    if any(on):
        out["o"] = [days.index(d) for d, x in zip(seen, on) if x]
    if any(sale):  # 마지막으로 내린 뒤 지난 주 수
        out["r"] = round((date.fromisoformat(seen[-1]) - date.fromisoformat(max(d for d, x in zip(seen, sale) if x))).days / 7)
    out["min"] = min(p)
    return out


def mentions(goods, kind):
    """data/ai.json(제품군과 종류마다 어느 AI가 말했는지)을 상품에 잇는다."""
    A = json.loads((D / "ai.json").read_text())
    out = {}
    for name, _, subs in LINES:
        by = A["lines"].get(name, {})
        for g in goods if by else []:
            x = by.get(kind.get(g["goodSmlclsCode"], {}).get("codeName", ""))
            if x and any(s in g["goodName"] for s in subs):
                x = dict(x)
                # 매운맛을 말한 답을 순한맛에 붙이지 않는다
                v = [q for q in x.pop("v", []) if not ("순한맛" in g["goodName"] and "매운맛" in q[1])]
                out[g["goodId"]] = {"line": name, **x, **({"v": v} if v else {})}
    return out, A


def build():
    goods = json.loads((D / "goods.json").read_text())
    kind = {a["code"]: a for a in json.loads((D / "std_AL.json").read_text())}
    days, hist = load_prices()
    ai, A = mentions(goods, kind)
    out = []
    for g in goods:
        i, m = g["goodId"], {}
        for c, _ in MARTS:
            j = judge(days, hist.get((i, c), {}))
            if j:
                j["p"] = [hist[i, c].get(d, 0) for d in days]
                m[c] = j
        if not m:
            continue
        k = kind.get(g["goodSmlclsCode"], {})
        top = kind.get(k.get("highCode"), {})
        out.append({"id": i, "n": re.sub(r"\s*\(([^)]*)\)$", "", g["goodName"]), "z": (re.search(r"\(([^()]*(?:\([^)]*\))?[^()]*)\)$", g["goodName"]) or [0, ""])[1],
                    "c": k.get("codeName", ""), "h": top.get("codeName", ""),
                    "q": float(g.get("goodTotalCnt") or 0), "b": float(g.get("goodBaseCnt") or 0), "v": g.get("goodUnitDivCode", ""),
                    "ai": ai.get(i), "m": m})
    have = {g["id"] for g in out}
    qs = [{**q, "i": [[g, i["n"]] for i in q["i"] for g in i["g"] if g in have]} for q in A["qs"]]
    return {"days": days, "week": A["week"], "nq": A["nq"], "na": A["na"], "ais": A["ais"], "marts": MARTS, "goods": out, "qs": [q for q in qs if len(q["i"]) >= 2]}


if __name__ == "__main__":
    x = build()
    (ROOT / "site").mkdir(exist_ok=True)
    (ROOT / "site/data.json").write_text(json.dumps(x, ensure_ascii=False, separators=(",", ":")))
    c = collections.Counter(j["k"] for g in x["goods"] for j in g["m"].values())
    print(len(x["goods"]), "상품", c, x["days"][-1], x["week"], "AI 언급 상품", sum(bool(g["ai"]) for g in x["goods"]))
