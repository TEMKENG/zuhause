# Abschlussbericht – Zuhause., 03.12.2026

## Ausgangslage und Arbeitsweise

Direkt im bestehenden Repository gearbeitet. Der Ausgangszustand auf `develop` war sauber. Architektur, vorhandene Funktionen, Datenmodelle, zeitgesteuerte Abläufe, Persistenz, UI, Tests und Dokumentation sowie die vollständige bestehende Innovationsrunde im Backlog wurden berücksichtigt. Kurze Bestandsaufnahme: [REST_NAMES.md](REST_NAMES.md), erneute Analyse vor Discovery: [DISCOVERY_2026_12_03.md](DISCOVERY_2026_12_03.md).

Arbeitsbranch: **`feat/rest-names-and-discovery`** nach der vorhandenen `feat/*`-Konvention. Ein gemeinsamer Arbeitsbranch erlaubt die Prüfung beider unabhängigen Änderungen ohne Zwischencommits; fachlich getrennte Module, Tests und Berichte. Keine Commits, kein Push, kein Merge, kein Deployment; produktive Datenbank und Zugangsschlüssel unverändert.

## Teil A – Ruhemodus

### Veränderungen

- Zentrale, unveränderliche Liste mit **allen 99 Namen**, jeweils Arabisch, deutsch lesbarer Transliteration, deutscher Bedeutung, kompakter Erklärung und praktischem Alltagsimpuls.
- Ruhige zusätzliche Anzeige im vorhandenen Ruhemodus, ohne Uhr, Wetter, Gebete, Termine oder Pinnwand zu ersetzen. Arabisch groß, RTL und als arabischer Text ausgezeichnet; sanftes Einblenden, reduzierte Bewegung respektiert. Bei kleinen Displays scrollbar.
- Keine neue Bedienhandlung oder Untermenüs nötig.

### Fünfminütige Rotation

`restnames.js::INTERVAL_MS = 300000`. Beim Aktivieren ein einzelner Timeout und Sichtbarkeits-/Fokuslistener. Normale Render-/Snapshot-Aktualisierungen verändern die Auswahl nicht. Beim Verlassen werden der Timeout und die aktiven Listener entfernt, die Restzeit wird gespeichert. Erneutes Öffnen setzt denselben Namen mit Restzeit fort.

Versteckte Tabs benötigen keinen laufenden Namenstimer. Bei Rückkehr wird die Deadline mit dem aktuellen Zeitstempel verglichen. Auch nach Stunden Geräteschlaf wird **einmal** weitergeschaltet und der neue Name volle fünf Minuten angezeigt, statt ungelesene Namen zu überspringen. Rückwärts gestellte Uhr und beschädigte/gesperrte Speicherung besitzen Fallbacks.

### Auswahl und Speicherung

Fisher-Yates-Shuffle-Bag: Jeder Name erscheint einmal pro Zyklus, erst danach neue Mischung. Unmittelbare Wiederholung an der Zyklusgrenze wird durch Tausch verhindert. `zuhause.restNames.v1` im Browser speichert Version, Bag, Index, Restzeit und aktive Deadline; vollständige Validierung vor Wiederverwendung. Ohne verfügbaren Speicher funktioniert die Anzeige im RAM, dann ohne dauerhaften Fortschritt. Keine Serverübertragung und kein gemeinsamer Fortschritt mehrerer Geräte.

### Quellen

