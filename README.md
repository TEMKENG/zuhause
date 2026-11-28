# Zuhause. — Intelligentes Home-Dashboard für Tablets

Modernes, lokales Smart-Home-Cockpit für Tablets (z. B. Samsung Galaxy Tab A, Android 10) ohne externe Build- oder Python-Paketabhängigkeiten.

## Starten

Python 3 ist erforderlich; es werden ausschließlich Bibliotheken der Python-Standardbibliothek verwendet.

```powershell
python server.py
```

Alternativ `Starten.cmd` doppelklicken. Der Server gibt sowohl die lokale Adresse als auch die erkannten LAN-Adressen für das Tablet inklusive Zugangsschlüssel (`#...`) aus (Port `8765`).

## Funktionsumfang

- **Standortbasierte Daten (Open-Meteo & AlAdhan)**:
  - Automatische Standorterkennung per Browser-Geolocation (mit Freigabeabfrage) sowie manuelle Ortsuche.
  - Datenschutz: Koordinaten werden vor externen Abfragen auf ca. 1 km gerundet.
  - Aktuelles Wetter, 12-Stunden-Verlauf und 5-Tage-Vorhersage.
  - Fünf tägliche Gebetszeiten, Sonnenauf- und Sonnenuntergang, Live-Countdown, wählbare Berechnungsmethoden (MWL, Diyanet, ISNA, Umm Al-Qura, Ägypten, Karachi, UOIF), Madhhab-Auswahl (Standard / Hanafi) sowie optionale Benachrichtigungen.
- **Zweitbildschirm mit spacedesk**:
  - Ein-Klick-Start über die offizielle Android-App (`ph.spacedesk.beta` via `intent://`) oder den offiziellen spacedesk HTML5 Viewer (`http://viewer.spacedesk.net/`).
  - Live-Erreichbarkeitsprüfung auf dem offiziellen spacedesk-Port TCP `28252`, Speicherung der PC-Adresse, automatische Wiederverbindung und Einrichtungshinweise.
- **Feature 1 – Intelligent Daily Briefing**: Automatische Tageszusammenfassung aus Wetter, Gebetszeiten, Sonnenzeiten, Terminen und fälligen Wartungen.
- **Feature 2 – Smart Climate & Ventilation Assistant**: Lüftungs- und Beschattungsempfehlungen auf Basis realer Wetterdaten (inkl. Taupunkt & absoluter Luftfeuchtigkeit) sowie optionaler echter Innensensoren (`POST /api/sensors/reading`). Ohne Sensoren werden keine Innenwerte erfunden.
- **Feature 3 – Intelligent Home Routines**: Konfigurierbare Routinen für Zeitfenster, Gebetszeiten, Sonnenauf-/untergang und Wetterbedingungen.
- **Feature 4 – Ambient Home Intelligence**: Kontextabhängige Anpassung (Morgen, Tag, Abend, Nacht-Ambient), Hell-/Dunkelmodus, Display-Dimmung, Wake-Lock-Unterstützung und ruhiger Nacht-Ruhemodus mit schwebender Uhr und Pinnwand-Zitaten.
- **Feature 5 – Digital Home Memory**: Wiederkehrende Wartungen, Filterwechsel, Haushaltsaufgaben und Ablaufdaten inklusive vollständiger Erledigungs-Historie.
- **Offline-Fallback & Datensicherung**: Persistenter SQLite- und Browser-Zwischenspeicher hält Wetter- und Gebetsdaten bei temporären Verbindungsabbrüchen verfügbar. Vollständiger JSON-Export unter *Einrichten*.

## Projektstruktur

- `server.py`: HTTP-Server und REST-API (Port `8765`, geschützt über `access.key`)
- `backend/storage.py`: SQLite-Persistenz (`family.sqlite`, abwärtskompatibel zur bestehenden `items`-Tabelle)
- `backend/providers.py`: Austauschbare Provider für Wetter, Gebetszeiten und Geocoding inkl. Offline-Cache
- `backend/spacedesk.py`: Offizielle spacedesk-Statusprüfung (TCP `28252`) und Startziele
- `backend/intelligence.py`: Testbare Geschäftslogik aller fünf intelligenten Features
- `index.html`, `static/css/app.css`, `static/js/*.js`: Modulare Tablet-Oberfläche
- `tests/`: Automatisierte Backend- (`test_backend.py`) und Frontend-Tests (`test_frontend.cjs`, `test_quotes.cjs`)

## Tests ausführen

```powershell
python -m py_compile server.py backend/storage.py backend/providers.py backend/spacedesk.py backend/intelligence.py
python -m unittest discover -s tests -v
node tests/test_quotes.cjs
node tests/test_frontend.cjs
```
