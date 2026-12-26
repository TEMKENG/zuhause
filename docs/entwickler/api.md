# REST-API & Authentifizierung

Architektur und Datenmodell: [Architektur](architektur.md).

## Authentifizierung

- **Auth** – Außer bei Health prüft der Server den Header `X-Family-Key` zeitkonstant oder eine signierte Sitzung. Query-Schlüssel sind ungültig. Browser senden zur Sitzung `X-Zuhause-Client: dashboard` mit, außer bei GET für Medien und SSE. Fehler liefern 403.
- **Kopplung** – `POST /api/pairing` verlangt den Schlüssel im Header und setzt ein an Host und Protokoll gebundenes Cookie für 30 Tage (HttpOnly, SameSite=Strict, unter HTTPS zusätzlich Secure). Ein Schlüsselwechsel mit Serverneustart entwertet die Cookies.
- **Bewohner-Sonderschutz (`/api/residents`):** Erfordert zwingend direktes privates LAN + Authentifizierung mit Header (Cookie allein genügt nicht) + HTTPS oder Loopback.
- **LAN-Filter:** `settings.network.lan_only = true` (Standard) lässt nur private RFC1918-/Loopback-Clients zu.

## Endpunkte

| Methode | Pfad | Vertrag |
|---|---|---|
| `GET` | `/api/health` | Liveness ohne Auth (`ok`, `instance_id`, `sync_version`, `clients`). |
| `GET` | `/api/events` | SSE-Stream (`connected`, `presence`, `sync` mit Scope/Origin aus `SyncBus`). |
| `GET` | `/api/pairing/qr` | Lokaler ISO-18004-SVG-QR (`backend/qrcode_svg.py`) inkl. WLAN-/HTTPS-URL. |
| `GET` | `/api/dashboard` | Atomarer Cockpit-Snapshot (`settings`, `weather`, `prayer`, `prayer_tomorrow`, `briefing`, `climate`, `time_windows`, `routines`, `ambient`, `memories`, `items`, `sensors`, `spacedesk`, Sync-Meta). |
| `GET` | `/api/weather` · `/api/prayer` · `/api/location/search?q=` | Wetter (24h + 5 Tage), Gebets-/Sonnenzeiten (`?method=&school=`), Open-Meteo-Ortsuche. |
| `GET`/`POST` | `/api/settings` | Lesen / Deep-Merge (`location`, `prayer`, `spacedesk`, `appearance`, `network`, `rest_screen` mit Booleans `show_prayer`, `show_event`, `show_event_title`, `show_event_location`). |
| `GET`/`POST` | `/api/items` | `shop`, `task`, `event`, `note`; `action: "toggle"|"delete"`. Beim Anlegen verhindert eine optionale `request_id` (32 kleine Hexzeichen) doppelte Übertragungen. `event`: `detail` = `JJJJ-MM-TT` oder `JJJJ-MM-TTTHH:MM` (Haushalts-Zeitzone), optional `location` (≤ 120 Zeichen; ungültig → `400`), `done = 1` = abgesagt. |
| `GET`/`POST` | `/api/memories` · `/api/routines` | Wartungen (`save`\|`complete`\|`delete`) bzw. Routinen (`save`\|`toggle`\|`delete`). |
| `GET`/`POST` | `/api/sensors` · `/api/sensors/reading` | Reale Innensensoren (`upsert` / `action: "delete"`). Gültig: `-30..60 °C`, `0..100 %` rF; Werte > 6 h gelten in `analyze_climate()` als veraltet. |
| `GET`/`POST` | `/api/residents` | Freiwillige Bewohnerprofile (`id`, Vorname, drei 128-D-Vektoren; kein Kamerabild-Upload, nicht in `/api/backup`). |
| `GET`/`POST` | `/api/spacedesk/status` · `/api/spacedesk/config` | TCP-Probe auf `<host>:28252` + Start-URIs bzw. Speichern von `host`, `port`, `mode` (`android_app`\|`html5_viewer`), `auto_reconnect`. |
| `GET` | `/api/backup` · `/api/media` · `/media/<file>` | JSON-Export (ohne `api_cache`/`residents`) bzw. Path-Traversal-geschützte Medienauslieferung (`serve_safe_file`). |

## Abfallkalender {#abfallkalender}

`GET /api/dashboard` enthält `waste_cities` (Gemeinde-ID auf Ort und Postleitzahlen) und `waste` mit `revision`, `events`, `done`, `city`, `area`, `updated`, `reminder` und `rest`. Ein Termin ist ein Paar aus ISO-Datum und Abfallart.

`POST /api/waste` verwendet dieselbe Authentifizierung und LAN-Prüfung. Das JSON-Limit beträgt hier 512.000 Bytes. Die Aktion steht in `action`.

| Aktion | Eingabe und Ergebnis |
|---|---|
| `directory` | `name` als Ort oder PLZ liefert `matches`, den aufgelösten Ort `town` und optional `website` aus Wikidata |
| `feed` | Direkte öffentliche HTTPS- bzw. webcal-URL im JSON-Feld `url`, erfordert Authentifizierung mit Header. Liefert den Kalendertext `ics` ohne Speicherung |
| `syncFeed` | `feedId`, `revision` und gefilterte `events` aktualisieren das zugehörige Abo und erhalten passende Häkchen |
| `unsubscribe` | Beendet die Zuordnung zum Abo und behält die Termine |
| `streets` | `city` als Zeichenkette liefert `streets` mit Straße und Paaren aus Hausnummer und Gebietskennung |
| `preview` | `city` und `area` liefern `events` ohne Speicherung |
| `replace` | `city` und `area` für Direktabruf oder 1–2.000 `events` mit `kind` (ics, pdf, manual). Optional `keepEarlier: true` für frühere ICS-Jahre oder eine zufällige `feedId` aus 32 Hexzeichen für Abos |
| `refresh` | Ruft die gespeicherte Direktquelle erneut ab und erhält passende Häkchen |
| `mark` | `event` als vorhandenes Paar und `done` als Boolean |
| `settings` | `reminder` als HH:MM oder leere Zeichenkette und `rest` als Boolean |
| `clear` | Entfernt die gespeicherten Termine, Quelle und Häkchen |

Alle Schreibaktionen erwarten die gelesene `revision`, liefern `waste` und senden ein SSE-Update mit Scope `waste`. Konflikte liefern HTTP 409, ungültige Daten 400, Größenüberschreitungen 413 und Anbieterfehler 502. Bei Fehlern bleibt der vorherige Stand erhalten.

## Sensor-Webhook (Home Assistant / ESPHome)

```sh
curl -X POST http://127.0.0.1:8765/api/sensors/reading \
  -H "X-Family-Key: DEIN_ACCESS_KEY" -H "Content-Type: application/json" \
  -d '{"id":"wohnzimmer","name":"Klima","room":"Wohnzimmer","source":"ha","temperature_c":21.4,"humidity_pct":63.0}'
```
