"""한국소비자원 생필품 가격을 조사일별로 받아 data/price/<조사일>.csv.gz 에 저장한다.

  DATA_GO_KR_KEY=... python3 scripts/collect_price.py --dates 2
조사일은 2주에 한 번 금요일이고 약 일주일 뒤 공개된다. 최근 조사일부터 아직 없는 날을 받는다.
마트 하나가 통째로 늦게 공개되기도 해서, 덜 나온 날은 두 달 동안 다시 물어보고 나오면 새로 받는다.
한 줄: 상품,판매점,가격,할인(Y/N/빈칸),1+1(Y/N/빈칸),할인시작,할인끝
키는 환경 변수로만 읽고, 오류가 나도 주소를 찍지 않는다.
"""
import argparse
import collections
import csv
import gzip
import http.client
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
PRICE = DATA / "price"
BASE = "https://apis.data.go.kr/B551919/ProductPriceInfoService/"
KST = timezone(timedelta(hours=9))
MARTS = ("이마트", "롯데슈퍼", "GS더프레시", "농협", "현대백화점")
ANCHOR = "238"  # 거의 모든 조사일에 있는 상품(진라면 순한맛 5개입). 조사일인지 알아보는 데 쓴다


END = time.time() + 25 * 60  # 여기까지만 받고, 나머지는 다음 실행 때 이어 받는다


class Quota(Exception):
    pass


def call(op, **params):
    key = urllib.parse.unquote(os.environ["DATA_GO_KR_KEY"].strip())
    q = urllib.parse.urlencode({"serviceKey": key, "ServiceKey": key, **params})
    why = ""
    for n in range(5):
        if time.time() > END:
            raise Quota("받는 시간이 길어져 여기까지만 받고 다음에 이어 받습니다")
        if n:
            time.sleep(2 * n)
        try:
            with urllib.request.urlopen(f"{BASE}{op}?{q}", timeout=40) as r:
                text = r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            text = e.read().decode("utf-8", "replace")
            why = f"HTTP {e.code}"
        except (urllib.error.URLError, OSError, http.client.HTTPException) as e:
            why = type(e).__name__
            continue
        if re.search(r"LIMITED_NUMBER_OF_SERVICE_REQUESTS_EXCEEDS|>22<", text):
            raise Quota("하루 호출 한도를 다 썼습니다")
        try:
            root = ET.fromstring(text)
        except ET.ParseError:
            why = why or "XML이 아닌 응답"
            continue
        if root.findtext(".//resultCode") not in ("00", "0", None):
            why = "오류 코드 " + root.findtext(".//resultCode")
            continue
        return [{c.tag: (c.text or "").strip() for c in e} for e in root.iter()
                if len(e) >= 2 and all(len(c) == 0 for c in e) and e.find("resultCode") is None]
    raise RuntimeError(f"{op}: {why}")


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    t = path.with_name(path.name + ".tmp")
    t.write_bytes(text) if isinstance(text, bytes) else t.write_text(text)
    t.replace(path)


def base_lists():
    for name, op in (("goods", "getProductInfoSvc.do"), ("stores", "getStoreInfoSvc.do")):
        r = call(op)
        if len(r) < 300:
            raise RuntimeError(f"{name} 목록이 너무 짧습니다: {len(r)}")
        write(DATA / f"{name}.json", json.dumps(r, ensure_ascii=False, indent=0))
    for code in ("AR", "AL", "BU"):
        write(DATA / f"std_{code}.json", json.dumps(call("getStandardInfoSvc.do", classCode=code), ensure_ascii=False, indent=0))


def survey_days(first):
    """금요일마다 조사가 있었는지. 한 번 확인한 지난 날은 다시 묻지 않는다."""
    f = DATA / "survey_days.json"
    known = json.loads(f.read_text()) if f.exists() else {}
    today = datetime.now(KST).date()
    d = today - timedelta((today.weekday() - 4) % 7)
    while d >= first:
        k = d.isoformat()
        if k not in known or (not known[k] and (today - d).days < 35):
            known[k] = bool(call("getProductPriceInfoSvc", goodInspectDay=d.strftime("%Y%m%d"), goodId=ANCHOR))
        d -= timedelta(7)
    write(f, json.dumps(dict(sorted(known.items())), indent=0))
    return sorted((k for k, v in known.items() if v and k >= first.isoformat()), reverse=True)


