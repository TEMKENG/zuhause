"""SQLite storage layer for Zuhause.

Preserves the existing ``items`` table for full backward compatibility and adds
tables for settings, Digital Home Memory, routines, optional real climate
sensors, resident profiles, and persistent offline API cache.
"""

from __future__ import annotations

import contextlib
import datetime
import json
import pathlib
import sqlite3
from typing import Any, Dict, Iterator, List, Optional
from backend import waste


DEFAULT_SETTINGS: Dict[str, Any] = {
    "location": {
        "name": "Gaimersheim",
        "country": "Deutschland",
        "latitude": 48.8075,
        "longitude": 11.3672,
        "timezone": "Europe/Berlin",
        "source": "default",
        "configured": False,
    },
    "prayer": {
        "method": "3",
        "school": "0",
        "notifications": True,
        "lead_minutes": 10,
        "sound": False,
    },
    "spacedesk": {
        "host": "",
        "port": 28252,
        "mode": "android_app",
        "auto_reconnect": True,
        "paired_at": None,
    },
    "network": {
        "lan_only": True,
    },
    # Privacy controls for the rest screen, which guests can see from afar.
    "rest_screen": {
        "show_prayer": True,
        "show_event": True,
        "show_event_title": True,
        "show_event_location": True,
    },
    "appearance": {
        "theme": "dark",
        "ambient_auto": True,
        "ambient_override": "auto",
        "night_start": "22:30",
        "night_end": "05:30",
        "rest_timeout_minutes": 5,
        "dim_level": 0,
        "widget_order": [
            "briefing",
            "prayers",
            "weather",
            "climate",
            "spacedesk",
            "events",
            "memory",
            "notes",
        ],
        "hidden_widgets": [],
    },
}

DEFAULT_ROUTINES: List[Dict[str, Any]] = [
    {
        "name": "Morgen-Briefing",
        "description": "Hebt morgens automatisch das intelligente Tagesbriefing hervor.",
        "trigger_type": "time",
        "trigger_config": {"start": "06:00", "end": "10:30"},
        "action_type": "show_briefing",
        "action_config": {"message": "Guten Morgen - dein Tagesbriefing ist bereit."},
        "enabled": 1,
    },
    {
        "name": "Gebets-Erinnerung",
        "description": "Blendet kurz vor jedem Gebet einen dezenten Hinweis ein.",
        "trigger_type": "prayer_before",
        "trigger_config": {"minutes": 10},
        "action_type": "notify",
        "action_config": {"tone": "gentle"},
        "enabled": 1,
    },
    {
        "name": "Abendmodus bei Sonnenuntergang",
        "description": "Wechselt ab Sonnenuntergang in eine ruhigere Abenddarstellung.",
        "trigger_type": "sunset",
        "trigger_config": {"offset_minutes": 0},
        "action_type": "ambient_mode",
        "action_config": {"mode": "evening"},
        "enabled": 1,
    },
    {
        "name": "Regenhinweis",
        "description": "Warnt rechtzeitig bei hoher Regenwahrscheinlichkeit in den nächsten Stunden.",
        "trigger_type": "weather_rain",
        "trigger_config": {"threshold_percent": 60, "horizon_hours": 3},
        "action_type": "notify",
        "action_config": {"message": "Regen angekündigt - Fenster prüfen oder Schirm einplanen."},
        "enabled": 1,
    },
    {
        "name": "Nacht-Ruhemodus",
        "description": "Aktiviert nachts automatisch den gedimmten Ambient-Modus.",
        "trigger_type": "time",
        "trigger_config": {"start": "22:30", "end": "05:30"},
        "action_type": "ambient_mode",
        "action_config": {"mode": "night"},
        "enabled": 1,
    },
]


def utc_now_iso() -> str:
    return datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat()


def local_today_iso() -> str:
    return datetime.date.today().isoformat()


