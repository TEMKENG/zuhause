# REST-API & Authentifizierung

Architektur und Datenmodell: [Architektur](architektur.md).

## Authentifizierung

- **Auth:** Alle `/api/*`-Routen außer `GET /api/health` prüfen `access.key` zeitkonstant (`secrets.compare_digest`) via Header `X-Family-Key: <TOKEN>` oder Query `?key=<TOKEN>` (`403` bei Fehler).
- **Bewohner-Sonderschutz (`/api/residents`):** Erfordert zwingend direktes privates LAN + echten `X-Family-Key`-Header (Query allein genügt nicht) + HTTPS oder Loopback.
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
| `GET`/`POST` | `/api/items` | `shop`, `task`, `event`, `note`; `action: "toggle"|"delete"`. `event`: `detail` = `JJJJ-MM-TT` oder `JJJJ-MM-TTTHH:MM` (Haushalts-Zeitzone), optional `location` (≤ 120 Zeichen; ungültig → `400`), `done = 1` = abgesagt. |
| `GET`/`POST` | `/api/memories` · `/api/routines` | Wartungen (`save`\|`complete`\|`delete`) bzw. Routinen (`save`\|`toggle`\|`delete`). |
| `GET`/`POST` | `/api/sensors` · `/api/sensors/reading` | Reale Innensensoren (`upsert` / `action: "delete"`). Gültig: `-30..60 °C`, `0..100 %` rF; Werte > 6 h gelten in `analyze_climate()` als veraltet. |
| `GET`/`POST` | `/api/residents` | Freiwillige Bewohnerprofile (`id`, Vorname, drei 128-D-Vektoren; kein Kamerabild-Upload, nicht in `/api/backup`). |
| `GET`/`POST` | `/api/spacedesk/status` · `/api/spacedesk/config` | TCP-Probe auf `<host>:28252` + Start-URIs bzw. Speichern von `host`, `port`, `mode` (`android_app`\|`html5_viewer`), `auto_reconnect`. |
| `GET` | `/api/backup` · `/api/media` · `/media/<file>` | JSON-Export (ohne `api_cache`/`residents`) bzw. Path-Traversal-geschützte Medienauslieferung (`serve_safe_file`). |

## Sensor-Webhook (Home Assistant / ESPHome)

```sh
curl -X POST http://127.0.0.1:8765/api/sensors/reading \
  -H "X-Family-Key: DEIN_ACCESS_KEY" -H "Content-Type: application/json" \
  -d '{"id":"wohnzimmer","name":"Klima","room":"Wohnzimmer","source":"ha","temperature_c":21.4,"humidity_pct":63.0}'
```
