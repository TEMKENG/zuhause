# Projekt: Zuhause. – Intelligentes Home-Dashboard für Tablets

> Ursprüngliche Produktvision. Maßgeblich für den aktuellen Stand ist der Code.

## 1. Produktvision

Entwickle `Zuhause.` zu einem modernen, intelligenten Home-Dashboard, das auf einem Tablet dauerhaft verfügbar ist und als zentrale Informations- und Steuerungsoberfläche für mein Zuhause dient.

Die Anwendung soll nicht einfach nur Informationen anzeigen, sondern meinen Alltag aktiv erleichtern, wichtige Ereignisse vorausschauend erkennen und verschiedene Funktionen meines digitalen Zuhauses miteinander verbinden.

Das Tablet verfügt über eine permanente Internetverbindung. Nutze diese Möglichkeit sinnvoll für aktuelle Daten, automatische Aktualisierungen und die Integration externer Dienste.

Die Benutzeroberfläche soll hochwertig, futuristisch, minimalistisch und intuitiv sein. Sie soll sich wie ein modernes Smart-Home-Cockpit anfühlen.

## 2. Standortbasierte Informationen

Die Anwendung soll meinen aktuellen Standort automatisch erkennen und darauf basierend relevante Informationen bereitstellen.

**Temperatur und Wetter**
- Aktuelle Außentemperatur anhand meiner Position anzeigen.
- Wetterbedingungen und Wettervorhersage integrieren.
- Temperatur, Niederschlag und Wetterveränderungen automatisch aktualisieren.
- Wetterinformationen übersichtlich auf dem Dashboard darstellen.

**Gebetszeiten**
- Die fünf täglichen Gebetszeiten anhand meiner aktuellen geografischen Position bestimmen.
- Automatische Anpassung bei einer Standortänderung.
- Countdown bis zum nächsten Gebet anzeigen.
- Sonnenaufgang und Sonnenuntergang berücksichtigen.
- Unterschiedliche Berechnungsmethoden und Madhhab-Einstellungen unterstützen.
- Optional Benachrichtigungen zu den Gebetszeiten ermöglichen.

Die App soll beim ersten Start die notwendige Standortfreigabe einholen. Wenn der Standort nicht verfügbar ist, muss eine manuelle Ortsauswahl möglich sein.

Achte auf den verantwortungsvollen Umgang mit Standortdaten.

## 3. Zweitbildschirm mit spacedesk

Integriere eine Funktion namens **„Zweitbildschirm“**.

Beim Anklicken soll Folgendes passieren:

1. Die Anwendung startet den `spacedesk Viewer` auf dem Tablet.
2. Die Verbindung zum konfigurierten Computer wird hergestellt.
3. Der Computerbildschirm wird auf dem Tablet dargestellt.
4. Der Verbindungsstatus wird in `Zuhause.` angezeigt.
5. Bei Verbindungsabbrüchen soll eine erneute Verbindung möglich sein.

Zusätzliche Anforderungen:

- Computer und Tablet sollen einmalig miteinander gekoppelt beziehungsweise konfiguriert werden können.
- Die Computeradresse soll gespeichert werden können.
- Eine automatische Wiederverbindung soll unterstützt werden.
- Falls spacedesk nicht installiert oder nicht erreichbar ist, soll eine verständliche Fehlermeldung mit Einrichtungshinweisen erscheinen.
- Prüfe die offiziellen spacedesk-Schnittstellen und unterstützten Startmöglichkeiten für das jeweilige Betriebssystem. Verwende keine undokumentierten Schnittstellen oder simulierten Verbindungen.

Ziel ist, dass ich mit einem einzigen Klick von meinem Home-Dashboard zum Zweitbildschirm wechseln kann.

---

# 4. Fünf zusätzliche futuristische Features

Entwickle die folgenden fünf Erweiterungen als eigenständige Bestandteile von `Zuhause.`. Sie sollen einen tatsächlichen Mehrwert schaffen und sich nahtlos in die Anwendung integrieren.

## Feature 1 – Intelligent Daily Briefing

