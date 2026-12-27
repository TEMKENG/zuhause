"""Opt-in municipal directory searches and bounded, public HTTPS calendar reads."""
import http.client
import ipaddress
import json
import re
import socket
import ssl
import time
import urllib.parse
import urllib.request

from backend.waste import Unavailable


def _wiki(service, **params):
    url = f"https://{service}/w/api.php?" + urllib.parse.urlencode(dict(params, format="json"))
    request = urllib.request.Request(url, headers={"User-Agent": "Zuhause/1.0 (https://github.com/TEMKENG/zuhause)"})
    with urllib.request.urlopen(request, timeout=4) as response:
        return json.loads(response.read(256000))


def municipality(name):
    """Only return a link, never retrieve a site supplied by directory data."""
    if not re.fullmatch(r"[\w .()/-]{2,80}", name):
        return None
    try:
        pages = _wiki("de.wikipedia.org", action="query", prop="pageprops", ppprop="wikibase_item",
                      redirects=1, titles=name)["query"]["pages"]
        page = next(iter(pages.values()))
        if page["ns"] != 0:
            return None
        entity = page["pageprops"]["wikibase_item"]

        def claims(prop):
            response = _wiki("www.wikidata.org", action="wbgetclaims", entity=entity, property=prop)
            return [c["mainsnak"]["datavalue"]["value"] for c in response["claims"][prop]
                    if c.get("rank") != "deprecated" and "datavalue" in c["mainsnak"]]

        if not any(country.get("id") == "Q183" for country in claims("P17")):
            return None
        for url in claims("P856"):
            if re.fullmatch(r"https://[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:/[^\\\s]*)?", url):
                return {"name": page["title"], "url": url}
    except (OSError, ValueError, KeyError, TypeError, AttributeError, StopIteration, http.client.HTTPException):
        pass
    return None


def _url(value):
    if not isinstance(value, str) or not 1 <= len(value) <= 4096 or re.search(r"[\x00-\x20\\\x7f]", value):
        raise ValueError("Bitte einen vollständigen HTTPS-Kalenderlink eingeben.")
    try:
        parsed = urllib.parse.urlsplit(value)
        host = (parsed.hostname or "").encode("idna").decode("ascii")
        if (parsed.scheme in ("https", "webcal", "webcals") and parsed.port in (None, 443)
                and parsed.username is None and not parsed.fragment
                and re.fullmatch(r"[a-z0-9.-]+\.[a-z]{2,}", host)
                and not host.endswith((".localhost", ".local", ".internal"))):
            return host, urllib.parse.quote(urllib.parse.urlunsplit(("", "", parsed.path or "/",
                                                                       parsed.query, "")), safe="/?=&%:@+,;!$'()*~-_")
    except (UnicodeError, ValueError):
        pass
    raise ValueError("Nur öffentliche HTTPS- oder webcal-Links ohne Anmeldedaten sind möglich.")


def feed(value):
    host, path = _url(value)
    try:
        # Connect directly to a checked address. Keep the original host for TLS and HTTP.
        addresses = socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
        public = []
        for family, _, _, _, address in addresses:
            ip = ipaddress.ip_address(address[0])
            if not ip.is_global or ip.is_multicast or ip.is_reserved or getattr(ip, "ipv4_mapped", None):
                raise ValueError("Interne Kalenderziele sind ausgeschlossen.")
            public.append((family, address))
        if not public:
            raise OSError()
        family, address = min(public, key=lambda a: a[0] != socket.AF_INET)
        context = ssl.create_default_context()
        conn = http.client.HTTPSConnection(host, timeout=6, context=context)
        try:
            with socket.socket(family, socket.SOCK_STREAM) as raw:
                raw.settimeout(6)
                raw.connect(address)
                conn.sock = context.wrap_socket(raw, server_hostname=host)
                conn.request("GET", path, headers={"Accept": "text/calendar", "Connection": "close"})
                with conn.getresponse() as response:
                    if response.status != 200:
                        raise Unavailable("Kein direkter Kalenderabruf möglich. Bitte den endgültigen ICS-Link verwenden.")
                    data = bytearray()
                    deadline = time.monotonic() + 8
                    while chunk := response.read1(65536):
                        data.extend(chunk)
                        if len(data) > 2_000_000 or time.monotonic() > deadline:
                            raise Unavailable("Kalender zu groß oder Abruf zu langsam.")
        finally:
            conn.close()
    except (OSError, http.client.HTTPException):
        raise Unavailable("Kalenderdienst nicht erreichbar. Bisherige Daten bleiben erhalten.") from None
    try:
        text = data.decode("utf-8-sig").strip()
    except UnicodeError:
        text = data.decode("cp1252", errors="replace").strip()
    if not text.upper().startswith("BEGIN:VCALENDAR") or not text.upper().endswith("END:VCALENDAR"):
        raise ValueError("Der Link liefert keine ICS-Datei. Bitte den Kalenderlink statt der Webseite wählen.")
    return text
