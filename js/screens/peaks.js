// PEAKS (home, from the Juice design, Dec 2026): every peak the crew has bagged, as a photo card.
// Chips on top pick whose peaks to show (All, You, or one hiker). Tap a card for the peak card (js/screens/peakcard.js).
// Numbers on the cards ("01") are the peak's height rank among the 46 (data/peaks.js is in height order).
var Peaks = (function () {
  "use strict";
  var h = U.h, filter = "all"; // remembered while the app is open, so going back keeps your choice

  function rank(peak) { return PEAKS.indexOf(peak) + 1; }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function photo(peak) { return typeof PHOTOS !== "undefined" && PHOTOS[peak.id]; }
  function firstName(p) { return p.id === Data.state.me ? "You" : p.name; }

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

  function card(peak, e) {
    var ph = photo(peak);
    var pic = ph ? h("img", { class: "peak-photo", src: "img/peaks/" + peak.id + ".jpg", alt: "", loading: "lazy" })
      : h("div", { class: "peak-photo no-photo" }, PeakArt.hero(peak));
    return h("button", { type: "button", class: "peak-tile", onclick: function () { PeakCard.open(App.person(filter === "all" ? Data.state.me : filter), peak); },
      "aria-label": peak.name + ", " + peak.elev.toLocaleString() + " feet. " + lastAndCount(e) + "." },
      pic,
      h("span", { class: "peak-shade" }),
      h("span", { class: "peak-stamp" }, h("i", { class: "stamp-dot" + (e.winter ? " w" : "") }), two(rank(peak)), e.winter ? " · winter" : ""),
      h("span", { class: "peak-foot" },
        h("span", { class: "peak-info" }, h("b", { class: "peak-name" }, peak.name), h("span", { class: "peak-who" }, lastAndCount(e))),
        h("span", { class: "peak-elev" }, peak.elev.toLocaleString() + " ft")));
  }

  function view() {
    var hikers = App.hikers(), me = Data.state.me;
    if (filter !== "all" && !hikers.some(function (p) { return p.id === filter; })) filter = "all";
    // Chips: All, You, then everyone else, most peaks first.
    var order = hikers.slice().sort(function (a, b) {
      if (a.id === me) return -1; if (b.id === me) return 1;
      return Rules.personStats(Data.state, b.id).count - Rules.personStats(Data.state, a.id).count;
    });
    var list = h("section", { class: "peak-list", "aria-label": "Bagged peaks" });
    var chips = h("nav", { class: "chips filter-row", "aria-label": "Whose peaks" });
    function draw() {
      U.clear(chips); U.clear(list);
      [{ id: "all", name: "All" }].concat(order).forEach(function (p) {
        chips.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(filter === p.id),
          onclick: function () { filter = p.id; draw(); } }, p.id === "all" ? "All" : firstName(p)));
      });
      var t = tally(filter === "all" ? hikers : hikers.filter(function (p) { return p.id === filter; }));
      var got = PEAKS.filter(function (k) { return t[k.id]; });
      sub.textContent = got.length + (got.length === 1 ? " peak" : " peaks") + (filter === "all" ? " bagged by the crew" : "");
      if (!got.length) list.appendChild(h("p", { class: "empty" }, "No peaks yet."));
      got.forEach(function (k) { list.appendChild(card(k, t[k.id])); });
    }
    var sub = h("span", { class: "caps" }, " "), head = App.top("High Peaks", sub);
    draw();
    return { top: head, body: h("main", { class: "screen peaks" }, chips, list,
      Data.demo ? h("p", { class: "fine" }, "DEMO: made-up hikers. Nothing here is saved to the sheet.") : null) };
  }
  return { view: view };
})();
