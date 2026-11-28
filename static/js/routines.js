/* Zuhause. — Feature 3: Intelligent Home Routines */
(function (global) {
  "use strict";

  var TRIGGER_LABELS = {
    time: "Zeitfenster",
    prayer_before: "Vor Gebetszeit",
    sunset: "Sonnenuntergang",
    sunrise: "Sonnenaufgang",
    weather_rain: "Regenwahrscheinlichkeit",
    weather_temp: "Außentemperatur"
  };

  var ACTION_LABELS = {
    show_briefing: "Tagesbriefing hervorheben",
    notify: "Hinweis einblenden",
    ambient_mode: "Ambient-Modus wechseln",
    theme_dark: "Dunkelmodus aktivieren",
    dim_screen: "Display dimmen"
  };

  function describeTrigger(r) {
    var cfg = r.trigger_config || {};
    if (r.trigger_type === "time") return "Zeitfenster " + (cfg.start || "07:00") + "–" + (cfg.end || "09:00");
    if (r.trigger_type === "prayer_before") return (cfg.minutes || 10) + " Min. vor jedem Gebet";
    if (r.trigger_type === "sunset") return "Ab Sonnenuntergang";
    if (r.trigger_type === "sunrise") return "Bei Sonnenaufgang";
    if (r.trigger_type === "weather_rain") return "Regen ≥ " + (cfg.threshold_percent || 60) + " % (" + (cfg.horizon_hours || 3) + " Std.)";
    if (r.trigger_type === "weather_temp") return "Temperatur " + (cfg.operator === "lte" ? "≤ " : "≥ ") + (cfg.value_c || 28) + " °C";
    return r.trigger_type;
  }

  function render(routines, activeRoutines, onReload) {
    var API = global.ZuhauseAPI;
    var $ = API.$;
    var el = API.el;

    var activeIds = {};
    (activeRoutines || []).forEach(function (a) { activeIds[a.id] = a; });
    $("navActiveRoutines").textContent = String((activeRoutines || []).length);

    var list = $("routineList");
    list.textContent = "";
    if (!routines || !routines.length) {
      list.appendChild(el("div", { class: "soft", text: "Noch keine Routinen angelegt." }));
      return;
    }

    routines.forEach(function (r) {
      var activeMatch = activeIds[r.id];
      var badge = activeMatch
        ? el("span", { class: "status-tag tag-ok", text: "Aktiv: " + activeMatch.reason })
        : el("span", { class: "status-tag", style: "background:var(--surface);color:var(--text-soft)", text: r.enabled ? "Bereit" : "Pausiert" });

      list.appendChild(el("div", { class: "item-row" }, [
        el("div", { class: "grow" }, [
          el("div", { style: "display:flex;align-items:center;gap:8px;flex-wrap:wrap" }, [
            el("strong", { text: r.name }),
            badge
          ]),
          el("div", { class: "soft", text: describeTrigger(r) + " → " + (ACTION_LABELS[r.action_type] || r.action_type) }),
          r.description ? el("div", { class: "soft", text: r.description }) : null
        ]),
        el("button", {
          class: r.enabled ? "btn-intel btn-sm" : "btn-ghost btn-sm",
          text: r.enabled ? "Aktiv" : "Aus",
          onclick: function () {
            API.request("/api/routines", { action: "toggle", id: r.id }, function (err) {
              if (err) API.toast("Fehler", err.message);
              else if (onReload) onReload();
            });
          }
        }),
        el("button", {
          class: "btn-ghost btn-sm",
          text: "Bearbeiten",
          onclick: function () { openRoutineModal(r, onReload); }
        }),
        el("button", {
          class: "btn-ghost btn-sm btn-danger",
          text: "×",
          "aria-label": "Routine löschen",
          onclick: function () {
            if (!confirm("Routine „" + r.name + "“ löschen?")) return;
            API.request("/api/routines", { action: "delete", id: r.id }, function (err) {
              if (err) API.toast("Fehler", err.message);
              else if (onReload) onReload();
            });
          }
        })
      ]));
    });
  }

  function openRoutineModal(existing, onSaved) {
    var API = global.ZuhauseAPI;
    var el = API.el;
    var r = existing || {
      name: "",
      description: "",
      trigger_type: "time",
      trigger_config: { start: "07:00", end: "09:00" },
      action_type: "notify",
      action_config: { message: "" },
      enabled: true
    };

    var nameIn = el("input", { value: r.name || "", placeholder: "z. B. Abend-Erinnerung", required: "required" });
    var descIn = el("input", { value: r.description || "", placeholder: "Kurze Beschreibung (optional)" });

    var trigSel = el("select");
    Object.keys(TRIGGER_LABELS).forEach(function (k) {
      trigSel.appendChild(el("option", { value: k, text: TRIGGER_LABELS[k] }));
    });
    trigSel.value = r.trigger_type || "time";

    var actSel = el("select");
    Object.keys(ACTION_LABELS).forEach(function (k) {
      actSel.appendChild(el("option", { value: k, text: ACTION_LABELS[k] }));
    });
    actSel.value = r.action_type || "notify";

    var startIn = el("input", { type: "time", value: (r.trigger_config && r.trigger_config.start) || "07:00" });
    var endIn = el("input", { type: "time", value: (r.trigger_config && r.trigger_config.end) || "09:00" });
    var numIn = el("input", {
      type: "number",
      value: String((r.trigger_config && (r.trigger_config.minutes || r.trigger_config.threshold_percent || r.trigger_config.value_c)) || 10)
    });
    var msgIn = el("input", { value: (r.action_config && r.action_config.message) || "", placeholder: "Hinweistext (optional)" });
    var modeSel = el("select", {}, [
      el("option", { value: "morning", text: "Morgen-Modus" }),
      el("option", { value: "evening", text: "Abend-Modus" }),
      el("option", { value: "night", text: "Nacht-Ambient" })
    ]);
    modeSel.value = (r.action_config && r.action_config.mode) || "evening";

    var form = el("form", {
      style: "display:flex;flex-direction:column;gap:12px",
      onsubmit: function (ev) {
        ev.preventDefault();
        var tCfg = {};
        if (trigSel.value === "time") {
          tCfg = { start: startIn.value || "07:00", end: endIn.value || "09:00" };
        } else if (trigSel.value === "prayer_before") {
          tCfg = { minutes: parseInt(numIn.value, 10) || 10 };
        } else if (trigSel.value === "weather_rain") {
          tCfg = { threshold_percent: parseInt(numIn.value, 10) || 60, horizon_hours: 3 };
        } else if (trigSel.value === "weather_temp") {
          tCfg = { operator: "gte", value_c: parseFloat(numIn.value) || 28 };
        }
        var aCfg = {};
        if (actSel.value === "ambient_mode") aCfg = { mode: modeSel.value };
        if (msgIn.value.trim()) aCfg.message = msgIn.value.trim();

        var payload = {
          action: "save",
          name: nameIn.value.trim(),
          description: descIn.value.trim(),
          trigger_type: trigSel.value,
          trigger_config: tCfg,
          action_type: actSel.value,
          action_config: aCfg,
          enabled: r.enabled !== false
        };
        if (r.id) payload.id = r.id;

        API.request("/api/routines", payload, function (err) {
          if (err) {
            API.toast("Fehler beim Speichern", err.message);
            return;
          }
          API.closeModal();
          API.toast("Routine gespeichert", payload.name);
          if (onSaved) onSaved();
        });
      }
    }, [
      el("div", { class: "form-grid" }, [
        el("div", { class: "field" }, [el("label", { text: "Name der Routine" }), nameIn]),
        el("div", { class: "field" }, [el("label", { text: "Beschreibung" }), descIn]),
        el("div", { class: "field" }, [el("label", { text: "Auslöser (Trigger)" }), trigSel]),
        el("div", { class: "field" }, [el("label", { text: "Aktion" }), actSel]),
        el("div", { class: "field" }, [el("label", { text: "Startzeit (bei Zeitfenster)" }), startIn]),
        el("div", { class: "field" }, [el("label", { text: "Endzeit (bei Zeitfenster)" }), endIn]),
        el("div", { class: "field" }, [el("label", { text: "Schwellenwert (Min. / % / °C)" }), numIn]),
        el("div", { class: "field" }, [el("label", { text: "Ziel-Modus (bei Ambient-Wechsel)" }), modeSel])
      ]),
      el("div", { class: "field" }, [el("label", { text: "Eigener Hinweistext (optional)" }), msgIn]),
      el("button", { type: "submit", class: "btn-primary", text: "Routine speichern" })
    ]);

    API.openModal(r.id ? "Routine bearbeiten" : "Neue Home-Routine", form);
  }

  global.ZuhauseRoutines = {
    render: render,
    openRoutineModal: openRoutineModal
  };
})(window);
