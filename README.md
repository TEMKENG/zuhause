# Zuhause. — Ein Haushaltsdashboard fürs alte Tablet

Mit **Zuhause.** wird ein ungenutztes Tablet zum gemeinsamen Dashboard im Heimnetz: Einkaufsliste, Termine, Wetter, Gebetszeiten und Erinnerungen auf einen Blick, in Echtzeit abgeglichen zwischen PC, Tablet und Handy im selben WLAN. Kein Konto, keine Cloud, keine Router-Portfreigabe.

![Zuhause. Cockpit im Dunkelmodus](./docs/images/cockpit-dark.png)

**Dokumentation:** <https://temkeng.github.io/zuhause/> (Quelle in [`docs/`](docs/index.md), gebaut mit MkDocs).

## Schnellstart

Voraussetzung auf dem Windows-PC ist nur **Python 3** (ohne Zusatzpakete). Tablet und Handy brauchen nur einen Browser im selben WLAN.

1. Einmalig die Firewall für das private Netz öffnen (PowerShell als Administrator):
   ```powershell
   New-NetFirewallRule -DisplayName "Zuhause Dashboard" -Direction Inbound -Protocol TCP -LocalPort 8765 -Action Allow -Profile Private
   ```
2. `Starten.cmd` doppelklicken oder `python server.py` ausführen.
3. Am PC die angezeigte Adresse öffnen und den Schlüssel aus `access.key` eingeben. Auf dem Tablet den **⊞ QR-Code** scannen und separat koppeln. [Windows- und Android-Build](docs/entwickler/entwicklung.md#tauri).

Alles Weitere: [Schnellstart & Einrichtung](docs/benutzer/schnellstart.md), [Funktionen](docs/benutzer/funktionen.md), [Heimserver, Docker & HTTPS](docs/betrieb/heimnetz-und-server.md).

## Entwicklung

```sh
python scripts/pruefen.py          # Syntax, Python- und Node-Tests (Node.js 18+)
python scripts/pruefen.py --doku   # zusätzlich Doku-Links und mkdocs build --strict
```

Aufbau, API und Verträge: [Entwicklung](docs/entwickler/entwicklung.md). Regeln für Coding-Agenten: [AGENTS.md](AGENTS.md) und [agent.md](agent.md). Änderungen: [CHANGELOG.md](CHANGELOG.md).