Ein intelligentes Tagesbriefing, das jeden Morgen automatisch eine übersichtliche Zusammenfassung meines Tages erstellt.

Es kombiniert beispielsweise:

- Aktuelle Temperatur und Wettervorhersage
- Die nächsten Gebetszeiten
- Sonnenaufgang und Sonnenuntergang
- Anstehende Termine, sofern ein Kalender verbunden ist
- Persönliche Erinnerungen
- Besondere Hinweise für den Tag

Beispiel:

„Guten Morgen! Heute werden 12 °C erwartet. Fajr ist bereits vorbei. Das nächste Gebet ist Dhuhr um 12:34 Uhr. Am Nachmittag wird Regen erwartet.“

Die Informationen sollen automatisch aktualisiert und visuell ansprechend dargestellt werden.

## Feature 2 – Smart Climate & Ventilation Assistant

Ein intelligenter Raumklima-Assistent, der dabei hilft, ein angenehmes Raumklima zu erhalten.

Mögliche Funktionen:

- Außentemperatur und Wetterentwicklung analysieren.
- Bei vorhandenen kompatiblen Raumtemperatur- und Luftfeuchtigkeitssensoren die Innenwerte einbeziehen.
- Geeignete Zeitfenster zum Lüften vorschlagen.
- Auf hohe Luftfeuchtigkeit und mögliche Kondensationsrisiken hinweisen.
- Empfehlungen zur Beschattung oder zum Schließen von Fenstern geben.

Beispiel:

„Jetzt ist ein guter Zeitpunkt zum Lüften. Die Außenbedingungen sind günstiger als am Nachmittag.“

Wichtig: Ohne geeignete Sensoren dürfen keine Raumwerte erfunden werden. Empfehlungen müssen auf tatsächlich verfügbaren Daten beruhen.

## Feature 3 – Intelligent Home Routines

Eine zentrale Routine-Engine, mit der wiederkehrende Abläufe im Zuhause definiert werden können.

Beispiele:

- Morgens automatisch das Tagesbriefing anzeigen.
- Vor einem Gebet eine dezente Erinnerung einblenden.
- Bei Sonnenuntergang den Abendmodus aktivieren.
- Bei angekündigtem Regen einen Hinweis anzeigen.
- Nachts automatisch in einen ruhigen Dashboard-Modus wechseln.

Die Routinen sollen konfigurierbar sein und auf Zeit, Wetter, Gebetszeiten oder verfügbaren Smart-Home-Ereignissen basieren können.

Smart-Home-Steuerungen dürfen nur über tatsächlich unterstützte Geräte und Schnittstellen erfolgen.

## Feature 4 – Ambient Home Intelligence

Verwandle das Tablet in ein dynamisches Informationsdisplay, das sich intelligent an die aktuelle Situation anpasst.

Beispiele:

- Morgens eine informative Startansicht.
- Tagsüber ein übersichtliches Dashboard mit Wetter, Uhrzeit und Gebetszeiten.
- Bei wichtigen Ereignissen gezielte Hinweise anzeigen.
- Abends eine reduzierte Darstellung mit nächsten Ereignissen.
- Nachts einen besonders ruhigen Ambient-Modus mit geringer visueller Ablenkung aktivieren.

Die Oberfläche soll nicht permanent dieselben Informationen anzeigen, sondern kontextabhängig die gerade relevanten Informationen hervorheben.

Berücksichtige Bildschirmhelligkeit, Energiesparfunktionen und die technischen Möglichkeiten des Tablets.

## Feature 5 – Digital Home Memory

Ein persönliches Gedächtnis für wichtige Informationen und wiederkehrende Aufgaben im Haushalt.

Beispiele:

- Erinnerung an Filterwechsel.
- Wartung von Haushaltsgeräten.
- Wiederkehrende Aufgaben im Haushalt.
- Ablaufdaten wichtiger Produkte.
- Erinnerungen an regelmäßig benötigte Einkäufe.
- Dokumentation wichtiger Wartungen und Veränderungen.

Die Anwendung soll wiederkehrende Aufgaben erkennen beziehungsweise anhand definierter Intervalle verwalten und rechtzeitig erinnern.

