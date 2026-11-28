"""Pure, testable home intelligence logic for Zuhause.

Covers:
1. Prayer schedule & next-prayer countdown calculation
2. Feature 1: Intelligent Daily Briefing
3. Feature 2: Smart Climate & Ventilation Assistant (strictly truthful: never fabricates indoor sensor values)
4. Feature 3: Intelligent Home Routines evaluation
5. Feature 4: Ambient Home Intelligence context determination
6. Feature 5: Digital Home Memory status & due-date analysis
"""

from __future__ import annotations

import datetime
import math
from typing import Any, Dict, List, Optional


PRAYER_ORDER = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]


def _parse_hhmm(hhmm: str, base_date: datetime.date) -> Optional[datetime.datetime]:
    if not hhmm or ":" not in hhmm:
        return None
    try:
        parts = hhmm.strip().split(":")
        return datetime.datetime(
            base_date.year, base_date.month, base_date.day, int(parts[0]), int(parts[1])
        )
    except (ValueError, IndexError):
        return None


def _time_in_window(now_time: datetime.time, start_str: str, end_str: str) -> bool:
    try:
        sh, sm = [int(x) for x in start_str.split(":")[:2]]
        eh, em = [int(x) for x in end_str.split(":")[:2]]
    except (ValueError, AttributeError):
        return False
    start_t = datetime.time(sh, sm)
    end_t = datetime.time(eh, em)
    if start_t <= end_t:
        return start_t <= now_time <= end_t
    # Overnight window (e.g., 22:30 - 05:30)
    return now_time >= start_t or now_time <= end_t


def compute_prayer_state(
    prayer_data: Optional[Dict[str, Any]],
    now: Optional[datetime.datetime] = None,
) -> Dict[str, Any]:
    """Determine current prayer, next prayer, and remaining seconds."""
    now = now or datetime.datetime.now()
    if not prayer_data or not prayer_data.get("timings"):
        return {
            "available": False,
            "current": None,
            "next": None,
            "next_time": None,
            "seconds_until_next": None,
            "passed": [],
            "sunrise": None,
            "sunset": None,
        }

    timings = prayer_data["timings"]
    passed: List[str] = []
    next_name: Optional[str] = None
    next_dt: Optional[datetime.datetime] = None
    current_name: Optional[str] = None

    for name in PRAYER_ORDER:
        dt = _parse_hhmm(timings.get(name, ""), now.date())
        if not dt:
            continue
        if dt <= now:
            passed.append(name)
            current_name = name
        elif next_name is None:
            next_name = name
            next_dt = dt

    if next_name is None:
        # All prayers for today have passed -> next is tomorrow's Fajr
        fajr_tomorrow = _parse_hhmm(timings.get("Fajr", ""), now.date() + datetime.timedelta(days=1))
        next_name = "Fajr"
        next_dt = fajr_tomorrow

    seconds_until = max(0, int((next_dt - now).total_seconds())) if next_dt else None
    return {
        "available": True,
        "current": current_name,
        "next": next_name,
        "next_time": timings.get(next_name),
        "seconds_until_next": seconds_until,
        "passed": passed,
        "sunrise": timings.get("Sunrise"),
        "sunset": timings.get("Sunset") or timings.get("Maghrib"),
    }


def enrich_memories(
    memories: List[Dict[str, Any]],
    today: Optional[datetime.date] = None,
) -> List[Dict[str, Any]]:
    """Compute urgency status and days remaining for each Digital Home Memory item."""
    today = today or datetime.date.today()
    enriched: List[Dict[str, Any]] = []
    for item in memories:
        entry = dict(item)
        target_str = entry.get("expiry_date") or entry.get("next_due_at")
        days_until: Optional[int] = None
        status = "ok"
        if target_str:
            try:
                target_date = datetime.date.fromisoformat(str(target_str)[:10])
                days_until = (target_date - today).days
                if days_until < 0:
                    status = "overdue"
                elif days_until == 0:
                    status = "due_today"
                elif days_until <= 7:
                    status = "due_soon"
            except ValueError:
                days_until = None
        entry["days_until"] = days_until
        entry["status"] = status
        enriched.append(entry)

    priority = {"overdue": 0, "due_today": 1, "due_soon": 2, "ok": 3}
    enriched.sort(
        key=lambda m: (
            priority.get(m["status"], 4),
            m["days_until"] if m["days_until"] is not None else 99999,
            m.get("title", "").lower(),
        )
    )
    return enriched


