# Feature-Backlog & Innovationsrunden — Zuhause.

> Historischer Backlog. Maßgeblich für den aktuellen Stand ist der Code; neue Ideen werden am Ende ergänzt.

Status-Legende: **Implementiert** · **Empfohlen** · **Zurückgestellt** · **Verworfen**

Bereits umgesetzte Grundfunktionen (siehe [Projektvision](projektvision.md)): Standort, Wetter, Gebetszeiten, Zweitbildschirm (spacedesk), Tagesbriefing, Klima-/Lüftungsassistent, Routinen, Ambient-Modi, Digital Home Memory, Live-Sync, QR-Kopplung, HTTPS, Bewohnerbegrüßung.

---

## Innovationsrunde 2026-12-01

### Ausgangslage (Repository-Analyse)

- Local-first: Python-Stdlib-Server + SQLite, Vanilla-JS-PWA, Provider Open-Meteo und AlAdhan mit Offline-Cache, SSE-Live-Sync.
- Vorhandene, aber kaum kombinierte Daten: stündliche Wetterprognose (24 h), Sonnenzeiten, Gebetszeiten, Termine, `memory_history`.
- Lücken: Termine ohne Ort/Ganztägigkeit/Absage-Status; Ruhemodus zeigte das nächste Gebet nur als Nebenzeile und keinen Termin; nach Isha wurde die Fajr-Zeit des laufenden Tages für morgen angenommen.
- Parallel umgesetzt (Pflichtauftrag, **keine** Innovation): Ruhebildschirm mit nächstem Gebet und nächstem Termin plus Privatsphäre-Schaltern.

### Die fünf Agenten

Echte, parallel gestartete Subagents mit getrennten Perspektiven; Runde 2 erhielt jeder die vollständige Ideensammlung aller anderen.

| Agent | Rolle |
|---|---|
| 1 | Smart Home Product Strategist & Productivity Expert |
| 2 | Future Innovation & Intelligent Systems Researcher |
| 3 | Premium UX/UI & Interaction Designer |
| 4 | Software Architect & Data Intelligence Engineer |
| 5 | Critical Reviewer, Security & Quality Engineer |

### Runde 1 – 17 Ideen (Selbstbewertung, gewichtet 25/20/20/15/10/10)

| ID | Idee | Agent | Wert |
|---|---|---|---:|
| A1 | Dienstplan & „Für dich“-Übergabe (faire Rotation, Begrüßung nennt Dienst) | 1 | 8,35 |
| A2 | Vorrats-Rhythmus (lernende Einkaufsliste, Laden-Modus) | 1 | 8,15 |
| A3 | Losgeh-Check & Ankommen-Karte | 1 | 8,05 |
| B1 | Flaschenpost (Nachricht an erkannte Person) | 2 | 8,35 |
| B2 | Gelegenheitsfenster (bester Zeitpunkt für Erledigungen) | 2 | 8,20 |
| B3 | Rhythmus-Spiegel (reale vs. geplante Wartungsintervalle) | 2 | 7,70 |
| B4 | Aufbruchs-Check (gesprochene Kurzhinweise) | 2 | 7,25 |
| C1 | Tageshalo (24-h-Ring um die Uhr) | 3 | 8,35 |
| C2 | Nah/Fern-Modus (Layout nach Abstand per Kamera) | 3 | 7,65 |
| C3 | Lichtsaum (Farbsaum für das wichtigste Anliegen) | 3 | 7,90 |
| C4 | Daumen-Quittung (Abhaken im Ruhemodus) | 3 | 7,40 |
| D1 | Klima-Gedächtnis (Sensor-Zeitreihe, Lüftungswirkung) | 4 | 7,20 |
| D2 | Gelernter Haushaltsrhythmus | 4 | 8,05 |
| D3 | Zeitfenster-Finder (Profile, Sliding Window, kein neues Schema) | 4 | 8,40 |
| E1 | Diskret-Markierung / Besuchsmodus | 5 | 7,90 |
| E2 | Geräte-Schlüsselbund mit Widerruf | 5 | 7,10 |
| E3 | Rettungsanker (Undo + Snapshots) | 5 | 7,10 |
| E4 | Vertrauensampel (Datenfrische) | 5 | 7,35 |

### Runde 2 – Kernergebnisse des gegenseitigen Reviews

- **Duplikate:** B2 = D3 (alle fünf); A2 ≈ B3 ≈ D2; A3 ≈ B4; A1 ≈ B1 (gleiches Muster „Zustellung an erkannte Person“).
- **Einstimmig aussortiert:** C2 Nah/Fern – Dauerkamera für eine Layoutfrage, unzuverlässige Abstandsschätzung.
- **Übertriebene Versprechen:** „Bester Einkaufszeitpunkt“ (Öffnungszeiten unbekannt), „offene Fenster“ im Losgeh-Check (keine Kontaktsensoren), „lernt“ bei Rhythmus-Ideen (Kaltstart über Wochen, `items` ohne Zeitstempel), Kamera-Zustellung bei B1 (falsche Person, Text liegt ohnehin in jedem Snapshot).
- **Kombinationen:** C1 als Anzeige für D3; C4 + Undo aus E3; E1 als Verallgemeinerung der Ruhebildschirm-Schalter.
- **Korrektur durch den Koordinator:** Eine Annahme aus Runde 2, der Provider lade keine Stundenwerte, traf nicht zu – `precipitation_probability` stündlich ist bereits vorhanden.

