"""site/og.json 으로 공유 그림(1200x630)을 만든다. 답의 색(노랑·하늘·연두)을 그대로 쓴다."""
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


STAR = [(50, 0), (60, 9), (72, 4), (78, 16), (90, 16), (90, 29), (100, 36), (95, 48), (100, 60), (90, 68), (91, 81), (78, 83), (73, 95), (61, 91), (50, 100), (39, 91), (27, 95), (22, 83), (9, 81), (10, 68), (0, 60), (5, 48), (0, 36), (10, 29), (10, 16), (22, 16), (28, 4), (40, 9)]


def label(im):
    """물건 그림에 할인 스티커를 붙인다. 화면의 스티커(web/style.css의 .dc)와 같은 모양"""
    n = round(im.width * .56)
    x = Image.new("RGBA", (n * 4, n * 4))
    d = ImageDraw.Draw(x)
    d.polygon([(a * n * 4 / 100, b * n * 4 / 100) for a, b in STAR], fill="#D3342B")
    d.text((n * 2, n * 2), "할인", "#FFFFFF", ImageFont.truetype(FONT, round(n * 1.6)), anchor="mm")
    x = x.rotate(-10, Image.BICUBIC).resize((n, n), Image.LANCZOS)
    out = Image.new("RGBA", (round(im.width * 1.16), im.height))
    out.alpha_composite(im)
    out.alpha_composite(x, (round(im.width * .58), round(im.height * .44)))
    return out


def dog(o):
    """덥수가 그 물건을 물고 있는 그림. 몸과 얼굴 사이에 물건을 끼운다"""
    if o.get("tilt"):
        return Image.open(ROOT / "web/img/dog/tilt.webp").convert("RGBA")
    if o.get("bark"):  # 물건을 머리에 얹고 짖는다
        im = Image.new("RGBA", (500, 640))
        im.alpha_composite(Image.open(ROOT / "web/img/dog/bark.webp").convert("RGBA"), (0, 80))
        it, mid = goods(o["i"], o.get("h", 0), 164), 82
        if o.get("dc"):
            it, mid = label(it), 78
        it = it.rotate(-5, Image.BICUBIC, expand=True)
        im.alpha_composite(it, (252 - mid - (it.width - 164) // 4, max(0, 208 - it.getchannel("A").getbbox()[3])))
        return im
    if o.get("torn"):  # 할인 스티커를 다 뜯어 발밑에 쌓고, 물건은 옆에 내려놓았다. 자리는 앱의 tear 몸짓과 같다
        im = Image.open(ROOT / "web/img/dog/torn.webp").convert("RGBA")
        im.alpha_composite(goods(o["i"], o.get("h", 0), 158), (356, 364))
        return im
    im = Image.open(ROOT / "web/img/dog/back.webp").convert("RGBA")
    it = goods(o.get("i", "packet"), o.get("h", 0), 172)
    top = it.getchannel("A").point(lambda v: 255 * (v > 40)).getbbox()[1]
    it = it.rotate(13, Image.BICUBIC, expand=True)
    im.alpha_composite(it, (250 - it.width // 2, 398 - top - it.height // 2))
    im.alpha_composite(Image.open(ROOT / "web/img/dog/front.webp").convert("RGBA"))
    return im


def draw(o, path):
    """앱의 답 칸과 같은 모양: 왼쪽에 글, 오른쪽에 덥수. 첫 화면은 물건에 파묻힌 덥수"""
    back = ImageColor.getrgb(COLOR[o["k"]])
    im = Image.new("RGB", (1200, 630), back)
    d = ImageDraw.Draw(im)
    if o.get("pile"):
        it = Image.open(ROOT / "web/img/dog/pile.webp").convert("RGBA")
        d.rectangle((0, 600, 1200, 630), fill=tuple(int(c * .9) for c in back))
        im.paste(it, (0, 616 - it.height), it)
        for y, t, n in ((26, o["a"], 52), (88, o["b"], 88)):
            d.text((600 - d.textlength(t, F[n]) / 2, y), t, INK, F[n])
        im.save(path, quality=88)
        return
    d.rectangle((0, 560, 1200, 630), fill=tuple(int(c * .92) for c in back))
    s, t = lines(d, o["a"], 44, 640, 2)
    y = 66
    for x in t:
        d.text((64, y), x, INK, F[s])
        y += s * 1.3
    b = o["b"].split("\n")  # 줄을 정해 둔 글은 그대로, 나머지는 폭에 맞춰 나눈다
    s, t = (min(lines(d, x, 104, 640, 1)[0] for x in b), b) if len(b) > 1 else lines(d, o["b"], 104, 640, o.get("most", 2))
    y = max(y + 14, 160)
    for x in t:
        d.text((64, y), x, INK, F[s])
        y += s * 1.18
    d.text((64, y + 18), o["c"], INK, F[lines(d, o["c"], 40, 640, 1)[0]])
    if o["f"] != "home":  # 첫 화면 그림은 제목이 곧 이름이다
        d.text((64, 569), "덥수야, 사도 돼?", INK, F[44])
    it = dog(o)
    k, x, y = (1.0, 690, -18) if o.get("bark") else (1.12, 612, 24) if o.get("torn") else (1.18, 650, -10)
    it = it.resize((round(it.width * k), round(it.height * k)), Image.LANCZOS)
    im.paste(it, (x, y), it)
    im.save(path, quality=86)


if __name__ == "__main__":
    out = ROOT / "site/og"
    out.mkdir(parents=True, exist_ok=True)
    for f in out.glob("*.*"):  # 이름이 바뀐 옛 그림은 치운다
        f.unlink()
    # 덥수의 더미에 쓰는 작은 물건 그림을 한 줄로 이어 한 장으로 만든다
    cell = json.loads((ROOT / ".cache/heap.json").read_text())
    im = Image.new("RGBA", (80 * len(cell), 80))
    for i, c in enumerate(cell):
        k, h = c.split(":")
        im.paste(goods(k, int(h), 80), (80 * i, 0))
    im.save(ROOT / "site/img/heap.webp", quality=78, method=4)
    src = ROOT / "site/og.json"
    items = json.loads(src.read_text())
    for o in items:
        draw(o, out / f"{o['n']}.jpg")
    src.unlink()
    print("공유 그림", len(items), "더미", len(cell))
