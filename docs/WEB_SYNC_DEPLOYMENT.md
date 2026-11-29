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

Für die Begrüßung braucht der Browser eine HTTPS-Adresse mit einem Zertifikat, dem das Tablet vertraut. Der Python-Server kann TLS direkt übernehmen und bleibt im Heimnetz. Auf dem Tablet genügt der normale Browser.

1. Wähle eine feste LAN-IP oder einen DNS-Namen, den das Tablet im Heimnetz erreicht. Stelle ein Zertifikat mit genau dieser Adresse als Subject Alternative Name bereit. Für ein privates Testnetz kannst du mit [mkcert](https://github.com/FiloSottile/mkcert#mobile-devices) auf dem Host ein Zertifikat erzeugen und die öffentliche Stamm-CA auf dem Tablet als vertrauenswürdig einrichten. Private Schlüssel bleiben auf dem Host. Installiere das Stammzertifikat nur auf Geräten, die du selbst verwaltest.
2. Starte Zuhause. aus derselben PowerShell-Sitzung, in der du Zertifikat, Schlüssel und WLAN-Adresse angibst. Ersetze die Beispielwerte durch deine echten Pfade und deine LAN-IP.

   ```powershell
   $env:ZUHAUSE_TLS_CERT = 'C:\Zuhause-TLS\tablet.pem'
   $env:ZUHAUSE_TLS_KEY = 'C:\Zuhause-TLS\tablet-key.pem'
   $env:ZUHAUSE_TLS_HOSTNAME = '192.168.0.15'
   python server.py
   ```

3. Öffne die ausgegebene HTTPS-Adresse am Tablet. Der QR-Code für weitere Geräte verwendet dieselbe HTTPS-Adresse. Wenn der Browser eine Zertifikatswarnung zeigt, prüfe Adresse und Vertrauen, bevor du Kamerazugriff erteilst.

Zertifikat und Schlüssel gehören außerhalb des Projektordners und des Containers in einen geschützten Verzeichnisbaum. Wenn du Docker nutzt, binde sie schreibgeschützt ein und gib die Pfade im Container an. Ohne die drei Variablen startet der Server wie bisher über HTTP. Beim Wechsel zu HTTPS kann die Browser-App neu hinzugefügt werden müssen. Die gemeinsame Datenbank bleibt dieselbe, lokale Browserdaten sind an die jeweilige Adresse gebunden.
