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
