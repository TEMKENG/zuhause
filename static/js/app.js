/* Zuhause. — Main Tablet Cockpit Controller */
(function (global) {
  "use strict";

  var API = global.ZuhauseAPI;
  var $ = API.$;
  var el = API.el;

  var state = {
    snapshot: null,
    instanceId: null,
    syncVersion: 0,
    sse: null,
    installPrompt: null,
    online: true,
    lastTouch: Date.now(),
    timerEnd: 0,
    notifiedPrayers: {}
  };

  var WIDGET_LABELS = {
    briefing: "Tagesbriefing",
    spacedesk: "Zweitbildschirm",
    prayers: "Gebetszeiten",
    climate: "Raumklima",
    weather: "Wetterverlauf",
    windows: "Zeitfenster",
    resilience: "Resilienz-Zwilling",
    memory: "Home Memory",
    events: "Termine",
    notes: "Pinnwand"
  };

  function switchTab(tabId) {
    document.dispatchEvent(new CustomEvent("zuhause:tab", { detail: tabId }));
    Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (t) {
      t.className = t.id === tabId ? "tab activeTab" : "tab";
    });
    Array.prototype.forEach.call(document.querySelectorAll("#mainNav .nav-btn"), function (b) {
      b.className = b.getAttribute("data-tab") === tabId ? "nav-btn active" : "nav-btn";
    });
  }

  function setConnectionStatus(online, text, level) {
    state.online = online;
    $("connDot").className = level === "err" ? "dot err" : level === "warn" ? "dot warn" : "dot";
    $("connText").textContent = text;
  }

  function pairDevice() {
    var input = el("input", { id: "pairKey", type: "password", required: "", autocomplete: "off" });
    var error = el("p", { role: "alert" });
    var submit = el("button", { class: "btn-primary", text: "Gerät verbinden", type: "submit" });
    var form = el("form", { id: "pairForm" }, [
      el("label", { for: "pairKey", text: "Zugangsschlüssel vom Heimserver" }),
      input, error, submit
    ]);
    form.onsubmit = function (event) {
      event.preventDefault();
      var key = input.value.trim();
      if (!/^[!-~]+$/.test(key)) {
        error.textContent = "Bitte prüfe den Schlüssel.";
        return;
      }
      submit.disabled = true;
      API.request("/api/pairing", { key: key }, function (err) {
        input.value = "";
        submit.disabled = false;
        if (err) {
          error.textContent = err.message;
          input.focus();
        } else global.location.reload();
      });
    };
    API.openModal("Mit Zuhause verbinden", form);
    input.focus();
  }

  function loadDashboard(silent) {
    API.request("/api/dashboard", null, function (err, data) {
      if (err) {
        if (err.status === 403) {
          setConnectionStatus(false, "Zugangsschlüssel prüfen", "err");
          if (!silent) pairDevice();
          return;
        }
        var cached = API.loadSnapshotCache();
        if (cached && cached.data) {
          setConnectionStatus(false, "Offline – Zwischengespeicherte Daten", "warn");
          state.snapshot = cached.data;
          renderAll(cached.data, true);
        } else {
          setConnectionStatus(false, "Server nicht erreichbar", "err");
        }
        return;
      }

      if (data.instance_id && state.instanceId && data.instance_id !== state.instanceId) {
        API.toast("Neue Version erkannt", "Oberfläche wird automatisch neu geladen …");
        setTimeout(function () { window.location.reload(); }, 800);
        return;
      }
      if (data.instance_id) state.instanceId = data.instance_id;
      if (data.sync) {
        state.syncVersion = data.sync.version || state.syncVersion;
        updateSyncBadge(data.sync.clients || 1, true);
      }

      state.snapshot = data;
      API.saveSnapshotCache(data);

      var anyStale = (data.weather && data.weather.stale) || (data.prayer && data.prayer.stale);
      if (anyStale) {
        setConnectionStatus(true, "Online (Zwischenspeicher aktiv)", "warn");
      } else {
        setConnectionStatus(true, "Mit Zuhause verbunden", "ok");
      }
      $("lastSyncText").textContent = "Aktualisiert " + new Date().toLocaleTimeString("de-DE");
      renderAll(data, false);
      flushPending();
      if (!silent) checkPrayerNotification(data);
    });
  }

  function renderAll(snap, fromOfflineCache) {
    if (!snap) return;
    var loc = snap.settings.location;
    var appearance = snap.settings.appearance;

    // Hero
    $("heroLocation").textContent = "Zuhause in " + loc.name + (loc.country ? ", " + loc.country : "");
    var sunParts = [];
    if (snap.briefing && snap.briefing.sunrise) sunParts.push("↑ " + snap.briefing.sunrise);
    if (snap.briefing && snap.briefing.sunset) sunParts.push("↓ " + snap.briefing.sunset);
    $("heroSunTimes").textContent = sunParts.length ? ("Sonne: " + sunParts.join(" · ")) : "Sonne: –";

    renderWeather(snap.weather, snap.weather_error);
    renderPrayers(snap.prayer, snap.prayer_state, snap.prayer_error);
    renderBanners(snap, fromOfflineCache);
    renderItems(snap.items || []);
    renderSettings(snap);
    applyWidgetVisibility(appearance);

    global.ZuhauseBriefing.render(snap.briefing);
    global.ZuhauseWasteUI.render(snap, fromOfflineCache, function () { loadDashboard(true); });
    global.ZuhauseClimate.render(snap.climate, function () { loadDashboard(true); });
    global.ZuhauseRoutines.render(snap.routines, snap.active_routines, function () { loadDashboard(true); });
    global.ZuhauseMemory.render(snap.memories, function () { loadDashboard(true); });
    global.ZuhauseSpacedesk.render(snap.spacedesk);
    global.ZuhauseAmbient.setItems(snap.items || []);
    global.ZuhauseAmbient.applyContext(snap.ambient, appearance);
    global.ZuhauseRestInfo.setSnapshot(snap);
    global.ZuhauseTimeWindows.render(snap);
  }

  function renderBanners(snap, fromOfflineCache) {
    var stack = $("bannerStack");
    stack.textContent = "";

    if (fromOfflineCache) {
      stack.appendChild(el("div", { class: "banner warn" }, [
        el("div", {}, [
          el("div", { class: "banner-title", text: "Offline-Modus aktiv" }),
          el("div", { class: "banner-sub", text: "Es werden zuletzt gespeicherte Daten angezeigt. Zuhause. verbindet sich automatisch wieder." })
        ]),
        el("button", { class: "btn-sm", text: "Neu verbinden", onclick: function () { loadDashboard(false); } })
      ]));
    }

    if (snap.settings && snap.settings.location && !snap.settings.location.configured) {
      stack.appendChild(el("div", { class: "banner" }, [
        el("div", {}, [
          el("div", { class: "banner-title", text: "Standort für Wetter & Gebetszeiten festlegen" }),
          el("div", { class: "banner-sub", text: "Erlaube die automatische Standorterkennung oder wähle deinen Ort manuell." })
        ]),
        el("div", { class: "chip-row" }, [
          el("button", { class: "btn-primary btn-sm", text: "◎ Automatisch erkennen", onclick: detectLocation }),
          el("button", { class: "btn-ghost btn-sm", text: "Manuell wählen", onclick: function () { switchTab("settings"); } })
        ])
      ]));
    }

    ((snap.ambient && snap.ambient.alerts) || []).forEach(function (al) {
      stack.appendChild(el("div", { class: "banner" }, [
        el("div", {}, [
          el("div", { class: "banner-title", text: "✦ " + al.title }),
          el("div", { class: "banner-sub", text: al.detail })
        ])
      ]));
    });
  }

  /** Large, wall-readable weather on the rest screen: icon, temperature, today's range. */
  function renderRestWeather(weather, tempTxt) {
    var box = $("restWeather");
    if (!box) return;
    if (!weather || !weather.current) { box.hidden = true; return; }
    var cur = weather.current;
    var today = (weather.daily || [])[0];
    var range = [];
    if (today && today.temp_max_c !== null && today.temp_min_c !== null) {
      range.push("↑ " + Math.round(today.temp_max_c) + "°  ↓ " + Math.round(today.temp_min_c) + "°");
    }
    if (today && today.precipitation_probability_max) range.push("💧 " + today.precipitation_probability_max + " %");
    $("restWeatherIcon").textContent = API.iconFor(cur.icon);
    $("restWeatherTemp").textContent = tempTxt.replace(" °C", "°");
    $("restWeatherLabel").textContent = cur.label + (weather.stale ? " · Cache" : "");
    $("restWeatherRange").textContent = range.join(" · ");
    box.hidden = false;
  }

  function renderWeather(weather, weatherError) {
    var pill = $("heroWeatherPill");
    var hourlyBox = $("cockpitHourly");
    var dailyBox = $("dailyForecast");

    if (!weather || !weather.current) {
      renderRestWeather(null);
      pill.textContent = weatherError || "Wetter momentan nicht verfügbar";
      hourlyBox.textContent = "";
      dailyBox.textContent = "";
      return;
    }

    var cur = weather.current;
    var tempTxt = cur.temperature_c !== null ? Math.round(cur.temperature_c) + " °C" : "–";
    pill.textContent = API.iconFor(cur.icon) + " " + tempTxt + " · " + cur.label + (weather.stale ? " (Cache)" : "");
    renderRestWeather(weather, tempTxt);
    $("weatherSourceTag").textContent = weather.stale ? "Zwischenspeicher (Offline-Fallback)" : "Live · Open-Meteo";

    hourlyBox.textContent = "";
    (weather.hourly || []).slice(0, 12).forEach(function (h) {
      hourlyBox.appendChild(el("div", { class: "hour-pill" }, [
        el("div", { class: "soft", text: String(h.time || "").slice(11, 16) }),
        el("div", { style: "font-size:20px;margin:4px 0", text: API.iconFor(h.icon) }),
        el("strong", { text: h.temperature_c !== null ? Math.round(h.temperature_c) + "°" : "–" }),
        el("div", { class: "soft", text: (h.precipitation_probability || 0) + " % 💧" })
      ]));
    });

    dailyBox.textContent = "";
    (weather.daily || []).forEach(function (d) {
      var dt = new Date(d.date + "T12:00:00");
      var dayLabel = dt.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });
      dailyBox.appendChild(el("div", { class: "daily-row" }, [
        el("strong", { text: dayLabel }),
        el("span", { class: "muted", text: API.iconFor(d.icon) + " " + d.label }),
        el("span", { class: "soft", text: (d.precipitation_probability_max || 0) + " % 💧" }),
        el("strong", { text: Math.round(d.temp_min_c) + "° / " + Math.round(d.temp_max_c) + "°" })
      ]));
    });
  }

  function renderPrayers(prayer, pstate, prayerError) {
    var grid = $("prayerGrid");
    grid.textContent = "";
    if (!prayer || !prayer.timings) {
      $("prayerInfo").textContent = prayerError || "Gebetszeiten momentan nicht verfügbar.";
      return;
    }

    var passedSet = {};
    ((pstate && pstate.passed) || []).forEach(function (n) { passedSet[n] = true; });
    var nextName = pstate && pstate.next;

    ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"].forEach(function (name) {
      var cls = "prayer-cell" + (name === nextName ? " next" : passedSet[name] ? " passed" : "");
      grid.appendChild(el("div", { class: cls }, [
        el("div", { class: "p-name", text: name }),
        el("strong", { text: prayer.timings[name] || "–" })
      ]));
    });

    $("prayerMetaShort").textContent = prayer.method.name + " · " + prayer.school.name;
    $("prayerInfo").textContent =
      "Sonnenaufgang " + (prayer.timings.Sunrise || "–") +
      " · Sonnenuntergang " + (prayer.timings.Sunset || "–") +
      " · " + prayer.gregorian +
      (prayer.stale ? " (Zwischengespeichert)" : "") +
      " · Mit lokaler Moschee abgleichen.";
    // Countdown text for cockpit and rest screen comes from ZuhauseRestInfo.
  }

  function checkPrayerNotification(snap) {
    var cfg = snap.settings && snap.settings.prayer;
    var ps = snap.prayer_state;
    if (!cfg || !cfg.notifications || !ps || !ps.available || ps.seconds_until_next === null) return;
    var leadSec = (cfg.lead_minutes || 10) * 60;
    if (ps.seconds_until_next <= leadSec) {
      var token = (snap.prayer.date || "") + ":" + ps.next;
      if (state.notifiedPrayers[token]) return;
      state.notifiedPrayers[token] = true;
      var mins = Math.max(1, Math.ceil(ps.seconds_until_next / 60));
      var msg = ps.next + " beginnt in ca. " + mins + " Min. (" + ps.next_time + " Uhr).";
      API.toast("Gebetszeit-Hinweis", msg);
      if (cfg.sound) playGentleChime();
      if ("Notification" in global && Notification.permission === "granted") {
        try { new Notification("Zuhause. · Gebetszeit", { body: msg }); } catch (e) {}
      }
    }
  }

  function playGentleChime() {
    try {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      var ctx = new AudioCtx();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 528;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.25);
    } catch (e) {}
  }

  var pendingPrefix = "zuhause_pending_item_";
  var flushing = false;

  function pendingItems() {
    var items = [];
    Object.keys(localStorage).forEach(function (key) {
      if (key.indexOf(pendingPrefix) !== 0) return;
      try {
        var item = JSON.parse(localStorage.getItem(key));
        if (item && key === pendingPrefix + item.request_id && item.kind && !item.action) items.push(item);
      } catch (e) { /* Ignore damaged entries. */ }
    });
    return items;
  }

  function flushPending() {
    if (flushing) return;
    var queue = pendingItems();
    if (!queue.length) return;
    flushing = true;
    function next() {
      var item = queue.shift();
      if (!item) {
        flushing = false;
        loadDashboard(true);
        return;
      }
      API.request("/api/items", item, function (err) {
        if (err) {
          flushing = false;
          if (!err.offline) API.toast("Eintrag noch nicht übertragen", err.message);
          return;
        }
        localStorage.removeItem(pendingPrefix + item.request_id);
        next();
      });
    }
    next();
  }

  function renderItems(items) {
    var pending = pendingItems();
    ["note", "shop", "task", "event"].forEach(function (kind) {
      var list = $(kind + "List");
      if (!list) return;
      list.textContent = "";
      var entries = items.filter(function (i) { return i.kind === kind; });
      pending.filter(function (i) { return i.kind === kind; }).forEach(function (item) {
        list.appendChild(el("div", { class: "item-row", text: item.text + " · Wartet auf Verbindung" }));
      });
      if (!entries.length && !list.children.length) {
        var emptyText = {
          note: "Platz für liebe Worte und Erinnerungen.",
          shop: "Die Einkaufsliste ist leer.",
          task: "Alles offen für einen guten Tag.",
          event: "Noch keine Termine eingetragen."
        }[kind];
        list.appendChild(el("div", { class: "soft", text: emptyText }));
        return;
      }
      entries.forEach(function (item) {
        var rowCls = "item-row" + (item.done ? " done" : "") + (kind === "event" ? " event-row" : "");
        var nodes = [];
        if (kind === "shop" || kind === "task") {
          nodes.push(el("button", {
            class: "btn-ghost btn-sm",
            text: item.done ? "✓" : "○",
            "aria-label": "Erledigt umschalten",
            onclick: function () { mutateItem({ action: "toggle", id: item.id }); }
          }));
        }
        nodes.push(el("span", {
          class: "grow",
          text: kind === "event" ? describeEventRow(item) : item.text + (item.detail ? " · " + item.detail : "")
        }));
        if (kind === "event") {
          nodes.push(el("button", {
            class: "btn-ghost btn-sm",
            text: item.done ? "Reaktivieren" : "Absagen",
            "aria-label": item.done ? "Termin wieder aktivieren" : "Termin absagen",
            onclick: function () { mutateItem({ action: "toggle", id: item.id }); }
          }));
        }
        nodes.push(el("button", {
          class: "btn-ghost btn-sm",
          text: "×",
          "aria-label": "Löschen",
          onclick: function () {
            if (confirm("Diesen Eintrag löschen?")) mutateItem({ action: "delete", id: item.id });
          }
        }));
        list.appendChild(el("div", { class: rowCls }, nodes));
      });
    });
  }

  function describeEventRow(item) {
    var start = global.ZuhauseRestInfo.helpers.parseEventStart(item.detail);
    var when = item.detail || "";
    if (start) {
      var dt = new Date(start.date + "T12:00:00");
      when = dt.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" }) +
        (start.allDay ? " · ganztägig" : " · " + start.time + " Uhr");
    }
    return item.text + " · " + when + (item.location ? " · " + item.location : "") + (item.done ? " · abgesagt" : "");
  }

  function mutateItem(payload, onDone) {
    if (payload.kind && state.snapshot && payload.text.trim()) {
      payload.request_id = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (n) {
        return ("0" + n.toString(16)).slice(-2);
      }).join("");
    }
    API.request("/api/items", payload, function (err) {
      if (err && err.offline && payload.request_id) {
        try {
          localStorage.setItem(pendingPrefix + payload.request_id, JSON.stringify(payload));
        } catch (e) {
          return API.toast("Nicht gespeichert", "Lokaler Speicher ist nicht verfügbar.");
        }
        if (onDone) onDone();
        renderItems(state.snapshot.items || []);
        API.toast("Auf diesem Gerät gespeichert", "Übertragung beim nächsten Abgleich.");
        return;
      }
      if (err) API.toast("Nicht gespeichert", err.message);
      else {
        if (onDone) onDone();
        loadDashboard(true);
      }
    });
  }

  function renderSettings(snap) {
    var loc = snap.settings.location;
    var pr = snap.settings.prayer;
    var app = snap.settings.appearance;

    $("settingsLocCurrent").textContent =
      "Aktueller Standort: " + loc.name + (loc.country ? ", " + loc.country : "") +
      " (" + Number(loc.latitude).toFixed(2) + ", " + Number(loc.longitude).toFixed(2) + ")";

    var mSel = $("selPrayerMethod");
    if (!mSel.options.length && snap.meta && snap.meta.prayer_methods) {
      Object.keys(snap.meta.prayer_methods).forEach(function (k) {
        mSel.appendChild(el("option", { value: k, text: snap.meta.prayer_methods[k] }));
      });
    }
    mSel.value = String(pr.method || "3");

    var sSel = $("selPrayerSchool");
    if (!sSel.options.length && snap.meta && snap.meta.prayer_schools) {
      Object.keys(snap.meta.prayer_schools).forEach(function (k) {
        sSel.appendChild(el("option", { value: k, text: snap.meta.prayer_schools[k] }));
      });
    }
    sSel.value = String(pr.school || "0");
    $("inpPrayerLead").value = String(pr.lead_minutes !== undefined ? pr.lead_minutes : 10);
    $("chkPrayerNotif").checked = Boolean(pr.notifications);
    $("chkPrayerSound").checked = Boolean(pr.sound);

    $("selTheme").value = app.theme || "dark";
    $("selAmbientMode").value = app.ambient_auto ? "auto" : (app.ambient_override || "day");
    $("inpDimLevel").value = String(app.dim_level || 0);
    $("dimValueLabel").textContent = (app.dim_level || 0) + " %";
    $("inpRestTimeout").value = String(app.rest_timeout_minutes || 5);
    if ($("chkLanOnly")) {
      $("chkLanOnly").checked = !(snap.settings.network && snap.settings.network.lan_only === false);
    }
    var restPrefs = snap.settings.rest_screen || {};
    Array.prototype.forEach.call(document.querySelectorAll("[data-rest-pref]"), function (box) {
      box.checked = restPrefs[box.getAttribute("data-rest-pref")] !== false;
    });

    var hidden = app.hidden_widgets || [];
    var wt = $("widgetToggles");
    wt.textContent = "";
    Object.keys(WIDGET_LABELS).forEach(function (wKey) {
      var isHidden = hidden.indexOf(wKey) >= 0;
      wt.appendChild(el("button", {
        type: "button",
        class: isHidden ? "btn-ghost btn-sm" : "btn-intel btn-sm",
        text: (isHidden ? "○ " : "✓ ") + WIDGET_LABELS[wKey],
        onclick: function () {
          var nextHidden = hidden.slice();
          var idx = nextHidden.indexOf(wKey);
          if (idx >= 0) nextHidden.splice(idx, 1);
          else nextHidden.push(wKey);
          saveSettings({ appearance: { hidden_widgets: nextHidden } });
        }
      }));
    });
  }

  function applyWidgetVisibility(appearance) {
    var hidden = (appearance && appearance.hidden_widgets) || [];
    Array.prototype.forEach.call(document.querySelectorAll("#cockpitGrid [data-widget]"), function (card) {
      var key = card.getAttribute("data-widget");
      card.style.display = hidden.indexOf(key) >= 0 ? "none" : "";
    });
  }

  function saveSettings(patch, toastMsg) {
    API.request("/api/settings", patch, function (err) {
      if (err) {
        API.toast("Fehler beim Speichern", err.message);
        return;
      }
      if (toastMsg) API.toast("Gespeichert", toastMsg);
      loadDashboard(true);
    });
  }

  function detectLocation() {
    if (!navigator.geolocation) {
      API.toast("Standort nicht unterstützt", "Bitte wähle deinen Ort manuell unter „Einrichten“.");
      switchTab("settings");
      return;
    }
    API.toast("Standortabfrage …", "Bitte Standortfreigabe im Browser bestätigen.");
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        var lat = Math.round(pos.coords.latitude * 100) / 100;
        var lon = Math.round(pos.coords.longitude * 100) / 100;
        var tz = (Intl && Intl.DateTimeFormat && Intl.DateTimeFormat().resolvedOptions().timeZone) || "Europe/Berlin";
        saveSettings({
          location: {
            name: "Aktueller Standort",
            country: "",
            latitude: lat,
            longitude: lon,
            timezone: tz,
            source: "geolocation",
            configured: true
          }
        }, "Standort automatisch aktualisiert (" + lat + ", " + lon + ").");
      },
      function () {
        API.toast("Standortfreigabe nicht verfügbar", "Im lokalen HTTP-Netz bitte deinen Ort einfach manuell suchen.");
        switchTab("settings");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    );
  }

  function searchCity() {
    var q = $("citySearchInput").value.trim();
    var box = $("citySearchResults");
    box.textContent = "";
    if (q.length < 2) {
      box.appendChild(el("div", { class: "soft", text: "Bitte mindestens 2 Zeichen eingeben." }));
      return;
    }
    API.request("/api/location/search?q=" + encodeURIComponent(q), null, function (err, data) {
      if (err) {
        box.appendChild(el("div", { class: "soft", text: err.message }));
        return;
      }
      var res = (data && data.results) || [];
      if (!res.length) {
        box.appendChild(el("div", { class: "soft", text: "Kein passender Ort gefunden." }));
        return;
      }
      res.forEach(function (city) {
        var subtitle = [city.admin1, city.country].filter(Boolean).join(", ");
        box.appendChild(el("div", { class: "item-row" }, [
          el("div", { class: "grow" }, [
            el("strong", { text: city.name }),
            el("div", { class: "soft", text: subtitle + " · " + city.timezone })
          ]),
          el("button", {
            class: "btn-primary btn-sm",
            text: "Übernehmen",
            onclick: function () {
              saveSettings({
                location: {
                  name: city.name,
                  country: city.country,
                  latitude: city.latitude,
                  longitude: city.longitude,
                  timezone: city.timezone,
                  source: "manual",
                  configured: true
                }
              }, "Standort auf " + city.name + " aktualisiert.");
              box.textContent = "";
            }
          })
        ]));
      });
    });
  }

  function loadMedia() {
    API.request("/api/media", null, function (err, files) {
      var list = $("mediaList");
      list.textContent = "";
      if (err) {
        list.appendChild(el("span", { class: "soft", text: "Medienablage nicht erreichbar." }));
        return;
      }
      if (!files || !files.length) {
        list.appendChild(el("span", { class: "soft", text: "Noch leer. Lege eigene Dateien im Ordner media/ ab." }));
        return;
      }
      files.forEach(function (name) {
        var url = "/media/" + encodeURIComponent(name);
        list.appendChild(el("a", {
          class: "btn btn-sm",
          href: url,
          text: name,
          onclick: function (ev) {
            var ext = name.split(".").pop().toLowerCase();
            var tag = /mp3|m4a/.test(ext) ? "audio" : /mp4|webm/.test(ext) ? "video" : /jpg|jpeg|png|webp/.test(ext) ? "img" : "";
            if (!tag) return;
            ev.preventDefault();
            var player = $("mediaPlayer");
            player.textContent = "";
            var mediaEl = document.createElement(tag);
            mediaEl.src = url;
            if (tag !== "img") mediaEl.controls = true;
            mediaEl.alt = name;
            mediaEl.style.maxWidth = "100%";
            mediaEl.style.marginTop = "12px";
            mediaEl.style.borderRadius = "14px";
            player.appendChild(mediaEl);
          }
        }));
      });
    });
  }

  function tick() {
    var d = new Date();
    var hhmm = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
    $("heroClock").textContent = hhmm;
    $("restClock").textContent = hhmm;
    $("heroDate").textContent = d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    $("heroGreeting").textContent = d.getHours() < 11 ? "Guten Morgen, zuhause." : d.getHours() < 18 ? "Schön, dass du da bist." : "Willkommen im Feierabend.";
    $("restDate").textContent = d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });

    global.ZuhauseRestInfo.update(d.getTime());
    global.ZuhauseFinishUI.tick(d.getTime());
    global.ZuhauseWasteUI.tick(d);

    if (state.timerEnd) {
      var s = Math.max(0, Math.ceil((state.timerEnd - Date.now()) / 1000));
      $("timer").textContent = Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
      if (s === 0) {
        state.timerEnd = 0;
        $("timer").textContent = "Geschafft!";
        API.toast("Fokuszeit beendet", "Gut gemacht!");
      }
    }

    var restTimeoutMin = (state.snapshot && state.snapshot.settings.appearance.rest_timeout_minutes) || 5;
    var residentWatching = global.ZuhauseResidents && global.ZuhauseResidents.isWatching();
    if (!residentWatching &&
        Date.now() - state.lastTouch > restTimeoutMin * 60000 && !global.ZuhauseAmbient.isRestVisible()) {
      global.ZuhauseAmbient.enterRestMode();
    }
  }

  function bindEvents() {
    Array.prototype.forEach.call(document.querySelectorAll("#mainNav .nav-btn"), function (btn) {
      btn.onclick = function () { switchTab(btn.getAttribute("data-tab")); };
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-jump]"), function (btn) {
      btn.onclick = function () { switchTab(btn.getAttribute("data-jump")); };
    });
    Array.prototype.forEach.call(document.querySelectorAll("form[data-kind]"), function (form) {
      form.onsubmit = function (ev) {
        ev.preventDefault();
        var kind = form.getAttribute("data-kind");
        var payload = { kind: kind, text: form.elements.text.value };
        if (kind === "event") {
          // Date only = all-day appointment; date + time = timed appointment.
          var time = form.elements.time.value;
          payload.detail = form.elements.date.value + (time ? "T" + time : "");
          payload.location = form.elements.location.value;
        } else {
          payload.detail = form.elements.detail ? form.elements.detail.value : "";
        }
        mutateItem(payload, function () { form.reset(); });
      };
    });

    // Spacedesk buttons
    $("btnSpacedeskSidebar").onclick = global.ZuhauseSpacedesk.launchViewer;
    $("btnSpacedeskTop").onclick = global.ZuhauseSpacedesk.launchViewer;
    $("btnSpacedeskLaunch").onclick = global.ZuhauseSpacedesk.launchViewer;
    $("btnOpenSpacedeskModal").onclick = function () { global.ZuhauseSpacedesk.openConfigModal(false); };
    $("btnSettingsSpacedesk").onclick = function () { global.ZuhauseSpacedesk.openConfigModal(false); };

    // Theme & Fullscreen & Rest
    $("btnThemeToggle").onclick = function () {
      var next = document.body.getAttribute("data-theme") === "dark" ? "light" : "dark";
      saveSettings({ appearance: { theme: next } });
    };
    $("btnFullscreen").onclick = function () {
      var docEl = document.documentElement;
      var fn = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
      if (fn) fn.call(docEl);
    };
    $("btnRestTop").onclick = global.ZuhauseAmbient.enterRestMode;
    $("btnRestSidebar").onclick = global.ZuhauseAmbient.enterRestMode;
    $("rest").onclick = function () {
      state.lastTouch = Date.now();
      global.ZuhauseAmbient.exitRestMode();
    };

    // Modals & Feature actions
    $("btnRefreshAll").onclick = function () { loadDashboard(false); API.toast("Aktualisiere …", "Daten werden neu geladen."); };
    $("btnAddSensor").onclick = function () { global.ZuhauseClimate.openSensorModal(function () { loadDashboard(true); }); };
    $("btnNewRoutine").onclick = function () { global.ZuhauseRoutines.openRoutineModal(null, function () { loadDashboard(true); }); };
    $("btnNewMemory").onclick = function () { global.ZuhauseMemory.openMemoryModal(null, function () { loadDashboard(true); }); };

    // Focus timer
    $("btnTimer15").onclick = function () { state.timerEnd = Date.now() + 15 * 60000; };
    $("btnTimer25").onclick = function () { state.timerEnd = Date.now() + 25 * 60000; };
    $("btnTimerReset").onclick = function () { state.timerEnd = 0; $("timer").textContent = "15:00"; };

    // Settings
    $("btnGeoDetect").onclick = detectLocation;
    $("btnCitySearch").onclick = searchCity;
    $("citySearchInput").onkeydown = function (ev) { if (ev.key === "Enter") { ev.preventDefault(); searchCity(); } };

    $("btnSavePrayerSettings").onclick = function () {
      if ($("chkPrayerNotif").checked && "Notification" in global && Notification.permission === "default") {
        try { Notification.requestPermission(); } catch (e) {}
      }
      saveSettings({
        prayer: {
          method: $("selPrayerMethod").value,
          school: $("selPrayerSchool").value,
          lead_minutes: parseInt($("inpPrayerLead").value, 10) || 10,
          notifications: $("chkPrayerNotif").checked,
          sound: $("chkPrayerSound").checked
        }
      }, "Gebetszeiten-Einstellungen aktualisiert.");
    };

    $("inpDimLevel").oninput = function () {
      $("dimValueLabel").textContent = this.value + " %";
      global.ZuhauseAmbient.setDimLevel(this.value);
    };

    $("btnSaveAppearance").onclick = function () {
      var modeVal = $("selAmbientMode").value;
      saveSettings({
        appearance: {
          theme: $("selTheme").value,
          ambient_auto: modeVal === "auto",
          ambient_override: modeVal,
          dim_level: parseInt($("inpDimLevel").value, 10) || 0,
          rest_timeout_minutes: parseInt($("inpRestTimeout").value, 10) || 5
        }
      }, "Darstellung & Ambient-Modus gespeichert.");
    };

    $("btnExportBackup").onclick = function () {
      API.request("/api/backup", null, function (err, data) {
        if (err) { API.toast("Export fehlgeschlagen", err.message); return; }
        var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "zuhause-sicherung-" + new Date().toISOString().slice(0, 10) + ".json";
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
      });
    };

    $("btnWakeLock").onclick = global.ZuhauseAmbient.requestWakeLock;

    function openQrPairingModal() {
      API.request("/api/pairing/qr", null, function (err, data) {
        if (err || !data) {
          API.toast("QR-Code nicht verfügbar", err ? err.message : "");
          return;
        }
        var qrWrap = el("div", {
          style: "display:flex;justify-content:center;padding:14px;background:#fff;border-radius:18px;width:fit-content;margin:0 auto"
        });
        var img = el("img", {
          src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(data.svg),
          alt: "WLAN QR-Code für Zuhause.",
          style: "width:220px;height:220px;display:block"
        });
        qrWrap.appendChild(img);

        var urlBox = el("div", {
          class: "soft",
          style: "word-break:break-all;text-align:center;font-family:monospace;font-size:12px",
          text: data.url
        });

        var actions = el("div", { class: "chip-row", style: "justify-content:center" }, [
          el("button", {
            class: "btn-primary btn-sm",
            text: "🔗 Link kopieren",
            onclick: function () {
              if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(data.url).then(function () {
                  API.toast("WLAN-Link kopiert", data.url);
                });
              }
            }
          })
        ]);

        API.openModal("Handy & Tablet per QR-Code verbinden", [
          el("p", { class: "muted", style: "margin:0;text-align:center", text: "Halte die Kamera deines Handys oder Tablets im selben WLAN auf diesen QR-Code und gib danach einmal den Zugangsschlüssel ein." }),
          qrWrap,
          urlBox,
          data.local_url ? el("div", { class: "soft", style: "text-align:center", text: "Kurzname im WLAN: " + data.local_url }) : null,
          actions
        ]);
      });
    }

    if ($("btnShowQrTop")) $("btnShowQrTop").onclick = openQrPairingModal;
    if ($("btnShowQrSettings")) $("btnShowQrSettings").onclick = openQrPairingModal;

    if ($("chkLanOnly")) {
      $("chkLanOnly").onchange = function () {
        saveSettings(
          { network: { lan_only: this.checked } },
          this.checked ? "Heimnetz-Schutz aktiv (nur gleiches WLAN/LAN)." : "Externer Tunnel-Zugriff erlaubt."
        );
      };
    }

    Array.prototype.forEach.call(document.querySelectorAll("[data-rest-pref]"), function (box) {
      box.onchange = function () {
        var patch = {};
        patch[box.getAttribute("data-rest-pref")] = box.checked;
        saveSettings({ rest_screen: patch }, "Ruhebildschirm aktualisiert.");
      };
    });

    $("btnCopySyncLink").onclick = function () {
      var shareUrl = window.location.origin + "/";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl).then(function () {
          API.toast("Zugangslink kopiert", "Auf Handy, Tablet oder PC im Browser öffnen.");
        }).catch(function () { prompt("Zugangslink kopieren:", shareUrl); });
      } else {
        prompt("Zugangslink kopieren:", shareUrl);
      }
    };

    $("btnInstallApp").onclick = function () {
      if (!state.installPrompt) return;
      state.installPrompt.prompt();
      state.installPrompt.userChoice.then(function () {
        state.installPrompt = null;
        $("btnInstallApp").style.display = "none";
      });
    };

    window.addEventListener("beforeinstallprompt", function (ev) {
      ev.preventDefault();
      state.installPrompt = ev;
      $("btnInstallApp").style.display = "";
    });

    // Touch & online/offline recovery
    ["click", "touchstart", "keydown"].forEach(function (evt) {
      document.addEventListener(evt, function () { state.lastTouch = Date.now(); }, { passive: true });
    });
    window.addEventListener("online", function () {
      API.toast("Netzwerk verbunden", "Aktualisiere Daten …");
      connectLiveSync();
      loadDashboard(false);
    });
    window.addEventListener("offline", function () {
      setConnectionStatus(false, "Offline – Zwischengespeicherte Daten", "warn");
    });
    window.addEventListener("resize", global.ZuhauseAmbient.moveRestClock);
  }

  function updateSyncBadge(clients, live) {
    var elSync = $("syncText");
    if (!elSync) return;
    if (!live) {
      elSync.textContent = "Sync pausiert";
      return;
    }
    var n = Math.max(1, Number(clients) || 1);
    elSync.textContent = n === 1 ? "Live-Sync · 1 Gerät" : ("Live-Sync · " + n + " Geräte");
  }

  function connectLiveSync() {
    if (!("EventSource" in global)) return;
    if (state.sse) {
      try { state.sse.close(); } catch (e) {}
    }
    var deviceType = /Android|iPhone|iPad/i.test(navigator.userAgent || "") ? "Mobil" : "PC";
    var url = "/api/events?device=" + encodeURIComponent(deviceType);
    var es = new EventSource(url);
    state.sse = es;

    es.addEventListener("connected", function (ev) {
      try {
        var d = JSON.parse(ev.data || "{}");
        if (d.instance_id && state.instanceId && d.instance_id !== state.instanceId) {
          window.location.reload();
          return;
        }
        if (d.instance_id) state.instanceId = d.instance_id;
        updateSyncBadge(d.clients, true);
        if (global.ZuhauseResidents) global.ZuhauseResidents.refresh();
      } catch (e) {}
    });

    es.addEventListener("presence", function (ev) {
      try {
        var d = JSON.parse(ev.data || "{}");
        updateSyncBadge(d.clients, true);
      } catch (e) {}
    });

    es.addEventListener("sync", function (ev) {
      try {
        var d = JSON.parse(ev.data || "{}");
        updateSyncBadge(d.clients, true);
        if (d.scope === "residents" && global.ZuhauseResidents) {
          global.ZuhauseResidents.refresh();
          return;
        }
        if (d.origin && d.origin === API.deviceId) return;
        loadDashboard(true);
      } catch (e) {
        loadDashboard(true);
      }
    });

    es.onerror = function () {
      updateSyncBadge(1, false);
    };
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    }
  }

  // Boot
  global.ZuhauseAmbient.initStars();
  bindEvents();
  global.ZuhauseFinishUI.init();
  tick();
  loadDashboard(false);
  loadMedia();
  connectLiveSync();
  registerServiceWorker();

  setInterval(tick, 1000);
  setInterval(function () { loadDashboard(true); }, 60000);
  setInterval(global.ZuhauseAmbient.showRestNote, 20000);
  setInterval(global.ZuhauseAmbient.moveRestClock, 60000);
})(window);
