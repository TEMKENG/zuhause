/* Active-only Allah-name rotation. No polling; one deadline and one timeout. */
(function (root) {
  "use strict";
  var INTERVAL_MS = 5 * 60 * 1000;
  var STORAGE_KEY = "zuhause.restNames.v1";
  function shuffle(size, random, previous) {
    var bag = Array.from({ length: size }, function (_, i) { return i; });
    for (var i = size - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1));
      var tmp = bag[i]; bag[i] = bag[j]; bag[j] = tmp;
    }
    if (size > 1 && bag[0] === previous) {
      var first = bag[0]; bag[0] = bag[1]; bag[1] = first;
    }
    return bag;
  }
  function valid(s, size, interval) {
    return s && s.version === 1 && Array.isArray(s.bag) && s.bag.length === size &&
      new Set(s.bag).size === size && s.bag.every(function (n) { return Number.isInteger(n) && n >= 0 && n < size; }) &&
      Number.isInteger(s.index) && s.index >= 0 && s.index < size &&
      Number.isFinite(s.remaining) && s.remaining >= 0 && s.remaining <= interval &&
      (s.deadline === null || (Number.isFinite(s.deadline) && s.deadline >= 0));
  }
  /** Dependencies injected for deterministic lifecycle tests, including browser sleep. */
  function createController(options) {
    var o = options;
    var interval = o.interval || INTERVAL_MS;
    var size = o.size || 99;
    var random = o.random || Math.random;
    var now = o.now || Date.now;
    var state, active = false, timer = null, rendered = null;
    try { state = JSON.parse(o.storage.getItem(STORAGE_KEY)); } catch (_) { /* memory fallback */ }
    if (!valid(state, size, interval)) state = { version: 1, bag: shuffle(size, random), index: 0, remaining: interval, deadline: null };
    function save() { try { o.storage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) { /* storage disabled/full */ } }
    function clear() { if (timer !== null) o.clearTimeout(timer); timer = null; }
    function render() {
      var id = state.bag[state.index];
      if (rendered !== id) { rendered = id; o.render(id); }
    }
    function next() {
      var prev = state.bag[state.index];
      state.index++;
      if (state.index === size) { state.bag = shuffle(size, random, prev); state.index = 0; }
    }
    function check() {
      clear();
      if (!active) return;
      if (o.isHidden()) {
        render();
        return;
      }
      var t = now();
      // Clock moved backwards: never freeze a name for more than one interval.
      if (state.deadline > t + interval) state.deadline = t + interval;
      if (t >= state.deadline) {
        // Coalesce missed ticks: don't burn through names nobody could read.
        next(); state.deadline = t + interval;
      }
      state.remaining = Math.max(0, state.deadline - t);
      save(); render();
      timer = o.setTimeout(check, state.remaining);
    }
    function start() {
      if (active) return;
      active = true;
      if (state.deadline === null) state.deadline = now() + state.remaining;
      o.document.addEventListener("visibilitychange", check);
      o.window.addEventListener("focus", check);
      check();
    }
    function stop() {
      if (!active) return;
      clear();
      state.remaining = Math.max(0, Math.min(interval, state.deadline - now()));
      state.deadline = null; active = false; save();
      o.document.removeEventListener("visibilitychange", check);
      o.window.removeEventListener("focus", check);
    }
    return {
      start: start,
      stop: stop,
      check: check,
      current: function () { return state.bag[state.index]; },
      getIntervalMs: function () { return interval; }
    };
  }
  var api = { INTERVAL_MS: INTERVAL_MS, STORAGE_KEY: STORAGE_KEY, createController: createController, shuffle: shuffle };
  if (typeof module === "object" && module.exports) { module.exports = api; return; }
  var storage;
  try { storage = root.localStorage; } catch (_) { storage = null; }
  var configuredInterval = root.ZuhauseRestNamesConfig && Number(root.ZuhauseRestNamesConfig.intervalMs);
  var activeInterval = Number.isFinite(configuredInterval) && configuredInterval >= 1000 ? configuredInterval : INTERVAL_MS;
  var namesList = Array.isArray(root.ZuhauseAllahNames) ? root.ZuhauseAllahNames : [];
  var controller = createController({
    storage: storage,
    interval: activeInterval,
    size: namesList.length || 99,
    document: document,
    window: root,
    setTimeout: root.setTimeout.bind(root),
    clearTimeout: root.clearTimeout.bind(root),
    isHidden: function () { return Boolean(document.hidden); },
    render: function (index) {
      var list = Array.isArray(root.ZuhauseAllahNames) ? root.ZuhauseAllahNames : null;
      var name = list && list[index];
      var card = document.getElementById("restName");
      if (!name || !card) return;
      ["arabic", "transliteration", "meaning", "explanation", "practice"].forEach(function (key) {
        var el = document.getElementById("restName-" + key);
        if (el) el.textContent = name[key];
      });
      // Native animation has no pending JS timer; reduced-motion users get no animation.
      var reducedMotion = typeof root.matchMedia === "function" && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (card.animate && !reducedMotion) {
        card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900 });
      }
    }
  });
  controller.INTERVAL_MS = INTERVAL_MS;
  document.addEventListener("zuhause:rest", function (e) { if (e.detail) controller.start(); else controller.stop(); });
  root.addEventListener("pagehide", controller.stop);
  root.addEventListener("pageshow", function () { if (root.ZuhauseAmbient && root.ZuhauseAmbient.isRestVisible()) controller.start(); });
  root.ZuhauseRestNames = controller;
})(typeof window !== "undefined" ? window : globalThis);
