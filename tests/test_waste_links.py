import socket
import unittest
from unittest.mock import patch

from backend import waste, waste_links


class LinkTests(unittest.TestCase):
    def test_calendar_urls(self):
        for scheme in ("webcal", "webcals", "https"):
            self.assertEqual(waste_links._url(scheme + "://example.org/ab.ics?x=3"),
                             ("example.org", "/ab.ics?x=3"))
        for bad in ["http://example.org", "https://name:pw@example.org/", "file:///calendar",
                    "https://example.org:8080/", "https://localhost/", "https://127.0.0.1/",
                    "https://printer.local/", "https://example.org/\n", None]:
            with self.assertRaises(ValueError):
                waste_links._url(bad)

    def test_private_destination_excluded(self):
        for address in ("127.0.0.1", "192.168.1.1", "169.254.169.254", "::1", "fe80::1"):
            with patch.object(socket, "getaddrinfo", return_value=[
                    (socket.AF_INET, 1, 0, "", ("1.1.1.1", 443)),
                    (socket.AF_INET, 1, 0, "", (address, 443))]), patch.object(socket, "socket") as connect:
                with self.assertRaises(ValueError):
                    waste_links.feed("https://example.org/public.ics")
                connect.assert_not_called()

    def test_feed_update(self):
        key = "a" * 32
        first = ["2099-01-02", "Papier"]
        second = ["2099-01-05", "Biotonne"]
        subscribed = waste.change(waste.empty(), dict(action="replace", feedId=key, events=[first]))
        subscribed = waste.change(subscribed, dict(action="mark", event=first, done=True))
        updated = waste.change(subscribed, dict(action="syncFeed", feedId=key, events=[first, second]))
        self.assertEqual(updated["done"], [first])
        frozen = waste.change(updated, dict(action="unsubscribe"))
        self.assertEqual(frozen["events"], [first, second])
        with self.assertRaises(ValueError):
            waste.change(frozen, dict(action="syncFeed", feedId=key, events=[second]))

    @patch.object(waste_links, "_wiki")
    def test_website(self, wiki):
        page = {"query":{"pages":{"1":{"ns":0, "title":"Hamburg", "pageprops":{"wikibase_item":"Q1055"}}}}}
        def claim(prop, value):
            return {"claims":{prop:[{"mainsnak":{"datavalue":{"value":value}}}]}}
        country = claim("P17", {"id":"Q183"})
        wiki.side_effect = [page, country, claim("P856", "https://www.hamburg.de/")]
        self.assertEqual(waste_links.municipality("Hamburg")["url"], "https://www.hamburg.de/")
        wiki.side_effect = [page, country, claim("P856", "javascript:void(0)")]
        self.assertIsNone(waste_links.municipality("Hamburg"))
        wiki.side_effect = [page, claim("P17", {"id":"Q30"})]
        self.assertIsNone(waste_links.municipality("Hamburg"))
