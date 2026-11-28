"""Official spacedesk integration helpers.

Uses strictly documented spacedesk interfaces:
- Windows Primary PC service listens on TCP/UDP port 28252 (spacedeskService.exe).
- Android Viewer official package: ``ph.spacedesk.beta`` launched via standard
  Android Chrome ``intent://`` URI (note: spacedesk does not expose an official
  custom URI scheme to pass IP parameters; users enable spacedesk's built-in
  "Automatic Connect" inside the Android Viewer once for true one-tap connect).
- Official spacedesk HTML5 Viewer URL: ``http://viewer.spacedesk.net/`` for
  browsers without the native app installed.
"""

from __future__ import annotations

import socket
import time
from typing import Any, Callable, Dict, List


SPACEDESK_DEFAULT_PORT = 28252
SPACEDESK_ANDROID_PACKAGE = "ph.spacedesk.beta"
SPACEDESK_PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=ph.spacedesk.beta"
SPACEDESK_HTML5_URL = "http://viewer.spacedesk.net/"


def discover_local_ipv4_addresses() -> List[str]:
    """Return likely LAN IPv4 addresses of this Windows host without external calls."""
    addresses: List[str] = []
    # Primary outbound interface IP (no packets sent over UDP connect)
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            sock.connect(("192.0.2.1", 80))
            ip = sock.getsockname()[0]
            if ip and not ip.startswith("127."):
                addresses.append(ip)
        finally:
            sock.close()
    except OSError:
        pass

    try:
        hostname = socket.gethostname()
        for info in socket.getaddrinfo(hostname, None, socket.AF_INET):
            ip = info[4][0]
            if ip and not ip.startswith("127.") and ip not in addresses:
                addresses.append(ip)
    except OSError:
        pass

    return addresses


def tcp_probe(host: str, port: int = SPACEDESK_DEFAULT_PORT, timeout: float = 1.2) -> Dict[str, Any]:
    """Check whether spacedeskService.exe is actively listening on host:port."""
    start = time.monotonic()
    try:
        with socket.create_connection((host, int(port)), timeout=timeout):
            latency_ms = round((time.monotonic() - start) * 1000, 1)
            return {"reachable": True, "latency_ms": latency_ms, "error": None}
    except OSError as exc:
        return {"reachable": False, "latency_ms": None, "error": str(exc)}


def build_android_intent_uri() -> str:
    """Build standard Android Chrome intent URI for the official spacedesk app."""
    fallback = SPACEDESK_PLAY_STORE_URL
    return (
        "intent://#Intent;"
        "action=android.intent.action.MAIN;"
        "category=android.intent.category.LAUNCHER;"
        f"package={SPACEDESK_ANDROID_PACKAGE};"
        f"S.browser_fallback_url={fallback};"
        "end"
    )


def get_spacedesk_status(
    config: Dict[str, Any],
    probe_fn: Callable[[str, int, float], Dict[str, Any]] = tcp_probe,
) -> Dict[str, Any]:
    """Return live spacedesk availability, pairing metadata, and official launch targets."""
    local_ips = discover_local_ipv4_addresses()
    configured_host = str(config.get("host") or "").strip()
    port = int(config.get("port") or SPACEDESK_DEFAULT_PORT)
    target_host = configured_host or (local_ips[0] if local_ips else "127.0.0.1")

    probe = probe_fn(target_host, port, 1.2)
    reachable = bool(probe.get("reachable"))

    if not configured_host:
        state = "unconfigured" if not reachable else "ready_unpaired"
        message = (
            "spacedesk-Dienst auf diesem PC erkannt. Bitte einmalig die PC-Adresse speichern."
            if reachable
            else "Noch kein PC gekoppelt und spacedesk-Dienst lokal nicht auf Port 28252 erreichbar."
        )
    elif reachable:
        state = "ready"
        message = f"PC {target_host}:{port} ist bereit für die Zweitbildschirm-Verbindung."
    else:
        state = "unreachable"
        message = (
            f"spacedesk auf {target_host}:{port} nicht erreichbar. "
            "Prüfe, ob die spacedesk Driver Console auf dem PC aktiv ist und Port 28252 in der Firewall erlaubt ist."
        )

    return {
        "state": state,
        "reachable": reachable,
        "host": configured_host,
        "effective_host": target_host,
        "port": port,
        "latency_ms": probe.get("latency_ms"),
        "mode": config.get("mode", "android_app"),
        "auto_reconnect": bool(config.get("auto_reconnect", True)),
        "paired_at": config.get("paired_at"),
        "detected_local_ips": local_ips,
        "message": message,
        "launch": {
            "android_intent": build_android_intent_uri(),
            "android_package": SPACEDESK_ANDROID_PACKAGE,
            "play_store_url": SPACEDESK_PLAY_STORE_URL,
            "html5_viewer_url": SPACEDESK_HTML5_URL,
        },
        "setup_steps": [
            "1. Auf dem Windows-PC die offizielle spacedesk Driver Console installieren und starten (Port 28252).",
            "2. Auf dem Tablet die offizielle App „spacedesk (multi monitor app)“ aus dem Play Store installieren (oder den HTML5-Viewer nutzen).",
            f"3. In der spacedesk-App einmalig „Automatic Connect“ für {target_host} aktivieren.",
            "4. Danach genügt ein Klick auf „Zweitbildschirm“ in Zuhause., um direkt zu verbinden.",
        ],
    }
