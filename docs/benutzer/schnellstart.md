# Schnellstart & Einrichtung

Mit **Zuhause.** kannst du ein ungenutztes Tablet als gemeinsame Anlaufstelle für Einkaufslisten, Termine, Wetter und Erinnerungen verwenden. Ein Rechner im Heimnetz betreibt die App, und das Tablet zeigt sie im Browser an. Prüfe zuerst, ob das Dashboard im vorhandenen Browser flüssig läuft und sich gut bedienen lässt.

`Zuhause.` ist für dein **privates Heimnetz (gleiches WLAN)** gedacht, da alle verbundenen Geräte auf eure gemeinsame Haushalts-Datenbank (`family.sqlite`) zugreifen.

## Was muss vorher installiert sein?
- **Auf dem Windows-PC:** Nur **Python 3** (keine Zusatzpakete). Einmalig in der Windows-Firewall TCP-Port `8765` für das private Netzwerk erlauben:
  ```powershell
  New-NetFirewallRule -DisplayName "Zuhause Dashboard" -Direction Inbound -Protocol TCP -LocalPort 8765 -Action Allow -Profile Private
  ```
- **Auf Tablet & Smartphone:** **Keine zusätzliche App** (kein Tailscale, kein VPN) nötig – einfach den vorhandenen Browser (Chrome / Safari) im **selben WLAN** nutzen!
- **Optional (nur für Zweitbildschirm):** *spacedesk Driver Console* auf dem PC und *spacedesk Viewer* auf dem Tablet.

## Windows-App ohne Heimserver

Öffne das Setup und wähle **Deutsch**, **English** oder **Français**. Die Auswahl gilt für das Installationsprogramm. Bei vorhandenem WebView2 startet die installierte App auch beim ersten Öffnen ohne Internet, Python-Installation, DNS-Adresse oder Zugangsschlüssel. Fehlt WebView2, erfordert dessen Einrichtung gegebenenfalls Internet.

Einkäufe, Aufgaben, Notizen und Termine bleiben auf diesem PC. Wetter und Gebetszeiten aktualisieren sich bei Verbindung im Hintergrund. Ohne Netz erscheinen die letzten verfügbaren Werte. Beim ersten Offline-Start fehlen sie noch. Auch die Ortssuche und das Laden externer Kalender benötigen Internet.

Die Windows-App führt einen eigenen Haushalt. Sie übernimmt keine Daten vom bisherigen Heimserver und synchronisiert sich nicht mit anderen Geräten. Für einen gemeinsamen Haushalt verwende den Browser und den Heimserver wie unten beschrieben.

## Starten & verbinden
1. **Server auf dem Windows-PC starten:**
   - Doppelklicke auf `Starten.cmd` im Projektordner (oder führe `python server.py` aus).
   - Das Konsolenfenster zeigt deine lokale Adresse und deine **WLAN-Adresse** an:
     - `Zuhause. Lokal: http://127.0.0.1:8765/` (für den PC selbst)
     - `Zuhause. WLAN:  http://<PC-WLAN-IP>:8765/` (für Tablet & Smartphone im selben WLAN)
   - Kopple zuerst den PC wie unten beschrieben.
2. **Auf Tablet & Smartphone öffnen (am einfachsten per QR-Code):**
   - Klicke auf dem PC in `Zuhause.` oben rechts auf **⊞ QR-Code** (oder unter *⚙ Einrichten*) und scanne den Code einfach mit der Kamera deines Handys oder Tablets im **selben WLAN** – kein Abtippen langer URLs nötig!
   - Öffne alternativ die **WLAN-Adresse**. Gib auf jedem Gerät im Feld **Zugangsschlüssel vom Heimserver** den Inhalt von `access.key` im Datenverzeichnis ein (bei entsprechender Konfiguration den Wert von `ZUHAUSE_ACCESS_KEY`). Wähle **Gerät verbinden**. Die Sitzung gilt 30 Tage. Verwende im WLAN möglichst die [HTTPS-Adresse](../betrieb/heimnetz-und-server.md#https-kamera).
   - Änderungen auf dem Handy sind sofort in Echtzeit auf Tablet und PC sichtbar.
   - **Tipp:** Wenn der Browser **„Zum Startbildschirm hinzufügen“** anbietet, kannst du Zuhause. danach direkt über das Symbol öffnen.

> **Datenschutz & Heimnetz-Schutz:** Standardmäßig ist unter **⚙ Einrichten** die Option **„Nur Geräte im selben WLAN/Heimnetz erlauben“** aktiv. Dadurch bleiben eure privaten Familiendaten strikt im eigenen WLAN – nicht im öffentlichen Internet. Eine Router-Portfreigabe ist nicht nötig.

## Standort festlegen
Beim ersten Start erscheint oben ein Hinweisbanner zur Standort-Einrichtung (jederzeit änderbar unter **⚙ Einrichten**):
- **Automatisch erkennen (`◎ Standort automatisch erkennen`):** Nutzt die Standortfreigabe des Browsers. *(Hinweis: Im lokalen HTTP-Netz erlauben manche Browser Geolocation nur über HTTPS – in diesem Fall einfach die manuelle Suche nutzen.)*
- **Manuelle Ortsuche:** Gib deinen Ort ein (z. B. *Gaimersheim*, *München*, *Ingolstadt*) und wähle das passende Ergebnis aus. Wetter, Sonnenzeiten und Gebetszeiten passen sich sofort an.
- **Datenschutz:** Deine Koordinaten werden vor Abfragen an Wetter- oder Gebetsdienste automatisch auf ca. 1 km gerundet.

## Gebetszeiten konfigurieren
Unter **⚙ Einrichten → Gebetszeiten** kannst du einstellen:
- **Berechnungsmethode:** z. B. *Muslim World League (MWL)*, *Diyanet*, *ISNA*, *Umm Al-Qura*, *Ägypten*, *Karachi* oder *UOIF*.
- **Madhhab (Asr-Berechnung):** *Standard (Schafi'i, Maliki, Hanbali)* oder *Hanafi*.
- **Benachrichtigungen & Vorlaufzeit:** Optional dezenter Hinweis (z. B. 10 Minuten vor jedem Gebet) und sanfter Hinweiston.
- *Hinweis: Bitte die berechneten Zeiten einmalig mit deiner lokalen Moschee abgleichen.*

## Zweitbildschirm mit spacedesk einrichten
Mit **🖥 Zweitbildschirm** verbindest du dein Tablet mit einem Klick als erweiterten Monitor für deinen Windows-PC:

1. **Auf dem Windows-PC:** Offizielle **spacedesk Driver Console** installieren und starten (Standard-Port `28252`).
2. **Auf dem Tablet:** Offizielle App **spacedesk (multi monitor app)** aus dem Google Play Store installieren (alternativ steht der offizielle HTML5-Viewer zur Verfügung).
3. **Einmalig koppeln:** Tippe in `Zuhause.` auf **Konfigurieren** bei der Zweitbildschirm-Karte, übernimm die automatisch erkannte PC-IP-Adresse und klicke auf **Speichern & prüfen**.
4. **Ein-Klick-Verbindung aktivieren:** Aktiviere einmalig in der spacedesk-App auf dem Tablet die Option **„Automatic Connect“** für die IP-Adresse deines PCs.
5. **Verbindungsstatus & Wiederverbindung:** Der Status-Indikator oben zeigt jederzeit an, ob dein PC bereit ist (`PC bereit`). Bei Verbindungsabbruch prüft `Zuhause.` automatisch alle 15 Sekunden die Erreichbarkeit.
