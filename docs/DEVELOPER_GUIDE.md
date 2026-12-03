# Entwicklerhandbuch — Zuhause.

Dieses Handbuch richtet sich an Entwicklerinnen und Entwickler, die **Zuhause.** warten, erweitern, testen oder mit externen Smart-Home-Sensoren integrieren möchten.

---

## 1. Entwicklungsumgebung & Voraussetzungen

- **Python 3.10+** (getestet mit Python 3.15; **keine** `pip`-Pakete erforderlich)
- **Node.js 18+** (nur für die JavaScript-Testsuites unter `tests/`)
- **Browser** (Chrome/Edge auf Desktop oder Android-Tablet)

### Lokaler Start

```powershell
python server.py
```

Der Server startet auf `0.0.0.0:8765`, erzeugt bei Bedarf `access.key` und migriert `family.sqlite` automatisch ohne Datenverlust.

---

## 2. Projektstruktur & Modulverantwortlichkeiten

```text
zuhause/
├── server.py                 # Composition Root, ThreadingHTTPServer, Auth & REST-Routing
├── Starten.cmd               # Windows-Startskript
├── index.html                # Semantische HTML5-Shell des Cockpits
├── backend/
│   ├── __init__.py
│   ├── storage.py            # SQLite-Layer (Thread-safe Context Manager, Schema & CRUD)
│   ├── providers.py          # Abstrakte Provider + Open-Meteo, AlAdhan & CachedFetcher
│   ├── spacedesk.py          # Offizielle spacedesk-Integration (TCP 28252 Probe & Launch-URIs)
│   ├── intelligence.py       # Reine Geschäftslogik (Briefing, Climate, Routines, Ambient, Memory)
│   ├── lifecycle.py          # Single-Instance Port-Übernahme (Windows OEM netstat + SO_EXCLUSIVEADDRUSE)
│   ├── sync.py               # Echtzeit-SyncBus (Server-Sent Events & Geräte-Präsenz)
│   └── qrcode_svg.py         # Reiner Python ISO/IEC 18004 QR-Code-SVG-Generator (Zero-Dependency)
├── static/
│   ├── manifest.webmanifest  # Installierbares PWA-Manifest (PC, Tablet & Smartphone)
│   ├── sw.js                 # Service Worker (App-Shell-Cache, Network-First)
│   ├── icons/icon.svg        # Zuhause.-App-Icon
│   ├── css/app.css           # Design-System (CSS Custom Properties, Dark/Light, Tablet & Phone Dock)
│   └── js/
│       ├── api.js            # Auth, XHR-Client, localStorage-Cache, XSS-sicheres el(), Modals/Toasts
│       ├── spacedesk.js      # Zweitbildschirm-Status, Auto-Reconnect, Pairing-Modal
│       ├── briefing.js       # Feature 1 Renderer
│       ├── climate.js        # Feature 2 Renderer & Sensor-Erfassung
│       ├── routines.js       # Feature 3 Renderer & Editor-Modal
│       ├── memory.js         # Feature 5 Renderer, Completion & History
│       ├── ambient.js        # Feature 4 Kontext-Engine, Dimmung, Wake Lock & Ruhemodus
│       ├── restinfo.js       # Nächstes Gebet & nächster Termin (Zeitzonen/DST, Datenschutz, Ruhemodus + Cockpit-Countdown)
│       ├── timewindows.js    # Zeitfenster-Finder-Karte & Tageshalo (SVG-Ring der nächsten 24 h)
│       └── app.js            # Hauptcontroller, Clock, Settings & Events
├── tests/
│   ├── test_backend.py       # Python unittest (Unit + HTTP Integration)
│   ├── test_rest_and_windows.py # Gebet nach Isha, Termin-Datenmodell, Privatsphäre, Zeitfenster-Finder
│   ├── test_frontend.cjs     # Syntax-Check aller JS-Module & API/Cache-Tests
│   ├── test_restinfo.cjs     # Ruhemodus-Logik: DST, Zeitzonen, Termine, Datenschutz, 30-h-Langlauf, Tageshalo
│   └── test_quotes.cjs       # Test der nicht-wiederholenden Pinnwand-Rotation
└── docs/
    ├── ARCHITECTURE.md       # Systemarchitektur, Datenworkflows & ER-Modell
    ├── USER_GUIDE.md         # Benutzerhandbuch mit Screenshots
    ├── DEVELOPER_GUIDE.md    # Dieses Dokument
    ├── FEATURE_BACKLOG.md    # Innovationsrunden, Bewertungen & Backlog-Status
    └── images/               # Aktuelle Tablet-Screenshots (1280×800 @2x)
```

