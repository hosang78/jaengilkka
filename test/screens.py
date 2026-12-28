"""화면 검사: 만든 페이지(site/)를 크롬으로 열어 잰다. 자료가 바뀌면 이름과 값의 길이도 바뀌므로 배포할 때마다 돈다.

넘침과 겹침   가로로 밀림, 잘린 글, 서로 겹친 글과 단추와 그림, 아래 메뉴에 가린 칸
누르는 자리   단추 높이 44px, 글 속의 링크 24px
글자 대비     글자색과 바탕색 4.5:1, 큰 글자(24px, 굵으면 18.7px부터) 3:1

  python3 -m pip install playwright     크롬이 깔려 있으면 따로 받을 것이 없다
  python3 test/screens.py               휴대폰 다섯과 컴퓨터 둘
  python3 test/screens.py --all         화면 크기 서른둘, 모든 물건과 부르기까지. 결과를 docs/screens.json에 적는다
"""
import functools
import http.server
import json
import shutil
import sys
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
ALL = "--all" in sys.argv
FEW = [(320, 568), (360, 640), (360, 800), (390, 844), (411, 685), (1280, 800), (1920, 1080)]
MANY = [(320, 568), (320, 640), (320, 900), (344, 882), (360, 600), (360, 640), (360, 692), (360, 740), (360, 780), (360, 800), (360, 900), (375, 667), (384, 730), (390, 664), (390, 759), (390, 844), (393, 740), (411, 685), (411, 798), (412, 700), (412, 915), (430, 932), (480, 853), (481, 900), (600, 960), (768, 1024), (899, 700), (900, 700), (1024, 768), (1280, 800), (1440, 900), (1920, 1080)]
OTHER = ["index.html", "find.html", "list.html", "value.html", "deal.html", "q/breakfast-cereals-ko.html"]  # 물건 화면, 친구 화면, 부르기, 퀴즈는 아래에서 더한다

# 모든 화면에서 재는 것
COMMON = """() => {
  const bad = [], $$ = s => [...(document.querySelector('dialog[open]') || document).querySelectorAll(s)], seen = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('.sr'), box = e => e.getBoundingClientRect(), say = e => (e.textContent || e.id).trim().slice(0, 16);
  if (document.documentElement.scrollWidth > innerWidth) bad.push(`가로 ${document.documentElement.scrollWidth - innerWidth}px`);
  // 누르는 자리
  let tap = 999; for (const e of $$('button,summary,.go,.nav a,input:not([type=range])').filter(seen)) { const h = Math.round((e.closest('label') || e).getBoundingClientRect().height); tap = Math.min(tap, h); if (h < 44) bad.push(`단추 ${h}px ${say(e)}`); }
  for (const e of $$('a[href]').filter(e => seen(e) && getComputedStyle(e, ':after').position !== 'absolute')) if (box(e).height && box(e).height < 24) bad.push(`링크 ${Math.round(box(e).height)}px ${say(e)}`);
  // 글자 대비. 비치는 색은 뒤의 바탕과 섞어서 잰다
  const rgb = s => { const [r, g, b, a = 1] = s.match(/[\\d.]+/g).map(Number); return [r, g, b, a]; }, mix = ([r, g, b, a], c) => [r, g, b].map((x, i) => x * a + c[i] * (1 - a)), up = e => { const a = []; for (let x = e; x; x = x.parentElement) a.unshift(x); return a; };
  const lum = c => c.map(x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((s, x, i) => s + x * [.2126, .7152, .0722][i], 0), own = e => [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()), texts = $$('body *,dialog *').filter(e => seen(e) && own(e).length);
  /** 글이 놓인 자리. 줄 수를 넘겨 가린 글은 보이는 데까지만 */
  const place = e => { const a = own(e).flatMap(n => { const r = document.createRange(); r.selectNodeContents(n); return [...r.getClientRects()]; }), b = box(e), cut = getComputedStyle(e).overflow !== 'visible', q = { left: Math.min(...a.map(x => x.left)), right: Math.max(...a.map(x => x.right)), top: Math.min(...a.map(x => x.top)), bottom: Math.max(...a.map(x => x.bottom)) }; if (cut) { q.right = Math.min(q.right, b.right); q.bottom = Math.min(q.bottom, b.bottom); } return q; };
  let pale = 99; for (const e of texts) {
    const css = getComputedStyle(e), t = place(e), x0 = (t.left + t.right) / 2, y0 = (t.top + t.bottom) / 2, line = up(e), ground = line.filter(x => { const q = box(x); return !q.height || (q.left <= x0 && q.right >= x0 && q.top <= y0 && q.bottom >= y0); }).map(x => rgb(getComputedStyle(x).backgroundColor)).reduce((c, x) => mix(x, c), [255, 255, 255]), [r, g, b, a] = rgb(css.color), ink = mix([r, g, b, a * line.reduce((o, x) => o * getComputedStyle(x).opacity, 1)], ground);
    const [hi, lo] = [lum(ink), lum(ground)].sort((x, y) => y - x), k = (hi + .05) / (lo + .05), size = parseFloat(css.fontSize), big = size >= 24 || (size >= 18.6 && css.fontWeight >= 700); if (!big) pale = Math.min(pale, k); if (k < (big ? 3 : 4.5)) bad.push(`대비 ${k.toFixed(1)} ${say(e)}`);
  }
  // 글끼리 겹침. 줄 사이가 붙은 것은 빼고, 작은 쪽 높이의 셋에 하나 넘게 포개진 것만 센다
  const R = texts.filter(e => !e.closest('.times,.nav,.woof')).map(e => [e, place(e)]);
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const [a, p] = R[i], [b, q] = R[j]; if (a.contains(b) || b.contains(a)) continue; const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (w > 2 && h > Math.min(p.bottom - p.top, q.bottom - q.top) / 3) bad.push(`겹침 ${say(a)} / ${say(b)}`); }
  return { bad, tap, pale };
}"""

