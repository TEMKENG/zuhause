"""Pluggable external data providers with caching and offline fallback.

Privacy & reliability principles:
- Coordinates sent to external APIs are rounded to 2 decimal places (~1.1 km)
  to minimize unnecessary location precision exposure.
- All responses are cached in memory and persisted to SQLite so temporary
  internet outages cleanly serve the last known data with stale timestamps.
- Free, documented, keyless public endpoints only (Open-Meteo, AlAdhan).
"""

from __future__ import annotations

import datetime
import json
import threading
import time
import urllib.parse
import urllib.request
from abc import ABC, abstractmethod
from typing import Any, Callable, Dict, List, Optional

from .storage import Storage


WMO_DESCRIPTIONS_DE: Dict[int, Dict[str, str]] = {
    0: {"label": "Klar", "icon": "sun"},
    1: {"label": "Überwiegend klar", "icon": "partly"},
    2: {"label": "Leicht bewölkt", "icon": "partly"},
    3: {"label": "Bewölkt", "icon": "cloud"},
    45: {"label": "Nebel", "icon": "fog"},
    48: {"label": "Reifnebel", "icon": "fog"},
    51: {"label": "Leichter Nieselregen", "icon": "rain"},
    53: {"label": "Nieselregen", "icon": "rain"},
    55: {"label": "Starker Nieselregen", "icon": "rain"},
    56: {"label": "Gefrierender Nieselregen", "icon": "snow"},
    57: {"label": "Starker gefrierender Nieselregen", "icon": "snow"},
    61: {"label": "Leichter Regen", "icon": "rain"},
    63: {"label": "Regen", "icon": "rain"},
    65: {"label": "Starker Regen", "icon": "rain"},
    66: {"label": "Gefrierender Regen", "icon": "snow"},
    67: {"label": "Starker gefrierender Regen", "icon": "snow"},
    71: {"label": "Leichter Schneefall", "icon": "snow"},
    73: {"label": "Schneefall", "icon": "snow"},
    75: {"label": "Starker Schneefall", "icon": "snow"},
    77: {"label": "Schneegriesel", "icon": "snow"},
    80: {"label": "Regenschauer", "icon": "rain"},
    81: {"label": "Kräftige Regenschauer", "icon": "rain"},
    82: {"label": "Heftige Regenschauer", "icon": "storm"},
    85: {"label": "Schneeschauer", "icon": "snow"},
    86: {"label": "Starke Schneeschauer", "icon": "snow"},
    95: {"label": "Gewitter", "icon": "storm"},
    96: {"label": "Gewitter mit Hagel", "icon": "storm"},
    99: {"label": "Schweres Gewitter", "icon": "storm"},
}

PRAYER_METHODS: Dict[str, str] = {
    "3": "Muslim World League (MWL)",
    "13": "Diyanet İşleri Başkanlığı",
    "2": "ISNA (Nordamerika)",
    "4": "Umm Al-Qura (Mekka)",
    "5": "Egyptian General Authority",
    "1": "Karachi (Univ. of Islamic Sciences)",
    "12": "UOIF (Frankreich)",
}

PRAYER_SCHOOLS: Dict[str, str] = {
    "0": "Standard (Schafi'i, Maliki, Hanbali)",
    "1": "Hanafi",
}


def describe_wmo(code: Any) -> Dict[str, str]:
    try:
        return WMO_DESCRIPTIONS_DE.get(int(code), {"label": "Wechselhaft", "icon": "cloud"})
    except (TypeError, ValueError):
        return {"label": "Wechselhaft", "icon": "cloud"}


def round_coord(value: float) -> float:
    """Round coordinates to ~1.1 km precision for privacy minimization."""
    return round(float(value), 2)


def default_http_get_json(url: str, timeout: int = 12) -> Any:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Zuhause-Home-Dashboard/2.0 (Local Tablet Cockpit)"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.load(resp)


