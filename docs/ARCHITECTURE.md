# Architektur & Datenworkflows — Zuhause.

Dieses Dokument beschreibt die Systemarchitektur, Modulgrenzen, Sicherheits- und Datenschutzprinzipien sowie alle zentralen Datenworkflows von **Zuhause.**.

---

## 1. Systemkontext & Schichtenarchitektur

`Zuhause.` folgt einer strikten, leichtgewichtigen **Local-First-Architektur** ohne externe Build- oder Laufzeitabhängigkeiten. Der Windows-PC im Heimnetz fungiert als zentraler Anwendungs- und Datenspeicher-Host; das Tablet greift über den Browser (WLAN) auf das Cockpit zu.

```mermaid
flowchart LR
    subgraph Tablet["Tablet (Samsung Galaxy Tab A / Browser)"]
        UI["HTML5 / CSS3 Cockpit\n(Dark & Light + Ambient)"]
        JS["Modulare JS-Controller\n(api, spacedesk, briefing,\nclimate, routines, memory, ambient)"]
        LS[("localStorage\nOffline-Snapshot-Cache")]
        SDApp["spacedesk Viewer App\n(ph.spacedesk.beta)\noder HTML5 Viewer"]
        UI <--> JS
        JS <--> LS
        JS -. "Android intent:// oder\nHTML5 Viewer URL" .-> SDApp
    end

    subgraph PC["Windows-PC im Heimnetz (Port 8765)"]
        HTTP["server.py\nThreadingHTTPServer + Auth (access.key)"]
        INTEL["backend/intelligence.py\nBriefing · Climate · Routines\nAmbient · Memory · Prayer State"]
        PROV["backend/providers.py\nWeather · Prayer · Geocoding\n+ CachedFetcher"]
        SD["backend/spacedesk.py\nTCP 28252 Probe + LAN-IP"]
        STORE["backend/storage.py\nSQLite Data Access Layer"]
        DB[("family.sqlite\nitems · settings · routines\nmemories · sensors · api_cache")]
        SDSVC["spacedeskService.exe\n(TCP/UDP 28252)"]

        HTTP --> INTEL
        HTTP --> PROV
        HTTP --> SD
        HTTP --> STORE
        PROV --> STORE
        STORE <--> DB
        SD -. "TCP Socket Probe\nPort 28252" .-> SDSVC
    end

    subgraph External["Externe Dienste (HTTPS, kostenlos, ohne API-Key)"]
        OM["Open-Meteo\nForecast & Geocoding API"]
        AL["AlAdhan API v1\nGebetszeiten"]
    end

    subgraph Sensors["Optionale reale Sensoren (LAN)"]
        HA["Home Assistant / ESPHome /\nManuelles Hygrometer"]
    end

    JS <-->|"HTTP + X-Family-Key\nGET /api/dashboard & POST /api/*"| HTTP
    SDApp <==>|"spacedesk Display Stream\nTCP/UDP 28252"| SDSVC
    PROV -->|"Koordinaten auf ~1 km gerundet"| OM
    PROV -->|"Koordinaten auf ~1 km gerundet"| AL
    HA -. "POST /api/sensors/reading" .-> HTTP
```

### Architekturprinzipien

| Prinzip | Umsetzung in `Zuhause.` |
| --- | --- |
| **Zero-Dependency Runtime** | Python 3 Standardbibliothek (`http.server`, `sqlite3`, `urllib`, `socket`) im Backend; reines, modulares JavaScript & CSS im Frontend ohne Bundler. |
| **Strikte Schichtentrennung** | HTTP-Routing (`server.py`), Persistenz (`storage.py`), externe Provider (`providers.py`), spacedesk-Schnittstelle (`spacedesk.py`) und reine Geschäftslogik (`intelligence.py`) sind voneinander entkoppelt. |
| **Austauschbare Provider** | Abstrakte Basisklassen (`WeatherProvider`, `PrayerProvider`, `GeocodingProvider`) ermöglichen das einfache Austauschen von API-Anbietern und sauberes Mocking in Tests. |
| **Datensparsamkeit** | Geografische Koordinaten werden über `round_coord()` auf 2 Dezimalstellen (~1,1 km) gerundet, bevor sie an Open-Meteo oder AlAdhan übertragen werden. |
| **Ehrliche Sensordaten** | Der Klima-Assistent erfindet ohne angeschlossene Sensoren niemals Innenraumwerte und prüft die Aktualität vorhandener Messwerte (≤ 6 Stunden). |
| **Zweistufiges Offline-Fallback** | Serverseitiger SQLite-Cache (`api_cache`) + clientseitiger `localStorage`-Snapshot gewährleisten Betriebsfähigkeit bei Internet- oder Serverausfall. |