# 첫 화면: 덥수, 물건, 말풍선, 이름과 값, 화살표, 부르기, 찾기 칸의 자리
FIRST = """() => {
  const bad = [], $ = s => document.querySelector(s), box = e => e.getBoundingClientRect(), hit = (a, b) => a.width && b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1, inner = (r, l, t, k = l, b = 0) => ({ width: 1, left: r.left + r.width * l, right: r.right - r.width * k, top: r.top + r.height * t, bottom: r.bottom - r.height * b });
  const [tabs, dog, says, what, small, call, seek, nav, prev, next, nth] = ['#tabs', '#dog', '#says', '#what', '.gm', '#callme', '.seek', '.nav', '#prev', '#more', '#nth'].map(s => box($(s))), wide = innerWidth >= 900, body = inner(dog, .17, .1, .13), face = inner(dog, .35, .37, .35, .42); // face: 눈과 코
  if (document.documentElement.scrollWidth > innerWidth) bad.push('가로'); for (const e of document.querySelectorAll('#tabs small,#tabs b,#try span')) if (e.scrollWidth > e.clientWidth) bad.push(`잘림 ${e.textContent}`);
  const toys = [...document.querySelectorAll('#dog img')].filter(e => e.parentNode.style.display !== 'none').map(box).filter(r => r.width);
  for (const e of document.querySelectorAll('#dog .dc')) if (box(e).width && getComputedStyle(e).opacity > .1) for (const [n, o] of [['말풍선', says], ['눈과 코', face], ['번호', nth], ['앞 화살표', prev], ['다음 화살표', next], ['이름', what]]) if (hit(inner(box(e), .1, .1), o)) bad.push(`할인 스티커와 ${n}`);
  for (const e of document.querySelectorAll('#dog .rip')) if (getComputedStyle(e).opacity > .5) { const r = inner(box(e), .16, .16, .16, .16); if (r.left < 0 || r.right > innerWidth) bad.push('뜯은 스티커가 화면 밖'); for (const [n, o] of [['말풍선', says], ['눈과 코', face], ['번호', nth], ['앞 화살표', prev], ['다음 화살표', next], ['이름', what], ['작은 글', small]]) if (hit(r, o)) bad.push(`뜯은 스티커와 ${n}`); }
  for (const [n, r] of [['앞 화살표', prev], ['다음 화살표', next], ['번호', nth]]) { if (r.right > innerWidth - 8 || r.left < 8) bad.push(`${n} 밖`); for (const [m, o] of [['이름', what], ['작은 글', small], ['덥수', body], ...toys.map(t => ['물건', inner(t, .12, .06)])]) if (hit(r, o)) bad.push(`${n}와 ${m}`); }
  for (const [n, o] of [['칸', tabs], ['눈과 코', face], ['이름', what], ['작은 글', small], ['앞 화살표', prev], ['다음 화살표', next], ['번호', nth], ['부르기', call], ...toys.map(t => ['물건', inner(t, .15, .1)])]) if (hit(says, o)) bad.push(`말풍선과 ${n}`);
  if (says.left < 6 || says.right > innerWidth - 6 || $('#says').scrollWidth > $('#says').clientWidth + 1) bad.push('말풍선 넘침'); for (const t of toys) if (hit(inner(t, 0, .04), tabs)) bad.push('물건과 칸');
  if (!wide && Math.max(what.bottom, small.bottom, next.bottom) > call.top + 1) bad.push('글과 부르기'); if (!wide && innerHeight >= 640 && seek.bottom > nav.top) bad.push(`찾기 칸이 메뉴에 가림 ${Math.round(seek.bottom - nav.top)}px`); if (wide && seek.bottom > innerHeight) bad.push('찾기 칸이 첫 화면 밖');
  return bad;
}"""

