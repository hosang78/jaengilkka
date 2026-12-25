"""GenRank에서 먹거리·생필품 질문의 이번 주 답을 받아 data/ai.json 을 새로 만든다.

사람이 돌리지 않아도 .github/workflows/update.yml 이 월요일과 목요일 아침 6시 20분(cron "20 21 * * 0,3", UTC)에 돌린다.

  GENRANK_API_KEY=... python3 scripts/collect_genrank.py
/api/v2/questions/results 를 40개씩 부른다. 질문 하나에 1건, 한 번 갱신에 150건 안팎.
답변 원문은 메모리에서만 읽고 파일로 남기지 않는다. 실패하면 지난 자료를 그대로 둔다.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from mention import derive, week_of  # noqa: E402

D = Path(__file__).resolve().parent.parent / "data"
API = "https://www.genrank.com/api/v2"


def call(path, **params):
    url = f"{API}{path}?" + urllib.parse.urlencode({"language": "ko", **params})
    req = urllib.request.Request(url, headers={"Authorization": "Bearer " + os.environ["GENRANK_API_KEY"].strip()})
    why = ""
    for n in range(4):
        time.sleep(2.5 + 15 * n)
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            why = f"HTTP {e.code}"
            if e.code in (401, 403):
                break
        except (urllib.error.URLError, TimeoutError, ValueError) as e:
            why = type(e).__name__
    raise RuntimeError(f"{path}: {why}")


def main():
    qs = json.loads((D / "questions.json").read_text())
    slugs, got = list(qs), []
    for i in range(0, len(slugs), 40):
        got += [{**x, "from": qs.get(x["question"]["slug"])} for x in call("/questions/results", slugs=",".join(slugs[i:i + 40])).get("results", [])
                if x.get("responses") and x.get("week_start")]
    if len(got) < len(slugs) * 0.8:
        raise RuntimeError(f"질문 {len(slugs)}개 중 {len(got)}개만 왔습니다")
    goods = json.loads((D / "goods.json").read_text())
    kinds = {a["code"]: a["codeName"] for a in json.loads((D / "std_AL.json").read_text())}
    new = derive(got, goods, kinds)
    (D / "ai.json").write_text(json.dumps(new, ensure_ascii=False, indent=0))
    # 주마다 누가 무엇을 말했는지 따로 남겨 지난주와 견준다
    (D / "asks.json").write_text(json.dumps({q["question"]["slug"]: q["question"]["text"] for q in got}, ensure_ascii=False, indent=0))
    (D / "weeks").mkdir(exist_ok=True)
    (D / "weeks" / f"{new['week']}.json").write_text(json.dumps(week_of([q for q in got if q["week_start"] == new["week"]], goods, kinds), ensure_ascii=False, separators=(",", ":")))
    print(new["week"], "질문", new["nq"], "답", new["na"], "이어진 제품군", len(new["lines"]), "질문 페이지", len(new["qs"]))


if __name__ == "__main__":
    if not os.environ.get("GENRANK_API_KEY"):
        sys.exit("GENRANK_API_KEY 가 없습니다. 지난 자료를 그대로 둡니다.")
    try:
        main()
    except (RuntimeError, KeyError, ValueError) as e:
        sys.exit(f"받지 못했습니다. 지난 자료를 그대로 둡니다: {e}")
