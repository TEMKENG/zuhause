# Changelog

Wichtige Änderungen an **Zuhause.** in kompakter Übersicht. Details stehen in `docs/`.

## [Unreleased] – 2026-12-03
- **Ruhemodus:** Automatische 5-Minuten-Rotation der 99 Namen Allahs (`allah-names.js`, `restnames.js`) mit Shuffle-Bag, lokaler Persistenz und Tab-/Standby-Wiederaufnahme ([Details](docs/entwickler/namen-im-ruhemodus.md)).
- **Resilienz-Zwilling:** Gerätelokale Was-wäre-wenn-Ausfallprobe für Haushalts-Abhängigkeiten (`resilience.js`, `resilience-ui.js`) mit Editor, Ursachenpfaden, Behebungsvergleich und JSON-Sicherung ([Details](docs/entscheidungen/discovery-2026-12-03.md)).
- **Dokumentation:** Neu gegliedert nach Benutzer, Betrieb, Entwicklung und Entscheidungen und als MkDocs-Seite über GitHub Pages veröffentlicht.
- **Agenten & Prüfungen:** Kompakte Agentenregeln und -landkarte, Skill für Änderungen und ein Prüfskript (`scripts/pruefen.py`) mit kurzer Ausgabe, das auch die CI nutzt.
- **Infrastruktur:** PWA-Cache auf `zuhause-shell-v8` aktualisiert; neue Node-Tests in CI aufgenommen.

## [2026-12-01]
- Ruhebildschirm um aktuelles/nächstes Gebet, nächsten Termin, Privatsphäre-Schalter und größere Wetteranzeige erweitert.
- Zeitfenster-Finder & 24-h-Tageshalo im Cockpit ergänzt.

## [2026-11-30]
- Freiwillige Bewohnerprofile mit lokaler Gesichtserkennung, Sprachbegrüßung und Server-Sync hinzugefügt.
- Persistentes HTTPS sowie Anleitungen für Duck DNS, Docker, Heim-PC und Tablet-Nutzung ergänzt.

## [2026-11-29]
- Echtzeit-LAN-Sync (SSE), PWA-Offline-Modus, QR-Kopplung und Basisdokumentation hinzugefügt.

## [2026-11-28]
- Initiale Version des lokalen Home-Dashboards **Zuhause.**.
