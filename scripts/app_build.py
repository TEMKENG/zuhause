"""Build the thin WebView client with the repository version and a fixed server origin."""
import argparse
import json
import shutil
import subprocess
import tempfile
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("target", choices=["windows", "android"])
    parser.add_argument("--server", default="http://127.0.0.1:8765/")
    args = parser.parse_args()
    url = urlsplit(args.server)
    if (not url.hostname or url.username is not None or url.path not in ("", "/")
            or url.query or url.fragment or not url.port and url.netloc.endswith(":")
            or chr(92) in args.server or any(c.isspace() for c in args.server)):
        parser.error("Nur Serveradresse ohne Anmeldedaten, Pfad, Query oder Fragment angeben.")
    if url.scheme != "https" and not (args.target == "windows" and args.server == parser.get_default("server")):
        parser.error("Für den Heimserver eine HTTPS-Adresse angeben.")
    config = json.loads((ROOT / "src-tauri/tauri.conf.json").read_text())
    config["version"] = (ROOT / "VERSION").read_text().strip()
    config["app"]["windows"][0]["url"] = args.server.rstrip("/") + "/"
    cli = [shutil.which("npx") or "npx", "--yes", "@tauri-apps/cli@2.13.0"]
    command = ["build", "--bundles", "nsis"]
    if args.target == "android":
        if not (ROOT / "src-tauri/gen/android/gradlew").exists():
            subprocess.run(cli + ["android", "init", "--ci"], cwd=ROOT, check=True)
        command = ["android", "build", "--apk", "--debug", "--target", "aarch64"]
    with tempfile.TemporaryDirectory() as tmp:
        override = Path(tmp) / "build.json"
        override.write_text(json.dumps(config), encoding="utf-8")
        subprocess.run(cli + command + ["--config", str(override)], cwd=ROOT, check=True)


if __name__ == "__main__":
    main()
