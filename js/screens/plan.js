// PLAN: pick who's going and the date. Hike groups come back ranked for the most new peaks (miles: data/groups.js, from AllTrails),
// putting people still on their first 46 first. The date decides winter (Dec 21 - Mar 21).
var Plan = (function () {
  "use strict";
  var h = U.h, going = null, date = null;

  function view() {
    var s = Data.state;
    going = going || [s.me];
    date = date || U.today();
    var who = h("div", { class: "chips" }), dateIn = h("input", { type: "date", id: "pdate", value: date }), out = h("div", { class: "mt" });

    function draw() {
      U.clear(who);
      App.hikers().forEach(function (p) {
        who.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(going.indexOf(p.id) >= 0), onclick: function () {
          var i = going.indexOf(p.id); if (i < 0) going.push(p.id); else going.splice(i, 1); draw(); } }, p.name));
      });
      U.clear(out);
      if (!going.length) { out.appendChild(h("p", null, "Pick who's going.")); return; }
      var winter = Rules.isWinter(date) === true;
      var ranked = Rules.plan(s, going, date, GROUPS, Rules.teamMembers(s));
      if (!ranked.length) out.appendChild(h("p", { class: "card" }, "Nothing new for this group. Time for a repeat, or a Stewart's run."));
      ranked.slice(0, 12).forEach(function (r, i) {
        out.appendChild(h("div", { class: "card" },
          h("div", { class: "row between" }, h("h3", null, (i + 1) + ". " + r.group.name),
            r.group.miles ? h("span", { class: "badge-sign" }, r.group.miles + " MI") : null),
          h("p", { class: "small" }, r.group.peaks.map(function (k) { return U.peak(k).short; }).join(", ")),
          r.newFor.length ? h("p", { class: "small" }, h("b", null, "New for: "),
            r.newFor.map(function (n) { return App.person(n.id).name + " (" + n.n + ")"; }).join(", ")) : null,
          r.extra ? h("p", { class: "small" }, h("b", null, winter ? "Winter/team needs: " : "Team needs: "), String(r.extra)) : null));
      });
    }
    dateIn.addEventListener("change", function () { date = dateIn.value || U.today(); draw(); });
    draw();
    var body = h("main", { class: "screen" }, h("label", { for: "pdate" }, "When"), dateIn, h("h2", { class: "caps" }, "Who's going"), who, out,
      h("p", { class: "fine" }, "Order: most people getting a new peak, then most new peaks, then winter and team needs, then shorter outings. " +
        "On a winter date (Dec 21 to Mar 21) winter needs count. A peak someone saved for their 46th is left out. Miles: round trip, from AllTrails."));
    return { top: App.top("Plan a trip", "", true), body: body };
  }
  return { view: view };
})();
