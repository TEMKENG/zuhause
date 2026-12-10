---
name: zuhause-aenderung
description: Eine Fach-, UI- oder Bugfix-Änderung im Zuhause.-Repository mit minimalem Kontext umsetzen, prüfen und committen.
---

# Änderung in Zuhause. umsetzen

1. `git status -sb`; Branch aus `develop` anlegen (Präfix `feat/`, `fix/`, `refactor/` oder `docs/` plus Thema). Fremde Änderungen nicht mitnehmen.
2. Nur `agent.md` lesen und im Aufgaben-Router die passende Zeile wählen. Nie `family.sqlite`, `access.key`, `https-config.json`, `media/` oder `static/vendor/` öffnen.
3. Ort finden: `grep -n "<Funktion|id|Route>" server.py backend/*.py static/js/*.js static/css/app.css index.html`. Dann nur den Bereich um den Treffer lesen (40–150 Zeilen).
4. Ändern. Bei neuen oder umbenannten Dateien unter `static/`: `SHELL_ASSETS` und Cacheversion in `static/sw.js` sowie Script-Reihenfolge in `index.html` anpassen. Neues Verhalten bekommt einen Test (`tests/test_*.py` gegen Temp-DB/Mock-Provider oder `tests/test_*.cjs`).
5. Prüfen: `python scripts/pruefen.py`. Bei einem Fehler nur den ausgegebenen Block ansehen, beheben, erneut laufen lassen.
6. `CHANGELOG.md`: ein deutscher Satz unter `## [Unreleased]` (Ergebnis und Nutzen). Kopf lesen mit `sed -n '1,/^## \[2/p' CHANGELOG.md`. Betrifft es Bedienung oder API, die passende Seite unter `docs/` nachziehen (Skill `zuhause-doku`).
7. `agent.md` nur anfassen, wenn sich Struktur, Zuständigkeit, Vertrag oder Prüfbefehl geändert hat.
8. Commit im Conventional-Commit-Format mit der Git-Identität der Nutzerin bzw. des Nutzers; keine KI-Namen, kein `Co-Authored-By`-Trailer. Push, PR und Merge nur auf ausdrücklichen Auftrag.

Bericht: geänderte Dateien, ausgeführte und nicht ausgeführte Prüfungen.
