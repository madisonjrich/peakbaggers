// CREW (home): one trail sign per hiker with 46 discs, the couple's team sign, a fact, and "Plan a trip".
var Crew = (function () {
  "use strict";
  var h = U.h;

  function discs(done, winter) {
    return h("div", { class: "discs", "aria-hidden": "true" }, PEAKS.map(function (p) {
      return h("span", { class: "d" + (winter[p.id] ? " w" : done[p.id] ? " on" : "") });
    }));
  }

  // A finisher's sign shows their next goal (winter) as the big number.
  function plank(p) {
    var s = Rules.personStats(Data.state, p.id), finished = s.count >= 46;
    var big = finished ? s.winterCount : s.count;
    var sub = finished ? "46ER" + (p.club_number ? " #" + p.club_number : "") + " · WINTER ROUND" : (s.winterCount ? s.winterCount + " IN WINTER" : "");
    return h("button", { class: "plank", onclick: function () { location.hash = "#person/" + p.id; },
        "aria-label": p.name + ", " + s.count + " of 46 peaks, " + s.winterCount + " in winter" },
      h("div", { class: "row between" },
        h("span", { class: "grow" }, h("span", { class: "nm" }, p.name), h("span", { class: "tn" }, p.trail || "")),
        h("span", { class: "ct" }, String(big), h("small", null, finished ? "/46 W" : "/46"))),
      sub ? h("div", { class: "sub" }, sub) : null,
      discs(s.done, s.winter));
  }

  function teamPlank(name, ids) {
    var t = Rules.teamStats(Data.state, ids), finished = t.count >= 46;
    return h("button", { class: "plank", onclick: function () { location.hash = "#badges"; } },
      h("div", { class: "row between" },
        h("span", { class: "grow" }, h("span", { class: "nm" }, name), h("span", { class: "tn" }, ids.map(function (i) { return App.person(i).name; }).join(" + "))),
        h("span", { class: "ct" }, String(finished ? t.winterCount : t.count), h("small", null, finished ? "/46 W" : "/46"))),
      h("div", { class: "sub" }, "TOGETHER · " + t.count + " PEAKS · " + t.winterCount + " IN WINTER"),
      discs(t.done, t.winter));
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
        h("span", null, h("i", { style: "background:var(--yellow);border-color:var(--yellow)" }), "BAGGED"),
        h("span", null, h("i", { style: "background:var(--snow);border-color:var(--snow)" }), "IN WINTER"),
        h("span", null, h("i"), "NOT YET")),
      Object.keys(teams).map(function (k) { return teams[k].length > 1 ? teamPlank(PB_CONFIG.TEAM_NAME, teams[k]) : null; }),
      people.map(plank),
      h("p", { class: "note" }, h("b", null, "TRAIL REGISTER: "), fact.text, " ", h("a", { href: fact.src, target: "_blank", rel: "noopener" }, "Source")),
      s.asOf ? h("p", { class: "small muted center mt" }, "Updated " + s.asOf.slice(0, 16).replace("T", " ") + " UTC") : null);
    return { top: App.top("PEAK BAGGERS", total + " PEAKS BAGGED BY THE CREW"), body: body };
  }
  return { view: view };
})();
