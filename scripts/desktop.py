"""Private Windows server. Parent owns stdin and receives the session over stdout."""
import os
import secrets
import sys
import threading
import time

from server import AppContext, create_server, session_signature


def main():
    if not os.environ.get("ZUHAUSE_DATA_DIR"):
        raise RuntimeError("Lokales Datenverzeichnis fehlt")
    ctx = AppContext(token=secrets.token_urlsafe(32), background_updates=True)
    # A stable origin preserves browser-local plans. Never connect to a port we don't own.
    with create_server("127.0.0.1", 18765, ctx) as server:
        payload = f"{int(time.time()) + 365 * 86400}.{secrets.token_hex(16)}"
        signature = session_signature(ctx.token, "http", "127.0.0.1:18765", payload)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        print(f"{payload}.{signature}", flush=True)
        sys.stdin.buffer.read()
        server.shutdown()


if __name__ == "__main__":
    main()
