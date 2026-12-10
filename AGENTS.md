# Hinweise für alle Coding-Agenten

Ziel: gleiche Arbeit, wenig gelesener Kontext. Regeln 1–4 gelten projektübergreifend.

1. **Wenig lesen:** Nur `agent.md` des Repos, dann nur die dort genannten Dateien. Große Dateien per `grep -n` finden, dann Zeilenbereich lesen. Nie `docs/` pauschal, Bilder, Vendor- oder generierte Dateien. Testausgaben kurz.
2. **Code vor Doku:** Erst `git status --short`. Bei Widerspruch gilt der Code.
3. **`agent.md` nur bei Änderungen an Struktur, Zuständigkeit, Vertrag oder Prüfbefehl nachführen.** Kein Sitzungsprotokoll, keine Arbeitsbranch-Namen in Dokumenten.
4. **Git:** Branch aus `develop`, fremde Änderungen nicht mitcommitten. Autor = Git-Identität des Users, nie KI-Name oder `Co-Authored-By`/„Generated with“. Kein Commit, Push, PR, Merge, Deployment oder Repo-Einstellung ohne Auftrag. Prüfungen ehrlich nennen.

## Nur Zuhause.

- Prüfen: `python scripts/pruefen.py`. Changelog: ein Satz unter `## [Unreleased]`, nur den Kopf lesen.
- Nie `family.sqlite`, `access.key`, `https-config.json`, `media/` oder Bewohnerdaten öffnen, ausgeben oder committen; Tests nur gegen Temp-DB/Mock-Provider. LAN- und Bewohnerschutz erhalten.
- Feature-Ideen ans Ende von [`docs/entscheidungen/feature-backlog.md`](docs/entscheidungen/feature-backlog.md).
- Abläufe (Claude lädt sie als Skills, andere Agenten lesen die Datei): [Änderung umsetzen](.claude/skills/zuhause-aenderung/SKILL.md), [Doku pflegen](.claude/skills/zuhause-doku/SKILL.md).
