"""Optional Chromium integration tests. Requires Playwright; no production DB/network.
Run: python tests/browser_features.py (after playwright install chromium).
Starts its own ephemeral static server; API responses are deterministic fixtures.
"""
from __future__ import annotations
import copy
import datetime
import functools
import http.server
import json
from pathlib import Path
import sys
import threading

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / 'tests')]
from backend.storage import DEFAULT_SETTINGS
from test_backend import SAMPLE_WEATHER, SAMPLE_PRAYER

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?')[0] in ('/sw.js', '/manifest.webmanifest'):
            self.path = '/static' + self.path
        try:
            super().do_GET()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass  # A browser switching offline may cancel an in-flight static request.

    def log_message(self, *args):
        pass


def run():
    settings = copy.deepcopy(DEFAULT_SETTINGS)
    settings['location']['configured'] = True
    settings['prayer']['notifications'] = False
    fixture = dict(settings=settings, weather=SAMPLE_WEATHER, prayer=SAMPLE_PRAYER,
                   prayer_state={'available': False}, items=[], memories=[], routines=[],
                   active_routines=[], ambient={'mode': 'day'}, sensors=[], time_windows={})
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=str(ROOT)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={'width': 1280, 'height': 800}, service_workers='block')
            page = context.new_page()
            page.clock.install(time=datetime.datetime(2026, 12, 3, 12, 0, tzinfo=datetime.timezone.utc))
            page.clock.pause_at(datetime.datetime(2026, 12, 3, 12, 0, 1, tzinfo=datetime.timezone.utc))
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.on('dialog', lambda dialog: dialog.accept())
            def api(route):
                url = route.request.url
                data = fixture if '/api/dashboard' in url else {'residents': []} if '/api/residents' in url else {'files': []}
                route.fulfill(status=200, content_type='application/json', body=json.dumps(data))
            page.route('**/api/**', api)
            page.goto(f'http://127.0.0.1:{server.server_port}/')
            expect(page.locator('#connText')).to_have_text('Mit Zuhause verbunden')
            page.locator('#resilienceDetails > summary').click()
            expect(page.locator('.resilience-node')).to_have_count(8)
            page.locator('#resilience-fail-power').check()
            expect(page.locator('#resilienceSummary')).to_contain_text('1 direkt ausgefallen · 5 indirekt')
            expect(page.locator('#resilienceRecovery')).to_contain_text('Stromversorgung: 5')
            # User edit, XSS-safe literal text, local persistence.
            page.locator('#resilienceAdd').click()
            page.locator('#resilienceLabel').fill('Schreibtisch <img src=x onerror=alert(1)>')
            page.locator('#resilienceDependencies input[value=router]').check()
            page.locator('#resiliencePlan').fill('Offline-Unterlagen im Ordner bereithalten.')
            page.locator('#resilienceForm button[type=submit]').click()
            expect(page.locator('.resilience-node')).to_have_count(9)
            assert page.locator('#resilienceCard img').count() == 0
            page.reload()
            page.locator('#resilienceDetails > summary').click()
            expect(page.locator('.resilience-node')).to_have_count(9)
            expect(page.locator('#resilience-fail-power')).to_be_checked()
            # Cycles are rejected; original graph stays usable.
            page.locator('.resilience-node').filter(has_text='Stromversorgung').first.locator('button').click()
            page.locator('#resilienceDependencies input[value=work]').check()
            page.locator('#resilienceForm button[type=submit]').click()
            expect(page.locator('#resilienceEditError')).to_contain_text('Kreisabhängigkeit')
            page.locator('#resilienceCancel').click()
            # Export and failed import do not mutate current data.
            page.locator('#resilienceExport').click()
            backup = page.locator('#resilienceJson').input_value()
            assert len(json.loads(backup)['nodes']) == 9
            page.locator('#resilienceJson').fill('{broken')
            page.locator('#resilienceImport').click()
            expect(page.locator('#resilienceMessage')).to_contain_text('Import nicht übernommen')
            expect(page.locator('.resilience-node')).to_have_count(9)
            page.locator('.resilience-node').filter(has_text='Schreibtisch <img').locator('button').click()
            page.locator('#resilienceDelete').click()
            expect(page.locator('.resilience-node')).to_have_count(8)
            page.locator('#resilienceJson').fill(backup)
            page.locator('#resilienceImport').click()
            expect(page.locator('.resilience-node')).to_have_count(9)
            # Offline local actions continue to function (no model server requests).
            context.set_offline(True)
            page.locator('#resilienceReset').click()
            expect(page.locator('#resilienceSummary')).to_contain_text('Keine Ausfälle')
            context.set_offline(False)
            page.locator('[data-tab="pause"]').click()
            page.locator('#finishAdd').click()
            expect(page.locator('#finishInputs fieldset')).to_have_count(3)
            page.locator('#finishInputs button').last.click()
            page.locator('#finishExample').click()
            page.locator('#finishInputs input').first.fill('Kartoffeln <img src=x>')
            for width in (1280, 1024, 800, 390, 320):
                page.set_viewport_size({'width':width, 'height':844})
                assert page.locator('#finishCard').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'), width
            page.locator('#finishForm button[type=submit]').click()
            expect(page.locator('#finishNext')).to_contain_text('Kartoffeln')
            expect(page.locator('#finishCard img')).to_have_count(0)
            assert page.locator('#finishCard').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
            page.clock.fast_forward(17 * 60000)
            page.evaluate('ZuhauseAmbient.exitRestMode()')
            expect(page.locator('#finishNext')).to_contain_text('Jetzt starten')
            expect(page.locator('#finishGoal')).to_contain_text('später')
            page.locator('#finishStart').click()
            expect(page.locator('#finishNext')).to_contain_text('Gemüse')
            expect(page.locator('#finishStart')).to_be_disabled()
            goal = page.locator('#finishGoal').text_content()
            page.locator('#finishRows button').first.click()
            expect(page.locator('#finishRows li').first).to_contain_text('30 Min. Warten')
            assert page.locator('#finishGoal').text_content() != goal
            page.locator('#finishUndo').click()
            expect(page.locator('#finishNext')).to_contain_text('Kartoffeln')
            page.locator('#finishEdit').click()
            expect(page.locator('#finishInputs input').first).to_have_value('Kartoffeln <img src=x>')
            page.locator('#finishForm button[type=submit]').click()
            page.locator('#finishClear').click()
            assert page.evaluate('localStorage.getItem("zuhause.finish.v1")') is None
            page.locator('#finishInputs input[maxlength]').first.fill('A')
            page.locator('#finishInputs input[maxlength]').last.fill('B')
            page.locator('#finishForm button[type=submit]').click()
            page.locator('#finishStart').click()
            page.clock.fast_forward(301000)
            page.evaluate('ZuhauseAmbient.exitRestMode()')
            page.locator('#finishStart').click()
            page.clock.fast_forward(301000)
            page.evaluate('ZuhauseAmbient.exitRestMode()')
            expect(page.locator('#finishNext')).to_have_text('Alle Zeiten abgelaufen')
            page.locator('#finishClear').click()
            page.set_viewport_size({'width':1280, 'height':800})
            # Real five-minute UI deadline using browser virtual clock.
            # Exercise maximum rightward clock drift across desktop-to-phone resizing.
            page.evaluate('window.savedRandom = Math.random; Math.random = () => 0.999')
            page.locator('#btnRestTop').click()
            expect(page.locator('#rest')).to_be_visible()
            first = page.locator('#restName-arabic').text_content()
            assert first.strip()
            assert page.locator('#restName-arabic').get_attribute('lang') == 'ar'
            assert page.locator('#restName-arabic').get_attribute('dir') == 'rtl'
            page.clock.fast_forward(299999)
            assert page.locator('#restName-arabic').text_content() == first
            page.clock.fast_forward(1)
            assert page.locator('#restName-arabic').text_content() != first
            second = page.locator('#restName-arabic').text_content()
            # State of task B is untouched while task A rotates.
            assert len(json.loads(page.evaluate('localStorage.getItem("zuhause.resilience.v1")'))['nodes']) == 9
            # Existing prayer/event cards still display, no overlap with new name area.
            for size in [(1280,800),(800,1280),(390,844),(1024,600)]:
                page.set_viewport_size({'width':size[0], 'height':size[1]})
                assert page.locator('#restName-arabic').evaluate('(e)=>parseFloat(getComputedStyle(e).fontSize)') >= 38
                boxes = [page.locator(s).bounding_box() for s in ['#restClock','.rest-cards','#restName']]
                assert all(boxes)
                assert boxes[0]['y'] + boxes[0]['height'] <= boxes[1]['y'] + 1
                assert boxes[1]['y'] + boxes[1]['height'] <= boxes[2]['y'] + 1
                assert page.locator('#rest').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
            page.evaluate('Math.random = window.savedRandom; delete window.savedRandom')
            page.evaluate('ZuhauseAmbient.exitRestMode()')
            page.clock.fast_forward(1200000)
            page.evaluate('ZuhauseAmbient.enterRestMode()')
            assert page.locator('#restName-arabic').text_content() == second
            page.evaluate('ZuhauseAmbient.exitRestMode()')
            page.set_viewport_size({'width':390,'height':844})
            assert page.locator('#resilienceCard').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
            assert not errors, errors
            # Real service-worker installation and offline shell reload, not just offline in-page actions.
            offline_context = browser.new_context(viewport={'width': 800, 'height': 1280})
            offline_page = offline_context.new_page()
            offline_page.route('**/api/**', api)
            offline_page.on('pageerror', lambda error: errors.append(str(error)))
            offline_page.goto(f'http://127.0.0.1:{server.server_port}/')
            offline_page.wait_for_function("navigator.serviceWorker.controller !== null")
            offline_page.wait_for_function("async () => !!(await caches.match('/static/js/resilience-ui.js')) && !!(await caches.match('/static/js/allah-names.js'))")
            offline_page.locator('#resilienceDetails > summary').click()
            offline_page.locator('#resilience-fail-water').check()
            offline_page.locator('[data-tab="pause"]').click()
            offline_page.locator('#finishExample').click()
            offline_page.locator('#finishForm button[type=submit]').click()
            offline_page.locator('#finishStart').click()
            offline_page.unroute('**/api/**', api)
            offline_context.set_offline(True)
            offline_page.reload()
            expect(offline_page.locator('#connText')).to_contain_text('Offline')
            offline_page.locator('#resilienceDetails > summary').click()
            expect(offline_page.locator('#resilience-fail-water')).to_be_checked()
            offline_page.locator('[data-tab="pause"]').click()
            expect(offline_page.locator('#finishNext')).to_contain_text('Gemüse')
            offline_page.locator('#finishUndo').click()
            expect(offline_page.locator('#finishNext')).to_contain_text('Kartoffeln')
            offline_page.locator('[data-tab="family"]').click()
            offline_page.locator('form[data-kind="shop"] input').fill("Testbrot")
            offline_page.locator('form[data-kind="shop"] button').click()
            expect(offline_page.locator("#shopList")).to_contain_text("Wartet auf Verbindung")
            offline_page.reload()
            offline_page.route('**/api/**', api)
            with offline_page.expect_request("**/api/items") as sent:
                offline_context.set_offline(False)
            assert sent.value.post_data_json["text"] == "Testbrot"
            offline_page.wait_for_function("!Object.keys(localStorage).some(k => k.startsWith('zuhause_pending_item_'))")
            offline_page.locator('#btnRestTop').click()
            expect(offline_page.locator('#restName-arabic')).not_to_be_empty()
            assert not errors, errors
            browser.close()
            print('PASS: Chromium UI, finish planner incl. delayed starts and offline reload, CRUD, cycles, persistence, XSS, JSON import/export, offline actions, real 5-minute rotation, task isolation, responsive layouts, no JS errors.')
    finally:
        server.shutdown()
        server.server_close()
        thread.join()

if __name__ == '__main__':
    run()
