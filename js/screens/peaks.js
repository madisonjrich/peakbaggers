// @ts-check
// PEAKS: one hiker's page of all 46 peaks (#person/ID/peaks). Owner's overhaul, Dec 9 2026 (round 16): the board of
// elevation-outline tiles that used to sit on Badges (js/peakart.js tile), bagged ones filled in. Replaced the photo rows.
// Tallest first; no Sort / filter (owner, Dec 9 2026, round 17). Winter peaks on light blue.
// Tap a peak for the peak card (js/screens/peakcard.js). Under the board: the bonus lists (js/screens/bonus.js); the
// Grid (peaks by calendar month) is one of them since Dec 11 2026 (owner: "make the 46er grid a bonus list").
var Peaks = (function () {
  "use strict";
  var h = U.h;

  // One board tile: the peak's outline, name and elevation, filled in once bagged (was on Badges until Dec 9 2026).
  /** @param {Peak} peak @param {PersonStats} st @param {Person} person */
  function tileFor(peak, st, person) {
    var c = st.first[peak.id], info = { bagged: !!c, winter: !!st.winter[peak.id], times: st.tally[peak.id] || 0, winterTimes: st.winterTally[peak.id] || 0 };
    var label = peak.name + ", " + peak.elev.toLocaleString() + " feet" + (c ? ", climbed " + info.times + (info.times > 1 ? " times" : " time") + (c.date ? ", first " + U.niceDate(c.date) : "") : ", not yet");
    return h("button", { type: "button", class: "tile" + (c ? " on" : "") + (info.winter ? " w" : ""), "aria-label": label,
      onclick: function () { PeakCard.open(person, peak); } }, PeakArt.tile(peak, info));
  }

  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  // The Grid (owner, Dec 11 2026): every peak in every calendar month, 46 x 12 = 552 squares (Rules.grid).
  // A real table so screen readers read peak, month and count. Same order as the board: tallest first.
  /** @param {Person} person */
  function gridFor(person) {
    var g = Rules.grid(Data.state, person.id), now = new Date().getMonth();
    var head = h("tr", null, h("th", { scope: "col", class: "g-peak" }, h("span", { class: "sr-only" }, "Peak")),
      MONTHS.map(function (m, i) { return h("th", { scope: "col", class: i === now ? "now" : null, "aria-label": m }, m.charAt(0)); }));
    var rows = PEAKS.map(function (p) {
      var row = g.cells[p.id] || [];
      return h("tr", null, h("th", { scope: "row", class: "g-peak" }, p.short),
        MONTHS.map(function (m, i) {
          var c = row[i], label = c ? "climbed " + c.n + (c.n > 1 ? " times" : " time") + (c.winter ? ", in winter" : "") : "not yet";
          return h("td", { class: c ? (c.winter ? "on w" : "on") : null },
            h("i", { "aria-hidden": "true" }), h("span", { class: "sr-only" }, m + ": " + label));
        }));
    });
    // Its own page since Dec 11 2026 (#person/ID/bonus/grid, owner: "make the 46er grid a bonus list"), with the same
    // title and count as the other bonus lists (css/bonus.css).
    return h("section", { class: "grid-46 bonus-page", "aria-label": person.name + "'s Grid" },
      h("div", { class: "row bonus-title" }, h("h2", { class: "grow" }, "The Grid"),
        h("span", { class: "bonus-count" + (g.filled >= 552 ? " full" : "") }, g.filled + " / 552")),
      h("table", { class: "grid-table" }, h("thead", null, head), h("tbody", null, rows)),
      g.unplaced ? h("p", { class: "fine" }, g.unplaced + (g.unplaced > 1 ? " climbs have" : " climb has") + " no month, so " +
        (g.unplaced > 1 ? "they aren't" : "it isn't") + " on the Grid.") : null);
  }

  // Round 17 (owner, Dec 9 2026): all 46 fit in a small area, so no Sort / filter: tallest first, always.
  // Under the board: the bonus lists, the Grid first (owner, Dec 11 2026).
  /** @param {Person} person */
  function list(person) {
    var st = Rules.personStats(Data.state, person.id);
    return h("section", { "aria-label": person.name + "'s peaks" },
      h("div", { class: "board" }, PEAKS.map(function (p) { return tileFor(p, st, person); })),
      Bonus.section(person)); // bonus peak lists, ticked by hand (js/screens/bonus.js, owner Dec 11 2026)
  }
  return { list: list, grid: gridFor };
})();
