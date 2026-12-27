# Zuhause. — Repository-Landkarte für Agenten

Einstieg und Regeln: [AGENTS.md](AGENTS.md). Bewusst kurz halten (Ziel < 6 KB), nur bei Struktur-, Vertrags- oder Prüfbefehl-Änderungen anpassen. Fachdetails stehen in `docs/entwickler/`.

## Produkt und Stack

Privates Heimnetz-Dashboard fürs Tablet. Backend: Python-3-Standardbibliothek + SQLite (`family.sqlite`), keine pip-Pakete. Frontend: Vanilla-JS als klassische IIFE-Module ohne Bundler oder npm. Port 8765, Live-Sync per SSE. Laufzeitdaten (`family.sqlite`, `access.key`, `https-config.json`, `media/`) liegen in `ZUHAUSE_DATA_DIR` oder im Repo-Root und sind per `.gitignore` geschützt: nie öffnen.

## Aufgaben-Router: was lesen, was beachten

| Aufgabe | Lesen (nur das) | Beachten |
|---|---|---|
| HTTP, Auth, LAN-Schutz, SSE, TLS | `server.py` (per `grep -n`), `backend/{sync,lifecycle}.py`, `static/js/api.js`; Vertrag `docs/entwickler/api.md` | `X-Family-Key` oder signierte Sitzung, keine URL-Schlüssel. Bewohner nur im privaten LAN mit Header und TLS/Loopback |
| SQLite-Schema, Backup | `backend/storage.py`; Schema `docs/entwickler/architektur.md` | Migrationen additiv und idempotent; `connect()` schließt im `finally` (Windows-Locks); `/api/backup` ohne `residents`/`api_cache` |
| Wetter, Gebete, Klima, Briefing, Routinen, Memory, Zeitfenster | `backend/{providers,intelligence}.py`, passendes `static/js/{briefing,climate,routines,memory,timewindows}.js` | Koordinaten vor Open-Meteo/AlAdhan runden (`round_coord`); ohne Sensor ≤ 6 h keine Innenwerte erfinden; `event` mit `done = 1` = abgesagt |
| Cockpit-UI, PWA, Ambient, Ruhemodus | `index.html`, `static/css/app.css`, `static/js/{app,ambient,restinfo}.js` (alle per `grep -n`), `static/sw.js` | Neue/umbenannte Assets in `SHELL_ASSETS` + Cacheversion (`sw.js`) und Script-Reihenfolge (`api.js` → Module → `app.js`); DOM nur über `ZuhauseAPI.el()`/`textContent` |
| 99 Namen | `static/js/restnames.js`; Vertrag `docs/entwickler/namen-im-ruhemodus.md` | `allah-names.js` (27 KB Daten) nur per `grep`; ein Timeout, kein Polling, nur `localStorage` |
| Resilienz-Zwilling | `static/js/resilience{,-ui}.js` | nur browserlokal, DAG ≤ 50 Knoten; keine Live-Ausfallerkennung behaupten |
| Gemeinsam fertig | `static/js/finish{,-ui}.js`, `app.js` | ein lokaler Plan mit 2–8 Teilen, bestätigte Starts fixieren, vorhandenen Sekundentakt nutzen |
| Abfallkalender | `backend/waste{,_links}.py`, `storage.py`, `server.py`, `static/js/waste{,-setup,-ui}.js` | ICS und PDF im Browser, Abo-Link nur lokal, gemeinsamer Plan mit Revision und SSE. Playwright mit `python tests/browser_waste.py` und `python tests/browser_waste_setup.py` |
| Bewohner & Kamera-Begrüßung | `static/js/residents.js`, Abschnitt in `server.py`/`storage.py` | `static/vendor/face-api/` nie lesen; Bilder bleiben im Browser; Begrüßung, nie Auth |
| spacedesk | `backend/spacedesk.py`, `static/js/spacedesk.js` | nur TCP-28252-Probe + Start-URI |
| Doku | betroffene Seite laut `docs/CONTEXT.md`; Navigation `mkdocs.yml` | keine echten Haushaltsdaten in Screenshots |
| Tagesabschluss/Version | Skill `skills/zuhause-tagesabschluss/SKILL.md` | Version nur in `VERSION`; eine Version pro Übernahmetag |
| Windows, Android | `src-tauri/`, `scripts/{app_build,windows_runtime,desktop}.py`, `scripts/installer_logo.ps1`, `tests/desktop_start.py` | Windows startet eigenen Loopback-Dienst, Android nutzt den Heimserver. Version aus `VERSION` |
| Deployment, CI | `Dockerfile`, `.github/workflows/{ci-deploy,docs}.yml` | Pages-Quelle „GitHub Actions“ ist Repo-Einstellung |

## Datei-Landkarte

| Pfad | Zuständigkeit |
|---|---|
| `server.py` | HTTP-Server, Routing, Auth, LAN-Guard, TLS, `AppContext` (Provider-Injektion) |
| `backend/storage.py` | SQLite-Zugriff, Migrationen, Backup |
| `backend/intelligence.py` | Reine Fachlogik ohne I/O: Briefing, Klima, Routinen, Ambient, Zeitfenster |
| `backend/providers.py` | Open-Meteo/AlAdhan, `CachedFetcher` mit `api_cache`-Fallback |
| `backend/{sync,lifecycle,qrcode_svg,spacedesk}.py` | SyncBus/Presence, Einzelinstanz/Start, lokaler QR-Code, spacedesk-Probe |
| `index.html`, `static/css/app.css`, `static/js/*.js`, `static/sw.js` | UI, Styles, Feature-Module (`app.js` zuletzt), PWA-Shell-Cache |
| `tests/test_*.py`, `tests/test_*.cjs` | unittest gegen Temp-DB/Mock-Provider bzw. Node-Modultests; `browser_features.py` optional (Playwright) |
| `scripts/pruefen.py`, `scripts/check_docs.py` | Alle Prüfungen in einem Aufruf; Doku-Links/Anker/Branch-Namen |
| `docs/` + `mkdocs.yml` | MkDocs-Doku: `benutzer/`, `betrieb/`, `entwickler/`, `entscheidungen/` (historisch) |
| `skills/zuhause-{aenderung,doku,tagesabschluss}/SKILL.md` | Abläufe „Änderung umsetzen“, „Doku pflegen“, „Tagesabschluss“ (in `AGENTS.md` verlinkt) |
| `CHANGELOG.md`, `VERSION`, `scripts/changelog_tag.py` | Eine Version pro Übernahmetag; Skript schließt den Tag ab (Test `tests/test_changelog_tag.py`) |

## Prüfen

```sh
python scripts/pruefen.py            # Syntax + alle Python- und Node-Tests, eine Zeile je Prüfung
python scripts/pruefen.py --doku     # zusätzlich Doku-Links und mkdocs build --strict
python scripts/pruefen.py --nur-doku # nur Doku
```

Neue Testdateien werden automatisch gefunden. Die CI (`ci-deploy.yml`) ruft dasselbe Skript und baut das Docker-Image.

## Arbeitsweise mit wenig Kontext

- Erst `grep -n`, dann 40–150 Zeilen lesen. Größte Dateien: `index.html`, `static/js/app.js`, `backend/intelligence.py`, `static/css/app.css`, `server.py` (je ~30–36 KB).
- Bei Fehlern nur den ausgegebenen Fehlerblock ansehen und die eine Prüfung erneut laufen lassen.
- Neue Aufgabe = neuer Agenten-Thread; lange Threads lesen bei jedem Schritt den ganzen Verlauf erneut.