# 털고 난 모습: 제목, 막대, 막대 아래의 글
HEAP = """() => {
  const bad = [], $ = s => document.querySelector(s), box = e => e.getBoundingClientRect(), W = document.documentElement.clientWidth, h = $('#heap h2'), r = document.createRange(); r.selectNodeContents(h);
  if (r.getBoundingClientRect().right > W - 8) bad.push('제목 넘침'); if (box(h).bottom > box($('#st')).top + 2) bad.push('제목과 덥수'); if (box($('#fq')).right > box($('#redo')).left) bad.push('막대 제목과 단추'); if (box($('.fp')).top < box($('.ctl')).bottom - 1) bad.push('막대와 설명');
  const u = [...document.querySelectorAll('.bars u')].map(box); u.forEach((x, i) => { if (x.right > W - 4 || x.left < 4 || (i && x.left < u[i - 1].right - 1)) bad.push('막대 글'); }); return [bad, $('#fn').textContent];
}"""

# 물건 화면: 위에서 아래로 그림, 답, 까닭, 눈금, 값, 단추 줄, 바닥이 차례로 놓이고 한 화면에 들어간다
ITEMS = """async list => {
  const bad = [], box = s => document.querySelector(s).getBoundingClientRect(), parts = ['.stg', '#say', '#sub', '#gauge', '#price', '.lks', 'footer'];
  for (const h of list) {
    location.hash = h; await new Promise(r => setTimeout(r)); await new Promise(r => requestAnimationFrame(r)); const d = document.documentElement, b = parts.map(box);
    if (d.scrollWidth > innerWidth || d.scrollHeight > innerHeight || b.some((x, i) => i && b[i - 1].bottom > x.top + 2)) bad.push(h);
  } return bad;
}"""

# 큰 답이 서로 다른 물건을 하나씩 고른다
KINDS = """async list => {
  const seen = new Set(), out = []; for (const h of list) { location.hash = h; await new Promise(r => setTimeout(r)); const t = document.querySelector('#say').textContent; if (!seen.has(t)) { seen.add(t); out.push(h); } } return out;
}"""

