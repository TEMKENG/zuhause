"""Tests for the rest-screen data (next prayer/appointment) and the time-window finder."""

from __future__ import annotations

import copy
import datetime
import json
import pathlib
import sqlite3
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from backend.intelligence import collect_busy_intervals, compute_prayer_state, find_time_windows
from backend.storage import Storage, normalize_event_start
from server import AppContext, create_server, location_today

from test_backend import SAMPLE_PRAYER, SAMPLE_WEATHER, FakeGeoProvider, FakeWeatherProvider


def prayer_for(date: datetime.date, fajr: str = "05:55") -> dict:
    data = copy.deepcopy(SAMPLE_PRAYER)
    data["date"] = date.isoformat()
    data["timings"]["Fajr"] = fajr
    return data


class DatedPrayerProvider:
    """Returns sample timings for the requested day (tomorrow's Fajr differs by one minute)."""

    def __init__(self):
        self.dates = []

    def get_timings(self, latitude, longitude, method="3", school="0", timezone="Europe/Berlin", date=None):
        self.dates.append(date)
        base = datetime.date(2026, 11, 28)
        return prayer_for(date, "05:56" if date and date > base else "05:55")


def hourly_day(date: str, start_hour: int, count: int, rain=0, temp=18.0, rh=50.0, mm=0.0):
    return [
        {
            "time": f"{date}T{h:02d}:00",
            "temperature_c": temp,
            "humidity_pct": rh,
            "precipitation_probability": rain(h) if callable(rain) else rain,
            "precipitation_mm": mm,
            "weather_code": 1,
            "label": "Klar",
            "icon": "sun",
        }
        for h in range(start_hour, start_hour + count)
    ]


def weather_with(hourly, date="2026-06-10", sunrise="05:10", sunset="21:10"):
    return {
        "current": {"temperature_c": 18.0, "humidity_pct": 50.0, "label": "Klar", "icon": "sun"},
        "hourly": hourly,
        "daily": [{"date": date, "sunrise": f"{date}T{sunrise}", "sunset": f"{date}T{sunset}"}],
        "stale": False,
    }


class TestNextPrayer(unittest.TestCase):
    def test_after_isha_uses_tomorrows_real_fajr(self):
        today = datetime.date(2026, 11, 28)
        now = datetime.datetime(2026, 11, 28, 22, 0)
        state = compute_prayer_state(prayer_for(today), now, prayer_for(today + datetime.timedelta(days=1), "05:57"))
        self.assertEqual(state["next"], "Fajr")
        self.assertEqual(state["next_time"], "05:57")
        self.assertEqual(state["seconds_until_next"], (7 * 60 + 57) * 60)

    def test_after_isha_without_tomorrow_falls_back_to_todays_fajr(self):
        now = datetime.datetime(2026, 11, 28, 22, 0)
        state = compute_prayer_state(SAMPLE_PRAYER, now)
        self.assertEqual((state["next"], state["next_time"]), ("Fajr", "05:55"))

    def test_transition_moves_to_following_prayer(self):
        before = compute_prayer_state(SAMPLE_PRAYER, datetime.datetime(2026, 11, 28, 14, 21, 59))
        after = compute_prayer_state(SAMPLE_PRAYER, datetime.datetime(2026, 11, 28, 14, 22, 0))
        self.assertEqual(before["next"], "Asr")
        self.assertEqual(after["next"], "Maghrib")

    def test_missing_data_is_not_guessed(self):
        state = compute_prayer_state(None, datetime.datetime(2026, 11, 28, 12, 0))
        self.assertFalse(state["available"])
        self.assertIsNone(state["next"])

    def test_location_today_uses_household_zone_and_respects_injected_now(self):
        self.assertEqual(location_today("Europe/Berlin", datetime.datetime(2026, 3, 29, 23, 30)), datetime.date(2026, 3, 29))
        self.assertIsInstance(location_today("Invalid/Zone"), datetime.date)


