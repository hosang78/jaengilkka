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
from mention import AIS, fits, same  # noqa: E402

D = ROOT / "data"
MARTS = [("이마트", "이마트"), ("롯데슈퍼", "롯데슈퍼"), ("GS더프레시", "GS더프레시"), ("농협", "농협하나로마트"), ("현대백화점", "현대백화점")]
SALE = 0.92       # 그때까지의 보통 값보다 8% 넘게 싸면 할인으로 본다
LONG = 7          # 조사 7번(약 석 달) 넘게 이어지면 할인이 아니라 바뀐 값이다
MIN_STORES = 3    # 세 지점 넘게 조사된 값만 쓴다
MIN_DAYS = 14     # 조사 14번(약 7개월)은 있어야 판정한다


def load_prices():
    """조사일마다 상품과 마트별 가운데 값, 그리고 할인 스티커: 조사에 "할인"이라고 적힌 지점이 절반 넘는 상품.

    할인 스티커는 꾸준히 적는 마트(스무 개 넘는 상품에 적힌 조사가 열 번 넘는 곳)의 것만 쓴다. 지금은 GS더프레시 한 곳이다.
    deal[마트][조사일][상품] 은 1, 같은 값에 1+1이라고 적은 지점이 한 번이라도 있으면 1+1을 할인으로 적은 것일 수 있어 0.
    """
    chain = {}
    for s in json.loads((D / "stores.json").read_text()):
        n = s["entpName"].replace(" ", "")
        chain[s["entpId"]] = next((c for c, _ in MARTS if c in n), None)
    days, hist, deal, plus = [], collections.defaultdict(dict), collections.defaultdict(dict), collections.defaultdict(set)
    for f in sorted((D / "price").glob("*.csv.gz")):
        day = f.name[:10]
        days.append(day)
        t, y = collections.defaultdict(list), collections.Counter()
        for r in csv.reader(gzip.open(f, "rt")):
            k = r[0], chain.get(r[1])
            if k[1] and int(r[2]) > 0:
                t[k].append(int(r[2]))
                y[k] += r[3] == "Y"
                if r[4] == "Y":
                    plus[k].add(int(r[2]))
        for k, v in t.items():
            if len(v) >= MIN_STORES:
                hist[k][day] = round(st.median_low(v))
                if y[k] * 2 > len(v):
                    deal[k[1]].setdefault(day, {})[k[0]] = 1
    deal = {c: {d: x for d, x in a.items() if len(x) >= 20} for c, a in deal.items()}
    deal = {c: a for c, a in deal.items() if len(a) >= 10}
    for c, a in deal.items():
        for d, x in a.items():
            for i in x:
                x[i] = int(all(abs(hist[i, c][d] - e) > .01 * e for e in plus[i, c]))
    return days, hist, deal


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

    두 달은 61일로 자른다. 기준(평균 15주에 한 번보다 잦은 할인, 반년 안에 할인)은 web/core.js 의 OFTEN, QUIET 과 같다.
    """
    n = ok = 0
    for h in hist.values():
        seen = [d for d in days if d in h]
        p = [h[d] for d in seen]
        for k in range(16, len(p) - 3):
            j = judge(seen[:k + 1], dict(zip(seen[:k + 1], p)))
            if j and "t" in j and j["g"] <= 15 and j["r"] <= 26 and max(SALE * j["u"], j["t"] * 1.04) < p[k] < 1.05 * j["u"]:
                n += 1
                soon = [p[i] for i in range(k + 1, k + 5) if i < len(p) and (date.fromisoformat(seen[i]) - date.fromisoformat(seen[k])).days <= 61]
                ok += bool(soon) and min(soon) <= j["t"] * 1.02
    return {"n": n, "ok": ok}


def deal_kind(p):
    """할인 스티커가 붙은 날의 값(p의 마지막)이 그날까지의 평소 값과 견줘 어떤지. web/core.js 의 dealKind 와 같은 자를 쓴다"""
    u, x = usual(p), p[-1]
    return "up" if x > u * 1.02 else "same" if x >= u * .98 else "bit" if x > u * SALE else "real"


AGE = (0, 31, 61, 92)  # 스티커가 처음 보인 날, 한 달, 두 달, 석 달 안. 다섯째는 석 달 넘게


def old(h, on, i):
    """마지막 스티커가 처음 보인 날부터 지난 날. 스티커를 적지 않은 조사일은 건너뛴다"""
    a = [d for d in sorted(h) if d in on]
    k = max((n for n, d in enumerate(a) if on[d].get(i)), default=None)
    if k is None:
        return 0
    n = k
    while n and i in on[a[n - 1]]:
        n -= 1
    return (date.fromisoformat(a[k]) - date.fromisoformat(a[n])).days


def deal_record(days, hist, deal, ids):
    """AI가 추천한 물건(ids)에 할인 스티커가 붙은 때를 모두 센다. 그날까지의 값만 보고, 값이 다섯 번은 쌓인 때부터.

    n 붙은 때, real 정말 쌌던 때, bit 조금 쌌던 때, same 평소 값 그대로, up 평소보다 비쌌던 때, days [날, 정말 쌌던 물건, 붙은 물건].
    age 는 스티커가 처음 보인 뒤 지난 날로 나눈 [붙은 때, 정말 쌌던 때] 다섯. 첫 조사부터 붙어 있어 언제 붙었는지 모르는 것은 석 달이 넘은 뒤에만 센다.
    """
    n, by, age = collections.Counter(), {}, [[0, 0] for _ in range(len(AGE) + 1)]
    for c, on in deal.items():
        for i in sorted(ids):  # 차례가 돌릴 때마다 달라지지 않게
            h = hist.get((i, c), {})
            seen = [d for d in days if d in h]
            asked = [d for d in seen if d in on]  # 스티커를 적지 않은 조사일은 건너뛴다
            for d in seen[4:]:
                if not on.get(d, {}).get(i):
                    continue
                k = deal_kind([h[x] for x in seen if x <= d])
                n[k] += 1
                row = by.setdefault(d, [d, [], []])
                row[2].append(i)
                if k == "real":
                    row[1].append(i)
                j = asked.index(d)
                while j and i in on[asked[j - 1]]:
                    j -= 1
                gone = (date.fromisoformat(d) - date.fromisoformat(asked[j])).days
                at = sum(gone > x for x in AGE)
                if j or at == len(AGE):
                    age[at][0] += 1
                    age[at][1] += k == "real"
    return {"m": list(deal), "on": {c: sorted(a) for c, a in deal.items()}, "n": sum(n.values()), **{k: n[k] for k in ("real", "bit", "same", "up")}, "age": age, "days": [by[d] for d in sorted(by)]}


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


def said_by_week(goods, kind):
    """주마다 어느 AI가 이 제품군을 말했는지. 지난주와는 두 주 모두 답이 있는 질문과 AI끼리만 견준다."""
    text = json.loads((D / "asks.json").read_text())
    W = {f.stem: json.loads(f.read_text()) for f in sorted((D / "weeks").glob("*.json"))}
    top = max((len(w) for w in W.values()), default=0)
    W = {k: w for k, w in W.items() if sum(bool(x["on"]) for x in w.values()) >= .8 * top}
    weeks = sorted(W)[-9:]
    # 중간에 빠진 주가 있으면 그 앞은 쓰지 않는다
    while any((date.fromisoformat(b) - date.fromisoformat(a)).days != 7 for a, b in zip(weeks, weeks[1:])):
        weeks = weeks[1:]
    # 이번 주에 잰 AI끼리만 견준다. 예전에는 AI가 여덟이던 주도 있다
    now_ai = {i for x in W[weeks[-1]].values() for i in x["on"]} if weeks else set()
    names = {g["goodId"]: kind.get(g["goodSmlclsCode"], {}).get("codeName", "") for g in goods}
    ids = {n: [g["goodId"] for g in goods if any(s in g["goodName"] for s in subs)] for n, _, subs in LINES}
    out, change = {}, {"new": [], "gone": [], "each": [[] for _ in weeks[1:]]}

    def told(line, mine, w0, w1):
        """앞 주와 뒤 주에 이 물건을 말한 AI. 두 주 모두 답이 있는 질문과 AI끼리만 본다."""
        was, now = set(), set()
        for s in mine:
            a, b = W[w0].get(s), W[w1].get(s)
            if a and b:
                both = set(a["on"]) & set(b["on"]) & now_ai
                was |= both & set(a["say"].get(line, []))
                now |= both & set(b["say"].get(line, []))
        return was, now

    for line in ids:
        ask = {s: {names[i] for i in fits(t, line, ids, names)} for s, t in text.items()}
        for k in sorted({names[i] for i in ids[line]}):
            mine = [s for s in ask if k in ask[s]]
            if not mine:
                continue
            row = []
            for w in weeks:
                on = [s for s in mine if W[w].get(s, {}).get("on")]
                row.append(sum(1 << i for i in {i for s in on for i in W[w][s]["say"].get(line, [])} & now_ai) if on else -1)
            x, pairs = {"w": row}, [told(line, mine, *p) for p in zip(weeks, weeks[1:])]
            for a, (was, now) in zip(change["each"], pairs):
                if now and not was:
                    a.append([line, k])
            if pairs and any(row[-2:]):
                was, now = pairs[-1]
                x["up"], x["dn"] = sorted(now - was), sorted(was - now)
                if now and not was:
                    change["new"].append([line, k])
                if was and not now and not row[-1]:
                    change["gone"].append([line, k, len(was)])
            out[line, k] = x
    return weeks, out, change


def build():
    goods = json.loads((D / "goods.json").read_text())
    kind = {a["code"]: a for a in json.loads((D / "std_AL.json").read_text())}
    days, hist, deal = load_prices()
    ai, A = mentions(goods, kind)
    weeks, by, change = said_by_week(goods, kind)
    newest = {c: max(d for (_, m), h in hist.items() if m == c for d in h) for c in deal}
    out = []
    for g in goods:
        i, m = g["goodId"], {}
        for c, _ in MARTS:
            j = judge(days, hist.get((i, c), {}))
            if j:
                j["p"] = [hist[i, c].get(d, 0) for d in days]
                if on := sum(i in x for x in deal.get(c, {}).values()):
                    j["s"] = [on, deal[c].get(newest[c], {}).get(i, 0) if j["d"] == newest[c] else 0, old(hist[i, c], deal[c], i)]  # 할인 스티커가 붙었던 조사 수, 그 마트의 마지막 조사에도 붙어 있는지
                m[c] = j
        if not m:
            continue
        k = kind.get(g["goodSmlclsCode"], {})
        top = kind.get(k.get("highCode"), {})
        out.append({"id": i, "n": re.sub(r"\s*\(([^)]*)\)$", "", g["goodName"]), "z": (re.search(r"\(([^()]*(?:\([^)]*\))?[^()]*)\)$", g["goodName"]) or [0, ""])[1],
                    "c": k.get("codeName", ""), "h": top.get("codeName", ""),
                    "q": float(g.get("goodTotalCnt") or 0), "b": float(g.get("goodBaseCnt") or 0), "v": g.get("goodUnitDivCode", ""),
                    "ai": {**ai[i], **by.get((ai[i]["line"], k.get("codeName", "")), {})} if i in ai else None, "m": m})
    have = {g["id"] for g in out}
    qs = [{**q, "i": [[g, i["n"]] for i in q["i"] for g in i["g"] if g in have]} for q in A["qs"]]

    def one(line, k, now=False):
        """말이 바뀐 제품군마다 파는 마트가 많은 상품 하나를 대표로 보인다. now면 이번 주 답에 이 이름으로 이어진 상품만"""
        subs = next(s for n, _, s in LINES if n == line)
        a = [g for g in out if g["c"] == k and any(s in g["n"] for s in subs) and not (now and (g["ai"] or {}).get("line") != line)]
        return max(a, key=lambda g: len(g["m"]))["id"] if a else None

    # 이번 주 답이 모자라 지난주끼리만 견줄 수 있으면, 새로 나왔다고 하지 않는다
    if weeks and weeks[-1] != A["week"]:
        change = {"new": [], "gone": [], "each": []}
    moved = {"new": [[i] for x in change["new"] if (i := one(*x, now=True))], "gone": [[i, *x[2:]] for x in change["gone"] if (i := one(*x[:2]))]}
    # 주마다 새로 추천된 물건 수. 마지막이 이번 주
    moved["each"] = [sum(bool(one(*x)) for x in a) for a in change["each"][:-1]] + [len(moved["new"])] * bool(change["each"])
    # 그 주마다 새로 추천된 물건
    moved["weeks"] = [[w, list(dict.fromkeys(i for x in a if (i := one(*x))))] for w, a in zip(weeks[1:], change["each"][:-1])]
    return {"weeks": weeks, "names": [n for _, n in AIS], "moved": moved, "tip": A.get("tip"), "days": days, "week": A["week"], "nq": A["nq"], "na": A["na"], "ais": A["ais"], "marts": MARTS, "bt": back_test(days, hist), "deal": deal_record(days, hist, deal, {g["id"] for g in out if g["ai"]}), "goods": out, "qs": [q for q in qs if len(q["i"]) >= 2]}


def past(x):
    """지난 조사일마다 그날까지의 기록만으로 만든 판정 재료. AI 답에 나온 상품만.

    마트마다 조사가 나오는 날이 다르므로, 마지막 조사가 나온 마트로만 맞춰 센다. 그래야 지난 날과 지금을 견줄 수 있다.
    """
    days, hist, _ = load_prices()
    last = [c for c, _ in MARTS if any(g["m"].get(c, {}).get("d") == days[-1] for g in x["goods"])]
    out = []
    for n in range(MIN_DAYS, len(days)):
        ds, m = days[:n], {}
        for g in x["goods"]:
            if g["ai"]:
                t = {c: {**j, "p": [hist[g["id"], c].get(d, 0) for d in ds]} for c in last
                     if (j := judge(ds, {d: p for d, p in hist.get((g["id"], c), {}).items() if d in ds}))}
                if t:
                    m[g["id"]] = t
        out.append({"days": ds, "m": m})
    return out


if __name__ == "__main__":
    x = build()
    (ROOT / ".cache").mkdir(exist_ok=True)
    (ROOT / ".cache/past.json").write_text(json.dumps(past(x), ensure_ascii=False, separators=(",", ":")))
    (ROOT / "site").mkdir(exist_ok=True)
    (ROOT / "site/data.json").write_text(json.dumps(x, ensure_ascii=False, separators=(",", ":")))
    c = collections.Counter(j["k"] for g in x["goods"] for j in g["m"].values())
    print(len(x["goods"]), "상품", c, x["days"][-1], x["week"], "AI 언급 상품", sum(bool(g["ai"]) for g in x["goods"]), "기다리기 되짚기", x["bt"], "할인 스티커", {k: v for k, v in x["deal"].items() if k != "days"}, [len(a) for a in x["deal"]["days"][-1][1:]] if x["deal"]["days"] else "")