---

## 2. Zentrale Datenworkflows

### 2.1 Dashboard-Aggregation & Offline-Fallback

Um den Akku des Tablets zu schonen und unnötige Requests zu vermeiden, bündelt `GET /api/dashboard` alle Daten in einem einzigen atomaren Snapshot.

```mermaid
sequenceDiagram
    participant T as Tablet (app.js)
    participant LS as localStorage Cache
    participant S as server.py (/api/dashboard)
    participant C as CachedFetcher (RAM + SQLite)
    participant API as Open-Meteo / AlAdhan

    T->>S: GET /api/dashboard (Header: X-Family-Key)
    S->>C: Wetter & Gebetszeiten anfordern
    alt Cache gültig (TTL: Wetter 15 Min, Gebete 60 Min)
        C-->>S: Gecachte Daten (stale=false)
    else Cache abgelaufen oder leer
        C->>API: HTTPS GET (gerundete Koordinaten)
        alt Externe API erreichbar
            API-->>C: JSON-Antwort
            C->>C: In RAM & SQLite (api_cache) speichern
            C-->>S: Frische Daten (stale=false)
        else Internetausfall / Timeout
            C-->>S: Letzte bekannte Daten aus SQLite (stale=true)
        end
    end
    S->>S: intelligence.py berechnet Briefing, Klima, Routinen, Ambient, Memory
    S-->>T: 200 OK (Dashboard-Snapshot JSON)
    T->>LS: Snapshot als Offline-Backup speichern
    T->>T: UI aktualisieren

    Note over T,LS: Falls der PC-Server temporär nicht erreichbar ist:
    T->>LS: Letzten gespeicherten Snapshot laden
    T->>T: Offline-Banner anzeigen & automatisch neu verbinden
```

### 2.2 Standort- & Datenschutz-Workflow

```mermaid
flowchart TD
    Start["Erster Start / Standort ändern"] --> Choice{"Standortquelle"}
    Choice -->|"Automatisch"| Geo["Browser Geolocation API\n(mit Nutzer-Einwilligung)"]
    Choice -->|"Manuell / HTTP-Fallback"| Search["GET /api/location/search?q=...\n(Open-Meteo Geocoding)"]
    Geo --> Round["Rundung auf 2 Dezimalstellen\n(~1,1 km Datenschutz-Raster)"]
    Search --> Select["Nutzer wählt Ort aus Ergebnisliste"]
    Select --> Round
    Round --> Save["POST /api/settings\nSpeicherung lokal in family.sqlite"]
    Save --> Refresh["Neuberechnung von:\n1. Wettervorhersage\n2. Gebetszeiten & Sonnenzeiten\n3. Daily Briefing & Routinen"]
```

### 2.3 Smart Climate & Ventilation Assistant (Datenfluss)

```mermaid
flowchart TD
    Out["Open-Meteo Daten\nTemperatur, rel. Feuchte,\nRegenwahrscheinlichkeit, 12h-Verlauf"] --> CalcOut["Magnus-Formel:\nAbs. Außenfeuchte (g/m³)\n& Taupunkt (°C)"]
    Sens{"Reale Innensensoren\nin SQLite (≤ 6 Std. alt)?"}
    CalcOut --> Sens
    Sens -->|"Nein"| OutOnly["Außen-Analyse\nBestes 12h-Lüftungsfenster,\nRegen- & Hitzebeschattung\n(KEINE erfundenen Innenwerte)"]
    Sens -->|"Ja"| CalcIn["Abs. Innenfeuchte (g/m³)\n& Kondensationsrisiko (> 65 % rF)"]
    CalcIn --> Compare["Vergleich:\nabs. Feuchte außen vs. innen\n& Temperaturdifferenz"]
    Compare --> Advice["Konkrete Empfehlung:\nEntfeuchtend lüften / Kühlen /\nFenster geschlossen halten"]
    OutOnly --> Advice
```

### 2.4 Routine-Engine & Ambient Home Intelligence

