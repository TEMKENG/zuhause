// Tests for the rest-screen logic (static/js/restinfo.js) and the Tageshalo model.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("node:assert/strict");

const jsDir = path.join(__dirname, "../static/js");
const R = require(path.join(jsDir, "restinfo.js"));
const TW = require(path.join(jsDir, "timewindows.js"));
const TZ = "Europe/Berlin";
const at = (iso) => Date.parse(iso); // ISO with explicit offset
const day = (date, timings) => ({ date, timings: Object.assign({ Fajr: "05:55", Dhuhr: "12:34", Asr: "14:22", Maghrib: "16:28", Isha: "18:05" }, timings || {}) });

// --- Time zone conversion & DST -------------------------------------------
assert.equal(R.zonedEpoch("2026-11-28", "12:34", TZ), at("2026-11-28T12:34:00+01:00"));
assert.equal(R.zonedEpoch("2026-06-10", "12:34", TZ), at("2026-06-10T12:34:00+02:00"), "summer time");
assert.equal(R.zonedEpoch("2026-03-29", "05:00", TZ), at("2026-03-29T05:00:00+02:00"), "day of spring DST switch");
assert.equal(R.zonedEpoch("2026-10-25", "06:00", TZ), at("2026-10-25T06:00:00+01:00"), "day of autumn DST switch");
assert.equal(R.zonedEpoch("2026-11-28", "12:34", "America/New_York"), at("2026-11-28T12:34:00-05:00"), "other zone");
assert.equal(R.zonedEpoch("2026-11-28", "25:00", TZ), null);
assert.equal(R.zonedEpoch("kaputt", "12:00", TZ), null);
assert.equal(R.zonedDateISO(at("2026-11-28T23:30:00Z"), TZ), "2026-11-29", "local date differs from UTC date");
assert.equal(R.addDaysISO("2026-12-31", 1), "2027-01-01");

// --- Next prayer -------------------------------------------------------------
const today = day("2026-11-28");
const tomorrow = day("2026-11-29", { Fajr: "05:56" });
let p = R.selectNextPrayer([today, tomorrow], TZ, at("2026-11-28T13:00:00+01:00"));
assert.equal(p.name, "Asr");
assert.equal(p.time, "14:22");
assert.equal(p.prevAt, at("2026-11-28T12:34:00+01:00"), "progress starts at previous prayer");

p = R.selectNextPrayer([today, tomorrow], TZ, at("2026-11-28T14:22:00+01:00"));
assert.equal(p.name, "Maghrib", "exactly at prayer time the next one is selected");

p = R.selectNextPrayer([today, tomorrow], TZ, at("2026-11-28T22:00:00+01:00"));
assert.deepEqual([p.name, p.time, p.date], ["Fajr", "05:56", "2026-11-29"], "after Isha: tomorrow's real Fajr");

assert.equal(R.selectNextPrayer([today], TZ, at("2026-11-28T22:00:00+01:00")), null, "no tomorrow data -> no guess");
assert.equal(R.selectNextPrayer([], TZ, Date.now()), null);
assert.equal(R.selectNextPrayer([{ date: "2026-11-28", timings: { Fajr: "xx", Dhuhr: "" } }], TZ, at("2026-11-28T01:00:00+01:00")), null, "invalid timings");
p = R.selectNextPrayer([{ date: "2026-11-28", timings: { Fajr: "bad", Dhuhr: "12:34" } }], TZ, at("2026-11-28T01:00:00+01:00"));
assert.equal(p.name, "Dhuhr", "a single broken value is skipped, not displayed");

// Stale cache from yesterday must never produce a past prayer.
p = R.selectNextPrayer([day("2026-11-27"), day("2026-11-28")], TZ, at("2026-11-28T13:00:00+01:00"));
assert.deepEqual([p.name, p.date], ["Asr", "2026-11-28"]);