| Agent | Platz 1 (Runde 2) | Wert |
|---|---|---:|
| 1 | Zeitfenster-Finder (B2+D3), knapp vor Tageshalo (8,30) | 8,40 |
| 2 | Tageshalo + Zeitfenster-Finder | 8,60 |
| 3 | Tageshalo + Zeitfenster-Finder | 8,60 |
| 4 | Zeitfenster-Finder angezeigt im Tageshalo | 8,80 |
| 5 | Tageshalo (+ E1-Maskierung); Zeitfenster-Finder Platz 3 (7,6) | 8,25 |

### Finale Top 5 (konsolidiert, Mittel der Runde-2-Werte)

| # | Idee | Wert | Nutzen | Kritische Einwände | Status |
|---|---|---:|---|---|---|
| 1 | **Zeitfenster-Finder + Tageshalo** (D3+B2+C1) | 8,5 | Konkrete Uhrzeit statt drei Kacheln im Kopf zu kombinieren; Tag auf einen Blick | Prognoseunsicherheit, Termine ohne Dauer, Ring bei vielen Daten unruhig | **Implementiert** |
| 2 | Losgeh-Check (A3+B4, Quittung C4) | 7,6 | Wichtiges genau beim Verlassen | Wann „geht“ jemand? Ohne Kamera nur per Zeitfenster/Tipp; Überschneidung Briefing | **Empfohlen** |
| 3 | Haushaltsrhythmus (A2+B3+D2) + Daumen-Quittung | 7,4 | Glaubwürdige Intervalle, weniger Tippen | Kaltstart, Textnormalisierung, `item_log` nötig; B3-Teil sofort machbar | **Empfohlen** (mit B3 beginnen) |
| 4 | Diskret-/Besuchsmodus (E1) | 7,35 | Tablet bleibt bei Besuch nutzbar | Sichtschutz, keine Sicherheit; Settings-Basis teilen | **Empfohlen** (Ruhebildschirm-Schalter sind der erste Baustein) |
| 5 | Persönliche Übergabe (A1+B1) | ≈7,0 | Aufgaben/Nachrichten für eine Person | Erkennungsfehler, Fairness-Konflikte, Schemaänderungen; von drei Agenten aussortiert | **Zurückgestellt** |

Weitere Entscheidungen: C3 Lichtsaum **zurückgestellt** (als Akzent im Halo denkbar) · D1 Klima-Gedächtnis **zurückgestellt** (nur mit echten Sensoren) · E2 Geräte-Schlüsselbund und E3 Undo/Snapshots **empfohlen** als Härtung, nicht als Innovation · E4 Vertrauensampel **zurückgestellt** (als Halo-Hinweis denkbar) · C2 Nah/Fern **verworfen**.

### Ausgewählte Funktion & Begründung

**Zeitfenster-Finder mit Tageshalo.** Einziger Vorschlag, den alle fünf Agenten unter ihre Top 3 setzten; verknüpft erstmals vorhandene Daten (Regen je Stunde, Tageslicht, Gebetszeiten, Termine) zu einer neuen Aussage; ohne Kamera, Cloud, KI oder neues Datenbankschema; als reine Funktion vollständig testbar. Bewusste Abgrenzung: Der Tageshalo steht als Cockpit-Karte, nicht im Ruhemodus, weil dort laut Vorgabe Uhr, Gebet, Termin und Wetter Vorrang haben.

### Umsetzung (implementiert & getestet)

- `backend/intelligence.py`: `TIME_WINDOW_PROFILES`, `collect_busy_intervals()`, `find_time_windows()`.
- `server.py`: Snapshot-Feld `time_windows`.
- `static/js/timewindows.js`, `index.html` (Karte „Wann passt es heute?“), `static/css/app.css`.
- Tests: `tests/test_rest_and_windows.py` (TestTimeWindowFinder), `tests/test_restinfo.cjs` (Halo-Modell).

### Offene Punkte zum Gewinner

- Lüftungs-`best_window` aus `analyze_climate()` als Profil in den Finder überführen (eine Fensterlogik statt zwei). **Empfohlen**
- Routine-Trigger `good_window` (z. B. „Erinnere mich, wenn das Wäschefenster beginnt“). **Empfohlen**
- Termin-Dauer erfassen statt pauschal 60 Minuten. **Empfohlen**
- Eigene Profile in den Einstellungen anlegen. **Zurückgestellt**

---

## Innovationsrunde 2026-12-03 – unabhängiger Auftrag B

