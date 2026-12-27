# Entwicklung, Verträge & Tests

Architektur & SQLite-Schema: [Architektur](architektur.md) · REST-API: [API-Referenz](api.md). Für Coding-Agenten gilt zusätzlich die kompakte Landkarte [`agent.md`](https://github.com/TEMKENG/zuhause/blob/develop/agent.md).

## Voraussetzungen und lokaler Start

- **Laufzeit:** Python 3.10+ (reine Standardbibliothek, keine `pip`-Pakete), moderner Browser. Für JS-Tests: Node.js 18+.
- **Start:** `python server.py` oder Windows `Starten.cmd` (Standard `0.0.0.0:8765`; übersteuerbar per `ZUHAUSE_HOST`, `PORT`/`ZUHAUSE_PORT`, `ZUHAUSE_DATA_DIR`, `ZUHAUSE_ACCESS_KEY`). Legt `access.key` an und migriert `family.sqlite` additiv.

## Fach- und Frontend-Verträge

- **Script- & XSS-Vertrag:** Klassische IIFE-Globals in fester Ladereihenfolge (`api.js` → Feature-Module → `app.js`). Dynamisches DOM ausschließlich über `ZuhauseAPI.el()` / `textContent`. Neue statische Dateien in `static/sw.js` (`SHELL_ASSETS` + Cacheversion) eintragen.
- **Ruhemodus & Zeitzone (`static/js/restinfo.js`):** `zonedEpoch()` rechnet Wanduhrzeiten aus `settings.location.timezone` (DST-sicher per Doppel-Iteration) in Epochenzeiten um. `selectPrayerPair()` liefert laufendes + nächstes Gebet (fehlt `prayer_tomorrow`, ±1-Tag-Näherung mit `approx: true`, darüber hinaus kein Raten). Sekunden-Tick aktualisiert nur den Countdown-String.
- **Zeitfenster & Halo (`backend/intelligence.py`, `static/js/timewindows.js`):** `find_time_windows()` bewertet die nächsten 24 h nach Profilen (`TIME_WINDOW_PROFILES`) gegen Regen, Temperatur, Tageslicht sowie Gebets- und Terminpuffer (abgesagte/ganztägige Termine ignoriert, Standarddauer 60 min). `buildHaloModel()` ist DOM-frei testbar.
- **Bewohnerbegrüßung (`static/js/residents.js`):** Vendorte `face-api.js 0.22.2` (MIT) unter `static/vendor/face-api/` wertet Frames lokal im Browser aus und verwirft Bilder sofort; dient ausschließlich der Begrüßung, nie der Zugriffskontrolle. HTTPS-Setup: [Heimnetz & Server](../betrieb/heimnetz-und-server.md#https-kamera).
- **Browserlokale Module (ohne Backend/SQLite, CommonJS-Export für Node-Tests):**
  - *99 Namen:* `allah-names.js` (`ZuhauseAllahNames`) + `restnames.js` (`ZuhauseRestNames`), gesteuert über `zuhause:rest` → Details in [99 Namen im Ruhemodus](namen-im-ruhemodus.md).
  - *Resilienz-Zwilling:* `resilience.js` (`ZuhauseResilience`) + `resilience-ui.js` (`ZuhauseResilienceUI`), azyklischer Graph in `localStorage["zuhause.resilience.v1"]` (≤ 50 Knoten, ≤ 20 Kanten/Knoten), rein hypothetische Ausfallrechnung.
- **Erweiterungspunkte:** Neue Provider erben von `WeatherProvider`/`PrayerProvider` (`backend/providers.py`, optional `CachedFetcher`) und werden in `AppContext` (`server.py`) injiziert. Neue Routinen in `Storage.save_routine()`, `evaluate_routines()` und `static/js/routines.js` ergänzen.

## Prüfungen (komplett offline)

Ein Aufruf prüft Syntax, Python- und Node-Tests mit kurzer Ausgabe (eine Zeile je Prüfung, bei Fehlern die letzten 40 Zeilen). Neue Testdateien `tests/test_*.py` und `tests/test_*.cjs` werden automatisch gefunden; die CI nutzt dasselbe Skript.

```sh
python scripts/pruefen.py            # Code
python scripts/pruefen.py --doku     # zusätzlich Doku-Links und mkdocs build --strict
```

Optionaler echter Browsertest (separate Umgebung mit Playwright + Chromium, temporärer Loopback-Server und Fixtures): `python tests/browser_features.py`.

## Dokumentation bauen

Die Doku liegt in `docs/` und wird mit MkDocs Material gebaut (`mkdocs.yml`). Der Workflow `.github/workflows/docs.yml` baut sie bei Doku-PRs mit `--strict` und veröffentlicht sie nach einem Push auf `develop` über GitHub Pages.

```sh
pip install -r requirements-docs.txt
mkdocs serve        # lokale Vorschau auf http://127.0.0.1:8000
```

Links zu Dateien außerhalb von `docs/` (Quellcode, `agent.md`) als GitHub-Link schreiben, sonst schlägt `--strict` fehl. Feste Anker mit `{#name}` hinter der Überschrift setzen.

## Versionen & Changelog

Jeder Tag, an dem Änderungen in `develop` übernommen werden, bekommt eine eigene Version (`X.Y.Z` → `X.Y.(Z+1)`). Die Version steht nur in `VERSION`. Neue Einträge kommen in `CHANGELOG.md` unter **Unreleased**; `python scripts/changelog_tag.py` schließt den Tag ab und trägt die Merge-Commits ein (`--dry-run` zeigt vorher das Ergebnis). Die Regeln stehen im Kopf des [Changelogs](https://github.com/TEMKENG/zuhause/blob/develop/CHANGELOG.md).

## Tauri-Client für Windows und Android {#tauri}

Unter Windows baut `python scripts/app_build.py windows` einen NSIS-Installer. Er benötigt Windows x64, CPython x64, Git, PowerShell, Node mit npx, Rust und die Windows-Buildwerkzeuge. `--preview-patch` testet die nächste Patchversion aus `VERSION`, ohne den Tagesabschluss vorwegzunehmen.

Die EXE benötigt das mitinstallierte Verzeichnis `runtime` und WebView2. Der lokale Python-Dienst lauscht ausschließlich auf `127.0.0.1:18765`. Ist der Port belegt, schlägt der Start geschlossen fehl. Das Fenster erhält sein Sitzungscookie über eine private Pipe. Beim Beenden schließt sich die Pipe und der Dienst stoppt. Die lokale Datenbank liegt unter `%LOCALAPPDATA%\de.heimnetz.zuhause\Haushalt`. Ein vorhandener Heimserver bleibt unabhängig. Externe Wetter- und Gebetsdaten aktualisieren sich im Hintergrund.

- Android benötigt JDK, SDK, NDK, ANDROID_HOME, NDK_HOME und das Rust-Ziel aarch64-linux-android. `python scripts/app_build.py android --server https://heimserver.local:8765/` bereitet eine ARM64-Debug-APK vor. Verwende ein vom Gerät akzeptiertes Zertifikat. Der Android-Build ist noch unbestätigt.

Im Browser und unter Android bleiben bei Internetausfall Listen und Termine über den Heimserver verfügbar. Ohne Verbindung zum Heimserver zeigt der Service Worker auf HTTPS oder Loopback den letzten Snapshot. Lokale Planer funktionieren weiter. Neue Einkäufe, Aufgaben, Notizen und Termine warten lokal auf die Übertragung. Löschen und Statuswechsel erfordern den Heimserver. Beim Wiederverbinden lädt das Dashboard den Serverstand und startet Live-Sync erneut.

### Windows-Messung

Nach dem Windows-Build prüft `python tests/desktop_start.py` mit Playwright und zwei WebView2-Starts das Dashboard und einen lokal gespeicherten Einkauf. Der Test benötigt Port 18765, verwendet ein temporäres Profil und sperrt externe Dienstaufrufe in der Testkopie.

Die sechs Handbuchbilder erzeugt `python tests/browser_screenshots.py` mit Playwright, Chromium, Testdatenbank und simulierten Diensten.
