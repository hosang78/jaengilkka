"""자료 갱신이 멈추면 GitHub 이슈로 알린다. 하나만 열어 두고, 다시 되면 닫는다."""
import json
import os
import subprocess
from datetime import date
from pathlib import Path

D = Path(__file__).resolve().parent.parent / "data"
TITLE = "자료 갱신이 멈췄습니다"


def problems(today, week, day, ok=True):
    """AI 답은 매주, 가격 조사는 2주마다 나오고 공개가 늦다. 그보다 넉넉히 넘기면 문제로 본다"""
    a = [] if ok else ["페이지를 만들다 실패했습니다. Actions 화면에서 빨간 단계를 확인해 주세요."]
    if (today - week).days > 16:
        a.append(f"AI 답이 {week} 주에서 멈췄습니다. GENRANK_API_KEY가 살아 있는지 확인해 주세요.")
    if (today - day).days > 45:
        a.append(f"가격이 {day} 조사에서 멈췄습니다. DATA_GO_KR_KEY의 사용 기한을 확인해 주세요.")
    return a


def gh(*a):
    return subprocess.run(["gh", *a], capture_output=True, text=True, check=True).stdout


if __name__ == "__main__":
    week = date.fromisoformat(json.loads((D / "ai.json").read_text())["week"])
    day = date.fromisoformat(max(f.name[:10] for f in (D / "price").glob("*.csv.gz")))
    a = problems(date.today(), week, day, os.environ.get("OK", "success") == "success")
    now = [i["number"] for i in json.loads(gh("issue", "list", "--state", "open", "--json", "number,title")) if i["title"] == TITLE]
    if a and not now:
        gh("issue", "create", "--title", TITLE, "--assignee", os.environ["GITHUB_REPOSITORY_OWNER"], "--body", "\n".join(f"- {x}" for x in a) + "\n\n앱은 지난 자료로 계속 열립니다.")
    for n in [] if a else now:
        gh("issue", "close", str(n), "--comment", "다시 갱신됩니다.")
    print(a or "이상 없음")
