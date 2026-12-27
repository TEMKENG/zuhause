const assert = require("node:assert/strict");
const w = require("../static/js/waste.js");
const cities = {"87":["Ingolstadt","85049 85051 85053 85055 85057"], "71169":["Gaimersheim","85080"]};
assert.equal(w.detect(" 85049 ", cities), "87");
assert.equal(w.detect("Ingolstadt", cities), "87");
assert.equal(w.detect("85080 Gaimersheim", cities), "71169");
assert.equal(w.detect("850", cities), undefined);
const wrap = lines => "BEGIN:VCALENDAR\r\nVERSION:2.0\r\n" + lines + "\r\nEND:VCALENDAR";
const event = (date, name, extra="") => "BEGIN:VEVENT\r\nDTSTART" + date + "\r\nSUMMARY:" +
    name + "\r\n" + extra + "\r\nEND:VEVENT\r\n";
const e = event(";VALUE=DATE:20261215","Gelber Sa\r\n ck - Rathausplatz 1",
    "LOCATION:Beispiel\nBEGIN:VALARM\nSUMMARY:Alarm\nEND:VALARM");
const more = event(";TZID=Europe/Berlin:20261215T060000","Papier\\, Pappe") +
    event(":20261214T233000Z","Restmüll") + event(":20261215","Bio","STATUS:CANCELLED");
const events = w.parseICS("\uFEFF"+wrap(e+e+more));
assert.deepEqual(events, [["2026-12-15","Gelber Sack"],["2026-12-15","Papier, Pappe"],["2026-12-15","Restmüll"]]);
const rec = event(":20261215","Bio","RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=TU;COUNT=3\nEXDATE:20261229\nRDATE:20261228");
assert.deepEqual(w.parseICS(wrap(rec)).map(x=>x[0]),["2026-12-15","2026-12-28","2027-01-12"]);
for (const bad of ["no", wrap(""), wrap(event(":20260230","Bio")),wrap(event(":20261215","Bio","RRULE:FREQ=WEEKLY")),
    wrap(event(":20261215","Bio","RRULE:FREQ=MONTHLY;COUNT=3")), wrap(event(":20261215","Bio","RECURRENCE-ID:20261215"))]) {
  assert.throws(()=>w.parseICS(bad));
}
let calendar = {events, done:[], reminder:"18:00"};
assert.equal(w.outlook(calendar,new Date("2026-12-14T16:59Z")).remind,false);
let v = w.outlook(calendar,new Date("2026-12-14T17:00Z"));
assert.equal(v.remind,true);
assert.equal(v.pending.length,3);
assert.equal(v.expiring,true);
calendar.done = events.slice(0,2);
assert.deepEqual(w.outlook(calendar,new Date("2026-12-14T21:59Z")).pending,["Restmüll"]);
calendar.done = events;
assert.equal(w.outlook(calendar,new Date("2026-12-14T21:59Z")).remind,false);
assert.equal(w.outlook(calendar,new Date("2026-12-14T23:00Z")).rows[0].when,"Heute");
assert.equal(w.outlook(calendar,new Date("2026-12-16T00:00Z")).rows.length,0);
assert.equal(w.local(new Date("2026-06-30T22:30Z")).day,"2026-07-01");
assert.equal(w.outlook(calendar,new Date("2026-12-31T12:00Z")).tomorrow,"2027-01-01");
console.log("PASS waste ICS, exceptions, timezone, reminder and municipality lookup");
