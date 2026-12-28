"""앞으로 올 가격 조사와 AI 답을 흉내 내, 사람이 없어도 자동 갱신이 멈추지 않는지 본다.

다음 조사 한 번부터 여덟 번(약 넉 달)까지를 여섯 가지 방법으로 지어내 임시 폴더에서 계산, 페이지 만들기, 검사를 모두 돌린다. 저장소는 건드리지 않는다.
할인 스티커도 함께 지어낸다: 예전 조사와 같음, 지난번 그대로, 아무 데나, 하나도 안 적힘, 모두 붙음. 마지막 하나는 스티커 기록이 통째로 없을 때.
다음 주 AI 답도 일곱 가지로 지어낸다: 물건이 빠짐, 말한 AI가 바뀜, 지난주와 같음(새 추천 없음), 모두 새 추천, AI 하나가 답하지 않음, 물건이 거의 없음, 가성비 이야기가 없음.
python3 test/future.py      (서른두 가지, 두 개씩 돌려 약 6분)
python3 test/future.py 100  (다른 우연으로 한 번 더)
"""
import concurrent.futures as cf
import itertools
import json
import random
import shutil
import subprocess
import sys
import tempfile
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import calc  # noqa: E402
from mention import AIS  # noqa: E402

DAYS, HIST, DEAL = calc.load_prices()
SEED = int(sys.argv[1]) if len(sys.argv) > 1 else 0

NEXT = {
    "예전 조사 하나가 되풀이됨": lambda p, day, r: day,
    "지난 반년 값 가운데 아무 값": lambda p, day, r: r.choice(p[-14:]),
    "마지막 값에서 40% 싸거나 20% 비싸게": lambda p, day, r: round(p[-1] * r.choice([.6, .75, .85, .9, .93, .95, 1, 1, 1, 1.03, 1.08, 1.2]) / 10) * 10,
    "열에 셋은 조사에서 빠짐": lambda p, day, r: None if r.random() < .3 else p[-1],
    "모두 가장 비쌌던 값": lambda p, day, r: max(p),
    "모두 가장 쌌던 값": lambda p, day, r: min(p),
}
LABEL = {  # 그날 할인 스티커가 붙은 상품. has 조사된 상품, back 예전 조사의 스티커, last 지난번 스티커
    "예전 조사 하나가 되풀이됨": lambda has, back, last, r: back,
    "지난 반년 값 가운데 아무 값": lambda has, back, last, r: {i: int(r.random() < .95) for i in has if r.random() < .3},
    "마지막 값에서 40% 싸거나 20% 비싸게": lambda has, back, last, r: {i: 1 for i in has if r.random() < .6},
    "열에 셋은 조사에서 빠짐": lambda has, back, last, r: last,
    "모두 가장 비쌌던 값": lambda has, back, last, r: {},
    "모두 가장 쌌던 값": lambda has, back, last, r: dict.fromkeys(has, 1),
}
NONE = "할인 스티커 기록이 없음"
PLAN = [(k, i, n) for k in NEXT for i, n in enumerate((1, 1, 2, 8))] + [(NONE, 0, 0)]


def each(W, f):
    """질문마다 물건을 말한 AI의 번호를 바꾼다"""
    for x in W.values():
        x["say"] = {k: a for k, v in x["say"].items() if (a := f(k, v, x["on"]))}


def quiet(W, i):
    for x in W.values():
        x["on"] = [j for j in x["on"] if j != i]
    each(W, lambda k, v, on: [j for j in v if j != i])


def fewer(W, r, share):
    keep = {k for x in W.values() for k in x["say"] if r.random() < share}
    each(W, lambda k, v, on: v if k in keep else [])


ANSWER = {  # 다음 주에 AI가 말한 것. W 질문마다 답한 AI와 물건을 말한 AI, P 지난주, A data/ai.json
    "AI 답: 물건 열에 셋이 빠짐": lambda W, P, A, r: fewer(W, r, .7),
    "AI 답: 말한 AI가 아무렇게나 바뀜": lambda W, P, A, r: each(W, lambda k, v, on: [j for j in on if r.random() < .3]),
    "AI 답: 지난주와 똑같음": lambda W, P, A, r: None,
    "AI 답: 모두 새 추천": lambda W, P, A, r: each(P, lambda k, v, on: []),
    "AI 답: AI 하나가 답하지 않음": lambda W, P, A, r: quiet(W, 5),
    "AI 답: 물건이 거의 없음": lambda W, P, A, r: fewer(W, r, .15),
    "AI 답: 가성비 이야기가 없음": lambda W, P, A, r: [x.pop("v", 0) for v in A["lines"].values() for x in v.values()],
}


