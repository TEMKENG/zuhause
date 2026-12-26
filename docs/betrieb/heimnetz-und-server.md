# Heimnetz & Server

Bedienung: [Schnellstart](../benutzer/schnellstart.md).
`Zuhause.` läuft privat im eigenen WLAN mit gemeinsamer `family.sqlite` — ohne Cloud-Konto, VPN-Pflicht oder Router-Portfreigabe.

## Standardbetrieb im WLAN (Port 8765)

1. **Windows-Firewall einmalig für privates Netz öffnen** (Admin-PowerShell):
   ```powershell
   New-NetFirewallRule -DisplayName "Zuhause Dashboard" -Direction Inbound -Protocol TCP -LocalPort 8765 -Action Allow -Profile Private
   ```
2. **Starten:** `Starten.cmd` oder `python server.py`.
3. **Koppeln:** Unter **⊞ QR-Code** den lokal erzeugten Code mit Tablet/Smartphone im selben WLAN scannen (`http://<LAN-IP>:8765/`) und den Schlüssel separat eingeben. HTTP überträgt Schlüssel und Cookie unverschlüsselt. Nutze im WLAN HTTPS. Sind alte Links im Umlauf, ersetze den Schlüssel bei gestopptem Server und kopple alle Geräte erneut. Änderungen synchronisieren sofort per SSE (`GET /api/events`).
4. **Heimnetz-Schutz (`network.lan_only = true`, Standard):** Blockiert Zugriffe außerhalb privater LAN-/Loopback-Netze (`192.168.0.0/16`, `10.0.0.0/8`, `172.16.0.0/12`, `127.0.0.1`).

## Direktstart oder Docker {#direktstart-oder-docker}

| Betriebsart | Einsatz & Persistenz |
|---|---|
| **Direktstart (`Starten.cmd` / `python server.py`)** | Windows-/Linux-Host mit installiertem Python 3; Daten liegen in `ZUHAUSE_DATA_DIR` (Standard: Projektordner). |
| **Docker ([Dockerfile](https://github.com/TEMKENG/zuhause/blob/develop/Dockerfile))** | Dauerhafter Heimserver/NAS (`--restart unless-stopped`); `/data` (und optional `/app/media`) zwingend als Volume mounten, damit `family.sqlite` und `access.key` erhalten bleiben. |

## Serverumzug

- Server stoppen und `family.sqlite`, `access.key` (sowie ggf. `media/` und `https-config.json`) in das neue Datenverzeichnis kopieren (`/api/backup` allein enthält weder `access.key` noch `residents` oder Medien). Dem Heimserver im Router eine feste LAN-IP geben und Standby am Netzteil deaktivieren.
- **Origin-Hinweis:** Ändert sich Protokoll, IP/Hostname oder Port, bleiben `family.sqlite`-Daten erhalten, browserlokale `localStorage`-Werte (Key, Kamera-Einwilligung, Namensfortschritt, Resilienz-Modell) müssen am Endgerät neu verbunden bzw. importiert werden.

## HTTPS für die Tablet-Kamera {#https-kamera}

Für Listen, Termine, Wetter und Ruhemodus genügt HTTP. Nur der Browser-Kamerazugriff der freiwilligen Bewohnerbegrüßung verlangt einen vertrauenswürdigen HTTPS-Kontext (oder `localhost`). TLS-Umgebungsvariablen (`ZUHAUSE_TLS_CERT`, `ZUHAUSE_TLS_KEY`, `ZUHAUSE_TLS_HOSTNAME`) haben Vorrang vor `https-config.json` im Datenverzeichnis. Zertifikate und Schlüssel immer außerhalb des Repositorys ablegen.

### Option A: Duck DNS + Let’s Encrypt (DNS-01 ohne Portfreigabe)

1. Feste private LAN-IP im Router reservieren und bei [Duck DNS](https://www.duckdns.org/) auf eine eigene Subdomain eintragen.
2. Mit [Lego v5+](https://go-acme.github.io/lego/install/) (PowerShell 7) Zertifikat per DNS-Challenge ausstellen (alle < 30 Tage vor Ablauf wiederholen und Server neu starten):
   ```powershell
   $domain = 'mein-zuhause.duckdns.org'
   $acmeDir = Join-Path $env:LOCALAPPDATA 'Zuhause-TLS\letsencrypt'
   $email = Read-Host 'E-Mail für Let''s Encrypt'
   try {
       $env:DUCKDNS_TOKEN = Read-Host 'Duck-DNS-Token' -MaskInput
       lego run --path $acmeDir --email $email --accept-tos --dns duckdns --domains $domain --renew-days 30
       if ($LASTEXITCODE -ne 0) { throw 'Zertifikat fehlgeschlagen.' }
   } finally {
       Remove-Item Env:DUCKDNS_TOKEN -ErrorAction SilentlyContinue
   }
   ```
3. `https-config.json` im Datenverzeichnis schreiben und neu starten:
   ```powershell
   $dataDir = if ($env:ZUHAUSE_DATA_DIR) { $env:ZUHAUSE_DATA_DIR } else { $PWD.Path }
   @{
       cert = Join-Path $acmeDir "certificates\$domain.crt"
       key = Join-Path $acmeDir "certificates\$domain.key"
       hostname = $domain
   } | ConvertTo-Json | Set-Content (Join-Path $dataDir 'https-config.json') -Encoding utf8
   .\Starten.cmd
   ```
   *(Falls der Router DNS-Rebinding auf private IPs blockiert, die Domain im lokalen Router-DNS auf die LAN-IP eintragen.)*

### Option B: Privates Zertifikat (`mkcert`)

Stamm-CA nur auf selbst verwalteten Geräten installieren, SAN-Zertifikat für die feste LAN-IP ausstellen und per Umgebungsvariablen starten:

```powershell
$env:ZUHAUSE_TLS_CERT = 'C:\Zuhause-TLS\tablet.pem'
$env:ZUHAUSE_TLS_KEY = 'C:\Zuhause-TLS\tablet-key.pem'
$env:ZUHAUSE_TLS_HOSTNAME = '192.168.0.15'
python server.py
```
