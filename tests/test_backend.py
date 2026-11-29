"""Comprehensive backend & HTTP integration tests for Zuhause."""

from __future__ import annotations

import datetime
import json
import pathlib
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from backend.intelligence import (
    analyze_climate,
    build_daily_briefing,
    compute_prayer_state,
    determine_ambient_context,
    enrich_memories,
    evaluate_routines,
)
from backend.providers import (
    AlAdhanPrayerProvider,
    CachedFetcher,
    OpenMeteoWeatherProvider,
    round_coord,
)
from backend.spacedesk import SPACEDESK_ANDROID_PACKAGE, get_spacedesk_status
from backend.storage import Storage
from server import AppContext, create_server


SAMPLE_WEATHER = {
    "provider": "Open-Meteo",
    "timezone": "Europe/Berlin",
    "current": {
        "time": "2026-11-28T08:00",
        "temperature_c": 10.0,
        "apparent_temperature_c": 8.5,
        "humidity_pct": 62.0,
        "precipitation_mm": 0.0,
        "wind_speed_kmh": 11.0,
        "weather_code": 2,
        "is_day": True,
        "label": "Leicht bewölkt",
        "icon": "partly",
    },
    "hourly": [
        {"time": "2026-11-28T08:00", "temperature_c": 10.0, "humidity_pct": 62.0, "precipitation_probability": 10, "precipitation_mm": 0.0, "weather_code": 2, "label": "Leicht bewölkt", "icon": "partly"},
        {"time": "2026-11-28T09:00", "temperature_c": 11.0, "humidity_pct": 60.0, "precipitation_probability": 15, "precipitation_mm": 0.0, "weather_code": 2, "label": "Leicht bewölkt", "icon": "partly"},
        {"time": "2026-11-28T10:00", "temperature_c": 12.0, "humidity_pct": 75.0, "precipitation_probability": 75, "precipitation_mm": 1.2, "weather_code": 61, "label": "Leichter Regen", "icon": "rain"},
    ],
    "daily": [
        {"date": "2026-11-28", "temp_max_c": 12.0, "temp_min_c": 5.0, "sunrise": "2026-11-28T07:38", "sunset": "2026-11-28T16:28", "precipitation_probability_max": 75, "precipitation_sum_mm": 2.4, "weather_code": 61, "label": "Leichter Regen", "icon": "rain"}
    ],
    "fetched_at": 1700000000.0,
    "stale": False,
    "source": "live",
}

SAMPLE_PRAYER = {
    "provider": "AlAdhan",
    "date": "2026-11-28",
    "gregorian": "28-11-2026",
    "hijri": "18-06-1448",
    "timings": {
        "Fajr": "05:55",
        "Sunrise": "07:38",
        "Dhuhr": "12:34",
        "Asr": "14:22",
        "Sunset": "16:28",
        "Maghrib": "16:28",
        "Isha": "18:05",
    },
    "method": {"id": "3", "name": "Muslim World League"},
    "school": {"id": "0", "name": "Standard"},
    "fetched_at": 1700000000.0,
    "stale": False,
    "source": "live",
}


class FakeWeatherProvider:
    def get_forecast(self, latitude, longitude, timezone="auto"):
        return SAMPLE_WEATHER


class FakePrayerProvider:
    def get_timings(self, latitude, longitude, method="3", school="0", timezone="Europe/Berlin", date=None):
        return SAMPLE_PRAYER


class FakeGeoProvider:
    def search(self, query, count=6):
        return [{"name": "München", "admin1": "Bayern", "country": "Deutschland", "latitude": 48.137, "longitude": 11.575, "timezone": "Europe/Berlin"}]


