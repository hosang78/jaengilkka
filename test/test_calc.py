import gzip
import json
import sys
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import calc  # noqa: E402
import mention  # noqa: E402
import collect_price as cp  # noqa: E402
from alarm import problems  # noqa: E402
from calc import judge  # noqa: E402
from mention import derive, same, spec, week_of  # noqa: E402

DAYS = [(date(2025, 10, 3) + timedelta(14 * i)).isoformat() for i in range(28)]


def j(p):
    return judge(DAYS, {d: v for d, v in zip(DAYS, p) if v})


class Judge(unittest.TestCase):
    def test_flat(self):
        self.assertEqual(j([4150] * 28)["k"], "flat")

    def test_two_sales(self):
        p = [11900] * 28
        p[8] = p[9] = 5400
        p[25] = 5900
        r = j(p)
        self.assertEqual((r["k"], r["t"], r["e"], r["u"]), ("sale", 5900, 2, 11900))

    def test_risen_price_is_not_a_sale(self):
        """평가에서 지적받은 실제 기록. 오르기 전의 값을 할인으로 세지 않는다"""
        trevi = [990] * 5 + [1800, 990, 950, 950, 950, 950, 990, 990, 990, 990, 950, 950, 950, 950] + [990] * 6 + [1800, 1800, 990]
        r = j(trevi)
        self.assertEqual(r["u"], 990)
        self.assertNotIn("t", r)
        rice = [1500] * 6 + [1850, 1850] + [1500] * 12 + [1850, 2100] + [1780] * 6
        r = j(rice)
        self.assertEqual(r["u"], 1780)
        self.assertNotIn("t", r)
        bleach = [6800] * 19 + [7500] * 8 + [6750]
        self.assertNotIn("t", j(bleach))
        milk = [3800] + [4180] * 20 + [3380] + [4180] * 6
        self.assertNotIn("t", j(milk))

    def test_long_low_price_becomes_usual(self):
        r = j([14900] * 14 + [7450] * 14)
        self.assertEqual((r["u"], r["k"]), (7450, "settled"))

    def test_too_little(self):
        self.assertIsNone(j([1000] * 10 + [0] * 18))
        self.assertIsNone(j([1000] * 20 + [0] * 8))


class Deal(unittest.TestCase):
    def test_kind(self):
        """스티커가 붙은 값은 그날까지의 평소 값과 견준다"""
        k = lambda *p: calc.deal_kind(list(p))  # noqa: E731
        self.assertEqual(k(8000, 8000, 8000, 8000, 8000), "same")
        self.assertEqual(k(8000, 8000, 8000, 8000, 7000), "real")
        self.assertEqual(k(8000, 8000, 8000, 8000, 7600), "bit")
        self.assertEqual(k(8000, 8000, 8000, 8000, 9000), "up")

    def test_record(self):
        """스티커가 붙은 때를 처음 보인 뒤 지난 날로 나눈다. 1+1일 수 있는 때는 빼고, 스티커를 적지 않은 조사일은 건너뛰고, 언제 붙었는지 모르면 석 달이 넘어야 센다"""
        d = DAYS[:8]
        hist = {("1", "가"): dict(zip(d, [1000] * 5 + [700, 700, 700])), ("2", "가"): dict(zip(d, [500] * 8)), ("3", "가"): dict(zip(d, [900] * 8))}
        deal = {"가": {x: {"2": 1, "3": 0, **({"1": 1} if x >= d[5] else {})} for x in d if x != d[3]}}
        r = calc.deal_record(d, hist, deal, {"1", "2", "3"})
        self.assertEqual((r["n"], r["real"], r["same"], r["up"], r["bit"]), (7, 3, 4, 0, 0))
        # 1번은 여섯째 조사에 처음 붙어 0, 14, 28일째. 2번은 첫 조사부터라 석 달(92일)이 넘는 여덟째 조사(98일)만
        self.assertEqual(r["age"], [[1, 1], [2, 2], [0, 0], [0, 0], [1, 0]])
        self.assertEqual([x[0] for x in r["days"]], d[4:])
        self.assertEqual(r["on"], {"가": d[:3] + d[4:]})  # 스티커를 적지 않은 조사일은 빠진다
        self.assertEqual(r["days"][-1][1:], [["1"], ["1", "2"]])


