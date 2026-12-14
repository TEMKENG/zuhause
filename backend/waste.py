"""Municipal collections. Only fixed public directories and numeric service areas."""
from __future__ import annotations

import datetime as dt
import html
import json
import re
import urllib.parse
import urllib.request

# Jumomind municipality IDs published by INKB and Landkreis Eichstätt.
CITIES = {
    "87": ("Ingolstadt", "85049 85051 85053 85055 85057"),
    "70865": ("Adelschlag", "85111"), "71176": ("Altmannstein", "93336"),
    "71186": ("Beilngries", "92339"), "70872": ("Böhmfeld", "85113"),
    "70873": ("Buxheim", "85114"), "197": ("Denkendorf", "85095"),
    "70874": ("Dollnstein", "91795"), "70875": ("Egweil", "85116"),
    "71167": ("Eichstätt", "85072"), "70877": ("Eitensheim", "85117"),
    "71169": ("Gaimersheim", "85080"), "70879": ("Großmehring", "85098"),
    "71185": ("Hepberg", "85120"), "70863": ("Hitzhofen", "85122"),
    "70896": ("Kinding", "85125"), "71174": ("Kipfenberg", "85110"),
    "71177": ("Kösching", "85092"), "70903": ("Lenting", "85101"),
    "70904": ("Mindelstetten", "93349"), "70883": ("Mörnsheim", "91804"),
    "70884": ("Nassenfels", "85128"), "70905": ("Oberdolling", "85129"),
    "70906": ("Pförring", "85104"), "70885": ("Pollenfeld", "85131"),
    "70886": ("Schernfeld", "85132"), "70907": ("Stammham", "85134"),
    "70887": ("Titting", "85135"), "70864": ("Walting", "85137"),
    "70888": ("Wellheim", "91809"), "70908": ("Wettstetten", "85139"),
}


class Unavailable(Exception):
    pass


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def download(url):
    try:
        with urllib.request.build_opener(NoRedirect).open(url, timeout=7) as response:
            data = response.read(2_000_001)
        if len(data) <= 2_000_000:
            return data.decode("utf-8-sig")
    except (OSError, UnicodeError, ValueError):
        pass
    raise Unavailable("Anbieter nicht erreichbar. Gespeicherte Termine bleiben erhalten.")


def places_for(name):
    # Only a five-digit postal code can leave the LAN on explicit lookup.
    name = name.strip()
    names = {name.casefold()}
    if re.fullmatch(r"[0-9]{5}", name):
        try:
            places = json.loads(download("https://api.zippopotam.us/de/" + name))["places"]
            names = {p["place name"].strip().casefold() for p in places}
        except (ValueError, KeyError, TypeError, AttributeError, Unavailable):
            raise Unavailable("PLZ nicht auflösbar. Bitte den Ortsnamen eingeben.") from None
    return names


def directory(name, names=None):
    names = names or places_for(name)
    page = download("https://www.mymuell.de/app/orte")
    links = re.findall(r'<a href="/app/([a-z0-9-]+)">([^<>]+)</a>', page)
    if not links:
        raise Unavailable("Das Ortsverzeichnis ist derzeit nicht lesbar.")
    return [{"name": html.unescape(label), "slug": slug} for slug, label in links
            if html.unescape(label).strip().casefold() in names]


def source(city, area=None):
    if not isinstance(city, str) or city not in CITIES:
        raise ValueError("Unbekannte Gemeinde")
    if area is not None and not re.fullmatch(r"[0-9]{1,10}", str(area)):
        raise ValueError("Unbekanntes Abfuhrgebiet")
    return "https://" + ("ingol" if city == "87" else "mymuell") + ".jumomind.com"


def streets(city):
    url = source(city) + "/mmapp/api.php?r=streets&city_id=" + city
    try:
        result = []
        for street in json.loads(download(url)):
            numbers = street.get("houseNumbers") or []
            if city == "87" and not numbers:
                first, last = street.get("houseNumberFrom"), street.get("houseNumberTo")
                if first != last or not first:
                    continue
                numbers = [[first, street["area_id"]]]
            choices = [[str(n[0]), str(n[1])] for n in numbers] or [["", str(street["area_id"])]]
            result.append([street["name"], choices])
        if result:
            return result
    except (ValueError, KeyError, TypeError, IndexError, AttributeError):
        pass
    raise Unavailable("Kein Straßenverzeichnis verfügbar. Bitte ICS verwenden.")


