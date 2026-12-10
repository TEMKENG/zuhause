#!/usr/bin/env python3
"""Alle Offline-Prüfungen von Zuhause. in einem Aufruf, mit kurzer Ausgabe.

Eine Zeile je Prüfung; nur bei Fehlern erscheinen die letzten Zeilen der Ausgabe.
Neue Python-Module und Testdateien (tests/test_*.py, tests/test_*.cjs) werden
automatisch gefunden, daher müssen CI, README und agent.md nicht nachgezogen werden.

    python scripts/pruefen.py            # Code: Syntax, Python-Tests, Node-Tests
    python scripts/pruefen.py --doku     # zusätzlich Doku-Links und (falls installiert) mkdocs --strict
    python scripts/pruefen.py --nur-doku # nur die Doku-Prüfungen
"""
from __future__ import annotations

import argparse
import importlib.util
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TAIL = 40

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass


def run(name: str, cmd: list[str]) -> bool:
    proc = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace")
    ok = proc.returncode == 0
    print(f"{'ok  ' if ok else 'FEHLER'} {name}")
    if not ok:
        lines = (proc.stdout + proc.stderr).strip().splitlines()
        print("\n".join("    " + line for line in lines[-TAIL:]))
    return ok


def code_checks() -> list[tuple[str, list[str]]]:
    py_files = ["server.py", *sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / "backend").glob("*.py"))]
    checks = [
        ("Python-Syntax", [sys.executable, "-m", "py_compile", *py_files]),
        ("Python-Tests", [sys.executable, "-m", "unittest", "discover", "-s", "tests", "-q"]),
    ]
    node = shutil.which("node")
    for test in sorted(ROOT.glob("tests/test_*.cjs")):
        rel = test.relative_to(ROOT).as_posix()
        checks.append((f"Node {rel}", [node, rel] if node else ["node", rel]))
    return checks


def doc_checks() -> list[tuple[str, list[str]]]:
    checks = [("Doku-Links", [sys.executable, "scripts/check_docs.py"])]
    if importlib.util.find_spec("mkdocs") and importlib.util.find_spec("material"):
        checks.append(("MkDocs --strict", [sys.executable, "-m", "mkdocs", "build", "--strict", "--quiet", "--site-dir", ".mkdocs-check"]))
    else:
        print("übersprungen MkDocs (pip install -r requirements-docs.txt)")
    return checks


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--doku", action="store_true", help="zusätzlich Doku prüfen")
    parser.add_argument("--nur-doku", action="store_true", help="nur Doku prüfen")
    args = parser.parse_args()

    checks = [] if args.nur_doku else code_checks()
    if args.doku or args.nur_doku:
        checks += doc_checks()

    results = [run(name, cmd) for name, cmd in checks]
    shutil.rmtree(ROOT / ".mkdocs-check", ignore_errors=True)
    failed = results.count(False)
    print(f"{len(results) - failed}/{len(results)} Prüfungen bestanden")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
