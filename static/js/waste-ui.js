(function (global) {
  "use strict";
  var api = global.ZuhauseAPI, model = global.ZuhauseWaste, $ = api.$, el = api.el;
  var calendar, cities, weather, reload, offline, busy, initialized, city, streets = [], draft;
  var lastMinute, nextTry = 0, lastAlert = "", prefsDirty = false, agendaKey;
  var setup = global.ZuhauseWasteSetup, shifts = new Map(), feedKey = "zuhause.waste.feed.v1";
  var fileVersion = 0;
  function show(id, text) {
    $(id).textContent = text;
    $(id).hidden = !text;
  }
  function status(text) { show("wasteStatus", text); }
  function request(body, success) {
    if (busy) return;
    if (offline) return status("Offline. Zum Speichern oder Abrufen bitte mit dem Heimserver verbinden.");
    busy = true;
    $("wasteControls").disabled = true;
    status("Kalender wird geprüft …");
    api.request("/api/waste", body, function (err, result) {
      busy = false;
      $("wasteControls").disabled = false;
      if (err) {
        status(err.message);
        if (err.status === 409) { cancel(); reload(); }
        return;
      }
      status("");
      success(result);
    });
  }

  function save(body, message, subscription) {
    if (body.revision === undefined) body.revision = calendar.revision;
    request(body, function (data) {
      if (["replace", "clear", "unsubscribe"].includes(body.action)) {
        try {
          if (subscription) localStorage.setItem(feedKey, JSON.stringify(subscription));
          else localStorage.removeItem(feedKey);
        } catch (e) { message = "Termine gespeichert. Abo konnte in diesem Browser nicht gespeichert werden."; }
        $("wasteUrl").value = "";
        shifts.clear();
        $("wasteShifts").hidden = true;
        cancel();
        $("wasteManage").open = body.action === "clear";
      }
      if (body.action === "settings" || body.action === "clear") prefsDirty = false;
      calendar = data.waste;
      display(new Date());
      status(message);
      reload();
    });
  }

  function cancel() {
    fileVersion++;
    draft = null;
    $("wastePreview").hidden = true;
    $("wasteFile").value = "";
    $("wasteKinds").textContent = "";
    $("wasteCorrections").textContent = "";
    $("wasteCheckDates").open = false;
  }

  function detect() {
    cancel();
    streets = [];
    $("wasteChoice").hidden = true;
    $("wasteStreet").value = "";
    $("wasteStreetList").textContent = "";
    var query = $("wasteTown").value.trim();
    city = model.detect(query, cities);
    shifts.clear();
    $("wasteShifts").hidden = true;
    $("wasteGuide").hidden = !!city;
    setup.guide(query);
    $("wasteAddress").hidden = !city;
    var zip = /^[0-9]{5}$/.test(query);
    $("wasteLookup").textContent = city ? "Straßen laden" : zip ? "PLZ online suchen" : "Anbieter suchen";
    if (setup.calendar(query)) {
      show("wasteProvider", setup.calendar(query)[0] + " · Kalender für deine Adresse abrufen.");
      $("wasteLookup").textContent = "Zur Anleitung";
      return;
    }
    if (setup.isHamburg(query)) {
      show("wasteProvider", "Hamburg · Die Stadtreinigung bietet eine Adressabfrage mit Berechtigungsbestätigung.");
      $("wasteLookup").textContent = "Zur Anleitung";
      return;
    }
    show("wasteProvider", city ? cities[city][0] + " · " +
      (city === "87" ? "Ingolstädter Kommunalbetriebe" : "Landkreis Eichstätt") +
      " · Direktabruf verfügbar" : zip ?
      "Die Suche sendet die PLZ an Zippopotam.us und den ermittelten Ort an Wikipedia. Alternativ Ortsnamen eingeben." : query ?
      "Die Suche prüft MyMüll und fragt mit dem Ortsnamen die Website über Wikipedia und Wikidata ab." :
      "Für den Direktabruf Ort oder PLZ eingeben. Der Dateiimport funktioniert ohne Ortsangabe.");
  }

  function findProvider() {
    detect();
    if (city) return loadStreets();
    var name = $("wasteTown").value.trim();
    if (setup.isHamburg(name) || setup.calendar(name)) return $("wasteLinks").querySelector("a").focus();
    if (!name || (/^\d+$/.test(name) && name.length !== 5)) return status("Bitte Ortsname oder fünfstellige PLZ eingeben.");
    request({ action: "directory", name: name }, function (result) {
      if (result.town && (setup.isHamburg(result.town) || setup.calendar(result.town))) {
        $("wasteTown").value = result.town;
        detect();
        return;
      }
      setup.guide(result.town || name, result.website);
      show("wasteProvider", result.matches.length ? "Abfuhrkalender bei MyMüll gefunden. " :
        result.website ? "Website gefunden. Suche dort nach Abfallkalender oder Abfuhrterminen." :
        "Kein eindeutiger Treffer. Prüfe den Ortsnamen oder importiere eine Kalenderdatei.");
      result.matches.forEach(function (match) {
        $("wasteProvider").appendChild(el("a", { href: "https://www.mymuell.de/app/" + encodeURIComponent(match.slug),
          rel: "noopener noreferrer", target: "_blank", text: match.name + " öffnen" }));
      });
    });
  }

  function loadStreets() {
    request({ action: "streets", city: city }, function (data) {
      streets = data.streets;
      var list = $("wasteStreetList");
      list.textContent = "";
      streets.forEach(function (s) { list.appendChild(el("option", { value: s[0] })); });
      $("wasteChoice").hidden = false;
      selectStreet();
      $("wasteStreet").focus();
    });
  }

  function selectStreet() {
    cancel();
    var input = $("wasteStreet").value.trim().toLowerCase();
    var matches = streets.filter(function (s) { return s[0].toLowerCase() === input; });
    var select = $("wasteNumber");
    select.textContent = "";
    select.appendChild(el("option", { value: "", text: "Bitte wählen" }));
    matches.forEach(function (s) {
      s[1].forEach(function (n) {
        select.appendChild(el("option", { value: n[1], text: n[0] || "Gebiet " + n[1] }));
      });
    });
    if (select.options.length === 2) select.selectedIndex = 1;
    $("wasteFetch").disabled = !select.value;
  }

  function preview(events, source, kind, url, note) {
    cancel();
    var today = model.local(new Date()).day;
    var future = events.filter(function (e) { return e[0] >= today; });
    if (!future.length) throw Error("Der Kalender enthält keine kommenden Abholungen.");
    var labels = Array.from(new Set(events.map(function (e) { return e[1]; })));
    if (labels.length > 64) throw Error("Mehr als 64 Abfallarten. Bitte die Datei prüfen.");
    draft = { events: events, source: source, revision: calendar.revision, kind: kind || "ics", url: url };
    var canKeep = !source && !url && draft.kind === "ics" && !calendar.city && !calendar.feedId &&
      (!calendar.kind || calendar.kind === "ics") && calendar.events.some(function (pair) {
      return pair[0] >= today && pair[0].slice(0, 4) < events[0][0].slice(0, 4);
    });
    $("wasteKeepLabel").hidden = !canKeep;
    $("wasteKeep").checked = canKeep;
    $("wasteReplaceHint").textContent = canKeep ?
      "Ab dem ersten importierten Jahr werden Termine und Häkchen im ganzen Haushalt ersetzt." :
      "Übernehmen ersetzt den gemeinsamen Kalender samt Häkchen auf allen Geräten. Prüfe vorher die Abfallarten.";
    $("wastePreviewText").textContent = future.length + " Abholungen ab heute · " +
      future[0][0] + " bis " + future[future.length - 1][0] +
      (source || url ? " · Automatischer Abruf täglich bei geöffneter App" : " · Nur ausgewählte Termine und Bezeichnungen werden gespeichert.") +
      (note ? " " + note : "");
    var box = $("wasteKinds");
    box.textContent = "";
    labels.forEach(function (kind) {
      var first = future.find(function (e) { return e[1] === kind; });
      var info = first ? first[0] : "nur vergangene Termine";
      if (source) box.appendChild(el("p", { text: kind + " · " + info }));
      else {
        var check = el("input", { type: "checkbox", "aria-label": kind + " übernehmen" });
        check.checked = true;
        box.appendChild(el("div", { class: "chip-row" }, [check,
          el("input", { value: kind, maxlength: 64, "aria-label": "Bezeichnung für " + kind }),
          el("span", { text: info })]));
      }
    });
    var edit = !source && !url;
    $("wasteCheckDates").hidden = !edit;
    if (edit) {
      var corrections = $("wasteCorrections");
      events.forEach(function (pair, i) {
        if (pair[0] < today) return;
        var date = el("input", { type: "date", value: pair[0], min: "2000-01-01", max: "2099-12-31",
          "aria-label": pair[1] + " am " + pair[0] });
        var omit = el("input", { type: "checkbox", "aria-label": pair[1] + " am " + pair[0] + " auslassen" });
        corrections.appendChild(el("div", { class: "chip-row" }, [
          el("span", { text: pair[1] }), date, el("label", {}, [omit, " Auslassen"])]));
        draft.edits = draft.edits || new Map();
        draft.edits.set(i, { date: date, omit: omit });
      });
      $("wasteCheckDates").open = kind === "pdf" || kind === "manual";
    }
    $("wastePreview").hidden = false;
    status("");
    $("wasteReview").focus();
  }

  async function importFile() {
    var file = $("wasteFile").files[0];
    cancel();
    var version = fileVersion;
    if (!file) return;
    shifts.clear();
    $("wasteShifts").hidden = true;
    try {
      if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
        status("PDF wird auf diesem Gerät gelesen …");
        var result = await setup.pdf(file);
        if (version !== fileVersion) return;
        if (result.shifts.size) {
          shifts = result.shifts;
          show("wasteShifts", shifts.size + " Terminverschiebungen erkannt. Trage unten den regulären Rhythmus ein. Die Vorschau berücksichtigt die Verschiebungen einmalig. ");
          $("wasteShifts").appendChild(el("button", { type: "button", text: "Verschiebungen entfernen", onclick: function () {
            shifts.clear();
            $("wasteShifts").hidden = true;
            cancel();
          } }));
          $("wasteManual").open = true;
          status("Die PDF enthält Ersatztermine. Ein regulärer Abfuhrplan ist dafür erforderlich.");
          $("wasteRules").querySelector("input").focus();
          return;
        }
        if (!result.events.length) throw Error("Keine eindeutigen Abholungen erkannt. Bitte ICS verwenden oder Termine selbst eintragen.");
        preview(result.events, null, "pdf", null, "Bitte alle Daten mit der PDF vergleichen. " +
          result.skipped + " uneindeutige Datumsangaben oder Zeilen ausgelassen.");
        return;
      }
      if (file.size > 2000000) throw Error("ICS-Datei zu groß (maximal 2 MB).");
      var bytes = await file.arrayBuffer();
      if (version !== fileVersion) return;
      var text;
      try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
      catch (err) { text = new TextDecoder("windows-1252").decode(bytes); }
      preview(model.parseICS(text), null);
    } catch (e) {
      if (version === fileVersion) status(e.message + " Prüfe die Datei oder trage Termine manuell ein.");
    }
  }

  function applyDraft() {
    if (!draft) return;
    var body = { action: "replace", revision: draft.revision };
    if (draft.source) {
      body.city = draft.source.city;
      body.area = draft.source.area;
    } else {
      body.keepEarlier = $("wasteKeep").checked;
      var names = new Map(), i = 0;
      var kinds = Array.from(new Set(draft.events.map(function (e) { return e[1]; })));
      Array.prototype.forEach.call($("wasteKinds").children, function (row) {
        var fields = row.querySelectorAll("input");
        if (fields[0].checked) names.set(kinds[i], fields[1].value.trim());
        i++;
      });
      body.kind = draft.kind;
      body.events = [];
      draft.events.forEach(function (e, index) {
        var edit = draft.edits && draft.edits.get(index);
        if (!names.has(e[1]) || (edit && edit.omit.checked)) return;
        body.events.push([edit ? edit.date.value : e[0], names.get(e[1])]);
      });
      if (!body.events.length) return status("Bitte mindestens eine Abfallart auswählen.");
      if (draft.url) {
        var bytes = crypto.getRandomValues(new Uint8Array(16));
        body.feedId = Array.from(bytes, function (n) { return n.toString(16).padStart(2, "0"); }).join("");
        return save(body, "Kalender abonniert. Dieser Browser lädt Aktualisierungen.",
          { id: body.feedId, url: draft.url, labels: Array.from(names.entries()) });
      }
    }
    save(body, "Kalender für den Haushalt gespeichert.");
  }

  function localFeed() {
    try {
      var config = JSON.parse(localStorage.getItem(feedKey));
      if (config && calendar.feedId && config.id === calendar.feedId && Array.isArray(config.labels)) return config;
    } catch (e) {}
    return null;
  }

  function readFeed(config) {
    var url = config ? config.url : $("wasteUrl").value.trim();
    if (!/^(?:https|webcals?):\/\//i.test(url)) return status("Bitte HTTPS- oder webcal-Link einfügen.");
    var revision = calendar.revision;
    if (!config) cancel();
    request({ action: "feed", url: url }, function (result) {
      try {
        var events = model.parseICS(result.ics);
        if (!config) {
          $("wasteUrl").value = "";
          return preview(events, null, "ics", url);
        }
        var labels = new Map(config.labels);
        var selected = events.filter(function (pair) { return labels.has(pair[1]); })
          .map(function (pair) { return [pair[0], labels.get(pair[1])]; });
        if (!selected.length) return status("Keine passenden Abfallarten im Abo. Bitte den Link erneut prüfen.");
        save({ action: "syncFeed", feedId: config.id, events: selected, revision: revision }, "Abo aktualisiert.");
      } catch (e) { status(e.message); }
    });
  }

  function refreshCalendar() {
    var config = localFeed();
    if (config) readFeed(config);
    else if (calendar.city) save({ action: "refresh" }, "Termine aktualisiert.");
  }

  function notifyLabel() {
    var enabled = false;
    try { enabled = localStorage.getItem("zuhause.waste.notify") === "yes"; } catch (e) {}
    $("wasteNotify").textContent = enabled ? "Systemhinweise auf diesem Gerät ausschalten" :
      "Systemhinweise auf diesem Gerät aktivieren";
    return enabled;
  }

  async function notificationChoice() {
    try {
      if (notifyLabel()) localStorage.removeItem("zuhause.waste.notify");
      else {
        if (!global.Notification || await Notification.requestPermission() !== "granted")
          return status("Systemhinweise sind nicht verfügbar. Die Erinnerung in der App bleibt aktiv.");
        localStorage.setItem("zuhause.waste.notify", "yes");
      }
      notifyLabel();
      status("Geräteeinstellung gespeichert.");
    } catch (e) { status("Diese Geräteeinstellung konnte nicht gespeichert werden."); }
  }

  function alertOnce(view) {
    var key = view.tomorrow;
    if (lastAlert === key) return;
    lastAlert = key;
    try {
      if (localStorage.getItem("zuhause.waste.alert") === key) return;
      localStorage.setItem("zuhause.waste.alert", key);
    } catch (e) {}
    var message = "Abholung morgen · " + view.pending.join(", ");
    if (!global.ZuhauseAmbient.isRestVisible()) api.toast("Heute rausstellen", message);
    if (!notifyLabel() || !global.Notification || Notification.permission !== "granted") return;
    var opts = { body: message, tag: "zuhause-waste" };
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready.then(function (r) { return r.showNotification("Heute rausstellen", opts); })
        .catch(function () { status("Systemhinweis konnte nicht angezeigt werden."); });
    } else {
      try { new Notification("Heute rausstellen", opts); } catch (e) { status("Systemhinweis nicht verfügbar."); }
    }
  }

  function rain(now) {
    if (offline || !weather || weather.stale) return "";
    var local = model.local(now);
    var wet = (weather.hourly || []).find(function (h) {
      return h.time.slice(0, 10) === local.day && h.time.slice(11, 16) > local.time &&
        h.precipitation_probability >= 70 && h.precipitation_mm > 0;
    });
    return wet ? " Regen möglich ab " + wet.time.slice(11, 16) + " Uhr. Wenn möglich vorher rausstellen." : "";
  }

  function display(now) {
    var has = calendar.events.length > 0, view = model.outlook(calendar, now);
    var feed = localFeed();
    var source = calendar.city ? cities[calendar.city][0] + " · Direktabruf" :
      calendar.feedId ? (feed ? "Kalender-Abo auf diesem Gerät" : "Abo · Aktualisierung im ursprünglichen Browser") :
      calendar.kind === "pdf" ? "PDF-Import" : calendar.kind === "manual" ? "Eigener Abfuhrplan" : "ICS-Import";
    show("wasteSource", (offline ? "Offline · " : "") + (has ? source + " · Stand " +
      new Date(calendar.updated).toLocaleDateString("de-DE") : "Noch kein Kalender. Wähle eine Gemeinde oder öffne eine ICS-Datei."));
    $("wastePrefs").hidden = !has;
    $("wasteRefresh").hidden = !calendar.city && !feed;
    $("wasteUnsub").hidden = !calendar.feedId;
    $("wasteAll").hidden = !view.rows.length;
    var today = model.local(now).day;
    if (agendaKey !== today + "/" + calendar.revision) {
      agendaKey = today + "/" + calendar.revision;
      var agenda = $("wasteAgenda");
      agenda.textContent = "";
      calendar.events.forEach(function (pair) {
        if (pair[0] >= today) agenda.appendChild(el("li", {
          text: pair[0].split("-").reverse().join(".") + " · " + pair[1] }));
      });
    }
    if (!prefsDirty) {
      $("wasteEnabled").checked = !!calendar.reminder;
      $("wasteTime").value = calendar.reminder || "18:00";
      $("wasteTime").disabled = !calendar.reminder;
      $("wasteShowRest").checked = calendar.rest;
    }
    var box = $("wasteRows");
    box.textContent = "";
    var urgent = [];
    view.rows.forEach(function (item) {
      var pair = item.pair;
      var near = item.when === "Heute" || item.when === "Morgen";
      if (near && !item.done) urgent.push(item.when + " · " + pair[1]);
      var tone = /gelb|wertstoff/i.test(pair[1]) ? "yellow" : /bio|grün/i.test(pair[1]) ? "green" :
        /papier|pappe|blau/i.test(pair[1]) ? "blue" : "neutral";
      var row = el("div", { class: "waste-row" }, [
        el("span", { text: item.when }), el("strong", { class: "waste-" + tone, text: pair[1] })]);
      if (near) {
        var btn = el("button", { class: "btn-sm", text: item.done ? "Rausgestellt · zurücknehmen" :
          /sack/i.test(pair[1]) ? "Sack rausgestellt" : "Tonne rausgestellt",
          "aria-label": pair[1] + " " + item.when + (item.done ? " zurücknehmen" : " rausgestellt"),
          onclick: function () { save({ action: "mark", event: pair, done: !item.done }, "Status gespeichert."); } });
        btn.disabled = offline;
        row.appendChild(btn);
      }
      box.appendChild(row);
    });
    var warning = !has ? "" : !view.rows.length ? "Keine weiteren Termine. Bitte Kalender aktualisieren." :
      view.expiring ? "Der Kalender endet bald. Bitte Folgetermine prüfen." : "";
    var notice = view.remind ? "Heute rausstellen · " + view.pending.join(", ") + "." + rain(now) : "";
    show("wasteNotice", [notice, warning].filter(Boolean).join(" "));
    var brief = urgent.length ? urgent.join(" · ") : view.rows.length ?
      view.rows[0].when + " · " + view.rows[0].pair[1] + (view.rows[0].done ? " · rausgestellt" : "") : warning;
    show("wasteBrief", has ? "Abfall · " + (notice || brief) + (warning && brief !== warning ? " · " + warning : "") : "");
    show("wasteRest", calendar.rest && urgent.length ? urgent.join(" · ") : "");
    if (view.remind) alertOnce(view);
  }

  function init(snap) {
    initialized = true;
    $("wasteManage").open = !calendar.events.length;
    var loc = snap.settings.location;
    if (loc.configured) $("wasteTown").value = loc.name;
    $("wasteTown").oninput = detect;
    $("wasteLookup").onclick = findProvider;
    $("wasteStreet").oninput = selectStreet;
    $("wasteNumber").onchange = function () { cancel(); $("wasteFetch").disabled = !this.value; };
    $("wasteFetch").onclick = function () {
      var src = { action: "preview", city: city, area: $("wasteNumber").value };
      request(src, function (data) {
        try { preview(data.events, src); } catch (e) { status(e.message); }
      });
    };
    $("wasteFile").onchange = importFile;
    $("wasteReadLink").onclick = function () { readFeed(null); };
    $("wasteUrl").oninput = cancel;
    $("wasteUnsub").onclick = function () {
      if (confirm("Automatische Aktualisierung für alle beenden und aktuelle Termine behalten?"))
        save({ action: "unsubscribe" }, "Abo beendet. Die Termine bleiben erhalten.");
    };
    setup.addRule(model.local(new Date()).day);
    $("wasteRules").oninput = cancel;
    $("wasteAddRule").onclick = function () {
      cancel();
      var field = setup.addRule(model.local(new Date()).day);
      if (field) field.focus();
      else status("Bis zu 16 Abfallarten sind möglich.");
    };
    $("wasteBuild").onclick = function () {
      try {
        var rules = setup.rules(), events = setup.expand(rules, shifts), replacements = [];
        if (shifts.size) setup.expand(rules, new Map()).forEach(function (pair) {
          if (shifts.has(pair[0])) replacements.push(pair[0] + " → " + shifts.get(pair[0]));
        });
        preview(events, null, "manual", null, !shifts.size ? "" : replacements.length ?
          "Verschoben laut PDF · " + Array.from(new Set(replacements)).join(", ") :
          "Keine Verschiebung in der PDF passt zu diesem Rhythmus.");
      } catch (e) { status(e.message); }
    };
    $("wasteSave").onclick = applyDraft;
    $("wasteCancel").onclick = cancel;
    $("wastePrefs").oninput = function () {
      prefsDirty = true;
      $("wasteTime").disabled = !$("wasteEnabled").checked;
    };
    $("wasteSettings").onclick = function () {
      if ($("wasteEnabled").checked && !$("wasteTime").value) return status("Bitte Uhrzeit wählen.");
      save({ action: "settings", reminder: $("wasteEnabled").checked ? $("wasteTime").value : "",
        rest: $("wasteShowRest").checked }, "Erinnerung gespeichert.");
    };
    $("wasteNotify").onclick = notificationChoice;
    $("wasteClear").onclick = function () {
      if (confirm("Abfallkalender und Häkchen für den ganzen Haushalt entfernen?")) save({ action: "clear" }, "Kalender entfernt.");
    };
    $("wasteRefresh").onclick = refreshCalendar;
    notifyLabel();
    detect();
  }

  function tick(now) {
    if (!calendar || lastMinute === Math.floor(now.getTime() / 60000)) return;
    lastMinute = Math.floor(now.getTime() / 60000);
    display(now);
    if ((calendar.city || localFeed()) && !offline && !busy && !draft && now.getTime() >= nextTry &&
        now.getTime() - Date.parse(calendar.updated) >= 86400000) {
      nextTry = now.getTime() + 3600000;
      refreshCalendar();
    }
  }

  function render(snap, cached, refresh) {
    $("wasteManage").hidden = !snap.waste || !snap.waste_cities;
    if (!snap.waste || !snap.waste_cities) {
      show("wasteSource", "Für den Abfallkalender bitte den Heimserver aktualisieren und neu starten.");
      return;
    }
    offline = cached;
    reload = refresh;
    weather = snap.weather;
    cities = snap.waste_cities;
    if (calendar && snap.waste.revision < calendar.revision && !cached) return;
    calendar = snap.waste;
    if (!cached) {
      try {
        var stored = JSON.parse(localStorage.getItem(feedKey));
        if (stored && stored.id !== calendar.feedId) localStorage.removeItem(feedKey);
      } catch (e) {}
    }
    if (!initialized) init(snap);
    lastMinute = null;
    tick(new Date());
  }
  global.ZuhauseWasteUI = { render: render, tick: tick };
})(window);
