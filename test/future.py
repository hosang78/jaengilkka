"""앞으로 올 가격 조사를 흉내 내, 사람이 없어도 자동 갱신이 멈추지 않는지 본다.

다음 조사 한 번부터 여덟 번(약 넉 달)까지를 여섯 가지 방법으로 지어내 임시 폴더에서 계산, 페이지 만들기, 검사를 모두 돌린다. 저장소는 건드리지 않는다.
python3 test/future.py      (스물네 가지, 두 개씩 돌려 약 4분)
python3 test/future.py 100  (다른 우연으로 한 번 더)
"""
import concurrent.futures as cf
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

DAYS, HIST = calc.load_prices()
SEED = int(sys.argv[1]) if len(sys.argv) > 1 else 0

NEXT = {
    "예전 조사 하나가 되풀이됨": lambda p, day, r: day,
    "지난 반년 값 가운데 아무 값": lambda p, day, r: r.choice(p[-14:]),
    "마지막 값에서 40% 싸거나 20% 비싸게": lambda p, day, r: round(p[-1] * r.choice([.6, .75, .85, .9, .93, .95, 1, 1, 1, 1.03, 1.08, 1.2]) / 10) * 10,
    "열에 셋은 조사에서 빠짐": lambda p, day, r: None if r.random() < .3 else p[-1],
    "모두 가장 비쌌던 값": lambda p, day, r: max(p),
    "모두 가장 쌌던 값": lambda p, day, r: min(p),
}
PLAN = [(k, i, n) for k in NEXT for i, n in enumerate((1, 1, 2, 8))]


def run(job):
    kind, seed, n = job
    r, days, hist = random.Random(f"{kind}{SEED + seed}"), list(DAYS), {k: dict(h) for k, h in HIST.items()}
    for _ in range(n):
        days.append((date.fromisoformat(days[-1]) + timedelta(days=14)).isoformat())
        back = r.choice(DAYS[8:])
        for h in hist.values():
            p = list(h.values())
            v = NEXT[kind](p, h.get(back), r) if len(p) > 4 else None
            if v:
                h[days[-1]] = v
    calc.load_prices = lambda: (list(days), hist)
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


if __name__ == "__main__":
    bad = 0
    with cf.ProcessPoolExecutor(2) as pool:
        for code, name, why in pool.map(run, PLAN):
            bad += bool(code)
            print("멈춤" if code else "통과", name, *why, sep="\n  " if code else " ", flush=True)
    print(f"{len(PLAN)}가지 가운데 {len(PLAN) - bad}가지 통과")
    sys.exit(bool(bad))
