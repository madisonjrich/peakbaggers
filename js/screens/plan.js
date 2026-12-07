// PLAN: pick who's going and the date. Hike groups come back ranked for the most new peaks,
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
      out.appendChild(h("p", { class: "small" }, (winter ? "Winter date: winter-46 needs count. " : "") +
        "Ranked by: people who get a new peak, then new peaks, then winter and team needs, then shorter outings."));
      if (!ranked.length) out.appendChild(h("p", { class: "card" }, "Nothing new for this group. Time for a repeat, or a Stewart's run."));
      ranked.slice(0, 12).forEach(function (r, i) {
        var maxDiff = Math.max.apply(null, r.group.peaks.map(function (k) { return U.peak(k).diff; }));
        out.appendChild(h("div", { class: "card" },
          h("div", { class: "row between" }, h("h3", null, (i + 1) + ". " + r.group.name), h("span", { class: "badge-sign" }, "HARDEST " + maxDiff + "/7")),
          h("p", { class: "small" }, r.group.peaks.map(function (k) { return U.peak(k).short; }).join(", ")),
          r.newFor.length ? h("p", { class: "small" }, h("b", null, "New for: "),
            r.newFor.map(function (n) { return App.person(n.id).name + " (" + n.n + ")"; }).join(", ")) : null,
          r.extra ? h("p", { class: "small" }, h("b", null, winter ? "Winter/team needs: " : "Team needs: "), String(r.extra)) : null));
      });
    }
    dateIn.addEventListener("change", function () { date = dateIn.value || U.today(); draw(); });
    draw();
    var body = h("main", { class: "screen" }, h("label", { for: "pdate" }, "When"), dateIn, h("h2", null, "WHO'S GOING"), who, out,
      h("p", { class: "small muted mt" }, "A peak you saved for your 46th (set it on your passport page) is left out."));
    return { top: App.top("PLAN A TRIP", "MOST NEW PEAKS FOR WHO'S GOING", true), body: body };
  }
  return { view: view };
})();
