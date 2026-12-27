"""Exercise the actual WebView2 EXE twice, using only a temporary offline household."""
import os
import shutil
import socket
import subprocess
import tempfile
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

RELEASE = Path(__file__).resolve().parents[1] / "src-tauri/target/release"


def free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def run(root, pw, first):
    port = free_port()
    env = dict(os.environ, WEBVIEW2_USER_DATA_FOLDER=str(root / "profile"),
               WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=f"--remote-debugging-port={port} --disable-background-networking --host-resolver-rules=MAP * ~NOTFOUND,EXCLUDE 127.0.0.1")
    start = time.monotonic()
    info = subprocess.STARTUPINFO()
    info.dwFlags |= subprocess.STARTF_USESHOWWINDOW
    info.wShowWindow = subprocess.SW_HIDE
    process = subprocess.Popen([root / "zuhause.exe"], env=env, startupinfo=info)
    try:
        for _ in range(150):
            try:
                with socket.create_connection(("127.0.0.1", port), timeout=.2):
                    break
            except OSError:
                time.sleep(.1)
        browser = pw.chromium.connect_over_cdp(f"http://127.0.0.1:{port}", timeout=10000)
        page = browser.contexts[0].pages[0]
        page.wait_for_url("http://127.0.0.1:18765/", timeout=15000)
        page.wait_for_function("document.querySelector('#connText')?.textContent.includes('Mit Zuhause verbunden')", timeout=15000)
        assert not page.locator("#pairForm").count()
        print("Dashboard offline bereit", round(time.monotonic() - start, 2), "s")
        result = page.evaluate("""async first => {
          const opts = {headers:{'X-Zuhause-Client':'dashboard','Content-Type':'application/json'}};
          if(first) {
            const response = await fetch('/api/items',{...opts,method:'POST',body:JSON.stringify({kind:'shop',text:'Testbrot'})});
            if(!response.ok) return false;
          }
          const items = await (await fetch('/api/items',opts)).json();
          return items.filter(i => i.text === 'Testbrot').length === 1;
        }""", first)
        assert result, "Lokale Speicherung fehlgeschlagen"
    finally:
        process.terminate()
        process.wait(10)
        time.sleep(2)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp, sync_playwright() as pw:
        root = Path(tmp)
        shutil.copy2(RELEASE / "zuhause.exe", root)
        shutil.copytree(RELEASE / "runtime", root / "runtime")
        entry = root / "runtime/desktop.py"
        entry.write_text("""import os, urllib.request
os.environ["ZUHAUSE_DATA_DIR"] = os.path.abspath("../testdata")
def offline(*args, **kwargs):
    raise OSError("offline")
urllib.request.urlopen = offline
""" + entry.read_text(encoding="utf-8"), encoding="utf-8")
        run(root, pw, True)
        run(root, pw, False)
        print("Offline angelegter Einkauf nach Neustart vorhanden.")