Vollständige Repository-Abgrenzung, **fünf getrennte Rollenanalysen (keine echten Subagenten in dieser Umgebung)**, 15 Ideen, gewichtete Bewertungsmatrix 25/25/20/15/10/5, gegenseitige Kritik und technische Planung: [Discovery 2026-12-03](discovery-2026-12-03.md).

| Rang | Idee | Runde 1 | Runde 2 | Status |
|---|---|---:|---:|---|
| 1 | Resilienz-Zwilling | 8,75 | 8,80 | **Implementiert** – lokale Haushalts-Abhängigkeitsgraphen, kombinierte Ausfallprobe, Ursachenpfade, Behebungsvergleich, eigene Maßnahmen, Editor und JSON-Sicherung |
| 2 | Sonnenfleck-Karte | 8,20 | 7,95 | **Zurückgestellt** – Fenstergeometrie/Verschattung fehlen |
| 3 | Entscheidungs-Labor | 8,25 | 7,90 | **Empfohlen** als spätere unabhängige Untersuchung, nicht implementiert |
| 4 | Wiederanlauf-Kapsel | 8,00 | 7,65 | **Zurückgestellt** – Nähe zu Notizen begrenzen |
| 5 | Reparaturpass | 7,85 | 7,55 | **Zurückgestellt** – Katalogpflege/Kompatibilität |

Raumvertrag **zurückgestellt**; Vergessensradar, Gegenbeispiel-Tester, Geräusch-Budget, Verbraucher-Pass, Kapazitäts-Kompass, Dokumenten-Wegweiser, Gesten-Spur und Zwei-Zeithorizonte **verworfen für diese Runde** (Gründe im Review). Kausal-Leinwand als eigenständige Idee **verworfen**; verständliche Erklärung realer Modellkanten als Teil des Gewinners umgesetzt. Frühere Backlog-Einträge bleiben in ihrem bisherigen Status: diese Runde hat sie nicht erneut als Innovation ausgewählt.

Separater Pflichtauftrag A, **kein Discovery-Gewinner**: 99 Namen Allahs im Ruhemodus **implementiert**, siehe [99 Namen im Ruhemodus](../entwickler/namen-im-ruhemodus.md). Die alten Ruhemodus-/Grundfunktionsbeschreibungen sind um diese verbindliche Erweiterung zu ergänzen; Gebet, Termin und Wetter bleiben unverändert vorhanden.

### Nächste Schritte zum neuen Gewinner
- Optionale geräteübergreifende Speicherung mit expliziter Einwilligung und Konfliktauflösung: **Zurückgestellt**.
- Echte Redundanzen (ODER-Gruppen, geprüfte Ersatzversorgung) statt nur UND-Kanten: **Empfohlen**, benötigt neues Modell und Tests.
- Freiwillige, überprüfte Geräteanbindung: **Zurückgestellt**, aktuell keine automatische Ausfallerkennung.

## Innovationsrunde 2026-12-14

Fünf echte, gestaffelt eingesetzte Agenten lieferten 23 Vorschläge. Alle fünf bewerteten anschließend sämtliche 16 konsolidierten Konzepte. Rangpunkte je Liste von 5 bis 1, bei Gleichstand zählt die Zahl der Nennungen.

| Rang | Konzept | Punkte | Status und wichtigster Einwand |
|---|---|---:|---|
| 1 | [Gemeinsam fertig](../benutzer/funktionen.md#gemeinsam-fertig) | 25 | **Implementiert**. Feste Starts, eine Person und parallele Wartephasen. Keine Hintergrundgarantie. |
| 2 | Offline-Einkaufsabgleich | 16 | **Empfohlen**. Versionskonflikte mit Löschungen einzeln auflösen. |
| 3 | Terminpaket verschieben | 8 | **Empfohlen**. Vier Nennungen. Erfordert atomare Änderungen und Kollisionsvorschau. |
| 4 | Bewegliche Boxen finden | 8 | **Empfohlen**. Drei Nennungen. Fundorte müssen beim Umräumen aktuell bleiben. |
| 5 | Lernpensum mit Ausnahmetagen | 6 | **Empfohlen**. Überlastung nach Ausfällen kennzeichnen. |

**Empfohlen** sind außerdem Netzfreigaben je Dienst. **Zurückgestellt** sind Zuschnitt aus Restmaterial, Möbelstellprobe, Prognoseänderungen, Lückentexte, Ladenkombinationen, alternative Aufgabengruppen und Sicherungsprobe. **Verworfen** als eigenständige Funktionen sind stille Antwortkarten (Zustellung unsicher), Zeitumstellungsprüfung (besser im Terminformular) und Kistenpassung (Einführweg ungeprüft).

Der [Rückwärtsplaner](../entwickler/architektur.md#gemeinsam-fertig) löst ein anderes Problem als die Suche nach freien Wetterfenstern. Er koordiniert aktive Arbeit für ein vorgegebenes Ziel und berücksichtigt bereits verstrichene Zeit.
