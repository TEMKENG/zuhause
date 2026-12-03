# Auftrag A – 99 Namen im Ruhemodus

## Bestandsaufnahme vor den Änderungen (2026-12-03)

Sauberer Ausgangszustand auf `develop`; Python-Stdlib/SQLite-Server, Vanilla-JS-PWA, kein Bundler. Untersucht wurden Backend-Module, Frontend-Controller, HTML/CSS, Service Worker, Tests sowie Architektur-, Entwickler-, Benutzer-, Visions- und Backlog-Dokumentation. Bestehend: Wetter/AlAdhan mit RAM-/SQLite-Cache, SSE, Termine/Einkauf/Aufgaben/Pinnwand, Briefing, Klima, Routinen, Wartungshistorie, Ambient, spacedesk, lokale Gesichtserkennung. Ruhemodus: `ambient.js` sendet `zuhause:rest`, `restinfo.js` berechnet Gebet/Termin; globale Ticks für Uhr, Notizen und Bewegung bestehen bereits. Keine Namensdaten oder entsprechender Auswahlfortschritt vorhanden.

Die vorherige Discovery samt verworfenen/zurückgestellten Ideen steht unverändert im Backlog. Sie ist von Auftrag A und der neuen Discovery getrennt. Arbeitsbranch `feat/rest-names-and-discovery`: beide Aufträge müssen gemeinsam prüfbar sein; ohne unnötige Zwischencommits lassen sich zwei getrennte Branches nicht sinnvoll aufeinander aufbauen. Keine Commits, Merges, Pushes oder Deployments vorgesehen.

## Inhalt und Quellen