---

## 3. REST-API-Referenz

### Authentifizierung

Alle `/api/*`-Endpunkte (außer `GET /api/health`) erfordern den geheimen Schlüssel aus `access.key`:
- **Header (empfohlen):** `X-Family-Key: <TOKEN>`
- **Query-Parameter (für Medien-Tags):** `?key=<TOKEN>`

Fehlender oder falscher Schlüssel liefert `403 Forbidden`. Der Vergleich erfolgt zeitkonstant via `secrets.compare_digest`.

### Endpunkte im Überblick

| Methode | Pfad | Beschreibung |
| --- | --- | --- |
| `GET` | `/api/health` | Unauthentifizierter Liveness-Check (`{"ok": true, "instance_id": "...", "sync_version": N, "clients": N}`). |
| `GET` | `/api/events` | Server-Sent Events (SSE) Echtzeit-Stream für Live-Sync (`connected`, `presence`, `sync`). |
| `GET` | `/api/pairing/qr` | Erzeugt lokal einen ISO/IEC 18004 QR-Code (SVG) inkl. WLAN-URL und `.local`-Kurzname. |
| `GET` | `/api/dashboard` | Vollständiger aggregierter Cockpit-Snapshot (Settings, Wetter, Gebete heute `prayer` und morgen `prayer_tomorrow`, Briefing, Klima, `time_windows`, Routinen, Ambient, Memory, Items, Sensoren, spacedesk). |
| `GET` | `/api/weather` | Aktuelles Wetter, 24h-Stundenverlauf und 5-Tage-Vorhersage für den gespeicherten Standort. |
| `GET` | `/api/prayer?method=&school=` | Gebetszeiten inkl. Sonnenauf-/untergang (optionale Query-Overrides für Methode & Madhhab). |
| `GET` | `/api/location/search?q=` | Ortsuche über Open-Meteo Geocoding API. |
| `GET` / `POST` | `/api/settings` | Einstellungen lesen oder per Deep-Merge aktualisieren (`location`, `prayer`, `spacedesk`, `appearance`, `network`, `rest_screen`). `rest_screen` kennt nur die Booleans `show_prayer`, `show_event`, `show_event_title`, `show_event_location`. |
| `GET` / `POST` | `/api/items` | Familien-Einträge (`shop`, `task`, `event`, `note`). `POST` unterstützt Anlegen sowie `{"action":"toggle"|"delete","id":...}`. Termine: `detail` = `JJJJ-MM-TT` (ganztägig) oder `JJJJ-MM-TTTHH:MM` (Ortszeit des Haushalts), optional `location` (≤ 120 Zeichen); ungültige Daten → `400`. `toggle` sagt einen Termin ab bzw. reaktiviert ihn. |
| `GET` / `POST` | `/api/memories` | Digital Home Memory. `POST` unterstützt `action`: `"save"`, `"complete"` (inkl. `note`), `"delete"`. |
| `GET` / `POST` | `/api/routines` | Home Routines. `POST` unterstützt `action`: `"save"`, `"toggle"`, `"delete"`. |
| `GET` / `POST` | `/api/sensors` oder `/api/sensors/reading` | Reale Innensensoren lesen, aktualisieren (`upsert`) oder löschen (`action: "delete"`). |
| `GET` | `/api/spacedesk/status` | Live-TCP-Probe auf `<host>:28252`, erkannte lokale LAN-IPs und offizielle Start-URIs. |
| `POST` | `/api/spacedesk/config` | Speichert `host`, `port`, `mode` (`android_app` \| `html5_viewer`) und `auto_reconnect`. |
| `GET` | `/api/backup` | Vollständiger JSON-Export aller SQLite-Tabellen (ohne `api_cache`). |
| `GET` | `/api/media` & `/media/<file>` | Auflistung und Auslieferung lokaler Dateien aus `media/` (mit Path-Traversal-Schutz). |

