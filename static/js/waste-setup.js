/* Local calendar wizard. Work with civil dates, never with a viewer's UTC offset. */
(function (global) {
  "use strict";
  var hamburg = "https://www.stadtreinigung.hamburg/";
  var types = [
    [/rest(?:müll|muell|abfall|tonne)|hausmüll/i, "Restmüll"],
    [/bio(?:abfall|tonne|müll|muell)|grünabfall/i, "Biomüll"],
    [/papier|pappe|\bPPK\b/i, "Papier"],
    [/wertstoff/i, "Wertstoffe"],
    [/gelb\w*\s*(sack|säcke|tonne)|\bLVP\b/i, "Gelber Sack / Gelbe Tonne"],
    [/schadstoff|problem(?:müll|stoff)/i, "Schadstoffe"],
    [/sperrmüll/i, "Sperrmüll"]
  ];

  function date(year, month, day) {
    var value = year + "-" + month.padStart(2, "0") + "-" + day.padStart(2, "0");
    var parsed = new Date(value + "T00:00:00Z");
    if (Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value) return value;
    return "";
  }

  function expand(rules, shifts) {
    var events = new Map();
    rules.forEach(function (r) {
      var interval = Number(r.weeks);
      if (!r.name.trim() || !r.start || !/^(?:20\d\d)-\d\d-\d\d$/.test(r.start) ||
          date.apply(null, r.start.split("-")) !== r.start ||
          !Number.isInteger(interval) || interval < 0 || interval > 52 ||
          (interval && (!r.end || r.end < r.start || r.end > "2099-12-31"))) {
        throw Error("Bitte Abfallart, ersten Termin und ein gültiges Ende eintragen.");
      }
      var day = r.start;
      do {
        var actual = shifts.get(day) || day;
        events.set(actual + "|" + r.name.trim(), [actual, r.name.trim()]);
        if (events.size > 2000) throw Error("Bitte kürzeren Zeitraum wählen.");
        if (!interval) break;
        day = new Date(Date.parse(day) + interval * 604800000).toISOString().slice(0, 10);
      } while (day <= r.end);
    });
    return Array.from(events.values()).sort(function (a,b) { return a[0].localeCompare(b[0]); });
  }

  function readLines(pages) {
    var events = new Map(), shifts = new Map(), skipped = 0;
    pages.forEach(function (lines) {
      var heading = lines.join(" ");
      var exception = /abweichende\s+abfuhrtermine\s+(20\d\d)/i.exec(heading);
      var years = new Set(heading.match(/\b20\d\d\b/g) || []);
      var fallback = exception ? exception[1] : years.size === 1 ? Array.from(years)[0] : "";
      lines.forEach(function (line) {
        var days = [];
        var pattern = /\b(?:(20\d\d)-(\d\d)-(\d\d)|(\d{1,2})\s*\.\s*(\d{1,2})(?:\s*\.\s*(20\d\d|\d\d)\b)?)(?!\d)/g;
        var m;
        while ((m = pattern.exec(line))) {
          var year = m[1] || m[6] || fallback;
          if (!year) { skipped++; continue; }
          var iso = date(year.length === 2 ? "20" + year : year, m[2] || m[5], m[3] || m[4]);
          if (iso) days.push(iso);
          else skipped++;
        }
        if (!days.length) return;
        // A shift table describes substitutions, never extra collections.
        if (exception) {
          for (var i = 1; i < days.length; i += 2) {
            var diff = Math.abs(Date.parse(days[i]) - Date.parse(days[i-1]));
            if (diff && diff <= 7 * 86400000) shifts.set(days[i-1], days[i]);
          }
          return;
        }
        var kinds = types.filter(function (t) { return t[0].test(line); });
        if (days.length !== 1 || !kinds.length) { skipped++; return; }
        kinds.forEach(function (k) { events.set(days[0] + "|" + k[1], [days[0], k[1]]); });
      });
    });
    return { events: Array.from(events.values()).sort(function (a,b) { return a[0].localeCompare(b[0]); }),
      shifts: shifts, skipped: skipped };
  }

  async function pdf(file) {
    if (file.size > 10000000) throw Error("PDF zu groß. Bitte maximal 10 MB wählen.");
    var lib = await import("/static/pdfjs/pdf.min.mjs");
    lib.GlobalWorkerOptions.workerSrc = "/static/pdfjs/pdf.worker.min.mjs";
    var task = lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false,
      useSystemFonts: false, disableFontFace: true, isOffscreenCanvasSupported: false });
    try {
      var doc = await task.promise, pages = [], size = 0;
      if (doc.numPages > 60) throw Error("Bitte eine PDF mit höchstens 60 Seiten wählen.");
      for (var i = 1; i <= doc.numPages; i++) {
        var page = await doc.getPage(i);
        var content = await page.getTextContent();
        var rows = [], last;
        size += content.items.length;
        if (size > 150000) throw Error("PDF zu umfangreich. Bitte nur die Kalenderseiten exportieren.");
        content.items.filter(function (t) { return t.str && t.str.trim(); })
          .sort(function (a,b) { return b.transform[5] - a.transform[5]; })
          .forEach(function (item) {
            if (!last || Math.abs(last.y - item.transform[5]) > 2.5) {
              last = { y: item.transform[5], items: [] };
              rows.push(last);
            }
            last.items.push(item);
          });
        pages.push(rows.map(function (row) {
          return row.items.sort(function (a,b) { return a.transform[4] - b.transform[4]; })
            .map(function (item) { return item.str; }).join(" ").replace(/\s+/g," ");
        }));
        page.cleanup();
      }
      return readLines(pages);
    } finally { await task.destroy(); }
  }

  function isHamburg(name) {
    return /^(?:\d{5}\s+)?Hamburg(?:, Deutschland)?$/i.test(name.trim());
  }

  function calendar(town) {
    var name = town.trim().toLowerCase().replace(/^\d{5}\s+/, "").replace(/, deutschland$/, "");
    if (name === "berlin") return ["Berliner Stadtreinigung", "https://www.bsr.de/abfuhrkalender"];
    if (name === "münchen" || name === "muenchen") return ["AWM München",
      "https://www.awm-muenchen.de/abfall-entsorgen/muelltonnen/abfuhrkalender"];
    return null;
  }

  function guide(town, website) {
    var api = global.ZuhauseAPI, $ = api.$, el = api.el;
    var box = $("wasteLinks"), hh = isHamburg(town);
    box.textContent = "";
    function link(title, url) {
      box.appendChild(el("a", { href: url, text: title, target: "_blank", rel: "noopener noreferrer" }));
    }
    $("wasteGuideTitle").textContent = hh ? "Abfallkalender für Hamburg einrichten" : "So findest du deine Termine";
    if (hh) {
      link("Stadtreinigung Hamburg öffnen", hamburg + "abfuhrkalender/");
      link("Terminänderungen prüfen", hamburg + "entsorgung-recycling/terminaenderungen/");
    } else if (calendar(town)) {
      var source = calendar(town);
      link(source[0] + " · Abfuhrkalender", source[1]);
    } else if (website) link(website.name + " · Website laut Wikidata", website.url);
    $("wasteGuideFirst").textContent = hh ?
      "Wähle bei der Stadtreinigung Straße und Hausnummer. Bestätige die Berechtigung nur, wenn sie für dich gilt. Prüfe den Jahreswechsel gesondert." :
      "Öffne die Abfallseite deiner Kommune und wähle Straße und Hausnummer.";
    $("wasteDevice").textContent = /Android/i.test(navigator.userAgent) ?
      "Android · Öffne die heruntergeladene Datei unten über Dateien → Downloads oder halte den Abo-Link zum Kopieren gedrückt." :
      "Computer · Wähle die Datei aus dem Downloadordner oder kopiere per Rechtsklick die Adresse des Kalenderlinks.";
  }

  function addRule(today) {
    var api = global.ZuhauseAPI, box = api.$("wasteRules"), el = api.el;
    if (box.children.length >= 16) return;
    var end = new Date(Date.parse(today) + 364 * 86400000).toISOString().slice(0,10);
    function field(title, control) { return el("label", { class: "event-field" }, [title, control]); }
    var until = el("input", { type: "date", value: end, max: "2099-12-31" });
    var frequency = el("select", { onchange: function () { until.disabled = this.value === "0"; } });
    [2,1,3,4,6,8,12,0].forEach(function (n) {
      frequency.appendChild(el("option", { value: n, text: !n ? "Einmalig" : n === 1 ? "Wöchentlich" : "Alle " + n + " Wochen" }));
    });
    var name = el("input", { placeholder: "z. B. Papier", maxlength: 64 });
    var row = el("div", { class: "form-inline waste-rule" }, [
      field("Abfallart", name), field("Erster Termin", el("input", { type: "date", min: "2000-01-01", max: "2099-12-31" })),
      field("Abstand", frequency), field("Bis einschließlich", until),
      el("button", { type: "button", text: "Entfernen", onclick: function () {
        if (box.children.length > 1) row.remove();
        else { name.value = ""; row.querySelector("input[type=date]").value = ""; }
        box.dispatchEvent(new Event("input", { bubbles: true }));
      } })
    ]);
    box.appendChild(row);
    return name;
  }

  function rules() {
    return Array.from(global.ZuhauseAPI.$("wasteRules").children).map(function (row) {
      var fields = row.querySelectorAll("input,select");
      return { name: fields[0].value, start: fields[1].value, weeks: fields[2].value, end: fields[3].value };
    });
  }

  var setup = { expand: expand, readLines: readLines, pdf: pdf, guide: guide,
    calendar: calendar, isHamburg: isHamburg, addRule: addRule, rules: rules };
  if (typeof module !== "undefined" && module.exports) module.exports = setup;
  else global.ZuhauseWasteSetup = setup;
})(this);
