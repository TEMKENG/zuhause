# Funktionen im Alltag

Das Cockpit ist deine zentrale Startansicht mit Uhrzeit, aktuellem Wetter, **Tagesbriefing**, **Zweitbildschirm-Schnellstart**, **Gebetszeiten-Countdown**, **Raumklima-Hinweis**, anstehenden Wartungen, Terminen und der Familien-Pinnwand.

## Ohne Verbindung zum Heimserver

Öffne das Dashboard zuerst über HTTPS oder auf dem Server-PC über die lokale Adresse. Bei einer Unterbrechung zeigt es danach den letzten gespeicherten Stand. Neue Einkäufe, Aufgaben, Notizen und Termine tragen den Hinweis **Wartet auf Verbindung**. Lass das Dashboard beim Wiederverbinden geöffnet oder öffne es erneut. Erst nach dem Abgleich sehen andere Geräte die Einträge. Löschen und Abhaken brauchen eine Verbindung. Beim Löschen der Browserdaten gehen ausstehende Einträge verloren.

## Cockpit im Dunkelmodus
![Zuhause. Cockpit im Dunkelmodus](../images/cockpit-dark.png)

## Cockpit im Hellmodus
Mit einem Tipp auf **☀ / ☾** in der oberen Leiste wechselst du jederzeit zwischen Dunkel- und Hellmodus.
![Zuhause. Cockpit im Hellmodus](../images/cockpit-light.png)

## Tagesbriefing
Direkt oben im Cockpit fasst `Zuhause.` deinen Tag automatisch in natürlicher Sprache zusammen: erwartete Temperaturen, Regenhinweise, bereits vergangene und nächste Gebetszeiten, Sonnenauf-/-untergang, heutige Termine sowie fällige Haushaltswartungen.

## Abfallkalender {#abfallkalender}

Unter **Haushalt & Listen → Abfallkalender** siehst du die nächste Leerung je Abfallart. **Alle kommenden Abholungen** öffnet die vollständige Liste. Das Tagesbriefing zeigt die nächste Abholung und führt per Tipp zurück zum Kalender.

### Ort finden und Termine übernehmen

1. Öffne **Kalender und Erinnerungen einrichten**. Zuhause. schlägt den eingerichteten Ort vor. Du kannst einen anderen Ortsnamen oder eine fünfstellige Postleitzahl eingeben.
2. Für **Ingolstadt** und die 30 Gemeinden im **Landkreis Eichstätt** erkennt die App den Anbieter lokal. Prüfe bei gleichnamigen Orten den Landkreis. Tippe auf **Straßen laden** und wähle den Listeneintrag für die Straße und die passende Hausnummer oder das Abfuhrgebiet.
3. Öffne **Termine prüfen** und kontrolliere Abfallarten und Zeitraum. Mit **Kalender übernehmen** ersetzt du den Kalender und seine Häkchen für den ganzen Haushalt.

Beim Direktabruf lädt der Heimserver das öffentliche Straßenverzeichnis. Jumomind erhält die Gemeinde und beim Abruf die Gebietskennung. Diese kann einer einzelnen Hausnummer entsprechen. Bei geöffneter App wird der Plan nach 24 Stunden aktualisiert. **Termine aktualisieren** startet den Abruf sofort. Bei einem Ausfall bleiben die gespeicherten Termine erhalten. Die App übernimmt Feiertagsverschiebungen aus der Quelle.