def _absolute_humidity_g_m3(temp_c: float, rh_pct: float) -> float:
    """Calculate absolute humidity in g/m^3 via Magnus approximation."""
    svp = 6.112 * math.exp((17.67 * temp_c) / (temp_c + 243.5))
    return round((svp * rh_pct * 2.1674) / (273.15 + temp_c), 2)


def _dew_point_c(temp_c: float, rh_pct: float) -> float:
    """Calculate dew point in °C."""
    rh = max(1.0, min(100.0, rh_pct))
    gamma = math.log(rh / 100.0) + (17.67 * temp_c) / (243.5 + temp_c)
    return round((243.5 * gamma) / (17.67 - gamma), 1)


def analyze_climate(
    weather: Optional[Dict[str, Any]],
    sensors: List[Dict[str, Any]],
    now: Optional[datetime.datetime] = None,
) -> Dict[str, Any]:
    """Feature 2: Smart Climate & Ventilation Assistant.

    Strictly uses real outdoor weather data and optional real indoor sensors.
    NEVER fabricates indoor values when no recent sensor data exists.
    """
    now = now or datetime.datetime.now()
    if not weather or not weather.get("current"):
        return {
            "available": False,
            "has_indoor_sensors": False,
            "status": "unknown",
            "headline": "Klimadaten werden geladen",
            "recommendation": "Sobald aktuelle Wetterdaten vorliegen, erstellt der Assistent konkrete Lüftungsempfehlungen.",
            "outdoor": None,
            "indoor_sensors": [],
            "best_window": None,
            "alerts": [],
        }

    cur = weather["current"]
    out_temp = cur.get("temperature_c")
    out_rh = cur.get("humidity_pct")
    out_precip = cur.get("precipitation_mm") or 0
    hourly = weather.get("hourly") or []

    out_abs = (
        _absolute_humidity_g_m3(float(out_temp), float(out_rh))
        if out_temp is not None and out_rh is not None
        else None
    )
    out_dew = (
        _dew_point_c(float(out_temp), float(out_rh))
        if out_temp is not None and out_rh is not None
        else None
    )

    # Filter real indoor sensors (check freshness <= 6h)
    valid_sensors: List[Dict[str, Any]] = []
    for s in sensors:
        if s.get("temperature_c") is None and s.get("humidity_pct") is None:
            continue
        is_fresh = True
        if s.get("updated_at"):
            try:
                ts = datetime.datetime.fromisoformat(s["updated_at"].replace("Z", "+00:00"))
                age_h = (datetime.datetime.now(datetime.timezone.utc) - ts).total_seconds() / 3600.0
                is_fresh = age_h <= 6.0
            except ValueError:
                is_fresh = True
        s_copy = dict(s)
        s_copy["fresh"] = is_fresh
        if s.get("temperature_c") is not None and s.get("humidity_pct") is not None:
            s_copy["absolute_humidity_g_m3"] = _absolute_humidity_g_m3(
                float(s["temperature_c"]), float(s["humidity_pct"])
            )
            s_copy["dew_point_c"] = _dew_point_c(float(s["temperature_c"]), float(s["humidity_pct"]))
        valid_sensors.append(s_copy)

    fresh_sensors = [s for s in valid_sensors if s["fresh"]]
    has_indoor = len(fresh_sensors) > 0

    # Find best ventilation window in next 12 hours based on outdoor dryness & mild temp & low rain
    next_12h = hourly[:12]
    best_window: Optional[Dict[str, Any]] = None
    best_score = -999.0
    for h in next_12h:
        t = h.get("temperature_c")
        rh = h.get("humidity_pct")
        rp = h.get("precipitation_probability") or 0
        if t is None or rh is None:
            continue
        # Prefer low rain, moderate temp (10-22C), lower absolute humidity
        abs_h = _absolute_humidity_g_m3(float(t), float(rh))
        score = 100.0 - rp * 0.9 - abs(float(t) - 16.0) * 1.8 - abs_h * 2.2
        if score > best_score:
            best_score = score
            best_window = {
                "time": str(h.get("time", ""))[11:16],
                "temperature_c": t,
                "humidity_pct": rh,
                "precipitation_probability": rp,
            }

    alerts: List[str] = []
    status = "good"
    headline = "Jetzt ist ein guter Zeitpunkt zum Lüften."
    reasons: List[str] = []

    rain_now = out_precip > 0.2 or (next_12h and (next_12h[0].get("precipitation_probability") or 0) >= 70)
    afternoon_hot = any((h.get("temperature_c") or 0) >= 27.0 for h in next_12h)
    high_out_rh = out_rh is not None and float(out_rh) >= 82.0

    if rain_now:
        status = "caution"
        headline = "Fenster lieber geschlossen halten – Niederschlag aktiv."
        alerts.append("Aktuell Regen oder hohe Niederschlagsgefahr.")
    elif out_temp is not None and float(out_temp) >= 27.0:
        status = "caution"
        headline = "Hitze draußen – Räume beschatten und später lüften."
        alerts.append("Hohe Außentemperatur: Rollläden oder Vorhänge zur Beschattung nutzen.")
    elif high_out_rh and not has_indoor:
        status = "moderate"
        headline = "Nur kurz stoßlüften – hohe Außenluftfeuchtigkeit."
        alerts.append(f"Außenluftfeuchtigkeit liegt bei {round(float(out_rh))} %.")
    else:
        if afternoon_hot and out_temp is not None and float(out_temp) < 23.0:
            reasons.append("Die Außenbedingungen sind aktuell deutlich kühler als am Nachmittag.")
        elif out_temp is not None and float(out_temp) < 5.0:
            reasons.append("Bei kühler Außenluft reichen 5 Minuten intensives Stoßlüften.")
        else:
            reasons.append("Außenluft eignet sich gut für einen frischen Luftaustausch.")

    # Integrate REAL indoor sensors when present
    if has_indoor:
        primary = fresh_sensors[0]
        in_t = primary.get("temperature_c")
        in_rh = primary.get("humidity_pct")
        in_abs = primary.get("absolute_humidity_g_m3")
        room_label = primary.get("room") or primary.get("name")

        if in_rh is not None and float(in_rh) >= 65.0:
            alerts.append(
                f"Erhöhte Luftfeuchtigkeit in {room_label} ({round(float(in_rh))} %) – Kondensations- und Schimmelrisiko prüfen."
            )
            if in_abs is not None and out_abs is not None and out_abs < in_abs - 0.8 and not rain_now:
                status = "recommended"
                headline = f"Jetzt lüften – Luft in {room_label} lässt sich gut entfeuchten."
                reasons.append(
                    f"Außenluft ist absolut trockener ({out_abs} g/m³ vs. {in_abs} g/m³ innen)."
                )
            elif in_abs is not None and out_abs is not None and out_abs >= in_abs:
                status = "caution"
                headline = f"Lüften entfeuchtet {room_label} derzeit nicht."
                reasons.append(
                    f"Außenluft enthält mindestens so viel Feuchte ({out_abs} g/m³) wie innen ({in_abs} g/m³)."
                )
        elif in_rh is not None and float(in_rh) < 35.0:
            alerts.append(f"Trockene Raumluft in {room_label} ({round(float(in_rh))} %) – nur kurz lüften.")
        elif in_t is not None and out_temp is not None and float(in_t) >= 24.5 and float(out_temp) < float(in_t) - 2.0:
            status = "recommended"
            headline = f"Ideal zum Kühlen von {room_label}."
            reasons.append(f"Draußen ({round(float(out_temp))} °C) ist es spürbar kühler als innen ({round(float(in_t))} °C).")
    else:
        reasons.append(
            "Kein Innensensor verbunden – Empfehlung basiert ausschließlich auf realen Außendaten."
        )

    if best_window and status == "caution":
        reasons.append(
            f"Günstigeres Lüftungsfenster voraussichtlich um {best_window['time']} Uhr ({round(float(best_window['temperature_c']))} °C)."
        )

    return {
        "available": True,
        "has_indoor_sensors": has_indoor,
        "status": status,
        "headline": headline,
        "recommendation": " ".join(reasons),
        "outdoor": {
            "temperature_c": out_temp,
            "humidity_pct": out_rh,
            "absolute_humidity_g_m3": out_abs,
            "dew_point_c": out_dew,
            "precipitation_mm": out_precip,
        },
        "indoor_sensors": valid_sensors,
        "best_window": best_window,
        "alerts": alerts,
    }


