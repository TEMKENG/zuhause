/* Zuhause. — Next prayer & next appointment for the rest screen and cockpit.
 *
 * Pure helpers (exported for Node tests) plus a small browser controller.
 * All wall-clock times (prayer timings, event starts) are interpreted in the
 * household's configured IANA time zone, so DST changes and a tablet set to a
 * different zone never shift the result. Absolute instants are compared, which
 * makes cached data from earlier days harmless: passed instants are skipped.
 */
(function (global) {
  "use strict";

  var PRAYER_ORDER = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  var HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
  var DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
  var formatterCache = {};

  function partsFormatter(tz) {
    if (!formatterCache[tz]) {
      formatterCache[tz] = new Intl.DateTimeFormat("en-US", {
        timeZone: tz, hourCycle: "h23",
        year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit"
      });
    }
    return formatterCache[tz];
  }

  /** Wall-clock fields of an instant in a time zone (browser zone if tz is invalid). */
  function zonedParts(epochMs, tz) {
    try {
      var out = {};
      partsFormatter(tz).formatToParts(new Date(epochMs)).forEach(function (p) { out[p.type] = p.value; });
      return { y: +out.year, m: +out.month, d: +out.day, h: +out.hour % 24, mi: +out.minute, s: +out.second };
    } catch (e) {
      var dt = new Date(epochMs);
      return { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate(), h: dt.getHours(), mi: dt.getMinutes(), s: dt.getSeconds() };
    }
  }

  function pad(n) { return ("0" + n).slice(-2); }

  /** "YYYY-MM-DD" of an instant in the household time zone. */
  function zonedDateISO(epochMs, tz) {
    var p = zonedParts(epochMs, tz);
    return p.y + "-" + pad(p.m) + "-" + pad(p.d);
  }

  function addDaysISO(dateISO, days) {
    var m = DATE.exec(dateISO);
    var dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + days));
    return dt.getUTCFullYear() + "-" + pad(dt.getUTCMonth() + 1) + "-" + pad(dt.getUTCDate());
  }

  /**
   * Convert a wall-clock date + "HH:MM" in `tz` to epoch milliseconds.
   * Iterates the zone offset twice, which resolves DST transitions.
   * Returns null for malformed input.
   */
  function zonedEpoch(dateISO, hhmm, tz) {
    var dm = DATE.exec(String(dateISO || ""));
    var tm = HHMM.exec(String(hhmm || ""));
    if (!dm || !tm) return null;
    var wall = Date.UTC(+dm[1], +dm[2] - 1, +dm[3], +tm[1], +tm[2]);
    var guess = wall;
    for (var i = 0; i < 2; i++) {
      var p = zonedParts(guess, tz);
      var offset = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - guess;
      guess = wall - offset;
    }
    return guess;
  }

  /** Sorted prayer instants from day payloads ({date, timings}); invalid entries are dropped. */
  function prayerInstants(days, tz) {
    var list = [];
    (days || []).forEach(function (day) {
      if (!day || !day.timings || !DATE.test(String(day.date || ""))) return;
      PRAYER_ORDER.forEach(function (name) {
        var at = zonedEpoch(day.date, day.timings[name], tz);
        if (at !== null) list.push({ name: name, time: day.timings[name], date: day.date, at: at });
      });
    });
    list.sort(function (a, b) { return a.at - b.at; });
    return list;
  }

  /**
   * Next prayer after `nowMs`, with the previous prayer for a progress bar.
   * Returns null when no known prayer lies in the future (never guesses).
   */
  function selectNextPrayer(days, tz, nowMs) {
    var list = prayerInstants(days, tz);
    var prev = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].at > nowMs) {
        var next = list[i];
        return { name: next.name, time: next.time, date: next.date, at: next.at, prevAt: prev ? prev.at : null };
      }
      prev = list[i];
    }
    return null;
  }

  /** A day's timings moved by `delta` days, flagged as approximate. */
  function shiftedInstants(day, delta, tz) {
    return prayerInstants([{ date: addDaysISO(day.date, delta), timings: day.timings }], tz)
      .map(function (p) { p.approx = true; return p; });
  }

  function slimPrayer(p) {
    return p ? { name: p.name, time: p.time, date: p.date, at: p.at, approx: Boolean(p.approx) } : null;
  }

  /**
   * The prayer whose time is running now plus the next one, for the rest screen.
   * When the neighbouring day is missing (e.g. after Isha without tomorrow's
   * timings), the adjacent day's times are reused and flagged `approx` – prayer
   * times move by at most a few minutes per day, so "ca. 05:52" is honest,
   * whereas a blank card is not useful. Returns null without any valid data.
   */
  function selectPrayerPair(days, tz, nowMs) {
    var valid = (days || []).filter(function (d) {
      return d && d.timings && DATE.test(String(d.date || ""));
    }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var list = prayerInstants(valid, tz);
    if (!list.length) return null;
    if (list[list.length - 1].at <= nowMs) list = list.concat(shiftedInstants(valid[valid.length - 1], 1, tz));
    if (list[0].at > nowMs) list = shiftedInstants(valid[0], -1, tz).concat(list);
    for (var i = 1; i < list.length; i++) {
      if (list[i].at > nowMs) return { current: slimPrayer(list[i - 1]), next: slimPrayer(list[i]) };
    }
    return null;
  }

  /** Parse an event start: "YYYY-MM-DD" (all-day) or "YYYY-MM-DDTHH:MM". */
  function parseEventStart(detail) {
    var raw = String(detail || "").trim();
    if (DATE.test(raw)) return { date: raw, time: null, allDay: true };
    var m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/.exec(raw);
    if (m && HHMM.test(m[2])) return { date: m[1], time: m[2], allDay: false };
    return null;
  }

  /**
   * Chronologically next relevant appointment.
   * - cancelled/done events and past timed events are ignored
   * - an all-day event stays relevant for its whole day
   * - on the same day, upcoming timed events come before all-day events
   *   (the all-day entry is context, the timed one needs action)
   */
  function selectNextEvent(items, tz, nowMs) {
    var today = zonedDateISO(nowMs, tz);
    var candidates = [];
    (items || []).forEach(function (item) {
      if (!item || item.kind !== "event" || item.done || !String(item.text || "").trim()) return;
      var start = parseEventStart(item.detail);
      if (!start) return;
      var sortKey;
      var at = null;
      if (start.allDay) {
        if (start.date < today) return;
        var dayStart = zonedEpoch(start.date, "00:00", tz);
        sortKey = start.date === today ? zonedEpoch(addDaysISO(today, 1), "00:00", tz) - 1 : dayStart;
      } else {
        at = zonedEpoch(start.date, start.time, tz);
        if (at === null || at <= nowMs) return;
        sortKey = at;
      }
      candidates.push({ item: item, date: start.date, time: start.time, allDay: start.allDay, at: at, sortKey: sortKey });
    });
    candidates.sort(function (a, b) { return a.sortKey - b.sortKey || a.item.id - b.item.id; });
    if (!candidates.length) return null;
    var first = candidates[0];
    first.more = candidates.length - 1;
    return first;
  }

  var WEEKDAYS = ["So.", "Mo.", "Di.", "Mi.", "Do.", "Fr.", "Sa."];
  var MONTHS = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."];

  function dayLabel(dateISO, tz, nowMs) {
    var today = zonedDateISO(nowMs, tz);
    if (dateISO === today) return "Heute";
    if (dateISO === addDaysISO(today, 1)) return "Morgen";
    var m = DATE.exec(dateISO);
    var dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return WEEKDAYS[dt.getUTCDay()] + ", " + (+m[3]) + ". " + MONTHS[+m[2] - 1];
  }

  /** Human description such as "Heute · in 2 Std." or "Morgen · ganztägig". */
  function describeEventWhen(sel, tz, nowMs) {
    var day = dayLabel(sel.date, tz, nowMs);
    if (sel.allDay) return day + " · ganztägig";
    var mins = Math.max(0, Math.round((sel.at - nowMs) / 60000));
    if (mins < 60) return day + " · in " + Math.max(1, mins) + " Min.";
    if (mins < 12 * 60) {
      var h = Math.floor(mins / 60);
      return day + " · in " + h + (h === 1 ? " Stunde" : " Stunden");
    }
    return day;
  }

  /** Apply rest-screen privacy settings to the selected event. */
  function presentEvent(sel, privacy) {
    var cfg = privacy || {};
    var showTitle = cfg.show_event_title !== false;
    var showLocation = cfg.show_event_location !== false;
    return {
      title: showTitle ? String(sel.item.text) : "Privater Termin",
      location: showLocation ? String(sel.item.location || "").trim() : ""
    };
  }

  var api = {
    PRAYER_ORDER: PRAYER_ORDER,
    zonedEpoch: zonedEpoch,
    zonedDateISO: zonedDateISO,
    addDaysISO: addDaysISO,
    prayerInstants: prayerInstants,
    selectNextPrayer: selectNextPrayer,
    selectPrayerPair: selectPrayerPair,
    parseEventStart: parseEventStart,
    selectNextEvent: selectNextEvent,
    describeEventWhen: describeEventWhen,
    presentEvent: presentEvent
  };

  if (typeof module === "object" && module.exports) {
    module.exports = api;
    return;
  }

  /* ---------- Browser controller ---------- */
  var ctl = {
    days: [],
    items: [],
    tz: "Europe/Berlin",
    privacy: {},
    prayerError: "",
    prayerPair: null,
    prayerChecked: false,
    nextEvent: null,
    eventMinute: -1
  };

  function $(id) { return document.getElementById(id); }
  function setText(id, value) { var n = $(id); if (n && n.textContent !== value) n.textContent = value; }
  function show(id, visible) { var n = $(id); if (n) n.hidden = !visible; }

  /** Feed a fresh dashboard snapshot (live or from the offline cache). */
  function setSnapshot(snap) {
    if (!snap) return;
    ctl.tz = (snap.settings && snap.settings.location && snap.settings.location.timezone) || "Europe/Berlin";
    ctl.privacy = (snap.settings && snap.settings.rest_screen) || {};
    ctl.days = [snap.prayer, snap.prayer_tomorrow].filter(Boolean);
    ctl.prayerError = snap.prayer_error || "";
    ctl.items = snap.items || [];
    ctl.prayerChecked = false;
    ctl.eventMinute = -1;
    update(Date.now());
  }

  /** Called once per second by the app clock; heavy work happens only when needed. */
  function update(nowMs) {
    // Re-select the prayer only on new data or once the target has passed.
    if (!ctl.prayerChecked || (ctl.prayerPair && nowMs >= ctl.prayerPair.next.at)) {
      ctl.prayerPair = selectPrayerPair(ctl.days, ctl.tz, nowMs);
      ctl.prayerChecked = true;
    }
    renderPrayer(nowMs);

    // Re-select the event on new data and once per minute (relative labels).
    var minute = Math.floor(nowMs / 60000);
    if (minute !== ctl.eventMinute) {
      ctl.eventMinute = minute;
      ctl.nextEvent = selectNextEvent(ctl.items, ctl.tz, nowMs);
      renderEvent(nowMs);
    }
  }

  function clockLabel(p) {
    return (p.approx ? "ca. " : "") + p.time + " Uhr";
  }

  function renderPrayer(nowMs) {
    var pair = ctl.prayerPair;
    var fmt = global.ZuhauseAPI ? global.ZuhauseAPI.formatDuration : function (s) { return String(s); };
    show("restPrayerCard", ctl.privacy.show_prayer !== false);
    if (!pair) {
      var msg = ctl.days.length ? "Gebetszeiten werden aktualisiert" : (ctl.prayerError || "Gebetszeiten nicht verfügbar");
      show("restPrayerPrev", false);
      setText("restPrayerName", "–");
      setText("restPrayerTime", "");
      setText("restPrayerCountdown", msg);
      show("restPrayerProgress", false);
      setText("nextPrayerLabel", "Nicht verfügbar");
      setText("nextPrayerCountdown", "--:--:--");
      return;
    }
    var p = pair.next;
    var cur = pair.current;
    show("restPrayerPrev", Boolean(cur));
    if (cur) {
      setText("restPrayerPrevName", cur.name);
      setText("restPrayerPrevTime", clockLabel(cur));
    }
    var secs = Math.max(0, Math.floor((p.at - nowMs) / 1000));
    var countdown = fmt(secs);
    setText("restPrayerName", p.name);
    setText("restPrayerTime", clockLabel(p));
    setText("restPrayerCountdown", (p.approx ? "Noch ca. " : "Noch ") + countdown);
    setText("nextPrayerLabel", p.name + " um " + clockLabel(p));
    setText("nextPrayerCountdown", countdown);
    var bar = $("restPrayerProgress");
    if (bar && cur) {
      var ratio = Math.min(1, Math.max(0, (nowMs - cur.at) / (p.at - cur.at)));
      bar.hidden = false;
      bar.firstElementChild.style.width = (ratio * 100).toFixed(1) + "%";
      bar.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
    } else if (bar) {
      bar.hidden = true;
    }
  }

  function renderEvent(nowMs) {
    show("restEventCard", ctl.privacy.show_event !== false);
    var sel = ctl.nextEvent;
    if (!sel) {
      setText("restEventTitle", "Keine anstehenden Termine");
      setText("restEventTime", "");
      setText("restEventWhen", "");
      setText("restEventLocation", "");
      return;
    }
    var view = presentEvent(sel, ctl.privacy);
    setText("restEventTitle", view.title);
    setText("restEventTime", sel.allDay ? "" : sel.time + " Uhr");
    setText("restEventWhen", describeEventWhen(sel, ctl.tz, nowMs) + (sel.more ? " · +" + sel.more + " weitere" : ""));
    setText("restEventLocation", view.location ? "⌖ " + view.location : "");
  }

  global.ZuhauseRestInfo = { setSnapshot: setSnapshot, update: update, helpers: api };
})(typeof window !== "undefined" ? window : this);
