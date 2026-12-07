// CREW (home): one trail sign per hiker with 46 discs, the couple's team sign, a fact, and "Plan a trip".
var Crew = (function () {
  "use strict";
  var h = U.h;

  // 46 dots, tallest peak first. Touch a dot (or slide a finger along them) to see which peak it is.
  // info(peakId) returns the words to show, e.g. "Marcy, 5,344 ft: bagged Jul 11, 2026".
  function discs(done, winter, info) {
    var peek = h("div", { class: "peek", "aria-hidden": "true" });
    var row = h("div", { class: "discs", "aria-hidden": "true" }, PEAKS.map(function (p, i) {
      return h("span", { class: "d" + (winter[p.id] ? " w" : done[p.id] ? " on" : ""), "data-i": String(i) });
    }));
    var hot = null;
    function show(e) {
      var el = document.elementFromPoint(e.clientX, e.clientY);
      if (!el || !el.getAttribute || el.parentNode !== row) return;
      if (hot) hot.classList.remove("hot");
      hot = el; hot.classList.add("hot");
      peek.textContent = info(PEAKS[+el.getAttribute("data-i")].id);
    }
    row.addEventListener("pointerdown", function (e) { if (row.setPointerCapture) row.setPointerCapture(e.pointerId); show(e); });
    row.addEventListener("pointermove", function (e) { if (e.pressure > 0 || e.buttons) show(e); });
    return [row, peek];
  }
  function peakWords(p) { return p.name + ", " + p.elev.toLocaleString() + " ft"; }

  // A finisher's sign shows their next goal (winter) as the big number.
  function plank(p) {
    var s = Rules.personStats(Data.state, p.id), finished = s.count >= 46;
    var big = finished ? s.winterCount : s.count;
    var sub = finished ? "46ER" + (p.club_number ? " #" + p.club_number : "") + " · WINTER ROUND" : (s.winterCount ? s.winterCount + " IN WINTER" : "");
    function info(id) {
      var c = s.first[id], pk = U.peak(id);
      if (!c) return peakWords(pk) + ": not yet";
      return peakWords(pk) + ": " + U.niceDate(c.date) + (s.winter[id] ? " · winter " + U.niceDate(s.winter[id].date) : "");
    }
    return h("div", { class: "plank" },
      h("button", { class: "plank-head", onclick: function () { location.hash = "#person/" + p.id; },
          "aria-label": p.name + ", " + s.count + " of 46 peaks, " + s.winterCount + " in winter. Open passport." },
        h("div", { class: "row between" },
          h("span", { class: "grow" }, h("span", { class: "nm" }, p.name), h("span", { class: "tn" }, p.trail || "")),
          h("span", { class: "ct" }, String(big), h("small", null, finished ? "/46 W" : "/46"))),
        sub ? h("div", { class: "sub" }, sub) : null),
      discs(s.done, s.winter, info));
  }

  function teamPlank(name, ids) {
    var t = Rules.teamStats(Data.state, ids), finished = t.count >= 46;
    function info(id) {
      var pk = U.peak(id);
      if (!t.done[id]) return peakWords(pk) + ": not yet together";
      return peakWords(pk) + ": together " + U.niceDate(t.done[id].date) + (t.winter[id] ? " · winter " + U.niceDate(t.winter[id].date) : "");
    }
    return h("div", { class: "plank" },
      h("button", { class: "plank-head", onclick: function () { location.hash = "#badges"; } },
        h("div", { class: "row between" },
          h("span", { class: "grow" }, h("span", { class: "nm" }, name), h("span", { class: "tn" }, ids.map(function (i) { return App.person(i).name; }).join(" + "))),
          h("span", { class: "ct" }, String(finished ? t.winterCount : t.count), h("small", null, finished ? "/46 W" : "/46"))),
        h("div", { class: "sub" }, "TOGETHER · " + t.count + " PEAKS · " + t.winterCount + " IN WINTER")),
      discs(t.done, t.winter, info));
  }

  function view() {
    var s = Data.state, teams = Rules.teamMembers(s), people = App.hikers();
    var total = people.reduce(function (a, p) { return a + Rules.personStats(s, p.id).count; }, 0);
    var fact = FACTS[Math.floor(Math.random() * FACTS.length)];
    var waiting = Data.pending().length;
    var body = h("main", { class: "screen" },
      Data.demo ? h("p", { class: "note small" }, h("b", null, "DEMO: "), "made-up hikers. Nothing here is saved to the sheet.") : null,
      waiting ? h("p", { class: "note small" }, h("b", null, "NOT SENT YET: "), waiting + " change" + (waiting > 1 ? "s" : "") + " waiting for signal.") : null,
      h("button", { class: "btn wide", onclick: function () { location.hash = "#plan"; } }, "PLAN A TRIP"),
      h("div", { class: "legend mt" },
        h("span", null, h("i", { style: "background:var(--done);border-color:var(--done)" }), "BAGGED"),
        h("span", null, h("i", { style: "background:var(--winter);border-color:var(--winter)" }), "IN WINTER"),
        h("span", null, h("i"), "NOT YET")),
      h("p", { class: "small muted", style: "margin:-4px 2px 8px" }, "Dots run tallest to shortest. Touch or slide along them to see each peak."),
      Object.keys(teams).map(function (k) { return teams[k].length > 1 ? teamPlank(PB_CONFIG.TEAM_NAME, teams[k]) : null; }),
      people.map(plank),
      h("p", { class: "note" }, h("b", null, "TRAIL REGISTER: "), fact.text, " ", h("a", { href: fact.src, target: "_blank", rel: "noopener" }, "Source")),
      s.asOf ? h("p", { class: "small muted center mt" }, "Updated " + s.asOf.slice(0, 16).replace("T", " ") + " UTC") : null);
    return { top: App.top("PEAK BAGGERS", total + " PEAKS BAGGED BY THE CREW"), body: body };
  }
  return { view: view };
})();
