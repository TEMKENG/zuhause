# Auftrag B – unabhängige Feature-Discovery und Umsetzung

> Historischer Produktbeleg vom 03.12.2026. Maßgeblich für den aktuellen Stand ist der Code.

## Erneute Bestandsaufnahme nach Auftrag A

Auftrag A ist implementiert und sein isolierter Test bestanden; 34 bestehende Python-Tests ebenfalls bestanden. Erneut verglichen: `FEATURE_BACKLOG.md`, Produktvision, Snapshot-Renderer, Klima/Wartungen/Routinen und Datenmodelle. Namensrotation ist **kein Kandidat**. Ausgeschlossen wurden insbesondere Zeitfenster/Halo, Übergaben, Vorratsrhythmus, Losgeh-Check, lernende Wartungen, Kamera-Layouts, Besuchsmodus, Datenfrische-Ampel, Snapshots/Undo und Klima-Gedächtnis. Keine dokumentierten Vorschläge werden als neue Idee umetikettiert.

**Methodik:** Diese Umgebung bietet keine Subagenten-Schnittstelle. Es gab daher keine tatsächlich gestarteten Agenten. Stattdessen fünf klar getrennte Rollen-Durchläufe; jede erste Sammlung wurde aus derselben Repository-Bestandsaufnahme entwickelt, ohne Ideen anderer Rollen als Eingabe zu verwenden. Das ersetzt keine unabhängigen menschlichen Gutachter. Erst Runde 2 betrachtet alle Sammlungen gemeinsam. Bewertungen sind begründete Produkturteile, keine gemessenen Nutzerergebnisse.

## Runde 1 – fünf Rollen, je drei Ideen

### Rolle 1 – Innovative Produktideen
- **P1 Resilienz-Zwilling:** Ein lokales, editierbares Abhängigkeitsmodell des Haushalts; „Was fällt indirekt aus, wenn Strom oder Wasser fehlt?“, mit Maßnahmen und nachvollziehbaren Wiederherstellungshebeln. Neu gegenüber Wartungen: Funktionsketten und Ausfallszenarien statt Fälligkeiten.
- **P2 Reparaturpass:** Teile-/Werkzeugkompatibilität für eigene Geräte; ein passendes Ersatzteil statt nur Erinnerung an Wechsel. Keine Kaufempfehlungen ohne gepflegte Daten.
- **P3 Raumvertrag:** Explizite Abstimmung konkurrierender Nutzungen eines gemeinsamen Raums (z. B. Arbeiten/Ruhe) mit zeitlich befristeten Vereinbarungen. Kein Anwesenheitsversprechen.

### Rolle 2 – AI und intelligente Automatisierung
- **I1 Entscheidungs-Labor:** Lokaler Mehrzielvergleich eigener Optionen mit Gewichten und Sensitivitätsanalyse; erklärt, wann eine andere Entscheidung gewinnen würde. Keine Cloud-KI erforderlich.
- **I2 Vergessensradar:** Frei gewählte Alltagsabläufe als Zustandsautomat, fehlende Schritte erkennen; nicht zeitgesteuerte Routine, aber hoher Pflegeaufwand.
- **I3 Gegenbeispiel-Tester:** Nutzer formuliert eine Haushaltsregel, ein lokaler Szenariotester zeigt Widersprüche zu anderen Regeln. Kein LLM-Verständnis behaupten; strukturierte Regeln nötig.

### Rolle 3 – Smart Home und Umgebung
- **S1 Sonnenfleck-Karte:** Aus Fensterausrichtung und Sonnenstand direkte Besonnung je Raum vorhersagen; neu gegenüber Wetter/Beschattung, benötigt Geometrie.
- **S2 Geräusch-Budget:** Lokale, explizit gestartete Pegelmessung und Zeitbudget für laute Tätigkeiten, keine Audioaufzeichnung; Mikrofonkalibrierung problematisch.
- **S3 Verbraucher-Pass:** Manuell gemessene Wattwerte zu Tätigkeiten kombinieren, Sicherungsbelastung transparent schätzen; keine echte Messung ohne Hardware.

### Rolle 4 – Persönlicher Assistent und Alltag
- **A1 Wiederanlauf-Kapsel:** Bei Unterbrechung einen lokalen Arbeitskontext sichern (nächster Schritt, Material, Gedanke), später genau dort weiterarbeiten. Anders als Notiz: strukturierter Wiederanlauf.
- **A2 Kapazitäts-Kompass:** Selbst eingeschätzte Energie mit Aufwandsstufen von Aufgaben abgleichen; keine Gesundheitsdiagnose.
- **A3 Dokumenten-Wegweiser:** Welche Unterlagen benötigt ein eigener Verwaltungsvorgang? Editierbare Vollständigkeitsgraphen statt bloßer Dateiablage; keine rechtliche Verbindlichkeit.

