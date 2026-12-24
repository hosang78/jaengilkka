"""site/og.json 으로 공유 그림(1200x630)을 만든다. 답의 색(노랑·파랑·회색)을 그대로 쓴다."""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT = str(ROOT / "web/fonts/Jua.ttf")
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


BW, BH = 480, 410
BACK, FRONT = (Image.open(ROOT / f"web/img/basket_{n}.png").convert("RGBA").resize((BW, BH), Image.LANCZOS) for n in ("back", "front"))
FACE = {}


def scene(k, kind, hue, n):
    """장바구니. 사면 좋은 개수만큼 담고, 기다리거나 다른 마트로 갈 때는 비운다"""
    if (k, kind, hue, n) in FACE:
        return FACE[k, kind, hue, n]
    S = Image.new("RGBA", (620, 480), (0, 0, 0, 0))
    it, y0 = goods(kind, hue, 144), 40
    S.alpha_composite(BACK, (0, y0))
    for x, y, r in ((.35, .47, -3), (.2, .53, 11), (.51, .53, -11), (.25, .64, 5), (.45, .64, -6))[:0 if k == "wait" else n]:
        S.alpha_composite(it.rotate(r, Image.BICUBIC), (round(x * BW), y0 + round(y * BH) - 144))
    S.alpha_composite(FRONT, (0, y0))
    d = ImageDraw.Draw(S)
    dx = 7 if k == "wait" else 0
    for e in (.401, .599):
        cx, cy = e * BW + dx, y0 + .735 * BH
        d.ellipse((cx - 14, cy - 14, cx + 14, cy + 14), fill=INK)
        d.ellipse((cx + 1, cy - 11, cx + 10, cy - 2), fill="#fff")
    m = y0 + .84 * BH
    if k == "wait":
        d.arc((222, m, 258, m + 24), 200, 340, fill="#6E0E10", width=6)
        S.alpha_composite(goods(kind, hue, 170), (450, 285))
    elif k == "stock":
        d.chord((214, m - 24, 266, m + 22), 0, 180, fill="#6E0E10")
    else:
        d.arc((219, m - 18, 261, m + 14), 20, 160, fill="#6E0E10", width=6)
    FACE[k, kind, hue, n] = S
    return S


def draw(o, path):
    im = Image.new("RGB", (1200, 630), COLOR[o["k"]])
    d = ImageDraw.Draw(im)
    s, t = lines(d, o["a"], 48, 560, 2)
    y = 120 if len(t) == 1 else 84
    for x in t:
        d.text((64, y), x, INK, F[s])
        y += s * 1.2
    s, t = lines(d, o["b"], 100, 570, 2)
    y = max(y + 14, 205)
    for x in t:
        d.text((64, y), x, INK, F[s])
        y += s * 1.14
    d.text((64, y + 22), o["c"], INK, F[lines(d, o["c"], 44, 540, 1)[0]])
    d.text((64, 548), "쟁일까, 버틸까", INK, F[40])
    who = scene(o["k"], o.get("i", "packet"), o.get("h", 0), o.get("n", 5 if o["k"] == "stock" else 1))
    im.paste(who, (600 if o["k"] == "wait" else 640, 92), who)
    im.quantize(96).save(path)


if __name__ == "__main__":
    out = ROOT / "site/og"
    out.mkdir(parents=True, exist_ok=True)
    src = ROOT / "site/og.json"
    items = json.loads(src.read_text())
    for o in items:
        draw(o, out / f"{o['f']}.png")
    src.unlink()
    print("공유 그림", len(items))