```mermaid
flowchart LR
    Inputs["Echtzeit-Signale:\n• Uhrzeit\n• Gebetszeiten & Countdown\n• Sonnenauf- & -untergang\n• Regenwahrscheinlichkeit & Temp"] --> Engine["evaluate_routines()\nin backend/intelligence.py"]
    Rules[("SQLite: routines\n(aktivierte Regeln)")] --> Engine
    Engine --> Active["Aktive Routinen\n(notify, show_briefing, ambient_mode)"]
    Active --> Ambient["determine_ambient_context()\nmorning | day | evening | night"]
    Prefs[("SQLite: settings.appearance\nAuto / Manuell / Dimmung")] --> Ambient
    Ambient --> Apply["Frontend (ambient.js):\n• data-ambient Atmosphäre\n• Kontext-Banner & Toasts\n• Display-Dimm-Overlay\n• Automatischer Nacht-Ruhemodus"]
```

### 2.5 Zweitbildschirm (spacedesk) Verbindungs-Workflow

```mermaid
sequenceDiagram
    participant U as Nutzer am Tablet
    participant UI as spacedesk.js
    participant S as server.py (/api/spacedesk/status)
    participant SD as spacedeskService.exe (PC :28252)
    participant App as spacedesk Viewer (Tablet)

    U->>UI: Klick auf "Zweitbildschirm"
    UI->>S: GET /api/spacedesk/status
    S->>SD: TCP Socket Connect Probe (host:28252, Timeout 1.2s)
    alt Port 28252 erreichbar
        SD-->>S: TCP Handshake OK (Latenz in ms)
        S-->>UI: state="ready", reachable=true
        UI->>App: Start via Android intent:// (ph.spacedesk.beta)\noder HTML5 Viewer (viewer.spacedesk.net)
        App<==>SD: Bildschirmerweiterung aktiv
    else Port 28252 nicht erreichbar
        SD--xS: Connection Refused / Timeout
        S-->>UI: state="unreachable", setup_steps
        UI->>U: Einrichtungshilfe & Fehlerdiagnose anzeigen
        loop Alle 15s (wenn auto_reconnect aktiv)
            UI->>S: Status erneut prüfen
        end
    end
```

### 2.6 Digital Home Memory Lebenszyklus

```mermaid
stateDiagram-v2
    [*] --> Angelegt: POST /api/memories (save)
    Angelegt --> OK: Fälligkeit > 7 Tage
    OK --> BaldFaellig: ≤ 7 Tage (due_soon)
    BaldFaellig --> HeuteFaellig: 0 Tage (due_today)
    HeuteFaellig --> Ueberfaellig: < 0 Tage (overdue)
    OK --> Erledigt: Ein-Klick "✓ Erledigt"
    BaldFaellig --> Erledigt: Ein-Klick "✓ Erledigt"
    HeuteFaellig --> Erledigt: Ein-Klick "✓ Erledigt"
    Ueberfaellig --> Erledigt: Ein-Klick "✓ Erledigt"
    Erledigt --> OK: Historie-Eintrag gespeichert &\nnext_due_at = heute + interval_days
```

---

### 2.7 Ruhemodus: nächstes Gebet & nächster Termin

```mermaid
flowchart LR
    Snap["/api/dashboard
prayer (heute) · prayer_tomorrow · items · settings.rest_screen"] --> RI["restinfo.js
zonedEpoch() je Haushalts-Zeitzone"]
    Tick["app.js Sekunden-Tick"] --> RI
    RI -->|"nur bei neuen Daten / Ziel erreicht"| NP["selectPrayerPair()
aktuelles + nächstes Gebet
(± 1 Tag als ca.-Näherung)"]
    RI -->|"1× pro Minute"| NE["selectNextEvent()
(ohne abgesagte & vergangene)"]
    NP --> Rest["Ruhemodus-Karten & Cockpit-Countdown"]
    NE --> Priv["presentEvent()
Titel/Ort je Privatsphäre"] --> Rest
```

### 2.8 Zeitfenster-Finder & Tageshalo

```mermaid
flowchart LR
    W["Open-Meteo hourly + daily
(Regen, Temperatur, Sonne)"] --> F["find_time_windows()"]
    P["Gebetszeiten heute + morgen
(Puffer −10/+20 Min.)"] --> F
    E["Termine mit Uhrzeit
(−30 Min./+60 Min.)"] --> F
    F --> S["Snapshot time_windows
(Fenster je Profil, Gründe, busy)"]
    S --> H["timewindows.js
Karte + Tageshalo-Ring"]
```

