const assert = require("node:assert/strict");
const {schedule, valid, targetFor} = require("../static/js/finish.js");
const m = 60000;
const part = (work, wait, start = null) => ({name: "Teil", work, wait, start});
const plan = {target: 60*m, parts: [part(6,0), part(5,25), part(8,10)]};
const original = JSON.stringify(plan);
let s = schedule(plan, m);
assert.deepEqual(s.rows.map(r => [r.index, r.start/m, r.end/m]), [[1,30,60],[2,42,60],[0,54,60]]);
assert.equal(JSON.stringify(plan), original);
assert.equal(schedule(plan, 34*m).end, 64*m);
plan.parts[1].start = 35*m;
s = schedule(plan, 36*m);
assert.equal(s.free, 40*m);
assert.equal(s.next.start, 47*m);
assert.equal(s.end, 65*m);
s = schedule(plan, 51*m);
assert.equal(s.rows[0].start, 35*m);
assert.equal(s.rows[0].end, 65*m);
assert.equal(s.next.start, 51*m);
assert.equal(s.end, 69*m);
plan.parts[2].start = 51*m;
plan.parts[0].start = 63*m;
s = schedule(plan, 120*m);
assert.equal(s.next, undefined);
assert.equal(s.end, 69*m);

// Equal unattended tails require staggered finishes.
s = schedule({target: 60*m, parts: [part(7,15), part(3,15)]}, m);
assert.deepEqual(s.rows.map(r => [r.start/m, r.end/m]), [[35,57],[42,60]]);
// Compare earliest achievable completion with all orders for small instances.
function best(parts, t) {
  if (!parts.length) return t;
  return Math.min(...parts.map((p,i) => Math.max(t + (p.work + p.wait)*m,
    best(parts.filter((_,j) => j !== i), t + p.work*m))));
}
for (let seed=1; seed<=40; seed++) {
  const parts = Array.from({length: 5}, (_,i) => part(1+(seed+i)%9, (seed*(i+3))%29));
  const result = schedule({target: m, parts}, m);
  assert.equal(result.end, best(parts, m));
  result.rows.slice(1).forEach((r,i) => assert.ok(r.start >= result.rows[i].release));
}
const today = new Date(2026,11,31,23,55).getTime();
assert.equal(targetFor(today, false, "23:54"), null);
assert.equal(targetFor(today, true, "00:05"), today + 10*m);
assert.equal(targetFor(today, true, "24:01"), null);
assert.equal(targetFor(today, false, "23:59"), today + 4*m);
for (const bad of [null, {}, {...plan,target:Infinity}, {...plan,parts:[]},
    {...plan,parts:Array(9).fill(part(1,1))}]) assert.equal(valid(bad), false);
for (const bad of [part(0,0),part(1,-1),part(0.5,1),part(2,721),part(181,1),
    part(2,3,"x"), {...part(1,0),name:" "}]) {
  assert.throws(() => schedule({target:m, parts:[bad,part(1,1)]}, m));
}
console.log("PASS: finish planner, collisions, fixed starts, rollover, bounds and 40 exhaustive comparisons");
