"""Chromium wizard checks with optional public Hamburg shift PDF and live lookup."""
import argparse
import datetime as dt
import pathlib
import sys
import tempfile
import threading
from unittest.mock import patch

from playwright.sync_api import sync_playwright, expect
from test_backend import FakeWeatherProvider, FakePrayerProvider, FakeGeoProvider
from server import AppContext, create_server
from backend import waste_links

ROOT = pathlib.Path(__file__).resolve().parents[1]


def run(args):
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        ctx = AppContext(root=ROOT, db_path=pathlib.Path(tmp) / "mock.sqlite", token="test-waste",
                         weather_provider=FakeWeatherProvider(), prayer_provider=FakePrayerProvider(),
                         geocoding_provider=FakeGeoProvider(), spacedesk_probe=lambda *args: {"reachable": False})
        server = create_server("127.0.0.1", 0, ctx)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        browser = pw.chromium.launch()
        errors = []
        try:
            page = browser.new_page(viewport={"width": 1080, "height": 1000}, locale="de-DE",
                                    timezone_id="Europe/Berlin")
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("dialog", lambda d: d.accept())
            page.route("**/api/media", lambda route: route.fulfill(json=[]))
            page.route("**/api/residents**", lambda route: route.fulfill(json={"profiles": []}))
            page.clock.install(time=dt.datetime(2026, 12, 14, 12, tzinfo=dt.timezone.utc))
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            page.locator("#pairKey").fill("test-waste")
            page.locator("#pairForm button").click()
            expect(page.locator("#connText")).to_have_text("Mit Zuhause verbunden")
            page.locator('[data-tab="family"]').click()
            loc = lambda name: page.locator("#waste" + name)
            loc("Town").fill("10115 Berlin")
            expect(loc("Links").locator("a")).to_have_attribute("href", "https://www.bsr.de/abfuhrkalender")
            loc("Town").fill("München")
            expect(loc("Links").locator("a")).to_have_attribute("href",
                "https://www.awm-muenchen.de/abfall-entsorgen/muelltonnen/abfuhrkalender")
            loc("Town").fill("Testort")
            expect(loc("Links").locator("a")).to_have_count(0)
            if args.live:
                loc("Town").fill("20095")
                loc("Lookup").click()
                expect(loc("Town")).to_have_value("Hamburg", timeout=22000)
            else:
                loc("Town").fill("Hamburg")
            expect(loc("GuideTitle")).to_contain_text("Hamburg")
            expect(loc("Links").get_by_text("Stadtreinigung Hamburg öffnen")).to_have_attribute(
                "href", "https://www.stadtreinigung.hamburg/abfuhrkalender/")
            expect(loc("Device")).to_contain_text("Computer")
            if args.shots:
                loc("Guide").screenshot(path=args.shots / "Hamburg-Assistent.png", animations="disabled")
            doc = browser.new_page()
            doc.set_content("<p>Abweichende Abfuhrtermine 2026</p><p>Mo. 21.12. &gt; Sa. 19.12.</p>")
            shifts = args.pdf.read_bytes() if args.pdf else doc.pdf()
            doc.set_content("<p>Test Hamburg</p><p>21.12.2098 Restmüll</p><p>23.12.2098 Papiertonne</p>")
            sample = doc.pdf()
            doc.close()
            def upload(data):
                loc("File").set_input_files({"name":"Hamburg.pdf","mimeType":"application/pdf","buffer":data})
            upload(shifts)
            page.wait_for_function("""() => !document.getElementById('wasteShifts').hidden ||
                !document.getElementById('wasteStatus').textContent.includes('gelesen')""", timeout=15000)
            assert loc("Shifts").is_visible(), (loc("Status").text_content(), errors)
            print(loc("Shifts").text_content())
            loc("Rules").get_by_label("Abfallart").fill("Restmüll")
            loc("Rules").get_by_label("Erster Termin").fill("2026-12-21")
            loc("Rules").get_by_label("Bis einschließlich").fill("2027-01-05")
            loc("Build").click()
            expect(loc("Corrections").locator('input[type=date]').first).to_have_value("2026-12-19")
            expect(loc("Corrections").locator('input[type=date]').last).to_have_value("2027-01-04")
            loc("Corrections").locator('input[type=date]').last.fill("2098-01-05")
            loc("Save").click()
            expect(loc("Source")).to_contain_text("Eigener Abfuhrplan")
            assert ctx.storage.get_waste()["events"] == [["2026-12-19", "Restmüll"], ["2098-01-05", "Restmüll"]]
            loc("Manage").locator("summary").first.click()
            upload(sample)
            expect(loc("Corrections").locator("input[type=date]")).to_have_count(2)
            loc("Corrections").get_by_role("checkbox").first.check()
            loc("Save").click()
            expect(loc("Source")).to_contain_text("PDF-Import")
            assert ctx.storage.get_waste()["events"] == [["2098-12-23", "Papier"]]
            loc("Manage").locator("summary").first.click()
            loc("Subscription").locator("summary").click()
            def feed(day):
                return ("BEGIN:VCALENDAR\nBEGIN:VEVENT\nDTSTART;VALUE=DATE:209812" + day +
                        "\nSUMMARY:Papier\nEND:VEVENT\nBEGIN:VEVENT\nDTSTART:20981227\nSUMMARY:Bio\nEND:VEVENT\nEND:VCALENDAR")
            with patch.object(waste_links, "feed", side_effect=[feed("22"), feed("24")]):
                loc("Url").fill("webcal://example.org/hamburg.ics?tag=secret-test")
                loc("ReadLink").click()
                loc("Kinds").get_by_role("checkbox", name="Bio übernehmen").uncheck()
                loc("Save").click()
                expect(loc("Source")).to_contain_text("Kalender-Abo")
                assert ctx.storage.get_waste()["events"] == [["2098-12-22", "Papier"]]
                assert "secret-test" not in str(ctx.storage.export_backup())
                page.reload()
                page.locator('[data-tab="family"]').click()
                loc("Manage").locator("summary").first.click()
                loc("Refresh").click()
                expect(loc("Status")).to_have_text("Abo aktualisiert.")
                assert ctx.storage.get_waste()["events"] == [["2098-12-24", "Papier"]]
                loc("Unsub").click()
                expect(loc("Status")).to_contain_text("Abo beendet")
                assert not ctx.storage.get_waste()["feedId"]
            if args.live:
                loc("Manage").locator("summary").first.click()
                loc("Subscription").locator("summary").click()
                loc("Url").fill("https://www.officeholidays.com/ics/germany/hamburg")
                loc("ReadLink").click()
                expect(loc("Preview")).to_be_visible(timeout=20000)
                loc("Cancel").click()
            assert not errors, errors
            phone = browser.new_page(**pw.devices["Pixel 5"])
            phone.route("**/api/media", lambda route: route.fulfill(json=[]))
            phone.route("**/api/residents**", lambda route: route.fulfill(json={"profiles": []}))
            phone.goto(f"http://127.0.0.1:{server.server_port}/")
            phone.locator("#pairKey").fill("test-waste")
            phone.locator("#pairForm button").click()
            expect(phone.locator("#connText")).to_have_text("Mit Zuhause verbunden")
            phone.locator('[data-tab="family"]').tap()
            expect(phone.locator("#wasteSource")).to_contain_text("ICS-Import")
            phone.locator("#wasteManage > summary").tap()
            phone.locator("#wasteTown").fill("Hamburg")
            expect(phone.locator("#wasteDevice")).to_contain_text("Android")
            phone.locator("#wasteManual summary").tap()
            assert phone.locator("#wasteCard").evaluate("e => e.scrollWidth <= e.clientWidth+1")
            print("PASS Hamburg wizard: PDF shifts, manual series, PDF list, webcal, refresh, unsubscribe, Android layout")
        finally:
            browser.close()
            server.shutdown()
            server.server_close()
            thread.join()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", type=pathlib.Path)
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--shots", type=pathlib.Path)
    run(parser.parse_args())
