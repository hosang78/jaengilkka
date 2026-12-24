import gzip
import sys
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import collect_price as cp  # noqa: E402
from calc import judge  # noqa: E402
from mention import derive  # noqa: E402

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

    def test_target_is_a_real_price(self):
        p = [27900, 18900] * 6 + [18900] * 16
        r = j(p)
        self.assertTrue("t" not in r or r["t"] in p)
        self.assertEqual(r["k"], "settled")

    def test_too_little(self):
        self.assertIsNone(j([1000] * 10 + [0] * 18))
        self.assertIsNone(j([1000] * 20 + [0] * 8))


class Mention(unittest.TestCase):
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


if __name__ == "__main__":
    unittest.main()
