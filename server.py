"""Zuhause. – Intelligent Smart-Home Tablet Dashboard Server.

Zero-dependency Python 3 HTTP server backed by SQLite and pluggable external
providers (Open-Meteo weather/geocoding, AlAdhan prayer times, official
spacedesk TCP 28252 status probe).
"""

from __future__ import annotations

import datetime
import ipaddress
import json
import hmac
import time
from http.cookies import SimpleCookie, CookieError
import mimetypes
import os
import pathlib
import queue
import re
import secrets
import socket
import ssl
import urllib.parse
from http.server import BaseHTTPRequestHandler
from typing import Any, Callable, Dict, Optional

from backend import waste, waste_links
from backend.intelligence import (
    analyze_climate,
    build_daily_briefing,
    compute_prayer_state,
    determine_ambient_context,
    enrich_memories,
    evaluate_routines,
    find_time_windows,
)
from backend.lifecycle import ZuhauseHTTPServer, ensure_single_instance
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
from backend.qrcode_svg import render_qr_svg
from backend.spacedesk import (
    discover_local_ipv4_addresses,
    get_spacedesk_status,
    tcp_probe,
)
from backend.storage import Storage, utc_now_iso
from backend.sync import SyncBus


ROOT = pathlib.Path(__file__).resolve().parent
MEDIA_EXTENSIONS = {".mp3", ".m4a", ".mp4", ".webm", ".pdf", ".jpg", ".jpeg", ".png", ".webp"}
CGNAT_NET = ipaddress.ip_network("100.64.0.0/10")


def is_local_lan_client(client_ip: str, forwarded_for: str = "") -> bool:
    """Return True only for direct local/private LAN or loopback addresses.

    Rejects public internet IPs, reverse-proxy forwarded clients, and
    Carrier-Grade NAT / VPN overlay ranges (e.g. Tailscale 100.64.0.0/10)
    when strict same-WLAN/LAN mode is active.
    """
    if forwarded_for.strip():
        return False
    try:
        addr = ipaddress.ip_address(str(client_ip).strip())
    except ValueError:
        return False
    if addr.is_loopback:
        return True
    if isinstance(addr, ipaddress.IPv4Address) and addr in CGNAT_NET:
        return False
    return bool(addr.is_private)


def location_today(timezone_name: Any, now: Optional[datetime.datetime] = None) -> datetime.date:
    """Return today's date in the household's time zone.

    ``now`` given by callers (tests) is treated as household-local already.
    Falls back to the server clock when the IANA database is unavailable
    (e.g. Windows without the optional ``tzdata`` package).
    """
    if now is not None:
        return now.date()
    try:
        from zoneinfo import ZoneInfo

        return datetime.datetime.now(ZoneInfo(str(timezone_name or "Europe/Berlin"))).date()
    except Exception:
        return datetime.date.today()