class CachedFetcher:
    """In-memory + SQLite persistent cache with graceful offline fallback."""

    def __init__(
        self,
        storage: Storage,
        http_get_json: Callable[[str, int], Any] = default_http_get_json,
        on_refresh: Optional[Callable[[], None]] = None,
    ):
        self.storage = storage
        self.http_get_json = http_get_json
        self._lock = threading.Lock()
        self._mem: Dict[str, Dict[str, Any]] = {}
        self.on_refresh = on_refresh
        self._pending = set()
        self._retry_after = {}

    def _refresh(self, key, url):
        try:
            fresh = self.http_get_json(url, 12)
            now = time.time()
            self.storage.set_cache(key, fresh, now)
            with self._lock:
                self._mem[key] = {"data": fresh, "fetched_at": now}
            if self.on_refresh:
                self.on_refresh()
        except Exception:
            with self._lock:
                self._retry_after[key] = time.monotonic() + 30
        finally:
            with self._lock:
                self._pending.discard(key)

    def fetch(self, cache_key: str, url: str, ttl_seconds: int = 900) -> Dict[str, Any]:
        now = time.time()
        with self._lock:
            cached = self._mem.get(cache_key)
        if not cached:
            cached = self.storage.get_cache(cache_key)
            if cached:
                with self._lock:
                    self._mem[cache_key] = cached

        if cached and (now - cached["fetched_at"]) < ttl_seconds:
            return {
                "data": cached["data"],
                "fetched_at": cached["fetched_at"],
                "stale": False,
                "source": "cache",
            }

        if self.on_refresh is not None:
            with self._lock:
                if cache_key not in self._pending and time.monotonic() >= self._retry_after.get(cache_key, 0):
                    self._pending.add(cache_key)
                    threading.Thread(target=self._refresh, args=(cache_key, url), daemon=True).start()
            if cached:
                return {**cached, "stale": True, "source": "offline_fallback"}
            raise ConnectionError("Noch keine lokalen Daten. Online-Aktualisierung im Hintergrund.")

        try:
            fresh = self.http_get_json(url, 12)
            record = {"data": fresh, "fetched_at": now}
            with self._lock:
                self._mem[cache_key] = record
            self.storage.set_cache(cache_key, fresh, now)
            return {
                "data": fresh,
                "fetched_at": now,
                "stale": False,
                "source": "live",
            }
        except Exception as exc:
            if cached:
                return {
                    "data": cached["data"],
                    "fetched_at": cached["fetched_at"],
                    "stale": True,
                    "source": "offline_fallback",
                    "error": str(exc),
                }
            raise


class WeatherProvider(ABC):
    @abstractmethod
    def get_forecast(self, latitude: float, longitude: float, timezone: str = "auto") -> Dict[str, Any]:
        raise NotImplementedError


class PrayerProvider(ABC):
    @abstractmethod
    def get_timings(
        self,
        latitude: float,
        longitude: float,
        method: str = "3",
        school: str = "0",
        timezone: str = "Europe/Berlin",
        date: Optional[datetime.date] = None,
    ) -> Dict[str, Any]:
        raise NotImplementedError


class GeocodingProvider(ABC):
    @abstractmethod
    def search(self, query: str, count: int = 6) -> List[Dict[str, Any]]:
        raise NotImplementedError