def build_daily_briefing(
    weather: Optional[Dict[str, Any]],
    prayer_data: Optional[Dict[str, Any]],
    items: List[Dict[str, Any]],
    memories: List[Dict[str, Any]],
    location_name: str = "Zuhause",
    now: Optional[datetime.datetime] = None,
) -> Dict[str, Any]:
    """Feature 1: Intelligent Daily Briefing."""
    now = now or datetime.datetime.now()
    hour = now.hour
    if hour < 11:
        salutation = "Guten Morgen!"
    elif hour < 18:
        salutation = "Guten Tag!"
    else:
        salutation = "Guten Abend!"

    sentences: List[str] = [salutation]
    highlights: List[Dict[str, str]] = []

    # Weather summary
    sunrise_str = None
    sunset_str = None
    if weather and weather.get("current"):
        cur = weather["current"]
        daily0 = (weather.get("daily") or [{}])[0]
        t_now = cur.get("temperature_c")
        t_max = daily0.get("temp_max_c")
        t_min = daily0.get("temp_min_c")
        if daily0.get("sunrise"):
            sunrise_str = str(daily0["sunrise"])[11:16]
        if daily0.get("sunset"):
            sunset_str = str(daily0["sunset"])[11:16]

        if t_max is not None and t_now is not None:
            sentences.append(
                f"Aktuell sind es {round(float(t_now))} °C in {location_name}, heute werden bis zu {round(float(t_max))} °C erwartet ({cur.get('label', 'Wechselhaft')})."
            )
            highlights.append(
                {
                    "label": "Wetter heute",
                    "value": f"{round(float(t_min)) if t_min is not None else '–'}° / {round(float(t_max))} °C · {cur.get('label', '')}",
                }
            )

        # Check afternoon/upcoming rain
        rain_hours = [
            h
            for h in (weather.get("hourly") or [])[:12]
            if (h.get("precipitation_probability") or 0) >= 55
        ]
        if rain_hours:
            first_rain = str(rain_hours[0].get("time", ""))[11:16]
            sentences.append(f"Ab etwa {first_rain} Uhr wird Regen erwartet.")
            highlights.append({"label": "Niederschlag", "value": f"Regen ab ca. {first_rain} Uhr"})

    # Prayer summary
    pstate = compute_prayer_state(prayer_data, now)
    if pstate["available"]:
        sunrise_str = pstate.get("sunrise") or sunrise_str
        sunset_str = pstate.get("sunset") or sunset_str
        if "Fajr" in pstate["passed"] and hour < 12:
            sentences.append("Fajr ist bereits vorbei.")
        if pstate["next"] and pstate["next_time"]:
            sentences.append(
                f"Das nächste Gebet ist {pstate['next']} um {pstate['next_time']} Uhr."
            )
            highlights.append(
                {"label": "Nächstes Gebet", "value": f"{pstate['next']} · {pstate['next_time']} Uhr"}
            )

    if sunrise_str and sunset_str:
        highlights.append({"label": "Sonne", "value": f"Auf {sunrise_str} · Unter {sunset_str}"})

    # Upcoming events today
    today_prefix = now.date().isoformat()
    today_events = [
        i for i in items if i.get("kind") == "event" and str(i.get("detail", "")).startswith(today_prefix)
    ]
    open_tasks = [i for i in items if i.get("kind") == "task" and not i.get("done")]
    if today_events:
        first_ev = today_events[0]
        ev_time = str(first_ev.get("detail", ""))[11:16]
        sentences.append(
            f"Heute stehen {len(today_events)} Termin(e) an – zunächst „{first_ev['text']}“"
            + (f" um {ev_time} Uhr." if ev_time else ".")
        )
        highlights.append({"label": "Termine heute", "value": f"{len(today_events)} geplant"})

    if open_tasks:
        highlights.append({"label": "Offene Aufgaben", "value": f"{len(open_tasks)} im Haushalt"})

    # Due Digital Home Memory items
    enriched_mem = enrich_memories(memories, now.date())
    urgent_mem = [m for m in enriched_mem if m["status"] in ("overdue", "due_today", "due_soon")]
    if urgent_mem:
        top = urgent_mem[0]
        sentences.append(f"Haushalts-Erinnerung: „{top['title']}“ steht an.")
        highlights.append({"label": "Home Memory", "value": f"{len(urgent_mem)} fällig / bald fällig"})

    return {
        "generated_at": now.replace(microsecond=0).isoformat(),
        "salutation": salutation,
        "summary": " ".join(sentences),
        "highlights": highlights[:6],
        "sunrise": sunrise_str,
        "sunset": sunset_str,
        "today_events_count": len(today_events),
        "urgent_memories_count": len(urgent_mem),
    }