def session_signature(token, scope, host, payload):
    msg = f"zuhause:v1:{scope}:{host}:{payload}"
    return hmac.digest(token.encode(), msg.encode(), "sha256").hex()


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
        background_updates: bool = False,
    ):
        self.root = pathlib.Path(root)
        data_dir_env = os.environ.get("ZUHAUSE_DATA_DIR", "").strip()
        data_dir = pathlib.Path(data_dir_env) if data_dir_env else self.root
        data_dir.mkdir(parents=True, exist_ok=True)
        self.db_path = pathlib.Path(db_path) if db_path else data_dir / "family.sqlite"

        env_token = os.environ.get("ZUHAUSE_ACCESS_KEY", "").strip()
        if token is not None:
            self.token = token
        elif env_token:
            self.token = env_token
        else:
            token_file = data_dir / "access.key"
            if not token_file.exists():
                token_file.write_text(secrets.token_urlsafe(24), encoding="utf-8")
            self.token = token_file.read_text(encoding="utf-8").strip()

        self.storage = Storage(self.db_path)
        self.sync_bus = SyncBus()
        fetcher = CachedFetcher(self.storage, on_refresh=(
            (lambda: self.sync_bus.publish("providers")) if background_updates else None
        ))
        self.weather_provider = weather_provider or OpenMeteoWeatherProvider(fetcher)
        self.prayer_provider = prayer_provider or AlAdhanPrayerProvider(fetcher)
        self.geocoding_provider = geocoding_provider or OpenMeteoGeocodingProvider(
            CachedFetcher(self.storage) if background_updates else fetcher
        )
        self.spacedesk_probe = spacedesk_probe
        self.instance_id = secrets.token_hex(6)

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
        date: Optional[datetime.date] = None,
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
                date=date,
            )
            return {"ok": True, "data": data, "error": None}
        except ValueError as exc:
            return {"ok": False, "data": None, "error": str(exc)}
        except Exception:
            return {"ok": False, "data": None, "error": "Gebetszeiten-Dienst momentan nicht erreichbar"}

    def build_dashboard_snapshot(self, now: Optional[datetime.datetime] = None) -> Dict[str, Any]:
        settings = self.storage.get_settings()
        today_override = now
        now = now or datetime.datetime.now()
        items = self.storage.list_items()
        raw_memories = self.storage.list_memories()
        memories = enrich_memories(raw_memories, now.date())
        routines = self.storage.list_routines()
        sensors = self.storage.list_sensors()

        weather_res = self.get_weather_safe(settings)
        # Prayer days follow the household's time zone, not the server clock.
        today = location_today(settings["location"].get("timezone"), today_override)
        prayer_res = self.get_prayer_safe(settings, date=today)
        # Tomorrow's timings give the exact Fajr after Isha and keep the rest
        # screen correct across midnight while offline.
        tomorrow_res = self.get_prayer_safe(settings, date=today + datetime.timedelta(days=1))
        weather = weather_res["data"]
        prayer = prayer_res["data"]
        prayer_tomorrow = tomorrow_res["data"]

        prayer_state = compute_prayer_state(prayer, now, prayer_tomorrow)
        briefing = build_daily_briefing(
            weather=weather,
            prayer_data=prayer,
            items=items,
            memories=raw_memories,
            location_name=settings["location"].get("name", "Zuhause"),
            now=now,
        )
        climate = analyze_climate(weather=weather, sensors=sensors, now=now)
        time_windows = find_time_windows(weather, [prayer, prayer_tomorrow], items, now=now)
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
            "instance_id": self.instance_id,
            "sync": {
                "version": self.sync_bus.version,
                "clients": self.sync_bus.client_count(),
            },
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
            "prayer_tomorrow": prayer_tomorrow,
            "prayer_state": prayer_state,
            "briefing": briefing,
            "climate": climate,
            "time_windows": time_windows,
            "routines": routines,
            "active_routines": active_routines,
            "ambient": ambient,
            "memories": memories,
            "waste": self.storage.get_waste(),
            "waste_cities": waste.CITIES,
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
            body = data
            if mime.startswith("application/json") and not isinstance(data, bytes):
                body = json.dumps(data, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            if getattr(self, "session_cookie", None):
                self.send_header("Set-Cookie", self.session_cookie)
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

        def valid_key(self) -> bool:
            candidate = self.headers.get("X-Family-Key", "")
            return bool(candidate) and secrets.compare_digest(candidate.encode(), ctx.token.encode())

        def session_signature(self, payload):
            scope = "https" if isinstance(self.connection, ssl.SSLSocket) else "http"
            return session_signature(ctx.token, scope, self.headers.get("Host"), payload)

        def pair(self):
            if not self.valid_key():
                return self.send_payload({"error": "Zugangsschlüssel prüfen"}, 403)
            lifetime = 30 * 86400
            payload = f"{int(time.time()) + lifetime}.{secrets.token_hex(16)}"
            secure = "; Secure" if isinstance(self.connection, ssl.SSLSocket) else ""
            self.session_cookie = (f"zuhause={payload}.{self.session_signature(payload)}; "
                                   f"Path=/; HttpOnly; SameSite=Strict; Max-Age={lifetime}{secure}")
            self.send_payload({"ok": True})

        def authorized(self) -> bool:
            if self.headers.get("X-Family-Key"):
                return self.valid_key()
            path = urllib.parse.urlsplit(self.path).path
            stream = self.command == "GET" and (path == "/api/events" or path.startswith("/media/"))
            if not stream and self.headers.get("X-Zuhause-Client") != "dashboard":
                return False
            try:
                cookie = SimpleCookie(self.headers.get("Cookie", ""))
                value = cookie["zuhause"].value
            except (CookieError, KeyError):
                return False
            match = re.fullmatch(r"([0-9]{10})\.([a-f0-9]{32})\.([a-f0-9]{64})", value)
            return bool(ctx.token and match and int(match[1]) > time.time() and
                        secrets.compare_digest(match[3], self.session_signature(value.rsplit(".", 1)[0])))

        def lan_allowed(self) -> bool:
            env_override = os.environ.get("ZUHAUSE_LAN_ONLY", "").strip().lower()
            if env_override in ("0", "false", "no"):
                return True
            settings = ctx.storage.get_settings()
            lan_only = bool((settings.get("network") or {}).get("lan_only", True))
            if not lan_only:
                return True
            client_ip = self.client_address[0] if self.client_address else ""
            forwarded = self.headers.get("X-Forwarded-For", "") or self.headers.get("CF-Connecting-IP", "")
            return is_local_lan_client(client_ip, forwarded)

        def resident_access(self) -> bool:
            client_ip = self.client_address[0]
            forwarded = self.headers.get("X-Forwarded-For", "") or self.headers.get("CF-Connecting-IP", "")
            encrypted = isinstance(self.connection, ssl.SSLSocket)
            return (self.authorized() and is_local_lan_client(client_ip, forwarded)
                    and (encrypted or ipaddress.ip_address(client_ip).is_loopback))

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
            if target.suffix == ".mjs":
                mime = "text/javascript"
            if mime.startswith("text/") or mime in ("application/javascript", "application/json"):
                mime += "; charset=utf-8"
            self.send_payload(target.read_bytes(), 200, mime)

        def do_GET(self) -> None:
            if not self.lan_allowed():
                return self.send_payload(
                    {"error": "Zugriff nur für Geräte im selben Heimnetz (WLAN/LAN) erlaubt."},
                    403,
                )
            parsed = urllib.parse.urlsplit(self.path)
            path = parsed.path
            query = urllib.parse.parse_qs(parsed.query)

            # Public shell, PWA manifest, service worker & static assets (no sensitive user data)
            if path == "/" or path == "/index.html":
                return self.send_payload((ctx.root / "index.html").read_bytes(), 200, "text/html; charset=utf-8")
            if path == "/manifest.webmanifest":
                return self.serve_safe_file(ctx.root / "static", "manifest.webmanifest")
            if path == "/sw.js":
                return self.serve_safe_file(ctx.root / "static", "sw.js")
            if path.startswith("/static/"):
                return self.serve_safe_file(ctx.root / "static", path[len("/static/"):])
            if path == "/api/health":
                return self.send_payload(
                    {
                        "ok": True,
                        "instance_id": ctx.instance_id,
                        "sync_version": ctx.sync_bus.version,
                        "clients": ctx.sync_bus.client_count(),
                        "time": utc_now_iso(),
                    }
                )

            if not self.authorized():
                return self.send_payload({"error": "Zugangsschlüssel fehlt oder ungültig"}, 403)

            if path == "/api/events":
                return self.handle_sse(query)

            if path == "/api/dashboard":
                return self.send_payload(ctx.build_dashboard_snapshot())

            if path == "/api/residents":
                if not self.resident_access():
                    return self.send_payload({"error": "Bewohnerprofile benötigen einen sicheren Zugang im Heimnetz."}, 403)
                include_samples = query.get("templates", ["0"])[0] == "1"
                return self.send_payload({"profiles": ctx.storage.list_residents(include_samples)})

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

            if path == "/api/pairing/qr":
                tls_hostname = getattr(self.server, "tls_hostname", None)
                if tls_hostname:
                    url = f"https://{tls_hostname}:{self.server.server_port}/"
                    return self.send_payload(
                        {"url": url, "local_url": None, "all_urls": [url], "svg": render_qr_svg(url)}
                    )
                host_hdr = self.headers.get("Host", "")
                port_part = host_hdr.split(":")[1] if ":" in host_hdr else str(os.environ.get("PORT", os.environ.get("ZUHAUSE_PORT", "8765")))
                ips = [ip for ip in discover_local_ipv4_addresses() if not ip.startswith("100.")]
                primary_ip = ips[0] if ips else "127.0.0.1"
                wlan_url = f"http://{primary_ip}:{port_part}/"
                local_name = f"http://{socket.gethostname().lower()}.local:{port_part}/"
                return self.send_payload(
                    {
                        "url": wlan_url,
                        "local_url": local_name,
                        "all_urls": [f"http://{ip}:{port_part}/" for ip in ips],
                        "svg": render_qr_svg(wlan_url),
                    }
                )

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

        def handle_sse(self, query: Dict[str, Any]) -> None:
            device = query.get("device", ["Gerät"])[0]
            sub_id, q = ctx.sync_bus.subscribe(device)
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-cache, no-transform")
            self.send_header("Connection", "keep-alive")
            self.send_header("X-Accel-Buffering", "no")
            self.end_headers()
            try:
                hello = SyncBus.format_sse(
                    "connected",
                    {
                        "instance_id": ctx.instance_id,
                        "version": ctx.sync_bus.version,
                        "clients": ctx.sync_bus.client_count(),
                    },
                )
                self.wfile.write(hello)
                self.wfile.flush()
                while True:
                    try:
                        msg = q.get(timeout=25.0)
                        frame = SyncBus.format_sse(msg["event"], msg["data"])
                        self.wfile.write(frame)
                        self.wfile.flush()
                    except queue.Empty:
                        self.wfile.write(b": ping\n\n")
                        self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, OSError):
                pass
            finally:
                ctx.sync_bus.unsubscribe(sub_id)

        def do_POST(self) -> None:
            if not self.lan_allowed():
                return self.send_payload(
                    {"error": "Zugriff nur für Geräte im selben Heimnetz (WLAN/LAN) erlaubt."},
                    403,
                )
            parsed = urllib.parse.urlsplit(self.path)
            path = parsed.path
            if path == "/api/pairing":
                return self.pair()

            if not self.authorized():
                return self.send_payload({"error": "Zugangsschlüssel fehlt oder ungültig"}, 403)

            if path == "/api/residents" and not self.resident_access():
                return self.send_payload({"error": "Bewohnerprofile benötigen einen sicheren Zugang im Heimnetz."}, 403)

            try:
                body = self.read_json(512000 if path == "/api/waste" else 32768)
            except OverflowError:
                return self.send_payload({"error": "Anfrage zu groß"}, 413)
            except (ValueError, json.JSONDecodeError):
                return self.send_payload({"error": "Ungültiges JSON"}, 400)

            try:
                origin = self.headers.get("X-Device-Id", "")
                if path == "/api/waste":
                    action = body.get("action")
                    if action == "feed":
                        return self.send_payload({"ics": waste_links.feed(body.get("url"))})
                    if action == "directory":
                        name = str(body.get("name", "")).strip()
                        names = waste.places_for(name)
                        try:
                            matches = waste.directory(name, names)
                        except waste.Unavailable:
                            matches = []
                        town = name
                        if name.isdigit():
                            town = "Hamburg" if "hamburg" in names else next(iter(names)).title() if len(names) == 1 else ""
                        return self.send_payload({"matches": matches, "town": town,
                                                  "website": waste_links.municipality(town)})
                    if action == "streets":
                        return self.send_payload({"streets": waste.streets(body.get("city"))})
                    if action == "preview":
                        return self.send_payload({"events": waste.collections(body.get("city"), body.get("area"))})
                    current = ctx.storage.get_waste()
                    conflict = {"error": "Kalender wurde inzwischen geändert. Bitte erneut prüfen."}
                    if body.get("revision") != current["revision"]:
                        return self.send_payload(conflict, 409)
                    calendar = waste.change(current, body)
                    if not ctx.storage.save_waste(calendar):
                        return self.send_payload(conflict, 409)
                    ctx.sync_bus.publish("waste", origin=origin)
                    return self.send_payload({"waste": calendar})
                if path == "/api/residents":
                    action = body.get("action")
                    if action == "add":
                        if body.get("consent") is not True:
                            return self.send_payload({"error": "Die Zustimmung zur gemeinsamen Nutzung fehlt."}, 400)
                        profile = ctx.storage.add_resident(body.get("name"), body.get("samples"))
                        ctx.sync_bus.publish("residents", origin=origin)
                        return self.send_payload({"profile": profile}, 201)
                    if action == "delete" and type(body.get("id")) is int and 0 < body["id"] < 2 ** 63:
                        if ctx.storage.delete_resident(body["id"]):
                            ctx.sync_bus.publish("residents", origin=origin)
                        return self.send_payload({"ok": True})
                    return self.send_payload({"error": "Ungültige Profilaktion."}, 400)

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
                            str(body.get("location", "")),
                            request_id=str(body.get("request_id", "")),
                        )
                    ctx.sync_bus.publish("items", origin=origin)
                    return self.send_payload({"ok": True})

                if path == "/api/settings":
                    updated = ctx.storage.update_settings(body)
                    ctx.sync_bus.publish("settings", origin=origin)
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
                    ctx.sync_bus.publish("spacedesk", origin=origin)
                    return self.send_payload({"ok": True, "spacedesk": status})

                if path == "/api/memories":
                    action = body.get("action", "save")
                    if action == "delete":
                        ctx.storage.delete_memory(int(body["id"]))
                        ctx.sync_bus.publish("memories", origin=origin)
                        return self.send_payload({"ok": True})
                    if action == "complete":
                        item = ctx.storage.complete_memory(int(body["id"]), str(body.get("note", "")))
                        ctx.sync_bus.publish("memories", origin=origin)
                        return self.send_payload({"ok": True, "memory": item})
                    item = ctx.storage.save_memory(body)
                    ctx.sync_bus.publish("memories", origin=origin)
                    return self.send_payload({"ok": True, "memory": item})

                if path == "/api/routines":
                    action = body.get("action", "save")
                    if action == "delete":
                        ctx.storage.delete_routine(int(body["id"]))
                        ctx.sync_bus.publish("routines", origin=origin)
                        return self.send_payload({"ok": True})
                    if action == "toggle":
                        ctx.storage.toggle_routine(int(body["id"]))
                        ctx.sync_bus.publish("routines", origin=origin)
                        return self.send_payload({"ok": True})
                    item = ctx.storage.save_routine(body)
                    ctx.sync_bus.publish("routines", origin=origin)
                    return self.send_payload({"ok": True, "routine": item})

                if path in ("/api/sensors", "/api/sensors/reading"):
                    action = body.get("action", "upsert")
                    if action == "delete":
                        ctx.storage.delete_sensor(str(body["id"]))
                        ctx.sync_bus.publish("sensors", origin=origin)
                        return self.send_payload({"ok": True})
                    sensor = ctx.storage.upsert_sensor_reading(body)
                    ctx.sync_bus.publish("sensors", origin=origin)
                    return self.send_payload({"ok": True, "sensor": sensor})

                return self.send_payload({"error": "Endpunkt nicht gefunden"}, 404)
            except waste.Unavailable as exc:
                return self.send_payload({"error": str(exc)}, 502)
            except (ValueError, KeyError, TypeError) as exc:
                return self.send_payload({"error": str(exc) or "Ungültige Eingabe"}, 400)

    return ZuhauseHandler


