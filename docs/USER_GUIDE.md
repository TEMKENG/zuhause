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
- Im **☾ Ambient-Ruhemodus** erscheinen eine sanft wandernde Uhrzeit, das nächste Gebet, die aktuelle Temperatur sowie abwechselnde Nachrichten von eurer Familien-Pinnwand. Ein Tipp auf das Display weckt das Cockpit sofort wieder auf.

![Ambient-Ruhemodus](./images/ambient-rest.png)

### Feature 5 – Digital Home Memory
Im Tab **❖ Home Memory** vergisst du keine Wartung mehr – z. B. Luftreiniger-Filter, Kaffeemaschine entkalken, Rauchmelder prüfen oder Ablaufdaten:
- Farbcodierte Status-Badges (*Überfällig*, *Heute fällig*, *In X Tagen*, *OK*).
- Mit **✓ Erledigt** dokumentierst du eine Aufgabe mit optionaler Notiz in der **Erledigungs-Historie**; der nächste Fälligkeitstermin berechnet sich automatisch aus dem Intervall.

![Digital Home Memory](./images/home-memory.png)

### Persönliche Begrüßung am Tablet

1. Öffne Zuhause. am Tablet über die [HTTPS-Adresse im Heimnetz](WEB_SYNC_DEPLOYMENT.md#4-https-für-die-tablet-kamera).
2. Gehe zu **Einrichten → Bewohner & persönliche Begrüßung**. Gib deinen Vornamen ein, bestätige das freiwillige Profil und tippe auf **Profil hinzufügen**. Erlaube den Kamerazugriff und schau allein aus kurzer Entfernung ins Tablet. Jeder Bewohner kann so einmal ein eigenes Profil hinzufügen.
3. Tippe auf **Begrüßung einschalten** und danach auf **Ton testen**. Für die Sprache braucht der Browser eine installierte lokale deutsche Stimme. Je nach Browser kann nach dem Neuladen ein erneuter Tipp für den Ton nötig sein.
4. Lass das Dashboard geöffnet. Bei einer eindeutigen Zuordnung erscheint „Hey Thibou, wie geht’s dir?“ auch als Text. Das Tablet begrüßt dich einmal pro Besuch im Kamerabereich. Bei Gästen, mehreren erkannten Gesichtern oder unsicherer Zuordnung bleibt es still.

**Kamera an · Pausieren** schaltet die Kamera aus. Ein verdeckter Tab und der manuell geöffnete Ruhemodus unterbrechen den Betrieb ebenfalls. Bei eingeschalteter Begrüßung bleibt das Dashboard nach Ablauf des automatischen Ruhemodus geöffnet. Wenn das Tablet sein Display abschaltet, nutze bei Bedarf **Display wach halten** oder die Display-Einstellungen des Tablets. Mit **Löschen** entfernst du den Namen und die Gesichtsmerkmale eines Profils. Profile bleiben in diesem Browser erhalten und werden nicht mit anderen Geräten synchronisiert. Beim Löschen der Websitedaten oder Wechsel der Adresse richtet jeder sein Profil neu ein.

---

## 5. Offline-Verhalten, Sicherung & Fehlerbehebung

| Situation | Verhalten / Lösung |
| --- | --- |
| **Internet kurzzeitig weg** | `Zuhause.` zeigt automatisch zuletzt gespeicherte Wetter- und Gebetsdaten mit Hinweis *(Cache)* an und aktualisiert selbstständig, sobald das Internet zurück ist. |
| **PC im Ruhemodus / Server gestoppt** | Das Tablet zeigt den letzten gespeicherten Stand im Offline-Modus an. Nach Neustart des PCs verbindet sich das Tablet automatisch neu. |
| **„Zugangsschlüssel prüfen“** | Die URL einmalig erneut inklusive `#<ZUGANGSSCHLÜSSEL>` öffnen (wird beim Serverstart in der Konsole angezeigt). |
| **spacedesk nicht erreichbar** | Prüfen, ob die *spacedesk Driver Console* auf dem PC läuft und Windows-Firewall TCP-Port `28252` im privaten Netzwerk zulässt. |
| **Datensicherung** | Unter **⚙ Einrichten → ↓ Vollständige Sicherung (JSON)** die Serverdaten exportieren oder bei gestopptem Server `family.sqlite` und `access.key` sichern. Bewohnerprofile verbleiben auf dem jeweiligen Tablet. |

---

*Technische Details zur Architektur und Erweiterung findest du in [ARCHITECTURE.md](./ARCHITECTURE.md) und [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md).*
