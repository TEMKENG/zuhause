# Zuhause. — Ein Haushaltsdashboard fürs alte Tablet

Ein altes Tablet liegt ungenutzt herum, während Einkaufslisten, Termine und Erinnerungen über Zettel und Handys verteilt sind. Mit **Zuhause.** wird das Tablet zum gemeinsamen Dashboard im Heimnetz. Beim Vorbeigehen siehst du, was heute ansteht, was beim Einkaufen fehlt und wie das Wetter wird.

Das Dashboard öffnest du im Browser des Tablets. Du kannst es zum Startbildschirm hinzufügen, wenn dein Browser das anbietet. Ein Rechner im Heimnetz stellt die App bereit. Für Listen, Termine und Erinnerungen brauchst du keine Smart-Home-Sensoren.

![Zuhause. Cockpit im Dunkelmodus](./docs/images/cockpit-dark.png)

---

## Dokumentation

Die Dokumentation ist klar nach Zielgruppen und Themen getrennt:

| Dokument | Zielgruppe | Inhalte |
| --- | --- | --- |
| **[Benutzerhandbuch (`docs/USER_GUIDE.md`)](./docs/USER_GUIDE.md)** | Endanwender & Haushalt | Schnellstart, Tablet-Einrichtung, Standort & Gebetszeiten, spacedesk-Kopplung, alle 5 Features mit aktuellen Screenshots, Offline-Modus & Fehlerbehebung |
| **[Architektur & Datenworkflows (`docs/ARCHITECTURE.md`)](./docs/ARCHITECTURE.md)** | Architekten & Entwickler | Schichtenarchitektur, Mermaid-System- & Sequenzdiagramme, Offline-Caching, Datenschutz-Pipeline, Klima-Logik, spacedesk-Protokoll & SQLite-ER-Modell |
| **[Entwicklerhandbuch (`docs/DEVELOPER_GUIDE.md`)](./docs/DEVELOPER_GUIDE.md)** | Entwickler & Maintainer | Projektstruktur, vollständige REST-API-Referenz, Sensor-Webhook-Beispiele, Erweiterung von Providern & Routinen, Sicherheitskonzept & Testausführung |
| **[Web-Sync & Deployment (`docs/WEB_SYNC_DEPLOYMENT.md`)](./docs/WEB_SYNC_DEPLOYMENT.md)** | Multi-Geräte-Betrieb | Heimnetz-Echtzeit-Sync (SSE) zwischen PC, Tablet & Smartphone, lokaler QR-Code-Zugang, Heimnetz-Schutz & PWA-Installation |
| **[Feature-Backlog (`docs/FEATURE_BACKLOG.md`)](./docs/FEATURE_BACKLOG.md)** | Produkt & Entwicklung | Innovationsrunden mit fünf Agenten, Bewertungen, Top-5, Entscheidungen und Backlog-Status |

---

## Voraussetzungen — Was muss vorher installiert sein?

`Zuhause.` ist bewusst als **privates Heimnetz-Dashboard für dein eigenes WLAN** konzipiert (gemeinsame Haushalts-Datenbank `family.sqlite`, kein öffentliches Teilen im Internet). **Auf Handy und Tablet muss keine zusätzliche App (wie Tailscale oder VPN) installiert werden.**

| Gerät | Erforderlich | Optional (nur für Zusatzfunktionen) |
| --- | --- | --- |
| **Windows-PC (Host)** | **Python 3** (Standardbibliothek, keine `pip`-Pakete nötig) + einmalige Windows-Firewall-Freigabe für TCP-Port `8765` (privates Netzwerk) | *spacedesk Driver Console* (nur für Zweitbildschirm) |
| **Tablet & Smartphone** | **Nichts installieren** — nur ein normaler Browser (Chrome / Safari) im **selben WLAN** | *spacedesk Viewer App* (nur für Zweitbildschirm auf dem Tablet) |
| **Entwicklung / Tests** | Python 3 + optional **Node.js 18+** (nur zum Ausführen der JS-Tests) | Docker (nur für optionales Container-Deployment) |

---

## Schnellstart (Heimnetz / gleiches WLAN)

1. **Einmalig Windows-Firewall für das private WLAN freigeben** (PowerShell als Administrator):
   ```powershell
   New-NetFirewallRule -DisplayName "Zuhause Dashboard" -Direction Inbound -Protocol TCP -LocalPort 8765 -Action Allow -Profile Private
   ```
2. **Server starten:** `Starten.cmd` doppelklicken oder `python server.py` ausführen.
3. **Auf Handy & Tablet öffnen:** Die angezeigte `Zuhause. WLAN`-Adresse (z. B. `http://192.168.0.15:8765/#<SCHLÜSSEL>`) im Browser öffnen — alle Geräte im selben WLAN synchronisieren sofort in Echtzeit.

