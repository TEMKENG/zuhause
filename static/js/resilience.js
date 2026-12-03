/* Resilienz-Zwilling: explicit hypothetical household dependency graph, local only. */
(function (root) {
  "use strict";
  var KEY = "zuhause.resilience.v1", MAX_NODES = 50;
  function defaults() {
    return { version: 1, failed: [], nodes: [
      { id: "power", label: "Stromversorgung", dependsOn: [], plan: "Eigene Vorsorge und zuständige Kontaktstelle hier notieren." },
      { id: "water", label: "Wasserversorgung", dependsOn: [], plan: "Eigene Trinkwasservorsorge und lokale Hinweise prüfen." },
      { id: "internet", label: "Internetanschluss", dependsOn: [], plan: "Offline benötigte Informationen vorher lokal sichern." },
      { id: "router", label: "WLAN-Router", dependsOn: ["power", "internet"], plan: "Alternative Verbindung nur einplanen, wenn sie tatsächlich verfügbar ist." },
      { id: "fridge", label: "Kühlschrank", dependsOn: ["power"], plan: "Für Lebensmittel die Hinweise zuständiger Stellen beachten." },
      { id: "cooking", label: "Elektrisches Kochen", dependsOn: ["power", "water"], plan: "Geeignete eigene Alternative für Mahlzeiten notieren. Keine improvisierten Brennstellen in Innenräumen." },
      { id: "work", label: "Online-Arbeiten", dependsOn: ["router"], plan: "Offline-Arbeit oder einen erreichbaren anderen Arbeitsplatz vorbereiten." },
      { id: "dashboard", label: "Zuhause. am Heimserver", dependsOn: ["power"], plan: "Der Heimserver benötigt Strom. Die installierte App-Shell kann lokal verfügbare Inhalte weiterhin zeigen; Live-Daten fehlen." }
    ] };
  }
  function fail(message) { throw new Error(message); }
  function validate(value) {
    if (!value || value.version !== 1 || !Array.isArray(value.nodes) || !Array.isArray(value.failed)) fail("Unbekanntes Format. Erwartet wird ein Resilienz-Zwilling der Version 1.");
    if (value.nodes.length > MAX_NODES) fail("Höchstens 50 Einträge sind möglich.");
    var ids = new Set(), nodes = value.nodes.map(function (n) {
      if (!n || typeof n.id !== "string" || !/^[a-z][a-z0-9_-]{0,39}$/.test(n.id) || ids.has(n.id)) fail("Kennungen müssen eindeutig sein und mit einem Kleinbuchstaben beginnen.");
      ids.add(n.id);
      if (typeof n.label !== "string" || !n.label.trim() || n.label.length > 80) fail("Jeder Eintrag braucht einen Namen mit höchstens 80 Zeichen.");
      if (typeof n.plan !== "string" || n.plan.length > 1200) fail("Maßnahmen dürfen höchstens 1200 Zeichen enthalten.");
      if (!Array.isArray(n.dependsOn) || n.dependsOn.length > 20 || new Set(n.dependsOn).size !== n.dependsOn.length) fail("Höchstens 20 unterschiedliche Voraussetzungen je Eintrag.");
      if (!n.dependsOn.every(function (d) { return typeof d === "string"; })) fail("Ungültige Voraussetzung.");
      return { id: n.id, label: n.label.trim(), dependsOn: n.dependsOn.slice(), plan: n.plan.trim() };
    });
    var byId = new Map(nodes.map(function (n) { return [n.id, n]; }));
    nodes.forEach(function (n) { n.dependsOn.forEach(function (d) { if (!ids.has(d)) fail("Eine Voraussetzung wurde nicht gefunden: " + d); }); });
    var visiting = new Set(), visited = new Set();
    function visit(id) {
      if (visiting.has(id)) fail("Kreisabhängigkeit: Ein Eintrag darf nicht von sich selbst abhängen, auch nicht über Umwege.");
      if (visited.has(id)) return;
      visiting.add(id); byId.get(id).dependsOn.forEach(visit); visiting.delete(id); visited.add(id);
    }
    nodes.forEach(function (n) { visit(n.id); });
    if (value.failed.length > MAX_NODES || new Set(value.failed).size !== value.failed.length || !value.failed.every(function (id) { return ids.has(id); })) fail("Das Szenario enthält unbekannte oder doppelte Ausfälle.");
    return { version: 1, nodes: nodes, failed: value.failed.slice() };
  }
  function evaluate(state, failed) {
    var nodes = new Map(state.nodes.map(function (n) { return [n.id,n]; }));
    var unavailable = new Set(failed), result = new Map();
    function walk(id) {
      if (result.has(id)) return result.get(id);
      var n = nodes.get(id), sources = new Set(), paths = [];
      n.dependsOn.forEach(function (d) {
        var r = walk(d);
        r.sources.forEach(function (s) { sources.add(s); });
        // One path per direct cause bounds output even for very dense DAGs.
        r.paths.forEach(function (p) { if (!paths.some(function (q) { return q[q.length-1] === p[p.length-1]; })) paths.push([id].concat(p)); });
      });
      var direct = unavailable.has(id);
      if (direct) { sources.add(id); paths.unshift([id]); }
      var entry = { id: id, status: direct ? "direct" : (sources.size ? "blocked" : "ok"), sources: Array.from(sources), paths: paths };
      result.set(id,entry); return entry;
    }
    state.nodes.forEach(function (n) { walk(n.id); });
    return result;
  }
  function analyze(value) {
    var state = validate(value), result = evaluate(state,state.failed);
    var recovery = state.failed.map(function (id) {
      var after = evaluate(state, state.failed.filter(function (f) { return f !== id; }));
      var recovered = state.nodes.filter(function (n) { return result.get(n.id).status === "blocked" && after.get(n.id).status === "ok"; }).map(function (n) { return n.id; });
      return { id: id, recovered: recovered, count: recovered.length };
    }).sort(function (a,b) { return b.count-a.count || state.failed.indexOf(a.id)-state.failed.indexOf(b.id); });
    return { entries: state.nodes.map(function (n) { return result.get(n.id); }), recovery: recovery,
      direct: state.failed.length, blocked: state.nodes.filter(function (n) { return result.get(n.id).status === "blocked"; }).length };
  }
  function upsert(value, node) {
    var state = validate(value), index = state.nodes.findIndex(function (n) { return n.id === node.id; });
    if (index < 0) state.nodes.push(node); else state.nodes[index] = node;
    return validate(state);
  }
  function remove(value, id) {
    var state = validate(value);
    var dependents = state.nodes.filter(function (n) { return n.dependsOn.indexOf(id) >= 0; });
    if (dependents.length) fail("Zuerst die Voraussetzung bei diesen Einträgen entfernen: " + dependents.map(function (n) { return n.label; }).join(", "));
    state.nodes = state.nodes.filter(function (n) { return n.id !== id; });
    state.failed = state.failed.filter(function (n) { return n !== id; });
    return state;
  }
  function load(storage) {
    try {
      var raw = storage.getItem(KEY);
      return { state: raw ? validate(JSON.parse(raw)) : defaults(), warning: "" };
    } catch (_) {
      return { state: defaults(), warning: "Lokale Daten sind nicht lesbar oder ungültig. Es werden Beispiele gezeigt; die gespeicherte Kopie wird erst bei einer Änderung ersetzt." };
    }
  }
  function save(storage, value) {
    var state = validate(value);
    try { storage.setItem(KEY, JSON.stringify(state)); return ""; }
    catch (_) { return "Speichern auf diesem Gerät nicht möglich. Änderungen gelten nur bis zum Neuladen. Bitte JSON-Sicherung nutzen."; }
  }
  var api = { KEY: KEY, defaults: defaults, validate: validate, analyze: analyze, upsert: upsert, remove: remove, load: load, save: save };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ZuhauseResilience = api;
})(typeof window !== "undefined" ? window : globalThis);