# 부르기: 이름을 모두 불러 본다. 부른 말, 덥수, 답, 단추가 겹치지 않고 한 화면에 들어간다
CALLS = """async list => {
  const box = document.querySelector('#call'), $ = s => box.querySelector(s), at = s => $(s).getBoundingClientRect(), bad = [];
  for (const t of list) {
    box.dataset.s = ''; $('#cI').value = t; $('#cF').requestSubmit(); for (let i = 0; i < 200 && !/said|pick|fail/.test(box.dataset.s); i++) await new Promise(r => setTimeout(r, 4)); await new Promise(r => requestAnimationFrame(r));
    const end = at('#mic').height ? at('#mic') : at('#cF'), wide = [...$('#cA').querySelectorAll('*')].some(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); });
    if (!/said|pick|fail/.test(box.dataset.s) || wide || box.scrollWidth > box.clientWidth || box.scrollHeight > box.clientHeight || (box.dataset.s !== 'fail' && (at('#hear').bottom > at('#cA').top + 2 || at('#cA').bottom > end.top + 2))) bad.push(t);
  } return bad;
}"""


def main():
    handler = type("Quiet", (http.server.SimpleHTTPRequestHandler,), {"log_message": lambda *a: None})
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(handler, directory=ROOT / "site"))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url, data = f"http://127.0.0.1:{server.server_port}/", json.loads((ROOT / "site/data.json").read_text())
    marts = [m[0] for m in data["marts"]]
    links = [f"#g{g['id']}m{marts.index(m)}" for g in data["goods"] for m in g["m"]]  # 물건 × 조사된 마트
    sold = [(g, m, j, round(j["u"] * k)) for k in (1.15, 1, .95, .75) for g in data["goods"][::9] for m, j in list(g["m"].items())[-1:]]  # 할인이라고 넣은 값: 더 비쌈, 그대로, 조금 쌈, 많이 쌈
    links += [f"#g{g['id']}m{marts.index(m)}p{p}x1my" for g, m, j, p in sold]
    names = [f"{g['n']} {g['z']} 사도 돼?" for g in data["goods"]] + [f"{m}에서 {g['n']} {g['z']} 할인해서 {p}원인데 사도 돼?" for g, m, j, p in sold] + [f"{g['n']} {g['z']} 할인한다는데 사도 돼?" for g in data["goods"][::9]] + [f"{m}에서 {g['n']} {g['z']} {int(g['m'][m]['u'] * 1.15)}원 1+1인데 사도 돼?" for g in data["goods"][::3] for m in list(g["m"])[:1]] + ["휴지 사도 돼?", "커피", "아이폰 사도 돼?", "이거 사도 돼?"]
    p0 = next(iter(data["goods"][0]["m"].values()))["l"]
    note3 = [{"g": g["id"], "m": m, "p": j["l"], "d": j["d"], "ok": i == 2} for i, g in enumerate(data["goods"][::200]) for m, j in list(g["m"].items())[:1]]  # 내 목록에 담긴 셋
    wrong, count, tap, pale, start, five = [], {}, 999, 99, time.time(), []

    def note(kind, size, where, bad, n=1):
        k = count.setdefault(kind, {"크기": [], "번": 0, "문제": 0})
        k["번"] += n
        k["문제"] += len(bad)
        if size not in k["크기"]:
            k["크기"].append(size)
        wrong.extend(f"{kind} {size} {where}: {b}" for b in bad)

    with sync_playwright() as p:
        chrome = next((shutil.which(x) for x in ("google-chrome", "google-chrome-stable", "chromium", "chrome") if shutil.which(x)), None)
        b = p.chromium.launch(executable_path=chrome)
        for w, h in MANY if ALL else FEW:
            size, phone = f"{w}x{h}", w < 700
            c = b.new_context(viewport={"width": w, "height": h}, is_mobile=phone, has_touch=phone, reduced_motion="reduce", service_workers="block", locale="ko-KR")
            c.add_init_script("window.SpeechRecognition = window.webkitSpeechRecognition = undefined; if (location.host) localStorage.note ??= '%s'" % json.dumps(note3, ensure_ascii=False))
            g = c.new_page()
            g.on("pageerror", lambda e: wrong.append(f"오류 {size}: {e}"))
            g.goto(url, wait_until="networkidle")
            g.wait_for_timeout(300)
            for t in g.eval_on_selector_all("#tabs button", "a => a.map(x => x.dataset.tab)"):
                g.evaluate("t => document.querySelector(`[data-tab=${t}]`).click()", t)
                for _ in json.loads(g.text_content("#feed"))[t]:
                    g.wait_for_timeout(30)
                    note("첫 화면", size, g.inner_text("#what b"), g.evaluate(FIRST))
                    g.evaluate("document.querySelector('#more').click()")
            sets = json.loads(g.text_content("#lit"))["s"]
            g.evaluate("document.querySelector('#heap').scrollIntoView()")
            g.wait_for_timeout(500)
            for t, s in sets.items():
                if not g.evaluate("t => { const b = document.querySelector(`[data-tab=${t}]`); b?.click(); return !!b; }", t):
                    continue  # 하나도 없어서 뺀 칸
                g.wait_for_timeout(200)
                n, last = g.evaluate("document.querySelectorAll('.its a').length"), len(s["d"][-1][2])
                note("털고 난 모습", size, f"{t} 지금", [] if n == last else [f"쌓인 물건 {n}, 자료는 {last}"])
                for i, d in enumerate(s["d"]):
                    if not (ALL or i in (0, len(s["d"]) - 1)):
                        continue
                    g.evaluate("i => { const e = document.querySelector('#wr'); e.value = i; e.dispatchEvent(new Event('input')); }", i)
                    g.wait_for_timeout(40)
                    bad, n = g.evaluate(HEAP)
                    note("털고 난 모습", size, f"{t} {d[1]}", bad + ([] if n == (f"{len(d[2])}개" if d[2] else "없어요") else [f"제목 {n}, 자료는 {len(d[2])}개"]))
            if not five:  # 답마다 물건 하나씩, 그리고 친구가 값을 물은 화면과 답한 화면
                g.goto(url + "item.html" + links[0])
                g.wait_for_timeout(700)
                five = [f"item.html{x}" for x in g.evaluate(KINDS, links)] + [f"item.html{links[0]}p{p0}", f"item.html{links[0]}p{p0}f{links[1][-1]}p{p0 + 100}"]
            for u in OTHER + five + ["index.html 부르기", "quiz.html 문제", "quiz.html 답", "quiz.html 결과"]:
                page, _, step = u.partition(" ")
                if step in ("", "부르기", "문제"):
                    g.goto("about:blank")
                    g.goto(url + page)
                    g.wait_for_timeout(350)
                if step == "부르기":
                    g.wait_for_timeout(900)
                    g.evaluate("[...document.querySelectorAll('#try button')].slice(0, 2).at(-1)?.click()")
                    g.wait_for_timeout(500)
                for k in {"답": ["[data-say]"], "결과": ["[data-next]", "[data-say]"] * 4 + ["[data-next]"]}.get(step, []):
                    g.evaluate("s => document.querySelector(s).click()", k)
                    g.wait_for_timeout(60)
                r = g.evaluate(COMMON)
                note("화면마다", size, u, r["bad"])
                tap, pale = min(tap, r["tap"]), min(pale, r["pale"])
            if ALL and size in ("320x568", "360x640", "390x844"):
                g.goto(url + "item.html" + links[0])
                g.wait_for_timeout(700)
                note("물건 화면", size, "", g.evaluate(ITEMS, links), len(links))
                g.goto(url)
                g.wait_for_timeout(1500)
                g.evaluate("document.querySelector('#callme').click()")
                g.wait_for_timeout(900)
                note("부르기", size, "", g.evaluate(CALLS, names), len(names))
            c.close()
            print(size, "문제", len(wrong), flush=True)
        b.close()
    server.shutdown()
    for k, v in count.items():
        print(f"{k}: 화면 크기 {len(v['크기'])}가지, {v['번']:,}번 가운데 문제 {v['문제']}")
    print(f"가장 낮은 단추 {tap}px, 작은 글자의 가장 낮은 대비 {pale:.1f}:1, {time.time() - start:.0f}초")
    print(*wrong[:60], sep="\n")
    if ALL:
        out = {"잰 자료": {"AI 답": data["week"], "마트 값": data["days"][-1]}, **count, "가장 낮은 단추(px)": tap, "작은 글자의 가장 낮은 대비": round(pale, 1), "문제": wrong}
        (ROOT / "docs/screens.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    sys.exit(1 if wrong else 0)


main()