def evaluate_routines(
    routines: List[Dict[str, Any]],
    weather: Optional[Dict[str, Any]],
    prayer_data: Optional[Dict[str, Any]],
    now: Optional[datetime.datetime] = None,
) -> List[Dict[str, Any]]:
    """Feature 3: Evaluate active routines against time, weather, sunrise/sunset, and prayers."""
    now = now or datetime.datetime.now()
    pstate = compute_prayer_state(prayer_data, now)
    active: List[Dict[str, Any]] = []

    for r in routines:
        if not r.get("enabled"):
            continue
        t_type = r.get("trigger_type")
        cfg = r.get("trigger_config") or {}
        action_cfg = r.get("action_config") or {}
        matched = False
        reason = ""

        if t_type == "time":
            start_s = str(cfg.get("start", "07:00"))
            end_s = str(cfg.get("end", "09:00"))
            if _time_in_window(now.time(), start_s, end_s):
                matched = True
                reason = f"Zeitfenster {start_s}–{end_s} aktiv"

        elif t_type == "prayer_before" and pstate["available"] and pstate["seconds_until_next"] is not None:
            lead_min = int(cfg.get("minutes", 10))
            if 0 <= pstate["seconds_until_next"] <= lead_min * 60:
                mins_left = max(1, math.ceil(pstate["seconds_until_next"] / 60))
                matched = True
                reason = f"{pstate['next']} in {mins_left} Min. ({pstate['next_time']} Uhr)"

        elif t_type == "sunset":
            sunset_str = pstate.get("sunset")
            if not sunset_str and weather and weather.get("daily"):
                s = weather["daily"][0].get("sunset")
                sunset_str = str(s)[11:16] if s else None
            sunset_dt = _parse_hhmm(sunset_str or "", now.date())
            if sunset_dt:
                offset = int(cfg.get("offset_minutes", 0))
                trigger_dt = sunset_dt + datetime.timedelta(minutes=offset)
                if trigger_dt <= now <= datetime.datetime(now.year, now.month, now.day, 22, 30):
                    matched = True
                    reason = f"Sonnenuntergang erreicht ({sunset_str} Uhr)"

        elif t_type == "sunrise":
            sunrise_str = pstate.get("sunrise")
            if not sunrise_str and weather and weather.get("daily"):
                s = weather["daily"][0].get("sunrise")
                sunrise_str = str(s)[11:16] if s else None
            sunrise_dt = _parse_hhmm(sunrise_str or "", now.date())
            if sunrise_dt:
                if sunrise_dt <= now <= sunrise_dt + datetime.timedelta(hours=2):
                    matched = True
                    reason = f"Sonnenaufgang ({sunrise_str} Uhr)"

        elif t_type == "weather_rain" and weather and weather.get("hourly"):
            threshold = int(cfg.get("threshold_percent", 60))
            horizon = max(1, min(24, int(cfg.get("horizon_hours", 3))))
            upcoming = weather["hourly"][:horizon]
            max_prob = max((int(h.get("precipitation_probability") or 0) for h in upcoming), default=0)
            if max_prob >= threshold:
                matched = True
                reason = f"Regenwahrscheinlichkeit {max_prob} % in den nächsten {horizon} Std."

        elif t_type == "weather_temp" and weather and weather.get("current"):
            cur_t = weather["current"].get("temperature_c")
            if cur_t is not None:
                op = cfg.get("operator", "gte")
                val = float(cfg.get("value_c", 28))
                if (op == "gte" and float(cur_t) >= val) or (op == "lte" and float(cur_t) <= val):
                    matched = True
                    reason = f"Außentemperatur aktuell {round(float(cur_t))} °C"

        if matched:
            active.append(
                {
                    "id": r.get("id"),
                    "name": r.get("name"),
                    "trigger_type": t_type,
                    "action_type": r.get("action_type"),
                    "action_config": action_cfg,
                    "reason": reason,
                    "message": action_cfg.get("message") or reason,
                }
            )

    return active


