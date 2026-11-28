"""Zuhause. – Intelligent Smart-Home Tablet Dashboard Server.

Zero-dependency Python 3 HTTP server backed by SQLite and pluggable external
providers (Open-Meteo weather/geocoding, AlAdhan prayer times, official
spacedesk TCP 28252 status probe).
"""

from __future__ import annotations

import datetime
import json
import mimetypes
import pathlib
import secrets
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Callable, Dict, Optional

from backend.intelligence import (
    analyze_climate,
    build_daily_briefing,
    compute_prayer_state,
    determine_ambient_context,
    enrich_memories,
    evaluate_routines,
)
from backend.providers import (
    PRAYER_METHODS,
    PRAYER_SCHOOLS,
    AlAdhanPrayerProvider,
    CachedFetcher,
    GeocodingProvider,
    OpenMeteoGeocodingProvider,
    OpenMeteoWeatherProvider,
    PrayerProvider,
    WeatherProvider,
)
from backend.spacedesk import discover_local_ipv4_addresses, get_spacedesk_status, tcp_probe
from backend.storage import Storage, utc_now_iso


ROOT = pathlib.Path(__file__).resolve().parent
MEDIA_EXTENSIONS = {".mp3", ".m4a", ".mp4", ".webm", ".pdf", ".jpg", ".jpeg", ".png", ".webp"}


class AppContext:
    """Dependency container for the HTTP request handler."""

    def __init__(
        self,
        root: pathlib.Path = ROOT,
        db_path: Optional[pathlib.Path] = None,
        token: Optional[str] = None,
        weather_provider: Optional[WeatherProvider] = None,
        prayer_provider: Optional[PrayerProvider] = None,
        geocoding_provider: Optional[GeocodingProvider] = None,
        spacedesk_probe: Callable[[str, int, float], Dict[str, Any]] = tcp_probe,
    ):
        self.root = pathlib.Path(root)
        self.db_path = pathlib.Path(db_path) if db_path else self.root / "family.sqlite"
        if token is not None:
            self.token = token
        else:
            token_file = self.root / "access.key"
            if not token_file.exists():
                token_file.write_text(secrets.token_urlsafe(24), encoding="utf-8")
            self.token = token_file.read_text(encoding="utf-8").strip()

        self.storage = Storage(self.db_path)
        fetcher = CachedFetcher(self.storage)
        self.weather_provider = weather_provider or OpenMeteoWeatherProvider(fetcher)
        self.prayer_provider = prayer_provider or AlAdhanPrayerProvider(fetcher)
        self.geocoding_provider = geocoding_provider or OpenMeteoGeocodingProvider(fetcher)
        self.spacedesk_probe = spacedesk_probe

    def get_weather_safe(self, settings: Dict[str, Any]) -> Dict[str, Any]:
        loc = settings["location"]
        try:
            data = self.weather_provider.get_forecast(
                float(loc["latitude"]),
                float(loc["longitude"]),
                str(loc.get("timezone") or "auto"),
            )
            return {"ok": True, "data": data, "error": None}
        except Exception:
            return {"ok": False, "data": None, "error": "Wetterdienst momentan nicht erreichbar"}

    def get_prayer_safe(
        self,
        settings: Dict[str, Any],
        method_override: Optional[str] = None,
        school_override: Optional[str] = None,
    ) -> Dict[str, Any]:
        loc = settings["location"]
        p_cfg = settings["prayer"]
        method = method_override or str(p_cfg.get("method") or "3")
        school = school_override or str(p_cfg.get("school") or "0")
        try:
            data = self.prayer_provider.get_timings(
                float(loc["latitude"]),
                float(loc["longitude"]),
                method=method,
                school=school,
                timezone=str(loc.get("timezone") or "Europe/Berlin"),
            )
            return {"ok": True, "data": data, "error": None}
        except ValueError as exc:
            return {"ok": False, "data": None, "error": str(exc)}
        except Exception:
            return {"ok": False, "data": None, "error": "Gebetszeiten-Dienst momentan nicht erreichbar"}

    def build_dashboard_snapshot(self, now: Optional[datetime.datetime] = None) -> Dict[str, Any]:
        now = now or datetime.datetime.now()
        settings = self.storage.get_settings()
        items = self.storage.list_items()
        raw_memories = self.storage.list_memories()
        memories = enrich_memories(raw_memories, now.date())
        routines = self.storage.list_routines()
        sensors = self.storage.list_sensors()

        weather_res = self.get_weather_safe(settings)
        prayer_res = self.get_prayer_safe(settings)
        weather = weather_res["data"]
        prayer = prayer_res["data"]

        prayer_state = compute_prayer_state(prayer, now)
        briefing = build_daily_briefing(
            weather=weather,
            prayer_data=prayer,
            items=items,
            memories=raw_memories,
            location_name=settings["location"].get("name", "Zuhause"),
            now=now,
        )
        climate = analyze_climate(weather=weather, sensors=sensors, now=now)
        active_routines = evaluate_routines(routines=routines, weather=weather, prayer_data=prayer, now=now)
        ambient = determine_ambient_context(
            settings=settings,
            active_routines=active_routines,
            prayer_state=prayer_state,
            weather=weather,
            now=now,
        )
        spacedesk = get_spacedesk_status(settings["spacedesk"], probe_fn=self.spacedesk_probe)

        return {
            "server_time": now.replace(microsecond=0).isoformat(),
            "settings": settings,
            "meta": {
                "prayer_methods": PRAYER_METHODS,
                "prayer_schools": PRAYER_SCHOOLS,
            },
            "weather": weather,
            "weather_error": weather_res["error"],
            "prayer": prayer,
            "prayer_error": prayer_res["error"],
            "prayer_state": prayer_state,
            "briefing": briefing,
            "climate": climate,
            "routines": routines,
            "active_routines": active_routines,
            "ambient": ambient,
            "memories": memories,
            "items": items,
            "sensors": sensors,
            "spacedesk": spacedesk,
        }