### Rolle 5 – UX, Interaktion und ungewöhnliche Konzepte
- **U1 Kausal-Leinwand:** Nutzer erkundet Datenbeziehungen durch Antippen eines „Warum?“-Pfades, keine erfundene Kausalität zwischen Wetter und Verhalten.
- **U2 Haptikfreie Gesten-Spur:** Große, selbst definierte Touch-Pfade als lokale Befehle; nicht Kamera-/Abstandserkennung, aber Fehlbedienungen möglich.
- **U3 Zwei-Zeithorizonte:** Verschiebbare „heute/in einem Jahr“-Ansicht für langfristige Folgen selbst gepflegter Entscheidungen, keine Zukunftsvorhersage.

## Bewertungsmatrix

Skala 1–10, höher besser. Gewichte: Innovation **25 %**, praktischer Mehrwert **25 %**, Zukunft **20 %**, Umsetzbarkeit **15 %**, Integration **10 %**, Datenschutz/Wartbarkeit **5 %**. Gesamt = gewichtete Summe; Runde 2 korrigiert die gleichen sechs Dimensionen nach Kritik. Begründungen siehe unter der Tabelle und im Rollenreview.

| Idee | Dimensionen R1 | Gesamt R1 | Dimensionen R2 | Gesamt R2 |
|---|---|---:|---|---:|
| P1 | 9/9/9/8/8/9 | 8.75 | 9/9/9/8/9/8 | 8.80 |
| P2 | 8/8/8/7/8/8 | 7.85 | 8/8/8/6/7/7 | 7.55 |
| P3 | 8/7/8/7/7/8 | 7.50 | 8/6/7/6/7/8 | 6.90 |
| I1 | 9/8/9/7/7/9 | 8.25 | 9/7/9/7/6/9 | 7.90 |
| I2 | 7/8/8/7/8/8 | 7.60 | 5/6/7/6/7/8 | 6.15 |
| I3 | 9/6/9/5/6/8 | 7.30 | 8/5/8/4/5/8 | 6.35 |
| S1 | 9/8/9/6/8/9 | 8.20 | 9/7/9/6/8/9 | 7.95 |
| S2 | 8/7/8/6/7/6 | 7.25 | 7/5/7/4/6/6 | 5.90 |
| S3 | 8/8/8/6/7/8 | 7.60 | 6/6/7/4/6/7 | 5.95 |
| A1 | 7/9/7/9/8/9 | 8.00 | 7/8/7/9/7/9 | 7.65 |
| A2 | 8/8/8/8/8/6 | 7.90 | 6/6/7/7/7/5 | 6.40 |
| A3 | 8/8/8/7/7/7 | 7.70 | 7/6/7/5/6/6 | 6.30 |
| U1 | 9/6/9/7/7/9 | 7.75 | 8/4/8/6/5/9 | 6.45 |
| U2 | 9/5/7/7/6/9 | 7.00 | 7/3/6/5/4/8 | 5.25 |
| U3 | 9/6/9/5/6/8 | 7.30 | 8/4/7/4/5/8 | 5.90 |

Runde-1-Begründungen: P1 verbindet bisher unmodellierte Ausfallketten mit konkreter Haushaltsvorsorge; manuelle Eingabe bleibt machbar. P2 löst reale Kompatibilitätsprobleme, aber Katalogpflege ist groß. P3 kollaborativ wertvoll, jedoch ohne echte Raumpräsenz. I1 hoher Zukunftswert, aber komplexe Gewichtungs-UX. I2 Mehrwert durch fehlende Schritte, aber nahe Routine-/Checklistenwelt. I3 anspruchsvoll und ohne Regelmodell nicht sprachlich möglich. S1 räumlich innovativ, Geometrie fehlt. S2 private Messung möglich, unkalibrierte Mikrofone schwächen Aussagen. S3 praktische Energieeinsicht, aber Netzspannungs-/Sicherungsannahmen nicht verlässlich. A1 sofort nützlich, relativ nah an Pinnwand/Tasks. A2 adaptive Auswahl, aber subjektive Selbsteingabe und gesundheitsnahe Daten. A3 klare Vollständigkeitsketten, aufwendige fachliche Aktualisierung. U1 spannend, aber Datenbeziehung ist keine Kausalität. U2 ungewöhnlich, jedoch geringe Auffindbarkeit. U3 neue Perspektive, ohne gepflegte Langzeitmodelle spekulativ.

