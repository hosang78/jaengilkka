import sys
import unittest
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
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


if __name__ == "__main__":
    unittest.main()
