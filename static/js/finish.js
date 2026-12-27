/* One person prepares each part, then the part runs independently. */
(function (global) {
  "use strict";
  var MIN = 60000;

  function integer(value, low, high) {
    return Number.isSafeInteger(value) && value >= low && value <= high;
  }

  function valid(plan) {
    if (!plan || !integer(plan.target, 1, 8e15) || !Array.isArray(plan.parts) ||
        plan.parts.length < 2 || plan.parts.length > 8) return false;
    return plan.parts.every(function (p) {
      return p && typeof p.name === "string" && p.name.trim() && p.name.length <= 48 &&
        integer(p.work, 1, 180) && integer(p.wait, 0, 720) &&
        (p.start === null || integer(p.start, 1, 8e15));
    });
  }

  function targetFor(now, tomorrow, time) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
    var d = new Date(now);
    var hour = Number(time.slice(0, 2)), minute = Number(time.slice(3));
    d.setDate(d.getDate() + (tomorrow ? 1 : 0));
    d.setHours(hour, minute, 0, 0);
    if (d.getHours() !== hour || d.getMinutes() !== minute || d.getTime() <= now) return null;
    return d.getTime();
  }

  function schedule(plan, now) {
    if (!valid(plan)) throw new Error("Ungültiger Zeitplan");
    var fixed = [], pending = [], free = now, goal = plan.target;
    plan.parts.forEach(function (p, index) {
      var row = { index: index, part: p, start: p.start };
      if (p.start === null) pending.push(row);
      else {
        fixed.push(row);
        free = Math.max(free, p.start + p.work * MIN);
        goal = Math.max(goal, p.start + (p.work + p.wait) * MIN);
      }
    });
    fixed.sort(function (a, b) { return a.start - b.start; });
    // Longest unattended tail first minimizes the last completion time.
    // Backward pass leaves as much slack as possible before each handoff.
    pending.sort(function (a, b) { return b.part.wait - a.part.wait || a.index - b.index; });
    var cursor = goal;
    for (var i = pending.length - 1; i >= 0; i--) {
      var row = pending[i];
      cursor = Math.min(cursor, goal - row.part.wait * MIN) - row.part.work * MIN;
      row.start = cursor;
    }
    var delay = pending.length ? Math.max(0, free - cursor) : 0;
    pending.forEach(function (r) { r.start += delay; });
    var rows = fixed.concat(pending), end = 0;
    rows.forEach(function (r) {
      r.release = r.start + r.part.work * MIN;
      r.end = r.release + r.part.wait * MIN;
      end = Math.max(end, r.end);
    });
    return { rows: rows, next: pending[0], free: free, end: end };
  }

  var planner = { schedule: schedule, valid: valid, targetFor: targetFor };
  if (typeof module !== "undefined" && module.exports) module.exports = planner;
  else global.ZuhauseFinish = planner;
})(this);
