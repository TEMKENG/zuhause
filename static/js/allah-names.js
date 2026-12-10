/* 99 Namen – Referenzen und redaktionelle Hinweise: docs/entwickler/namen-im-ruhemodus.md. */
(function (root) {
  "use strict";
  var names = [
  {
    "id": 1,
    "arabic": "الرحمن",
    "transliteration": "Ar-Rahmaan",
    "meaning": "Der Allerbarmer",
    "explanation": "Allahs Barmherzigkeit umfasst die Schöpfung.",
    "practice": "Bei Sorgen um andere an Barmherzigkeit denken und um Hilfe bitten."
  },
  {
    "id": 2,
    "arabic": "الرحيم",
    "transliteration": "Ar-Rahiim",
    "meaning": "Der Barmherzige",
    "explanation": "Allah wendet sich Seinen Dienern in Barmherzigkeit zu.",
    "practice": "Nach einem Fehler um Vergebung und einen neuen Anfang bitten."
  },
  {
    "id": 3,
    "arabic": "الملك",
    "transliteration": "Al-Malik",
    "meaning": "Der König",
    "explanation": "Allah gehört die uneingeschränkte Herrschaft.",
    "practice": "Wenn vieles unkontrollierbar scheint, Verantwortung übernehmen und auf Allah vertrauen."
  },
  {
    "id": 4,
    "arabic": "القدوس",
    "transliteration": "Al-Qudduus",
    "meaning": "Der Heilige",
    "explanation": "Allah ist frei von jedem Mangel.",
    "practice": "Beim Nachdenken über eigene Grenzen Allahs Vollkommenheit bedenken."
  },
  {
    "id": 5,
    "arabic": "السلام",
    "transliteration": "As-Salaam",
    "meaning": "Der Friede, der Makellose",
    "explanation": "Allah ist frei von Fehlern; bei Ihm liegt Frieden.",
    "practice": "In einem Streit um inneren Frieden und versöhnliche Worte bitten."
  },
  {
    "id": 6,
    "arabic": "المؤمن",
    "transliteration": "Al-Mu’min",
    "meaning": "Der Sicherheit Gewährende",
    "explanation": "Allah schenkt Sicherheit und bestätigt die Wahrheit.",
    "practice": "Bei Angst um Zuversicht und einen sicheren Weg bitten."
  },
  {
    "id": 7,
    "arabic": "المهيمن",
    "transliteration": "Al-Muhaimin",
    "meaning": "Der Wächter",
    "explanation": "Allah wacht über Seine Schöpfung und kennt sie vollständig.",
    "practice": "Wenn du dich unbeachtet fühlst, dich an Allahs Wissen erinnern."
  },
  {
    "id": 8,
    "arabic": "العزيز",
    "transliteration": "Al-’Aziiz",
    "meaning": "Der Allmächtige",
    "explanation": "Allahs Macht ist unüberwindbar.",
    "practice": "In Ohnmacht um Standhaftigkeit bitten, ohne andere zu unterdrücken."
  },
  {
    "id": 9,
    "arabic": "الجبار",
    "transliteration": "Al-Dschabbaar",
    "meaning": "Der unwiderstehlich Mächtige",
    "explanation": "Allahs Wille ist nicht bezwingbar; Er richtet Gebrochenes auf.",
    "practice": "Bei Verletzlichkeit um Trost und Kraft bitten."
  },
  {
    "id": 10,
    "arabic": "المتكبر",
    "transliteration": "Al-Mutakabbir",
    "meaning": "Der Erhabene",
    "explanation": "Wahre Größe und Hoheit gehören Allah.",
    "practice": "Bei Überheblichkeit innehalten und Bescheidenheit üben."
  },
  {
    "id": 11,
    "arabic": "الخالق",
    "transliteration": "Al-Khaaliq",
    "meaning": "Der Schöpfer",
    "explanation": "Allah bringt die Schöpfung ins Dasein.",
    "practice": "In der Natur dankbar über das Geschaffene nachdenken."
  },
  {
    "id": 12,
    "arabic": "البارئ",
    "transliteration": "Al-Baari’",
    "meaning": "Der Hervorbringer",
    "explanation": "Allah erschafft und bringt Geschöpfe hervor.",
    "practice": "Bei einem Neubeginn um einen guten Weg bitten."
  },
  {
    "id": 13,
    "arabic": "المصور",
    "transliteration": "Al-Musawwir",
    "meaning": "Der Gestalter",
    "explanation": "Allah gibt Seinen Geschöpfen ihre Gestalt.",
    "practice": "Beim Vergleichen mit anderen die Vielfalt der Schöpfung achten."
  },
  {
    "id": 14,
    "arabic": "الغفار",
    "transliteration": "Al-Ghaffaar",
    "meaning": "Der immer wieder Vergebende",
    "explanation": "Allah vergibt die Sünden derer, die sich Ihm zuwenden.",
    "practice": "Nach wiederholten Fehlern aufrichtig um Vergebung bitten und Wiedergutmachung suchen."
  },
  {
    "id": 15,
    "arabic": "القهار",
    "transliteration": "Al-Qahhaar",
    "meaning": "Der alles Bezwingende",
    "explanation": "Nichts entzieht sich Allahs Macht.",
    "practice": "Bei Unrecht an Allahs Macht denken, statt selbst Unrecht zu tun."
  },
  {
    "id": 16,
    "arabic": "الوهاب",
    "transliteration": "Al-Wahhaab",
    "meaning": "Der freigebige Schenker",
    "explanation": "Allah gibt aus freier Gnade.",
    "practice": "Für ein Geschenk danken und selbst großzügig sein."
  },
  {
    "id": 17,
    "arabic": "الرزاق",
    "transliteration": "Ar-Razzaaq",
    "meaning": "Der Versorger",
    "explanation": "Allah gewährt Seiner Schöpfung Versorgung.",
    "practice": "Bei finanziellen Sorgen um erlaubten Lebensunterhalt bitten und tätig werden."
  },
  {
    "id": 18,
    "arabic": "الفتاح",
    "transliteration": "Al-Fattaah",
    "meaning": "Der Öffnende, der Entscheidende",
    "explanation": "Allah eröffnet Wege und entscheidet in Wahrheit.",
    "practice": "Vor einer schwierigen Entscheidung um Klarheit bitten."
  },
  {
    "id": 19,
    "arabic": "العليم",
    "transliteration": "Al-’Aliim",
    "meaning": "Der Allwissende",
    "explanation": "Allah kennt das Offene und das Verborgene.",
    "practice": "Beim Lernen um nützliches Wissen bitten."
  },
  {
    "id": 20,
    "arabic": "القابض",
    "transliteration": "Al-Qaabid",
    "meaning": "Der Zurückhaltende",
    "explanation": "Allah kann Versorgung und Möglichkeiten begrenzen.",
    "practice": "In einer engen Lebensphase um Geduld und Erleichterung bitten."
  },
  {
    "id": 21,
    "arabic": "الباسط",
    "transliteration": "Al-Baasit",
    "meaning": "Der Erweiternde",
    "explanation": "Allah kann Versorgung und Möglichkeiten erweitern.",
    "practice": "Bei Erleichterung danken und andere daran teilhaben lassen."
  },
  {
    "id": 22,
    "arabic": "الخافض",
    "transliteration": "Al-Khaafid",
    "meaning": "Der Erniedrigende",
    "explanation": "Allah kann Rang und Macht herabsetzen.",
    "practice": "Bei Statusdenken die Vergänglichkeit weltlicher Stellung bedenken."
  },
  {
    "id": 23,
    "arabic": "الرافع",
    "transliteration": "Ar-Raafi’",
    "meaning": "Der Erhöhende",
    "explanation": "Allah erhöht, wen Er will.",
    "practice": "Um eine gute Haltung bitten, statt nur nach Ansehen zu streben."
  },
  {
    "id": 24,
    "arabic": "المعز",
    "transliteration": "Al-Mu’izz",
    "meaning": "Der Ehre Verleihende",
    "explanation": "Ehre und Würde liegen in Allahs Hand.",
    "practice": "Bei Anerkennungsdruck um aufrichtige Absichten bitten."
  },
  {
    "id": 25,
    "arabic": "المذل",
    "transliteration": "Al-Mudhill",
    "meaning": "Der Demütigende",
    "explanation": "Allah kann angemaßte Macht und Ehre nehmen.",
    "practice": "Bei eigenem Hochmut an die Verantwortung vor Allah denken."
  },
  {
    "id": 26,
    "arabic": "السميع",
    "transliteration": "As-Samii’",
    "meaning": "Der Allhörende",
    "explanation": "Allah hört alles, auch leise Bitten.",
    "practice": "Wenn Worte schwerfallen, eine persönliche Du’a formulieren."
  },
  {
    "id": 27,
    "arabic": "البصير",
    "transliteration": "Al-Basiir",
    "meaning": "Der Allsehende",
    "explanation": "Allah sieht alles; nichts bleibt Ihm verborgen.",
    "practice": "Auch unbeobachtet ehrlich und achtsam handeln."
  },
  {
    "id": 28,
    "arabic": "الحكم",
    "transliteration": "Al-Hakam",
    "meaning": "Der Richter",
    "explanation": "Allah entscheidet mit vollkommener Gerechtigkeit.",
    "practice": "In Konflikten um ein gerechtes Urteil und Fairness bitten."
  },
  {
    "id": 29,
    "arabic": "العدل",
    "transliteration": "Al-’Adl",
    "meaning": "Der Gerechte",
    "explanation": "Allah tut niemandem Unrecht.",
    "practice": "Beim Verteilen von Zeit oder Aufgaben auf Gerechtigkeit achten."
  },
  {
    "id": 30,
    "arabic": "اللطيف",
    "transliteration": "Al-Latiif",
    "meaning": "Der Feinsinnige, der Gütige",
    "explanation": "Allah kennt feinste Einzelheiten und handelt in Güte.",
    "practice": "In unübersichtlichen Situationen um behutsame Führung bitten."
  },
  {
    "id": 31,
    "arabic": "الخبير",
    "transliteration": "Al-Khabiir",
    "meaning": "Der Kundige",
    "explanation": "Allah kennt die Wirklichkeit aller Dinge.",
    "practice": "Bei verborgenen Sorgen ehrlich vor Allah werden."
  },
  {
    "id": 32,
    "arabic": "الحليم",
    "transliteration": "Al-Haliim",
    "meaning": "Der Nachsichtige",
    "explanation": "Allah ist nachsichtig und bestraft nicht übereilt.",
    "practice": "Im Ärger innehalten und selbst Nachsicht üben."
  },
  {
    "id": 33,
    "arabic": "العظيم",
    "transliteration": "Al-’Aziim",
    "meaning": "Der Gewaltige",
    "explanation": "Allahs Größe übersteigt menschliches Begreifen.",
    "practice": "Wenn Probleme alles ausfüllen, die eigene Perspektive weiten."
  },
  {
    "id": 34,
    "arabic": "الغفور",
    "transliteration": "Al-Ghafuur",
    "meaning": "Der viel Vergebende",
    "explanation": "Allahs Vergebung ist weitreichend.",
    "practice": "Mit Reue um Vergebung bitten und fremde Rechte achten."
  },
  {
    "id": 35,
    "arabic": "الشكور",
    "transliteration": "Asch-Schakuur",
    "meaning": "Der Dankbarkeit Belohnende",
    "explanation": "Allah lässt aufrichtige gute Taten nicht unbeachtet.",
    "practice": "Auch kleine gute Handlungen wertschätzen und fortsetzen."
  },
  {
    "id": 36,
    "arabic": "العلي",
    "transliteration": "Al-’Aliyy",
    "meaning": "Der Höchste",
    "explanation": "Allah ist erhaben über Seine Schöpfung.",
    "practice": "Bei weltlichen Rangkämpfen die eigenen Maßstäbe prüfen."
  },
  {
    "id": 37,
    "arabic": "الكبير",
    "transliteration": "Al-Kabiir",
    "meaning": "Der Große",
    "explanation": "Allah ist größer als alles Geschaffene.",
    "practice": "Bei Überforderung um Ruhe und Orientierung bitten."
  },
  {
    "id": 38,
    "arabic": "الحفيظ",
    "transliteration": "Al-Hafiiz",
    "meaning": "Der Bewahrer",
    "explanation": "Allah bewahrt und behütet Seine Schöpfung.",
    "practice": "Vor einer Reise um Schutz bitten und Vorsorge treffen."
  },
  {
    "id": 39,
    "arabic": "المقيت",
    "transliteration": "Al-Muqiit",
    "meaning": "Der Erhalter",
    "explanation": "Allah gibt den Geschöpfen, was sie erhält.",
    "practice": "Bei Erschöpfung um Kraft bitten und auf Bedürfnisse achten."
  },
  {
    "id": 40,
    "arabic": "الحسيب",
    "transliteration": "Al-Hasiib",
    "meaning": "Der zur Rechenschaft Ziehende",
    "explanation": "Allah genügt und kennt die Rechnung jedes Handelns.",
    "practice": "Am Tagesende das eigene Verhalten ehrlich bedenken."
  },
  {
    "id": 41,
    "arabic": "الجليل",
    "transliteration": "Al-Dschaliil",
    "meaning": "Der Majestätische",
    "explanation": "Allah besitzt vollkommene Hoheit und Würde.",
    "practice": "Im Gebet mit Respekt und Aufmerksamkeit innehalten."
  },
  {
    "id": 42,
    "arabic": "الكريم",
    "transliteration": "Al-Kariim",
    "meaning": "Der Großzügige",
    "explanation": "Allahs Güte und Freigebigkeit sind unermesslich.",
    "practice": "Bei eigener Großzügigkeit keine Gegenleistung erwarten."
  },
  {
    "id": 43,
    "arabic": "الرقيب",
    "transliteration": "Ar-Raqiib",
    "meaning": "Der Wachsame",
    "explanation": "Allah wacht über jedes Handeln.",
    "practice": "Bei anvertrauten Dingen sorgfältig und ehrlich bleiben."
  },
  {
    "id": 44,
    "arabic": "المجيب",
    "transliteration": "Al-Mudschiib",
    "meaning": "Der Erhörende",
    "explanation": "Allah hört die Bitten Seiner Diener und antwortet in Seiner Weisheit.",
    "practice": "Ein Anliegen vortragen, ohne eine bestimmte Erfüllung zu beanspruchen."
  },
  {
    "id": 45,
    "arabic": "الواسع",
    "transliteration": "Al-Waasi’",
    "meaning": "Der Allumfassende",
    "explanation": "Allahs Wissen, Güte und Vermögen sind ohne Enge.",
    "practice": "Bei einem Gefühl der Ausweglosigkeit um Möglichkeiten bitten."
  },
  {
    "id": 46,
    "arabic": "الحكيم",
    "transliteration": "Al-Hakiim",
    "meaning": "Der Weise",
    "explanation": "Allah handelt mit vollkommener Weisheit.",
    "practice": "Wenn du etwas nicht verstehst, um Einsicht und Geduld bitten."
  },
  {
    "id": 47,
    "arabic": "الودود",
    "transliteration": "Al-Waduud",
    "meaning": "Der Liebevolle",
    "explanation": "Allah ist voller Liebe und Zuwendung.",
    "practice": "In Beziehungen um liebevolles und aufrichtiges Handeln bitten."
  },
  {
    "id": 48,
    "arabic": "المجيد",
    "transliteration": "Al-Madschiid",
    "meaning": "Der Ruhmreiche",
    "explanation": "Allah besitzt vollkommene Herrlichkeit und Ehre.",
    "practice": "Beim Danken Allahs Größe und Güte bedenken."
  },
  {
    "id": 49,
    "arabic": "الباعث",
    "transliteration": "Al-Baa’ith",
    "meaning": "Der Auferweckende",
    "explanation": "Allah wird die Toten auferwecken.",
    "practice": "Bei der Lebensplanung die Verantwortung über den Augenblick hinaus bedenken."
  },
  {
    "id": 50,
    "arabic": "الشهيد",
    "transliteration": "Asch-Schahiid",
    "meaning": "Der Zeuge",
    "explanation": "Allah ist Zeuge aller Dinge.",
    "practice": "Bei unbeachtetem Unrecht um Beistand bitten und wahrhaftig aussagen."
  },
  {
    "id": 51,
    "arabic": "الحق",
    "transliteration": "Al-Haqq",
    "meaning": "Die Wahrheit",
    "explanation": "Allah ist die bleibende, wirkliche Wahrheit.",
    "practice": "Bei Täuschung oder Unsicherheit um Wahrhaftigkeit bitten."
  },
  {
    "id": 52,
    "arabic": "الوكيل",
    "transliteration": "Al-Wakiil",
    "meaning": "Der Sachwalter",
    "explanation": "Allah ist der verlässliche, dem Angelegenheiten anvertraut werden.",
    "practice": "Nach sorgfältiger Vorbereitung das Ergebnis Allah anvertrauen."
  },
  {
    "id": 53,
    "arabic": "القوي",
    "transliteration": "Al-Qawiyy",
    "meaning": "Der Starke",
    "explanation": "Allah besitzt uneingeschränkte Stärke.",
    "practice": "Bei Schwäche um Kraft für den nächsten guten Schritt bitten."
  },
  {
    "id": 54,
    "arabic": "المتين",
    "transliteration": "Al-Matiin",
    "meaning": "Der Feste",
    "explanation": "Allahs Stärke ist beständig und unerschütterlich.",
    "practice": "Bei Belastungen um Beständigkeit bitten."
  },
  {
    "id": 55,
    "arabic": "الولي",
    "transliteration": "Al-Waliyy",
    "meaning": "Der schützende Freund",
    "explanation": "Allah ist Beschützer und Beistand.",
    "practice": "In Einsamkeit um Nähe und guten Beistand bitten."
  },
  {
    "id": 56,
    "arabic": "الحميد",
    "transliteration": "Al-Hamiid",
    "meaning": "Der Lobenswerte",
    "explanation": "Allah gebührt Lob in jeder Hinsicht.",
    "practice": "Im Alltag Gründe für Dankbarkeit wahrnehmen."
  },
  {
    "id": 57,
    "arabic": "المحصي",
    "transliteration": "Al-Muhsii",
    "meaning": "Der alles Erfassende",
    "explanation": "Allah kennt und erfasst jedes einzelne Ding.",
    "practice": "Kleine Taten nicht gering achten und Verantwortung übernehmen."
  },
  {
    "id": 58,
    "arabic": "المبدئ",
    "transliteration": "Al-Mubdi’",
    "meaning": "Der den Anfang Setzende",
    "explanation": "Allah bringt die Schöpfung erstmals hervor.",
    "practice": "Bei einem Anfang dankbar um gutes Gelingen bitten."
  },
  {
    "id": 59,
    "arabic": "المعيد",
    "transliteration": "Al-Mu’iid",
    "meaning": "Der Wiederbringende",
    "explanation": "Allah kann die Schöpfung zurückbringen.",
    "practice": "Bei Verlust die eigene Hoffnung und Verantwortung vor Allah bedenken."
  },
  {
    "id": 60,
    "arabic": "المحيي",
    "transliteration": "Al-Muhyii",
    "meaning": "Der Leben Gebende",
    "explanation": "Allah schenkt Leben.",
    "practice": "Für das Leben danken und fürsorglich mit Lebewesen umgehen."
  },
  {
    "id": 61,
    "arabic": "المميت",
    "transliteration": "Al-Mumiit",
    "meaning": "Der den Tod Bestimmende",
    "explanation": "Leben und Tod liegen in Allahs Hand.",
    "practice": "Bei Trauer um Trost bitten und Hinterbliebene unterstützen."
  },
  {
    "id": 62,
    "arabic": "الحي",
    "transliteration": "Al-Hayy",
    "meaning": "Der Lebendige",
    "explanation": "Allah lebt vollkommen und ohne Ende.",
    "practice": "Bei eigener Vergänglichkeit an Allahs Beständigkeit denken."
  },
  {
    "id": 63,
    "arabic": "القيوم",
    "transliteration": "Al-Qayyuum",
    "meaning": "Der alles Erhaltende",
    "explanation": "Allah besteht aus Sich selbst und erhält alles.",
    "practice": "Bei Überforderung um Beistand bitten und notwendige Hilfe annehmen."
  },
  {
    "id": 64,
    "arabic": "الواجد",
    "transliteration": "Al-Waadschid",
    "meaning": "Der Findende",
    "explanation": "Allah fehlt nichts; nichts entgeht Ihm.",
    "practice": "Bei einem Gefühl des Mangels Bedürfnisse bewusst vor Allah tragen."
  },
  {
    "id": 65,
    "arabic": "الماجد",
    "transliteration": "Al-Maadschid",
    "meaning": "Der Ehrenvolle",
    "explanation": "Allah besitzt Fülle an Herrlichkeit und Großmut.",
    "practice": "Erhaltene Güte anerkennen und respektvoll mit anderen umgehen."
  },
  {
    "id": 66,
    "arabic": "الواحد",
    "transliteration": "Al-Waahid",
    "meaning": "Der Eine",
    "explanation": "Allah ist einzig und ohne Teilhaber.",
    "practice": "Bei widersprüchlichen Erwartungen die eigene Ausrichtung prüfen."
  },
  {
    "id": 67,
    "arabic": "الأحد",
    "transliteration": "Al-Ahad",
    "meaning": "Der Einzigartige",
    "explanation": "Allah ist unvergleichlich und unteilbar einer.",
    "practice": "Beim Nachdenken über Allah menschliche Vergleiche vermeiden."
  },
  {
    "id": 68,
    "arabic": "الصمد",
    "transliteration": "As-Samad",
    "meaning": "Der von allem Unabhängige",
    "explanation": "Alle sind auf Allah angewiesen; Er ist auf nichts angewiesen.",
    "practice": "Eigene Bedürftigkeit anerkennen und um Hilfe bitten."
  },
  {
    "id": 69,
    "arabic": "القادر",
    "transliteration": "Al-Qaadir",
    "meaning": "Der Fähige",
    "explanation": "Allah hat Macht über alle Dinge.",
    "practice": "Bei schwierigen Aufgaben um Hilfe bitten und das Mögliche tun."
  },
  {
    "id": 70,
    "arabic": "المقتدر",
    "transliteration": "Al-Muqtadir",
    "meaning": "Der vollkommen Mächtige",
    "explanation": "Allahs Macht ist umfassend und vollkommen.",
    "practice": "Bei begrenzten eigenen Möglichkeiten auf Allah vertrauen."
  },
  {
    "id": 71,
    "arabic": "المقدم",
    "transliteration": "Al-Muqaddim",
    "meaning": "Der Voranstellende",
    "explanation": "Allah stellt voran, was Er in Seiner Weisheit will.",
    "practice": "Bei Fortschritt dankbar bleiben und andere nicht abwerten."
  },
  {
    "id": 72,
    "arabic": "المؤخر",
    "transliteration": "Al-Mu’akhkhir",
    "meaning": "Der Zurückstellende",
    "explanation": "Allah stellt zurück, was Er in Seiner Weisheit will.",
    "practice": "Bei Verzögerungen um Geduld bitten, ohne Untätigkeit zu rechtfertigen."
  },
  {
    "id": 73,
    "arabic": "الأول",
    "transliteration": "Al-Awwal",
    "meaning": "Der Erste",
    "explanation": "Allah ist ohne Anfang.",
    "practice": "Bei Fragen nach dem Ursprung über die eigene Begrenztheit nachdenken."
  },
  {
    "id": 74,
    "arabic": "الآخر",
    "transliteration": "Al-Aakhir",
    "meaning": "Der Letzte",
    "explanation": "Allah bleibt ohne Ende.",
    "practice": "Bei vergänglichen Erfolgen bleibende Werte bedenken."
  },
  {
    "id": 75,
    "arabic": "الظاهر",
    "transliteration": "Az-Zaahir",
    "meaning": "Der Offenbare, der Erhabene",
    "explanation": "Allah ist über allem; Seine Zeichen sind in der Schöpfung erkennbar.",
    "practice": "Die Umwelt aufmerksam betrachten und Dankbarkeit üben."
  },
  {
    "id": 76,
    "arabic": "الباطن",
    "transliteration": "Al-Baatin",
    "meaning": "Der Verborgene",
    "explanation": "Allah entzieht sich menschlichem Erfassen und kennt das Innerste.",
    "practice": "Verborgene Sorgen in einer stillen Du’a ausdrücken."
  },
  {
    "id": 77,
    "arabic": "الوالي",
    "transliteration": "Al-Waalii",
    "meaning": "Der Waltende",
    "explanation": "Allah lenkt und verwaltet Seine Schöpfung.",
    "practice": "Bei Verantwortung um umsichtiges Handeln bitten."
  },
  {
    "id": 78,
    "arabic": "المتعالي",
    "transliteration": "Al-Muta’aalii",
    "meaning": "Der Hocherhabene",
    "explanation": "Allah ist über alle Unvollkommenheit erhaben.",
    "practice": "Bei unpassenden Vorstellungen die Grenzen menschlichen Denkens bedenken."
  },
  {
    "id": 79,
    "arabic": "البر",
    "transliteration": "Al-Barr",
    "meaning": "Der Gütige",
    "explanation": "Allah ist voller Güte gegenüber Seinen Dienern.",
    "practice": "Mit kleinen hilfreichen Taten Güte im Alltag üben."
  },
  {
    "id": 80,
    "arabic": "التواب",
    "transliteration": "At-Tawwaab",
    "meaning": "Der Reue Annehmende",
    "explanation": "Allah nimmt die aufrichtige Umkehr an.",
    "practice": "Nach einem Fehltritt umkehren und konkrete Schritte zur Besserung tun."
  },
  {
    "id": 81,
    "arabic": "المنتقم",
    "transliteration": "Al-Muntaqim",
    "meaning": "Der Vergeltende",
    "explanation": "Allah zieht Unrecht zur Rechenschaft.",
    "practice": "Bei erlebtem Unrecht um Gerechtigkeit bitten, ohne Rachegewalt zu rechtfertigen."
  },
  {
    "id": 82,
    "arabic": "العفو",
    "transliteration": "Al-’Afuww",
    "meaning": "Der Verzeihende",
    "explanation": "Allah kann Schuld tilgen und verzeihen.",
    "practice": "Um Verzeihung bitten und anderen nicht jeden Fehler nachtragen."
  },
  {
    "id": 83,
    "arabic": "الرؤوف",
    "transliteration": "Ar-Ra’uuf",
    "meaning": "Der Mitfühlende",
    "explanation": "Allah ist von großer Milde und Barmherzigkeit.",
    "practice": "Bei Leid um Erbarmen bitten und selbst behutsam helfen."
  },
  {
    "id": 84,
    "arabic": "مالك الملك",
    "transliteration": "Maalik-ul-Mulk",
    "meaning": "Der Besitzer aller Herrschaft",
    "explanation": "Jede Herrschaft gehört letztlich Allah.",
    "practice": "Bei Besitz und Einfluss die damit verbundene Verantwortung bedenken."
  },
  {
    "id": 85,
    "arabic": "ذو الجلال والإكرام",
    "transliteration": "Dhul-Dschalaali wal-Ikraam",
    "meaning": "Der Herr der Majestät und Ehre",
    "explanation": "Allah besitzt Hoheit und großzügige Güte.",
    "practice": "Im Bittgebet Ehrfurcht und Hoffnung verbinden."
  },
  {
    "id": 86,
    "arabic": "المقسط",
    "transliteration": "Al-Muqsit",
    "meaning": "Der gerecht Handelnde",
    "explanation": "Allah handelt in vollkommener Gerechtigkeit.",
    "practice": "Bei einer Entscheidung alle Betroffenen fair berücksichtigen."
  },
  {
    "id": 87,
    "arabic": "الجامع",
    "transliteration": "Al-Dschaami’",
    "meaning": "Der Versammelnde",
    "explanation": "Allah führt zusammen und versammelt die Menschen zur Rechenschaft.",
    "practice": "Bei Trennung um ein gutes Wiedersehen bitten."
  },
  {
    "id": 88,
    "arabic": "الغني",
    "transliteration": "Al-Ghaniyy",
    "meaning": "Der Unbedürftige",
    "explanation": "Allah braucht nichts und niemanden.",
    "practice": "Bei Besitzdenken Dankbarkeit statt Selbstgenügsamkeit üben."
  },
  {
    "id": 89,
    "arabic": "المغني",
    "transliteration": "Al-Mughnii",
    "meaning": "Der Bereichernde",
    "explanation": "Allah kann aus Seiner Fülle Genüge schenken.",
    "practice": "Um ausreichenden, guten Lebensunterhalt und ein genügsames Herz bitten."
  },
  {
    "id": 90,
    "arabic": "المانع",
    "transliteration": "Al-Maani’",
    "meaning": "Der Verhindernde",
    "explanation": "Allah kann zurückhalten und abwehren.",
    "practice": "Bei einem versperrten Weg um Einsicht und eine gute Alternative bitten."
  },
  {
    "id": 91,
    "arabic": "الضار",
    "transliteration": "Ad-Daarr",
    "meaning": "Der Schaden Zulassende",
    "explanation": "Auch Bedrängnis liegt nicht außerhalb Allahs Macht; dieser Name wird mit An-Naafi’ bedacht.",
    "practice": "In einer Prüfung um Schutz bitten und konkrete Hilfe suchen."
  },
  {
    "id": 92,
    "arabic": "النافع",
    "transliteration": "An-Naafi’",
    "meaning": "Der Nutzen Gewährende",
    "explanation": "Wahrer Nutzen liegt in Allahs Hand; dieser Name wird mit Ad-Daarr bedacht.",
    "practice": "Bei einer Behandlung um Nutzen bitten und fachlichen Rat beachten."
  },
  {
    "id": 93,
    "arabic": "النور",
    "transliteration": "An-Nuur",
    "meaning": "Das Licht",
    "explanation": "Allah ist das Licht der Himmel und der Erde und schenkt Orientierung.",
    "practice": "Bei innerer Verwirrung um Klarheit und Rechtleitung bitten."
  },
  {
    "id": 94,
    "arabic": "الهادي",
    "transliteration": "Al-Haadii",
    "meaning": "Der Rechtleitende",
    "explanation": "Allah weist den rechten Weg.",
    "practice": "Vor einer Entscheidung um gute Führung bitten."
  },
  {
    "id": 95,
    "arabic": "البديع",
    "transliteration": "Al-Badii’",
    "meaning": "Der unvergleichliche Schöpfer",
    "explanation": "Allah erschafft ohne Vorbild.",
    "practice": "Beim Gestalten die eigene Kreativität dankbar und verantwortlich nutzen."
  },
  {
    "id": 96,
    "arabic": "الباقي",
    "transliteration": "Al-Baaqii",
    "meaning": "Der Bleibende",
    "explanation": "Allah bleibt, wenn Geschaffenes vergeht.",
    "practice": "Bei Veränderungen Halt in bleibenden Werten suchen."
  },
  {
    "id": 97,
    "arabic": "الوارث",
    "transliteration": "Al-Waarith",
    "meaning": "Der Erbe",
    "explanation": "Allah bleibt, wenn alles Geschaffene vergeht; alles gehört Ihm.",
    "practice": "Bei Besitzfragen Vergänglichkeit und Verantwortung bedenken."
  },
  {
    "id": 98,
    "arabic": "الرشيد",
    "transliteration": "Ar-Raschiid",
    "meaning": "Der recht Führende",
    "explanation": "Allahs Führung ist richtig und weise.",
    "practice": "Bei Unsicherheit um Besonnenheit und eine gute Richtung bitten."
  },
  {
    "id": 99,
    "arabic": "الصبور",
    "transliteration": "As-Sabuur",
    "meaning": "Der Geduldige",
    "explanation": "Allah handelt nicht übereilt und gewährt Aufschub.",
    "practice": "Bei Ungeduld um Ausdauer bitten und beharrlich Gutes tun."
  }
];
  names.forEach(Object.freeze);
  Object.freeze(names);
  if (typeof module === "object" && module.exports) module.exports = names;
  else root.ZuhauseAllahNames = names;
})(typeof window !== "undefined" ? window : globalThis);
