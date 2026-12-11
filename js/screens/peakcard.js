// @ts-check
// PEAK CARD: the one panel for a peak, opened the same way from Peaks, the Map and trip cards.
// Top: the peak's elevation outline, the same drawing as its Peaks tile, filled in once this hiker has bagged it
// (owner, Dec 9 2026, round 16: photos are kept for trips only, so the photo background and Add photo buttons went).
// Bagged: that peak's own patch sits small in the card's top right corner, level with the name (owner, Dec 11 2026). The patch pictures are store
// photos kept in the owner's Drive, never in this public repo; they come through Photos.patch("peak-<id>").
// Numbers: elevation and ascent from data/peaks.js (adirondack.net); crew numbers worked out from the log.
var PeakCard = (function () {
  "use strict";
  var h = U.h;

  /** @param {number} n */
  function two(n) { return (n < 10 ? "0" : "") + n; }
  /** @param {Person} p */
  function nameOf(p) { return p.id === Data.state.me ? "You" : p.name; }
  // The peak's patch, shown only once it loads (no patch set up, or offline with none saved: nothing shows).
  /** @param {Peak} peak */
  function patch(peak) {
    var img = h("img", { class: "peak-patch", alt: peak.name + " patch", hidden: true });
    img.onload = function () { // long names wrap before the patch instead of running under it
      img.hidden = false; var sheet = img.closest(".peak-sheet"); if (sheet) sheet.classList.add("has-patch");
    };
    img.onerror = function () { img.remove(); };
    Photos.patch("peak-" + peak.id).then(function (u) { img.src = u; }).catch(function () { img.remove(); });
    return img;
  }
  /** @param {string} label @param {Child} value */
  function row(label, value) { return h("div", { class: "stat-row" }, h("span", null, label), h("b", null, value)); }

  // person: whose climbs the card is about (the hiker picked on the map or passport; "you" on Peaks)
  /** @param {Person} person @param {Peak} peak */
  function open(person, peak) {
    var s = Data.state, st = Rules.personStats(s, person.id);
    var cs = Rules.climbsOf(s, person.id).filter(function (c) { return c.peak === peak.id; });
    var times = st.tally[peak.id] || 0, wt = st.winterTally[peak.id] || 0;
    var crew = App.hikers().filter(function (p) { return Rules.personStats(s, p.id).done[peak.id]; });
    var crewClimbs = Rules.liveClimbs(s).filter(function (c) { return c.peak === peak.id; }).length;
    // This hiker's key events on this peak (the star on the map), shown at the top of the stats (owner, Dec 8 2026)
    var events = Rules.personKeyEvents(s, person.id, function (id) { return U.peak(id).short; }).filter(function (ev) { return ev.peak === peak.id; });
    App.sheet(peak.name, h("div", null,
      h("div", { class: "hero peak-hero" + (times ? " on" : "") + (wt ? " w" : ""), role: "img",
        "aria-label": "Outline of " + peak.name + (times ? ", bagged" : ", not bagged yet") }, PeakArt.hero(peak),
        times ? patch(peak) : null),
      h("div", { class: "sheet-stats" },
        events.map(function (ev) { return h("div", { class: "stat-row key-event" }, h("span", null, U.star(true, 16), " Key event"), h("b", null, ev.what)); }),
        row("Elevation", peak.elev.toLocaleString() + " ft"),
        row("Ascent", peak.ascent ? peak.ascent.toLocaleString() + " ft" : "unknown"),
        row("Height rank", two(PEAKS.indexOf(peak) + 1) + " of 46"),
        row(nameOf(person) === "You" ? "You" : person.name, times ? "climbed " + times + (times > 1 ? " times" : " time") + (wt ? ", " + wt + " in winter" : "") : "not bagged yet"),
        row("Crew who have it", crew.length + " of " + App.hikers().length + (crewClimbs ? " · " + crewClimbs + (crewClimbs > 1 ? " climbs" : " climb") : ""))),
      crew.length ? h("p", { class: "small peak-names" }, crew.map(nameOf).join(" · ")) : null,
      cs.slice().reverse().map(function (c) { return Trips.card(c.trip, person.id); }),
      h("a", { class: "btn wide sheet-action", href: "#log" }, "Log a hike"),
      h("p", { class: "fine" }, "Elevation and ascent: adirondack.net high peaks table. Outline: USGS 3DEP elevation data.")), "peak-sheet");
  }
  return { open: open };
})();
