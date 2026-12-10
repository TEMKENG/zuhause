# Offline, Sicherung & Hilfe

| Situation | Verhalten / Lösung |
| --- | --- |
| **Internet kurzzeitig weg** | `Zuhause.` zeigt automatisch zuletzt gespeicherte Wetter- und Gebetsdaten mit Hinweis *(Cache)* an und aktualisiert selbstständig, sobald das Internet zurück ist. |
| **PC im Ruhemodus / Server gestoppt** | Das Tablet zeigt den letzten gespeicherten Stand im Offline-Modus an. Nach Neustart des PCs verbindet sich das Tablet automatisch neu. |
| **„Zugangsschlüssel prüfen“** | Die URL einmalig erneut inklusive `#<ZUGANGSSCHLÜSSEL>` öffnen (wird beim Serverstart in der Konsole angezeigt). |
| **spacedesk nicht erreichbar** | Prüfen, ob die *spacedesk Driver Console* auf dem PC läuft und Windows-Firewall TCP-Port `28252` im privaten Netzwerk zulässt. |
| **Datensicherung** | Die JSON-Sicherung enthält keine Bewohnerprofile. Eine Kopie von `family.sqlite` bei gestopptem Server enthält auch Namen und Gesichtsmerkmale. Bewahre diese Datei und `access.key` geschützt auf. |

Technische Hintergründe stehen in der [Architektur](../entwickler/architektur.md), der Betrieb auf einem eigenen Heimserver unter [Heimnetz & Server](../betrieb/heimnetz-und-server.md).
