#!/usr/bin/env python3
"""Schließt einen Übernahmetag in CHANGELOG.md ab: jeder Tag, an dem Änderungen
in `develop` ankommen, bekommt eine eigene Version X.Y.Z -> X.Y.(Z+1).

    python scripts/changelog_tag.py                    # heute (Europe/Berlin), Patch +1
    python scripts/changelog_tag.py --date 2026-12-10
    python scripts/changelog_tag.py --minor            # bewusst größerer Schritt
    python scripts/changelog_tag.py --dry-run          # nur anzeigen
    python scripts/changelog_tag.py --links-only       # nur fehlende Commit-Links ergänzen

Ablauf: Inhalt unter "## [Unreleased]" wird zu "## [X.Y.Z] – JJJJ-MM-TT" mit den
Merge-Commits des Tages aus `git log --first-parent develop`; die Version steht nur
in `VERSION`. Branch-Namen werden nie geschrieben (Branches verschwinden, Commits bleiben).
"""
from __future__ import annotations

import argparse
import datetime as dt
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EMPTY_UNRELEASED = "Noch nichts übernommen."
LINKS_MARKER = "<!-- Commit-Links (von scripts/changelog_tag.py gepflegt) -->"
DEFAULT_REPO = "https://github.com/TEMKENG/zuhause"


def git(*args: str) -> str:
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()


def berlin_today() -> str:
    try:
        from zoneinfo import ZoneInfo

        return dt.datetime.now(ZoneInfo("Europe/Berlin")).date().isoformat()
    except Exception:  # keine tzdata (z. B. Windows ohne Paket): lokale Zeit
        return dt.date.today().isoformat()


def repo_url() -> str:
    try:
        url = re.sub(r"\.git$", "", git("remote", "get-url", "origin"))
        m = re.match(r"^git@github\.com:(.+)$", url)
        return f"https://github.com/{m.group(1)}" if m else url
    except Exception:
        return DEFAULT_REPO


def next_version(current: str, bump: str = "patch") -> str:
    major, minor, patch = (int(x) for x in current.strip().split("."))
    if bump == "major":
        return f"{major + 1}.0.0"
    if bump == "minor":
        return f"{major}.{minor + 1}.0"
    return f"{major}.{minor}.{patch + 1}"


def commits_of_day(ref: str, date: str) -> list[tuple[str, int | None]]:
    raw = git("log", ref, "--first-parent", "--reverse", f"--since={date} 00:00:00",
              f"--until={date} 23:59:59", "--format=%h%x09%s")
    result = []
    for line in filter(None, raw.splitlines()):
        sha, _, subject = line.partition("\t")
        pr = re.search(r"pull request #(\d+)", subject, re.I)
        result.append((sha, int(pr.group(1)) if pr else None))
    return result


def adopted_line(commits: list[tuple[str, int | None]]) -> str:
    if not commits:
        return "Übernommen in `develop`: (keine Commits an diesem Tag gefunden; bitte ergänzen)."
    parts = [f"[`{sha}`]" + (f" (#{pr})" if pr else "") for sha, pr in commits]
    return f"Übernommen in `develop`: {', '.join(parts)}."


def split_unreleased(text: str) -> tuple[str, str, str]:
    start = text.find("## [Unreleased]")
    if start < 0:
        raise SystemExit('CHANGELOG.md hat keinen Abschnitt "## [Unreleased]".')
    body_start = text.index("\n", start) + 1
    m = re.search(r"^## \[", text[body_start:], re.M)
    body_end = body_start + m.start() if m else len(text)
    body = re.sub(r"\n---\s*$", "\n", text[body_start:body_end])
    return text[:body_start], body.strip(), text[body_end:]


def ensure_commit_links(text: str, repo: str) -> str:
    used = set(re.findall(r"\[`([0-9a-f]{7,40})`\](?![:(])", text))
    defined = set(re.findall(r"^\[`([0-9a-f]{7,40})`\]:", text, re.M))
    missing = sorted(used - defined)
    if not missing:
        return text
    result = text.rstrip() + "\n"
    if LINKS_MARKER not in result:
        result += f"\n{LINKS_MARKER}\n"
    return result + "".join(f"[`{sha}`]: {repo}/commit/{sha}\n" for sha in missing)


def close_day(text: str, version: str, date: str, adopted: str) -> str | None:
    head, body, rest = split_unreleased(text)
    if not body or body == EMPTY_UNRELEASED:
        return None
    section = f"## [{version}] – {date}\n\n{adopted}\n\n{body}\n\n---\n\n"
    return f"{head}\n{EMPTY_UNRELEASED}\n\n---\n\n{section}{rest}"


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--date")
    p.add_argument("--ref", default="develop")
    p.add_argument("--minor", action="store_const", const="minor", dest="bump", default="patch")
    p.add_argument("--major", action="store_const", const="major", dest="bump")
    p.add_argument("--dry-run", action="store_true")
    p.add_argument("--links-only", action="store_true")
    args = p.parse_args()

    changelog, version_file = ROOT / "CHANGELOG.md", ROOT / "VERSION"
    text = changelog.read_text(encoding="utf-8")
    repo = repo_url()
    if args.links_only:
        linked = ensure_commit_links(text, repo)
        if not args.dry_run:
            changelog.write_text(linked, encoding="utf-8", newline="\n")
        print("Alle Commit-Links vorhanden." if linked == text else "Commit-Links ergänzt.")
        return 0

    date = args.date or berlin_today()
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
        raise SystemExit(f"Ungültiges --date: {date}")
    version = next_version(version_file.read_text(encoding="utf-8"), args.bump)
    closed = close_day(text, version, date, adopted_line(commits_of_day(args.ref, date)))
    if closed is None:
        print("Unreleased ist leer: kein neuer Tag, keine neue Version.")
        return 0
    result = ensure_commit_links(closed, repo)
    if args.dry_run:
        start = result.index(f"## [{version}]")
        end = result.find("\n---", start)
        print(result[start:end if end >= 0 else None].strip())
        return 0
    changelog.write_text(result, encoding="utf-8", newline="\n")
    version_file.write_text(version + "\n", encoding="utf-8", newline="\n")
    print(f"{version} – {date}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
