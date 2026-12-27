# Architektur & Datenmodell

REST-API: [API-Referenz](api.md) · Entwicklung & Tests: [Entwicklung](entwicklung.md) · Betrieb & HTTPS: [Heimnetz & Server](../betrieb/heimnetz-und-server.md).

## Schichtenarchitektur und Prinzipien

```mermaid
flowchart LR
    subgraph Client["Browser / Tablet / Smartphone"]
        UI["HTML5/CSS3 Cockpit + PWA Shell (sw.js)"]
        JS["IIFE-Module: api · briefing · climate · routines\nmemory · ambient · restinfo · timewindows\nrestnames · resilience · residents · spacedesk · finish · app"]
        LS[("localStorage: Snapshot, Key,\nrestNames.v1, resilience.v1, finish.v1")]
        UI <--> JS <--> LS
    end
    subgraph Host["Heimnetz-Server (Python Stdlib, Port 8765)"]
        HTTP["server.py (Auth, LAN-Guard, TLS, SSE)"]
        INTEL["backend/intelligence.py (reine Fachlogik)"]
        PROV["backend/providers.py + CachedFetcher"]
        STORE["backend/storage.py (Context-Managed SQLite)"]
        SYNC["backend/sync.py (SyncBus + Presence)"]
        SD["backend/spacedesk.py (TCP :28252 Probe)"]
        DB[("family.sqlite")]
        HTTP --> INTEL & PROV & STORE & SYNC & SD
        PROV --> STORE <--> DB
    end
    JS <-->|"X-Family-Key · /api/dashboard · SSE /api/events"| HTTP
    PROV -->|"round_coord (2 Dezimalstellen ≈ 1,1 km)"| EXT["Open-Meteo & AlAdhan"]
```

- **Zero-Dependency & Entkopplung:** Reine Python-Stdlib im Backend, bundlerfreies JS im Frontend; `intelligence.py` ist zustandsfrei und ohne I/O testbar.
- **Datensparsamkeit & Ehrlichkeit:** Koordinaten werden vor externen Requests auf 2 Dezimalstellen gerundet. `analyze_climate()` nutzt Magnus-Taupunkt/Absolutfeuchte und erfindet ohne reale Sensoren (≤ 6 h alt) keine Innenwerte.
- **Zweistufiges Offline-Fallback:** 1. `CachedFetcher` (Wetter 15 min, Gebete 60 min TTL) fällt bei Netzausfall auf `api_cache` (`stale=true`) zurück. 2. Browser fällt bei Serverausfall auf den `localStorage`-Snapshot zurück. `sw.js` cached nur die statische App-Shell.

## Kern-Datenflüsse

- **Snapshot & Live-Sync:** `GET /api/dashboard` liefert alle Cockpit-Daten in einem Request. Jede `POST`-Mutation schreibt über `Storage`, publiziert Scope + Origin auf `SyncBus` und triggert per SSE (`/api/events`) den Snapshot-Abruf auf verbundenen Geräten (plus 60-s-Fallback-Polling).
- **Ruhemodus (`restinfo.js` + `restnames.js`):** `restinfo.js` berechnet Gebetspaar (`prayer` + `prayer_tomorrow`, ±1-Tag-Näherung mit `ca.`-Markierung) und nächsten nicht abgesagten Termin in der Haushalts-Zeitzone (`settings.location.timezone`), gefiltert nach `settings.rest_screen`. `restnames.js` rotiert auf das Event `zuhause:rest` hin alle 5 min lokal durch die 99 Namen ([99 Namen im Ruhemodus](namen-im-ruhemodus.md)).
- **Zeitfenster & Tageshalo:** `find_time_windows()` kombiniert 24h-Stundenwetter, Sonnenzeiten, Gebetspuffer (−10/+20 min) und Terminpuffer (−30/+60 min) zum besten zusammenhängenden Fenster je Profil; `timewindows.js` rendert Karte und 24h-SVG-Ring (Termine ohne Titel).
- **Resilienz-Zwilling (`resilience.js`):** Rein browserlokaler, validierter DAG (`zuhause.resilience.v1`, max. 50 Knoten / 20 Kanten je Knoten); berechnet transitive Ausfälle, Ursachenpfade und kontrafaktischen Behebungsnutzen ohne Server-/Sensoranbindung.

