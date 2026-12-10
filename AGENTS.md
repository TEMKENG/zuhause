# Hinweise für alle Coding-Agenten

Einziger Einstieg für jeden Agenten (Claude, Codex, Antigravity, Gemini …); es gibt keine werkzeugspezifischen Dateien. Ziel: gleiche Arbeit, wenig gelesener Kontext. Regeln 1–4 gelten projektübergreifend.

1. **Wenig lesen:** Nur [`agent.md`](agent.md), dann nur die dort genannten Dateien. Große Dateien per `grep -n` finden, dann Zeilenbereich lesen. Nie `docs/` pauschal, Bilder, Vendor- oder generierte Dateien. Testausgaben kurz.
2. **Code vor Doku:** Erst `git status --short`. Bei Widerspruch gilt der Code.
3. **`agent.md` nur bei Änderungen an Struktur, Zuständigkeit, Vertrag oder Prüfbefehl nachführen.** Kein Sitzungsprotokoll, keine Arbeitsbranch-Namen in Dokumenten.
4. **Git:** Branch aus `develop`, fremde Änderungen nicht mitcommitten. Autor = Git-Identität des Users, nie KI-Name oder `Co-Authored-By`/„Generated with“. Kein Commit, Push, PR, Merge, Deployment oder Repo-Einstellung ohne Auftrag. Prüfungen ehrlich nennen.

## Nur Zuhause.

- Prüfen: `python scripts/pruefen.py`. Nie `family.sqlite`, `access.key`, `https-config.json`, `media/` oder Bewohnerdaten öffnen, ausgeben oder committen; Tests nur gegen Temp-DB/Mock-Provider. LAN- und Bewohnerschutz erhalten.
- [`CHANGELOG.md`](CHANGELOG.md): ein Satz unter `## [Unreleased]`, nur den Kopf lesen (`sed -n '1,/^## \[0/p' CHANGELOG.md`). Eine Version pro Übernahmetag, Version in `VERSION`.
- Skills (jeder Agent liest die Datei vor der passenden Aufgabe und befolgt sie): [Änderung umsetzen](skills/zuhause-aenderung/SKILL.md), [Doku pflegen](skills/zuhause-doku/SKILL.md), [Tagesabschluss](skills/zuhause-tagesabschluss/SKILL.md).
- Weitere Dokumente (nur bei Bedarf): [README](README.md); Doku-Wegweiser [docs/CONTEXT.md](docs/CONTEXT.md) mit [Start](docs/index.md), Benutzer ([Schnellstart](docs/benutzer/schnellstart.md), [Funktionen](docs/benutzer/funktionen.md), [Hilfe](docs/benutzer/hilfe.md)), [Betrieb](docs/betrieb/heimnetz-und-server.md), Entwicklung ([Architektur](docs/entwickler/architektur.md), [API](docs/entwickler/api.md), [Entwicklung](docs/entwickler/entwicklung.md), [99 Namen](docs/entwickler/namen-im-ruhemodus.md)), Entscheidungen ([Übersicht](docs/entscheidungen/index.md), [Vision](docs/entscheidungen/projektvision.md), [Backlog](docs/entscheidungen/feature-backlog.md) – Ideen am Ende anhängen, [Discovery](docs/entscheidungen/discovery-2026-12-03.md)).