Auf einem Windows-PC mit Python genügt `Starten.cmd`. Wenn du deinen Laptop regelmäßig mitnimmst, kann ein alter PC als Server im Heimnetz bleiben. Dort kannst du Zuhause. direkt oder mit Docker betreiben. Mehr dazu in der [Anleitung zum Serverbetrieb](docs/WEB_SYNC_DEPLOYMENT.md#direktstart-oder-docker).

> **Heimnetz-Schutz (Standard aktiv):** Unter **⚙ Einrichten → Nur Geräte im selben WLAN/Heimnetz erlauben** stellt `Zuhause.` sicher, dass ausschließlich Geräte aus dem eigenen privaten WLAN/LAN zugreifen können.

---

## Funktionsübersicht

- **Standort, Wetter & Gebetszeiten:** Automatische Standorterkennung oder manuelle Ortsuche (Open-Meteo), 12h-/5-Tage-Vorhersage, 5 tägliche Gebetszeiten inkl. Sonnenauf-/untergang, Live-Countdown, 7 Berechnungsmethoden, Madhhab-Wahl (Standard / Hanafi) und optionale Benachrichtigungen (AlAdhan).
- **Zweitbildschirm (spacedesk):** Ein-Klick-Start der offiziellen spacedesk Android-App (`ph.spacedesk.beta`) oder des HTML5 Viewers, Live-Statusprüfung über TCP-Port `28252`, gespeicherte PC-Kopplung und automatische Wiederverbindung.
- **Intelligent Daily Briefing:** Automatische Tageszusammenfassung aus Wetter, Gebeten, Terminen und fälligen Wartungen.
- **Smart Climate & Ventilation Assistant:** Lüftungs-, Beschattungs- und Kondensationsanalyse auf Basis realer Wetterdaten und optionaler echter Innensensoren (`POST /api/sensors/reading`).
- **Intelligent Home Routines:** Konfigurierbare Abläufe für Zeitfenster, Gebetszeiten, Sonnenauf-/-untergang und Wetter.
- **Ambient Home Intelligence:** Kontextabhängige Anpassung (*Morgen*, *Tag*, *Abend*, *Nacht*), Hell-/Dunkelmodus, Display-Dimmung und ruhiger Ambient-Ruhemodus mit nächstem Gebet (Countdown) und nächstem Termin (Titel, Uhrzeit, Ort) – inklusive Privatsphäre-Schaltern für Gäste.
- **Zeitfenster-Finder & Tageshalo:** Schlägt das beste Fenster der nächsten 24 Stunden für Wäsche, Spaziergang oder Erledigungen vor – aus Regenprognose, Tageslicht, Gebetszeiten und Terminen – und zeigt den Tag als 24-h-Ring.
- **99 Namen Allahs im Ruhemodus:** Automatischer Wechsel alle fünf Minuten mit arabischer Schrift, deutsch lesbarer Transliteration, Bedeutung, Erklärung und Alltagsimpuls; Shuffle-Zyklus und Fortschritt bleiben lokal erhalten. [Quellen und Details](docs/REST_NAMES.md).
- **Resilienz-Zwilling:** Editierbare, gerätelokale Was-wäre-wenn-Ausfallprobe für Haushalts-Abhängigkeiten – mit Ursachenpfaden, eigenen Vorsorgenotizen und JSON-Sicherung; keine Live-Erkennung. [Discovery und Architektur](docs/DISCOVERY_2026_12_03.md).
- **Digital Home Memory:** Wiederkehrende Wartungen, Filterwechsel und Ablaufdaten mit Ein-Klick-Erledigung und vollständiger Historie.
- **Persönliche Begrüßung:** Jeder Bewohner legt einmal ein freiwilliges Profil auf einem beliebigen Gerät an. Die Bewohnerliste wird über den Heimserver synchronisiert. Ein Gerät mit eingeschalteter Kamera verarbeitet seine Bilder lokal und begrüßt die Person bei eindeutiger Zuordnung. Für den Kamerazugriff ist [HTTPS im Heimnetz](docs/WEB_SYNC_DEPLOYMENT.md#4-https-für-die-tablet-kamera) erforderlich.

---

## Tests ausführen

```powershell
python -m py_compile server.py backend/storage.py backend/providers.py backend/spacedesk.py backend/intelligence.py backend/lifecycle.py backend/sync.py backend/qrcode_svg.py
python -m unittest discover -s tests -v
node tests/test_quotes.cjs
node tests/test_frontend.cjs
node tests/test_restinfo.cjs
node tests/test_restnames.cjs
node tests/test_resilience.cjs
```

Die beiden Erweiterungen, Bewertungen und Testergebnisse stehen im [Abschlussbericht 2026-12-03](docs/ABSCHLUSS_2026_12_03.md). Optionaler echter Browsertest: `python tests/browser_features.py` (Playwright + Chromium nur für die Entwicklung erforderlich).