- Zentrale, unveränderliche Datenquelle: `static/js/allah-names.js`, 99 Datensätze mit stabiler ID, arabischer Schreibung, deutsch lesbarer Transliteration, deutscher Bedeutung, kurzer Erklärung und Alltagsimpuls.
- **Abgerufene und vollständig geprüfte Referenztabelle:** Islamic Relief Worldwide, [99 Names of Allah (Al Asma ul Husna)](https://islamic-relief.org/99-names-of-allah-al-asma-ul-husna/), Abruf 03.12.2026. Namen, Reihenfolge und Grundbedeutungen gegen diese Liste abgeglichen. Englische Kurzglossen nicht mechanisch übersetzt: etwa Al-Baari’ als Hervorbringer, Al-Baa’ith als Auferweckender. Al-Qaadir wird passend zur arabischen Form القادر geschrieben, nicht „Al-Qadeer“ aus der englischen Tabelle.
- **Primärtext zusätzlich online abgeglichen:** Quran.com API v4, `https://api.quran.com/api/v4/quran/verses/uthmani?chapter_number=59`, Abruf 03.12.2026; Verse 59:22–24 mit arabischen Namen erfolgreich gelesen.
- **Primärstellen zur Einordnung:** Koran [7:180](https://quran.com/7/180) (schöne Namen und Anrufung), [59:22–24](https://quran.com/59/22-24) (mehrere Namen), [112:1–4](https://quran.com/112) (Al-Ahad, As-Samad), [57:3](https://quran.com/57/3) (Al-Awwal, Al-Aakhir, Az-Zaahir, Al-Baatin), [24:35](https://quran.com/24/35) (An-Nuur). Quellenverweise, keine Behauptung, alle 99 Namen stünden in diesen Versen.
- Überlieferung zu 99 Namen: [Sahih al-Bukhari 2736](https://sunnah.com/bukhari:2736). Der direkte Webabruf von Sunnah.com und der britischen Islamic-Relief-Seite war hier durch Zugriffsschutz blockiert; sie wurden **nicht** als erfolgreich online verifiziert ausgegeben. Die Worldwide-Tabelle war zugänglich.

**Redaktionelle Grenzen:** Die verbreitete 99er-Aufzählung ist keine unter allen Gelehrten einheitliche abschließende Liste aller Namen Allahs. Die Überlieferung zur Zahl 99 bestätigt nicht automatisch jede verbreitete Aufzählung. Einige Einträge (z. B. Ad-Daarr/An-Naafi’, Al-Khaafid/Ar-Raafi’) werden als zusammengehörige Attribute betrachtet; insbesondere Ad-Daarr wird nicht isoliert als Aufforderung verstanden. Bedeutungen und Erklärungen sind knappe deutsche Annäherungen, keine Fatwa. Alltagsimpulse sind redaktionelle Anregungen, keine überlieferten Du’a-Texte, Rezitationszahlen oder Wirkversprechen. Eine fachgelehrte Schlussprüfung bleibt empfehlenswert.

Arabisch ist bewusst **ohne Vokalzeichen** gespeichert: keine fehlerhaften führenden Harakat oder arabischen Präsentationsformen aus der Webtabelle; Hamza-Schreibungen und zusammengesetzte Namen bereinigt. Deutsch lesbare Lautannäherung: `aa/ii/uu` für lange Vokale, `sch/dsch` statt englischem sh/j; `’` markiert nicht vollständig deutsch nachbildbare Laute. Sie ersetzt keinen Ausspracheunterricht. Arabisch wird als `lang="ar" dir="rtl"` mit Systemschrift und großer Schriftgröße dargestellt; kein externer Font-/Audiodienst.

## Rotation und Persistenz

`restnames.js` exportiert einen separat testbaren Controller. `INTERVAL_MS = 300000` ist die zentrale Konstante. Fisher-Yates mischt alle 99 Indexwerte. Erst nach vollständigem Zyklus wird neu gemischt; ggf. werden die ersten zwei Positionen vertauscht, um unmittelbare Wiederholung zu verhindern.

`localStorage["zuhause.restNames.v1"]`: Version, Bag, Index, Restzeit und aktive Deadline. Validierung prüft vollständige Permutation, Wertebereiche und Zeitwerte; bei ungültigen Daten neuer Zyklus, bei gesperrtem/vollen Speicher Betrieb im RAM. Keine Serverübertragung, kein geräteübergreifender Fortschritt.

- Start: genau ein Timeout, einmalige Sichtbarkeits-/Fokuslistener. Mehrfaches Starten ist idempotent.
- Ende/`pagehide`: Timeout und aktive Listener entfernen, verbleibende Zeit speichern. Cockpit-Zeit zählt nicht zur Anzeigezeit. Wiederöffnen setzt denselben Namen mit Restzeit fort.
- Hintergrund: Timeout entfernen; Deadline läuft weiter, solange der Ruhemodus aktiv bleibt. Bei Sichtbarkeit/Fokus anhand `Date.now()` nachholen. Nach langer Abwesenheit **genau einen** Namen weiterschalten und diesem volle fünf Minuten geben; keine unsichtbaren Namen verbrauchen.
- Neuladen nach Abbruch ohne `pagehide`: gespeicherte aktive Deadline prüfen. Rückwärts gestellte Uhr: Wartezeit auf höchstens ein Intervall begrenzen.
- Normales Rendering/Snapshot-Update ruft keinen Auswahlwechsel auf. Sanftes natives Einblenden ohne JS-Animationstimer, `prefers-reduced-motion` respektiert.
- Zwei permanente Lifecycle-Listener (`pageshow/pagehide`) und der bestehende Aktivierungslistener gehören zur Lebensdauer der App; nur aktive Timer/Fokus-/Sichtbarkeitslistener werden mit dem Ruhemodus registriert.

Die bestehenden Notiz-/Bewegungstimer bleiben unverändert. Die Namensfunktion fügt keinen permanenten Intervall hinzu. Kleine Displays dürfen im Overlay scrollen; Gebete, Termine und Wetter werden nicht ersetzt.

## Tests

`tests/test_restnames.cjs`: Datenzahl/Einzigartigkeit/Feldvollständigkeit/Schrift, Fünfminutengrenze, wiederholtes Starten, stabile Anzeige, vollständiger Shuffle-Zyklus und Zyklusübergang, Persistenz mit Restzeit, Hintergrundrückkehr nach langem Schlaf, Ressourcenabbau, kaputter/gesperrter Speicher, rückwärts laufende Uhr. Gemeinsame DOM-/Browserprüfung siehe Abschlussbericht.