def normalize(rows):
    if not isinstance(rows, list) or not 1 <= len(rows) <= 2000:
        raise ValueError("Bitte 1 bis 2000 Abholungen auswählen.")
    unique = set()
    for row in rows:
        if not isinstance(row, list) or len(row) != 2 or not all(isinstance(s, str) for s in row):
            raise ValueError("Ungültige Abholung")
        day, label = row
        if not re.fullmatch(r"20[0-9]{2}-[0-9]{2}-[0-9]{2}", day):
            raise ValueError("Ungültiger Abholtag")
        dt.date.fromisoformat(day)
        label = " ".join(label.split())
        if not label.isprintable() or not 1 <= len(label) <= 64:
            raise ValueError("Abfallart muss 1 bis 64 Zeichen lang sein.")
        unique.add((day, label))
    if len({label for _, label in unique}) > 64:
        raise ValueError("Zu viele Abfallarten. Bitte Abfallkalender prüfen.")
    return [list(pair) for pair in sorted(unique)]


def collections(city, area):
    base = source(city, area)
    if not area:
        raise ValueError("Abfuhrgebiet fehlt")
    query = urllib.parse.urlencode({"city_id": city, "area_id": area})
    try:
        kinds = json.loads(download(base + "/mmapp/api.php?r=trash&" + query))
        labels = {item["name"]: item["title"] for item in kinds}
        labels["INGOL_GELB"] = "Gelber Sack"
        payload = json.loads(download(base + "/webservice.php?idx=termins&" + query + "&ws=3"))
        return normalize([[item["cal_date"], labels[item["cal_garbage_type"]]]
                          for item in payload[0]["_data"]])
    except (ValueError, TypeError, IndexError, KeyError, AttributeError):
        raise Unavailable("Keine verwertbaren Abholungen. Bisheriger Plan bleibt erhalten.") from None


def empty():
    return dict(revision=0, events=[], done=[], reminder="18:00", rest=False,
                city="", area="", updated="")


def change(current, body, provider=collections):
    """Build the next revision before acquiring the SQLite write lock."""
    result = dict(current)
    action = body.get("action")
    if action == "clear":
        result = empty()
    elif action == "unsubscribe" and current.get("feedId"):
        result["feedId"] = ""
    elif action == "settings":
        reminder = body.get("reminder")
        if not isinstance(reminder, str) or (reminder and not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", reminder)):
            raise ValueError("Ungültige Erinnerungszeit")
        result.update(reminder=reminder, rest=body.get("rest") is True)
    elif action == "mark":
        pair = body.get("event")
        if pair not in current["events"] or type(body.get("done")) is not bool:
            raise ValueError("Abholung nicht gefunden")
        result["done"] = [p for p in current["done"] if p != pair] + ([pair] if body["done"] else [])
    elif action in ("replace", "refresh", "syncFeed"):
        if action == "syncFeed" and (not current.get("feedId") or body.get("feedId") != current["feedId"]):
            raise ValueError("Dieses Abo wurde ersetzt.")
        data = current if action == "refresh" else body
        city, area = data.get("city", ""), data.get("area", "")
        if not isinstance(city, str) or not isinstance(area, str):
            raise ValueError("Ungültige Quelle")
        if city or area or action == "refresh":
            source(city, area)
            events = provider(city, area)
        else:
            events = normalize(data.get("events"))
        if events[-1][0] < dt.datetime.now(dt.timezone.utc).date().isoformat():
            raise ValueError("Dieser Kalender enthält nur vergangene Termine.")
        if action in ("refresh", "syncFeed"):
            done = [p for p in current["done"] if p in events]
        elif body.get("keepEarlier") is True and not city and not current["city"]:
            first_year = events[0][0][:4]
            earlier = [p for p in current["events"] if p[0][:4] < first_year]
            events = normalize(earlier + events)
            done = [p for p in current["done"] if p in earlier]
        else:
            done = []
        feed_id = body.get("feedId", "")
        if not isinstance(feed_id, str) or (feed_id and (city or not re.fullmatch(r"[a-f0-9]{32}", feed_id))):
            raise ValueError("Ungültiges Kalender-Abo.")
        kind = body.get("kind", "ics")
        if kind not in ("ics", "pdf", "manual"):
            raise ValueError("Unbekannter Importtyp.")
        result.update(city=city, area=area, events=events, done=done, feedId=feed_id, kind=kind,
                      updated=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"))
    else:
        raise ValueError("Unbekannte Kalenderaktion")
    result["revision"] = current["revision"] + 1
    return result
