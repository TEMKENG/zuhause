# docs/ — Bereichsvertrag für Agenten

Nicht Teil der veröffentlichten Doku (`exclude_docs` in `mkdocs.yml`).

## Inputs
- Reference (every run): `../agent.md`

Nur die Seite öffnen, die die Aufgabe betrifft. Nicht laden: `images/*.png`, `entscheidungen/*` (außer bei Produktentscheidungen; im Backlog nur das Dateiende lesen).

## Process
| Thema | Seite |
|---|---|
| Bedienung, Einrichtung, Hilfe | `benutzer/{schnellstart,funktionen,hilfe}.md` |
| Heimserver, Docker, HTTPS | `betrieb/heimnetz-und-server.md` |
| Datenflüsse, SQLite-Schema | `entwickler/architektur.md` |
| Endpunkte, Auth | `entwickler/api.md` |
| Modulverträge, Prüfungen, Doku-Build | `entwickler/entwicklung.md` |
| 99 Namen | `entwickler/namen-im-ruhemodus.md` |

Neue Seite: in `nav` von `../mkdocs.yml` eintragen. Links aus `docs/` heraus als GitHub-URL schreiben, Anker als `{#name}`.

## Outputs
Geänderte Seite; bei sichtbaren Änderungen ein Satz in `../CHANGELOG.md`.

## Check
`python scripts/pruefen.py --nur-doku`