def gaps(day, chain):
    """지난 조사들보다 지점이 절반도 안 되는 마트. 공개가 덜 된 것이다."""
    def count(d):
        seen = {r[1] for r in csv.reader(gzip.open(PRICE / f"{d}.csv.gz", "rt"))}
        return collections.Counter(chain[s] for s in seen if chain.get(s))
    past = [count(d) for d in sorted(p.name[:10] for p in PRICE.glob("*.csv.gz")) if d < day][-4:]
    now = count(day)
    return [m for m in MARTS if past and now[m] < max(c[m] for c in past) / 2]


def refill(day, chain):
    """덜 공개됐던 마트가 이제 나왔는지 상품 하나로 물어본다."""
    miss = gaps(day, chain)
    if not miss:
        return False
    r = call("getProductPriceInfoSvc", goodInspectDay=day.replace("-", ""), goodId=ANCHOR)
    now = collections.Counter(chain.get(x.get("entpId")) for x in r)
    print(f"{day}: 덜 나온 마트 {miss}, 지금 {[now[m] for m in miss]}곳", flush=True)
    return any(now[m] >= 3 for m in miss)


def one_day(day, ids):
    """상품별로 받는다. 중간에 멈추면 받은 만큼 data/partial 에 두고 다음에 이어 받는다."""
    part = DATA / "partial" / f"{day}.json.gz"
    got = json.loads(gzip.decompress(part.read_bytes())) if part.exists() else {}
    fails, stop = {}, None

    def get(g):
        nonlocal stop
        if stop:
            return
        try:
            got[g] = [[r["entpId"], r["goodPrice"], r.get("goodDcYn", ""), r.get("plusoneYn", ""),
                       r.get("goodDcStartDay", ""), r.get("goodDcEndDay", "")]
                      for r in call("getProductPriceInfoSvc", goodInspectDay=day.replace("-", ""), goodId=g)
                      if r.get("entpId") and r.get("goodPrice", "").isdigit()]
        except Quota as e:
            stop = str(e)
        except RuntimeError as e:
            fails[g] = str(e)
    t0 = time.time()
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(get, [g for g in ids if g not in got]))
    print(f"{day}: 상품 {len(got)}/{len(ids)}, 실패 {len(fails)} {list(fails.items())[:5]}, {time.time() - t0:.0f}초, 멈춤 {stop}", flush=True)
    if stop or len(fails) > len(ids) * 0.02:
        write(part, gzip.compress(json.dumps(got).encode(), 9, mtime=0))
        raise RuntimeError(stop or "실패가 많습니다")
    rows = [[g, *r] for g in got for r in got[g]]
    if len(rows) < 20000:
        raise RuntimeError(f"{day}: {len(rows)}줄뿐이라 저장하지 않습니다")
    old = PRICE / f"{day}.csv.gz"
    if old.exists() and len(rows) <= sum(1 for _ in gzip.open(old, "rt")):
        part.unlink(missing_ok=True)
        print(f"{day}: 늘어난 값이 없어 그대로 둡니다", flush=True)
        return
    b = io.StringIO()
    csv.writer(b, lineterminator="\n").writerows(sorted(rows, key=lambda r: (int(r[0]), int(r[1]))))
    write(PRICE / f"{day}.csv.gz", gzip.compress(b.getvalue().encode(), 9, mtime=0))
    part.unlink(missing_ok=True)
    print(f"{day}: {len(rows):,}줄 저장", flush=True)


def main(n, first):
    if not (DATA / "goods.json").exists():
        base_lists()
    ids = [g["goodId"] for g in json.loads((DATA / "goods.json").read_text())]
    chain = {}
    for s in json.loads((DATA / "stores.json").read_text()):
        name = s["entpName"].replace(" ", "")
        chain[s["entpId"]] = next((m for m in MARTS if m in name), None)
    days = survey_days(first)
    todo = [d for d in days if not (PRICE / f"{d}.csv.gz").exists()]
    old = (datetime.now(KST).date() - timedelta(60)).isoformat()
    todo += [d for d in days if d not in todo and d > old and refill(d, chain)]
    print("남은 조사일", len(todo), flush=True)
    for d in todo[:n]:
        one_day(d, ids)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--dates", type=int, default=2)
    ap.add_argument("--first", type=date.fromisoformat, default=date(2025, 11, 1))
    a = ap.parse_args()
    if not os.environ.get("DATA_GO_KR_KEY"):
        sys.exit("DATA_GO_KR_KEY 가 없습니다. 지난 자료를 그대로 둡니다.")
    try:
        main(a.dates, a.first)
    except (Quota, RuntimeError) as e:
        sys.exit(f"받지 못했습니다. 이미 받은 자료는 그대로 둡니다: {e}")
