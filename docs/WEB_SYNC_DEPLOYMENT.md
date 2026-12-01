# Heimnetz-Sync & Multi-Geräte-Betrieb (PC · Tablet · Smartphone)

`Zuhause.` ist bewusst für den **privaten Einsatz im selben WLAN/Heimnetz** konzipiert: Alle Haushaltsmitglieder greifen über PC, Tablet und Smartphone auf dieselbe lokale Datenbank (`family.sqlite`) zu – **ohne zusätzliche Apps** (kein Tailscale, kein VPN) und **ohne öffentliche Freigabe im Internet**.

---

## 1. Voraussetzungen — Was muss vorher installiert sein?

| Gerät | Erforderlich | Optional |
| --- | --- | --- |
| **Windows-PC (Host)** | **Python 3** + einmalige Firewall-Regel für TCP-Port `8765` (privates Profil) | *spacedesk Driver Console* (Zweitbildschirm) |
| **Tablet & Smartphone** | **Nichts installieren** — normaler Browser im **selben WLAN** | *spacedesk Viewer App* (nur für Zweitbildschirm) |

---

## 2. Empfohlener Standardbetrieb: Nur im selben WLAN per QR-Code (0 €, keine Zusatz-App)

1. **Firewall einmalig freigeben** (PowerShell als Administrator):
   ```powershell
   New-NetFirewallRule -DisplayName "Zuhause Dashboard" -Direction Inbound -Protocol TCP -LocalPort 8765 -Action Allow -Profile Private
   ```
2. **`Starten.cmd`** (oder `python server.py`) starten und auf dem PC öffnen.
3. Oben rechts auf **⊞ QR-Code** (oder unter *Einrichten*) klicken und den QR-Code einfach mit der Kamera von Handy oder Tablet im selben WLAN scannen – **kein Abtippen langer URLs, keine Zusatz-App** nötig!
4. **Heimnetz-Schutz (`network.lan_only = true`, Standard):**
   - Blockiert automatisch alle Anfragen, die nicht direkt aus deinem privaten WLAN/LAN (`192.168.x.x`, `10.x.x.x`, `172.16–31.x.x`, `127.0.0.1`) stammen.
   - Verhindert unbeabsichtigten Zugriff von außerhalb des Heimnetzes.
   - Kann jederzeit unter **⚙ Einrichten → Nur Geräte im selben WLAN/Heimnetz erlauben** umgeschaltet werden.

### Echtzeit-Synchronisation im WLAN
- Jedes Gerät verbindet sich automatisch per **Server-Sent Events** (`GET /api/events`).
- Die Topbar zeigt live `⇄ Live-Sync · N Geräte`.
- Änderungen auf dem Handy erscheinen sofort (< 1 Sekunde) auf dem Tablet und dem PC.

---

## 3. Hinweis zur gemeinsamen Haushalts-Datenbank

`Zuhause.` nutzt eine einzige gemeinsame Haushalts-Datenbank (`family.sqlite`) ohne getrennte Benutzerkonten und ist bewusst für die Menschen **im selben WLAN/Haushalt** gedacht – nicht zum öffentlichen Teilen im Internet. Für eigene Server-Setups liegt optional weiterhin das [Dockerfile](../Dockerfile) bei.

### Direktstart oder Docker

| Startart | Wann sie sinnvoll ist |
| --- | --- |
| **Direktstart mit `Starten.cmd`** | Zuhause. läuft auf deinem Windows-PC und Python ist bereits installiert. Der Direktstart braucht im Alltag nur einen Doppelklick. |
| **Docker** | Du möchtest die App mitsamt ihrer Python-Umgebung als Image auf einem anderen Rechner oder auf einem Docker-fähigen NAS starten. Verwende ein dauerhaftes Volume für `/data`, damit Haushaltsdaten und Zugangsschlüssel beim Ersetzen des Containers erhalten bleiben. |

Die Gesichtserkennung läuft bei beiden Startarten im Browser des Tablets. Für die Frontkamera braucht das Tablet in beiden Fällen eine HTTPS-Adresse mit einem vertrauenswürdigen Zertifikat.

### Einen alten PC als Heimserver nutzen

