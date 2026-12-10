---
name: zuhause-doku
description: Die MkDocs-Dokumentation von Zuhause. ändern oder ergänzen (Benutzerhandbuch, Betrieb, Entwicklung, Entscheidungen) und strikt prüfen.
---

# Doku in Zuhause. pflegen

1. `docs/CONTEXT.md` lesen; dort steht, welche Seite welches Thema hat. Nur diese Seite öffnen, keine Bilder und keine `entscheidungen/*` ohne Anlass.
2. Schreiben für Menschen: kurze Sätze, Ergebnis zuerst, Bedienelemente **fett** wie in der App. Keine echten Haushalts- oder Personendaten, keine Schlüssel, keine Arbeitsbranch-Namen.
3. Links innerhalb von `docs/` relativ (`../betrieb/heimnetz-und-server.md#https-kamera`). Links auf Dateien außerhalb von `docs/` als `https://github.com/TEMKENG/zuhause/blob/develop/<pfad>`. Feste Anker mit `## Titel {#anker}`.
4. Neue Seite: in `nav` von `mkdocs.yml` und in die Tabelle in `docs/CONTEXT.md` eintragen.
5. Prüfen: `python scripts/pruefen.py --nur-doku` (Doku-Links; `mkdocs build --strict`, wenn `pip install -r requirements-docs.txt` installiert ist).
6. Veröffentlicht wird automatisch nach dem Merge nach `develop` über `.github/workflows/docs.yml`. Die Pages-Einstellung des Repos nie selbst ändern.