## Runde 2 – gegenseitige Kritik (Rollenanalysen, keine echten Agenten)

Jede Rolle betrachtet alle zwölf fremden Ideen; eigene Vorschläge erhalten keine Sonderbehandlung.

1. **Produkt:** I1 als enger Optionenvergleich schärfen; I2 zu nahe Routine/Checkliste, I3 zu abstrakt. S1 nur mit Fenstereingabe ehrlich; S2 ohne kalibrierte dB-Angaben, S3 keine „sichere“ Last versprechen. A1 als Unterbrechungswerkzeug gut, A2 Gesundheitsanspruch streichen, A3 vorlagenfrei halten. U1 braucht echte Modellkanten, U2 wegen Fehlbefehlen ablehnen, U3 ohne Daten zu spekulativ. **Rang:** P1 > I1 > S1 > A1 > P2.
2. **Intelligenz:** P1 deterministisch statt „KI erkennt alles“; für mehrere Ausfälle marginalen Wiederherstellungsnutzen berechnen. P2 ohne Herstellerkatalog nur manuelle Relationen; P3 Konfliktlösung braucht Zustimmung. S1 Geometriefehler sichtbar machen, S2 keine Quellenklassifikation erfinden, S3 keine Stromkreissicherheit ableiten. A1 Wiederaufnahmepunkt statt generischer Notiz, A2 Selbstauskunft nicht trainierte Vorhersage, A3 inhaltliche Korrektheit unklar. U1 als nachvollziehbarer Graph möglich, U2 schwer testbar, U3 keine kausalen Folgen behaupten. **Rang:** P1 > I1 > S1 > P2 > A1.
3. **Smart Home:** P1 ohne Sensoren als **Planszenario**, nicht Echtzeitzustand kennzeichnen; Beispieldaten editierbar, keine medizinischen Empfehlungen. P2 Variantenproblem, P3 keine automatische Belegterkennung. I1 keine optimalen Entscheidungen garantieren; I2 manuelle Zustandswechsel, I3 unvollständiges Regelmodell. A1 gute Offline-Eignung, A2 nicht aus Klima auf Stimmung schließen, A3 laufender Inhaltspflegebedarf. U1 keine Pfeile aus Korrelationen, U2 überflüssig, U3 fehlendes Umweltmodell. **Rang:** P1 > S1 > I1 > P2 > A1.
4. **Alltag:** P1 muss konkrete eigene Notfallnotizen statt nur rote Punkte liefern; auch Internet- und Wasserausfall kombinieren. P2 Eintippaufwand, P3 soziale Aushandlung nicht automatisieren. I1 wenige Optionen statt Allzweckberater, I2 kann Schuldgefühl erzeugen, I3 geringe Alltagsfrequenz. S1 relevante Räume statt 3D-Spielerei, S2 Messmodus verständlich, S3 nur unverbindliche Verbrauchsrechnung. U1 nur mit handlungsfähigem Ergebnis, U2 Barrierefreiheit schlecht, U3 geringe Verlässlichkeit. **Rang:** P1 > A1 > I1 > P2 > S1.
5. **UX:** P1 braucht lesbare Karten, Status nicht nur Farbe, Abhängigkeitspfad als Text, keine unbedienbare Knotenwolke. P2 gute Scan-Hilfe fehlt, P3 separate Zustimmungsinteraktion. I1 Sensitivität anschaulich, I2 Zustandsautomation aufwendig, I3 zu technisch. S1 attraktive Visualisierung bei hoher Eingabehürde; S2 Mikrofonzustand sichtbar, S3 Warnung statt Messillusion. A1 nahe Notiz, A2 sensible Selbsteinschätzung, A3 kein Rechtsrat. **Rang:** P1 > S1 > I1 > A1 > P2. U1 nur als erklärendes Interaktionsmuster von P1 übernehmen, nicht als zweite ausgewählte Funktion.

**Aussortiert:** I2 (Redundanz), I3 (zu abstrakt), S2 (Kalibrierung/Nutzen), S3 (Sicherheitsillusion), A2 (Pflege/Privatsphäre), A3 (Fachpflege), U1 als eigenständiges Feature (kein Datennutzen ohne Modell), U2 (Fehlbedienung), U3 (Spekulation). P3 zurückgestellt: kollaborative UI und neue soziale Regeln nötig. Keine bloß umformulierte Idee aus dem alten Backlog wurde übernommen.

## Konsolidierte Top 5