Wenn dein Hauptrechner häufig ausgeschaltet oder unterwegs ist, kann Zuhause. auf einem alten PC im Heimnetz weiterlaufen. Dieser PC muss eingeschaltet, mit dem Heimnetz verbunden und für das Tablet erreichbar bleiben. Wenn das Dashboard durchgehend verfügbar sein soll, stelle ein, dass der PC am Netzteil nicht automatisch in den Ruhezustand wechselt. Sein Bildschirm kann sich dabei ausschalten.

- **Startart:** Ist Python schon auf dem alten Windows-PC installiert, reicht der Direktstart. Mit Docker kannst du dieselbe Serverumgebung wie beim Testbetrieb verwenden. Für einen automatischen Neustart des Containers kannst du `--restart unless-stopped` setzen. Die Docker-Engine selbst muss nach einem Neustart ebenfalls anlaufen.
- **Daten übernehmen:** Beende Zuhause. auf dem bisherigen Rechner und kopiere `family.sqlite` und `access.key` in das Datenverzeichnis des neuen Servers. Bei Docker ist das das dauerhaft eingebundene Verzeichnis unter `/data`. Kopiere bei Bedarf auch den Ordner `media`.
- **Tablet verbinden:** Gib dem alten PC eine feste LAN-Adresse, etwa über eine Reservierung im Router. Für die Kamera muss das HTTPS-Zertifikat zur Adresse passen. Wenn sich die Adresse, der Port oder das Protokoll ändert, müssen Bewohner ihre lokal gespeicherten Profile am Tablet neu anlegen.

#### Kurzcheck nach der Einrichtung

- [ ] Der Heimserver bleibt eingeschaltet und mit dem Heimnetz verbunden.
- [ ] Das Tablet öffnet Zuhause. auch dann, wenn der Hauptrechner ausgeschaltet ist. Eine Liste lässt sich öffnen und aktualisieren.
- [ ] Falls ihr die persönliche Begrüßung nutzt, öffnet das Tablet die HTTPS-Adresse und der Test unter **Einrichten → Bewohner & persönliche Begrüßung** funktioniert.

## 4. HTTPS für die Tablet-Kamera

Für die freiwillige Begrüßung braucht der Browser eine HTTPS-Adresse mit einem Zertifikat, dem das Tablet vertraut. Für Listen, Termine und Erinnerungen reicht der normale Start im Heimnetz. Der Python-Server kann HTTPS direkt bereitstellen.

### Kostenloses HTTPS mit Duck DNS und Let’s Encrypt