### Beispiel: Realen Innensensor per Webhook senden (Home Assistant / ESPHome / curl)

```bash
curl -X POST http://127.0.0.1:8765/api/sensors/reading \
  -H "X-Family-Key: DEIN_ACCESS_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "wohnzimmer_aqara",
    "name": "Aqara Klima",
    "room": "Wohnzimmer",
    "source": "homeassistant",
    "temperature_c": 21.4,
    "humidity_pct": 63.0
  }'
```

Plausibilitätsprüfungen im Backend (`storage.py`): Temperatur `-30 °C` bis `60 °C`, Luftfeuchtigkeit `0 %` bis `100 %`. Messwerte älter als 6 Stunden werden im Klima-Assistenten automatisch als veraltet markiert.

---

## 4. Erweiterbarkeit

### Neuen Wetter- oder Gebetszeiten-Provider anbinden
1. Von `WeatherProvider` oder `PrayerProvider` in [backend/providers.py](../backend/providers.py) erben.
2. Die Methode `get_forecast(...)` bzw. `get_timings(...)` im normalisierten Rückgabeformat implementieren.
3. Optional `CachedFetcher` nutzen, um automatisches RAM-/SQLite-Caching und Offline-Fallback zu erhalten.
4. Den Provider beim Initialisieren von `AppContext` in [server.py](../server.py) injizieren.

### Neue Routine-Trigger oder -Aktionen hinzufügen
1. Erlaubte Trigger-/Aktionsnamen in `Storage.save_routine()` ([backend/storage.py](../backend/storage.py)) ergänzen.
2. Auswertungslogik in `evaluate_routines()` ([backend/intelligence.py](../backend/intelligence.py)) implementieren.
3. UI-Labels und Konfigurationsfelder in [static/js/routines.js](../static/js/routines.js) ergänzen und Unit-Tests in [tests/test_backend.py](../tests/test_backend.py) hinzufügen.

---

## 5. Sicherheit & Qualitätssicherung

- **XSS-Schutz:** Das Frontend erzeugt alle dynamischen Elemente ausschließlich über `ZuhauseAPI.el()` und `textContent` – niemals über unsicheres `innerHTML` mit Nutzereingaben.
- **Path-Traversal-Schutz:** `serve_safe_file()` in [server.py](../server.py) prüft via `Path.resolve()` und `relative_to()`, dass weder `/static/` noch `/media/` das Basisverzeichnis verlassen können.
- **SQLite-Ressourcenverwaltung:** `Storage.connect()` ist als `@contextlib.contextmanager` implementiert, der Transaktionen sauber committet/zurückrollt und Verbindungen im `finally`-Block zuverlässig schließt (verhindert Datei-Locks unter Windows).
- **Keine sensiblen Dateien im Repository:** `.gitignore` schließt `access.key`, `*.sqlite` und persönliche Dateien in `media/` aus.

---

## 6. Tests ausführen

Alle Tests laufen komplett offline ohne Netzwerkzugriff (Provider und spacedesk-Probes werden gemockt):

```powershell
# 1. Python-Syntaxprüfung
python -m py_compile server.py backend/storage.py backend/providers.py backend/spacedesk.py backend/intelligence.py backend/lifecycle.py backend/sync.py backend/qrcode_svg.py

# 2. Backend-Unit- & HTTP-Integrationstests
python -m unittest discover -s tests -v

# 3. Frontend-Tests (Modulsyntax, Offline-Cache, Pinnwand-Rotation, Ruhemodus-Logik)
node tests/test_quotes.cjs
node tests/test_frontend.cjs
node tests/test_restinfo.cjs
node tests/test_restnames.cjs
node tests/test_resilience.cjs
```

### Ruhemodus: nächstes Gebet & nächster Termin