def create_server(
    host: str = "0.0.0.0",
    port: int = 8765,
    ctx: Optional[AppContext] = None,
    *,
    tls_context: Optional[ssl.SSLContext] = None,
    tls_hostname: Optional[str] = None,
) -> ZuhauseHTTPServer:
    context = ctx or AppContext()
    server = ZuhauseHTTPServer((host, port), make_handler(context))
    server.tls_context = tls_context
    server.tls_hostname = tls_hostname
    return server


def load_tls_config(config_path: Optional[pathlib.Path] = None) -> tuple[Optional[ssl.SSLContext], Optional[str]]:
    cert = os.environ.get("ZUHAUSE_TLS_CERT", "").strip()
    key = os.environ.get("ZUHAUSE_TLS_KEY", "").strip()
    hostname = os.environ.get("ZUHAUSE_TLS_HOSTNAME", "").strip()
    if not (cert or key or hostname):
        if config_path is None:
            data_dir = os.environ.get("ZUHAUSE_DATA_DIR", "").strip()
            config_path = (pathlib.Path(data_dir) if data_dir else ROOT) / "https-config.json"
        try:
            config = json.loads(config_path.read_text(encoding="utf-8-sig"))
        except FileNotFoundError:
            return None, None
        if not isinstance(config, dict) or any(
            not isinstance(config.get(name), str) or not config[name].strip()
            for name in ("cert", "key", "hostname")
        ):
            raise ValueError("https-config.json benötigt cert, key und hostname.")
        cert = str(config_path.parent / config["cert"].strip())
        key = str(config_path.parent / config["key"].strip())
        hostname = config["hostname"].strip()
    if not (cert and key and re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9.-]{0,252}", hostname)):
        raise ValueError("HTTPS benötigt Zertifikat, Schlüssel und eine LAN-IP oder einen DNS-Namen.")
    tls_context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    tls_context.minimum_version = ssl.TLSVersion.TLSv1_2
    tls_context.load_cert_chain(certfile=cert, keyfile=key)
    return tls_context, hostname


