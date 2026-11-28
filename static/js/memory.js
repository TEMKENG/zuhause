/* Zuhause. — Feature 5: Digital Home Memory */
(function (global) {
  "use strict";

  var CATEGORIES = [
    "Filter & Luft",
    "Geräte & Wartung",
    "Haushalt",
    "Ablaufdaten",
    "Vorräte & Einkauf"
  ];

  function statusLabel(m) {
    if (m.status === "overdue") return "Überfällig (" + Math.abs(m.days_until) + " T.)";
    if (m.status === "due_today") return "Heute fällig";
    if (m.status === "due_soon") return "In " + m.days_until + " Tagen";
    if (m.days_until !== null && m.days_until !== undefined) return "In " + m.days_until + " Tagen";
    return "Dokumentiert";
  }

  function render(memories, onReload) {
    var API = global.ZuhauseAPI;
    var $ = API.$;
    var el = API.el;

    var list = memories || [];
    var urgent = list.filter(function (m) {
      return m.status === "overdue" || m.status === "due_today" || m.status === "due_soon";
    });
    $("navUrgentMemory").textContent = String(urgent.length);

    // Cockpit preview (top 4)
    var cockpitBox = $("cockpitMemoryList");
    cockpitBox.textContent = "";
    if (!list.length) {
      cockpitBox.appendChild(el("div", { class: "soft", text: "Noch keine Wartungen oder Intervalle hinterlegt. Lege z. B. Filterwechsel oder Entkalkung im Tab „Home Memory“ an." }));
    } else {
      list.slice(0, 4).forEach(function (m) {
        cockpitBox.appendChild(el("div", { class: "item-row" }, [
          el("div", { class: "grow" }, [
            el("strong", { text: m.title }),
            el("div", { class: "soft", text: m.category + (m.last_done_at ? " · Zuletzt: " + m.last_done_at : "") })
          ]),
          el("span", { class: "status-tag tag-" + m.status, text: statusLabel(m) }),
          el("button", {
            class: "btn-intel btn-sm",
            text: "✓ Erledigt",
            onclick: function () { completeItem(m, onReload); }
          })
        ]));
      });
    }

    // Full Memory tab
    var fullBox = $("memoryList");
    fullBox.textContent = "";
    if (!list.length) {
      fullBox.appendChild(el("div", { class: "soft", text: "Dein Digital Home Memory ist noch leer. Füge wiederkehrende Aufgaben wie Filterwechsel, Waschmaschinenreinigung oder Ablaufdaten hinzu." }));
      return;
    }

    list.forEach(function (m) {
      var details = [m.category];
      if (m.interval_days) details.push("Alle " + m.interval_days + " Tage");
      if (m.next_due_at) details.push("Nächster Termin: " + m.next_due_at);
      if (m.expiry_date) details.push("Ablaufdatum: " + m.expiry_date);
      if (m.last_done_at) details.push("Zuletzt erledigt: " + m.last_done_at);

      var histWrap = el("div", { class: "soft", style: "margin-top:6px" });
      if (m.history && m.history.length) {
        var recent = m.history.slice(0, 3).map(function (h) {
          return h.completed_at.slice(0, 10) + (h.note ? " (" + h.note + ")" : "");
        });
        histWrap.textContent = "Historie: " + recent.join(" · ");
      } else {
        histWrap.textContent = "Noch kein Eintrag in der Erledigungs-Historie.";
      }

      fullBox.appendChild(el("div", { class: "item-row", style: "align-items:flex-start" }, [
        el("div", { class: "grow" }, [
          el("div", { style: "display:flex;align-items:center;gap:8px;flex-wrap:wrap" }, [
            el("strong", { text: m.title }),
            el("span", { class: "status-tag tag-" + m.status, text: statusLabel(m) })
          ]),
          el("div", { class: "soft", text: details.join(" · ") }),
          m.notes ? el("div", { class: "muted", style: "font-size:14px;margin-top:4px", text: m.notes }) : null,
          histWrap
        ]),
        el("div", { style: "display:flex;gap:6px;flex-wrap:wrap" }, [
          el("button", {
            class: "btn-intel btn-sm",
            text: "✓ Erledigt",
            onclick: function () { completeItem(m, onReload); }
          }),
          el("button", {
            class: "btn-ghost btn-sm",
            text: "Bearbeiten",
            onclick: function () { openMemoryModal(m, onReload); }
          }),
          el("button", {
            class: "btn-ghost btn-sm btn-danger",
            text: "×",
            "aria-label": "Eintrag löschen",
            onclick: function () {
              if (!confirm("„" + m.title + "“ aus Home Memory entfernen?")) return;
              API.request("/api/memories", { action: "delete", id: m.id }, function (err) {
                if (err) API.toast("Fehler", err.message);
                else if (onReload) onReload();
              });
            }
          })
        ])
      ]));
    });
  }

  function completeItem(m, onReload) {
    var API = global.ZuhauseAPI;
    var note = prompt("Optional: Kurze Notiz zur Erledigung von „" + m.title + "“ (z. B. Filtertyp):", "");
    if (note === null) return;
    API.request("/api/memories", { action: "complete", id: m.id, note: note }, function (err) {
      if (err) {
        API.toast("Fehler", err.message);
        return;
      }
      API.toast("Erledigt & dokumentiert", m.title + " wurde in der Historie gespeichert.");
      if (onReload) onReload();
    });
  }

  function openMemoryModal(existing, onSaved) {
    var API = global.ZuhauseAPI;
    var el = API.el;
    var m = existing || { title: "", category: "Filter & Luft", interval_days: 90, expiry_date: "", notes: "" };

    var titleIn = el("input", { value: m.title || "", placeholder: "z. B. Luftreiniger-Filter wechseln", required: "required" });
    var catSel = el("select");
    CATEGORIES.forEach(function (c) { catSel.appendChild(el("option", { value: c, text: c })); });
    catSel.value = m.category || "Haushalt";

    var intervalIn = el("input", { type: "number", min: "1", max: "3650", value: m.interval_days || "", placeholder: "z. B. 90" });
    var nextIn = el("input", { type: "date", value: (m.next_due_at || "").slice(0, 10) });
    var expIn = el("input", { type: "date", value: (m.expiry_date || "").slice(0, 10) });
    var notesIn = el("textarea", { rows: "3", placeholder: "Modellnummer, Hinweise oder Einkaufsquelle …" });
    notesIn.value = m.notes || "";

    var form = el("form", {
      style: "display:flex;flex-direction:column;gap:12px",
      onsubmit: function (ev) {
        ev.preventDefault();
        var payload = {
          action: "save",
          title: titleIn.value.trim(),
          category: catSel.value,
          interval_days: intervalIn.value ? parseInt(intervalIn.value, 10) : null,
          next_due_at: nextIn.value || null,
          expiry_date: expIn.value || null,
          notes: notesIn.value.trim()
        };
        if (m.id) payload.id = m.id;
        API.request("/api/memories", payload, function (err) {
          if (err) {
            API.toast("Fehler", err.message);
            return;
          }
          API.closeModal();
          API.toast("Home Memory gespeichert", payload.title);
          if (onSaved) onSaved();
        });
      }
    }, [
      el("div", { class: "form-grid" }, [
        el("div", { class: "field" }, [el("label", { text: "Aufgabe / Wartung" }), titleIn]),
        el("div", { class: "field" }, [el("label", { text: "Kategorie" }), catSel]),
        el("div", { class: "field" }, [el("label", { text: "Intervall in Tagen (optional)" }), intervalIn]),
        el("div", { class: "field" }, [el("label", { text: "Nächster Fälligkeitstermin" }), nextIn]),
        el("div", { class: "field" }, [el("label", { text: "Ablaufdatum (optional)" }), expIn])
      ]),
      el("div", { class: "field" }, [el("label", { text: "Notizen / Dokumentation" }), notesIn]),
      el("button", { type: "submit", class: "btn-primary", text: "Speichern" })
    ]);

    API.openModal(m.id ? "Home Memory bearbeiten" : "Neuer Home-Memory-Eintrag", form);
  }

  global.ZuhauseMemory = {
    render: render,
    openMemoryModal: openMemoryModal
  };
})(window);