// --- Current + next prayer pair (rest screen shows both) -------------------
let pair = R.selectPrayerPair([today, tomorrow], TZ, at("2026-11-28T15:00:00+01:00"));
assert.deepEqual([pair.current.name, pair.next.name, pair.next.approx], ["Asr", "Maghrib", false], "Asr now, Maghrib next");
pair = R.selectPrayerPair([today, tomorrow], TZ, at("2026-11-28T22:00:00+01:00"));
assert.deepEqual([pair.current.name, pair.next.name, pair.next.time, pair.next.approx], ["Isha", "Fajr", "05:56", false], "after Isha with tomorrow's data");
// The reported bug: after Isha without tomorrow's timings the card was blank ("–").
pair = R.selectPrayerPair([today], TZ, at("2026-11-28T22:00:00+01:00"));
assert.deepEqual([pair.current.name, pair.current.approx, pair.next.name, pair.next.time, pair.next.date, pair.next.approx],
  ["Isha", false, "Fajr", "05:55", "2026-11-29", true], "after Isha without tomorrow: approximate Fajr, flagged");
assert.equal(pair.next.at, at("2026-11-29T05:55:00+01:00"));
pair = R.selectPrayerPair([today], TZ, at("2026-11-28T03:00:00+01:00"));
assert.deepEqual([pair.current.name, pair.current.date, pair.current.approx, pair.next.name, pair.next.approx],
  ["Isha", "2026-11-27", true, "Fajr", false], "before Fajr: yesterday's Isha approximated");
pair = R.selectPrayerPair([today, tomorrow], TZ, at("2026-11-29T22:00:00+01:00"));
assert.deepEqual([pair.next.name, pair.next.date, pair.next.approx], ["Fajr", "2026-11-30", true], "approximation uses the latest known day");
assert.equal(R.selectPrayerPair([today], TZ, at("2026-12-05T12:00:00+01:00")), null, "data days old: no guess");
assert.equal(R.selectPrayerPair([], TZ, Date.now()), null);
assert.equal(R.selectPrayerPair([{ date: "2026-11-28", timings: { Fajr: "xx" } }], TZ, Date.now()), null);

// Location change: same wall-clock timings in another zone yield other instants.
const ny = R.selectNextPrayer([day("2026-11-28")], "America/New_York", at("2026-11-28T13:00:00+01:00"));
assert.equal(ny.name, "Dhuhr", "13:00 Berlin is 07:00 in New York");

// --- Next appointment ---------------------------------------------------------
const now = at("2026-11-28T15:00:00+01:00");
const items = [
  { id: 1, kind: "event", text: "Vergangen", detail: "2026-11-28T09:00", done: 0 },
  { id: 2, kind: "event", text: "Abgesagt", detail: "2026-11-28T16:00", done: 1 },
  { id: 3, kind: "event", text: "Zahnarzt", detail: "2026-11-28T17:30", location: "Musterstraße 12", done: 0 },
  { id: 4, kind: "event", text: "Geburtstag", detail: "2026-11-28", done: 0 },
  { id: 5, kind: "event", text: "Morgen", detail: "2026-11-29T09:00", done: 0 },
  { id: 6, kind: "shop", text: "Milch", detail: "", done: 0 },
  { id: 7, kind: "event", text: "Kaputt", detail: "irgendwann", done: 0 },
  { id: 8, kind: "event", text: "Gestern ganztägig", detail: "2026-11-27", done: 0 }
];
let ev = R.selectNextEvent(items, TZ, now);
assert.equal(ev.item.text, "Zahnarzt", "timed event today beats past, cancelled and all-day");
assert.equal(ev.more, 2, "two further relevant events (all-day today, tomorrow)");
assert.equal(R.describeEventWhen(ev, TZ, now), "Heute · in 2 Stunden");
assert.equal(R.describeEventWhen(ev, TZ, at("2026-11-28T17:10:00+01:00")), "Heute · in 20 Min.");

ev = R.selectNextEvent(items, TZ, at("2026-11-28T17:31:00+01:00"));
assert.equal(ev.item.text, "Geburtstag", "all-day event of today stays relevant all day");
assert.equal(R.describeEventWhen(ev, TZ, at("2026-11-28T17:31:00+01:00")), "Heute · ganztägig");