if __name__ == "__main__":
    host = os.environ.get("ZUHAUSE_HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", os.environ.get("ZUHAUSE_PORT", "8765")))
    try:
        tls_context, tls_hostname = load_tls_config()
    except (OSError, ValueError) as exc:
        raise SystemExit(f"HTTPS konnte nicht eingerichtet werden: {exc}") from exc
    single_inst = os.environ.get("ZUHAUSE_SINGLE_INSTANCE", "1" if os.name == "nt" else "0")
    if single_inst.lower() in ("1", "true", "yes"):
        ensure_single_instance(port=port, pid_file=ROOT / ".server.pid")
    ctx = AppContext()
    server = create_server(host, port, ctx, tls_context=tls_context, tls_hostname=tls_hostname)
    port = server.server_port
    if tls_hostname:
        print(f"Zuhause. WLAN:      https://{tls_hostname}:{port}/", flush=True)
    else:
        ips = [ip for ip in discover_local_ipv4_addresses() if not ip.startswith("100.")]
        print(f"Zuhause. Lokal:     http://127.0.0.1:{port}/", flush=True)
        for ip in ips:
            print(f"Zuhause. WLAN:      http://{ip}:{port}/", flush=True)
        print(f"Zuhause. Kurzname:  http://{socket.gethostname().lower()}.local:{port}/", flush=True)
    print("Gerät verbinden: Schlüssel aus access.key oder ZUHAUSE_ACCESS_KEY separat eingeben.", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("Zuhause. Server wird beendet …", flush=True)
    finally:
        server.server_close()
