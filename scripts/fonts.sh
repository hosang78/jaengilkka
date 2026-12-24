#!/bin/sh
# 화면에 쓰는 글자만 남긴 글꼴을 만든다. 상품 이름이 바뀌면 글자도 바뀌므로 data.json 다음에 돌린다.
# 준비: pip install fonttools brotli
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d)
python3 - "$T" <<'P'
import glob, json, sys
base = {chr(i) for i in range(32, 127)}
code = "".join(open(f).read() for f in glob.glob("web/*.js") + ["scripts/build.mjs"])
data = open("site/data.json").read()
D = json.loads(data)
big = code + "".join(q["t"] for q in D["qs"]) + "".join(n for _, n in D["marts"])
for name, text in (("sign", big), ("body", code + data)):
    open(f"{sys.argv[1]}/{name}", "w").write("".join(sorted({c for c in text if ord(c) > 31} | base)))
P
pyftsubset web/fonts/Jua.ttf --text-file="$T/sign" --flavor=woff2 --output-file=web/sign.woff2
for w in R:r B:b EB:eb; do
  pyftsubset "web/fonts/NanumSquareRound${w%%:*}.ttf" --text-file="$T/body" --flavor=woff2 --output-file="web/body-${w##*:}.woff2"
done
