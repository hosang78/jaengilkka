"""한국소비자원 월간 파일(공공데이터포털 15083256)을 받아 조사일별 data/price/<조사일>.csv.gz 로 나눈다.

  python3 scripts/collect_files.py --files 14
로그인도 키도 필요 없다. 사이트가 안내하는 받기 절차를 그대로 따르고,
받기 제한이나 자동입력 방지 안내가 나오면 거기서 멈춘다(우회하지 않는다).
한 줄: 상품ID,판매점ID,가격,할인(Y/N/빈칸),1+1(Y/N/빈칸),,
"""
import argparse
import csv
import gzip
import http.cookiejar
import io
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
B = "https://www.data.go.kr"
PAGE = "/data/15083256/fileData.do"
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
op.addheaders = [("User-Agent", "Mozilla/5.0 (jaengilkka data collector)"), ("Referer", B + PAGE)]


def get(u, data=None, raw=False):
    with op.open(B + u, data=urllib.parse.urlencode(data).encode() if data else None, timeout=180) as r:
        b = r.read()
    return b if raw else b.decode("utf-8", "replace")


def file_list():
    h = get(PAGE)
    now = re.search(r"uddi:[0-9a-zA-Z_\-]+", h).group(0)
    t = get("/tcs/dss/selectHistAndCsvData.do", {"publicDataPk": "15083256", "publicDataDetailPk": now})
    old = re.findall(r'data-public-pk="(uddi:[^"]+)"\s+data-public-detail-sn="(\d+)"[^>]*>\s*([^<]+?)\s*</a>', t)
    return [(now, "1", "최신")] + old


def download(pk, sn):
    d = json.loads(get("/tcs/dss/selectFileDataDownload.do", {
        "publicDataDetailPk": pk, "publicDataPk": "15083256", "atchFileId": "", "fileDetailSn": "1", "publicDataTyCode": "PR0051"}))
    if d.get("status") is not True:
        raise RuntimeError(f"받기 정보 없음: {str(d.get('error'))[:80]}")
    a, s = d["atchFileId"], d["fileDetailSn"]
    if json.loads(get("/cmm/cmm/check-limit.json", {"atchFileId": a, "fileDetailSn": s})).get("needCaptcha"):
        sys.exit("사이트가 자동입력 방지 확인을 요구해 멈춥니다. 사람이 직접 받아야 합니다.")
    name = d["dataSetFileDetailInfo"]["dataNm"]
    return name, get("/cmm/cmm/fileDownload.do?" + urllib.parse.urlencode({"atchFileId": a, "fileDetailSn": s, "dataNm": name}), raw=True)


def split(name, raw):
    for enc in ("utf-8-sig", "cp949"):
        try:
            text = raw.decode(enc)
            break
        except UnicodeDecodeError:
            text = None
    if not text or "상품" not in text[:300]:
        raise RuntimeError(f"{name}: CSV가 아닙니다 {raw[:80]!r}")
    rd = csv.reader(io.StringIO(text))
    head = [c.strip() for c in next(rd)]
    ix = [next(i for i, c in enumerate(head) if k in c) for k in ("상품명", "조사일", "판매가격", "판매업소", "세일", "원플러스원")]
    goods = {g["goodName"].strip(): g["goodId"] for g in json.loads((DATA / "goods.json").read_text())}
    stores = {s["entpName"].strip(): s["entpId"] for s in json.loads((DATA / "stores.json").read_text())}
    days, miss_g, miss_s, n = defaultdict(list), Counter(), Counter(), 0
    for r in rd:
        if len(r) < len(head):
            continue
        g, d, p, s, dc, one = (r[i].strip() for i in ix)
        n += 1
        if g not in goods or s not in stores:
            miss_g[g] += g not in goods
            miss_s[s] += s not in stores
            continue
        p = re.sub(r"[^0-9]", "", p.split(".")[0])
        d = re.sub(r"[^0-9]", "", d)[:8]
        if p and len(d) == 8:
            days[f"{d[:4]}-{d[4:6]}-{d[6:]}"].append((goods[g], stores[s], p, dc, one, "", ""))
    print(f"{name}: {n:,}줄, 열 {head}, 이름이 안 맞은 상품 {len([k for k in miss_g if miss_g[k]])} {[k for k, v in miss_g.most_common(8) if v]}, "
          f"판매점 {len([k for k in miss_s if miss_s[k]])} {[k for k, v in miss_s.most_common(5) if v]}", flush=True)
    for d, rows in sorted(days.items()):
        f = DATA / "price" / f"{d}.csv.gz"
        f.parent.mkdir(parents=True, exist_ok=True)
        rows = sorted(set(rows), key=lambda r: (int(r[0]), int(r[1]), r[2]))
        if len(rows) < 20000:
            print(f"  {d}: {len(rows):,}줄뿐이라 저장하지 않음")
            continue
        b = io.StringIO()
        csv.writer(b, lineterminator="\n").writerows(rows)
        f.write_bytes(gzip.compress(b.getvalue().encode(), 9, mtime=0))
        print(f"  {d}: {len(rows):,}줄 저장, 할인 표시 {Counter(r[3] for r in rows)}, 1+1 {Counter(r[4] for r in rows)}", flush=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--files", type=int, default=1)
    n = ap.parse_args().files
    log = DATA / "files_done.json"
    done = json.loads(log.read_text()) if log.exists() else {}
    fl = file_list()
    print("파일", len(fl), [x[2][-8:] for x in fl[:15]], flush=True)
    for pk, sn, label in fl[:n]:
        if pk in done:
            continue
        try:
            name, raw = download(pk, sn)
            split(name, raw)
        except (RuntimeError, OSError, ValueError, StopIteration) as e:
            print(f"{label}: 건너뜀 {type(e).__name__} {e}", flush=True)
            continue
        done[pk] = name
        log.write_text(json.dumps(done, ensure_ascii=False, indent=0))
        time.sleep(8)
