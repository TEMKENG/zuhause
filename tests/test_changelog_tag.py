"""Tests für scripts/changelog_tag.py (reine Funktionen, ohne Git und ohne Dateien)."""
import importlib.util
import pathlib
import unittest

_SPEC = importlib.util.spec_from_file_location(
    "changelog_tag", pathlib.Path(__file__).resolve().parent.parent / "scripts" / "changelog_tag.py"
)
ct = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(ct)

SAMPLE = """# Changelog

Regeln.

---

## [Unreleased]

### Added
- **Neu:** etwas.

---

## [0.0.4] – 2026-12-03

Übernommen in `develop`: [`37286fb`] (#6).

- alt

[`37286fb`]: https://github.com/TEMKENG/zuhause/commit/37286fb
"""


class ChangelogTagTest(unittest.TestCase):
    def test_next_version(self):
        self.assertEqual(ct.next_version("0.0.4\n"), "0.0.5")
        self.assertEqual(ct.next_version("0.3.9", "minor"), "0.4.0")
        self.assertEqual(ct.next_version("1.2.3", "major"), "2.0.0")

    def test_close_day_moves_unreleased_and_keeps_history(self):
        out = ct.close_day(SAMPLE, "0.0.5", "2026-12-10", ct.adopted_line([("abc1234", 7)]))
        self.assertIn(f"## [Unreleased]\n\n{ct.EMPTY_UNRELEASED}\n\n---\n\n## [0.0.5] – 2026-12-10", out)
        self.assertIn("Übernommen in `develop`: [`abc1234`] (#7).\n\n### Added\n- **Neu:** etwas.\n\n---\n\n## [0.0.4]", out)
        self.assertEqual(out.count("## [0.0.4]"), 1)

    def test_empty_unreleased_creates_no_version(self):
        once = ct.close_day(SAMPLE, "0.0.5", "2026-12-10", "x")
        self.assertIsNone(ct.close_day(once, "0.0.6", "2026-12-11", "x"))

    def test_commit_links_added_once(self):
        text = ct.ensure_commit_links(SAMPLE + "\nSiehe [`abc1234`].\n", "https://example.org/r")
        self.assertIn("[`abc1234`]: https://example.org/r/commit/abc1234", text)
        self.assertEqual(text.count("[`37286fb`]:"), 1)
        self.assertEqual(ct.ensure_commit_links(text, "https://example.org/r"), text)

    def test_adopted_line_without_commits(self):
        self.assertIn("bitte ergänzen", ct.adopted_line([]))


if __name__ == "__main__":
    unittest.main()
