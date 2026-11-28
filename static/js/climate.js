/* Zuhause. — Feature 2: Smart Climate & Ventilation Assistant */
(function (global) {
  "use strict";

  function render(climate, onReload) {
    var API = global.ZuhauseAPI;
    var $ = API.$;
    var el = API.el;
    if (!climate) return;

    var statusCls = "climate-status" + (climate.status === "caution" ? " caution" : climate.status === "recommended" ? " recommended" : "");

    // Cockpit summary card
    $("climateCockpitBox").className = statusCls;
    $("climateCockpitHeadline").textContent = climate.headline || "–";
    $("climateCockpitText").textContent = climate.recommendation || "";

    var cMetrics = $("climateCockpitMetrics");
    cMetrics.textContent = "";
    if (climate.outdoor) {
      cMetrics.appendChild(metricBox("Außen", climate.outdoor.temperature_c !== null ? Math.round(climate.outdoor.temperature_c) + " °C" : "–"));
      cMetrics.appendChild(metricBox("Außenfeuchte", climate.outdoor.humidity_pct !== null ? Math.round(climate.outdoor.humidity_pct) + " %" : "–"));
    }
    if (climate.best_window) {
      cMetrics.appendChild(metricBox("Bestes Fenster", climate.best_window.time + " Uhr"));
    }

    // Detail tab
    $("climateDetailBox").className = statusCls;
    $("climateDetailHeadline").textContent = climate.headline || "–";
    $("climateDetailRec").textContent = climate.recommendation || "";

    var alertBox = $("climateAlerts");
    alertBox.textContent = "";
    (climate.alerts || []).forEach(function (msg) {
      alertBox.appendChild(el("div", { class: "banner warn" }, [
        el("span", { text: "⚠ " + msg })
      ]));
    });

    var dMetrics = $("climateDetailMetrics");
    dMetrics.textContent = "";
    if (climate.outdoor) {
      dMetrics.appendChild(metricBox("Außentemperatur", climate.outdoor.temperature_c !== null ? climate.outdoor.temperature_c + " °C" : "–"));
      dMetrics.appendChild(metricBox("Rel. Außenfeuchte", climate.outdoor.humidity_pct !== null ? climate.outdoor.humidity_pct + " %" : "–"));
      dMetrics.appendChild(metricBox("Abs. Außenfeuchte", climate.outdoor.absolute_humidity_g_m3 !== null ? climate.outdoor.absolute_humidity_g_m3 + " g/m³" : "–"));
      dMetrics.appendChild(metricBox("Taupunkt außen", climate.outdoor.dew_point_c !== null ? climate.outdoor.dew_point_c + " °C" : "–"));
    }

    // Sensors list (real sensors only)
    var sList = $("sensorList");
    sList.textContent = "";
    var sensors = climate.indoor_sensors || [];
    if (!sensors.length) {
      sList.appendChild(el("div", { class: "soft", text: "Noch kein Raum-Sensor verbunden. Es werden keine Innenwerte simuliert." }));
    } else {
      sensors.forEach(function (s) {
        var meta = [];
        if (s.temperature_c !== null && s.temperature_c !== undefined) meta.push(s.temperature_c + " °C");
        if (s.humidity_pct !== null && s.humidity_pct !== undefined) meta.push(s.humidity_pct + " % rF");
        if (s.absolute_humidity_g_m3 !== undefined) meta.push(s.absolute_humidity_g_m3 + " g/m³");
        var freshness = s.fresh ? "aktuell" : "veraltet (> 6 Std.)";
        sList.appendChild(el("div", { class: "item-row" }, [
          el("div", { class: "grow" }, [
            el("strong", { text: s.room + " · " + s.name }),
            el("div", { class: "soft", text: meta.join(" · ") + " (" + freshness + ", Quelle: " + s.source + ")" })
          ]),
          el("button", {
            class: "btn-ghost btn-sm btn-danger",
            text: "Entfernen",
            onclick: function () {
              API.request("/api/sensors", { action: "delete", id: s.id }, function (err) {
                if (err) API.toast("Fehler", err.message);
                else if (onReload) onReload();
              });
            }
          })
        ]));
      });
    }
  }

  function metricBox(label, value) {
    var el = global.ZuhauseAPI.el;
    return el("div", { class: "metric-box" }, [
      el("small", { text: label }),
      el("strong", { text: value })
    ]);
  }

  function openSensorModal(onSaved) {
    var API = global.ZuhauseAPI;
    var el = API.el;
    var roomIn = el("input", { placeholder: "z. B. Wohnzimmer", value: "Wohnzimmer", required: "required" });
    var nameIn = el("input", { placeholder: "z. B. Hygrometer Wand", required: "required" });
    var tempIn = el("input", { type: "number", step: "0.1", placeholder: "z. B. 21.5" });
    var humIn = el("input", { type: "number", step: "1", min: "0", max: "100", placeholder: "z. B. 58" });

    var form = el("form", {
      style: "display:flex;flex-direction:column;gap:12px",
      onsubmit: function (ev) {
        ev.preventDefault();
        API.request("/api/sensors/reading", {
          room: roomIn.value.trim(),
          name: nameIn.value.trim(),
          temperature_c: tempIn.value !== "" ? parseFloat(tempIn.value) : null,
          humidity_pct: humIn.value !== "" ? parseFloat(humIn.value) : null,
          source: "manual"
        }, function (err) {
          if (err) {
            API.toast("Ungültiger Messwert", err.message);
            return;
          }
          API.closeModal();
          API.toast("Sensorwert gespeichert", "Raumklima-Analyse wird aktualisiert.");
          if (onSaved) onSaved();
        });
      }
    }, [
      el("div", { class: "form-grid" }, [
        el("div", { class: "field" }, [el("label", { text: "Raum" }), roomIn]),
        el("div", { class: "field" }, [el("label", { text: "Sensorname" }), nameIn]),
        el("div", { class: "field" }, [el("label", { text: "Raumtemperatur (°C)" }), tempIn]),
        el("div", { class: "field" }, [el("label", { text: "Luftfeuchtigkeit (%)" }), humIn])
      ]),
      el("button", { type: "submit", class: "btn-primary", text: "Messwert übernehmen" })
    ]);

    API.openModal("Echten Raum-Sensor / Messwert erfassen", form);
  }

  global.ZuhauseClimate = {
    render: render,
    openSensorModal: openSensorModal
  };
})(window);