Alle Informationen müssen einfach bearbeitbar sein. Eine nachvollziehbare Historie soll zeigen, wann eine Aufgabe zuletzt erledigt wurde.

---

# 5. Design- und UX-Anforderungen

Die Anwendung soll optisch und funktional einem hochwertigen Smart-Home-Produkt entsprechen.

Anforderungen:

- Modernes, futuristisches Dashboard.
- Hochwertige Typografie und konsistente Abstände.
- Klare Informationshierarchie.
- Dezente Animationen und flüssige Übergänge.
- Hell- und Dunkelmodus.
- Große, gut bedienbare Elemente für Touchscreens.
- Responsive Darstellung für unterschiedliche Tablet-Größen.
- Übersichtliche Widgets, die sich sinnvoll anordnen lassen.
- Keine unnötig überladene Oberfläche.
- Wichtige Informationen müssen sofort erkennbar sein.

Die Gestaltung soll nicht wie ein gewöhnliches Admin-Dashboard aussehen. Entwickle eine eigene visuelle Identität für `Zuhause.`.

# 6. Internetverbindung und Datenaktualisierung

Da das Tablet dauerhaft mit dem Internet verbunden ist, sollen relevante Informationen automatisch aktuell gehalten werden.

Implementiere:

- Automatische Aktualisierung von Wetterinformationen.
- Standortabhängige Berechnung der Gebetszeiten.
- Regelmäßige Aktualisierung externer Daten.
- Sichtbaren Verbindungsstatus.
- Fehlerbehandlung bei nicht erreichbaren Diensten.
- Zwischenspeicherung zuletzt erfolgreich geladener Informationen.
- Automatische Wiederaufnahme der Aktualisierung nach einem Verbindungsabbruch.

Vermeide unnötig häufige API-Aufrufe und unnötigen Energieverbrauch.

Die App soll auch bei einem temporären Internetausfall weiterhin zuletzt bekannte Informationen anzeigen können.

# 7. Technische Umsetzung

Analysiere zunächst die bestehende Codebasis, die verwendete Technologie und die Zielplattform des Tablets.

Wähle die technische Umsetzung passend zur vorhandenen Architektur.

Besondere Anforderungen:

- Klare Trennung zwischen UI, Geschäftslogik und externen Diensten.
- Wetter- und Gebetszeiten-Integration über austauschbare Provider.
- Sichere Speicherung von Konfigurationen.
- Minimierung unnötiger Standortdatenübertragung.
- Saubere Fehler- und Ladezustände.
- Wartbare und professionell dokumentierte Komponenten.
- Testbare Geschäftslogik.
- Keine unnötigen kostenpflichtigen Dienste.
- Keine erfundenen API-Funktionen oder nicht überprüften Integrationen.

Prüfe insbesondere die tatsächlichen Integrationsmöglichkeiten von spacedesk und den verfügbaren Diensten für Wetter und Gebetszeiten.

# 8. Umsetzung und Qualitätskontrolle

Arbeite die Funktionen nicht nur als Konzept aus, sondern implementiere sie vollständig.

Gehe dabei strukturiert vor:

1. Bestehende Anwendung und Architektur analysieren.
2. Technische Machbarkeit der Integrationen prüfen.
3. Ein konsistentes UX-Konzept erstellen.
4. Datenmodell und Schnittstellen festlegen.
5. Funktionen implementieren.
6. Tests ergänzen.
7. Tablet-Darstellung und Touchbedienung prüfen.
8. Fehlerzustände und Wiederverbindungen testen.
9. Dokumentation aktualisieren.

Teste insbesondere Standortfreigabe, Gebetszeiten, Wetteraktualisierung, Routinen, Offline-Fallback und spacedesk-Verbindung.

**Abnahmekriterium:** `Zuhause.` soll sich wie ein intelligentes digitales Zuhause anfühlen – ein Tablet-Dashboard, das aktuelle Informationen bereitstellt, meinen Alltag unterstützt und sich mit meinem Computer verbinden kann.