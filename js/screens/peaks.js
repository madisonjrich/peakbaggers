// @ts-check
// PEAKS: one hiker's page of all 46 peaks (#person/ID/peaks). Owner's overhaul, Dec 9 2026 (round 16): the board of
// elevation-outline tiles that used to sit on Badges (js/peakart.js tile), bagged ones filled in. Replaced the photo rows.
// Tallest first; no Sort / filter (owner, Dec 9 2026, round 17). Winter peaks on light blue.
// Tap a peak for the peak card (js/screens/peakcard.js). Under the board: the bonus lists (js/screens/bonus.js).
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

  // Round 17 (owner, Dec 9 2026): all 46 fit in a small area, so no Sort / filter: tallest first, always.
  /** @param {Person} person */
  function list(person) {
    var st = Rules.personStats(Data.state, person.id);
    return h("section", { "aria-label": person.name + "'s peaks" },
      h("div", { class: "board" }, PEAKS.map(function (p) { return tileFor(p, st, person); })),
      Bonus.section(person)); // bonus peak lists, ticked by hand (js/screens/bonus.js, owner Dec 11 2026)
  }
  return { list: list };
})();