class OpenMeteoWeatherProvider(WeatherProvider):
    """Weather provider backed by Open-Meteo Forecast API."""

    def __init__(self, fetcher: CachedFetcher):
        self.fetcher = fetcher

    def get_forecast(self, latitude: float, longitude: float, timezone: str = "auto") -> Dict[str, Any]:
        lat = round_coord(latitude)
        lon = round_coord(longitude)
        tz = urllib.parse.quote(timezone or "auto", safe="")
        url = (
            "https://api.open-meteo.com/v1/forecast"
            f"?latitude={lat}&longitude={lon}"
            "&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,is_day"
            "&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code"
            "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,precipitation_sum"
            f"&forecast_days=5&timezone={tz}"
        )
        cache_key = f"weather:openmeteo:{lat}:{lon}"
        res = self.fetcher.fetch(cache_key, url, ttl_seconds=900)
        raw = res["data"]
        current = raw.get("current") or {}
        wmo = describe_wmo(current.get("weather_code"))

        # Build structured next-24h hourly slice from current hour onward
        hourly_raw = raw.get("hourly") or {}
        times = hourly_raw.get("time") or []
        temps = hourly_raw.get("temperature_2m") or []
        hums = hourly_raw.get("relative_humidity_2m") or []
        rain_probs = hourly_raw.get("precipitation_probability") or []
        precips = hourly_raw.get("precipitation") or []
        codes = hourly_raw.get("weather_code") or []

        now_str = current.get("time", "")[:13]
        start_idx = 0
        for idx, t in enumerate(times):
            if str(t)[:13] >= now_str:
                start_idx = idx
                break

        hourly = []
        for idx in range(start_idx, min(len(times), start_idx + 24)):
            code_val = codes[idx] if idx < len(codes) else 0
            desc = describe_wmo(code_val)
            hourly.append(
                {
                    "time": times[idx],
                    "temperature_c": temps[idx] if idx < len(temps) else None,
                    "humidity_pct": hums[idx] if idx < len(hums) else None,
                    "precipitation_probability": rain_probs[idx] if idx < len(rain_probs) else 0,
                    "precipitation_mm": precips[idx] if idx < len(precips) else 0,
                    "weather_code": code_val,
                    "label": desc["label"],
                    "icon": desc["icon"],
                }
            )

        daily_raw = raw.get("daily") or {}
        d_times = daily_raw.get("time") or []
        d_codes = daily_raw.get("weather_code") or []
        d_max = daily_raw.get("temperature_2m_max") or []
        d_min = daily_raw.get("temperature_2m_min") or []
        d_sunrise = daily_raw.get("sunrise") or []
        d_sunset = daily_raw.get("sunset") or []
        d_rain_prob = daily_raw.get("precipitation_probability_max") or []
        d_rain_sum = daily_raw.get("precipitation_sum") or []

        daily = []
        for idx in range(len(d_times)):
            code_val = d_codes[idx] if idx < len(d_codes) else 0
            desc = describe_wmo(code_val)
            daily.append(
                {
                    "date": d_times[idx],
                    "temp_max_c": d_max[idx] if idx < len(d_max) else None,
                    "temp_min_c": d_min[idx] if idx < len(d_min) else None,
                    "sunrise": d_sunrise[idx] if idx < len(d_sunrise) else None,
                    "sunset": d_sunset[idx] if idx < len(d_sunset) else None,
                    "precipitation_probability_max": d_rain_prob[idx] if idx < len(d_rain_prob) else 0,
                    "precipitation_sum_mm": d_rain_sum[idx] if idx < len(d_rain_sum) else 0,
                    "weather_code": code_val,
                    "label": desc["label"],
                    "icon": desc["icon"],
                }
            )

        return {
            "provider": "Open-Meteo",
            "timezone": raw.get("timezone", timezone),
            "current": {
                "time": current.get("time"),
                "temperature_c": current.get("temperature_2m"),
                "apparent_temperature_c": current.get("apparent_temperature"),
                "humidity_pct": current.get("relative_humidity_2m"),
                "precipitation_mm": current.get("precipitation", 0),
                "wind_speed_kmh": current.get("wind_speed_10m"),
                "weather_code": current.get("weather_code"),
                "is_day": bool(current.get("is_day", 1)),
                "label": wmo["label"],
                "icon": wmo["icon"],
            },
            "hourly": hourly,
            "daily": daily,
            "fetched_at": res["fetched_at"],
            "stale": res["stale"],
            "source": res["source"],
        }


