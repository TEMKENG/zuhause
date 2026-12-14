import json
import unittest
from unittest.mock import patch
from backend import waste


class WasteTests(unittest.TestCase):
    def test_following_year(self):
        current = ["2098-12-31", "Papier"]
        obsolete = ["2099-01-01", "Restmüll"]
        replacement = ["2099-01-02", "Restmüll"]
        old = dict(waste.empty(), events=[current, obsolete], done=[current, obsolete])
        result = waste.change(old, dict(action="replace", events=[replacement], keepEarlier=True))
        self.assertEqual(result["events"], [current, replacement])
        self.assertEqual(result["done"], [current])

    def test_validation(self):
        for events in [None, [], [["2028-02-31", "Papier"]], [["2027-05-01", "  "]],
                       [["2099-12-31", 1]], [["2099-01-01", "Bio"]] * 2001]:
            with self.assertRaises(ValueError):
                waste.normalize(events)
        with self.assertRaises(ValueError):
            waste.change(waste.empty(), dict(action="replace", events=[["2000-01-01", "Bio"]]))
        for city, area in [("example.org", "1"), ("87", "1&other=2"), ("87", None)]:
            with self.assertRaises(ValueError):
                waste.collections(city, area)

    @patch("backend.waste.download")
    def test_provider(self, download):
        download.return_value = json.dumps([
            dict(name="Rathausplatz", houseNumbers=[["1", "20953"], ["2", "20956"]]),
            dict(name="Musterstraße", houseNumbers=[], houseNumberFrom="4", houseNumberTo="4", area_id="99")])
        self.assertEqual(waste.streets("87")[1][1], [["4", "99"]])
        self.assertNotIn("Rathausplatz", download.call_args.args[0])
        download.return_value = json.dumps([dict(name="Straße (Ortsteil)", area_id="1")])
        self.assertEqual(waste.streets("71169")[0][1], [["", "1"]])
        download.side_effect = [json.dumps([dict(name="INGOL_GELB", title="GelberSack")]),
            json.dumps([dict(_data=[dict(cal_date="2098-12-15", cal_garbage_type="INGOL_GELB")])])]
        self.assertEqual(waste.collections("87", "20953"), [["2098-12-15", "Gelber Sack"]])
        self.assertIn("area_id=20953", download.call_args.args[0])
        download.side_effect = None
        download.return_value = "<html>Fehler</html>"
        with self.assertRaises(waste.Unavailable):
            waste.collections("87", "20953")
        download.return_value = '<a href="/app/darmstadt">Darmstadt</a>'
        self.assertEqual(waste.directory("DARMSTADT")[0]["slug"], "darmstadt")
        download.side_effect = ['{"places":[{"place name":"Darmstadt"}]}', download.return_value]
        self.assertEqual(waste.directory("64283")[0]["name"], "Darmstadt")

    def test_refresh(self):
        pair = ["2099-12-31", "Papier"]
        old = dict(waste.empty(), city="87", area="20953", events=[pair], done=[pair])
        new = waste.change(old, {"action":"refresh"}, lambda c,a: [pair])
        self.assertEqual(new["done"], [pair])
        changed = waste.change(old, {"action":"refresh"}, lambda c,a: [["2099-12-30","Papier"]])
        self.assertEqual(changed["done"], [])
        self.assertEqual(old["done"], [pair])
        with self.assertRaises(ValueError):
            waste.change(old, dict(action="settings", reminder="25:10"))
