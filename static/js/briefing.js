/* Zuhause. — Feature 1: Intelligent Daily Briefing */
(function (global) {
  "use strict";

  function render(briefing) {
    var API = global.ZuhauseAPI;
    var $ = API.$;
    var el = API.el;
    if (!briefing) return;

    $("briefingTitle").textContent = briefing.salutation || "Dein Tag im Überblick";
    $("briefingSummary").textContent = briefing.summary || "Tagesbriefing wird vorbereitet …";

    var box = $("briefingHighlights");
    box.textContent = "";
    (briefing.highlights || []).forEach(function (h) {
      box.appendChild(el("div", { class: "chip" }, [
        el("strong", { text: h.label }),
        el("span", { text: h.value })
      ]));
    });
  }

  global.ZuhauseBriefing = { render: render };
})(window);