def normalize_event_start(value: str) -> str:
    """Validate an event start: ``YYYY-MM-DD`` (all-day) or ``YYYY-MM-DDTHH:MM``.

    The value is a wall-clock time in the household's configured time zone.
    """
    raw = str(value or "").strip()
    try:
        if len(raw) == 10:
            return datetime.date.fromisoformat(raw).isoformat()
        parsed = datetime.datetime.strptime(raw[:16], "%Y-%m-%dT%H:%M")
        return parsed.strftime("%Y-%m-%dT%H:%M")
    except ValueError:
        raise ValueError("Termin benötigt ein Datum (JJJJ-MM-TT) und optional eine Uhrzeit") from None


def deep_merge(base: Dict[str, Any], override: Dict[str, Any]) -> Dict[str, Any]:
    result = dict(base)
    for k, v in override.items():
        if isinstance(v, dict) and isinstance(result.get(k), dict):
            result[k] = deep_merge(result[k], v)
        else:
            result[k] = v
    return result


class Storage:
    """Thread-safe SQLite data access wrapper."""

    def __init__(self, db_path: pathlib.Path | str):
        self.db_path = pathlib.Path(db_path)
        self._init_schema()

    @contextlib.contextmanager
    def connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        try:
            conn.execute("PRAGMA foreign_keys = ON")
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def _init_schema(self) -> None:
        with self.connect() as db:
            db.execute("CREATE TABLE IF NOT EXISTS item_requests(request_id TEXT PRIMARY KEY, item_id INTEGER NOT NULL)")
            db.execute("CREATE TABLE IF NOT EXISTS waste_calendar(id INTEGER PRIMARY KEY, payload TEXT NOT NULL)")
            db.execute(
                """
                CREATE TABLE IF NOT EXISTS items(
                    id INTEGER PRIMARY KEY,
                    kind TEXT,
                    text TEXT,
                    detail TEXT,
                    done INTEGER DEFAULT 0
                )
                """
            )
            db.execute(
                """
                CREATE TABLE IF NOT EXISTS settings(
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )
            db.execute(
                """
                CREATE TABLE IF NOT EXISTS routines(
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    description TEXT DEFAULT '',
                    trigger_type TEXT NOT NULL,
                    trigger_config TEXT NOT NULL DEFAULT '{}',
                    action_type TEXT NOT NULL,
                    action_config TEXT NOT NULL DEFAULT '{}',
                    enabled INTEGER NOT NULL DEFAULT 1,
                    created_at TEXT NOT NULL
                )
                """
            )
            db.execute(
                """
                CREATE TABLE IF NOT EXISTS memories(
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    category TEXT NOT NULL DEFAULT 'Haushalt',
                    interval_days INTEGER,
                    last_done_at TEXT,
                    next_due_at TEXT,
                    expiry_date TEXT,
                    notes TEXT DEFAULT '',
                    active INTEGER NOT NULL DEFAULT 1,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )
            db.execute(
                """
                CREATE TABLE IF NOT EXISTS memory_history(
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    memory_id INTEGER NOT NULL,
                    completed_at TEXT NOT NULL,
                    note TEXT DEFAULT '',
                    FOREIGN KEY(memory_id) REFERENCES memories(id) ON DELETE CASCADE
                )
                """
            )
            db.execute(
                """
                CREATE TABLE IF NOT EXISTS sensors(
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    room TEXT NOT NULL DEFAULT 'Wohnbereich',
                    source TEXT NOT NULL DEFAULT 'manual',
                    temperature_c REAL,
                    humidity_pct REAL,
                    updated_at TEXT
                )
                """
            )
            db.execute(
                """
                CREATE TABLE IF NOT EXISTS api_cache(
                    cache_key TEXT PRIMARY KEY,
                    payload TEXT NOT NULL,
                    fetched_at REAL NOT NULL
                )
                """
            )
            db.execute(
                """
                CREATE TABLE IF NOT EXISTS residents(
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    samples TEXT NOT NULL
                )
                """
            )
            # Additive migration: events may carry an optional place.
            item_columns = {row[1] for row in db.execute("PRAGMA table_info(items)").fetchall()}
            if "location" not in item_columns:
                db.execute("ALTER TABLE items ADD COLUMN location TEXT NOT NULL DEFAULT ''")
            # Seed default routines once if table is empty.
            count = db.execute("SELECT COUNT(*) FROM routines").fetchone()[0]
            if count == 0:
                now = utc_now_iso()
                for r in DEFAULT_ROUTINES:
                    db.execute(
                        """
                        INSERT INTO routines(name, description, trigger_type, trigger_config, action_type, action_config, enabled, created_at)
                        VALUES(?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            r["name"],
                            r["description"],
                            r["trigger_type"],
                            json.dumps(r["trigger_config"], ensure_ascii=False),
                            r["action_type"],
                            json.dumps(r["action_config"], ensure_ascii=False),
                            r["enabled"],
                            now,
                        ),
                    )

    # --- Legacy & Family Items ---
    def list_items(self) -> List[Dict[str, Any]]:
        with self.connect() as db:
            rows = db.execute("SELECT * FROM items ORDER BY done, detail, id DESC").fetchall()
            return [dict(r) for r in rows]

    def add_item(self, kind: str, text: str, detail: str = "", location: str = "",
                 request_id: str = "") -> int:
        if kind not in ("shop", "task", "event", "note"):
            raise ValueError("Ungültige Kategorie")
        clean_text = str(text).strip()[:500]
        if not clean_text:
            raise ValueError("Text darf nicht leer sein")
        clean_detail = str(detail or "").strip()[:100]
        clean_location = ""
        if kind == "event":
            clean_detail = normalize_event_start(clean_detail)
            clean_location = str(location or "").strip()[:120]
        with self.connect() as db:
            if request_id:
                if len(request_id) != 32 or any(c not in "0123456789abcdef" for c in request_id):
                    raise ValueError("Ungültige Anfrage-ID")
                db.execute("BEGIN IMMEDIATE")
                previous = db.execute("SELECT item_id FROM item_requests WHERE request_id=?", (request_id,)).fetchone()
                if previous:
                    return previous[0]
            cur = db.execute(
                "INSERT INTO items(kind, text, detail, location) VALUES(?, ?, ?, ?)",
                (kind, clean_text, clean_detail, clean_location),
            )
            if request_id:
                db.execute("INSERT INTO item_requests VALUES (?, ?)", (request_id, cur.lastrowid))
            return int(cur.lastrowid)

    def toggle_item(self, item_id: int) -> None:
        with self.connect() as db:
            db.execute("UPDATE items SET done = 1 - done WHERE id = ?", (int(item_id),))

    def delete_item(self, item_id: int) -> None:
        with self.connect() as db:
            db.execute("DELETE FROM items WHERE id = ?", (int(item_id),))

    # --- Settings ---
    def get_settings(self) -> Dict[str, Any]:
        with self.connect() as db:
            rows = db.execute("SELECT key, value FROM settings").fetchall()
        stored: Dict[str, Any] = {}
        for row in rows:
            try:
                stored[row["key"]] = json.loads(row["value"])
            except json.JSONDecodeError:
                continue
        return deep_merge(DEFAULT_SETTINGS, stored)

    def update_settings(self, patch: Dict[str, Any]) -> Dict[str, Any]:
        if not isinstance(patch, dict):
            raise ValueError("Einstellungen müssen ein Objekt sein")
        current = self.get_settings()
        merged = deep_merge(current, patch)
        # Rest-screen privacy switches are strictly boolean and limited to known keys.
        merged["rest_screen"] = {
            key: bool(merged.get("rest_screen", {}).get(key, default))
            for key, default in DEFAULT_SETTINGS["rest_screen"].items()
        }
        now = utc_now_iso()
        with self.connect() as db:
            for key in DEFAULT_SETTINGS.keys():
                if key in merged:
                    db.execute(
                        """
                        INSERT INTO settings(key, value, updated_at)
                        VALUES(?, ?, ?)
                        ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at
                        """,
                        (key, json.dumps(merged[key], ensure_ascii=False), now),
                    )
        return merged

    # --- Persistent Cache ---
    def get_cache(self, cache_key: str) -> Optional[Dict[str, Any]]:
        with self.connect() as db:
            row = db.execute(
                "SELECT payload, fetched_at FROM api_cache WHERE cache_key = ?",
                (cache_key,),
            ).fetchone()
        if not row:
            return None
        try:
            return {"data": json.loads(row["payload"]), "fetched_at": float(row["fetched_at"])}
        except (json.JSONDecodeError, ValueError):
            return None

    def set_cache(self, cache_key: str, data: Any, fetched_at: float) -> None:
        with self.connect() as db:
            db.execute(
                """
                INSERT INTO api_cache(cache_key, payload, fetched_at)
                VALUES(?, ?, ?)
                ON CONFLICT(cache_key) DO UPDATE SET payload=excluded.payload, fetched_at=excluded.fetched_at
                """,
                (cache_key, json.dumps(data, ensure_ascii=False), float(fetched_at)),
            )

    # --- Routines ---
    def list_routines(self) -> List[Dict[str, Any]]:
        with self.connect() as db:
            rows = db.execute("SELECT * FROM routines ORDER BY id ASC").fetchall()
        result: List[Dict[str, Any]] = []
        for row in rows:
            item = dict(row)
            item["enabled"] = bool(item["enabled"])
            item["trigger_config"] = json.loads(item["trigger_config"] or "{}")
            item["action_config"] = json.loads(item["action_config"] or "{}")
            result.append(item)
        return result

    def save_routine(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        valid_triggers = {"time", "prayer_before", "sunset", "sunrise", "weather_rain", "weather_temp"}
        valid_actions = {"show_briefing", "notify", "ambient_mode", "theme_dark", "dim_screen"}
        name = str(payload.get("name", "")).strip()[:120]
        trigger_type = str(payload.get("trigger_type", "")).strip()
        action_type = str(payload.get("action_type", "")).strip()
        if not name or trigger_type not in valid_triggers or action_type not in valid_actions:
            raise ValueError("Ungültige Routine-Konfiguration")
        description = str(payload.get("description", "")).strip()[:300]
        trigger_config = payload.get("trigger_config") or {}
        action_config = payload.get("action_config") or {}
        enabled = 1 if payload.get("enabled", True) else 0
        now = utc_now_iso()
        routine_id = payload.get("id")
        with self.connect() as db:
            if routine_id is not None:
                db.execute(
                    """
                    UPDATE routines
                    SET name=?, description=?, trigger_type=?, trigger_config=?, action_type=?, action_config=?, enabled=?
                    WHERE id=?
                    """,
                    (
                        name,
                        description,
                        trigger_type,
                        json.dumps(trigger_config, ensure_ascii=False),
                        action_type,
                        json.dumps(action_config, ensure_ascii=False),
                        enabled,
                        int(routine_id),
                    ),
                )
                rid = int(routine_id)
            else:
                cur = db.execute(
                    """
                    INSERT INTO routines(name, description, trigger_type, trigger_config, action_type, action_config, enabled, created_at)
                    VALUES(?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        name,
                        description,
                        trigger_type,
                        json.dumps(trigger_config, ensure_ascii=False),
                        action_type,
                        json.dumps(action_config, ensure_ascii=False),
                        enabled,
                        now,
                    ),
                )
                rid = int(cur.lastrowid)
        return next(r for r in self.list_routines() if r["id"] == rid)

    def toggle_routine(self, routine_id: int) -> None:
        with self.connect() as db:
            db.execute("UPDATE routines SET enabled = 1 - enabled WHERE id = ?", (int(routine_id),))

    def delete_routine(self, routine_id: int) -> None:
        with self.connect() as db:
            db.execute("DELETE FROM routines WHERE id = ?", (int(routine_id),))

    # --- Digital Home Memory ---
    def list_memories(self) -> List[Dict[str, Any]]:
        with self.connect() as db:
            rows = db.execute("SELECT * FROM memories WHERE active = 1 ORDER BY id DESC").fetchall()
            hist_rows = db.execute(
                "SELECT * FROM memory_history ORDER BY completed_at DESC, id DESC"
            ).fetchall()
        history_by_id: Dict[int, List[Dict[str, Any]]] = {}
        for h in hist_rows:
            history_by_id.setdefault(h["memory_id"], []).append(dict(h))
        out: List[Dict[str, Any]] = []
        for row in rows:
            item = dict(row)
            item["history"] = history_by_id.get(item["id"], [])[:20]
            out.append(item)
        return out

    def save_memory(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        title = str(payload.get("title", "")).strip()[:200]
        if not title:
            raise ValueError("Titel darf nicht leer sein")
        category = str(payload.get("category", "Haushalt")).strip()[:60] or "Haushalt"
        interval_raw = payload.get("interval_days")
        interval_days: Optional[int] = None
        if interval_raw not in (None, "", 0, "0"):
            interval_days = max(1, min(3650, int(interval_raw)))
        last_done_at = str(payload.get("last_done_at") or "").strip()[:32] or None
        next_due_at = str(payload.get("next_due_at") or "").strip()[:32] or None
        expiry_date = str(payload.get("expiry_date") or "").strip()[:32] or None
        notes = str(payload.get("notes") or "").strip()[:500]
        if not next_due_at and interval_days:
            base = datetime.date.fromisoformat(last_done_at[:10]) if last_done_at else datetime.date.today()
            next_due_at = (base + datetime.timedelta(days=interval_days)).isoformat()
        now = utc_now_iso()
        memory_id = payload.get("id")
        with self.connect() as db:
            if memory_id is not None:
                db.execute(
                    """
                    UPDATE memories
                    SET title=?, category=?, interval_days=?, last_done_at=?, next_due_at=?, expiry_date=?, notes=?, updated_at=?
                    WHERE id=?
                    """,
                    (title, category, interval_days, last_done_at, next_due_at, expiry_date, notes, now, int(memory_id)),
                )
                mid = int(memory_id)
            else:
                cur = db.execute(
                    """
                    INSERT INTO memories(title, category, interval_days, last_done_at, next_due_at, expiry_date, notes, active, created_at, updated_at)
                    VALUES(?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
                    """,
                    (title, category, interval_days, last_done_at, next_due_at, expiry_date, notes, now, now),
                )
                mid = int(cur.lastrowid)
        return next(m for m in self.list_memories() if m["id"] == mid)

    def complete_memory(self, memory_id: int, note: str = "") -> Dict[str, Any]:
        now = utc_now_iso()
        today = datetime.date.today()
        clean_note = str(note or "").strip()[:300]
        with self.connect() as db:
            row = db.execute("SELECT * FROM memories WHERE id = ?", (int(memory_id),)).fetchone()
            if not row:
                raise KeyError("Eintrag nicht gefunden")
            interval_days = row["interval_days"]
            next_due = (
                (today + datetime.timedelta(days=int(interval_days))).isoformat()
                if interval_days
                else None
            )
            db.execute(
                "UPDATE memories SET last_done_at=?, next_due_at=?, updated_at=? WHERE id=?",
                (today.isoformat(), next_due, now, int(memory_id)),
            )
            db.execute(
                "INSERT INTO memory_history(memory_id, completed_at, note) VALUES(?, ?, ?)",
                (int(memory_id), now, clean_note),
            )
        return next(m for m in self.list_memories() if m["id"] == int(memory_id))

    def delete_memory(self, memory_id: int) -> None:
        with self.connect() as db:
            db.execute("DELETE FROM memories WHERE id = ?", (int(memory_id),))

    # --- Optional Real Indoor Climate Sensors ---
    def list_sensors(self) -> List[Dict[str, Any]]:
        with self.connect() as db:
            rows = db.execute("SELECT * FROM sensors ORDER BY room, name").fetchall()
            return [dict(r) for r in rows]

    def upsert_sensor_reading(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        sensor_id = str(payload.get("id") or "").strip()[:64]
        name = str(payload.get("name") or "").strip()[:80]
        room = str(payload.get("room") or "Wohnbereich").strip()[:80]
        source = str(payload.get("source") or "manual").strip()[:40]
        if not sensor_id:
            sensor_id = f"{room.lower().replace(' ', '_')}_{name.lower().replace(' ', '_')}"[:64] or "sensor_1"
        if not name:
            raise ValueError("Sensorname erforderlich")
        temp = payload.get("temperature_c")
        hum = payload.get("humidity_pct")
        temp_val = float(temp) if temp not in (None, "") else None
        hum_val = float(hum) if hum not in (None, "") else None
        if temp_val is not None and not (-30.0 <= temp_val <= 60.0):
            raise ValueError("Temperatur außerhalb des plausiblen Bereichs")
        if hum_val is not None and not (0.0 <= hum_val <= 100.0):
            raise ValueError("Luftfeuchtigkeit muss zwischen 0 und 100 % liegen")
        if temp_val is None and hum_val is None:
            raise ValueError("Mindestens Temperatur oder Luftfeuchtigkeit angeben")
        now = utc_now_iso()
        with self.connect() as db:
            db.execute(
                """
                INSERT INTO sensors(id, name, room, source, temperature_c, humidity_pct, updated_at)
                VALUES(?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    name=excluded.name,
                    room=excluded.room,
                    source=excluded.source,
                    temperature_c=excluded.temperature_c,
                    humidity_pct=excluded.humidity_pct,
                    updated_at=excluded.updated_at
                """,
                (sensor_id, name, room, source, temp_val, hum_val, now),
            )
        return next(s for s in self.list_sensors() if s["id"] == sensor_id)

    def delete_sensor(self, sensor_id: str) -> None:
        with self.connect() as db:
            db.execute("DELETE FROM sensors WHERE id = ?", (str(sensor_id),))

    def list_residents(self, include_samples: bool = False) -> List[Dict[str, Any]]:
        columns = "id, name, samples" if include_samples else "id, name"
        with self.connect() as db:
            profiles = [dict(row) for row in db.execute(f"SELECT {columns} FROM residents ORDER BY id")]
        if include_samples:
            for profile in profiles:
                profile["samples"] = json.loads(profile["samples"])
        return profiles

    def add_resident(self, name: Any, samples: Any) -> Dict[str, Any]:
        if not isinstance(name, str) or not 1 <= len(name.strip()) <= 40:
            raise ValueError("Gib einen Namen mit 1 bis 40 Zeichen ein.")
        if not isinstance(samples, list) or len(samples) != 3 or any(
            not isinstance(sample, list) or len(sample) != 128 or any(
                type(value) not in (int, float) or not -2 <= value <= 2 for value in sample
            )
            for sample in samples
        ):
            raise ValueError("Ungültige Gesichtsvorlage.")

        def near(left, right):
            return sum((a - b) ** 2 for a, b in zip(left, right)) <= 0.46 ** 2

        if any(not near(left, right) for i, left in enumerate(samples) for right in samples[i + 1:]):
            raise ValueError("Die Erfassungen stimmen nicht ausreichend überein.")

        name = name.strip()
        with self.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            rows = db.execute("SELECT samples FROM residents").fetchall()
            if len(rows) >= 100:
                raise ValueError("Alle 100 Bewohnerprofile sind belegt.")
            for row in rows:
                if any(near(known, sample) for known in json.loads(row["samples"]) for sample in samples):
                    raise ValueError("Für dieses Gesicht gibt es vermutlich bereits ein gemeinsames Profil.")
            cursor = db.execute("INSERT INTO residents(name, samples) VALUES(?, ?)", (name, json.dumps(samples)))
            return {"id": cursor.lastrowid, "name": name}

    def delete_resident(self, resident_id: int) -> bool:
        with self.connect() as db:
            db.execute("PRAGMA secure_delete = ON")
            return db.execute("DELETE FROM residents WHERE id = ?", (resident_id,)).rowcount > 0

    # --- Full Backup Export ---
    def get_waste(self) -> Dict[str, Any]:
        with self.connect() as db:
            row = db.execute("SELECT payload FROM waste_calendar WHERE id=1").fetchone()
            return json.loads(row[0]) if row else waste.empty()

    def save_waste(self, calendar: Dict[str, Any]) -> bool:
        with self.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT payload FROM waste_calendar WHERE id=1").fetchone()
            if calendar["revision"] != (json.loads(row[0])["revision"] if row else 0) + 1:
                return False
            db.execute("INSERT OR REPLACE INTO waste_calendar VALUES(1, ?)", (json.dumps(calendar),))
            return True

    def export_backup(self) -> Dict[str, Any]:
        return {
            "exported_at": utc_now_iso(),
            "waste": self.get_waste(),
            "items": self.list_items(),
            "memories": self.list_memories(),
            "routines": self.list_routines(),
            "sensors": self.list_sensors(),
            "settings": self.get_settings(),
        }
