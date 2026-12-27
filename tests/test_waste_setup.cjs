const assert = require("node:assert/strict");
const w = require("../static/js/waste-setup.js");
assert.ok(w.isHamburg("Hamburg"));
assert.ok(w.isHamburg("20095 Hamburg"));
assert.ok(!w.isHamburg("Hamburgstraße"));
const shifts = w.readLines([["ABWEICHENDE ABFUHRTERMINE 2026 FÜR: RESTMÜLL",
  "Mo. 21.12  > Sa. 19.12.", "Di. 22.12. > Mo. 21.12."]]);
assert.equal(shifts.events.length, 0);
assert.deepEqual([...shifts.shifts], [["2026-12-21","2026-12-19"], ["2026-12-22","2026-12-21"]]);
assert.deepEqual(w.expand([
  {name:"Bio", start:"2026-12-22", weeks:"2", end:"2027-01-05"},
  {name:"Papier", start:"2026-12-21", weeks:0, end:""}
], shifts.shifts), [
  ["2026-12-19","Papier"], ["2026-12-21","Bio"], ["2027-01-05","Bio"]]);
const result = w.readLines([["Abfallkalender 2027", "12.03. Restmüll", "12.03. Restmüll",
  "13.03.2027 Papier und Biotonne", "Wertstofftonne 2027-04-04",
  "Gelber Sack 28.04.27", "31.02.2027 Müll", "23.04.2027 24.04.2027 Papier"]]);
assert.deepEqual(result.events,[["2027-03-12","Restmüll"],["2027-03-13","Biomüll"],
  ["2027-03-13","Papier"],["2027-04-04","Wertstoffe"],["2027-04-28","Gelber Sack / Gelbe Tonne"]]);
assert.ok(result.skipped >= 2);
assert.throws(()=>w.expand([{name:"Bio",start:"2027-01-02",weeks:1,end:"2027-01-01"}],new Map()));
assert.throws(()=>w.expand([{name:"",start:"2027-01-01",weeks:0}],new Map()));
assert.deepEqual(w.expand([{name:"Bio",start:"2028-02-22",weeks:1,end:"2028-03-07"}],new Map()),
  [["2028-02-22","Bio"],["2028-02-29","Bio"],["2028-03-07","Bio"]]);
console.log("PASS PDF dates, Hamburg substitutions, duplicate and ambiguous rows, manual dates");
