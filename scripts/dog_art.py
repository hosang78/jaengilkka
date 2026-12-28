"""덥수를 사진으로 뽑는다. 아이콘과 공유 그림에만 쓰며, 덥수의 생김새를 바꿨을 때 한 번만 돌린다.

    pip install playwright && python3 scripts/dog_art.py

앱 안의 덥수는 그림 파일이 아니라 web/dog.js가 SVG로 그린다.
"""
import functools
import http.server
import io
import threading
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web/img/dog"
PAGE = """<!doctype html><body style="margin:0;background:transparent"><i id="d" style="display:block;width:880px;margin:160px 0 0 60px"></i>
<script type="module">import { dog } from './web/dog.js'; const q = new URLSearchParams(location.search), d = document.querySelector('#d'); const p = dog(d, q.get('a')); if (q.get('n')) p.do('tear', { src: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', hue: 0, top: 4, low: 1, torn: './web/img/torn.svg', lay: +q.get('n') });
const e = [...d.children].slice(1), cut = e.findIndex(x => x.tagName === 'DIV'); e.forEach((x, i) => { if (q.get('p') && (i < cut) !== (q.get('p') === 'back')) x.style.visibility = 'hidden'; }); document.title = 'ok';</script>"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_GET(self):
        if self.path.startswith("/dog?"):
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(PAGE.encode())
        else:
            super().do_GET()


def main():
    OUT.mkdir(exist_ok=True)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome")
        g = b.new_context(viewport={"width": 1000, "height": 1120}, reduced_motion="reduce").new_page()

        def shot(act, part="", torn=0):
            g.goto(f"http://127.0.0.1:{srv.server_port}/dog?a={act}&p={part}&n={torn or ''}")
            g.wait_for_function("document.title === 'ok'")
            g.wait_for_timeout(300)
            return Image.open(io.BytesIO(g.screenshot(omit_background=True))).convert("RGBA")

        for name, act, part in (("back", "fetch", "back"), ("front", "fetch", "front"), ("tilt", "tilt", ""), ("wait", "wait", ""), ("bark", "no", "")):
            shot(act, part).resize((500, 560), Image.LANCZOS).save(OUT / f"{name}.webp", quality=90)
        # 스티커를 다 뜯은 덥수. 더미가 왼쪽으로 나가므로 그만큼 넓게 찍는다. 물건은 og.py가 오른쪽에 놓는다
        g.set_viewport_size({"width": 1200, "height": 1120})
        g.add_init_script("addEventListener('DOMContentLoaded', () => { document.querySelector('#d').style.marginLeft = '160px'; })")
        shot("hold", torn=27).resize((600, 560), Image.LANCZOS).save(OUT / "torn.webp", quality=90)
        g = b.new_context(viewport={"width": 1000, "height": 1120}, reduced_motion="reduce").new_page()
        face = shot("fetch")
        # 첫 화면의 공유 그림: 앱의 더미를 넓게 펼쳐 찍는다(site/가 있어야 한다)
        if (ROOT / "site/heap.js").exists():
            g = b.new_context(viewport={"width": 1200, "height": 1000}).new_page()
            html = (ROOT / "site/index.html").read_text().replace("</head>", """<style>body>main>*:not(.heap),.heap>*:not(.st):not(canvas),.st:after,nav{display:none!important}
main{max-width:none!important;padding:0!important}html,body,.heap{background:none!important}.st{aspect-ratio:auto!important;height:430px;margin-top:200px}#dog2{width:330px!important}</style></head>""")
            g.route("**/site/index.html", lambda r: r.fulfill(body=html, content_type="text/html; charset=utf-8"))
            g.goto(f"http://127.0.0.1:{srv.server_port}/site/index.html")
            g.wait_for_timeout(3000)
            im = Image.open(io.BytesIO(g.screenshot(omit_background=True))).convert("RGBA")
            box = im.getbbox()
            im.crop((0, max(box[1], box[3] - 440), 1200, box[3])).save(OUT / "pile.webp", quality=86)
    # 얼굴만 크게: 홈 화면에 두었을 때 작게 보여도 덥수인 줄 안다
    for name, size, zoom in (("app512.png", 512, 1.0), ("app192.png", 192, 1.0), ("icon.png", 180, 1.0)):
        im = Image.new("RGB", (640, 640), "#FFD84A")
        im.paste(face.crop((180, 210, 820, 850)), (0, 0), face.crop((180, 210, 820, 850)))
        im.resize((size, size), Image.LANCZOS).quantize(200).save(ROOT / "web/img" / name)


if __name__ == "__main__":
    main()
