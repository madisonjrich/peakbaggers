// PEAKS (from the Juice design, Dec 2026): a hiker's bagged peaks as photo cards. Was the home screen; since Dec 8 2026
// it lives on each hiker's page (#person/ID/peaks). Tap a card for the peak card (js/screens/peakcard.js).
// Numbers on the cards ("01") are the peak's height rank among the 46 (data/peaks.js is in height order).
var Peaks = (function () {
  "use strict";
  var h = U.h;

  function rank(peak) { return PEAKS.indexOf(peak) + 1; }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function photo(peak) { return typeof PHOTOS !== "undefined" && PHOTOS[peak.id]; }

  // Who has bagged each peak (and who did it in winter), for the hikers in view.
  function tally(people) {
    var out = {};
    people.forEach(function (p) {
      var st = Rules.personStats(Data.state, p.id);
      Object.keys(st.done).forEach(function (k) {
        var e = out[k] = out[k] || { who: [], winter: 0, climbs: 0, last: "" };
        e.who.push(p); e.climbs += st.tally[k] || 0;
        if (st.winter[k]) e.winter++;
      });
      // Date of the latest climb of each peak (a climb with no known date only counts if there's nothing better)
      Rules.climbsOf(Data.state, p.id).forEach(function (c) {
        var e = out[c.peak]; if (!e) return;
        var known = Rules.precisionOf(c.date) !== "unknown", had = e.last && Rules.precisionOf(e.last) !== "unknown";
        if (!e.last || (known && (!had || Rules.sortKey(c.date) > Rules.sortKey(e.last)))) e.last = c.date || "?";
      });
    });
    return out;
  }

  // Under the name: when it was last climbed and how many climbs (owner, Dec 8 2026: names only on the peak card)
  function lastAndCount(e) {
    return "Last climbed " + U.niceDate(e.last) + " · " + e.climbs + (e.climbs === 1 ? " climb" : " climbs");
  }

  function card(peak, e, person) {
    var ph = photo(peak);
    var pic = ph ? h("img", { class: "peak-photo", src: "img/peaks/" + peak.id + ".jpg", alt: "", loading: "lazy" })
      : h("div", { class: "peak-photo no-photo" }, PeakArt.hero(peak));
    return h("button", { type: "button", class: "peak-tile", onclick: function () { PeakCard.open(person, peak); },
      "aria-label": peak.name + ", " + peak.elev.toLocaleString() + " feet. " + lastAndCount(e) + "." },
      pic,
      h("span", { class: "peak-shade" }),
      h("span", { class: "peak-stamp" }, h("i", { class: "stamp-dot" + (e.winter ? " w" : "") }), two(rank(peak)), e.winter ? " · winter" : ""),
      h("span", { class: "peak-foot" },
        h("span", { class: "peak-info" }, h("b", { class: "peak-name" }, peak.name), h("span", { class: "peak-who" }, lastAndCount(e))),
        h("span", { class: "peak-elev" }, peak.elev.toLocaleString() + " ft")));
  }

  // One hiker's bagged peaks as photo cards, tallest first (their PEAKS page, owner Dec 8 2026).
  function list(person) {
    var t = tally([person]), got = PEAKS.filter(function (k) { return t[k.id]; });
    return h("section", { class: "peak-list", "aria-label": person.name + "'s peaks" },
      got.length ? got.map(function (k) { return card(k, t[k.id], person); }) : h("p", { class: "empty" }, "No peaks yet."));
  }
  return { list: list };
})();