class TestEventStorage(unittest.TestCase):
    def test_event_formats_location_and_validation(self):
        self.assertEqual(normalize_event_start("2026-12-05"), "2026-12-05")
        self.assertEqual(normalize_event_start("2026-12-05T17:30"), "2026-12-05T17:30")
        for bad in ("", "morgen", "2026-13-01", "2026-12-05T25:00"):
            with self.assertRaises(ValueError):
                normalize_event_start(bad)
        with tempfile.TemporaryDirectory() as tmp:
            storage = Storage(pathlib.Path(tmp) / "e.sqlite")
            item_id = storage.add_item("event", "Zahnarzt", "2026-12-05T17:30", " Musterstraße 12 ")
            storage.add_item("shop", "Milch", "", "ignored for shop items")
            items = {i["id"]: i for i in storage.list_items()}
            self.assertEqual(items[item_id]["location"], "Musterstraße 12")
            self.assertTrue(all(i["location"] == "" for i in items.values() if i["kind"] == "shop"))
            storage.toggle_item(item_id)  # cancel
            self.assertEqual({i["id"]: i for i in storage.list_items()}[item_id]["done"], 1)

    def test_legacy_items_table_is_migrated(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "legacy.sqlite"
            db = sqlite3.connect(path)
            db.execute("CREATE TABLE items(id INTEGER PRIMARY KEY, kind TEXT, text TEXT, detail TEXT, done INTEGER DEFAULT 0)")
            db.execute("INSERT INTO items(kind, text, detail) VALUES('event', 'Alt', '2026-12-01T10:00')")
            db.commit()
            db.close()
            storage = Storage(path)
            Storage(path)  # second start must not fail
            self.assertEqual(storage.list_items()[0]["location"], "")

    def test_rest_screen_privacy_settings_are_strict_booleans(self):
        with tempfile.TemporaryDirectory() as tmp:
            storage = Storage(pathlib.Path(tmp) / "s.sqlite")
            self.assertEqual(storage.get_settings()["rest_screen"]["show_event_title"], True)
            updated = storage.update_settings({"rest_screen": {"show_event_title": 0, "evil": "<script>"}})
            self.assertIs(updated["rest_screen"]["show_event_title"], False)
            self.assertNotIn("evil", updated["rest_screen"])
            self.assertIs(storage.get_settings()["rest_screen"]["show_event_location"], True)


class TestTimeWindowFinder(unittest.TestCase):
    NOW = datetime.datetime(2026, 6, 10, 7, 5)

    def windows(self, weather, items=(), prayer_days=()):
        result = find_time_windows(weather, list(prayer_days), list(items), now=self.NOW)
        return {w["key"]: w for w in result["windows"]}, result

    def test_dry_day_gives_concrete_windows(self):
        wins, result = self.windows(weather_with(hourly_day("2026-06-10", 7, 17)))
        self.assertTrue(result["available"])
        self.assertTrue(wins["laundry"]["available"])
        self.assertEqual(wins["laundry"]["start"], "2026-06-10T07:00")
        self.assertEqual(wins["laundry"]["end"], "2026-06-10T10:00")
        self.assertEqual(wins["laundry"]["confidence"], "hoch")
        self.assertIn("07:00–10:00", wins["laundry"]["summary"])

    def test_prefers_better_hours_and_avoids_rain(self):
        rain = lambda h: 80 if h < 12 else 0  # noqa: E731
        wins, _ = self.windows(weather_with(hourly_day("2026-06-10", 7, 17, rain=rain)))
        self.assertEqual(wins["laundry"]["start"], "2026-06-10T12:00")
        self.assertLessEqual(wins["walk"]["max_rain_pct"], 30)

    def test_rain_all_day_is_reported_honestly(self):
        wins, _ = self.windows(weather_with(hourly_day("2026-06-10", 7, 17, rain=90, mm=1.5)))
        self.assertFalse(wins["laundry"]["available"])
        self.assertIn("Regen", wins["laundry"]["reason"])

    def test_prayers_and_timed_events_block_but_cancelled_and_all_day_do_not(self):
        weather = weather_with(hourly_day("2026-06-10", 7, 4))  # 07:00-11:00 only
        prayer = prayer_for(datetime.date(2026, 6, 10))
        prayer["timings"].update({"Fajr": "03:00", "Dhuhr": "13:20", "Asr": "17:40", "Maghrib": "21:15", "Isha": "23:00"})
        wins, _ = self.windows(weather, prayer_days=[prayer])
        self.assertTrue(wins["laundry"]["available"])

        event = {"kind": "event", "text": "Arzt", "detail": "2026-06-10T09:00", "done": 0}
        wins, result = self.windows(weather, items=[event], prayer_days=[prayer])
        self.assertFalse(wins["laundry"]["available"])
        self.assertIn("Termine", wins["laundry"]["reason"])
        self.assertIn({"kind": "event", "label": "Termin", "at": "2026-06-10T09:00"}, result["busy"])

        harmless = [dict(event, done=1), {"kind": "event", "text": "Urlaub", "detail": "2026-06-10", "done": 0}]
        wins, _ = self.windows(weather, items=harmless, prayer_days=[prayer])
        self.assertTrue(wins["laundry"]["available"])

        prayer["timings"]["Dhuhr"] = "08:30"
        wins, _ = self.windows(weather, prayer_days=[prayer])
        self.assertFalse(wins["laundry"]["available"])

    def test_darkness_blocks_daylight_profiles_only(self):
        weather = weather_with(hourly_day("2026-06-10", 7, 17), sunrise="05:10", sunset="08:00")
        wins, _ = self.windows(weather)
        self.assertFalse(wins["laundry"]["available"])
        self.assertTrue(wins["errand"]["available"])

    def test_missing_forecast(self):
        result = find_time_windows(None, [], [], now=self.NOW)
        self.assertFalse(result["available"])
        self.assertEqual(result["windows"], [])

    def test_busy_intervals_skip_malformed_data(self):
        busy = collect_busy_intervals([None, {"date": "kaputt", "timings": {}}], [{"kind": "event", "detail": "x", "done": 0}])
        self.assertEqual(busy, [])


class TestSnapshotAndHttp(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.prayers = DatedPrayerProvider()
        self.ctx = AppContext(
            root=ROOT,
            db_path=pathlib.Path(self.tmp.name) / "srv.sqlite",
            token="k",
            weather_provider=FakeWeatherProvider(),
            prayer_provider=self.prayers,
            geocoding_provider=FakeGeoProvider(),
            spacedesk_probe=lambda h, p, t: {"reachable": False, "latency_ms": None, "error": "x"},
        )

    def tearDown(self):
        self.tmp.cleanup()

    def test_snapshot_carries_today_tomorrow_and_windows(self):
        snap = self.ctx.build_dashboard_snapshot(now=datetime.datetime(2026, 11, 28, 22, 0))
        self.assertEqual(snap["prayer"]["date"], "2026-11-28")
        self.assertEqual(snap["prayer_tomorrow"]["date"], "2026-11-29")
        self.assertEqual(snap["prayer_state"]["next_time"], "05:56")
        self.assertIn("time_windows", snap)
        self.assertIn("rest_screen", snap["settings"])
        self.assertEqual(SAMPLE_WEATHER["hourly"][0]["time"][:10], "2026-11-28")

    def test_location_change_refetches_for_new_coordinates(self):
        self.ctx.storage.update_settings({"location": {"latitude": 52.52, "longitude": 13.40, "configured": True}})
        calls = []
        original = self.prayers.get_timings

        def spy(latitude, longitude, **kw):
            calls.append((latitude, longitude))
            return original(latitude, longitude, **kw)

        self.prayers.get_timings = spy
        self.ctx.build_dashboard_snapshot(now=datetime.datetime(2026, 11, 28, 12, 0))
        self.assertEqual(calls, [(52.52, 13.40), (52.52, 13.40)])

    def test_tomorrow_failure_keeps_today(self):
        original = self.prayers.get_timings

        def flaky(*args, date=None, **kw):
            if date and date > datetime.date(2026, 11, 28):
                raise OSError("offline")
            return original(*args, date=date, **kw)

        self.prayers.get_timings = flaky
        snap = self.ctx.build_dashboard_snapshot(now=datetime.datetime(2026, 11, 28, 12, 0))
        self.assertIsNone(snap["prayer_tomorrow"])
        self.assertEqual(snap["prayer_state"]["next"], "Dhuhr")

    def test_http_event_with_location_and_invalid_date(self):
        server = create_server("127.0.0.1", 0, self.ctx)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

        def post(payload):
            req = urllib.request.Request(
                f"http://127.0.0.1:{server.server_address[1]}/api/items",
                data=json.dumps(payload).encode("utf-8"),
                headers={"X-Family-Key": "k", "Content-Type": "application/json"},
            )
            with opener.open(req, timeout=5) as resp:
                return resp.status

        try:
            self.assertEqual(post({"kind": "event", "text": "Zahnarzt", "detail": "2026-12-05T17:30", "location": "Praxis"}), 200)
            with self.assertRaises(urllib.error.HTTPError) as err:
                post({"kind": "event", "text": "Kaputt", "detail": "irgendwann"})
            self.assertEqual(err.exception.code, 400)
            event = [i for i in self.ctx.storage.list_items() if i["kind"] == "event"][0]
            self.assertEqual((event["detail"], event["location"]), ("2026-12-05T17:30", "Praxis"))
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
