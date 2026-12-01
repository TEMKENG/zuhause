/* Zuhause. — Innovation 2026-12: Zeitfenster-Finder & Tageshalo
 *
 * The backend (find_time_windows) picks the best upcoming window per activity.
 * This module shows them and draws the "Tageshalo": a 24-hour ring that starts
 * at "now" (top) and shows daylight, rainy hours, prayers, appointments
 * (anonymous dots only) and the selected window as one glanceable picture.
 */
(function (global) {
  "use strict";

  var helpers = (typeof module === "object" && module.exports)
    ? require("./restinfo.js")
    : global.ZuhauseRestInfo.helpers;

  var HORIZON_H = 24;

  /** Hours between nowMs and a household-local "YYYY-MM-DDTHH:MM" string. */
  function hoursFromNow(localIso, tz, nowMs) {
    var s = String(localIso || "");
    var at = helpers.zonedEpoch(s.slice(0, 10), s.slice(11, 16), tz);
    return at === null ? null : (at - nowMs) / 3600000;
  }

  function clip(seg) {
    var a = Math.max(0, seg[0]);
    var b = Math.min(HORIZON_H, seg[1]);
    return b > a ? [a, b] : null;
  }

  /**
   * Geometry-free model of the next 24 h, in hours relative to now.
   * Exported for tests; the SVG renderer only maps hours to angles.
   */
  function buildHaloModel(snap, nowMs, selectedKey) {
    var tz = (snap.settings && snap.settings.location && snap.settings.location.timezone) || "Europe/Berlin";
    var weather = snap.weather || {};
    var tw = snap.time_windows || {};
    var model = { daylight: [], rain: [], prayers: [], events: [], window: null };

    (weather.daily || []).forEach(function (d) {
      var a = hoursFromNow(d.sunrise, tz, nowMs);
      var b = hoursFromNow(d.sunset, tz, nowMs);
      if (a !== null && b !== null) {
        var seg = clip([a, b]);
        if (seg) model.daylight.push(seg);
      }
    });
    (weather.hourly || []).forEach(function (h) {
      if ((h.precipitation_probability || 0) < 50) return;
      var a = hoursFromNow(h.time, tz, nowMs);
      if (a === null) return;
      var seg = clip([a, a + 1]);
      if (seg) model.rain.push(seg);
    });
    (tw.busy || []).forEach(function (b) {
      var t = hoursFromNow(b.at, tz, nowMs);
      if (t === null || t < 0 || t > HORIZON_H) return;
      if (b.kind === "prayer") model.prayers.push({ t: t, label: b.label });
      else model.events.push({ t: t });
    });
    var win = (tw.windows || []).filter(function (w) { return w.available && w.key === selectedKey; })[0];
    if (win) {
      var ws = clip([hoursFromNow(win.start, tz, nowMs), hoursFromNow(win.end, tz, nowMs)]);
      if (ws) model.window = { seg: ws, label: win.label };
    }
    return model;
  }

  var api = { buildHaloModel: buildHaloModel, hoursFromNow: hoursFromNow };
  if (typeof module === "object" && module.exports) {
    module.exports = api;
    return;
  }

  /* ---------- Browser rendering ---------- */
  var SVG_NS = "http://www.w3.org/2000/svg";
  var C = 120;
  var R = 92;
  var selected = null;
  var lastSnap = null;

  function point(hours, radius) {
    var ang = (-90 + (hours / HORIZON_H) * 360) * Math.PI / 180;
    return [C + radius * Math.cos(ang), C + radius * Math.sin(ang)];
  }

  function arcPath(seg, radius) {
    var a = point(seg[0], radius);
    var b = point(seg[1], radius);
    var large = (seg[1] - seg[0]) > HORIZON_H / 2 ? 1 : 0;
    return "M" + a[0].toFixed(2) + " " + a[1].toFixed(2) +
      " A" + radius + " " + radius + " 0 " + large + " 1 " + b[0].toFixed(2) + " " + b[1].toFixed(2);
  }

  function svg(tag, attrs) {
    var n = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }

  function drawHalo(host, model) {
    host.textContent = "";
    var root = svg("svg", { viewBox: "0 0 240 240", class: "halo-svg", role: "img",
      "aria-label": "Tageshalo: die nächsten 24 Stunden ab jetzt" });
    root.appendChild(svg("circle", { cx: C, cy: C, r: R, class: "halo-track" }));
    model.daylight.forEach(function (s) { root.appendChild(svg("path", { d: arcPath(s, R), class: "halo-day" })); });
    model.rain.forEach(function (s) { root.appendChild(svg("path", { d: arcPath(s, R + 11), class: "halo-rain" })); });
    if (model.window) root.appendChild(svg("path", { d: arcPath(model.window.seg, R - 12), class: "halo-window" }));
    model.events.forEach(function (e) {
      var p = point(e.t, R - 12);
      root.appendChild(svg("circle", { cx: p[0], cy: p[1], r: 4, class: "halo-event" }));
    });
    model.prayers.forEach(function (pr) {
      var p = point(pr.t, R);
      root.appendChild(svg("circle", { cx: p[0], cy: p[1], r: 4.5, class: "halo-prayer" }));
      var lp = point(pr.t, R - 28);
      var label = svg("text", { x: lp[0], y: lp[1] + 3, class: "halo-label", "text-anchor": "middle" });
      label.textContent = pr.label;
      root.appendChild(label);
    });
    var inner = point(0, R - 20);
    var outer = point(0, R + 16);
    root.appendChild(svg("line", { x1: inner[0], y1: inner[1], x2: outer[0], y2: outer[1], class: "halo-now" }));
    [6, 12, 18].forEach(function (h) {
      var p = point(h, R + 22);
      var t = svg("text", { x: p[0], y: p[1] + 3, class: "halo-tick", "text-anchor": "middle" });
      t.textContent = "+" + h + " h";
      root.appendChild(t);
    });
    var center = svg("text", { x: C, y: C + 5, class: "halo-center", "text-anchor": "middle" });
    center.textContent = model.window ? "Bestes Fenster" : "Kein Fenster";
    root.appendChild(center);
    host.appendChild(root);
  }

  function render(snap) {
    lastSnap = snap || lastSnap;
    if (!lastSnap) return;
    var API = global.ZuhauseAPI;
    var list = API.$("timeWindowList");
    var halo = API.$("timeWindowHalo");
    var meta = API.$("timeWindowMeta");
    if (!list || !halo) return;
    var tw = lastSnap.time_windows || {};
    var windows = tw.windows || [];
    if (!selected || !windows.some(function (w) { return w.key === selected; })) {
      var firstOk = windows.filter(function (w) { return w.available; })[0];
      selected = firstOk ? firstOk.key : (windows[0] && windows[0].key);
    }

    list.textContent = "";
    if (!tw.available) {
      list.appendChild(API.el("div", { class: "soft", text: tw.reason || "Zeitfenster momentan nicht verfügbar." }));
    }
    windows.forEach(function (w) {
      var active = w.key === selected;
      list.appendChild(API.el("button", {
        type: "button",
        class: "window-row" + (active ? " active" : "") + (w.available ? "" : " unavailable"),
        "aria-pressed": active ? "true" : "false",
        onclick: function () { selected = w.key; render(); }
      }, [
        API.el("strong", { text: w.label }),
        API.el("span", { class: w.available ? "window-when" : "soft", text: w.available ? w.summary : w.reason }),
        w.available ? API.el("span", { class: "window-confidence conf-" + w.confidence, text: "Verlässlichkeit: " + w.confidence }) : null
      ]));
    });
    meta.textContent = tw.stale
      ? "Basiert auf zwischengespeicherter Vorhersage."
      : "Berücksichtigt Regen, Tageslicht, Gebetszeiten und Termine.";
    drawHalo(halo, buildHaloModel(lastSnap, Date.now(), selected));
  }

  global.ZuhauseTimeWindows = { render: render, helpers: api };
})(typeof window !== "undefined" ? window : this);