## Abfallkalender {#abfallkalender}

`backend/waste.py` enthält den regionalen Ortskatalog, die MyMüll-Verzeichnissuche und die Jumomind-Abrufe. Die PLZ-Auflösung außerhalb des Katalogs nutzt auf ausdrückliche Suche Zippopotam.us. `backend/waste_links.py` sucht die Website über Wikipedia und Wikidata. Die externe Abfrage läuft vor der Schreibtransaktion. `Storage.save_waste` prüft die Revision unter SQLite-Schreibsperre. Der Kalender mit Gebietskennung ist Teil des Haushalts-Backups und des lokalen Snapshot-Caches. Den [API-Vertrag](api.md#abfallkalender) beachten.

Bei Abos speichert der Browser URL und Bezeichnungszuordnung unter `zuhause.waste.feed.v1`. Der Heimserver verarbeitet den Link bei jedem Abruf im Arbeitsspeicher. Er akzeptiert öffentliche HTTPS-Ziele auf Port 443 ohne Weiterleitungen, prüft die aufgelösten IP-Adressen und bindet die TLS-Verbindung an die geprüfte Adresse. webcal wird als HTTPS abgerufen. Der gemeinsame Stand enthält eine zufällige Abo-ID und die ausgewählten Termine. Der abonnierende Browser stößt den Abruf an und wendet die ursprüngliche Auswahl erneut an.

`waste-setup.js` liest lokale Text-PDFs bis 10 MB, 60 Seiten und 150.000 Textelemente mit PDF.js. Die lokal ausgelieferten Dateien stammen aus `pdfjs-dist@6.5.438` (legacy/build, Apache-2.0, Lizenz unter `static/pdfjs/LICENSE`). Modul und Worker werden erst beim PDF-Import ausgeführt. Die Zeilenerkennung ist heuristisch. Korrekturtabellen werden auf reguläre Termine genau einmal angewandt. Manuelle Regeln erzeugen eine endliche Liste. In SQLite landen die ausgewählten Daten, keine Rohdateien und keine Regelvorlagen.

`waste.js` entfaltet ICS-Zeilen, verwirft abgesagte Termine und berücksichtigt RDATE und EXDATE. UTC-Werte werden nach Europe/Berlin umgerechnet. Lokale Zeiten gelten am angegebenen Kalendertag. Der Import liest SUMMARY und schneidet typische Adresszusätze nach einem abgesetzten Trennstrich ab. Die Vorschau lässt sich vor der Übernahme korrigieren. Einzelne verschobene Serieninstanzen und komplexe Wiederholungsregeln erfordern einen Einzelterminexport.

`waste-ui.js` berechnet die [Vorabendhinweise](../benutzer/funktionen.md#abfallkalender) im Minutentakt aus dem vorhandenen App-Takt. Ein Browser merkt sich den zuletzt gemeldeten Abholtag. Optionale Systemhinweise verwenden die Service-Worker-Registrierung oder die Notification-API. Es gibt keinen Push-Dienst. Nach 24 Stunden stößt ein geöffneter Client die Aktualisierung der Direktquelle an. Nach Fehlern wartet er eine Stunde. Ohne Netz bleibt der Snapshot lesbar.

`python tests/browser_waste.py` verwendet zwei Chromium-Profile, lokale Testdaten und einen temporären Server mit simulierten Anbietern. `python tests/browser_waste_setup.py` prüft zusätzlich den Assistenten mit PDF, Abo, Korrekturen und Android-Emulation. Optional prüft `--live` PLZ 20095 und einen öffentlichen Hamburger Feiertagsfeed. `--pdf` akzeptiert die Hamburger Informationsbroschüre 2026 für den Verschiebungstest. Die Python- und Node-Tests laufen mit dem regulären Prüfbefehl.

## Gemeinsam fertig {#gemeinsam-fertig}

`finish.js` berechnet den [Ablauf](../benutzer/funktionen.md#gemeinsam-fertig) ohne I/O. Unter `zuhause.finish.v1` liegt ein Plan mit `target` (Unix-Millisekunden) und 2–8 `parts`. Jeder Teil enthält `name`, `work` und `wait` in ganzen Minuten sowie `start` als Unix-Millisekunden oder `null`. Kein Serverzugriff, kein SSE-Abgleich, kein Eintrag im Server-Backup. Die lokale Uhr des Geräts bestimmt die Zielzeit. Bei doppelter Ortszeit gilt die erste Instanz, fehlende Uhrzeiten werden abgewiesen.

Eine Person arbeitet ohne Unterbrechung je Teil. Die anschließenden Wartezeiten dürfen sich überlappen. Der Algorithmus sortiert offene Teile nach absteigender Wartezeit und plant rückwärts ab dem späteren Wert aus Ziel und letztem bestätigten Ende. Bei Platzmangel rückt der offene Block bis zum nächsten freien Zeitpunkt vor. Die Reihenfolge minimiert die letzte Fertigstellung unter diesen Annahmen. Einzelne Teile dürfen früher enden.

`finish-ui.js` bindet das Formular, validiert gespeicherte Pläne und nutzt den Sekundentakt von `app.js` sowie `visibilitychange`. Absolute Zeiten vermeiden aufsummierte Timerfehler. `tests/test_finish.cjs` prüft unter anderem die Reihenfolge gegen vollständige Permutationen. `python tests/browser_features.py` prüft mit Playwright die Bedienung und den Offline-Neustart.

## SQLite-Datenmodell (`family.sqlite`)

Additive Migrationen beim Start in `backend/storage.py`:

| Tabelle | Schlüssel & Kernfelder | Besonderheiten |
|---|---|---|
| `item_requests` | `request_id PK`, `item_id` | Verhindert doppelte Einträge bei wiederholter Übertragung, auch nach Löschung |
| `waste_calendar` | `id PK`, `payload` (JSON) | Eine gemeinsame Revision, keine Rohdatei oder Straßenliste |
| `items` | `id PK`, `kind` (`shop`\|`task`\|`event`\|`note`), `text`, `detail`, `location`, `done` | Bei `event`: `detail` = Datum/Ortszeit, `done = 1` bedeutet abgesagt |
| `settings` | `key PK` (`location`\|`prayer`\|`spacedesk`\|`network`\|`appearance`\|`rest_screen`), `value` (JSON), `updated_at` | Deep-Merge bei Updates |
| `routines` | `id PK`, `name`, `trigger_type`, `trigger_config`, `action_type`, `action_config`, `enabled` | Ausgewertet in `evaluate_routines()` |
| `memories` / `memory_history` | `id PK`, `title`, `interval_days`, `last_done_at`, `next_due_at`, `expiry_date`, `active` + Historie (`memory_id FK`) | Status: `ok` (>7d), `due_soon` (≤7d), `due_today` (0d), `overdue` (<0d) |
| `sensors` | `id PK`, `name`, `room`, `source`, `temperature_c`, `humidity_pct`, `updated_at` | Nur Messwerte ≤ 6 h fließen in Innenklima-Vergleich ein |
| `residents` | `id PK`, `name`, drei 128-D-Merkmalsvektoren, Metadaten | Nur über privates LAN + Header-Key + TLS/Loopback; nicht in `/api/backup` |
| `api_cache` | `cache_key PK`, `payload` (JSON), `fetched_at` | Persistenter Provider-Fallback; nicht in `/api/backup` |
