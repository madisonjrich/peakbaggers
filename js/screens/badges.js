// BADGES: achievements for one hiker (locked ones show progress), the couple's goals, and the crew's key events.
var Badges = (function () {
  "use strict";
  var h = U.h, who = null;

  function view() {
    var s = Data.state; who = who || s.me;
    var chips = h("div", { class: "chips" }), grid = h("div", { class: "badges mt" }), team = h("div");

    function draw() {
      U.clear(chips); U.clear(grid);
      App.hikers().forEach(function (p) {
        chips.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(p.id === who), onclick: function () { who = p.id; draw(); } }, p.name));
      });
      Rules.badgeList(s, who, PEAKS.map(function (p) { return p.id; }), UNDER_4000, GROUPS).forEach(function (b) {
        var pct = Math.round(100 * Math.min(b.have, b.need) / b.need);
        grid.appendChild(h("div", { class: "bdg" + (b.got ? " got" : "") },
          h("b", null, b.name), h("span", null, b.hint),
          b.got ? h("span", { class: "mt" }, "BAGGED") : h("div", { class: "bar", "aria-label": b.have + " of " + b.need }, h("i", { style: "width:" + pct + "%" })),
          !b.got && b.need > 1 ? h("span", null, b.have + "/" + b.need) : null));
      });
    }
    var teams = Rules.teamMembers(s);
    Object.keys(teams).forEach(function (k) {
      if (teams[k].length < 2) return;
      var t = Rules.teamStats(s, teams[k]);
      team.appendChild(h("div", { class: "card" }, h("h3", null, PB_CONFIG.TEAM_NAME.toUpperCase()),
        h("p", { class: "small" }, teams[k].map(function (i) { return App.person(i).name; }).join(" + ")),
        h("p", null, "Team 46: " + t.count + "/46 · Team winter 46: " + t.winterCount + "/46")));
    });
    draw();
    var events = Rules.keyEvents(s, function (id) { return U.peak(id).short; }).reverse();
    var body = h("main", { class: "screen" }, chips, grid,
      h("p", { class: "small muted mt" }, "Badge names are drafts. Rename them in js/rules.js."),
      h("h2", null, "TEAM GOALS"), team,
      h("h2", null, "KEY EVENTS"),
      events.map(function (ev) {
        return h("button", { class: "card", style: "display:block;width:100%;text-align:left", onclick: function () {
          App.sheet(U.niceDate(ev.date), h("div", null, h("p", null, h("b", null, ev.label)), Person.tripCard(ev.trip))); } },
          h("p", { class: "small" }, U.niceDate(ev.date)), h("p", null, ev.label));
      }));
    return { top: App.top("BADGES", "WHAT YOU'VE EARNED"), body: body };
  }
  return { view: view };
})();
