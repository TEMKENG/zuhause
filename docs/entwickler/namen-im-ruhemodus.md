# 99 Namen im Ruhemodus: Quellen & Modulvertrag

Quellen im Code: `static/js/allah-names.js`, `static/js/restnames.js` · Tests: `tests/test_restnames.cjs`.

## Datenbestand und Quellen (`static/js/allah-names.js`)

- **Umfang:** 99 unveränderliche Datensätze (`ZuhauseAllahNames`) mit stabiler ID, arabischer Schreibung, deutsch lesbarer Transliteration, deutscher Bedeutung, kurzer Erklärung und Alltagsimpuls.
- **Geprüfte Referenzen (03.12.2026):**
  - Referenztabelle: Islamic Relief Worldwide, [99 Names of Allah (Al Asma ul Husna)](https://islamic-relief.org/99-names-of-allah-al-asma-ul-husna/) (Reihenfolge und Grundbedeutungen abgeglichen, deutsche Bedeutungen sprachlich präzisiert, z. B. *Al-Qaadir* zu القادر).
  - Primärtext-Abgleich: Quran.com API v4 (Sure 59:22–24 Uthmani) sowie Einordnungsstellen Koran [7:180](https://quran.com/7/180), [59:22–24](https://quran.com/59/22-24), [112:1–4](https://quran.com/112), [57:3](https://quran.com/57/3), [24:35](https://quran.com/24/35) und Hadith-Verweis [Sahih al-Bukhari 2736](https://sunnah.com/bukhari:2736).
- **Redaktionelle & typografische Regeln:**
  - Die 99er-Traditionsliste ist keine unter allen Gelehrten abschließend einheitliche Aufzählung; zusammengehörige Attributpaare (z. B. *Ad-Daarr* / *An-Naafi’*, *Al-Khaafid* / *Ar-Raafi’*) sind kontextuell eingeordnet. Erklärungen und Alltagsimpulse sind redaktionelle Anregungen, keine Fatwa, Du’a-Vorgaben oder Wirkversprechen.
  - Arabisch wird ohne Vokalzeichen/Präsentationsformen (`lang="ar" dir="rtl"`, Systemschrift, keine externen Fonts/Audio) gespeichert; deutsche Lautannäherung nutzt `aa/ii/uu`, `sch/dsch` und `’`.

## Rotations- und Persistenzvertrag (`static/js/restnames.js`)

- **Zyklus & Speicher:** `INTERVAL_MS = 300000` (5 min). Fisher-Yates-Permutation aller 99 Indizes; Neumischung erst nach vollständigem Durchlauf (ggf. Swap der ersten zwei Elemente gegen direkte Wiederholung). Zustand liegt ausschließlich lokal in `localStorage["zuhause.restNames.v1"]` (`version`, `bag`, `index`, Restzeit, aktive Deadline) mit Schema-/Wertebereichsprüfung und RAM-Fallback bei gesperrtem Storage.
- **Timer- & Lifecycle-Disziplin:**
  - Aktivierung über `zuhause:rest`: idempotent, genau **ein** aktiver `setTimeout` plus Sichtbarkeits-/Fokus-Listener; kein permanentes Polling, Snapshot-/Render-Updates schalten den Namen nicht weiter.
  - Verlassen des Ruhemodus / `pagehide`: räumt Timeout und aktive Listener ab und friert die Restzeit ein (Cockpit-Zeit verbraucht keine Anzeigezeit).
  - Rückkehr aus Standby/Hintergrund: gleicht gegen `Date.now()` ab, schaltet nach langer Abwesenheit **genau einen** Namen weiter (mit vollen 5 min Anzeigezeit, keine unsichtbar übersprungenen Namen) und begrenzt rückwärts gestellte Systemuhren auf max. `INTERVAL_MS`.
  - Respektiert `prefers-reduced-motion` und ersetzt weder Uhr, Wetter, Gebet noch Termin im Ruhemodus.
