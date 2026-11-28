/* Zuhause. — Zweitbildschirm (spacedesk) integration
 * Uses only official spacedesk interfaces:
 * - Android Viewer package ph.spacedesk.beta (intent://)
 * - Official HTML5 Viewer http://viewer.spacedesk.net/
 * - Live TCP port 28252 status probe via /api/spacedesk/status
 */
(function (global) {
  "use strict";

  var reconnectTimer = null;
  var latestStatus = null;

  function isAndroid() {
    return /Android/i.test(navigator.userAgent || "");
  }

  function render(status) {
    latestStatus = status;
    var API = global.ZuhauseAPI;
    var $ = API.$;
    if (!status) return;

    var dot = $("sdDot");
    var topText = $("sdTopText");
    var cardStatus = $("sdCardStatus");
    var cardHost = $("sdCardHost");
    var cardHint = $("sdCardHint");

    if (status.reachable) {
      dot.className = "dot";
      topText.textContent = "PC bereit (" + status.effective_host + ")";
      cardStatus.textContent = "● Verbunden / PC erreichbar" + (status.latency_ms ? " (" + status.latency_ms + " ms)" : "");
      cardHost.textContent = "Gekoppelter PC: " + (status.host || status.effective_host) + ":" + status.port;
      cardHint.textContent = status.auto_reconnect
        ? "Automatische Wiederverbindung ist aktiv. Ein Klick startet den spacedesk Viewer."
        : "Ein Klick startet den spacedesk Viewer.";
      stopReconnectLoop();
    } else {
      dot.className = status.state === "unconfigured" ? "dot warn" : "dot err";
      topText.textContent = status.state === "unconfigured" ? "PC nicht gekoppelt" : "PC nicht erreichbar";
      cardStatus.textContent = status.state === "unconfigured" ? "Noch nicht eingerichtet" : "Verbindung unterbrochen / nicht erreichbar";
      cardHost.textContent = status.host ? ("Ziel: " + status.host + ":" + status.port) : "Bitte einmalig PC-Adresse speichern.";
      cardHint.textContent = status.message;
      if (status.host && status.auto_reconnect) {
        startReconnectLoop();
      }
    }
  }

  function checkStatus(cb) {
    global.ZuhauseAPI.request("/api/spacedesk/status", null, function (err, data) {
      if (!err && data) render(data);
      if (cb) cb(err, data);
    });
  }

  function startReconnectLoop() {
    if (reconnectTimer) return;
    reconnectTimer = setInterval(function () {
      checkStatus();
    }, 15000);
  }

  function stopReconnectLoop() {
    if (reconnectTimer) {
      clearInterval(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function launchViewer() {
    var API = global.ZuhauseAPI;
    if (!latestStatus) {
      checkStatus(function () { openConfigModal(); });
      return;
    }

    if (!latestStatus.reachable) {
      API.toast("spacedesk nicht erreichbar", latestStatus.message);
      openConfigModal(true);
      return;
    }

    var mode = latestStatus.mode || "android_app";
    if (mode === "android_app" && isAndroid()) {
      API.toast("Starte spacedesk Viewer …", "Ziel-PC: " + latestStatus.effective_host);
      window.location.href = latestStatus.launch.android_intent;
    } else if (mode === "html5_viewer" || !isAndroid()) {
      API.toast("Öffne spacedesk HTML5 Viewer", "PC-Adresse: " + latestStatus.effective_host);
      window.open(latestStatus.launch.html5_viewer_url, "_blank", "noopener");
    }
  }

  function openConfigModal(showError) {
    var API = global.ZuhauseAPI;
    var el = API.el;
    var st = latestStatus || {
      host: "",
      port: 28252,
      mode: "android_app",
      auto_reconnect: true,
      detected_local_ips: [],
      setup_steps: [],
      launch: { html5_viewer_url: "http://viewer.spacedesk.net/", play_store_url: "https://play.google.com/store/apps/details?id=ph.spacedesk.beta" }
    };

    var hostInput = el("input", { value: st.host || (st.detected_local_ips[0] || ""), placeholder: "z. B. 192.168.178.42" });
    var portInput = el("input", { type: "number", value: String(st.port || 28252), min: "1", max: "65535" });
    var modeSelect = el("select", {}, [
      el("option", { value: "android_app", text: "spacedesk Android Viewer App (empfohlen für Tablet)" }),
      el("option", { value: "html5_viewer", text: "spacedesk HTML5 Viewer im Browser" })
    ]);
    modeSelect.value = st.mode || "android_app";

    var autoChk = el("input", { type: "checkbox", style: "width:22px;height:22px" });
    autoChk.checked = st.auto_reconnect !== false;

    var ipPills = el("div", { class: "chip-row" });
    (st.detected_local_ips || []).forEach(function (ip) {
      ipPills.appendChild(el("button", {
        type: "button",
        class: "btn-ghost btn-sm",
        text: "Übernehmen: " + ip,
        onclick: function () { hostInput.value = ip; }
      }));
    });

    var statusBanner = el("div", { class: "climate-status" + (st.reachable ? "" : " caution") }, [
      el("strong", { text: st.reachable ? "spacedesk-Dienst erreichbar" : "spacedesk-Dienst aktuell nicht erreichbar" }),
      el("div", { class: "soft", text: st.message || "" })
    ]);

    var stepsList = el("div", { class: "item-list" });
    (st.setup_steps || []).forEach(function (step) {
      stepsList.appendChild(el("div", { class: "soft", text: step }));
    });

    var form = el("form", {
      style: "display:flex;flex-direction:column;gap:12px",
      onsubmit: function (ev) {
        ev.preventDefault();
        API.request("/api/spacedesk/config", {
          host: hostInput.value.trim(),
          port: parseInt(portInput.value, 10) || 28252,
          mode: modeSelect.value,
          auto_reconnect: autoChk.checked
        }, function (err, res) {
          if (err) {
            API.toast("Fehler beim Speichern", err.message);
            return;
          }
          render(res.spacedesk);
          API.toast("Zweitbildschirm gespeichert", res.spacedesk.message);
          API.closeModal();
        });
      }
    }, [
      statusBanner,
      el("div", { class: "form-grid" }, [
        el("div", { class: "field" }, [el("label", { text: "PC IP-Adresse oder Hostname" }), hostInput]),
        el("div", { class: "field" }, [el("label", { text: "spacedesk Port (Standard: 28252)" }), portInput])
      ]),
      (st.detected_local_ips && st.detected_local_ips.length) ? ipPills : null,
      el("div", { class: "field" }, [el("label", { text: "Startmodus auf dem Tablet" }), modeSelect]),
      el("div", { class: "switch-row" }, [el("span", { text: "Automatische Wiederverbindung bei Verbindungsabbruch" }), autoChk]),
      el("div", { class: "chip-row" }, [
        el("button", { type: "submit", class: "btn-primary", text: "Speichern & prüfen" }),
        el("button", { type: "button", class: "btn-intel", text: "Jetzt testen", onclick: function () { checkStatus(function () { openConfigModal(); }); } }),
        el("a", { class: "btn btn-ghost", href: st.launch.play_store_url, target: "_blank", rel: "noopener", text: "Play Store" }),
        el("a", { class: "btn btn-ghost", href: st.launch.html5_viewer_url, target: "_blank", rel: "noopener", text: "HTML5 Viewer" })
      ]),
      el("div", { style: "margin-top:6px" }, [
        el("strong", { text: "Einrichtungshinweise (offizielle Schnittstellen)" }),
        stepsList
      ])
    ]);

    API.openModal(showError ? "Zweitbildschirm – Einrichtung & Hilfe" : "Zweitbildschirm (spacedesk) koppeln", form);
  }

  global.ZuhauseSpacedesk = {
    render: render,
    checkStatus: checkStatus,
    launchViewer: launchViewer,
    openConfigModal: openConfigModal
  };
})(window);
