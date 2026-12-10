# Architektur & Datenmodell

REST-API: [API-Referenz](api.md) · Entwicklung & Tests: [Entwicklung](entwicklung.md) · Betrieb & HTTPS: [Heimnetz & Server](../betrieb/heimnetz-und-server.md).

## Schichtenarchitektur und Prinzipien

```mermaid
flowchart LR
    subgraph Client["Browser / Tablet / Smartphone"]
        UI["HTML5/CSS3 Cockpit + PWA Shell (sw.js)"]
        JS["IIFE-Module: api · briefing · climate · routines\nmemory · ambient · restinfo · timewindows\nrestnames · resilience · residents · spacedesk · app"]
        LS[("localStorage: Snapshot, Key,\nrestNames.v1, resilience.v1")]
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

## SQLite-Datenmodell (`family.sqlite`)

Additive Migrationen beim Start in `backend/storage.py`:

| Tabelle | Schlüssel & Kernfelder | Besonderheiten |
|---|---|---|
| `items` | `id PK`, `kind` (`shop`\|`task`\|`event`\|`note`), `text`, `detail`, `location`, `done` | Bei `event`: `detail` = Datum/Ortszeit, `done = 1` bedeutet abgesagt |
| `settings` | `key PK` (`location`\|`prayer`\|`spacedesk`\|`network`\|`appearance`\|`rest_screen`), `value` (JSON), `updated_at` | Deep-Merge bei Updates |
| `routines` | `id PK`, `name`, `trigger_type`, `trigger_config`, `action_type`, `action_config`, `enabled` | Ausgewertet in `evaluate_routines()` |
| `memories` / `memory_history` | `id PK`, `title`, `interval_days`, `last_done_at`, `next_due_at`, `expiry_date`, `active` + Historie (`memory_id FK`) | Status: `ok` (>7d), `due_soon` (≤7d), `due_today` (0d), `overdue` (<0d) |
| `sensors` | `id PK`, `name`, `room`, `source`, `temperature_c`, `humidity_pct`, `updated_at` | Nur Messwerte ≤ 6 h fließen in Innenklima-Vergleich ein |
| `residents` | `id PK`, `name`, drei 128-D-Merkmalsvektoren, Metadaten | Nur über privates LAN + Header-Key + TLS/Loopback; nicht in `/api/backup` |
| `api_cache` | `cache_key PK`, `payload` (JSON), `fetched_at` | Persistenter Provider-Fallback; nicht in `/api/backup` |
