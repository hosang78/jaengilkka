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
from mention import same  # noqa: E402

D = ROOT / "data"
MARTS = [("이마트", "이마트"), ("롯데슈퍼", "롯데슈퍼"), ("GS더프레시", "GS더프레시"), ("농협", "농협하나로마트"), ("현대백화점", "현대백화점")]
SALE = 0.92       # 그때까지의 보통 값보다 8% 넘게 싸면 할인으로 본다
LONG = 7          # 조사 7번(약 석 달) 넘게 이어지면 할인이 아니라 바뀐 값이다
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


def usual(p):
    """요즘 보통 값: 최근 10번 조사(약 다섯 달)에서 가장 자주 나온 값. 4% 안쪽은 같은 값으로 본다.

    횟수가 같으면 비싼 쪽(할인이 아닌 쪽). 마지막 네 번이 같은 값이면 그 값으로 자리 잡은 것으로 본다.
    """
    near = lambda a, b: abs(a - b) <= .04 * b  # noqa: E731
    if len(p) >= 4 and all(near(x, p[-1]) for x in p[-4:]):
        return p[-1]
    w = p[-10:]
    n = {v: sum(near(x, v) for x in w) for v in w}
    top = max(v for v in n if n[v] == max(n.values()))
    c = collections.Counter(x for x in w if near(x, top))  # 묶음 안에서 실제로 가장 자주 나온 값
    return max(c, key=lambda v: (c[v], v))


def dips(p):
    """할인한 때. 바로 앞 조사보다 내리면서 그때까지의 보통 값보다 8% 넘게 싸졌다가, 다시 오른 구간만 센다.

    값이 오르기 전의 예전 값, 석 달 넘게 이어진 싼 값은 할인이 아니다. 마지막 조사에서 막 내린 것은 할인 중으로 본다.
    """
    out, i = [], 3
    while i < len(p):
        base = usual(p[:i])
        if p[i] <= base * SALE and p[i] <= p[i - 1] * .95:
            k = i
            while k + 1 < len(p) and p[k + 1] <= base * SALE:
                k += 1
            if k - i < LONG:
                out.append((i, k))
            i = k + 1
        else:
            i += 1
    return out


def judge(days, h):
    """한 상품이 한 마트에서 보통 얼마이고, 할인 때 얼마까지 되풀이해 내렸는지.

    많이 살 값 t: 따로 떨어진 할인 두 번 이상에서 나온 값 가운데 가장 낮은 값. 계산으로 만든 값은 쓰지 않는다.
    """
    seen = [d for d in days if d in h]
    if len(seen) < MIN_DAYS or seen[-1] < days[-3]:
        return None
    p = [h[d] for d in seen]
    now, ep = usual(p), dips(p)
    weeks = (date.fromisoformat(seen[-1]) - date.fromisoformat(seen[0])).days / 7
    out = {"u": now, "l": p[-1], "d": seen[-1], "n": len(p), "w": round(weeks), "min": min(p)}
    hit = lambda t: [(a, b) for a, b in ep if min(p[a:b + 1]) <= t * 1.02]  # noqa: E731
    pool = sorted({x for a, b in ep for x in p[a:b + 1] if x <= now * SALE})
    t = next((x for x in pool if len(hit(x)) >= 2), None)
    if t:
        on = hit(t)
        out.update(k="sale", t=t, e=len(on), g=max(2, round(weeks / len(on))))
        out["r"] = round((date.fromisoformat(seen[-1]) - date.fromisoformat(seen[on[-1][1]])).days / 7)
    elif pool:
        out["k"] = "once"
    elif min(p) >= max(p) * SALE:
        out["k"] = "flat"
    else:
        out["k"] = "settled"
    return out


def back_test(days, hist):
    """앞날을 모르는 채로 "기다려 보세요"라고 답했다고 치고, 그 뒤 네 번 조사(약 두 달) 안에 할인 값까지 내렸는지 센다.

    기준(평균 15주에 한 번보다 잦은 할인, 반년 안에 할인)은 web/core.js 의 OFTEN, QUIET 과 같다.
    """
    n = ok = 0
    for h in hist.values():
        seen = [d for d in days if d in h]
        p = [h[d] for d in seen]
        for k in range(16, len(p) - 3):
            j = judge(seen[:k + 1], dict(zip(seen[:k + 1], p)))
            if j and "t" in j and j["g"] <= 15 and j["r"] <= 26 and SALE * j["u"] < p[k] < 1.05 * j["u"]:
                n += 1
                ok += min(p[k + 1:k + 5]) <= j["t"] * 1.02
    return {"n": n, "ok": ok}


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
                # AI가 다른 맛, 다른 용량, 묶음을 말했으면 이 상품의 가성비로 치지 않는다
                all_v = x.pop("v", [])
                v = [q[:4] for q in all_v if same(q[4], g)]
                out[g["goodId"]] = {"line": name, **x, **({"v": v} if v else {}), **({"o": 1} if all_v and not v else {})}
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
    return {"days": days, "week": A["week"], "nq": A["nq"], "na": A["na"], "ais": A["ais"], "marts": MARTS, "bt": back_test(days, hist), "goods": out, "qs": [q for q in qs if len(q["i"]) >= 2]}


if __name__ == "__main__":
    x = build()
    (ROOT / "site").mkdir(exist_ok=True)
    (ROOT / "site/data.json").write_text(json.dumps(x, ensure_ascii=False, separators=(",", ":")))
    c = collections.Counter(j["k"] for g in x["goods"] for j in g["m"].values())
    print(len(x["goods"]), "상품", c, x["days"][-1], x["week"], "AI 언급 상품", sum(bool(g["ai"]) for g in x["goods"]), "기다리기 되짚기", x["bt"])