class TestZuhauseIntelligence(unittest.TestCase):
    def test_coordinate_privacy_rounding(self):
        self.assertEqual(round_coord(48.80754321), 48.81)
        self.assertEqual(round_coord(11.36729876), 11.37)

    def test_cached_fetcher_offline_fallback(self):
        with tempfile.TemporaryDirectory() as tmp:
            storage = Storage(pathlib.Path(tmp) / "test.sqlite")
            calls = {"n": 0}

            def flaky_http(url, timeout):
                calls["n"] += 1
                if calls["n"] == 1:
                    return {"ok": True, "val": 42}
                raise OSError("network down")

            fetcher = CachedFetcher(storage, http_get_json=flaky_http)
            live = fetcher.fetch("k1", "https://example.invalid", ttl_seconds=1)
            self.assertEqual(live["source"], "live")
            self.assertFalse(live["stale"])

            # Force cache expiry -> triggers network failure -> falls back to SQLite cache
            fetcher._mem["k1"]["fetched_at"] -= 10
            fallback = fetcher.fetch("k1", "https://example.invalid", ttl_seconds=1)
            self.assertEqual(fallback["source"], "offline_fallback")
            self.assertTrue(fallback["stale"])
            self.assertEqual(fallback["data"]["val"], 42)

    def test_prayer_countdown_and_madhhab_provider(self):
        now = datetime.datetime(2026, 11, 28, 12, 24, 0)
        pstate = compute_prayer_state(SAMPLE_PRAYER, now=now)
        self.assertTrue(pstate["available"])
        self.assertEqual(pstate["next"], "Dhuhr")
        self.assertEqual(pstate["seconds_until_next"], 600)
        self.assertIn("Fajr", pstate["passed"])

        with tempfile.TemporaryDirectory() as tmp:
            storage = Storage(pathlib.Path(tmp) / "p.sqlite")
            captured = {}

            def mock_aladhan(url, timeout):
                captured["url"] = url
                return {
                    "data": {
                        "timings": SAMPLE_PRAYER["timings"],
                        "meta": {"method": {"name": "Diyanet"}},
                        "date": {"gregorian": {"date": "28-11-2026"}, "hijri": {"date": "18-06-1448"}},
                    }
                }

            provider = AlAdhanPrayerProvider(CachedFetcher(storage, http_get_json=mock_aladhan))
            res = provider.get_timings(48.8075, 11.3672, method="13", school="1", date=datetime.date(2026, 11, 28))
            self.assertIn("method=13", captured["url"])
            self.assertIn("school=1", captured["url"])
            self.assertEqual(res["school"]["id"], "1")

    def test_daily_briefing_combines_all_sources(self):
        now = datetime.datetime(2026, 11, 28, 8, 15, 0)
        items = [{"id": 1, "kind": "event", "text": "Zahnarzt", "detail": "2026-11-28T15:00", "done": 0}]
        memories = [{"id": 1, "title": "Luftfilter wechseln", "next_due_at": "2026-11-28", "expiry_date": None}]
        briefing = build_daily_briefing(SAMPLE_WEATHER, SAMPLE_PRAYER, items, memories, "Gaimersheim", now=now)
        self.assertIn("Guten Morgen!", briefing["summary"])
        self.assertIn("12 °C", briefing["summary"])
        self.assertIn("Fajr ist bereits vorbei", briefing["summary"])
        self.assertIn("Dhuhr um 12:34 Uhr", briefing["summary"])
        self.assertIn("Regen", briefing["summary"])
        self.assertIn("Zahnarzt", briefing["summary"])
        self.assertIn("Luftfilter wechseln", briefing["summary"])

    def test_climate_never_invents_indoor_values_and_uses_real_sensors(self):
        # Without sensors: must strictly report has_indoor_sensors=False
        no_sensor = analyze_climate(SAMPLE_WEATHER, [])
        self.assertFalse(no_sensor["has_indoor_sensors"])
        self.assertEqual(no_sensor["indoor_sensors"], [])
        self.assertIn("Kein Innensensor", no_sensor["recommendation"])

        # With real high-humidity indoor sensor: detects condensation risk & recommends dehumidifying ventilation
        real_sensor = [{
            "id": "wz",
            "name": "Wand-Hygrometer",
            "room": "Wohnzimmer",
            "source": "manual",
            "temperature_c": 21.5,
            "humidity_pct": 72.0,
            "updated_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        }]
        with_sensor = analyze_climate(SAMPLE_WEATHER, real_sensor)
        self.assertTrue(with_sensor["has_indoor_sensors"])
        self.assertEqual(with_sensor["status"], "recommended")
        self.assertTrue(any("Kondensations" in a for a in with_sensor["alerts"]))

    def test_routines_and_ambient_context(self):
        with tempfile.TemporaryDirectory() as tmp:
            storage = Storage(pathlib.Path(tmp) / "r.sqlite")
            routines = storage.list_routines()
            # 12:26 -> 8 min before Dhuhr (12:34) + rain >= 60% in next 3h
            now_midday = datetime.datetime(2026, 11, 28, 12, 26, 0)
            active = evaluate_routines(routines, SAMPLE_WEATHER, SAMPLE_PRAYER, now=now_midday)
            triggers = {a["trigger_type"] for a in active}
            self.assertIn("prayer_before", triggers)
            self.assertIn("weather_rain", triggers)

            # Night window 23:00 -> night ambient mode
            now_night = datetime.datetime(2026, 11, 28, 23, 0, 0)
            active_night = evaluate_routines(routines, SAMPLE_WEATHER, SAMPLE_PRAYER, now=now_night)
            pstate = compute_prayer_state(SAMPLE_PRAYER, now=now_night)
            ambient = determine_ambient_context(storage.get_settings(), active_night, pstate, SAMPLE_WEATHER, now=now_night)
            self.assertEqual(ambient["mode"], "night")
            self.assertGreater(ambient["suggested_dim"], 0)

    def test_digital_home_memory_and_history(self):
        with tempfile.TemporaryDirectory() as tmp:
            storage = Storage(pathlib.Path(tmp) / "m.sqlite")
            m = storage.save_memory({
                "title": "Kaffeemaschine entkalken",
                "category": "Geräte & Wartung",
                "interval_days": 30,
                "next_due_at": "2026-11-20",
            })
            enriched = enrich_memories(storage.list_memories(), today=datetime.date(2026, 11, 28))
            self.assertEqual(enriched[0]["status"], "overdue")

            completed = storage.complete_memory(m["id"], "Entkalker Tabs verwendet")
            self.assertEqual(len(completed["history"]), 1)
            self.assertEqual(completed["history"][0]["note"], "Entkalker Tabs verwendet")
            self.assertIsNotNone(completed["next_due_at"])

    def test_spacedesk_status_and_official_launch_targets(self):
        ok_status = get_spacedesk_status(
            {"host": "192.168.178.20", "port": 28252, "mode": "android_app", "auto_reconnect": True},
            probe_fn=lambda h, p, t: {"reachable": True, "latency_ms": 2.4, "error": None},
        )
        self.assertEqual(ok_status["state"], "ready")
        self.assertTrue(ok_status["reachable"])
        self.assertIn(SPACEDESK_ANDROID_PACKAGE, ok_status["launch"]["android_intent"])

        down_status = get_spacedesk_status(
            {"host": "192.168.178.20", "port": 28252, "mode": "android_app", "auto_reconnect": True},
            probe_fn=lambda h, p, t: {"reachable": False, "latency_ms": None, "error": "refused"},
        )
        self.assertEqual(down_status["state"], "unreachable")
        self.assertFalse(down_status["reachable"])


class TestHttpServer(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.ctx = AppContext(
            root=ROOT,
            db_path=pathlib.Path(self.tmp.name) / "srv.sqlite",
            token="test-secret-key",
            weather_provider=FakeWeatherProvider(),
            prayer_provider=FakePrayerProvider(),
            geocoding_provider=FakeGeoProvider(),
            spacedesk_probe=lambda h, p, t: {"reachable": True, "latency_ms": 1.1, "error": None},
        )
        self.server = create_server("127.0.0.1", 0, self.ctx)
        self.port = self.server.server_address[1]
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.tmp.cleanup()

    def _req(self, path, data=None, key="test-secret-key"):
        headers = {}
        if key is not None:
            headers["X-Family-Key"] = key
        body = None
        if data is not None:
            body = json.dumps(data).encode("utf-8")
            headers["Content-Type"] = "application/json"
        req = urllib.request.Request(f"http://127.0.0.1:{self.port}{path}", data=body, headers=headers)
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        with opener.open(req, timeout=5) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))

    def test_auth_and_dashboard_endpoints(self):
        # Missing key -> 403
        with self.assertRaises(urllib.error.HTTPError) as cm:
            self._req("/api/dashboard", key=None)
        self.assertEqual(cm.exception.code, 403)

        # Valid dashboard snapshot
        code, snap = self._req("/api/dashboard")
        self.assertEqual(code, 200)
        self.assertIn("briefing", snap)
        self.assertIn("climate", snap)
        self.assertIn("spacedesk", snap)
        self.assertIn("ambient", snap)

        # Save spacedesk config & sensor reading
        code, sd = self._req("/api/spacedesk/config", {"host": "192.168.1.50", "port": 28252})
        self.assertEqual(code, 200)
        self.assertEqual(sd["spacedesk"]["host"], "192.168.1.50")

        code, sensor = self._req("/api/sensors/reading", {"name": "Sensor 1", "room": "Bad", "temperature_c": 22.0, "humidity_pct": 68.0})
        self.assertEqual(code, 200)
        self.assertEqual(sensor["sensor"]["room"], "Bad")

        # Full backup export
        code, backup = self._req("/api/backup")
        self.assertEqual(code, 200)
        self.assertEqual(len(backup["sensors"]), 1)


if __name__ == "__main__":
    unittest.main()
