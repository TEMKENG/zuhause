"""Real-time cross-device synchronization bus using Server-Sent Events (SSE).

Zero-dependency pub/sub implementation allowing Phones, Tablets, and Desktops
to receive instant updates (< 100 ms) whenever any device modifies items,
routines, home memory entries, sensors, resident profiles, or settings.
"""

from __future__ import annotations

import json
import queue
import threading
import time
from typing import Any, Dict, List, Optional, Tuple


class SyncBus:
    """Thread-safe in-memory SSE event broadcaster with device presence tracking."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._version: int = 1
        self._subscribers: Dict[int, Dict[str, Any]] = {}
        self._next_sub_id: int = 1

    @property
    def version(self) -> int:
        with self._lock:
            return self._version

    def client_count(self) -> int:
        with self._lock:
            return len(self._subscribers)

    def subscribe(self, device_label: str = "Gerät") -> Tuple[int, "queue.Queue[Dict[str, Any]]"]:
        q: "queue.Queue[Dict[str, Any]]" = queue.Queue(maxsize=32)
        with self._lock:
            sub_id = self._next_sub_id
            self._next_sub_id += 1
            self._subscribers[sub_id] = {
                "queue": q,
                "device": str(device_label or "Gerät")[:40],
                "connected_at": time.time(),
            }
            count = len(self._subscribers)
            ver = self._version
        self._broadcast_locked_free(
            {"event": "presence", "data": {"clients": count, "version": ver}},
            exclude_id=sub_id,
        )
        return sub_id, q

    def unsubscribe(self, sub_id: int) -> None:
        with self._lock:
            removed = self._subscribers.pop(sub_id, None)
            count = len(self._subscribers)
            ver = self._version
        if removed is not None:
            self._broadcast_locked_free(
                {"event": "presence", "data": {"clients": count, "version": ver}}
            )

    def publish(self, scope: str, origin: Optional[str] = None) -> Dict[str, Any]:
        with self._lock:
            self._version += 1
            payload = {
                "version": self._version,
                "scope": scope,
                "origin": origin or "",
                "clients": len(self._subscribers),
                "ts": round(time.time(), 3),
            }
            targets = [entry["queue"] for entry in self._subscribers.values()]

        msg = {"event": "sync", "data": payload}
        for q in targets:
            self._put_nonblocking(q, msg)
        return payload

    def _broadcast_locked_free(self, msg: Dict[str, Any], exclude_id: Optional[int] = None) -> None:
        with self._lock:
            targets = [
                entry["queue"]
                for sid, entry in self._subscribers.items()
                if sid != exclude_id
            ]
        for q in targets:
            self._put_nonblocking(q, msg)

    @staticmethod
    def _put_nonblocking(q: "queue.Queue[Dict[str, Any]]", msg: Dict[str, Any]) -> None:
        try:
            q.put_nowait(msg)
        except queue.Full:
            try:
                q.get_nowait()
            except queue.Empty:
                pass
            try:
                q.put_nowait(msg)
            except queue.Full:
                pass

    @staticmethod
    def format_sse(event_name: str, data: Dict[str, Any]) -> bytes:
        body = json.dumps(data, ensure_ascii=False)
        return f"event: {event_name}\ndata: {body}\n\n".encode("utf-8")
