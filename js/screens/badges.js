// BADGES: one hiker's achievements, shown in the BADGES tab of their page. Locked ones show how close they are.
var Badges = (function () {
  "use strict";
  var h = U.h;

  function grid(personId) {
    var box = h("div", { class: "badges mt" });
    Rules.badgeList(Data.state, personId, PEAKS.map(function (p) { return p.id; }), UNDER_4000, GROUPS).forEach(function (b) {
      var pct = Math.round(100 * Math.min(b.have, b.need) / b.need);
      box.appendChild(h("div", { class: "bdg" + (b.got ? " got" : "") },
        h("b", null, b.name), h("span", null, b.hint),
        b.got ? h("span", { class: "mt caps" }, "Bagged") : h("div", { class: "bar", "aria-label": b.have + " of " + b.need }, h("i", { style: "width:" + pct + "%" })),
        !b.got && b.need > 1 ? h("span", null, b.have + "/" + b.need) : null));
    });
    return box;
  }
  return { grid: grid };
})();