def determine_ambient_context(
    settings: Dict[str, Any],
    active_routines: List[Dict[str, Any]],
    prayer_state: Dict[str, Any],
    weather: Optional[Dict[str, Any]],
    now: Optional[datetime.datetime] = None,
) -> Dict[str, Any]:
    """Feature 4: Ambient Home Intelligence context selector."""
    now = now or datetime.datetime.now()
    appearance = settings.get("appearance") or {}
    override = appearance.get("ambient_override", "auto")
    auto_enabled = bool(appearance.get("ambient_auto", True))

    mode = "day"
    label = "Tages-Cockpit"
    subtitle = "Alle wichtigen Informationen auf einen Blick."
    suggested_dim = 0

    if not auto_enabled and override != "auto":
        mode = override
    else:
        night_start = str(appearance.get("night_start", "22:30"))
        night_end = str(appearance.get("night_end", "05:30"))

        sunset_dt = _parse_hhmm(prayer_state.get("sunset") or "", now.date())
        if not sunset_dt and weather and weather.get("daily"):
            s = weather["daily"][0].get("sunset")
            sunset_dt = _parse_hhmm(str(s)[11:16] if s else "", now.date())

        routine_modes = [
            r["action_config"].get("mode")
            for r in active_routines
            if r.get("action_type") == "ambient_mode"
        ]

        if "night" in routine_modes or _time_in_window(now.time(), night_start, night_end):
            mode = "night"
        elif 5 <= now.hour < 11:
            mode = "morning"
        elif "evening" in routine_modes or (sunset_dt and now >= sunset_dt) or now.hour >= 19:
            mode = "evening"
        else:
            mode = "day"

    # Check if an immediate contextual alert should be surfaced (without overriding night sleep unless user wakes it)
    urgent_banners: List[Dict[str, str]] = []
    for r in active_routines:
        if r.get("action_type") == "notify":
            urgent_banners.append({"title": r["name"], "detail": r["message"], "kind": r["trigger_type"]})

    if mode == "morning":
        label = "Morgen-Modus"
        subtitle = "Startklar mit Tagesbriefing, Wetterverlauf und Gebetszeiten."
        suggested_dim = 0
    elif mode == "evening":
        label = "Abend-Modus"
        subtitle = "Ruhigere Darstellung für den Ausklang des Tages."
        suggested_dim = 18
    elif mode == "night":
        label = "Nacht-Ambient"
        subtitle = "Stark reduziert für maximale Ruhe und geringe Blendung."
        suggested_dim = 45

    return {
        "mode": mode,
        "label": label,
        "subtitle": subtitle,
        "auto": auto_enabled and override == "auto",
        "suggested_dim": suggested_dim,
        "alerts": urgent_banners,
    }
