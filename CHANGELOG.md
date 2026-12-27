# Changelog

Alle wesentlichen Änderungen an `Zuhause.` stehen in dieser Datei. Die Gliederung folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/) mit den Abschnitten *Added*, *Changed*, *Fixed*, *Improved*, *Security* und *Documentation*.

## Versionen und Tage

- **Eine Version pro Übernahmetag.** Jeder Abschnitt heißt `## [X.Y.Z] – JJJJ-MM-TT`. Das Datum ist der Tag, an dem die Änderungen in `develop` übernommen wurden (Merge-Datum bzw. bei direkten Commits das Commit-Datum, Europe/Berlin), nicht der Tag, an dem sie geschrieben wurden.
- **Jeder Übernahmetag erhöht die letzte Stelle um 1:** Steht die App auf `X.Y.Z`, bringen die Änderungen des nächsten Tages sie auf `X.Y.(Z+1)`. Ein Tag ohne Übernahme bekommt keine Version. `Y` oder `X` werden nur bewusst erhöht.
- **Die Version steht in `VERSION`** (einzige Quelle).
- **Verweise auf Commits, nicht auf Branches.** Branches werden nach dem Merge gelöscht, Commits bleiben. Einträge nennen die PR-Nummer und einen Commit, unter jeder Überschrift stehen die Merge-Commits des Tages.
- **Ablauf:** Neue Einträge kommen unter **Unreleased** (ein knapper deutscher Satz zu Ergebnis und Nutzen, keine Testfalllisten). Am Ende eines Tages mit Übernahmen schließt `python scripts/changelog_tag.py` den Tag ab: Es erhöht die Version, macht aus Unreleased den Abschnitt des Tages und trägt die Merge-Commits aus `git log --first-parent develop` ein. Ablauf: Skill [Tagesabschluss](skills/zuhause-tagesabschluss/SKILL.md).
- Agenten lesen nur den Kopf bis zur ersten Version: `sed -n '1,/^## \[0/p' CHANGELOG.md`.

> **Rückwirkend vergeben (bis 0.0.4).** `Zuhause.` hatte bis 2026-12-10 keine Versionsnummer. Die Versionen `0.0.1` bis `0.0.4` wurden am 2026-12-10 nachträglich aus der Git-History von `develop` nach der Regel oben vergeben, aus Commit-Betreffen, Commit-Texten, geänderten Dateien und Pull Requests. Dabei sind Einträge unter den Tag ihrer Übernahme gewandert: Live-Sync, PWA und QR-Kopplung (geschrieben am 2026-11-29) kamen erst am 2026-11-30 mit #3 in `develop`, Bewohnerbegrüßung und HTTPS (geschrieben am 2026-11-30) am 2026-12-01 mit #4. **Abgeleitet** markiert eine Einordnung, die nicht wörtlich in der History steht. Git-Tags gibt es für diese Versionen nicht.

---

## [Unreleased]

Noch nichts übernommen.

---

## [0.0.5] – 2026-12-27

