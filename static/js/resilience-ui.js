/* Accessible, device-local UI for the hypothetical Resilienz-Zwilling. */
(function (root) {
  "use strict";
  var M = root.ZuhauseResilience, API = root.ZuhauseAPI;
  if (!M || !API) return;
  var el = API.el;
  var storage;
  try { storage = root.localStorage; } catch (_) { storage = null; }
  var loaded = M.load(storage), state = loaded.state;
  var $ = API.$, editingId = null, initialized = false;
  function message(text) { $("resilienceMessage").textContent = text; }
  function commit(candidate, successMessage) {
    state = M.validate(candidate);
    var warning = M.save(storage, state);
    message(warning || successMessage || "");
    render();
  }
  function label(id) {
    var found = state.nodes.find(function (n) { return n.id === id; });
    return found ? found.label : id;
  }
  function render() {
    var analysis = M.analyze(state), list = $("resilienceList"), levers = $("resilienceRecovery");
    $("resilienceSummary").textContent = state.failed.length ? analysis.direct + " direkt ausgefallen · " + analysis.blocked + " indirekt betroffen (im Modell)" : "Keine Ausfälle ausgewählt. Markiere für eine Probe, was fehlen würde.";
    list.textContent = ""; levers.textContent = "";
    if (!state.nodes.length) list.appendChild(el("p", { text: "Noch keine Einträge. Lege eine Versorgung, ein Gerät oder eine Tätigkeit an.", class: "soft" }));
    analysis.entries.forEach(function (entry) {
      var node = state.nodes.find(function (n) { return n.id === entry.id; });
      var box = el("input", { type: "checkbox", "aria-label": node.label + " im Szenario direkt ausfallen lassen" });
      box.checked = state.failed.indexOf(node.id) >= 0;
      box.onchange = function () {
        var next = M.validate(state);
        next.failed = next.failed.filter(function (id) { return id !== node.id; });
        if (box.checked) next.failed.push(node.id);
        commit(next);
        // Re-render replaces checkboxes: restore the keyboard user's focus.
        var replacement = document.getElementById("resilience-fail-" + node.id);
        if (replacement) replacement.focus();
      };
      box.id = "resilience-fail-" + node.id;
      var status = entry.status === "direct" ? "Direkt ausgefallen" : entry.status === "blocked" ? "Indirekt betroffen" : "Im Modell verfügbar";
      var reasons = entry.paths.filter(function (path) { return path.length > 1; }).map(function (path) { return path.map(label).join(" → "); });
      var row = el("article", { class: "resilience-node resilience-" + entry.status }, [
        el("div", { class: "resilience-node-head" }, [
          el("label", { class: "resilience-toggle" }, [box, el("strong", { text: node.label })]),
          el("button", { type: "button", class: "btn-ghost btn-sm", text: "Bearbeiten", "aria-label": node.label + " bearbeiten", onclick: function () { edit(node.id); } })
        ]),
        el("div", { class: "resilience-status", text: status }),
        el("p", { class: "soft", text: "Benötigt: " + (node.dependsOn.map(label).join(", ") || "keine modellierte Voraussetzung") })
      ]);
      if (reasons.length) row.appendChild(el("p", { class: "resilience-path", text: "Ursachenpfade: " + reasons.join("; ") }));
      if (node.plan) row.appendChild(el("p", { class: "resilience-plan", text: "Eigene Vorsorge / Notiz: " + node.plan }));
      list.appendChild(row);
    });
    if (analysis.recovery.length) {
      levers.appendChild(el("h3", { text: "Was würde eine einzelne Behebung ändern?" }));
      levers.appendChild(el("p", { class: "soft", text: "Rechenvergleich, keine Handlungs- oder Sicherheitspriorität. Eine Behebung wird nur angenommen; betätige keine gefährlichen Anlagen." }));
      analysis.recovery.forEach(function (r) {
        levers.appendChild(el("p", { text: label(r.id) + ": " + r.count + " indirekte Blockade(n) würden entfallen" + (r.count ? " – " + r.recovered.map(label).join(", ") : ". Weitere direkte Ausfälle oder Voraussetzungen können bestehen bleiben.") }));
      });
    }
  }
  function dependencies(selected, exclude) {
    var container = $("resilienceDependencies"); container.textContent = "";
    state.nodes.forEach(function (n) {
      if (n.id === exclude) return;
      var box = el("input", { type: "checkbox", value: n.id });
      box.checked = selected.indexOf(n.id) >= 0;
      container.appendChild(el("label", { class: "resilience-toggle" }, [box, el("span", { text: n.label })]));
    });
    if (!container.childNodes.length) container.appendChild(el("p", { class: "soft", text: "Noch keine anderen Einträge verfügbar." }));
  }
  function edit(id) {
    editingId = id || null;
    var node = state.nodes.find(function (n) { return n.id === id; });
    $("resilienceEditor").hidden = false;
    $("resilienceEditTitle").textContent = node ? "Eintrag bearbeiten" : "Eintrag hinzufügen";
    $("resilienceLabel").value = node ? node.label : "";
    $("resiliencePlan").value = node ? node.plan : "";
    $("resilienceDelete").hidden = !node;
    $("resilienceEditError").textContent = "";
    dependencies(node ? node.dependsOn : [], id);
    if (typeof $("resilienceEditor").scrollIntoView === "function") {
      $("resilienceEditor").scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    $("resilienceLabel").focus();
  }
  function closeEditor() { $("resilienceEditor").hidden = true; editingId = null; $("resilienceAdd").focus(); }
  function init() {
    if (initialized || !$("resilienceList")) return;
    initialized = true;
    message(loaded.warning); render();
    $("resilienceAdd").onclick = function () { edit(null); };
    $("resilienceCancel").onclick = closeEditor;
    $("resilienceReset").onclick = function () {
      var hadFailed = state.failed.length > 0;
      var next = M.validate(state);
      next.failed = [];
      commit(next, hadFailed ? "Ausfallprobe zurückgesetzt." : "");
    };
    if ($("resilienceRestoreDefaults")) {
      $("resilienceRestoreDefaults").onclick = function () {
        if (!root.confirm("Lokales Modell und eigene Notizen auf die Beispielkonfiguration zurücksetzen?")) return;
        commit(M.defaults(), "Beispielkonfiguration wiederhergestellt.");
        $("resilienceEditor").hidden = true;
        editingId = null;
      };
    }
    $("resilienceForm").onsubmit = function (event) {
      event.preventDefault();
      var deps = Array.prototype.filter.call($("resilienceDependencies").querySelectorAll("input"), function (b) { return b.checked; }).map(function (b) { return b.value; });
      var id = editingId;
      if (!id) { var i = 1; while (state.nodes.some(function (n) { return n.id === "entry-" + i; })) i++; id = "entry-" + i; }
      try {
        commit(M.upsert(state, { id: id, label: $("resilienceLabel").value, plan: $("resiliencePlan").value, dependsOn: deps }));
        closeEditor();
      } catch (e) { $("resilienceEditError").textContent = e.message; }
    };
    $("resilienceDelete").onclick = function () {
      if (!editingId || !root.confirm("Diesen Eintrag und seine Notiz löschen?")) return;
      try { commit(M.remove(state, editingId)); closeEditor(); }
      catch (e) { $("resilienceEditError").textContent = e.message; }
    };
    $("resilienceExport").onclick = function () {
      $("resilienceJson").value = JSON.stringify(state, null, 2);
      $("resilienceTransfer").open = true;
      message("JSON-Sicherung bereit. Text kopieren und an einem sicheren Ort speichern; Notizen können persönliche Informationen enthalten.");
      $("resilienceJson").focus(); $("resilienceJson").select();
    };
    $("resilienceImport").onclick = function () {
      try {
        var text = $("resilienceJson").value;
        if (text.length > 150000) throw new Error("Die Sicherung ist zu groß (maximal 150.000 Zeichen).");
        var candidate = M.validate(JSON.parse(text));
        if (!root.confirm("Lokales Modell und aktuelle Ausfallprobe durch diese Sicherung ersetzen?")) return;
        commit(candidate, "Sicherung übernommen (" + candidate.nodes.length + " Einträge).");
        $("resilienceEditor").hidden = true; editingId = null;
      } catch (e) { message("Import nicht übernommen: " + e.message); }
    };
  }
  root.ZuhauseResilienceUI = { init: init };
  init();
})(window);
