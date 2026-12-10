---
name: zuhause-tagesabschluss
description: Tagesabschluss im Zuhause.-Repository – eine Version pro Übernahmetag in CHANGELOG.md und VERSION eintragen.
---

# Tagesabschluss in Zuhause.

Regeln: eine Version pro Übernahmetag (Europe/Berlin), Version nur in `VERSION`, Verweise auf Commits statt Branches (Kopf von `CHANGELOG.md`). Nichts pushen oder mergen ohne ausdrückliche Zustimmung.

1. `git switch develop && git pull --ff-only`; `git log --first-parent --oneline -10` zeigt die Übernahmen des Tages.
2. Vorschau: `python scripts/changelog_tag.py --dry-run` (Version, Datum, Commits). Bei leerem Unreleased passiert nichts.
3. Gab es heute schon einen Abschnitt (zweite Übernahme am selben Tag): **keine** neue Version. Unreleased-Einträge von Hand in den bestehenden Tagesabschnitt verschieben, Merge-Commit in die Zeile „Übernommen in `develop`“ eintragen, dann `python scripts/changelog_tag.py --links-only`.
4. Sonst: Branch `docs/tagesabschluss-JJJJ-MM-TT`, `python scripts/changelog_tag.py` (schreibt `CHANGELOG.md` und `VERSION`; Optionen `--date`, `--minor`, `--major`).
5. Prüfen: `python scripts/pruefen.py`.
6. Commit `chore(release): Tagesabschluss X.Y.Z` mit der Git-Identität der Nutzerin bzw. des Nutzers, ohne KI-Namen oder Trailer. PR nach `develop` erst nach Zustimmung, mit Merge-Commit (nicht squashen).