## 3. Datenbank-Entitätsmodell (`family.sqlite`)

```mermaid
erDiagram
    items {
        INTEGER id PK
        TEXT kind "shop | task | event | note"
        TEXT text
        TEXT detail "Termin: JJJJ-MM-TT oder JJJJ-MM-TTTHH:MM"
        TEXT location "nur Termine"
        INTEGER done "Termin: abgesagt"
    }
    settings {
        TEXT key PK "location | prayer | spacedesk | network | appearance | rest_screen"
        TEXT value "JSON"
        TEXT updated_at
    }
    routines {
        INTEGER id PK
        TEXT name
        TEXT description
        TEXT trigger_type
        TEXT trigger_config "JSON"
        TEXT action_type
        TEXT action_config "JSON"
        INTEGER enabled
        TEXT created_at
    }
    memories {
        INTEGER id PK
        TEXT title
        TEXT category
        INTEGER interval_days
        TEXT last_done_at
        TEXT next_due_at
        TEXT expiry_date
        TEXT notes
        INTEGER active
        TEXT created_at
        TEXT updated_at
    }
    memory_history {
        INTEGER id PK
        INTEGER memory_id FK
        TEXT completed_at
        TEXT note
    }
    sensors {
        TEXT id PK
        TEXT name
        TEXT room
        TEXT source
        REAL temperature_c
        REAL humidity_pct
        TEXT updated_at
    }
    api_cache {
        TEXT cache_key PK
        TEXT payload "JSON"
        REAL fetched_at
    }

    memories ||--o{ memory_history : "dokumentiert"
```

---

## 4. Weiterführende Dokumentation

- **Für Endanwender & Tablet-Einrichtung:** [Benutzerhandbuch (USER_GUIDE.md)](./USER_GUIDE.md)
- **Für Entwickler, API-Referenz & Tests:** [Entwicklerhandbuch (DEVELOPER_GUIDE.md)](./DEVELOPER_GUIDE.md)
- **Projektübersicht:** [README.md](../README.md)

## 5. Erweiterungen 2026-12-03: zwei unabhängige lokale Datenflüsse

**A – Ruhemodus:** `ambient.js` → `zuhause:rest` → `restnames.js` → `allah-names.js` + DOM. Auswahlzustand in `zuhause.restNames.v1`, genau ein aktiver Timeout, Deadline-Reconciliation bei Sichtbarkeit/Fokus, Pausieren beim Verlassen. Kein Backend-/Providerzugriff. Quellen und Zustandsübergänge: [REST_NAMES.md](REST_NAMES.md).

**B – Resilienz-Zwilling:** lokaler Editor/JSON-Import → `resilience.js::validate` → azyklischer Abhängigkeitsgraph → memoisiertes `analyze` → Status-/Ursachen-/Behebungskarten. Nur `zuhause.resilience.v1` im Browser; keine neuen Tabellen/Endpunkte. Auswertung nutzt ausschließlich explizite Modellkanten und hypothetische Ausfallmarkierungen, keine Korrelation oder Sensorbehauptung. Bei mehreren Pfaden zu derselben Ursache wird ein nachvollziehbarer Pfad gezeigt; alle eindeutigen Ursachen bleiben erhalten. Begrenzung auf 50 Knoten/20 Kanten je Knoten schützt UI und Berechnung. Für jede direkte Ausfallmarkierung wird ein Gegenfaktum gerechnet: nur diese Markierung entfernen, sonst alles gleich lassen; gezählt werden vorher **indirekt** blockierte, danach verfügbare Knoten. Das ist keine technische Reparaturanleitung und keine Risikopriorisierung.

Beide Zustände sind unabhängig voneinander und vom bestehenden Dashboard-Snapshot. Die App-Shell v8 cached beide Module samt Namensdaten. Allgemeine Server-Backups/SSE enthalten diese browserlokalen Daten nicht. Geräteübergreifende Synchronisation oder paralleles Bearbeiten in mehreren Tabs ist nicht implementiert; zuletzt gespeicherter Stand desselben Browsers gewinnt. Discovery und Konzept: [DISCOVERY_2026_12_03.md](DISCOVERY_2026_12_03.md).