- Islamic Relief Worldwide: [99 Names of Allah](https://islamic-relief.org/99-names-of-allah-al-asma-ul-husna/), vollständige Tabelle am 03.12.2026 erfolgreich abgerufen und abgeglichen.
- Koran, u. a. 7:180, 59:22–24, 112:1–4, 57:3, 24:35; **59:22–24 zusätzlich erfolgreich als arabischer Primärtext über Quran.com API v4 geprüft**.
- Überlieferung zur Zahl 99: Sahih al-Bukhari 2736 als Quellenverweis; der direkte Onlineabruf von Sunnah.com war blockiert und wird nicht als erfolgreich verifiziert dargestellt.

Arabische Präsentationsformen und auffällige Vokalzeichenartefakte der Referenztabelle bereinigt; Anzeige bewusst ohne Vokalzeichen. Transliteration deutsch angenähert, keine Audio-/Aussprachegarantie. Bedeutungen und Alltagsimpulse sind redaktionelle Hilfen, keine neuen religiösen Aussagen über garantierte Wirkungen oder vorgeschriebene Rezitationszahlen. Die verbreitete Aufzählung ist nicht die einzige gelehrte Zusammenstellung; fachgelehrte Schlussprüfung empfohlen. Ausführliche Quellen-/Redaktionshinweise: [REST_NAMES.md](REST_NAMES.md).

## Teil B – neue futuristische Funktion

### Fünf Rollen und 15 Ideen

Keine Subagenten-Schnittstelle vorhanden; **fünf getrennte Rollenanalysen**, nicht fünf behauptete echte Agenten.

| Rolle | Erste eigenständige Ideensammlung |
|---|---|
| Innovative Produktideen | Resilienz-Zwilling; Reparaturpass; Raumvertrag |
| AI und intelligente Automatisierung | Entscheidungs-Labor; Vergessensradar; Gegenbeispiel-Tester |
| Smart Home und Umgebung | Sonnenfleck-Karte; Geräusch-Budget; Verbraucher-Pass |
| Persönlicher Assistent und Alltag | Wiederanlauf-Kapsel; Kapazitäts-Kompass; Dokumenten-Wegweiser |
| UX, Interaktion und ungewöhnliche Konzepte | Kausal-Leinwand; haptikfreie Gesten-Spur; Zwei-Zeithorizonte |

Die Namensrotation war kein Kandidat. Ebenso wurden vorhandene, geplante und verworfene Ideen der vorigen Runde nicht als neue Innovation ausgegeben.

### Bewertung in zwei Runden

Alle 15 Ideen wurden auf sechs Dimensionen mit 1–10 bewertet: Innovation 25 %, Mehrwert 25 %, Zukunft 20 %, Umsetzbarkeit 15 %, Integration 10 %, Datenschutz/Wartbarkeit 5 %. Runde 2 enthält für jede Rolle Kritik an allen zwölf fremden Ideen, konkrete Verbesserungen und eine erneute Rangliste. Die Matrix enthält für jede Idee die sechs Einzelwerte und beide Gesamtergebnisse; nachvollziehbare Begründungen stehen daneben.

Aussortiert wurden insbesondere vermeintlich intelligente Funktionen ohne belastbares Datenmodell, redundante Checklisten, unkalibrierte Messungen, spekulative Prognosen und Interaktionen mit geringem Alltagsnutzen. Ergebnis:

| Top 5 | Runde 1 | Runde 2 | Entscheidung |
|---|---:|---:|---|
| **Resilienz-Zwilling** | 8,75 | **8,80** | **Implementiert** |
| Sonnenfleck-Karte | 8,20 | 7,95 | Zurückgestellt: Geometrie/Verschattung |
| Entscheidungs-Labor | 8,25 | 7,90 | Für spätere Untersuchung empfohlen |
| Wiederanlauf-Kapsel | 8,00 | 7,65 | Zurückgestellt: Nähe zu Notizen |
| Reparaturpass | 7,85 | 7,55 | Zurückgestellt: Kompatibilitäts-/Katalogpflege |

Vollständige Beschreibung von Problem, Neuigkeitswert, Mehrwert, Voraussetzungen und Grenzen aller Top 5: [Discovery-Bericht](DISCOVERY_2026_12_03.md).

### Warum dieser Gewinner?

Bisher konnte die App Wartungsfälligkeiten und Empfehlungen aus vorhandenen Wetter-/Termindaten ableiten. Es fehlte ein explizites Modell, **welche Tätigkeiten von welchen Versorgungen und Geräten abhängen und welche indirekten Folgen ein kombinierter Ausfall hätte**. Der Resilienz-Zwilling ergänzt diese eigenständige Fähigkeit mit überprüfbaren Ursachen und Gegenfaktum-Berechnungen. Er ist ohne Hardware, Cloud-KI oder zusätzliche Laufzeitabhängigkeiten realistisch nutzbar. Die einfachere Wiederanlauf-Kapsel wurde bewusst nicht bevorzugt.

### Umsetzung

- Neue Cockpit-Karte **Resilienz-Zwilling**, aufklappbar, über bestehende Widget-Einstellungen ausblendbar.
- Editierbare Beispielkonfiguration (Strom, Wasser, Internet, Router, Kühlschrank, Kochen, Online-Arbeit, Heimserver). Sie ist ausdrücklich eine Annahme, keine automatisch erkannte Wohnung.
- Anlegen, Bearbeiten und Löschen mit klaren Validierungsfehlern; eigene Maßnahmen-/Kontakt-/Vorsorgenotizen; alle Voraussetzungen als **UND**-Kanten.
- Kombinierbare hypothetische Ausfälle, textuelle Statusanzeigen, transitive Ursachenpfade. Keine Behauptung echter Sensor-/Geräteintegration.
- Gegenfaktum je direktem Ausfall: Welche indirekten Blockaden verschwinden, wenn nur dieser Ausfall aufgehoben wird? Bei mehreren fehlenden Voraussetzungen kann die Zahl null sein. **Keine Notfall-/Sicherheitspriorität**.
- Gerätelokale Persistenz (`zuhause.resilience.v1`), kopierbare JSON-Sicherung und validierter, bestätigter Import. Fehlerhafte Importe überschreiben nichts. Speicherfehler sichtbar, RAM-Betrieb bleibt möglich.
- Reine Modelllogik getrennt von Browser-UI, sichere DOM-Textausgabe, azyklischer Graph mit maximal 50 Einträgen und je 20 Voraussetzungen. Memoisierung und auf eine Erklärung pro eindeutiger Ursache begrenzte Pfade verhindern exponentielle Pfadausgabe.
- PWA-Shell-Cache v8 für beide Features. Keine neuen Backend-Endpunkte, Datenbanktabellen, externen Dienste oder Hintergrundschleifen.

## Geänderte und neue Dateien

### Auftrag A
- **Neu:** `static/js/allah-names.js`, `static/js/restnames.js`, `tests/test_restnames.cjs`, `docs/REST_NAMES.md`.

### Auftrag B
- **Neu:** `static/js/resilience.js`, `static/js/resilience-ui.js`, `tests/test_resilience.cjs`, `docs/DISCOVERY_2026_12_03.md`.
- **Geändert:** `static/js/app.js` (bestehende Widget-Einstellung).

### Gemeinsame Integration und Qualitätssicherung
- `index.html`, `static/css/app.css`, `static/sw.js`.
- **Neu:** `tests/browser_features.py`, dieser Bericht `docs/ABSCHLUSS_2026_12_03.md`.
- `README.md`, `docs/USER_GUIDE.md`, `docs/DEVELOPER_GUIDE.md`, `docs/ARCHITECTURE.md`, `docs/FEATURE_BACKLOG.md`.
- `.github/workflows/ci-deploy.yml`: die beiden neuen Node-Suites in die bestehende Teststufe aufgenommen; keine Workflow-Ausführung/Deployment gestartet.

## Ausgeführte Tests und Ergebnisse

| Prüfung | Ergebnis |
|---|---|
| `python3 -m py_compile server.py backend/*.py tests/browser_features.py` | Bestanden |
| `python3 -m unittest discover -s tests -q` | **34 Tests bestanden** |
| `node tests/test_quotes.cjs` | Bestanden: bestehende Pinnwandrotation |
| `node tests/test_frontend.cjs` | Bestanden: **15 Module**, API/Cache, Bewohnerregeln |
| `node tests/test_restinfo.cjs` | Bestanden: Gebete/Termine, DST, Datenschutz, 30-h-Lauf, Tageshalo |
| `node tests/test_restnames.cjs` | Bestanden: 99 vollständige/eindeutige Namen, Schriftfelder, 5-Minuten-Grenze, stabile Anzeige, Shuffle, Persistenz, Ressourcenabbau, Hintergrund, beschädigter/gesperrter Speicher |
| `node tests/test_resilience.cjs` | Bestanden: transitive Folgen, mehrere Ursachen, Wiederherstellungsvergleich, Zyklen/ungültige Referenzen, Bearbeiten, Persistenz und Fallbacks |
| Dichtes 50-Knoten-Modell | Bestanden, etwa **2,5 ms** in einem abschließenden Lauf; Einzelmessung, kein Gerätebenchmark |
| `python tests/browser_features.py` mit Chromium | **Bestanden**: tatsächliche UI, Anlegen/Bearbeiten/Löschen, Kreisfehler, Wiederladen, literaler XSS-Testtext, JSON-Import/-Export, Offline-Aktionen |
| Gemeinsamer Chromium-Test | **Bestanden**: echte 5-Minuten-Konfiguration mit virtueller Browseruhr, stabile Anzeige während normaler App-Ticks, Pause beim Verlassen, unabhängiger Resilienz-Zustand |
| Responsive Geometrie | **Bestanden**: 1280×800, 800×1280, 390×844, 1024×600; keine Überlagerung von Uhr, Gebets-/Terminkarten und Namensbereich, keine horizontale Überbreite; arabische Schrift mindestens 38 px |
| Echter Service Worker + Offline-Neuladen | **Bestanden**: gecachte Shell/Module, Namensanzeige und gespeichertes Resilienz-Modell ohne Netz verfügbar |
| Browser-JavaScript-Fehler | **Keine** im Integrationstest |
| `git diff --check` | Bestanden |

Die Node-Tests liefen hier über die vorhandene Windows-Node-Laufzeit v26.13.0, da unter WSL kein Linux-`node` installiert war. Python-Suite unter Python 3.14; optionaler Browsertest in isolierter Python-3.12-/Playwright-Umgebung mit Chromium 159. Fehlende Linux-Browserbibliotheken wurden nur in einem temporären Verzeichnis entpackt, nicht im System installiert. Reguläre App-/CI-Laufzeit erhält keine Playwright-Abhängigkeit.

Die bestehende Python-Suite gibt unter Python 3.14 `ResourceWarning` zu temporären `HTTPError`-Objekten aus; auch der Baseline-Lauf vor Auftrag B zeigte diese Warnungen. Alle Tests bestehen. Die optionalen Browserprüfungen benutzen feste Test-API-Daten, keinen Live-Wetterdienst und keine produktive Datenbank. Die Service-Worker-Offline-Prüfung entfernt die API-Fixtures vor dem Offline-Neuladen, damit kein scheinbarer Netzbetrieb durch Testantworten entsteht.

## Bekannte Einschränkungen und nächste Schritte

1. **Echtes Zielgerät:** Kein physisches Tablet angeschlossen. Chromium-Layouts wurden automatisiert geometrisch geprüft; tatsächliche Schriftverfügbarkeit, Lesbarkeit aus Wandabstand, Akkuverhalten und gerätespezifischer Standby benötigen einen Test am Gerät. Keine neue behauptete Burn-in-Garantie.
2. **Religiöse Redaktion:** Eine fachgelehrte Schlussprüfung aller deutschen Erläuterungen ist sinnvoll. Die Aussprache bleibt eine Näherung; Audio wurde nicht angefordert/integriert.
3. **Lokale Daten:** Fortschritt und Resilienz-Modell gehören dem jeweiligen Browser, sind nicht verschlüsselt, nicht Bestandteil des Server-Backups und nicht geräteübergreifend synchronisiert. Löschen von Browserdaten löscht sie. Gleichzeitiges Bearbeiten mehrerer Tabs ist nicht konfliktaufgelöst; zuletzt gespeicherter Stand gewinnt.
4. **Resilienzmodell:** Nur explizite UND-Abhängigkeiten; keine Kapazitäten, Zeiten, Wahrscheinlichkeiten, automatisch aktivierten Alternativen oder medizinischen/elektrischen Sicherheitszusagen. Notizen und Beispiele ersetzen keine offiziellen Notfallhinweise.
5. **Offline:** Erst nach erfolgreichem Laden/Caching nutzbar; Browser dürfen Cache/Speicher entfernen. Ohne Server fehlen Live-Daten und Haushalts-Sync.
6. **Weiterentwicklung:** Echte ODER-/Redundanzgruppen mit transparenten Tests, optionaler einwilligungsbasierter Sync, danach nur tatsächlich verfügbare und verifizierte Geräteanbindungen. Backlog entsprechend aktualisiert.
