/* Zuhause. — Feature 4: Ambient Home Intelligence & Rest/Night Mode */
(function (global) {
  "use strict";

  var lastRestNote = null;
  var restNoteTimeout = null;
  var wakeLockSentinel = null;
  var currentItems = [];

  /** The rest overlay is visible whenever it is not explicitly hidden. */
  function isVisible(restEl) {
    var d = restEl && restEl.style.display;
    return Boolean(d) && d !== "none";
  }

  function applyContext(ambient, appearance) {
    var API = global.ZuhauseAPI;
    var $ = API.$;
    var mode = (ambient && ambient.mode) || "day";
    var theme = (appearance && appearance.theme) || "dark";

    document.body.setAttribute("data-theme", theme);
    document.body.setAttribute("data-ambient", mode);
    if ($("ambientModeLabel")) {
      $("ambientModeLabel").textContent = (ambient && ambient.label) || "Tages-Cockpit";
    }

    // Apply user dim level or ambient night suggestion
    var userDim = appearance ? Number(appearance.dim_level || 0) : 0;
    var effectiveDim = userDim > 0 ? userDim : (ambient && ambient.auto ? Number(ambient.suggested_dim || 0) : 0);
    setDimLevel(effectiveDim);
  }

  function setDimLevel(percent) {
    var overlay = global.ZuhauseAPI.$("dimOverlay");
    if (!overlay) return;
    var clamped = Math.max(0, Math.min(75, Number(percent) || 0));
    overlay.style.opacity = String(clamped / 100);
  }

  function setItems(items) {
    currentItems = items || [];
    var restEl = global.ZuhauseAPI.$("rest");
    if (restEl && isVisible(restEl) && lastRestNote !== null) {
      var exists = currentItems.some(function (i) { return i.kind === "note" && i.id === lastRestNote; });
      if (!exists) showRestNote();
    }
  }

  function showRestNote() {
    var restEl = global.ZuhauseAPI.$("rest");
    var quoteEl = global.ZuhauseAPI.$("restQuote");
    if (!restEl || !isVisible(restEl) || !quoteEl) return;

    var notes = currentItems.filter(function (i) { return i.kind === "note" && i.text && i.text.trim(); });
    if (!notes.length) {
      quoteEl.textContent = "";
      lastRestNote = null;
      clearTimeout(restNoteTimeout);
      return;
    }
    var pool = notes.filter(function (i) { return i.id !== lastRestNote; });
    if (!pool.length) pool = notes;
    var note = pool[Math.floor(Math.random() * pool.length)];
    lastRestNote = note.id;
    quoteEl.style.opacity = "0";
    clearTimeout(restNoteTimeout);
    restNoteTimeout = setTimeout(function () {
      quoteEl.textContent = note.text;
      quoteEl.style.opacity = "1";
    }, 650);
  }

  /**
   * Burn-in protection: slowly drift the whole rest stage (clock + cards) by a
   * few percent. Unlike free wandering, the layout keeps its hierarchy and the
   * cards never overlap the clock or leave the screen.
   */
  function moveRestClock() {
    var restEl = global.ZuhauseAPI.$("rest");
    var stage = global.ZuhauseAPI.$("restStage");
    if (!restEl || !isVisible(restEl) || !stage) return;
    var dx = (Math.random() * 2 - 1) * 2.5;
    var dy = (Math.random() * 2 - 1) * 1;
    // Keep the horizontal drift relative to the stage even mid-transition on rotation.
    stage.style.transform = "translate(" + dx.toFixed(2) + "%, " + dy.toFixed(2) + "vh)";
  }

  function enterRestMode() {
    var restEl = global.ZuhauseAPI.$("rest");
    if (!restEl) return;
    restEl.style.display = "flex";
    document.dispatchEvent(new CustomEvent("zuhause:rest", { detail: true }));
    showRestNote();
    moveRestClock();
  }

  function exitRestMode() {
    var restEl = global.ZuhauseAPI.$("rest");
    if (restEl) restEl.style.display = "none";
    document.dispatchEvent(new CustomEvent("zuhause:rest", { detail: false }));
  }

  function requestWakeLock() {
    var API = global.ZuhauseAPI;
    if (!("wakeLock" in navigator) || !navigator.wakeLock) {
      API.toast("Wake Lock nicht unterstützt", "Auf diesem Browser bitte die Tablet-Display-Einstellungen nutzen.");
      return;
    }
    navigator.wakeLock.request("screen").then(function (sentinel) {
      wakeLockSentinel = sentinel;
      API.toast("Display bleibt aktiv", "Screen Wake Lock wurde aktiviert.");
      sentinel.addEventListener("release", function () { wakeLockSentinel = null; });
    }).catch(function () {
      API.toast("Wake Lock nicht verfügbar", "Erfordert meist HTTPS oder aktiven Fokus.");
    });
  }

  function initStars() {
    var restEl = global.ZuhauseAPI.$("rest");
    if (!restEl) return;
    for (var i = 0; i < 24; i++) {
      var star = document.createElement("i");
      star.className = "restStar";
      star.style.left = (4 + Math.random() * 92) + "%";
      star.style.top = (4 + Math.random() * 92) + "%";
      star.style.animationDelay = (-Math.random() * 7) + "s";
      star.setAttribute("aria-hidden", "true");
      restEl.appendChild(star);
    }
  }

  global.ZuhauseAmbient = {
    applyContext: applyContext,
    setDimLevel: setDimLevel,
    setItems: setItems,
    showRestNote: showRestNote,
    moveRestClock: moveRestClock,
    enterRestMode: enterRestMode,
    exitRestMode: exitRestMode,
    requestWakeLock: requestWakeLock,
    initStars: initStars,
    isRestVisible: function () { return isVisible(global.ZuhauseAPI.$("rest")); },
    _getLastRestNote: function () { return lastRestNote; }
  };
})(window);