- **Eine Berechnung für alles:** `static/js/restinfo.js` liefert Countdown und Auswahl für Ruhemodus *und* Cockpit. Gebetszeiten und Terminzeiten sind Wanduhrzeiten in `settings.location.timezone`; `zonedEpoch()` rechnet sie per `Intl.DateTimeFormat` in absolute Zeitpunkte um (zweifache Offset-Iteration löst Sommerzeitwechsel). Damit stimmt die Anzeige auch, wenn das Tablet in einer anderen Zeitzone eingestellt ist.
- **Tageswechsel ohne Neuladen:** Der Server liefert die Zeiten für heute (`prayer`) und morgen (`prayer_tomorrow`), beide über `CachedFetcher` zwischengespeichert. Die Auswahl vergleicht absolute Zeitpunkte, daher sind Daten eines Vortages im Offline-Cache harmlos.
- **Zwei Gebete:** `selectPrayerPair()` liefert das laufende (`current`) und das nächste Gebet (`next`). Fehlt der Nachbartag (z. B. nach Isha ohne `prayer_tomorrow`, etwa bei einem Server mit altem Stand oder offline), werden die Zeiten des angrenzenden bekannten Tages um ±1 Tag verschoben und mit `approx: true` markiert; die Oberfläche zeigt dann „ca. 05:52 Uhr“. Über diesen einen Tag hinaus wird nichts geraten (Strich + „Gebetszeiten werden aktualisiert“). `selectNextPrayer()` bleibt als strikte Variante ohne Näherung erhalten.
- **Sparsame Aktualisierung:** Der vorhandene Sekunden-Tick in `app.js` ruft `ZuhauseRestInfo.update()` auf. Neu ausgewählt wird das Gebet nur bei neuen Daten oder wenn sein Zeitpunkt erreicht ist, der Termin einmal pro Minute; sekündlich ändert sich nur der Countdown-Text. Neue Daten kommen weiter über den bestehenden 60-s-Abruf, SSE-Live-Sync und das `online`-Ereignis – es gibt keine zusätzliche Polling-Schleife.
- **Datenmodell:** `items.location` wird beim Start per idempotenter `ALTER TABLE`-Migration ergänzt. `done = 1` bedeutet bei Terminen „abgesagt“.

### Zeitfenster-Finder & Tageshalo (Innovation 2026-12)

- `backend/intelligence.py::find_time_windows(weather, prayer_days, items, now)` ist eine reine Funktion: Aus den stündlichen Prognosen der nächsten 24 h werden Stunden verworfen, die für ein Profil zu nass, zu kalt/heiß, zu dunkel oder durch einen Gebets- bzw. Terminpuffer belegt sind; danach gewinnt die zusammenhängende Folge mit dem besten mittleren Score. Profile stehen in `TIME_WINDOW_PROFILES` und lassen sich dort erweitern. Ohne Fenster wird der häufigste Ausschlussgrund als Text geliefert.
- `collect_busy_intervals()` ignoriert abgesagte und ganztägige Termine; Termine ohne Dauer zählen als 60 Minuten.
- `static/js/timewindows.js::buildHaloModel()` übersetzt Snapshot-Daten in Stunden ab „jetzt“ (testbar ohne DOM); `drawHalo()` zeichnet daraus den SVG-Ring. Termine erscheinen dort ohne Titel.
- Der bestehende Lüftungs-`best_window` in `analyze_climate()` bleibt unverändert; ein späteres Zusammenführen ist im Backlog notiert.

### Architektur- & Workflow-Referenz
Siehe [ARCHITECTURE.md](./ARCHITECTURE.md) für alle Mermaid-Diagramme, Sequenzabläufe und das Datenbank-ER-Modell.
## Persönliche Begrüßung