ev = R.selectNextEvent(items, TZ, at("2026-11-29T00:30:00+01:00"));
assert.equal(ev.item.text, "Morgen", "day change drops yesterday's all-day event");
assert.equal(R.describeEventWhen(ev, TZ, at("2026-11-28T20:00:00+01:00")), "Morgen");

const later = R.selectNextEvent([{ id: 9, kind: "event", text: "Urlaub", detail: "2026-12-04", done: 0 }], TZ, now);
assert.equal(R.describeEventWhen(later, TZ, now), "Fr., 4. Dez. · ganztägig");

assert.equal(R.selectNextEvent([], TZ, now), null, "no appointments");
assert.equal(R.selectNextEvent(items.filter((i) => i.id === 6), TZ, now), null);

// Unsorted input and edits: moving an appointment earlier changes the result.
const edited = items.map((i) => (i.id === 5 ? Object.assign({}, i, { detail: "2026-11-28T15:30" }) : i));
assert.equal(R.selectNextEvent(edited.slice().reverse(), TZ, now).item.text, "Morgen");

// Privacy presentation.
const zahnarzt = R.selectNextEvent(items, TZ, now);
assert.deepEqual(R.presentEvent(zahnarzt, {}), { title: "Zahnarzt", location: "Musterstraße 12" });
assert.deepEqual(R.presentEvent(zahnarzt, { show_event_title: false, show_event_location: false }), { title: "Privater Termin", location: "" });

// --- Browser controller: rendering, privacy, long-running updates -------------
function fakeDom() {
  const nodes = {};
  const make = (id) => ({ id, textContent: "", hidden: false, style: {}, attrs: {},
    firstElementChild: { style: {} }, setAttribute(k, v) { this.attrs[k] = v; } });
  return {
    nodes,
    document: { getElementById: (id) => nodes[id] || (nodes[id] = make(id)) }
  };
}
const dom = fakeDom();
const sandbox = { window: {}, document: dom.document, Intl, Date, Math };
sandbox.window = sandbox;
sandbox.ZuhauseAPI = { formatDuration: (s) => String(s) + "s" };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(jsDir, "restinfo.js"), "utf8"), sandbox);
const ctl = sandbox.ZuhauseRestInfo;
const text = (id) => dom.nodes[id] && dom.nodes[id].textContent;

const snap = {
  settings: { location: { timezone: TZ }, rest_screen: { show_prayer: true, show_event: true, show_event_title: true, show_event_location: true } },
  prayer: today, prayer_tomorrow: tomorrow, items
};
const realNow = Date.now;
sandbox.Date.now = () => now;
ctl.setSnapshot(snap);
assert.equal(text("restPrayerName"), "Maghrib");
assert.equal(text("restPrayerCountdown"), "Noch " + (88 * 60) + "s");
assert.equal(text("restPrayerPrevName"), "Asr", "the prayer running now is shown too");
assert.equal(text("restPrayerPrevTime"), "14:22 Uhr");
assert.equal(text("restEventTitle"), "Zahnarzt", "prayer and appointment rendered together");
assert.equal(text("restEventLocation"), "⌖ Musterstraße 12");
assert.equal(dom.nodes.restPrayerProgress.hidden, false);

// Simulate 30 hours of one-second ticks: countdown keeps running, prayers roll over at midnight.
const seen = new Set();
for (let t = now; t < now + 30 * 3600 * 1000; t += 1000) {
  ctl.update(t);
  seen.add(text("restPrayerName"));
}
// (Set keeps first occurrences: tomorrow's Maghrib/Isha repeat names already seen.)
assert.deepEqual([...seen], ["Maghrib", "Isha", "Fajr", "Dhuhr", "Asr"], "rolls through both days, never blank");
assert.equal(text("restPrayerName"), "Fajr", "after tomorrow's Isha without new data: approximate Fajr");
assert.equal(text("restPrayerTime"), "ca. 05:56 Uhr");
assert.ok(text("restPrayerCountdown").startsWith("Noch ca. "));
assert.equal(text("restPrayerPrevName"), "Isha");
assert.equal(dom.nodes.restPrayerPrev.hidden, false);
// Days later without any refresh, nothing is guessed any more.
ctl.update(now + 72 * 3600 * 1000);
assert.equal(text("restPrayerName"), "–");
assert.equal(text("restPrayerCountdown"), "Gebetszeiten werden aktualisiert");
assert.equal(dom.nodes.restPrayerPrev.hidden, true);
assert.equal(text("restEventTitle"), "Keine anstehenden Termine", "all known appointments passed");