Für Berlin und München erscheinen direkt die offiziellen Kalender von BSR und AWM. Die Adressauswahl erfolgt dort. Für andere Orte öffnet sich die Anleitung automatisch. **Anbieter suchen** prüft das [MyMüll-Verzeichnis](https://www.mymuell.de/app/orte) und fragt mit dem Ortsnamen bei Wikipedia und Wikidata nach der offiziellen Website. **PLZ online suchen** sendet die eingegebene PLZ zuvor an Zippopotam.us. Bei mehreren gleichnamigen Orten prüfe den Treffer selbst. Wenn die Suche keinen eindeutigen Treffer liefert, kannst du eine ICS-Datei importieren oder einen Kalender ohne Ortseingabe erstellen.

### Beispiel Hamburg

Gib **Hamburg** ein oder suche nach **20095**. Öffne die [Stadtreinigung Hamburg](https://www.stadtreinigung.hamburg/abfuhrkalender/) im Assistenten. Wähle Straße und Hausnummer und bestätige deine Berechtigung nur, wenn sie zutrifft. Prüfe [Terminänderungen](https://www.stadtreinigung.hamburg/entsorgung-recycling/terminaenderungen/) besonders am Jahreswechsel. Die Website bietet eine persönliche Übersicht und E-Mail-Erinnerungen. Ein Download oder ein abonnierbarer Link ist je nach Anbieter und Ansicht verfügbar.

Auf **Android** findest du gespeicherte Dateien meist unter **Dateien → Downloads**. Halte einen Abo-Link gedrückt, um seine Adresse zu kopieren. Am **Computer** wählst du die Datei im Downloadordner aus oder kopierst die Linkadresse mit der rechten Maustaste. Bei druckbaren Listen kannst du **Drucken → Als PDF speichern** versuchen.

### ICS-Datei einer Kommune importieren

Lade im kommunalen Abfallkalender die iCal-Datei für deine Adresse herunter, etwa bei den [Ingolstädter Kommunalbetrieben](https://www.in-kb.de/Abfall/Abfallkalender) oder beim [Landkreis Eichstätt](https://www.landkreis-eichstaett.de/buergerservice/themen/abfallwirtschaft/muellabfuhrtermine). Wähle **ICS-Datei oder PDF öffnen**. Kontrolliere die Bezeichnungen, entferne private Angaben und wähle unerwünschte Einträge ab. Nur die ausgewählten Namen und Tage gehen an den Heimserver.

Die Datei darf bis zu 2 MB und 2.000 Abholungen enthalten. Einzeltermine sowie begrenzte tägliche und einfache wöchentliche Serien sind möglich. Bei komplexen Serien wähle im Quellkalender den Export einzelner Termine. Ein Dateiimport ist eine Momentaufnahme. Importiere Änderungen erneut. Beim Folgejahr kannst du frühere Jahre samt Häkchen behalten. Die App warnt, wenn weniger als 35 Tage bis zum letzten Termin bleiben.

### Kalenderlink abonnieren

Füge unter **Kalenderlink abonnieren** einen direkten HTTPS- oder webcal-Link für Abholtermine ein. **Abo prüfen** lädt die Datei über den Heimserver. Prüfe die Namen und wähle die Abfallarten. **Kalender übernehmen** ersetzt den gemeinsamen Kalender. Der Link bleibt im Speicher dieses Browsers. Verwende dafür ein vertrauenswürdiges Gerät und einen reinen Abfallkalender. Ein Abo-Link kann vertrauliche Angaben enthalten.

Der einrichtende Browser aktualisiert die gewählten Abfallarten bei geöffneter App nach 24 Stunden oder über **Termine aktualisieren**. Die weiteren Geräte sehen die Termine. Nach dem Löschen der Browserdaten oder bei geänderten Bezeichnungen des Anbieters musst du das Abo erneut einrichten. **Abo beenden und Termine behalten** stoppt die Aktualisierung.

### PDF und eigene Abholtermine

Öffne eine PDF mit lesbarem Text und möglichst genau einem Datum und der Abfallart pro Zeile. Vergleiche unter **Termine prüfen und korrigieren** alle Treffer mit der Vorlage. Du kannst einzelne Daten ändern oder auslassen. Scans, Farbraster und mehrdeutige Tabellen können fehlen oder falsch zugeordnet werden.

**Termine selbst eintragen** erzeugt aus dem ersten Termin, dem Wochenabstand und dem letzten gewünschten Datum eine Liste. Wähle **Einmalig** für einen einzelnen Termin. Ergänze weitere Abfallarten und tippe auf **Termine berechnen**. Nach dem Enddatum braucht der Plan neue Eingaben.

Eine PDF mit einer erkannten Tabelle **Abweichende Abfuhrtermine** liefert Ersatztermine. Öffne sie vor dem Berechnen des regulären Rhythmus. Der Assistent verschiebt nur die passenden einzelnen Tage. Kontrolliere in der Vorschau, ob die Tabelle für deine Abfallarten gilt. Bei bereits korrigierten Terminen wähle **Verschiebungen entfernen**. Erst **Kalender übernehmen** speichert deine Auswahl für den Haushalt.

### Vorabend und Erinnerungen

Die Erinnerung beginnt standardmäßig um **18 Uhr deutscher Zeit**. Unter **Erinnerung speichern** kannst du die Uhrzeit ändern oder die Erinnerung ausschalten. Bei passender stündlicher Regenprognose für den eingestellten Wetterort erscheint ein zusätzlicher Hinweis. Der Ruhemodus zeigt Abfallarten erst nach deiner Freigabe. **Systemhinweise auf diesem Gerät aktivieren** benötigt die Browserberechtigung. Bei geschlossener App, im Standby oder im Hintergrund können Hinweise ausbleiben.

Tippe auf **Tonne rausgestellt** oder **Sack rausgestellt**. Das Häkchen gilt für diesen Abholtag auf allen verbundenen Geräten. Du kannst es wieder zurücknehmen. Offline bleibt der zuletzt geladene Kalender lesbar. Änderungen benötigen den Heimserver.

## Wetter & Raumklima
Im Tab **≈ Wetter & Klima** findest du den 5-Tage-Trend sowie den intelligenten Lüftungs- und Raumklima-Assistenten:
- Analysiert Außentemperatur, relative und absolute Luftfeuchtigkeit, Taupunkt sowie Niederschlag.
- Berechnet das günstigste Lüftungsfenster der nächsten 12 Stunden und warnt bei Regen oder Sommerhitze (Beschattung).
- **Optionale Innensensoren:** Über **+ Innensensor / Messwert** kannst du reale Raumwerte eintragen (oder Sensoren per lokalem Webhook anbinden). Ohne Sensoren werden **niemals** Innenwerte erfunden.

![Wetter und Smart Climate Assistant](../images/climate-weather.png)

## Routinen
Im Tab **✦ Routinen** verwaltest du automatische Abläufe für deinen Alltag. Fünf nützliche Routinen sind bereits vorkonfiguriert:
- **Morgen-Briefing** (06:00–10:30)
- **Gebets-Erinnerung** (10 Min. vor jedem Gebet)
- **Abendmodus bei Sonnenuntergang**
- **Regenhinweis** (bei ≥ 60 % Regenwahrscheinlichkeit)
- **Nacht-Ruhemodus** (22:30–05:30)

Jede Routine lässt sich mit einem Tipp aktivieren/pausieren, bearbeiten oder durch eigene Routinen ergänzen.

![Intelligent Home Routines](../images/routines.png)

## Ambient & Ruhemodus
`Zuhause.` passt Atmosphäre, Kontrast und Helligkeit automatisch an die Tageszeit an (*Morgen*, *Tag*, *Abend*, *Nacht-Ambient*).
- Unter **⚙ Einrichten** kannst du den Modus auch manuell festlegen, die **Display-Dimmung** (0–75 %) stufenlos regeln und die Inaktivitätszeit für den Ruhemodus wählen.
- Im **☾ Ambient-Ruhemodus** siehst du aus der Entfernung, in dieser Reihenfolge: große Uhrzeit und Datum, **zwei Gebete** – das gerade laufende (z. B. „Aktuell: Asr 14:03“) und das nächste mit Uhrzeit, Countdown und dezentem Fortschrittsbalken –, den **nächsten Termin** mit Uhrzeit, Tag („Heute · in 2 Stunden“) und Ort, oben rechts **groß das Wetter** (Symbol, Temperatur, Tageshöchst- und -tiefstwert, Regenrisiko) und unten abwechselnde Nachrichten von eurer Familien-Pinnwand. Die Anzeige wandert langsam ein wenig, damit sich nichts ins Display einbrennt. Ein Tipp auf das Display weckt das Cockpit sofort wieder auf.
- Nach Isha zeigt der Ruhemodus das Fajr des nächsten Tages mit dessen Uhrzeit. Fehlen nur die Zeiten von morgen (z. B. Internet weg), erscheint die Zeit von heute mit „ca.“, denn Gebetszeiten verschieben sich täglich nur um wenige Minuten. Fehlen Gebetszeiten ganz, erscheint ein Hinweis statt einer falschen Uhrzeit.
- Abgesagte und vergangene Termine erscheinen nicht. Ein **ganztägiger Termin** bleibt den ganzen Tag sichtbar, ein Termin mit Uhrzeit am selben Tag hat aber Vorrang. Sind weitere Termine geplant, steht „+N weitere“ dabei.
- **Privatsphäre:** Unter **⚙ Einrichten → Ruhebildschirm & Privatsphäre** legst du fest, ob das Gebet und der Termin überhaupt erscheinen, ob statt des Titels nur „Privater Termin“ angezeigt wird und ob der Ort sichtbar ist. Die Einstellung gilt sofort auf allen Geräten.

![Ambient-Ruhemodus](../images/ambient-rest.png)

## 99 Namen Allahs – ohne Antippen lernen
Im Ruhemodus steht unter den vorhandenen Karten ein Name Allahs: groß auf Arabisch, darunter eine deutsch lesbare Transliteration, Bedeutung, kurze Erklärung und ein Alltagsimpuls. Alle **fünf Minuten** erscheint automatisch ein anderer Name. Ein gemischter Zyklus enthält jeden der 99 Namen einmal; direktes Wiederholen am Zyklusübergang wird vermieden.

Beim Verlassen pausiert die verbleibende Anzeigezeit. Beim erneuten Öffnen geht es mit demselben Namen weiter. Nach einer längeren Hintergrundpause wird einmal weitergeschaltet, nicht durch viele Namen gesprungen. Der Fortschritt gilt nur für diesen Browser; gelöschte Browserdaten setzen ihn zurück. Die Darstellung funktioniert nach erfolgreichem Offline-Caching ohne Netz. Kleine Bildschirme können im Ruhemodus scrollen; ein Tipp beendet ihn wie bisher.

Die Texte sind Lernhilfen und Anregungen, keine überlieferten Bittgebetsformeln oder garantierten Wirkungen. Die Transliteration ist nur eine Ausspracheannäherung. Quellen und religiöse Einordnung: [99 Namen](../entwickler/namen-im-ruhemodus.md).

## Resilienz-Zwilling – Ausfälle gedanklich durchspielen
Im Cockpit **Resilienz-Zwilling → Ausfallprobe öffnen und Modell pflegen** öffnen:
1. Beispiele wie Strom, Wasser, Router und Online-Arbeiten an die eigene Wohnung anpassen. **Bearbeiten** oder **+ Eintrag** erlaubt einen Namen, Voraussetzungen und eigene Vorsorge-/Kontakt-Notizen.
2. Jede ausgewählte Voraussetzung ist erforderlich (**UND**, keine automatischen Ersatzwege). Hängt „Online-Arbeiten“ am „WLAN-Router“ und dieser am Strom, wird diese Kette sichtbar.
3. Checkboxen markieren hypothetische direkte Ausfälle. Die Karten zeigen zusätzlich indirekt betroffene Tätigkeiten und ihre Ursachenpfade. Mehrere Ausfälle sind kombinierbar.
4. Der Behebungsvergleich zeigt, wie viele **indirekte** Blockaden bei einer einzelnen angenommenen Behebung entfallen. Null bedeutet nicht „unwichtig“: weitere Voraussetzungen können fehlen. Die Reihenfolge ist keine Notfall- oder Sicherheitspriorität.
5. **Alle Ausfälle zurücksetzen** löscht nur die Probe, nicht das Modell. Zum Löschen eines Eintrags müssen dessen Verwendungen als Voraussetzung vorher entfernt werden; Kreisabhängigkeiten werden abgewiesen.
6. **JSON-Sicherung vorbereiten** erzeugt kopierbaren Text. Diesen privat sichern. Zum Import Text einfügen, prüfen lassen und Ersetzen bestätigen; fehlerhafte Sicherungen ändern das Modell nicht.

**Datenschutz und Grenzen:** Nur auf diesem Gerät und Browser gespeichert, nicht in SQLite, nicht über Haushalts-Sync geteilt und **nicht im allgemeinen Server-Backup enthalten**. Für den Transfer die eigene JSON-Sicherung verwenden. Bei gesperrtem Speicher erscheint eine Warnung; Änderungen gelten dann nur bis zum Neuladen. Notizen können persönlich sein und sind für jeden mit Browserzugriff sichtbar. Es werden keine echten Ausfälle erkannt, Geräte gesteuert oder gefährliche Reparaturen empfohlen. Maximal 50 Einträge, jeweils 20 Voraussetzungen. Die Richtigkeit hängt vom eigenen Modell ab.

## Gemeinsam fertig {#gemeinsam-fertig}

Unter **Auszeit & Medien** findest du den Planer beim Timer. Mit **Küchenbeispiel** kannst du ihn direkt ausprobieren.

1. Wähle **Heute** oder **Morgen** und die gewünschte Endzeit.
2. Gib für zwei bis acht Teile jeweils einen Namen, deine **Arbeit** (1 bis 180 Minuten) und die anschließende Zeit für **Warten** (0 bis 720 Minuten) ein. Während der Wartezeit kannst du bereits den nächsten Teil vorbereiten.
3. Tippe auf **Plan berechnen**. Die Balken zeigen auf derselben Zeitachse zuerst deine Arbeit in der Akzentfarbe, danach die Wartezeit in Grau.
4. Bestätige den Beginn mit **Jetzt starten** oder **Früher starten**. Solange du an einem Teil arbeitest, ist der nächste Start gesperrt. Mit **Letzten Start zurücknehmen** korrigierst du einen versehentlichen Tipp.

Für ein Essen um 19 Uhr startest du im Beispiel um 18:30 Uhr mit den Kartoffeln, um 18:42 Uhr mit dem Gemüse und um 18:54 Uhr mit dem Salat. Brauchen die Kartoffeln länger, tippe bei ihnen auf **+5 Min. warten**. Die App rechnet die offenen Starts neu und zeigt, wann alles fertig sein kann. Bereits laufende Teile behalten ihren Start. Bei Überschneidungen können einzelne Teile früher fertig werden.

Der Plan geht von einer Person aus. Ob ein Gerät frei ist oder das Essen tatsächlich gar ist, musst du selbst prüfen. Die Hinweise erscheinen in der App. Im Standby oder im Hintergrund können sie ausbleiben. Beim Zurückkehren zählt die verstrichene Zeit mit.

Der berechnete Plan bleibt nur in diesem Browser, auch nach einem Offline-Neustart mit zwischengespeicherter App. Andere Personen im selben Browser können ihn sehen. **Neu planen** übernimmt die Eingaben und verwirft die Starts. **Plan löschen** entfernt den Plan. Bei gesperrtem Speicher gehen Änderungen beim Neuladen verloren.

## Termine eintragen
Im Cockpit unter **Kalender & Pläne** gibst du Titel, Datum, optional eine Uhrzeit und optional einen Ort ein. **Ohne Uhrzeit gilt der Termin als ganztägig.** Mit **Absagen** bleibt ein Termin sichtbar durchgestrichen, wird aber nicht mehr als nächster Termin angezeigt; **Reaktivieren** macht das rückgängig.

## Zeitfenster-Finder & Tageshalo
Die Karte **Wann passt es heute?** schlägt für drei Alltagsaktivitäten das beste Zeitfenster der nächsten 24 Stunden vor: *Wäsche draußen trocknen* (3 Std., bei Tageslicht, ab 8 °C, kaum Regen), *Spaziergang* (1 Std., bei Tageslicht) und *Erledigung zu Fuß* (1 Std., 7–20 Uhr). Berücksichtigt werden die stündliche Regenwahrscheinlichkeit, die Temperatur, Sonnenauf- und -untergang, deine Gebetszeiten (10 Min. davor bis 20 Min. danach bleiben frei) und Termine mit Uhrzeit (30 Min. davor bis 1 Std. danach). Gibt es kein passendes Fenster, nennt die Karte den Hauptgrund, z. B. „Regen in allen passenden Stunden“.

Der **Tageshalo** daneben zeigt die nächsten 24 Stunden als Ring, beginnend oben bei „jetzt“: Tageslicht als heller Bogen, Regenstunden gestrichelt außen, Gebete als Punkte, Termine als leere Kreise (ohne Titel) und das gewählte beste Fenster als grüner Bogen. Tippe auf eine Aktivität, um ihr Fenster im Ring zu sehen. Die **Verlässlichkeit** (hoch, mittel, niedrig) richtet sich danach, wie weit das Fenster in der Zukunft liegt und wie hoch das Regenrisiko ist – Wettervorhersagen bleiben Vorhersagen.


## Home Memory (Wartungen & Ablaufdaten)
Im Tab **❖ Home Memory** vergisst du keine Wartung mehr – z. B. Luftreiniger-Filter, Kaffeemaschine entkalken, Rauchmelder prüfen oder Ablaufdaten:
- Farbcodierte Status-Badges (*Überfällig*, *Heute fällig*, *In X Tagen*, *OK*).
- Mit **✓ Erledigt** dokumentierst du eine Aufgabe mit optionaler Notiz in der **Erledigungs-Historie**; der nächste Fälligkeitstermin berechnet sich automatisch aus dem Intervall.

![Digital Home Memory](../images/home-memory.png)

## Persönliche Begrüßung am Tablet

1. Öffne Zuhause. am Tablet über die [HTTPS-Adresse im Heimnetz](../betrieb/heimnetz-und-server.md#https-kamera).
2. Gehe auf einem Gerät zu **Einrichten → Bewohner & persönliche Begrüßung**. Gib deinen Vornamen ein, stimme der Nutzung von Name und Gesichtsmerkmalen auf den Geräten eures Haushalts zu und tippe auf **Profil hinzufügen**. Erlaube den Kamerazugriff und schau allein aus kurzer Entfernung in die Kamera. Ein Profil reicht für alle Geräte desselben Heimservers.
3. Tippe auf jedem gewünschten Gerät separat auf **Begrüßung einschalten** und danach auf **Ton testen**. Für die Sprache braucht der Browser eine installierte lokale deutsche Stimme. Je nach Browser kann nach dem Neuladen ein erneuter Tipp für den Ton nötig sein.
4. Lass das Dashboard geöffnet. Bei einer eindeutigen Zuordnung erscheint „Hey Thibou, wie geht’s dir?“ auch als Text. Das Tablet begrüßt dich einmal pro Besuch im Kamerabereich. Bei Gästen, mehreren erkannten Gesichtern oder unsicherer Zuordnung bleibt es still.

**Kamera an · Pausieren** schaltet die Kamera auf diesem Gerät aus. Ein verdeckter Tab, eine verlorene Serververbindung und der manuell geöffnete Ruhemodus unterbrechen die Begrüßung. Nutze bei Bedarf **Display wach halten**, wenn das Tablet sein Display abschaltet.

Unter dem Formular siehst du die gemeinsame Bewohnerliste. Alle Geräte mit Zugang zum Haushalt können die Profile ansehen, verwenden oder löschen. Die Gesichtsvorlagen liegen auf dem Heimserver. Kamerabilder bleiben auf dem jeweiligen Gerät. **Löschen** entfernt das Profil für den ganzen Haushalt. Die Liste zeigt gespeicherte Profile und keinen Anwesenheitsstatus.

Wenn du bereits ein Profil im selben Browser unter derselben Adresse eingerichtet hast, erscheint es unter **Bisherige Profile auf diesem Gerät**. Mit **Übernehmen** kannst du es nach Zustimmung der betreffenden Person in die gemeinsame Liste verschieben. Ein Profil, das unter einer anderen Adresse oder in einem anderen Browser gespeichert ist, lässt sich nur dort übernehmen, sofern die Adresse dieselbe Zuhause.-Installation mit sicherem Zugang öffnet.
