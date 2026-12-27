"""Regenerate the six documentation screenshots from synthetic data only."""
import tempfile
import threading
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from test_backend import FakeWeatherProvider, FakePrayerProvider, FakeGeoProvider
from server import AppContext, create_server

ROOT = Path(__file__).resolve().parents[1]


def run():
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        ctx = AppContext(root=ROOT, db_path=Path(tmp) / "demo.sqlite", token="demo",
                         weather_provider=FakeWeatherProvider(), prayer_provider=FakePrayerProvider(),
                         geocoding_provider=FakeGeoProvider(), spacedesk_probe=lambda *args: {"reachable": False})
        db = ctx.storage
        db.update_settings({"location": {"configured": True, "name": "Musterstadt"}})
        db.add_item("shop", "Haferflocken")
        db.add_item("task", "Balkonpflanzen gießen")
        db.add_item("note", "Brotteig steht im Kühlschrank")
        for title, days in [("Wasserfilter wechseln", 30), ("Rauchmelder prüfen", 90), ("Kaffeemaschine entkalken", 60)]:
            db.save_memory({"title": title, "interval_days": days})
        with create_server("127.0.0.1", 0, ctx) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            browser = pw.chromium.launch()
            try:
                page = browser.new_page(viewport={"width": 1440, "height": 1024}, locale="de-DE",
                                        timezone_id="Europe/Berlin", service_workers="block")
                page.route("**/api/media", lambda route: route.fulfill(json=[]))
                page.route("**/api/residents**", lambda route: route.fulfill(json={"profiles": []}))
                page.goto(f"http://127.0.0.1:{server.server_port}/")
                page.locator("#pairKey").fill("demo")
                page.locator("#pairForm button").click()
                expect(page.locator("#connText")).to_have_text("Mit Zuhause verbunden")

                def shot(name):
                    page.wait_for_timeout(500)
                    page.screenshot(path=ROOT / "docs/images" / (name + ".png"), animations="disabled")

                for theme in ("dark", "light", "dark"):
                    if page.locator("body").get_attribute("data-theme") != theme:
                        page.locator("#btnThemeToggle").click()
                        expect(page.locator("body")).to_have_attribute("data-theme", theme)
                    shot("cockpit-" + theme)
                for tab, name in [("climate", "climate-weather"), ("routines", "routines"), ("memory", "home-memory")]:
                    page.locator(f'[data-tab="{tab}"]').click()
                    expect(page.locator("#" + tab)).to_be_visible()
                    shot(name)
                page.locator("#btnRestTop").click()
                expect(page.locator("#restStage")).to_be_visible()
                shot("ambient-rest")
            finally:
                browser.close()
                server.shutdown()


if __name__ == "__main__":
    run()
