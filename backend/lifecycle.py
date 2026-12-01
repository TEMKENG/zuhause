"""Server lifecycle management: single-instance port takeover on startup.

On Windows, Python's default ``ThreadingHTTPServer`` sets ``SO_REUSEADDR``,
which allows two processes to bind to ``0.0.0.0:8765`` simultaneously without
error. As a result, launching a newly deployed version while an older version
is still running can leave tablets talking to the old instance.

This module prevents that by:
1. Detecting any existing process listening on the target TCP port (even if
   started from another directory or an older codebase without a PID file).
2. Terminating the old process(es) and waiting until the port is released.
3. Binding with ``allow_reuse_address = False`` on Windows so no two instances
   can ever silently share the same port.
"""

from __future__ import annotations

import atexit
import os
import pathlib
import re
import signal
import socket
import ssl
import subprocess
import sys
import time
from http.server import ThreadingHTTPServer
from typing import Callable, List, Optional, Set


class ZuhauseHTTPServer(ThreadingHTTPServer):
    """ThreadingHTTPServer that prevents duplicate port binding on Windows."""

    allow_reuse_address = os.name != "nt"
    tls_context: Optional[ssl.SSLContext] = None
    tls_hostname: Optional[str] = None

    def process_request_thread(self, connection, address) -> None:
        if self.tls_context is not None:
            try:
                previous_timeout = connection.gettimeout()
                connection.settimeout(10)
                connection = self.tls_context.wrap_socket(connection, server_side=True)
                connection.settimeout(previous_timeout)
            except OSError:
                connection.close()
                return
        super().process_request_thread(connection, address)

    def server_bind(self) -> None:
        if os.name == "nt" and hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()

    def handle_error(self, request, client_address) -> None:
        exc = sys.exc_info()[1]
        if isinstance(exc, (ConnectionAbortedError, ConnectionResetError, BrokenPipeError)):
            return
        super().handle_error(request, client_address)


def find_listening_pids_from_netstat(netstat_output: str, port: int, exclude_pid: Optional[int] = None) -> List[int]:
    """Parse Windows ``netstat -ano -p TCP`` output for PIDs listening on ``port``."""
    pids: Set[int] = set()
    port_suffix = f":{int(port)}"
    for raw_line in netstat_output.splitlines():
        line = raw_line.strip()
        if not line or not line.upper().startswith("TCP"):
            continue
        parts = re.split(r"\s+", line)
        if len(parts) < 5:
            continue
        local_addr, state, pid_str = parts[1], parts[3].upper(), parts[4]
        # Match exact port (avoid matching :87650 when looking for :8765)
        if (state in ("LISTENING", "ABHÖREN") or state.startswith("ABH")) and local_addr.endswith(port_suffix):
            try:
                pid = int(pid_str)
            except ValueError:
                continue
            if pid > 0 and pid != exclude_pid:
                pids.add(pid)
    return sorted(pids)


def find_listening_pids(port: int, exclude_pid: Optional[int] = None) -> List[int]:
    """Find PIDs currently listening on TCP ``port`` on this host."""
    my_pid = os.getpid() if exclude_pid is None else exclude_pid
    if os.name == "nt":
        try:
            proc = subprocess.run(
                ["netstat", "-ano", "-p", "TCP"],
                capture_output=True,
                timeout=5,
                check=False,
            )
            raw = proc.stdout or b""
            output = raw.decode("oem", errors="replace")
            return find_listening_pids_from_netstat(output, port, exclude_pid=my_pid)
        except OSError:
            return []

    # POSIX fallback via lsof if available
    try:
        proc = subprocess.run(
            ["lsof", "-t", f"-iTCP:{int(port)}", "-sTCP:LISTEN"],
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        pids: List[int] = []
        for token in (proc.stdout or "").split():
            if token.isdigit():
                pid = int(token)
                if pid > 0 and pid != my_pid:
                    pids.append(pid)
        return sorted(set(pids))
    except OSError:
        return []


def terminate_pid(pid: int) -> bool:
    """Terminate an older server process by PID."""
    if pid <= 0 or pid == os.getpid():
        return False
    if os.name == "nt":
        try:
            res = subprocess.run(
                ["taskkill", "/PID", str(int(pid)), "/F"],
                capture_output=True,
                timeout=5,
                check=False,
            )
            return res.returncode == 0
        except OSError:
            return False
    try:
        os.kill(int(pid), signal.SIGTERM)
        return True
    except OSError:
        return False


def ensure_single_instance(
    port: int,
    pid_file: Optional[pathlib.Path] = None,
    find_pids_fn: Callable[[int, Optional[int]], List[int]] = find_listening_pids,
    terminate_fn: Callable[[int], bool] = terminate_pid,
    wait_timeout: float = 4.0,
    log_fn: Callable[[str], None] = print,
) -> List[int]:
    """Stop any running server instance on ``port`` before starting a new one.

    Returns the list of terminated PIDs.
    """
    my_pid = os.getpid()
    targets: Set[int] = set(find_pids_fn(port, my_pid))

    if pid_file and pid_file.exists():
        try:
            old_pid = int(pid_file.read_text(encoding="utf-8").strip())
            if old_pid > 0 and old_pid != my_pid:
                targets.add(old_pid)
        except (ValueError, OSError):
            pass

    stopped: List[int] = []
    for pid in sorted(targets):
        log_fn(f"Vorherige Zuhause.-Instanz erkannt (PID {pid}, Port {port}) – wird gestoppt …")
        if terminate_fn(pid):
            stopped.append(pid)

    if stopped:
        deadline = time.monotonic() + wait_timeout
        while time.monotonic() < deadline:
            remaining = find_pids_fn(port, my_pid)
            if not remaining:
                break
            time.sleep(0.15)
        log_fn(f"Alte Instanz(en) beendet ({', '.join(str(p) for p in stopped)}). Starte neue Version …")

    if pid_file:
        try:
            pid_file.write_text(str(my_pid), encoding="utf-8")

            def _cleanup() -> None:
                try:
                    if pid_file.exists() and pid_file.read_text(encoding="utf-8").strip() == str(my_pid):
                        pid_file.unlink()
                except OSError:
                    pass

            atexit.register(_cleanup)
        except OSError:
            pass

    return stopped
