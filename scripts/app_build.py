"""Build the standalone Windows app or the Android WebView client."""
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
    parser.add_argument("--server", help="HTTPS-Heimserver für Android")
    parser.add_argument("--preview-patch", action="store_true", help="Nächste Patch-Version lokal testen")
    args = parser.parse_args()
    if args.target == "windows" and args.server:
        parser.error("Windows startet lokal. --server ist nur für Android vorgesehen.")
    url = urlsplit(args.server or "https://localhost")
    if (not url.hostname or url.username is not None or url.path not in ("", "/")
            or url.query or url.fragment or not url.port and url.netloc.endswith(":")
            or chr(92) in (args.server or "") or any(c.isspace() for c in (args.server or ""))):
        parser.error("Nur Serveradresse ohne Anmeldedaten, Pfad, Query oder Fragment angeben.")
    if args.target == "android" and (not args.server or url.scheme != "https"):
        parser.error("Für den Heimserver eine HTTPS-Adresse angeben.")
    config = json.loads((ROOT / "src-tauri/tauri.conf.json").read_text())
    config["version"] = (ROOT / "VERSION").read_text().strip()
    if args.preview_patch:
        prefix, patch = config["version"].rsplit(".", 1)
        config["version"] = f"{prefix}.{int(patch) + 1}"
    if args.target == "windows":
        from windows_runtime import prepare
    else:
        config["app"]["windows"][0]["url"] = args.server.rstrip("/") + "/"
    cli = [shutil.which("npx") or "npx", "--yes", "@tauri-apps/cli@2.13.0"]
    command = ["build", "--bundles", "nsis"]
    if args.target == "android":
        if not (ROOT / "src-tauri/gen/android/gradlew").exists():
            subprocess.run(cli + ["android", "init", "--ci"], cwd=ROOT, check=True)
        command = ["android", "build", "--apk", "--debug", "--target", "aarch64"]
    with tempfile.TemporaryDirectory() as tmp:
        if args.target == "windows":
            runtime = Path(tmp) / "runtime"
            prepare(ROOT, runtime)
            config["bundle"]["resources"] = {runtime.as_posix() + "/": "runtime/"}
        override = Path(tmp) / "build.json"
        override.write_text(json.dumps(config), encoding="utf-8")
        subprocess.run(cli + command + ["--config", str(override)], cwd=ROOT, check=True)


if __name__ == "__main__":
    main()
