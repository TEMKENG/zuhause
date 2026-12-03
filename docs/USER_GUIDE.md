# Benutzerhandbuch — Zuhause.

Mit **Zuhause.** kannst du ein ungenutztes Tablet als gemeinsame Anlaufstelle für Einkaufslisten, Termine, Wetter und Erinnerungen verwenden. Ein Rechner im Heimnetz betreibt die App, und das Tablet zeigt sie im Browser an. Prüfe zuerst, ob das Dashboard im vorhandenen Browser flüssig läuft und sich gut bedienen lässt.

---

## 1. Voraussetzungen & Schnellstart (gleiches WLAN, keine Zusatz-App)

`Zuhause.` ist für dein **privates Heimnetz (gleiches WLAN)** gedacht, da alle verbundenen Geräte auf eure gemeinsame Haushalts-Datenbank (`family.sqlite`) zugreifen.

### Was muss vorher installiert sein?
- **Auf dem Windows-PC:** Nur **Python 3** (keine Zusatzpakete). Einmalig in der Windows-Firewall TCP-Port `8765` für das private Netzwerk erlauben:
  ```powershell
  New-NetFirewallRule -DisplayName "Zuhause Dashboard" -Direction Inbound -Protocol TCP -LocalPort 8765 -Action Allow -Profile Private
  ```
- **Auf Tablet & Smartphone:** **Keine zusätzliche App** (kein Tailscale, kein VPN) nötig – einfach den vorhandenen Browser (Chrome / Safari) im **selben WLAN** nutzen!
- **Optional (nur für Zweitbildschirm):** *spacedesk Driver Console* auf dem PC und *spacedesk Viewer* auf dem Tablet.

### Starten & verbinden
1. **Server auf dem Windows-PC starten:**
   - Doppelklicke auf `Starten.cmd` im Projektordner (oder führe `python server.py` aus).
   - Das Konsolenfenster zeigt deine lokale Adresse und deine **WLAN-Adresse** an:
     - `Zuhause. Lokal: http://127.0.0.1:8765/#<ZUGANGSSCHLÜSSEL>` (für den PC selbst)
     - `Zuhause. WLAN:  http://<PC-WLAN-IP>:8765/#<ZUGANGSSCHLÜSSEL>` (für Tablet & Smartphone im selben WLAN)
