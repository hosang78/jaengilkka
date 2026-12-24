"""지난 주들의 AI 답을 받아 data/weeks/<주>.json 에 '누가 무엇을 말했는지'만 남긴다. 답의 글은 저장하지 않는다.

  GENRANK_API_KEY=... python3 scripts/collect_past.py [몇 주] [이번에 부를 횟수]
/questions/{slug}/results?week= 를 질문마다 한 번 부른다. 하루 한도가 있어 중간에 멈춰도 받은 데까지 남기고, 다음에 이어 받는다.
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from mention import SKIP, TOPIC, week_of  # noqa: E402

D = Path(__file__).resolve().parent.parent / "data"
API = "https://www.genrank.com/api/v2"


def ask(slug, week):
    """답 묶음, 그 주에 재지 않은 질문이면 None. 한도에 걸리면 StopIteration"""
    url = f"{API}/questions/{urllib.parse.quote(slug)}/results?" + urllib.parse.urlencode({"language": "ko", "week": week})
    req = urllib.request.Request(url, headers={"Authorization": "Bearer " + os.environ["GENRANK_API_KEY"].strip()})
    why = ""
    for n in range(3):
        time.sleep(2.4 + 25 * n)  # 1분에 30번까지
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                x = json.load(r)
                return x if x.get("week_start") == week else None
        except urllib.error.HTTPError as e:
            why = f"HTTP {e.code}"
            if e.code == 404:
                return None
            if e.code in (400, 401, 403):
                break
        except (urllib.error.URLError, TimeoutError, ValueError) as e:
            why = type(e).__name__
    raise StopIteration(why)


def main(weeks, budget):
    new = json.loads((D / "ai.json").read_text())["week"]
    goods = json.loads((D / "goods.json").read_text())
    kinds = {a["code"]: a["codeName"] for a in json.loads((D / "std_AL.json").read_text())}
    text = json.loads((D / "asks.json").read_text())  # 질문 주소와 글
    want = [s for s, t in text.items() if not re.search(SKIP, t) and any(re.search(p, t) for p, _ in TOPIC)]
    (D / "weeks").mkdir(exist_ok=True)
    used, note = 0, ""
    for k in range(1, weeks + 1):
        w = (date.fromisoformat(new) - timedelta(days=7 * k)).isoformat()
        f = D / "weeks" / f"{w}.json"
        old = json.loads(f.read_text()) if f.exists() else {}
        for s in [s for s in want if s not in old]:
            if used >= budget:
                note = "이번에 부를 횟수를 다 씀"
                break
            used += 1
            try:
                x = ask(s, w)
            except StopIteration as e:
                note = str(e)
                break
            old[s] = (week_of([x], goods, kinds).get(s) if x else None) or {"on": [], "say": {}}
        if old:
            f.write_text(json.dumps(old, ensure_ascii=False, separators=(",", ":")))
            print(f"::notice::{w} 질문 {len(old)}/{len(want)}, 답이 있는 질문 {sum(bool(x['on']) for x in old.values())}", flush=True)
        if note:
            break
    print(f"::notice::부른 횟수 {used} {note}")


if __name__ == "__main__":
    if not os.environ.get("GENRANK_API_KEY"):
        sys.exit("GENRANK_API_KEY 가 없습니다.")
    main(int((sys.argv + ["8"])[1]), int((sys.argv + ["", "450"])[2]))
