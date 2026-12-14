(function (global) {
  "use strict";
  var api = global.ZuhauseAPI, $ = api.$, el = api.el, engine = global.ZuhauseFinish;
  var key = "zuhause.finish.v1", plan = null, announced = "", nodes = [];
  var minute = 60000;

  function clock(t, now) {
    var d = new Date(t);
    var prefix = d.toDateString() === new Date(now).toDateString() ? "" :
      d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }) + " ";
    return prefix + d.toTimeString().slice(0, d.getSeconds() ? 8 : 5);
  }

  function error(message) { $("finishError").textContent = message; }

  function save() {
    try {
      if (plan) localStorage.setItem(key, JSON.stringify(plan));
      else localStorage.removeItem(key);
      error("");
    } catch (e) {
      error("Der lokale Speicher ist gesperrt oder voll. Änderungen gelten nur bis zum Neuladen.");
    }
  }

  function updateInputs() {
    var list = $("finishInputs").children;
    $("finishAdd").disabled = list.length >= 8;
    Array.prototype.forEach.call(list, function (row, i) {
      row.querySelector("legend").textContent = "Teil " + (i + 1);
      var remove = row.querySelector("button");
      remove.disabled = list.length <= 2;
      remove.setAttribute("aria-label", "Teil " + (i + 1) + " entfernen");
    });
  }

  function add(part) {
    var name = el("input", { required: "", maxlength: 48, value: part ? part.name : "", placeholder: "z. B. Reis" });
    function minutes(label, min, max, value) {
      return el("label", {}, [label, el("input", { type: "number", inputmode: "numeric",
        required: "", min: min, max: max, value: value })]);
    }
    var row = el("fieldset", {}, [
      el("legend"), el("label", {}, ["Name", name]),
      minutes("Arbeit (Min.)", 1, 180, part ? part.work : 5),
      minutes("Warten (Min.)", 0, 720, part ? part.wait : 0),
      el("button", { type: "button", text: "Entfernen", onclick: function () {
        row.remove();
        updateInputs();
        $("finishAdd").focus();
      } })
    ]);
    $("finishInputs").appendChild(row);
    updateInputs();
    return name;
  }

  function editor(parts, target) {
    var now = Date.now();
    if (!target || target <= now) target = now + 45 * minute;
    $("finishDay").selectedIndex = new Date(target).toDateString() === new Date(now).toDateString() ? 0 : 1;
    $("finishTime").value = new Date(target).toTimeString().slice(0, 5);
    $("finishInputs").textContent = "";
    (parts || [null, null]).forEach(add);
    $("finishForm").hidden = false;
    $("finishRun").hidden = true;
  }

  function begin() {
    $("finishForm").hidden = true;
    $("finishRun").hidden = false;
    $("finishRows").textContent = "";
    nodes = plan.parts.map(function (p) {
      var text = el("span"), times = el("span", { class: "muted" });
      var work = el("span", { class: "finish-work" });
      var bar = el("span", { class: "finish-bar" }, [work]);
      var extend = el("button", { class: "btn-sm", text: "+5 Min. warten",
        "aria-label": p.name + " fünf Minuten länger warten lassen",
        onclick: function () {
          if (p.start === null || p.wait > 715) return;
          p.wait += 5;
          save();
          tick(Date.now());
        } });
      var row = el("li", {}, [
        el("strong", { text: p.name }), text, times,
        el("div", { class: "finish-track", "aria-hidden": "true" }, [bar]), extend
      ]);
      return { row: row, text: text, times: times, bar: bar, work: work, extend: extend };
    });
    engine.schedule(plan, Date.now()).rows.forEach(function (r) {
      $("finishRows").appendChild(nodes[r.index].row);
    });
    announced = "";
    tick(Date.now());
  }

  function tick(now) {
    if (!plan) return;
    var result = engine.schedule(plan, now), next = result.next;
    var first = result.rows[0].start, span = result.end - first;
    var done = !next && now >= result.end;
    var due = next && next.start <= now;
    var message = done ? "Alle Zeiten abgelaufen" : next ?
      (due ? "Jetzt starten · " : "Als Nächstes · ") + next.part.name : "Alles gestartet";
    if ($("finishNext").textContent !== message) $("finishNext").textContent = message;
    var signal = done ? "done" : due ? "start" + next.index : "";
    if (signal && announced !== signal && !global.ZuhauseAmbient.isRestVisible()) {
      api.toast("Gemeinsam fertig", done ? "Alle Zeiten abgelaufen" : "Der nächste Start ist fällig.");
      announced = signal;
    }
    var goal = "Ziel " + clock(plan.target, now) + " · " +
      (done ? "Ende " : "Alles fertig um ") + clock(result.end, now) +
      (result.end > plan.target ? " · " + Math.ceil((result.end - plan.target) / minute) + " Min. später" : "");
    if ($("finishGoal").textContent !== goal) $("finishGoal").textContent = goal;
    $("finishCountdown").textContent = done || due ? "" :
      "in " + api.formatDuration(Math.ceil(((next ? next.start : result.end) - now) / 1000));
    $("finishStart").hidden = !next;
    $("finishStart").disabled = result.free > now;
    $("finishStart").textContent = result.free > now ? "Noch in Arbeit" : due ? "Jetzt starten" : "Früher starten";
    $("finishUndo").hidden = result.rows[0].part.start === null;
    result.rows.forEach(function (r) {
      var n = nodes[r.index], p = r.part;
      var state = p.start === null ? (r === next && due ? "Start fällig" : "Geplant") :
        now < r.release ? "In Arbeit" : now < r.end ? "Warten" : "Zeit abgelaufen";
      var view = [state, r.start, r.end, first, span, r === next, new Date(now).toDateString()].join("/");
      if (n.view === view) return;
      n.view = view;
      n.extend.hidden = p.start === null || p.wait > 715;
      n.work.style.width = (100 * p.work / (p.work + p.wait)) + "%";
      n.row.classList.toggle("finish-current", r === next);
      n.text.textContent = state + " · " + clock(r.start, now) + " – " + clock(r.end, now);
      n.times.textContent = p.work + " Min. Arbeit bis " + clock(r.release, now) +
        " · " + p.wait + " Min. Warten" +
        (result.end - r.end >= minute ? " · " + Math.floor((result.end - r.end) / minute) + " Min. früher fertig" : "");
      n.bar.style.marginLeft = (100 * (r.start - first) / span) + "%";
      n.bar.style.width = (100 * (r.end - r.start) / span) + "%";
    });
  }

  function init() {
    $("finishAdd").onclick = function () { add().focus(); };
    $("finishExample").onclick = function () {
      var names = $("finishInputs").querySelectorAll('input[maxlength]');
      if (Array.prototype.some.call(names, function (n) { return n.value; }) &&
          !confirm("Eingaben durch das Küchenbeispiel ersetzen?")) return;
      editor([{ name: "Kartoffeln", work: 5, wait: 25 }, { name: "Gemüse", work: 8, wait: 10 },
        { name: "Salat", work: 6, wait: 0 }]);
    };
    $("finishForm").onsubmit = function (ev) {
      ev.preventDefault();
      var now = Date.now();
      var target = engine.targetFor(now, $("finishDay").selectedIndex === 1, $("finishTime").value);
      if (!target) return error("Wähle eine gültige Uhrzeit in der Zukunft. Für morgen bitte den Tag ändern.");
      var parts = Array.prototype.map.call($("finishInputs").children, function (row) {
        var fields = row.querySelectorAll("input");
        return { name: fields[0].value.trim(), work: Number(fields[1].value), wait: Number(fields[2].value), start: null };
      });
      var draft = { target: target, parts: parts };
      if (!engine.valid(draft)) return error("Gib jedem Teil einen Namen und prüfe die Minuten.");
      plan = draft;
      save();
      begin();
      $("finishTitle").focus();
    };
    $("finishStart").onclick = function () {
      var now = Date.now(), result = engine.schedule(plan, now);
      if (!result.next || result.free > now) return;
      result.next.part.start = now;
      save();
      tick(now);
      $("finishUndo").focus();
    };
    $("finishUndo").onclick = function () {
      var started = engine.schedule(plan, Date.now()).rows.filter(function (r) { return r.part.start !== null; });
      if (!started.length) return;
      started[started.length - 1].part.start = null;
      announced = "";
      save();
      tick(Date.now());
      $("finishTitle").focus();
    };
    function reset(reuse) {
      if ((!reuse || plan.parts.some(function (p) { return p.start !== null; })) &&
          !confirm(reuse ? "Alle Starts zurücksetzen und die Zeiten bearbeiten?" : "Diesen Plan löschen?")) return;
      editor(reuse ? plan.parts : null, reuse ? plan.target : null);
      plan = null;
      nodes = [];
      save();
      $("finishTime").focus();
    }
    $("finishEdit").onclick = function () { reset(true); };
    $("finishClear").onclick = function () { reset(false); };
    try {
      var raw = localStorage.getItem(key);
      if (raw !== null) {
        var stored = JSON.parse(raw);
        if (engine.valid(stored)) plan = stored;
        else error("Gespeicherter Plan ist ungültig. Du kannst einen neuen erstellen.");
      }
    } catch (e) { error("Der gespeicherte Plan konnte nicht gelesen werden."); }
    if (plan) begin();
    else editor();
    document.addEventListener("visibilitychange", function () { if (!document.hidden) tick(Date.now()); });
  }

  global.ZuhauseFinishUI = { init: init, tick: tick };
})(window);
