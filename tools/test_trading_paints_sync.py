import unittest
from validate_trading_paints import validate_snapshot

def paint(n):
    return {"id":str(n),"title":"Test","vehicle":"NASCAR Cup Series Next Gen Ford Mustang","url":f"https://www.tradingpaints.com/showroom/view/{n}/Test","image":f"https://showroom-assets.tradingpaints.gg/thumbs/{n}_1.jpg"}
class Validation(unittest.TestCase):
    def test_sorted(self):
        self.assertEqual([p["id"] for p in validate_snapshot([paint(1),paint(2)],2)],["2","1"])
    def test_duplicate(self):
        with self.assertRaises(RuntimeError): validate_snapshot([paint(1),paint(1)],2)
    def test_incomplete(self):
        with self.assertRaises(RuntimeError): validate_snapshot([paint(1)],2)
    def test_wrong_link(self):
        p=paint(1);p["url"]=paint(2)["url"]
        with self.assertRaises(RuntimeError): validate_snapshot([p],1)
    def test_wrong_host(self):
        p=paint(1);p["image"]="https://example.com/thumbs/1_1.jpg"
        with self.assertRaises(RuntimeError): validate_snapshot([p],1)
if __name__=="__main__":
    unittest.main()