class AlAdhanPrayerProvider(PrayerProvider):
    """Prayer times provider backed by the official AlAdhan API v1."""

    def __init__(self, fetcher: CachedFetcher):
        self.fetcher = fetcher

    def get_timings(
        self,
        latitude: float,
        longitude: float,
        method: str = "3",
        school: str = "0",
        timezone: str = "Europe/Berlin",
        date: Optional[datetime.date] = None,
    ) -> Dict[str, Any]:
        if method not in PRAYER_METHODS:
            raise ValueError("Unbekannte Berechnungsmethode")
        if school not in PRAYER_SCHOOLS:
            raise ValueError("Unbekannte Madhhab-Einstellung")
        target_date = date or datetime.date.today()
        date_str = target_date.strftime("%d-%m-%Y")
        lat = round_coord(latitude)
        lon = round_coord(longitude)
        tz_param = f"&timezonestring={urllib.parse.quote(timezone, safe='')}" if timezone else ""
        url = (
            f"https://api.aladhan.com/v1/timings/{date_str}"
            f"?latitude={lat}&longitude={lon}&method={method}&school={school}{tz_param}"
        )
        cache_key = f"prayer:aladhan:{date_str}:{lat}:{lon}:{method}:{school}"
        res = self.fetcher.fetch(cache_key, url, ttl_seconds=3600)
        payload = res["data"].get("data") or {}
        raw_timings = payload.get("timings") or {}

        def clean_time(val: Any) -> str:
            # AlAdhan sometimes appends timezone like "05:42 (CET)"
            return str(val or "").split(" ")[0][:5]

        timings = {
            "Fajr": clean_time(raw_timings.get("Fajr")),
            "Sunrise": clean_time(raw_timings.get("Sunrise")),
            "Dhuhr": clean_time(raw_timings.get("Dhuhr")),
            "Asr": clean_time(raw_timings.get("Asr")),
            "Sunset": clean_time(raw_timings.get("Sunset") or raw_timings.get("Maghrib")),
            "Maghrib": clean_time(raw_timings.get("Maghrib")),
            "Isha": clean_time(raw_timings.get("Isha")),
        }
        meta = payload.get("meta") or {}
        date_info = payload.get("date") or {}
        return {
            "provider": "AlAdhan",
            "date": target_date.isoformat(),
            "gregorian": (date_info.get("gregorian") or {}).get("date", date_str),
            "hijri": (date_info.get("hijri") or {}).get("date", ""),
            "timings": timings,
            "method": {
                "id": method,
                "name": (meta.get("method") or {}).get("name") or PRAYER_METHODS[method],
            },
            "school": {
                "id": school,
                "name": PRAYER_SCHOOLS[school],
            },
            "fetched_at": res["fetched_at"],
            "stale": res["stale"],
            "source": res["source"],
        }


class OpenMeteoGeocodingProvider(GeocodingProvider):
    """City search provider using Open-Meteo Geocoding API."""

    def __init__(self, fetcher: CachedFetcher):
        self.fetcher = fetcher

    def search(self, query: str, count: int = 6) -> List[Dict[str, Any]]:
        clean = str(query or "").strip()
        if len(clean) < 2:
            return []
        q = urllib.parse.quote(clean)
        url = f"https://geocoding-api.open-meteo.com/v1/search?name={q}&count={int(count)}&language=de&format=json"
        cache_key = f"geo:openmeteo:{clean.lower()}:{count}"
        res = self.fetcher.fetch(cache_key, url, ttl_seconds=86400)
        results = res["data"].get("results") or []
        out = []
        for item in results:
            out.append(
                {
                    "name": item.get("name", ""),
                    "admin1": item.get("admin1", ""),
                    "country": item.get("country", ""),
                    "latitude": round(float(item.get("latitude", 0)), 4),
                    "longitude": round(float(item.get("longitude", 0)), 4),
                    "timezone": item.get("timezone", "Europe/Berlin"),
                }
            )
        return out