1. **Resilienz-Zwilling (P1, 8,80):** Lokale Haushalts-Abhängigkeiten und kombinierbare Ausfallproben. Löst fehlenden Überblick über indirekte Folgen. Innovativ: kontrafaktische Simulation und marginale Wiederherstellungshebel, nicht Wartungsplan/Briefing. Voraussetzung: editierter gerichteter azyklischer Graph, Browser-Speicher. Einschränkungen: manuell gepflegtes Modell, keine Erkennung echter Ausfälle, keine Sicherheits-/Notfallgarantie.
2. **Sonnenfleck-Karte (S1, 7,95):** Raumbezogene direkte Besonnung statt nur Außentemperatur. Geometrie und Sonnenstandsrechnung nötig; Verschattung durch Nachbarbauten unbekannt. Mehrwert räumlich, nicht bloß neuer Lüftungszeitpunkt.
3. **Entscheidungs-Labor (I1, 7,90):** Kriteriengewichtung plus Sensitivität statt einfacher Empfehlungen. Rein lokale Nutzereingaben und Rechenmodell; subjektive Gewichte, nicht objektiv „optimal“.
4. **Wiederanlauf-Kapsel (A1, 7,65):** Unterbrochene Tätigkeit ohne erneutes Eindenken aufnehmen. Nutzt bestehendes Karten-/Formulardesign, benötigt neues strukturiertes Kontextmodell. Geringere Innovationshöhe, Nähe zur Pinnwand.
5. **Reparaturpass (P2, 7,55):** Gerätespezifische Teile-/Werkzeugbeziehungen, verhindert Fehlkäufe. Lokaler relationaler Katalog nötig; manuelle Kompatibilitätsfehler und hoher Kaltstartaufwand.

**Auswahl:** P1 gewinnt nicht wegen minimalem Aufwand (A1 wäre einfacher), sondern wegen eigenständigem Nutzen, zukünftiger Erweiterbarkeit zu echten Geräteabhängigkeiten und überprüfbaren Erklärungen ohne Cloud oder neue Hardware. U1 fließt nur als verständliche Darstellung der echten Abhängigkeitskanten ein.

## Technisches Konzept und Implementierungsplan (vor der Umsetzung)

1. Reines Modul `static/js/resilience.js`, CommonJS-Export für Tests. Begrenzung auf 50 Knoten und 20 Abhängigkeiten/Knoten; eindeutige IDs, keine Selbstbezüge, fehlenden Referenzen oder Zyklen. Graphauswertung memoisiert; begrenzte Wiederherstellungsberechnungen.
2. Modell pro Gerät: `{version: 1, nodes: [{id, label, dependsOn: [id], plan}], failed: [id]}`. Alle Abhängigkeiten sind **UND**-Voraussetzungen. Optionen/Redundanzen nur als freie Maßnahmennotiz, nicht als automatisch funktionierender Ersatz.
3. Simulation: direkt markierte Ausfälle, indirekt blockierte Knoten, vollständige Ursachenquellen und erklärender Pfad. Für jeden direkten Ausfall neu berechnen, wie viele indirekte Blockaden allein seine Behebung lösen würde; bei mehreren gleichzeitigen Ursachen darf das Ergebnis null sein.
4. Nutzung ohne externe Integration: ausdrücklich hypothetische Ausfallprobe. Strom/Wasser/Internet als Beispiel, frei pflegbare Einträge. Keine Gesundheits-/Elektrotechnik-Anleitungen; Nutzer hält eigene Zuständigkeiten/Kontakte fest.
5. UI: neue Cockpit-Karte mit aufklappbarem lokalem Editor, Touch-Checkboxen, Status-/Ursachentext und eigenen Maßnahmen; Einstieg mit Beispieldaten. Szenario zurücksetzen, Einträge speichern/löschen, JSON exportieren/importieren für manuelle Sicherung. Bestehende `card`, Buttons, Formstile und `textContent` wiederverwenden. Keine Änderung der Ruhemodus-Informationshierarchie.
6. Persistenz isoliert in `zuhause.resilience.v1`, validieren vor Übernahme, Fehler sichtbar, RAM-Fallback. Kein API-Endpunkt nötig; keine SSE-/SQLite-Synchronisation behaupten. Offline-Shell um Modul ergänzen. Keine Abhängigkeiten, Kameranutzung oder Hintergrundprozesse.
7. Automatisierte Modell-/Persistenz-/UI-Tests; gemeinsame Regression mit Ruhemodus, bestehender Frontend- und Backend-Suite. Responsive Browserprüfung soweit verfügbare Werkzeuge reichen; Grenzen ehrlich dokumentieren.