`static/js/residents.js` verarbeitet Kamerabilder im Browser. Die statischen Dateien unter `static/vendor/face-api/` stammen aus [face-api.js 0.22.2](https://github.com/justadudewhohacks/face-api.js/tree/8609b25a15f417398a4d2b95dc91985cd1e0c0c3) und enthalten die MIT-Lizenz. Sie werden beim ersten Start der Kamera vom eigenen Server geladen.

Die gemeinsame SQLite-Datenbank enthält pro Profil eine Kennung, den Vornamen und drei Merkmalsvektoren. Die API akzeptiert Anfragen nur direkt aus dem Heimnetz, mit Zugangsschlüssel im Header und über HTTPS oder einen lokalen Browser auf demselben Rechner. Die Bewohnerliste lädt Namen und Kennungen. Aktive Kamerageräte laden zusätzlich die Gesichtsvorlagen in den Arbeitsspeicher. Änderungen werden über den bestehenden Live-Sync gemeldet und bei Wiederverbindung neu geladen. Der normale JSON-Export und der Offline-Snapshot enthalten keine Profile.

Kamerabilder werden nach jeder Auswertung verworfen und nie an den Server übertragen. Die Erkennung dient der Begrüßung und darf nie Zugang oder Berechtigungen steuern. Gesichtsähnlichkeit, Abdeckung, Licht und Kamerawinkel können die Zuordnung beeinflussen. Profile aus der früheren lokalen Version können nach ausdrücklicher Zustimmung desselben Bewohners übernommen werden. Beim erfolgreichen Übernehmen löscht die App die alte Kopie aus dem Browser.

`node tests/test_frontend.cjs` prüft eindeutige und mehrdeutige Zuordnungen sowie die Wiederholsperre. Für einen Test am Tablet nutze die [HTTPS-Einrichtung](WEB_SYNC_DEPLOYMENT.md#4-https-für-die-tablet-kamera). Prüfe mit freiwilligen Testprofilen die Anmeldung, ein unbekanntes Gesicht, mehrere Personen, Weggehen und Wiederkommen, das Pausieren bei Tabwechsel und Ruhemodus sowie das Löschen eines Profils nach dem Neuladen. Prüfe die Tonausgabe mit der lokalen deutschen Stimme des Tablets.

## Erweiterungen 2026-12-03 (getrennte Aufträge)

### A – Namensrotation
`allah-names.js` enthält die eingefrorenen 99 Datensätze. `restnames.js` besitzt den vom Renderzyklus unabhängigen Controller mit injizierbarer Zeit, Speicher, Timerfunktionen und Ereignisquellen. `INTERVAL_MS` ist zentral konfigurierbar. Fortschrittsformat und Quellen: [REST_NAMES.md](REST_NAMES.md). Die Browseranbindung verwendet das bereits bestehende `zuhause:rest`-Ereignis. Die vorhandenen Uhr-/Gebets-/Notizfunktionen bleiben erhalten.

### B – Resilienz-Zwilling
`resilience.js` implementiert validierten gerichteten azyklischen Graphen, transitive Ausfallfolgen, deduplizierte Ursachenpfade, marginalen Behebungsnutzen und Persistenz. `resilience-ui.js` bindet den Editor, Simulator und Import/Export an bestehende DOM-Helfer an. Keine API-/SQLite-Änderung: Modell und Probe gehören bewusst einem Browser. Die Karte lässt sich wie bestehende Widgets unter Einrichten ausblenden; die Einstellung dazu synchronisiert sich wie bisher, die lokalen Modelldaten nicht.

Datenvertrag und Bewertungsrunden: [DISCOVERY_2026_12_03.md](DISCOVERY_2026_12_03.md). Reine Module exportieren CommonJS für Node-Tests; Browser-Globals heißen `ZuhauseAllahNames`, `ZuhauseRestNames`, `ZuhauseResilience`, `ZuhauseResilienceUI`.

### Optionaler echter Browsertest (keine Laufzeitabhängigkeit)
```sh
# In einer separaten Entwicklungsumgebung:
pip install playwright
playwright install chromium
python tests/browser_features.py
```
Auf minimalem Linux werden zusätzlich Chromium-Systembibliotheken benötigt. Der Test startet einen kurzlebigen statischen Server auf einem freien Loopback-Port, verwendet feste API-Fixtures und einen frischen Browserkontext; die produktive SQLite-Datei wird nicht geöffnet. Er prüft beide Features zusammen einschließlich einer echten Service-Worker-Installation und Offline-Neuladen. Die fünfminütige Browserrotation wird mit vor dem App-Start installierter virtueller Uhr geprüft; die Kernlogiktests verwenden zusätzlich einen unabhängig injizierten Scheduler. Die reguläre CI führt alle fünf Node-Suites ohne Browserinstallation aus.