// Reconnection: a fresh snapshot restores correct values immediately.
sandbox.Date.now = () => at("2026-11-29T13:00:00+01:00");
ctl.setSnapshot(Object.assign({}, snap, { prayer: day("2026-11-29"), prayer_tomorrow: day("2026-11-30") }));
assert.equal(text("restPrayerName"), "Asr");

// Privacy switches.
ctl.setSnapshot(Object.assign({}, snap, {
  settings: { location: { timezone: TZ }, rest_screen: { show_prayer: false, show_event: true, show_event_title: false, show_event_location: false } }
}));
sandbox.Date.now = () => now;
ctl.setSnapshot(Object.assign({}, snap, {
  settings: { location: { timezone: TZ }, rest_screen: { show_prayer: false, show_event: true, show_event_title: false, show_event_location: false } }
}));
assert.equal(dom.nodes.restPrayerCard.hidden, true);
assert.equal(text("restEventTitle"), "Privater Termin");
assert.equal(text("restEventLocation"), "");
ctl.setSnapshot(Object.assign({}, snap, { settings: { location: { timezone: TZ }, rest_screen: { show_event: false } } }));
assert.equal(dom.nodes.restEventCard.hidden, true);

// Offline without prayer data: an error, never a fake value.
ctl.setSnapshot(Object.assign({}, snap, { prayer: null, prayer_tomorrow: null, prayer_error: "Gebetszeiten-Dienst momentan nicht erreichbar" }));
assert.equal(text("restPrayerName"), "–");
assert.equal(text("restPrayerCountdown"), "Gebetszeiten-Dienst momentan nicht erreichbar");
sandbox.Date.now = realNow;

// --- Tageshalo model (innovation) --------------------------------------------
const hNow = at("2026-06-10T07:00:00+02:00");
const model = TW.buildHaloModel({
  settings: { location: { timezone: TZ } },
  weather: {
    daily: [{ sunrise: "2026-06-10T05:10", sunset: "2026-06-10T21:10" }],
    hourly: [{ time: "2026-06-10T09:00", precipitation_probability: 70 }, { time: "2026-06-10T10:00", precipitation_probability: 10 }]
  },
  time_windows: {
    windows: [{ key: "walk", available: true, label: "Spaziergang", start: "2026-06-10T12:00", end: "2026-06-10T13:00" }],
    busy: [{ kind: "prayer", label: "Dhuhr", at: "2026-06-10T13:20" }, { kind: "event", label: "Termin", at: "2026-06-10T16:00" },
      { kind: "prayer", label: "Isha", at: "2026-06-12T23:00" }]
  }
}, hNow, "walk");
assert.deepEqual(model.daylight, [[0, 14 + 10 / 60]], "daylight is clipped at now");
assert.deepEqual(model.rain, [[2, 3]]);
assert.deepEqual(model.prayers.map((x) => x.label), ["Dhuhr"], "beyond 24 h is dropped");
assert.equal(model.events.length, 1);
assert.equal(model.events[0].label, undefined, "appointments are anonymous on the halo");
assert.deepEqual(model.window, { seg: [5, 6], label: "Spaziergang" });
assert.equal(TW.buildHaloModel({ settings: {}, weather: {}, time_windows: {} }, hNow, "walk").window, null);

console.log("PASS: rest screen prayer/appointment logic, DST, privacy, 30 h long run and Tageshalo model.");
