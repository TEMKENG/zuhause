/* Calendar dates in the collection municipality, independent of the viewing device. */
(function (global) {
  "use strict";
  var zone = "Europe/Berlin";
  var formatter = new Intl.DateTimeFormat("en-GB", { timeZone: zone, year: "numeric",
    month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

  function local(date) {
    var p = {};
    formatter.formatToParts(date).forEach(function (part) { p[part.type] = part.value; });
    return { day: p.year + "-" + p.month + "-" + p.day, time: p.hour + ":" + p.minute };
  }

  function plus(day, n) {
    return new Date(Date.parse(day + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
  }

  function dateOf(raw) {
    var m = /^(20\d\d)(\d\d)(\d\d)(?:T([01]\d|2[0-3])([0-5]\d)([0-5]\d)(Z)?)?$/.exec(raw);
    if (!m) throw Error("Ungültiges ICS-Datum.");
    var day = m[1] + "-" + m[2] + "-" + m[3];
    if (plus(day, 0) !== day) throw Error("Ungültiger Kalendertag.");
    return m[7] ? local(new Date(day + "T" + m[4] + ":" + m[5] + ":" + m[6] + "Z")).day : day;
  }

  function labelOf(text) {
    var title = text.replace(/\\[nN]/g, " ").replace(/\\([,;\\])/g, "$1").trim();
    // INKB appends street and house number to SUMMARY.
    return title.split(/\s+[-–|]\s+/)[0].trim();
  }

  function occurrences(event) {
    var first = dateOf(event.DTSTART);
    var days = [first];
    if (event.RRULE) {
      var rule = Object.create(null);
      event.RRULE.toUpperCase().split(";").forEach(function (field) {
        var kv = field.split("=");
        if (!/^(FREQ|INTERVAL|UNTIL|COUNT|BYDAY|WKST)$/.test(kv[0]))
          throw Error("Komplexe Serie. Bitte einzelne Termine exportieren.");
        rule[kv[0]] = kv[1];
      });
      var step = Number(rule.INTERVAL || 1), count = Number(rule.COUNT || 2000);
      var weekday = ["SU","MO","TU","WE","TH","FR","SA"][new Date(first).getUTCDay()];
      if (!/^(WEEKLY|DAILY)$/.test(rule.FREQ) || (!rule.COUNT && !rule.UNTIL) ||
          !Number.isInteger(step) || step < 1 || step > 366 || !Number.isInteger(count) ||
          count < 1 || count > 2000 || (rule.BYDAY && rule.BYDAY !== weekday))
        throw Error("Serie nicht unterstützt. Bitte einzelne Abholtermine exportieren.");
      var end = rule.UNTIL ? dateOf(rule.UNTIL) : "2099-12-31";
      if (rule.FREQ === "WEEKLY") step *= 7;
      for (var i = 1; i < count; i++) {
        var next = plus(first, step * i);
        if (next > end || next < first) break;
        days.push(next);
      }
      if (!rule.COUNT && days.length === 2000) throw Error("Serie zu lang.");
    }
    var exclude = new Set(event.EXDATE.map(dateOf));
    return days.concat(event.RDATE.map(dateOf)).filter(function (day) { return !exclude.has(day); });
  }

  function parseICS(text) {
    if (text.length > 2000000) throw Error("Datei zu groß (maximal 2 MB).");
    var lines = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").trim().split("\n");
    if (lines[0].toUpperCase() !== "BEGIN:VCALENDAR" || lines[lines.length - 1].toUpperCase() !== "END:VCALENDAR")
      throw Error("Keine vollständige ICS-Datei.");
    var event = null, nested = 0, pairs = new Map(), total = 0;
    lines.forEach(function (line) {
      var split = line.indexOf(":");
      if (split < 0) return;
      var name = line.slice(0, split).split(";")[0].toUpperCase();
      var value = line.slice(split + 1).trim();
      if (name === "BEGIN" && value.toUpperCase() === "VEVENT") {
        if (event) throw Error("Fehlerhafte Ereignisse.");
        event = { EXDATE: [], RDATE: [] };
      } else if (event && name === "BEGIN") nested++;
      else if (event && name === "END" && nested) nested--;
      else if (event && name === "END" && value.toUpperCase() === "VEVENT") {
        if (event["RECURRENCE-ID"]) throw Error("Geänderte Serien bitte als Einzeltermine exportieren.");
        if ((event.STATUS || "").toUpperCase() !== "CANCELLED") {
          var label = labelOf(event.SUMMARY || "");
          if (!label || label.length > 64) throw Error("Abfallart fehlt oder ist länger als 64 Zeichen.");
          occurrences(event).forEach(function (day) {
            if (++total > 4000) throw Error("Zu viele Termine.");
            pairs.set(day + "|" + label, [day, label]);
          });
        }
        event = null;
      } else if (event && !nested) {
        if (name === "EXDATE" || name === "RDATE") event[name] = event[name].concat(value.split(","));
        else if (/^(DTSTART|SUMMARY|STATUS|RRULE|RECURRENCE-ID)$/.test(name)) event[name] = value;
      }
    });
    if (event || !pairs.size || pairs.size > 2000) throw Error("Bitte einen Kalender mit 1 bis 2000 Abholungen wählen.");
    return Array.from(pairs.values()).sort(function (a,b) { return a[0].localeCompare(b[0]); });
  }

  function detect(input, cities) {
    var query = input.trim().toLocaleLowerCase("de").replace(/\s+/g, " ");
    return Object.keys(cities).find(function (id) {
      var city = cities[id], name = city[0].toLocaleLowerCase("de");
      return query === name || city[1].split(" ").some(function (zip) {
        return zip === query || zip + " " + name === query;
      });
    });
  }

  function outlook(calendar, now) {
    var moment = local(now), today = moment.day, tomorrow = plus(today, 1);
    var seen = new Set(), done = new Set(calendar.done.map(function (p) { return JSON.stringify(p); }));
    var rows = [], pending = [];
    calendar.events.forEach(function (pair) {
      var day = pair[0], kind = pair[1];
      if (day < today) return;
      var marked = done.has(JSON.stringify(pair));
      if (day === tomorrow && !marked) pending.push(kind);
      if (day > tomorrow && seen.has(kind)) return;
      seen.add(kind);
      rows.push({ pair: pair, done: marked, when: day === today ? "Heute" : day === tomorrow ? "Morgen" :
        new Date(day + "T12:00Z").toLocaleDateString("de-DE", { timeZone: zone, weekday: "short", day: "2-digit", month: "2-digit" }) });
    });
    var last = calendar.events.length && calendar.events[calendar.events.length - 1][0];
    return { rows: rows, pending: pending, tomorrow: tomorrow,
      remind: !!calendar.reminder && moment.time >= calendar.reminder && pending.length > 0,
      expiring: last && last < plus(today, 35) };
  }

  var model = { parseICS: parseICS, detect: detect, outlook: outlook, local: local };
  if (typeof module !== "undefined" && module.exports) module.exports = model;
  else global.ZuhauseWaste = model;
})(this);
