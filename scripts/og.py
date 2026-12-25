"""site/og.json 으로 공유 그림(1200x630)을 만든다. 답의 색(노랑·파랑·연두)을 그대로 쓴다."""
import json
from pathlib import Path

from PIL import Image, ImageColor, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT = str(ROOT / "web/fonts/NanumSquareRoundEB.ttf")
COLOR = {"stock": "#FFD84A", "wait": "#A9D6FF", "need": "#BDEBD3", "none": "#BDEBD3"}
INK = "#1B2440"
F = {n: ImageFont.truetype(FONT, n) for n in range(28, 133, 4)}


def lines(d, text, size, width, most):
    """폭에 맞게 띄어쓰기에서 줄을 바꾸고, 넘치면 글자를 줄인다"""
    while True:
        out, cur = [], ""
        for w in text.split(" "):
            t = f"{cur} {w}".strip()
            if d.textlength(t, F[size]) <= width or not cur:
                cur = t
            else:
                out.append(cur)
                cur = w
        out.append(cur)
        if (len(out) <= most and (len(out) == 1 or len(out[-1]) > 2) and all(d.textlength(x, F[size]) <= width for x in out)) or size <= 32:
            return size, out[:most]
        size -= 4


def goods(kind, hue, size):
    im = Image.open(ROOT / f"web/img/goods/{kind}.webp").convert("RGBA")
    if hue:  # 화면(CSS hue-rotate)과 비슷하게 색을 돌린다
        a = im.getchannel("A")
        h, s, v = im.convert("RGB").convert("HSV").split()
        im = Image.merge("HSV", (h.point(lambda x: (x + hue * 256 // 360) % 256), s, v)).convert("RGBA")
        im.putalpha(a)
    return im.resize((size, size), Image.LANCZOS)


def draw(o, path):
    """앱의 답 칸과 같은 모양: 왼쪽에 글, 오른쪽에 물건, 아래에 선반"""
    im = Image.new("RGB", (1200, 630), COLOR[o["k"]])
    d = ImageDraw.Draw(im)
    d.rectangle((0, 590, 1200, 630), fill=tuple(int(c * .9) for c in ImageColor.getrgb(COLOR[o["k"]])))
    s, t = lines(d, o["a"], 44, 660, 2)
    y = 70
    for x in t:
        d.text((64, y), x, INK, F[s])
        y += s * 1.3
    s, t = lines(d, o["b"], 108, 690, o.get("most", 2))
    y = max(y + 18, 170)
    for x in t:
        d.text((64, y), x, INK, F[s])
        y += s * 1.18
    d.text((64, y + 20), o["c"], INK, F[lines(d, o["c"], 44, 680, 1)[0]])
    d.text((64, 518), "살 때", INK, F[48])
    it = goods(o.get("i", "packet"), o.get("h", 0), 440)
    im.paste(it, (730, 158), it)
    # 카레는 작은 건더기 색이 많아 색을 줄이면 회색이 된다
    (im if o.get("i") == "curry" else im.quantize(128)).save(path)


if __name__ == "__main__":
    out = ROOT / "site/og"
    out.mkdir(parents=True, exist_ok=True)
    for f in out.glob("*.png"):  # 이름이 바뀐 옛 그림은 치운다
        f.unlink()
    src = ROOT / "site/og.json"
    items = json.loads(src.read_text())
    for o in items:
        draw(o, out / f"{o['n']}.png")
    src.unlink()
    print("공유 그림", len(items))
