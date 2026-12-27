"""Regression tests for the standalone Windows build and nonblocking updates."""
import json
from pathlib import Path
import tempfile
import threading
import unittest

from backend.providers import CachedFetcher
from backend.storage import Storage

ROOT = Path(__file__).resolve().parents[1]


class DesktopTests(unittest.TestCase):
    def test_windows_starts_from_local_shell(self):
        config = json.loads((ROOT / "src-tauri/tauri.conf.json").read_text())
        self.assertEqual(config["app"]["windows"][0]["url"], "index.html")
        installer = config["bundle"]["windows"]["nsis"]
        self.assertEqual(set(installer["languages"]), {"German", "French", "English"})
        self.assertTrue(installer["displayLanguageSelector"])
        hook = ROOT / "src-tauri" / installer["installerHooks"]
        self.assertIn("!define MUI_LANGDLL_ALWAYSSHOW", hook.read_text())
        self.assertEqual(installer["installerIcon"], config["bundle"]["icon"][0])
        self.assertEqual(installer["uninstallerIcon"], installer["installerIcon"])
        self.assertIn("headerImage", installer)
        self.assertIn("sidebarImage", installer)

    def test_offline_start_then_refresh(self):
        for cached in (False, True):
            with self.subTest(cached=cached), tempfile.TemporaryDirectory() as tmp:
                storage = Storage(Path(tmp) / "mock.sqlite")
                release = threading.Event()
                ready = threading.Event()
                calls = []

                def slow_provider(url, timeout):
                    calls.append(url)
                    if not release.wait(5):
                        raise TimeoutError
                    return {"value": "neu"}

                if cached:
                    storage.set_cache("key", {"value": "alt"}, 0)
                fetcher = CachedFetcher(storage, slow_provider, on_refresh=ready.set)
                try:
                    for _ in range(2):
                        if cached:
                            result = fetcher.fetch("key", "mock")
                            self.assertTrue(result["stale"])
                            self.assertEqual(result["data"]["value"], "alt")
                        else:
                            with self.assertRaises(ConnectionError):
                                fetcher.fetch("key", "mock")
                finally:
                    release.set()
                self.assertTrue(ready.wait(5))
                self.assertEqual(fetcher.fetch("key", "mock")["data"]["value"], "neu")
                self.assertEqual(calls, ["mock"])