class Mention(unittest.TestCase):
    def test_quote(self):
        """이름이 "가성비"보다 한참 뒤에 나와도 한마디는 짧다"""
        t = "가성비를 먼저 본다면 " + "용량이 넉넉하고 향이 무난한 제품이 좋은데, " * 6 + "대표로는 투게더를 꼽습니다."
        for x in (t, t[::-1].replace("더게투", "투게더").replace("비성가", "가성비")):
            q = mention.quote(x, "투게더", mention.CHEAP)
            self.assertLessEqual(len(q), 80)
            self.assertIn("투게더", q)
            self.assertIn("가성비", q)

    def test_words(self):
        goods = [{"goodId": "1", "goodName": "맥심 티오피 마스터 라떼(275ml)", "goodSmlclsCode": "a"}]
        say = lambda t: [{"question": {"slug": "s", "text": "컵커피 추천"}, "week_start": "2026-12-20", "responses": [{"model_id": "m", "response_text": t}]}]  # noqa: E731
        self.assertNotIn("맥심 티오피", derive(say("에티오피아 원두"), goods, {"a": "캔커피"})["lines"])
        x = derive(say("맥심 티오피가 좋아요"), goods, {"a": "캔커피"})
        self.assertEqual(x["lines"]["맥심 티오피"]["캔커피"]["m"], ["m"])

    def test_only_same_kind(self):
        goods = [{"goodId": "1", "goodName": "크리넥스 울트라클린 3겹(30롤)", "goodSmlclsCode": "a"}, {"goodId": "2", "goodName": "크리넥스 안심 키친타월(6롤)", "goodSmlclsCode": "b"}]
        q = [{"question": {"slug": "s", "text": "도톰한 키친타월 추천"}, "week_start": "2026-12-20", "responses": [{"model_id": "openai/gpt-6-luna", "response_text": "크리넥스 키친타월이 좋아요"}]}]
        x = derive(q, goods, {"a": "화장지", "b": "키친타월"})
        self.assertEqual(list(x["lines"]["크리넥스 화장지·티슈"]), ["키친타월"])
        self.assertEqual(x["ais"], ["ChatGPT"])

    def test_value_claims(self):
        goods = [{"goodId": "1", "goodName": "아이시스(2L)", "goodSmlclsCode": "a"}, {"goodId": "2", "goodName": "크리넥스 울트라클린 3겹(30롤)", "goodSmlclsCode": "b"}]
        kinds = {"a": "생수", "b": "화장지"}

        def v(text, line, kind, q):
            x = derive([{"question": {"slug": "s", "text": q}, "week_start": "2026-12-20", "responses": [{"model_id": "openai/x", "response_text": text}]}], goods, kinds)
            return x["lines"].get(line, {}).get(kind, {}).get("v")
        self.assertTrue(v("가성비는 아이시스가 좋아요.", "아이시스", "생수", "가성비 좋은 생수 뭐 있어?"))
        # 가성비는 다른 물건이고 아이시스는 무난하다는 말이다
        self.assertFalse(v("가성비만 보면 노브랜드, 무난한 것을 원하면 아이시스 추천해요.", "아이시스", "생수", "가성비 좋은 생수 뭐 있어?"))
        self.assertFalse(v("크리넥스는 가성비가 떨어진다는 결과가 있었습니다.", "크리넥스 화장지·티슈", "화장지", "가성비 좋은 화장지 브랜드 뭐야?"))


class Same(unittest.TestCase):
    def test_other_product(self):
        """AI가 말한 것과 다른 용량, 맛, 묶음이면 따지지 않는다"""
        g = lambda n, q, u: {"goodName": n, "goodTotalCnt": q, "goodUnitDivCode": u}  # noqa: E731
        ask = lambda s, name, x: same(spec(s, name), x)  # noqa: E731
        self.assertFalse(ask("테크 클린앤리프레시 액체세제 8L가 16,500원", "테크", g("테크 실내건조 액체세제(2.7L)", "2700", "ML")))
        self.assertFalse(ask("케라시스 1L(22,910원)는 가성비 제품", "케라시스", g("케라시스 트리트먼트(300ml)", "300", "ML")))
        self.assertFalse(ask("온더바디: 대용량 3종 세트가 가성비", "온더바디", g("온더바디 바디워시(900g)", "900", "G")))
        self.assertTrue(ask("아이시스 ECO 2L 12개를 가성비 1위로", "아이시스", g("아이시스(2L)", "2000", "ML")))
        self.assertTrue(ask("열라면: 가성비 좋은 매운맛", "열라면", g("열라면(5개입)", "5", "EA")))
        self.assertFalse(ask("진라면 매운맛: 가성비", "진라면", g("진라면 순한맛(5개입)", "5", "EA")))


