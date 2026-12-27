/* Zuhause. — Core API client, offline snapshot cache, safe DOM & UI helpers */
(function (global) {
  "use strict";

  var CACHE_KEY = "zuhause_snapshot_v2";
  var DEVICE_KEY = "zuhause_device_id";
  // Remove obsolete credentials without accepting them as authentication.
  if (location.hash || new URLSearchParams(location.search).has("key")) {
    history.replaceState(null, "", location.pathname);
  }
  try { localStorage.removeItem("familyKey"); } catch (e) {}
  var deviceId = localStorage.getItem(DEVICE_KEY) || ("dev_" + Math.random().toString(36).slice(2, 10));
  try { localStorage.setItem(DEVICE_KEY, deviceId); } catch (e) {}

  function $(id) {
    return document.getElementById(id);
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var val = attrs[k];
        if (val === null || val === undefined) return;
        if (k === "class") node.className = val;
        else if (k === "text") node.textContent = val;
        else if (k.indexOf("on") === 0 && typeof val === "function") node[k] = val;
        else node.setAttribute(k, String(val));
      });
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach(function (ch) {
        if (ch === null || ch === undefined) return;
        node.appendChild(typeof ch === "string" ? document.createTextNode(ch) : ch);
      });
    }
    return node;
  }

  function request(path, data, cb) {
    var xhr = new XMLHttpRequest();
    xhr.open(data ? "POST" : "GET", path, true);
    xhr.setRequestHeader("X-Zuhause-Client", "dashboard");
    if (path === "/api/pairing") {
      xhr.setRequestHeader("X-Family-Key", data.key);
      data = {};
    }
    xhr.setRequestHeader("X-Device-Id", deviceId);
    if (data) xhr.setRequestHeader("Content-Type", "application/json");
    xhr.timeout = 20000;
    xhr.onload = function () {
      var parsed = null;
      try { parsed = JSON.parse(xhr.responseText || "{}"); } catch (e) {}
      if (xhr.status >= 200 && xhr.status < 300) {
        cb(null, parsed);
      } else {
        var msg = (parsed && parsed.error) || ("HTTP " + xhr.status);
        var err = new Error(msg);
        err.status = xhr.status;
        cb(err, parsed);
      }
    };
    xhr.onerror = xhr.ontimeout = function () {
      var err = new Error("Verbindung zum Server fehlgeschlagen");
      err.offline = true;
      cb(err, null);
    };
    xhr.send(data ? JSON.stringify(data) : null);
  }

  function saveSnapshotCache(snapshot) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data: snapshot }));
    } catch (e) {}
  }

  function loadSnapshotCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function toast(title, detail) {
    var host = $("toastHost");
    if (!host) return;
    var box = el("div", { class: "toast" }, [
      el("div", { style: "font-weight:600", text: title }),
      detail ? el("div", { class: "soft", text: detail }) : null
    ]);
    host.appendChild(box);
    setTimeout(function () {
      if (box.parentNode) box.parentNode.removeChild(box);
    }, 5200);
  }

  function openModal(title, contentNodes) {
    var backdrop = $("modalBackdrop");
    var card = $("modalCard");
    card.textContent = "";
    var head = el("div", { class: "card-head" }, [
      el("h2", { text: title }),
      el("button", { class: "btn-ghost btn-sm", text: "✕", onclick: closeModal, "aria-label": "Schließen" })
    ]);
    card.appendChild(head);
    (Array.isArray(contentNodes) ? contentNodes : [contentNodes]).forEach(function (n) {
      if (n) card.appendChild(n);
    });
    backdrop.className = "modal-backdrop open";
  }

  function closeModal() {
    var backdrop = $("modalBackdrop");
    if (backdrop) backdrop.className = "modal-backdrop";
  }

  var weatherIcons = {
    sun: "☀",
    partly: "⛅",
    cloud: "☁",
    fog: "🌫",
    rain: "🌧",
    snow: "❄",
    storm: "⛈"
  };

  function iconFor(codeName) {
    return weatherIcons[codeName] || "☁";
  }

  function formatDuration(totalSeconds) {
    if (totalSeconds === null || totalSeconds === undefined) return "--:--:--";
    var s = Math.max(0, Math.floor(totalSeconds));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var sec = s % 60;
    return ("0" + h).slice(-2) + ":" + ("0" + m).slice(-2) + ":" + ("0" + sec).slice(-2);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var backdrop = $("modalBackdrop");
    if (backdrop) {
      backdrop.addEventListener("click", function (ev) {
        if (ev.target === backdrop) closeModal();
      });
    }
  });

  global.ZuhauseAPI = {
    $: $,
    el: el,
    deviceId: deviceId,
    request: request,
    saveSnapshotCache: saveSnapshotCache,
    loadSnapshotCache: loadSnapshotCache,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    iconFor: iconFor,
    formatDuration: formatDuration
  };
})(window);