Ein kostenloser Duck-DNS-Name und ein öffentlich vertrauenswürdiges Zertifikat von Let’s Encrypt ersparen die Zertifikatsinstallation auf jedem Tablet. Der Server bleibt im Heimnetz. Die [Zertifikatsprüfung per DNS](https://letsencrypt.org/docs/challenge-types/#dns-01-challenge) braucht keine Portfreigabe am Router.

1. Reserviere im Router eine feste private WLAN-Adresse für den Heimserver. Melde dich bei [Duck DNS](https://www.duckdns.org/) an, lege einen Namen unter **Domains** an und setze dessen IPv4-Eintrag auf diese private Adresse. Die Beispieldomain unten ersetzt du durch deinen eigenen Namen.
2. Installiere [Lego ab Version 5](https://go-acme.github.io/lego/install/) auf dem Heimserver und mache `lego` in PowerShell verfügbar. Verwende für die verdeckte Eingabe im Beispiel PowerShell 7. Das Duck-DNS-Token steht im Bereich **Account** auf der Duck-DNS-Seite.
3. Stelle das Zertifikat aus. Lies vorher die [Bedingungen von Let’s Encrypt](https://letsencrypt.org/repository/), da `--accept-tos` deine Zustimmung angibt. Gib das Token nur bei der verdeckten Abfrage ein.

   ```powershell
   $domain = 'mein-zuhause.duckdns.org'
   $acmeDir = Join-Path $env:LOCALAPPDATA 'Zuhause-TLS\letsencrypt'
   $email = Read-Host 'E-Mail für Let’s Encrypt'
   try {
       $env:DUCKDNS_TOKEN = Read-Host 'Duck-DNS-Token' -MaskInput
       lego run --path $acmeDir --email $email --accept-tos --dns duckdns --domains $domain --renew-days 30
       if ($LASTEXITCODE -ne 0) { throw 'Zertifikat konnte nicht ausgestellt oder erneuert werden.' }
   } finally {
       Remove-Item Env:DUCKDNS_TOKEN -ErrorAction SilentlyContinue
   }
   ```

4. Beende eine bereits laufende Zuhause.-Instanz. Speichere aus dem Projektordner die HTTPS-Einstellungen im Datenverzeichnis. Standardmäßig ist das der Projektordner. Bei gesetztem `ZUHAUSE_DATA_DIR` ist es das konfigurierte Datenverzeichnis.

   ```powershell
   $dataDir = if ($env:ZUHAUSE_DATA_DIR) { $env:ZUHAUSE_DATA_DIR } else { $PWD.Path }
   @{
       cert = Join-Path $acmeDir "certificates\$domain.crt"
       key = Join-Path $acmeDir "certificates\$domain.key"
       hostname = $domain
   } | ConvertTo-Json | Set-Content (Join-Path $dataDir 'https-config.json') -Encoding utf8
   .\Starten.cmd
   ```

5. Öffne am Tablet die angezeigte HTTPS-Adresse. Der QR-Code für weitere Geräte übernimmt diese Adresse. `Starten.cmd` nutzt die gespeicherten Einstellungen auch nach einem Neustart. Wenn der Name im eigenen WLAN nicht auf die private IP auflöst, prüfe den DNS-Eintrag und die DNS-Regeln des Routers. Bei Bedarf hinterlege denselben Namen mit seiner privaten IP im lokalen DNS des Heimnetzes. Für den Zertifikatsnamen bleibt die vollständige Domain maßgeblich.

Für eine manuelle Erneuerung führst du Schritt 3 in den letzten 30 Tagen der Gültigkeit erneut aus. Wenn Lego ein neues Zertifikat ausstellt, starte Zuhause. anschließend neu, damit der Server es lädt. Eine automatische Erneuerung gehört nicht zum eingebauten Python-Server.

### Alternative mit privatem Zertifikat

1. Wähle eine feste LAN-IP oder einen DNS-Namen, den das Tablet im Heimnetz erreicht. Stelle ein Zertifikat mit genau dieser Adresse als Subject Alternative Name bereit. Für ein privates Testnetz kannst du mit [mkcert](https://github.com/FiloSottile/mkcert#mobile-devices) auf dem Host ein Zertifikat erzeugen und die öffentliche Stamm-CA auf dem Tablet als vertrauenswürdig einrichten. Private Schlüssel bleiben auf dem Host. Installiere das Stammzertifikat nur auf Geräten, die du selbst verwaltest.
2. Starte Zuhause. aus derselben PowerShell-Sitzung, in der du Zertifikat, Schlüssel und WLAN-Adresse angibst. Ersetze die Beispielwerte durch deine echten Pfade und deine LAN-IP.

   ```powershell
   $env:ZUHAUSE_TLS_CERT = 'C:\Zuhause-TLS\tablet.pem'
   $env:ZUHAUSE_TLS_KEY = 'C:\Zuhause-TLS\tablet-key.pem'
   $env:ZUHAUSE_TLS_HOSTNAME = '192.168.0.15'
   python server.py
   ```

3. Öffne die ausgegebene HTTPS-Adresse am Tablet. Der QR-Code für weitere Geräte verwendet dieselbe HTTPS-Adresse. Wenn der Browser eine Zertifikatswarnung zeigt, prüfe Adresse und Vertrauen, bevor du Kamerazugriff erteilst.

Zertifikat und Schlüssel gehören außerhalb des Projektordners und des Containers in einen geschützten Verzeichnisbaum. Wenn du Docker nutzt, binde sie schreibgeschützt ein und verwende Pfade aus Sicht des Containers. Die drei TLS-Umgebungsvariablen haben Vorrang vor `https-config.json`. Wenn weder TLS-Variablen noch die Datei vorhanden sind, startet der Server über HTTP. Beim Wechsel zu HTTPS kann die Browser-App neu hinzugefügt werden müssen. Die gemeinsame Datenbank bleibt dieselbe, lokale Browserdaten sind an die jeweilige Adresse gebunden.