Übernommen in `develop`: [`79a958b`] (#10).

### Security

- Geräte koppeln sich über ein Sitzungscookie, sodass Links und QR-Codes keinen Zugangsschlüssel mehr preisgeben.

### Added

- Neue Einkäufe, Aufgaben, Notizen und Termine werden nach einem Verbindungsausfall automatisch übertragen.
- Die Windows-App startet mit eigener lokaler Datenbank auch ohne Internet oder Heimserver und aktualisiert Wetter und Gebetszeiten im Hintergrund.
- Der Windows-Installer zeigt das App-Logo und bietet Deutsch, Englisch und Französisch zur Auswahl.
- Der **Einrichtungsassistent** findet kommunale Webseiten und hilft auf Android und am Computer beim Übernehmen von Kalenderlinks, PDF-Listen und wiederkehrenden Abholungen.
- Der **Abfallkalender** erkennt regionale Anbieter, übernimmt kommunale ICS-Termine und erinnert am Vorabend, bis jemand im Haushalt das Rausstellen bestätigt.
- **Gemeinsam fertig** plant Handgriffe und Wartezeiten vom Wunschzeitpunkt zurück und passt offene Schritte bei Verzögerungen auch offline an.

### Fixed

- Die Uhr im Ruhemodus bleibt beim Wechsel auf ein schmales Display innerhalb der verfügbaren Breite.

### Changed

- Der Abfallassistent verweist ohne externe Suchseite direkt auf kommunale Kalender.
- **Agenten arbeiten mit weniger Kontext** (#7): `AGENTS.md` ist der einzige Einstieg und verlinkt alle Dokumente und Skills, `agent.md` ist ein kompakter Aufgaben-Router, der nur bei Struktur- oder Vertragsänderungen gepflegt wird. Wiederkehrende Abläufe liegen als Skills unter `skills/` (Änderung, Doku, Tagesabschluss). `CLAUDE.md` entfällt.
- **Ein Prüfbefehl** (#7): `python scripts/pruefen.py` führt Syntax-, Python- und Node-Tests mit kurzer Ausgabe aus und findet neue Tests selbst; die CI nutzt ihn und läuft bei reinen Doku-Änderungen nicht.
- **Versionen nach Übernahmetag** (#7): `VERSION` und `scripts/changelog_tag.py` führen die Regel aus woche. ein; die bisherigen Tage sind rückwirkend als 0.0.1 bis 0.0.4 eingetragen.

### Documentation

- **Neue Dokumentationsseite** (#7): Die Doku ist nach Benutzerhandbuch, Betrieb, Entwicklung (mit eigener API-Seite) und Entscheidungen gegliedert und wird mit MkDocs Material über GitHub Pages veröffentlicht. README gekürzt; veraltete `README.txt` und der Abschlussbericht vom 2026-12-03 entfernt.

---

## [0.0.4] – 2026-12-03

Übernommen in `develop`: [`37286fb`] (#6).

### Added

- **99 Namen Allahs im Ruhemodus** (#6, [`3b379cb`]): Alle fünf Minuten erscheint ein Name mit arabischer Schrift, deutsch lesbarer Transliteration, Bedeutung, Erklärung und Alltagsimpuls. Ein gemischter Zyklus zeigt jeden Namen einmal; Fortschritt und Restzeit bleiben lokal im Browser und überstehen Tab-Wechsel und Standby.
- **Resilienz-Zwilling** (#6, [`3b379cb`]): Gerätelokale Was-wäre-wenn-Probe für Haushalts-Abhängigkeiten (Strom, Router, Wasser …) mit Editor, Ursachenpfaden, Behebungsvergleich und JSON-Sicherung. Erkennt keine echten Ausfälle.

### Changed

- **App-Shell-Cache und CI** (#6, [`3b379cb`]): PWA-Cache auf `zuhause-shell-v8`; die neuen Node-Tests laufen in der CI mit.

### Documentation

- **Discovery und Quellen** (#6, [`3b379cb`]): Herleitung des Resilienz-Zwillings aus fünf Rollen und zwei Bewertungsrunden sowie Quellen und Redaktionsregeln der 99 Namen.

---

## [0.0.3] – 2026-12-01

Übernommen in `develop`: [`9f2c092`] (#4), [`0b5f468`] (#5).

### Added

- **Persönliche Begrüßung** (#4, [`c1bf9c4`], [`48ac2a8`]): Freiwillige Bewohnerprofile mit lokaler Gesichtserkennung im Browser und gesprochener Begrüßung. Die Profile werden über den Heimserver auf alle Geräte des Haushalts synchronisiert; Kamerabilder verlassen das Gerät nicht.
- **Ruhebildschirm mit Gebet und Termin** (#5, [`8763ea4`]): Unter Uhr und Datum stehen das nächste Gebet mit Countdown und der nächste Termin mit Zeit, relativem Tag und Ort, jeweils in der Zeitzone des Haushalts. Privatsphäre-Schalter blenden Gebet, Termin, Titel oder Ort für Gäste aus.
- **Termine mit Ort, ganztägig und absagbar** (#5, [`8763ea4`]): Abgesagte und vergangene Termine erscheinen nicht mehr als nächster Termin.
- **Zeitfenster-Finder und Tageshalo** (#5, [`8763ea4`]): Bestes Fenster der nächsten 24 Stunden für Wäsche, Spaziergang oder Erledigung aus Regen, Temperatur, Tageslicht, Gebeten und Terminen, dazu ein 24-Stunden-Ring.

### Improved

- **Aktuelles und nächstes Gebet, größeres Wetter** (#5, [`9f9681b`]): Nach Isha zeigt der Ruhebildschirm immer laufendes und nächstes Gebet; fehlen die Zeiten des Nachbartags, wird die Zeit mit „ca.“ übernommen. Das Wetter ist aus der Entfernung lesbar, und auf flachen Querformat-Bildschirmen überlappt die Pinnwand nicht mehr.

### Fixed

- **HTTPS bleibt nach Neustart aktiv** (#4, [`d6c8f7c`]): Die TLS-Einstellung wird aus `https-config.json` im Datenverzeichnis gelesen.

### Documentation

- **Betrieb im Haushalt** (#4, [`b8e9d4e`], [`cfaa7ff`], [`dca09c4`], [`737ace4`]): Wann Docker sinnvoll ist, Betrieb auf einem Ersatz-PC, Wiederverwendung eines alten Tablets und kostenloses vertrauenswürdiges HTTPS mit Duck DNS.

---

## [0.0.2] – 2026-11-30

Übernommen in `develop`: [`84aecf2`] (#3).

### Added

- **Echtzeit-Sync im Heimnetz** (#3, [`f8012ca`]): Änderungen erscheinen per Server-Sent Events sofort auf allen Geräten im WLAN, mit Anwesenheitsanzeige und Fallback-Abfrage.
- **PWA und Offline-Modus** (#3, [`f8012ca`]): App-Shell im Service Worker, letzter Stand im Browser, Installation auf dem Startbildschirm.
- **QR-Kopplung** (#3, [`f8012ca`]): Lokal erzeugter QR-Code mit WLAN-Adresse und Schlüssel, ohne externen Dienst.
- **Einzelinstanz und Docker** (#3, [`f8012ca`]): Ein neuer Start beendet eine ältere Instanz auf demselben Port, damit Tablets nicht mit einer alten Version weiterarbeiten; dazu `Dockerfile` und CI-Workflow mit Tests und Image-Build.

### Documentation

- **Benutzer-, Entwickler-, Architektur- und Betriebsdoku** (#3, [`f8012ca`], [`299cdbc`]) mit aktuellen Screenshots.

---

## [0.0.1] – 2026-11-28

Übernommen in `develop`: [`a9d5f58`] (direkter Commit).

### Added

- **Erste Version des Haushaltsdashboards** ([`a9d5f58`]): Python-Server mit SQLite und Zugangsschlüssel, Cockpit fürs Tablet mit Wetter und Gebetszeiten (Open-Meteo, AlAdhan), Familien-Pinnwand, spacedesk-Zweitbildschirm, Tagesbriefing, Lüftungs- und Raumklima-Assistent, Routinen, Ambient-Modi mit Ruhemodus und Home Memory für Wartungen.

<!-- Commit-Links (von scripts/changelog_tag.py gepflegt) -->
[`0b5f468`]: https://github.com/TEMKENG/zuhause/commit/0b5f468
[`299cdbc`]: https://github.com/TEMKENG/zuhause/commit/299cdbc
[`37286fb`]: https://github.com/TEMKENG/zuhause/commit/37286fb
[`3b379cb`]: https://github.com/TEMKENG/zuhause/commit/3b379cb
[`48ac2a8`]: https://github.com/TEMKENG/zuhause/commit/48ac2a8
[`737ace4`]: https://github.com/TEMKENG/zuhause/commit/737ace4
[`84aecf2`]: https://github.com/TEMKENG/zuhause/commit/84aecf2
[`8763ea4`]: https://github.com/TEMKENG/zuhause/commit/8763ea4
[`9f2c092`]: https://github.com/TEMKENG/zuhause/commit/9f2c092
[`9f9681b`]: https://github.com/TEMKENG/zuhause/commit/9f9681b
[`a9d5f58`]: https://github.com/TEMKENG/zuhause/commit/a9d5f58
[`b8e9d4e`]: https://github.com/TEMKENG/zuhause/commit/b8e9d4e
[`c1bf9c4`]: https://github.com/TEMKENG/zuhause/commit/c1bf9c4
[`cfaa7ff`]: https://github.com/TEMKENG/zuhause/commit/cfaa7ff
[`d6c8f7c`]: https://github.com/TEMKENG/zuhause/commit/d6c8f7c
[`dca09c4`]: https://github.com/TEMKENG/zuhause/commit/dca09c4
[`f8012ca`]: https://github.com/TEMKENG/zuhause/commit/f8012ca
[`79a958b`]: https://github.com/TEMKENG/zuhause/commit/79a958b