class Gaps(unittest.TestCase):
    def test_late_mart(self):
        """마트 하나가 덜 공개된 조사일만 다시 받을 대상으로 본다"""
        chain = {str(i): "이마트" if i < 10 else "GS더프레시" for i in range(20)}
        old = cp.PRICE
        with tempfile.TemporaryDirectory() as d:
            cp.PRICE = Path(d)
            for day, n in (("2026-01-02", 20), ("2026-01-16", 11), ("2026-01-30", 19)):
                with gzip.open(cp.PRICE / f"{day}.csv.gz", "wt") as f:
                    f.writelines(f"1,{i},100,,,,\n" for i in range(n))
            try:
                self.assertEqual([cp.gaps(x, chain) for x in ("2026-01-02", "2026-01-16", "2026-01-30")], [[], ["GS더프레시"], []])
            finally:
                cp.PRICE = old

    def test_week_keeps_names_only(self):
        """지난주와 견줄 자료에는 답의 글이 남지 않는다. 묻는 종류가 다른 질문은 잇지 않는다"""
        goods = [{"goodId": "1", "goodName": "트레비 탄산수 플레인(500ml)", "goodSmlclsCode": "a"}]
        q = lambda t: {"question": {"slug": t, "text": t}, "responses": [{"model_id": "openai/x", "response_text": "트레비가 좋아요"}, {"model_id": "google/x", "response_text": "씨그램이요"}, {"model_id": "anthropic/x", "response_text": None}]}  # noqa: E731
        self.assertEqual(week_of([q("탄산수 추천"), q("제로 탄산 추천"), q("노트북 추천")], goods, {"a": "탄산수"}), {"탄산수 추천": {"on": [0, 1], "say": {"트레비": [0]}}})

    def test_new_this_week(self):
        """새 추천은 지난주에 아무 AI도 말하지 않다가 이번 주에 나온 물건이다. 두 주 모두 답한 AI끼리만 견준다"""
        goods = [{"goodId": "1", "goodName": "트레비 탄산수 플레인(500ml)", "goodSmlclsCode": "a"}, {"goodId": "2", "goodName": "씨그램 탄산수 플레인(500ml)", "goodSmlclsCode": "a"}]
        say = [{"트레비": [0]}, {"트레비": [0], "씨그램": [1]}, {"트레비": [1], "씨그램": [2]}, {"씨그램": [0]}]
        on = [[0, 1], [0, 1], [0, 1, 2], [0, 1, 2]]
        old = calc.D
        with tempfile.TemporaryDirectory() as t:
            calc.D = Path(t)
            try:
                (calc.D / "weeks").mkdir()
                (calc.D / "asks.json").write_text(json.dumps({"q": "맛있는 탄산수 추천해 줘"}))
                for i, (o, x) in enumerate(zip(on, say)):
                    (calc.D / "weeks" / f"{date(2026, 11, 1) + timedelta(7 * i)}.json").write_text(json.dumps({"q": {"on": o, "say": x}}))
                weeks, by, change = calc.said_by_week(goods, {"a": {"codeName": "탄산수"}})
            finally:
                calc.D = old
        self.assertEqual(len(weeks), 4)
        # 셋째 주에 씨그램을 말한 것은 둘째 주에 답이 없던 AI뿐이라 빠진 것도 새것도 아니다
        self.assertEqual(change["each"], [[["씨그램", "탄산수"]], [], []])
        self.assertEqual((change["new"], change["gone"]), ([], [["트레비", "탄산수", 1]]))

    def test_alarm(self):
        """자료가 멈추면 알리고, 제때면 조용하다"""
        d = date(2027, 1, 20)
        self.assertEqual(problems(d, date(2027, 1, 17), date(2026, 12, 18)), [])
        self.assertEqual(len(problems(d, date(2027, 1, 3), date(2026, 12, 1), False)), 3)


if __name__ == "__main__":
    unittest.main()
