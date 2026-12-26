"""Measure release EXE to first dashboard request on an isolated Windows WebView2."""
import os
import subprocess
import tempfile
import threading
import time
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import mimetypes

ROOT = Path(__file__).resolve().parents[1]
ready = threading.Event()


class Mock(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/dashboard":
            ready.set()
        if path == "/":
            file = ROOT / "index.html"
        elif path.startswith("/static/") and ".." not in path and chr(92) not in path:
            file = ROOT / path[1:]
        else:
            return self.send_error(403)
        if not file.is_file():
            return self.send_error(404)
        self.send_response(200)
        mime = mimetypes.guess_type(str(file))[0]
        self.send_header("Content-Type", "text/javascript" if path.endswith(".js") else mime or "text/plain")
        self.end_headers()
        self.wfile.write(file.read_bytes())


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8765), Mock) as server, tempfile.TemporaryDirectory() as profile:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        startup = subprocess.STARTUPINFO()
        startup.dwFlags |= subprocess.STARTF_USESHOWWINDOW
        startup.wShowWindow = subprocess.SW_HIDE
        for trial in range(5):
            ready.clear()
            start = time.perf_counter()
            with subprocess.Popen([ROOT / "src-tauri/target/release/zuhause.exe"], startupinfo=startup,
                                  env=dict(os.environ, WEBVIEW2_USER_DATA_FOLDER=profile)) as process:
                try:
                    if not ready.wait(15):
                        raise TimeoutError("Dashboard hat nicht angefragt")
                    print(round((time.perf_counter() - start) * 1000), "ms", flush=True)
                finally:
                    process.terminate()
            time.sleep(1)
        server.shutdown()