def run(job):
    kind, seed, n = job
    r, days, hist, deal = random.Random(f"{kind}{SEED + seed}"), list(DAYS), {k: dict(h) for k, h in HIST.items()}, {c: dict(a) for c, a in DEAL.items()} if kind != NONE else {}
    for _ in range(n):
        days.append((date.fromisoformat(days[-1]) + timedelta(days=14)).isoformat())
        back = r.choice(DAYS[8:])
        for h in hist.values():
            p = list(h.values())
            v = NEXT[kind](p, h.get(back), r) if len(p) > 4 else None
            if v:
                h[days[-1]] = v
        for c, a in deal.items():
            has = {i for (i, m), h in hist.items() if m == c and days[-1] in h}
            x = {i: v for i, v in LABEL[kind](has, DEAL[c].get(back, {}), a[max(a)], r).items() if i in has}
            if x:  # 하나도 안 적힌 조사일은 스티커를 적지 않은 날로 본다
                a[days[-1]] = x
    calc.load_prices = lambda: (list(days), hist, deal)
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        for d in ("data", "scripts", "test", "web"):
            shutil.copytree(ROOT / d, t / d)
        for d in (".cache", "site"):
            (t / d).mkdir()
        x = calc.build()
        (t / ".cache/past.json").write_text(json.dumps(calc.past(x), ensure_ascii=False))
        (t / "site/data.json").write_text(json.dumps(x, ensure_ascii=False))
        o = subprocess.run("node scripts/build.mjs && node --test test/*.test.mjs", shell=True, cwd=t, capture_output=True, text=True)
    why = [s.strip()[:300] for s in (o.stdout + o.stderr).splitlines() if s.startswith("not ok") or "rror:" in s]
    return o.returncode, f"{kind}, 다음 조사 {n}번", why


def run_answer(kind):
    r = random.Random(f"{kind}{SEED}")
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        for d in ("data", "scripts", "test", "web"):
            shutil.copytree(ROOT / d, t / d)
        A = json.loads((t / "data/ai.json").read_text())
        past, now = (t / f"data/weeks/{w}.json" for w in (A["week"], (date.fromisoformat(A["week"]) + timedelta(days=7)).isoformat()))
        P, W = json.loads(past.read_text()), json.loads(past.read_text())
        ANSWER[kind](W, P, A, r)
        # 말한 AI에 맞춰 ai.json의 물건과 질문도 고친다
        who = {}
        for s, x in W.items():
            for k, v in x["say"].items():
                who.setdefault(k, {})[s] = len(v)
        said = {k: [n for i, (_, n) in enumerate(AIS) if any(i in x["say"].get(k, []) for x in W.values())] for k in who}
        A["lines"] = {k: v for k, v in A["lines"].items() if k in who}
        for k, v in A["lines"].items():
            for x in v.values():
                x["m"] = said[k]
                x["q"] = [[s, q, who[k][s]] for s, q, _ in x["q"] if s in who[k]] or x["q"]
                if "v" in x and not (kept := [q for q in x["v"] if q[0] in said[k]]):
                    del x["v"]
                elif "v" in x:
                    x["v"] = kept
        for q in A["qs"]:
            q["i"] = [i for i in q["i"] if i["line"] in A["lines"]]
        A["ais"] = [n for i, (_, n) in enumerate(AIS) if any(i in x["on"] for x in W.values())]
        A["week"] = now.stem
        past.write_text(json.dumps(P, ensure_ascii=False))
        now.write_text(json.dumps(W, ensure_ascii=False))
        (t / "data/ai.json").write_text(json.dumps(A, ensure_ascii=False))
        o = subprocess.run("python3 scripts/calc.py && node scripts/build.mjs && node --test test/*.test.mjs && python3 test/test_calc.py", shell=True, cwd=t, capture_output=True, text=True)
    why = [s.strip()[:300] for s in (o.stdout + o.stderr).splitlines() if s.startswith(("not ok", "FAIL")) or "rror:" in s]
    return o.returncode, kind, why


if __name__ == "__main__":
    bad = 0
    with cf.ProcessPoolExecutor(2) as pool:
        for code, name, why in itertools.chain(pool.map(run_answer, ANSWER), pool.map(run, PLAN)):
            bad += bool(code)
            print("멈춤" if code else "통과", name, *why, sep="\n  " if code else " ", flush=True)
    print(f"{len(PLAN) + len(ANSWER)}가지 가운데 {len(PLAN) + len(ANSWER) - bad}가지 통과")
    sys.exit(bool(bad))