2. **Auf Tablet & Smartphone öffnen (am einfachsten per QR-Code):**
   - Klicke auf dem PC in `Zuhause.` oben rechts auf **⊞ QR-Code** (oder unter *⚙ Einrichten*) und scanne den Code einfach mit der Kamera deines Handys oder Tablets im **selben WLAN** – kein Abtippen langer URLs nötig!
   - Alternativ die angezeigte **WLAN-Adresse inklusive `#<ZUGANGSSCHLÜSSEL>`** direkt im Browser öffnen. Für die freiwillige persönliche Begrüßung verwende die [HTTPS-Adresse](WEB_SYNC_DEPLOYMENT.md#4-https-für-die-tablet-kamera).
   - Änderungen auf dem Handy sind sofort in Echtzeit auf Tablet und PC sichtbar.
   - **Tipp:** Wenn der Browser **„Zum Startbildschirm hinzufügen“** anbietet, kannst du Zuhause. danach direkt über das Symbol öffnen.

> **Datenschutz & Heimnetz-Schutz:** Standardmäßig ist unter **⚙ Einrichten** die Option **„Nur Geräte im selben WLAN/Heimnetz erlauben“** aktiv. Dadurch bleiben eure privaten Familiendaten strikt im eigenen WLAN – nicht im öffentlichen Internet. Eine Router-Portfreigabe ist nicht nötig.

---

## 2. Das Haupt-Cockpit

Das Cockpit ist deine zentrale Startansicht mit Uhrzeit, aktuellem Wetter, **Intelligent Daily Briefing**, **Zweitbildschirm-Schnellstart**, **Gebetszeiten-Countdown**, **Raumklima-Hinweis**, anstehenden Wartungen, Terminen und der Familien-Pinnwand.

### Dunkelmodus (*Midnight Observatory*)
![Zuhause. Cockpit im Dunkelmodus](./images/cockpit-dark.png)

### Hellmodus (*Daylight Limestone*)
Mit einem Tipp auf **☀ / ☾** in der oberen Leiste wechselst du jederzeit zwischen Dunkel- und Hellmodus.
![Zuhause. Cockpit im Hellmodus](./images/cockpit-light.png)

---

## 3. Erste Einrichtung (Standort, Gebetszeiten & Zweitbildschirm)

### 3.1 Standort festlegen
Beim ersten Start erscheint oben ein Hinweisbanner zur Standort-Einrichtung (jederzeit änderbar unter **⚙ Einrichten**):
- **Automatisch erkennen (`◎ Standort automatisch erkennen`):** Nutzt die Standortfreigabe des Browsers. *(Hinweis: Im lokalen HTTP-Netz erlauben manche Browser Geolocation nur über HTTPS – in diesem Fall einfach die manuelle Suche nutzen.)*
- **Manuelle Ortsuche:** Gib deinen Ort ein (z. B. *Gaimersheim*, *München*, *Ingolstadt*) und wähle das passende Ergebnis aus. Wetter, Sonnenzeiten und Gebetszeiten passen sich sofort an.
- **Datenschutz:** Deine Koordinaten werden vor Abfragen an Wetter- oder Gebetsdienste automatisch auf ca. 1 km gerundet.

### 3.2 Gebetszeiten konfigurieren
Unter **⚙ Einrichten → Gebetszeiten** kannst du einstellen:
- **Berechnungsmethode:** z. B. *Muslim World League (MWL)*, *Diyanet*, *ISNA*, *Umm Al-Qura*, *Ägypten*, *Karachi* oder *UOIF*.
- **Madhhab (Asr-Berechnung):** *Standard (Schafi'i, Maliki, Hanbali)* oder *Hanafi*.
- **Benachrichtigungen & Vorlaufzeit:** Optional dezenter Hinweis (z. B. 10 Minuten vor jedem Gebet) und sanfter Hinweiston.
- *Hinweis: Bitte die berechneten Zeiten einmalig mit deiner lokalen Moschee abgleichen.*

### 3.3 Zweitbildschirm mit spacedesk einrichten
Mit **🖥 Zweitbildschirm** verbindest du dein Tablet mit einem Klick als erweiterten Monitor für deinen Windows-PC:

1. **Auf dem Windows-PC:** Offizielle **spacedesk Driver Console** installieren und starten (Standard-Port `28252`).
2. **Auf dem Tablet:** Offizielle App **spacedesk (multi monitor app)** aus dem Google Play Store installieren (alternativ steht der offizielle HTML5-Viewer zur Verfügung).
3. **Einmalig koppeln:** Tippe in `Zuhause.` auf **Konfigurieren** bei der Zweitbildschirm-Karte, übernimm die automatisch erkannte PC-IP-Adresse und klicke auf **Speichern & prüfen**.
4. **Ein-Klick-Verbindung aktivieren:** Aktiviere einmalig in der spacedesk-App auf dem Tablet die Option **„Automatic Connect“** für die IP-Adresse deines PCs.
5. **Verbindungsstatus & Wiederverbindung:** Der Status-Indikator oben zeigt jederzeit an, ob dein PC bereit ist (`PC bereit`). Bei Verbindungsabbruch prüft `Zuhause.` automatisch alle 15 Sekunden die Erreichbarkeit.

---

## 4. Die fünf intelligenten Funktionen im Detail

### Feature 1 – Intelligent Daily Briefing
Direkt oben im Cockpit fasst `Zuhause.` deinen Tag automatisch in natürlicher Sprache zusammen: erwartete Temperaturen, Regenhinweise, bereits vergangene und nächste Gebetszeiten, Sonnenauf-/-untergang, heutige Termine sowie fällige Haushaltswartungen.

### Feature 2 – Wetter & Smart Climate Assistant
Im Tab **≈ Wetter & Klima** findest du den 5-Tage-Trend sowie den intelligenten Lüftungs- und Raumklima-Assistenten:
- Analysiert Außentemperatur, relative und absolute Luftfeuchtigkeit, Taupunkt sowie Niederschlag.
- Berechnet das günstigste Lüftungsfenster der nächsten 12 Stunden und warnt bei Regen oder Sommerhitze (Beschattung).
- **Optionale Innensensoren:** Über **+ Innensensor / Messwert** kannst du reale Raumwerte eintragen (oder Sensoren per lokalem Webhook anbinden). Ohne Sensoren werden **niemals** Innenwerte erfunden.

![Wetter und Smart Climate Assistant](./images/climate-weather.png)

### Feature 3 – Intelligent Home Routines
Im Tab **✦ Routinen** verwaltest du automatische Abläufe für deinen Alltag. Fünf nützliche Routinen sind bereits vorkonfiguriert:
- **Morgen-Briefing** (06:00–10:30)
- **Gebets-Erinnerung** (10 Min. vor jedem Gebet)
- **Abendmodus bei Sonnenuntergang**
- **Regenhinweis** (bei ≥ 60 % Regenwahrscheinlichkeit)
- **Nacht-Ruhemodus** (22:30–05:30)

Jede Routine lässt sich mit einem Tipp aktivieren/pausieren, bearbeiten oder durch eigene Routinen ergänzen.

![Intelligent Home Routines](./images/routines.png)

### Feature 4 – Ambient Home Intelligence & Ruhemodus
`Zuhause.` passt Atmosphäre, Kontrast und Helligkeit automatisch an die Tageszeit an (*Morgen*, *Tag*, *Abend*, *Nacht-Ambient*).
- Unter **⚙ Einrichten** kannst du den Modus auch manuell festlegen, die **Display-Dimmung** (0–75 %) stufenlos regeln und die Inaktivitätszeit für den Ruhemodus wählen.
- Im **☾ Ambient-Ruhemodus** siehst du aus der Entfernung, in dieser Reihenfolge: große Uhrzeit und Datum, **zwei Gebete** – das gerade laufende (z. B. „Aktuell: Asr 14:03“) und das nächste mit Uhrzeit, Countdown und dezentem Fortschrittsbalken –, den **nächsten Termin** mit Uhrzeit, Tag („Heute · in 2 Stunden“) und Ort, oben rechts **groß das Wetter** (Symbol, Temperatur, Tageshöchst- und -tiefstwert, Regenrisiko) und unten abwechselnde Nachrichten von eurer Familien-Pinnwand. Die Anzeige wandert langsam ein wenig, damit sich nichts ins Display einbrennt. Ein Tipp auf das Display weckt das Cockpit sofort wieder auf. Nach Isha erscheint automatisch das Fajr-Gebet des nächsten Tages. Fehlen dessen Zeiten ausnahmsweise (z. B. Internet weg), zeigt der Ruhemodus die Zeit von heute mit „ca.“ – Gebetszeiten verschieben sich von Tag zu Tag nur um wenige Minuten.
- Nach dem letzten Gebet des Tages zeigt der Ruhemodus das Fajr des nächsten Tages mit dessen tatsächlicher Uhrzeit. Fehlen Gebetszeiten (z. B. ohne Internet und ohne zwischengespeicherte Daten), erscheint ein Hinweis statt einer falschen Uhrzeit.
- Abgesagte und vergangene Termine erscheinen nicht. Ein **ganztägiger Termin** bleibt den ganzen Tag sichtbar, ein Termin mit Uhrzeit am selben Tag hat aber Vorrang. Sind weitere Termine geplant, steht „+N weitere“ dabei.
- **Privatsphäre:** Unter **⚙ Einrichten → Ruhebildschirm & Privatsphäre** legst du fest, ob das Gebet und der Termin überhaupt erscheinen, ob statt des Titels nur „Privater Termin“ angezeigt wird und ob der Ort sichtbar ist. Die Einstellung gilt sofort auf allen Geräten.

### 99 Namen Allahs – ohne Antippen lernen
Im Ruhemodus steht unter den vorhandenen Karten ein Name Allahs: groß auf Arabisch, darunter eine deutsch lesbare Transliteration, Bedeutung, kurze Erklärung und ein Alltagsimpuls. Alle **fünf Minuten** erscheint automatisch ein anderer Name. Ein gemischter Zyklus enthält jeden der 99 Namen einmal; direktes Wiederholen am Zyklusübergang wird vermieden.

Beim Verlassen pausiert die verbleibende Anzeigezeit. Beim erneuten Öffnen geht es mit demselben Namen weiter. Nach einer längeren Hintergrundpause wird einmal weitergeschaltet, nicht durch viele Namen gesprungen. Der Fortschritt gilt nur für diesen Browser; gelöschte Browserdaten setzen ihn zurück. Die Darstellung funktioniert nach erfolgreichem Offline-Caching ohne Netz. Kleine Bildschirme können im Ruhemodus scrollen; ein Tipp beendet ihn wie bisher.

Die Texte sind Lernhilfen und Anregungen, keine überlieferten Bittgebetsformeln oder garantierten Wirkungen. Die Transliteration ist nur eine Ausspracheannäherung. Quellen und religiöse Einordnung: [99 Namen](REST_NAMES.md).

### Resilienz-Zwilling – Ausfälle gedanklich durchspielen
Im Cockpit **Resilienz-Zwilling → Ausfallprobe öffnen und Modell pflegen** öffnen:
1. Beispiele wie Strom, Wasser, Router und Online-Arbeiten an die eigene Wohnung anpassen. **Bearbeiten** oder **+ Eintrag** erlaubt einen Namen, Voraussetzungen und eigene Vorsorge-/Kontakt-Notizen.
2. Jede ausgewählte Voraussetzung ist erforderlich (**UND**, keine automatischen Ersatzwege). Hängt „Online-Arbeiten“ am „WLAN-Router“ und dieser am Strom, wird diese Kette sichtbar.
3. Checkboxen markieren hypothetische direkte Ausfälle. Die Karten zeigen zusätzlich indirekt betroffene Tätigkeiten und ihre Ursachenpfade. Mehrere Ausfälle sind kombinierbar.
4. Der Behebungsvergleich zeigt, wie viele **indirekte** Blockaden bei einer einzelnen angenommenen Behebung entfallen. Null bedeutet nicht „unwichtig“: weitere Voraussetzungen können fehlen. Die Reihenfolge ist keine Notfall- oder Sicherheitspriorität.
5. **Alle Ausfälle zurücksetzen** löscht nur die Probe, nicht das Modell. Zum Löschen eines Eintrags müssen dessen Verwendungen als Voraussetzung vorher entfernt werden; Kreisabhängigkeiten werden abgewiesen.
6. **JSON-Sicherung vorbereiten** erzeugt kopierbaren Text. Diesen privat sichern. Zum Import Text einfügen, prüfen lassen und Ersetzen bestätigen; fehlerhafte Sicherungen ändern das Modell nicht.

**Datenschutz und Grenzen:** Nur auf diesem Gerät und Browser gespeichert, nicht in SQLite, nicht über Haushalts-Sync geteilt und **nicht im allgemeinen Server-Backup enthalten**. Für den Transfer die eigene JSON-Sicherung verwenden. Bei gesperrtem Speicher erscheint eine Warnung; Änderungen gelten dann nur bis zum Neuladen. Notizen können persönlich sein und sind für jeden mit Browserzugriff sichtbar. Es werden keine echten Ausfälle erkannt, Geräte gesteuert oder gefährliche Reparaturen empfohlen. Maximal 50 Einträge, jeweils 20 Voraussetzungen. Die Richtigkeit hängt vom eigenen Modell ab.

### Termine eintragen
Im Cockpit unter **Kalender & Pläne** gibst du Titel, Datum, optional eine Uhrzeit und optional einen Ort ein. **Ohne Uhrzeit gilt der Termin als ganztägig.** Mit **Absagen** bleibt ein Termin sichtbar durchgestrichen, wird aber nicht mehr als nächster Termin angezeigt; **Reaktivieren** macht das rückgängig.

### Zeitfenster-Finder & Tageshalo
Die Karte **Wann passt es heute?** schlägt für drei Alltagsaktivitäten das beste Zeitfenster der nächsten 24 Stunden vor: *Wäsche draußen trocknen* (3 Std., bei Tageslicht, ab 8 °C, kaum Regen), *Spaziergang* (1 Std., bei Tageslicht) und *Erledigung zu Fuß* (1 Std., 7–20 Uhr). Berücksichtigt werden die stündliche Regenwahrscheinlichkeit, die Temperatur, Sonnenauf- und -untergang, deine Gebetszeiten (10 Min. davor bis 20 Min. danach bleiben frei) und Termine mit Uhrzeit (30 Min. davor bis 1 Std. danach). Gibt es kein passendes Fenster, nennt die Karte den Hauptgrund, z. B. „Regen in allen passenden Stunden“.

Der **Tageshalo** daneben zeigt die nächsten 24 Stunden als Ring, beginnend oben bei „jetzt“: Tageslicht als heller Bogen, Regenstunden gestrichelt außen, Gebete als Punkte, Termine als leere Kreise (ohne Titel) und das gewählte beste Fenster als grüner Bogen. Tippe auf eine Aktivität, um ihr Fenster im Ring zu sehen. Die **Verlässlichkeit** (hoch, mittel, niedrig) richtet sich danach, wie weit das Fenster in der Zukunft liegt und wie hoch das Regenrisiko ist – Wettervorhersagen bleiben Vorhersagen.

![Ambient-Ruhemodus](./images/ambient-rest.png)

### Feature 5 – Digital Home Memory
Im Tab **❖ Home Memory** vergisst du keine Wartung mehr – z. B. Luftreiniger-Filter, Kaffeemaschine entkalken, Rauchmelder prüfen oder Ablaufdaten:
- Farbcodierte Status-Badges (*Überfällig*, *Heute fällig*, *In X Tagen*, *OK*).
- Mit **✓ Erledigt** dokumentierst du eine Aufgabe mit optionaler Notiz in der **Erledigungs-Historie**; der nächste Fälligkeitstermin berechnet sich automatisch aus dem Intervall.

![Digital Home Memory](./images/home-memory.png)

### Persönliche Begrüßung am Tablet

1. Öffne Zuhause. am Tablet über die [HTTPS-Adresse im Heimnetz](WEB_SYNC_DEPLOYMENT.md#4-https-für-die-tablet-kamera).
2. Gehe auf einem Gerät zu **Einrichten → Bewohner & persönliche Begrüßung**. Gib deinen Vornamen ein, stimme der Nutzung von Name und Gesichtsmerkmalen auf den Geräten eures Haushalts zu und tippe auf **Profil hinzufügen**. Erlaube den Kamerazugriff und schau allein aus kurzer Entfernung in die Kamera. Ein Profil reicht für alle Geräte desselben Heimservers.
3. Tippe auf jedem gewünschten Gerät separat auf **Begrüßung einschalten** und danach auf **Ton testen**. Für die Sprache braucht der Browser eine installierte lokale deutsche Stimme. Je nach Browser kann nach dem Neuladen ein erneuter Tipp für den Ton nötig sein.
4. Lass das Dashboard geöffnet. Bei einer eindeutigen Zuordnung erscheint „Hey Thibou, wie geht’s dir?“ auch als Text. Das Tablet begrüßt dich einmal pro Besuch im Kamerabereich. Bei Gästen, mehreren erkannten Gesichtern oder unsicherer Zuordnung bleibt es still.

**Kamera an · Pausieren** schaltet die Kamera auf diesem Gerät aus. Ein verdeckter Tab, eine verlorene Serververbindung und der manuell geöffnete Ruhemodus unterbrechen die Begrüßung. Nutze bei Bedarf **Display wach halten**, wenn das Tablet sein Display abschaltet.

Unter dem Formular siehst du die gemeinsame Bewohnerliste. Alle Geräte mit Zugang zum Haushalt können die Profile ansehen, verwenden oder löschen. Die Gesichtsvorlagen liegen auf dem Heimserver. Kamerabilder bleiben auf dem jeweiligen Gerät. **Löschen** entfernt das Profil für den ganzen Haushalt. Die Liste zeigt gespeicherte Profile und keinen Anwesenheitsstatus.

Wenn du bereits ein Profil im selben Browser unter derselben Adresse eingerichtet hast, erscheint es unter **Bisherige Profile auf diesem Gerät**. Mit **Übernehmen** kannst du es nach Zustimmung der betreffenden Person in die gemeinsame Liste verschieben. Ein Profil, das unter einer anderen Adresse oder in einem anderen Browser gespeichert ist, lässt sich nur dort übernehmen, sofern die Adresse dieselbe Zuhause.-Installation mit sicherem Zugang öffnet.

---

## 5. Offline-Verhalten, Sicherung & Fehlerbehebung

| Situation | Verhalten / Lösung |
| --- | --- |
| **Internet kurzzeitig weg** | `Zuhause.` zeigt automatisch zuletzt gespeicherte Wetter- und Gebetsdaten mit Hinweis *(Cache)* an und aktualisiert selbstständig, sobald das Internet zurück ist. |
| **PC im Ruhemodus / Server gestoppt** | Das Tablet zeigt den letzten gespeicherten Stand im Offline-Modus an. Nach Neustart des PCs verbindet sich das Tablet automatisch neu. |
| **„Zugangsschlüssel prüfen“** | Die URL einmalig erneut inklusive `#<ZUGANGSSCHLÜSSEL>` öffnen (wird beim Serverstart in der Konsole angezeigt). |
| **spacedesk nicht erreichbar** | Prüfen, ob die *spacedesk Driver Console* auf dem PC läuft und Windows-Firewall TCP-Port `28252` im privaten Netzwerk zulässt. |
| **Datensicherung** | Die JSON-Sicherung enthält keine Bewohnerprofile. Eine Kopie von `family.sqlite` bei gestopptem Server enthält auch Namen und Gesichtsmerkmale. Bewahre diese Datei und `access.key` geschützt auf. |

---

*Technische Details zur Architektur und Erweiterung findest du in [ARCHITECTURE.md](./ARCHITECTURE.md) und [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md).*
