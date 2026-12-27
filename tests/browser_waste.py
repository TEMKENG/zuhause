"""Run with Playwright Chromium. Isolated HTTP server, public example, mock providers."""
import argparse
import datetime as dt
import pathlib
import sys
import tempfile
import threading
from unittest.mock import patch

from playwright.sync_api import sync_playwright, expect

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from test_backend import FakeWeatherProvider, FakePrayerProvider, FakeGeoProvider
from server import AppContext, create_server
from backend import waste


def run(inkb):
    day = dt.date(2026, 12, 14) if inkb else dt.datetime.now(dt.timezone.utc).date()
    tomorrow = day + dt.timedelta(days=1)
    events = [[str(tomorrow), "Gelber Sack"], [str(day + dt.timedelta(days=4)), "Restmüll"]]
    ics = ("BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:Gelber Sack - Rathausplatz 1\n"
           f"DTSTART;VALUE=DATE:{tomorrow:%Y%m%d}\nEND:VEVENT\nEND:VCALENDAR").encode()
    if inkb:
        ics = inkb.read_bytes()
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        ctx = AppContext(root=ROOT, db_path=pathlib.Path(tmp) / "mock.sqlite", token="test-waste",
                         weather_provider=FakeWeatherProvider(), prayer_provider=FakePrayerProvider(),
                         geocoding_provider=FakeGeoProvider(), spacedesk_probe=lambda *args: {"reachable": False})
        server = create_server("127.0.0.1", 0, ctx)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        browser = pw.chromium.launch()
        errors = []

        def page_for(width):
            context = browser.new_context(viewport={"width": width, "height": 900}, timezone_id="Europe/Berlin")
            page = context.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.route("**/api/media", lambda route: route.fulfill(json=[]))
            page.route("**/api/residents**", lambda route: route.fulfill(json={"profiles": []}))
            page.clock.install(time=dt.datetime.combine(day, dt.time(16, 59, tzinfo=dt.timezone.utc)))
            page.clock.pause_at(dt.datetime.combine(day, dt.time(16, 59, 10, tzinfo=dt.timezone.utc)))
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            page.locator("#pairKey").fill("test-waste")
            page.locator("#pairForm button").click()
            expect(page.locator("#connText")).to_have_text("Mit Zuhause verbunden")
            page.locator('[data-tab="family"]').click()
            return page

        try:
            a = page_for(1280)
            b = page_for(390)
            a.locator("#wasteTown").fill("85049")
            expect(a.locator("#wasteProvider")).to_contain_text("Ingolstädter Kommunalbetriebe")
            a.get_by_role("button", name="Straßen laden").click()
            a.locator("#wasteStreet").fill("Rathausplatz", timeout=15000)
            a.locator("#wasteNumber").select_option(label="1")
            a.locator("#wasteFetch").click()
            expect(a.locator("#wasteKinds")).to_contain_text("Gelber Sack", timeout=18000)
            a.locator("#wasteSave").click()
            expect(b.locator("#wasteRows")).to_contain_text("Gelber Sack", timeout=18000)
            original = ctx.storage.get_waste()
            assert original["area"] == "20953"
            assert events[0] in original["events"] and events[1] in original["events"]
            a.locator("#wasteAll summary").click()
            expect(a.locator("#wasteAgenda")).to_contain_text(tomorrow.strftime("%d.%m."))
            a.locator("#wasteAll summary").click()
            a.locator("#wasteManage > summary").click()
            a.locator("#wasteShowRest").check()
            a.locator("#wasteSettings").click()
            expect(a.locator("#wasteStatus")).to_contain_text("Erinnerung gespeichert")
            expect(a.locator("#wasteNotice")).not_to_contain_text("Heute rausstellen")
            a.clock.fast_forward(60000)
            expect(a.locator("#wasteNotice")).to_contain_text("Heute rausstellen")
            a.locator("#btnRestTop").click()
            expect(a.locator("#wasteRest")).to_contain_text("Gelber Sack")
            a.locator("#rest").click()
            b.locator("#wasteRows button").first.click()
            expect(a.locator("#wasteRows")).to_contain_text("zurücknehmen")
            expect(a.locator("#wasteNotice")).not_to_contain_text("Heute rausstellen")
            a.locator("#wasteRows button").first.click()
            expect(b.locator("#wasteRows")).not_to_contain_text("zurücknehmen")
            if not inkb:
                # Simulate stale cache plus provider outage while the server is available.
                old = ctx.storage.get_waste()
                old.update(updated="2000-01-01T00:00:00+00:00", revision=old["revision"] + 1)
                assert ctx.storage.save_waste(old)
                with patch.object(waste, "download", side_effect=waste.Unavailable("Testausfall")):
                    a.reload()
                    a.locator('[data-tab="family"]').click()
                    expect(a.locator("#wasteStatus")).to_have_text("Testausfall")
                    assert ctx.storage.get_waste() == old
                a.locator("#wasteManage > summary").click()
                a.locator("#wasteRefresh").click()
                expect(a.locator("#wasteStatus")).to_have_text("Termine aktualisiert.")
                assert ctx.storage.get_waste()["updated"] != old["updated"]
            for width in (1024, 390, 320):
                b.set_viewport_size({"width":width, "height":850})
                assert b.locator("#wasteCard").evaluate("e => e.scrollWidth <= e.clientWidth+1"), width
            a.locator("#wasteFile").set_input_files({"name":"bad.ics","mimeType":"text/calendar","buffer":b"bad"})
            expect(a.locator("#wasteStatus")).to_contain_text("ICS-Datei")
            assert ctx.storage.get_waste()["events"] == original["events"]
            a.locator("#wasteFile").set_input_files({"name":"INKB.ics","mimeType":"text/calendar","buffer":ics})
            expect(a.locator("#wasteSave")).to_be_visible()
            a.locator("#wasteSave").click()
            expect(b.locator("#wasteSource")).to_contain_text("ICS-Import")
            saved = ctx.storage.get_waste()
            assert "Rathausplatz" not in str(saved)
            if inkb:
                assert original["events"] == saved["events"]
            b.wait_for_function("async () => !!(await caches.match('/static/js/waste-ui.js'))")
            b.context.set_offline(True)
            b.reload()
            expect(b.locator("#connText")).to_contain_text("Offline")
            b.locator('[data-tab="family"]').click()
            expect(b.locator("#wasteRows")).to_contain_text("Gelber Sack")
            expect(b.locator("#wasteRows button").first).to_be_disabled()
            assert not errors, errors
            print("PASS waste: address, preview, SSE, reminder, rest, mark/undo, mobile, ICS, offline.",
                  len(saved["events"]), "ICS entries")
        finally:
            browser.close()
            server.shutdown()
            server.server_close()
            thread.join()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--inkb", type=pathlib.Path, help="Live comparison with public Rathausplatz 1 ICS, December 2026")
    args = parser.parse_args()
    if args.inkb:
        run(args.inkb)
    else:
        today = dt.datetime.now(dt.timezone.utc).date()
        with patch.object(waste, "streets", return_value=[["Rathausplatz", [["1","20953"]]]]), \
             patch.object(waste, "download", side_effect=lambda url: (
                 '[{"name":"INGOL_REST","title":"Restmüll"}]' if "trash" in url else
                 '[{"_data":[{"cal_date":"%s","cal_garbage_type":"INGOL_GELB"},'
                 '{"cal_date":"%s","cal_garbage_type":"INGOL_REST"}]}]' %
                 (today + dt.timedelta(days=1), today + dt.timedelta(days=4)))):
            run(None)