def make_handler(ctx: AppContext):
    class ZuhauseHandler(BaseHTTPRequestHandler):
        def log_message(self, fmt: str, *args: Any) -> None:
            # Keep console output clean and concise
            return

        def send_payload(self, data: Any, code: int = 200, mime: str = "application/json; charset=utf-8") -> None:
            body = json.dumps(data, ensure_ascii=False).encode("utf-8") if mime.startswith("application/json") else data
            self.send_response(code)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(body)

        def read_json(self, max_bytes: int = 32768) -> Dict[str, Any]:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 0 or length > max_bytes:
                raise OverflowError("Anfrage zu groß")
            raw = self.rfile.read(length) if length > 0 else b"{}"
            obj = json.loads(raw.decode("utf-8"))
            if not isinstance(obj, dict):
                raise ValueError("JSON-Objekt erwartet")
            return obj

        def authorized(self) -> bool:
            q = urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query)
            candidate = self.headers.get("X-Family-Key", q.get("key", [""])[0])
            return secrets.compare_digest(str(candidate), ctx.token)

        def serve_safe_file(self, base_dir: pathlib.Path, rel_path: str) -> None:
            clean_rel = urllib.parse.unquote(rel_path).lstrip("/\\")
            target = (base_dir / clean_rel).resolve()
            base_resolved = base_dir.resolve()
            try:
                target.relative_to(base_resolved)
            except ValueError:
                self.send_payload({"error": "Nicht gefunden"}, 404)
                return
            if not target.is_file():
                self.send_payload({"error": "Nicht gefunden"}, 404)
                return
            mime = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
            if mime.startswith("text/") or mime in ("application/javascript", "application/json"):
                mime += "; charset=utf-8"
            self.send_payload(target.read_bytes(), 200, mime)

        def do_GET(self) -> None:
            parsed = urllib.parse.urlsplit(self.path)
            path = parsed.path
            query = urllib.parse.parse_qs(parsed.query)

            # Public shell & static assets (no sensitive user data)
            if path == "/" or path == "/index.html":
                return self.send_payload((ctx.root / "index.html").read_bytes(), 200, "text/html; charset=utf-8")
            if path.startswith("/static/"):
                return self.serve_safe_file(ctx.root / "static", path[len("/static/"):])
            if path == "/api/health":
                return self.send_payload({"ok": True, "time": utc_now_iso()})

            if not self.authorized():
                return self.send_payload({"error": "Zugangsschlüssel fehlt oder ungültig"}, 403)

            if path == "/api/dashboard":
                return self.send_payload(ctx.build_dashboard_snapshot())

            if path == "/api/items":
                return self.send_payload(ctx.storage.list_items())

            if path == "/api/settings":
                return self.send_payload(ctx.storage.get_settings())

            if path == "/api/memories":
                return self.send_payload(enrich_memories(ctx.storage.list_memories()))

            if path == "/api/routines":
                return self.send_payload(ctx.storage.list_routines())

            if path == "/api/sensors":
                return self.send_payload(ctx.storage.list_sensors())

            if path == "/api/spacedesk/status":
                settings = ctx.storage.get_settings()
                return self.send_payload(get_spacedesk_status(settings["spacedesk"], probe_fn=ctx.spacedesk_probe))

            if path == "/api/backup":
                return self.send_payload(ctx.storage.export_backup())

            if path == "/api/media":
                media_dir = ctx.root / "media"
                if not media_dir.exists():
                    return self.send_payload([])
                files = sorted(
                    f.name
                    for f in media_dir.iterdir()
                    if f.is_file() and f.suffix.lower() in MEDIA_EXTENSIONS
                )
                return self.send_payload(files)

            if path.startswith("/media/"):
                return self.serve_safe_file(ctx.root / "media", path[len("/media/"):])

            if path == "/api/weather":
                settings = ctx.storage.get_settings()
                res = ctx.get_weather_safe(settings)
                if not res["ok"]:
                    return self.send_payload({"error": res["error"]}, 503)
                return self.send_payload(res["data"])

            if path == "/api/prayer":
                settings = ctx.storage.get_settings()
                method = query.get("method", [None])[0]
                school = query.get("school", [None])[0]
                res = ctx.get_prayer_safe(settings, method_override=method, school_override=school)
                if not res["ok"]:
                    code = 400 if "Unbekannte" in str(res["error"]) else 503
                    return self.send_payload({"error": res["error"]}, code)
                return self.send_payload(res["data"])

            if path == "/api/location/search":
                q = query.get("q", [""])[0]
                try:
                    return self.send_payload({"results": ctx.geocoding_provider.search(q)})
                except Exception:
                    return self.send_payload({"error": "Ortsuche momentan nicht erreichbar", "results": []}, 503)

            return self.send_payload({"error": "Endpunkt nicht gefunden"}, 404)

        def do_POST(self) -> None:
            parsed = urllib.parse.urlsplit(self.path)
            path = parsed.path

            if not self.authorized():
                return self.send_payload({"error": "Zugangsschlüssel fehlt oder ungültig"}, 403)

            try:
                body = self.read_json()
            except OverflowError:
                return self.send_payload({"error": "Anfrage zu groß"}, 413)
            except (ValueError, json.JSONDecodeError):
                return self.send_payload({"error": "Ungültiges JSON"}, 400)

            try:
                if path == "/api/items":
                    action = body.get("action")
                    if action == "delete":
                        ctx.storage.delete_item(int(body["id"]))
                    elif action == "toggle":
                        ctx.storage.toggle_item(int(body["id"]))
                    else:
                        ctx.storage.add_item(
                            str(body.get("kind", "")),
                            str(body.get("text", "")),
                            str(body.get("detail", "")),
                        )
                    return self.send_payload({"ok": True})

                if path == "/api/settings":
                    updated = ctx.storage.update_settings(body)
                    return self.send_payload({"ok": True, "settings": updated})

                if path == "/api/spacedesk/config":
                    host = str(body.get("host", "")).strip()[:120]
                    port = int(body.get("port", 28252))
                    if not (1 <= port <= 65535):
                        raise ValueError("Ungültiger Port")
                    mode = str(body.get("mode", "android_app"))
                    if mode not in ("android_app", "html5_viewer"):
                        mode = "android_app"
                    patch = {
                        "spacedesk": {
                            "host": host,
                            "port": port,
                            "mode": mode,
                            "auto_reconnect": bool(body.get("auto_reconnect", True)),
                            "paired_at": utc_now_iso() if host else None,
                        }
                    }
                    updated = ctx.storage.update_settings(patch)
                    status = get_spacedesk_status(updated["spacedesk"], probe_fn=ctx.spacedesk_probe)
                    return self.send_payload({"ok": True, "spacedesk": status})

                if path == "/api/memories":
                    action = body.get("action", "save")
                    if action == "delete":
                        ctx.storage.delete_memory(int(body["id"]))
                        return self.send_payload({"ok": True})
                    if action == "complete":
                        item = ctx.storage.complete_memory(int(body["id"]), str(body.get("note", "")))
                        return self.send_payload({"ok": True, "memory": item})
                    item = ctx.storage.save_memory(body)
                    return self.send_payload({"ok": True, "memory": item})

                if path == "/api/routines":
                    action = body.get("action", "save")
                    if action == "delete":
                        ctx.storage.delete_routine(int(body["id"]))
                        return self.send_payload({"ok": True})
                    if action == "toggle":
                        ctx.storage.toggle_routine(int(body["id"]))
                        return self.send_payload({"ok": True})
                    item = ctx.storage.save_routine(body)
                    return self.send_payload({"ok": True, "routine": item})

                if path in ("/api/sensors", "/api/sensors/reading"):
                    action = body.get("action", "upsert")
                    if action == "delete":
                        ctx.storage.delete_sensor(str(body["id"]))
                        return self.send_payload({"ok": True})
                    sensor = ctx.storage.upsert_sensor_reading(body)
                    return self.send_payload({"ok": True, "sensor": sensor})

                return self.send_payload({"error": "Endpunkt nicht gefunden"}, 404)
            except (ValueError, KeyError, TypeError) as exc:
                return self.send_payload({"error": str(exc) or "Ungültige Eingabe"}, 400)

    return ZuhauseHandler


def create_server(host: str = "0.0.0.0", port: int = 8765, ctx: Optional[AppContext] = None) -> ThreadingHTTPServer:
    context = ctx or AppContext()
    return ThreadingHTTPServer((host, port), make_handler(context))


if __name__ == "__main__":
    ctx = AppContext()
    ips = discover_local_ipv4_addresses()
    print(f"Zuhause. Lokal:  http://127.0.0.1:8765/#{ctx.token}", flush=True)
    for ip in ips:
        print(f"Zuhause. Tablet: http://{ip}:8765/#{ctx.token}", flush=True)
    create_server("0.0.0.0", 8765, ctx).serve_forever()
