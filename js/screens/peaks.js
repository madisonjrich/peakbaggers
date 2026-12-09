// PEAKS: one hiker's page of all 46 peaks (#person/ID/peaks). Owner's layout, Dec 9 2026: built like the Scoops
// flavor list, one slim button per peak with its photo zoomed in behind it; peaks not climbed yet are grey.
// Filter (All / Bagged / Not yet / Winter) and sort (Tallest / A to Z / Last climbed / Most climbs) sit at the top.
// Tap a peak for the peak card (js/screens/peakcard.js).
var Peaks = (function () {
  "use strict";
  var h = U.h;
  var pick = { show: "all", sort: "tallest" }; // kept while the app is open

  function photo(peak) { return typeof PHOTOS !== "undefined" && PHOTOS[peak.id]; }
  function two(n) { return (n < 10 ? "0" : "") + n; }

  // When this hiker last climbed each peak (a climb with no known date only counts if there's nothing better).
  function lastClimb(personId) {
    var last = {};
    Rules.climbsOf(Data.state, personId).forEach(function (c) {
      var known = Rules.precisionOf(c.date) !== "unknown", had = last[c.peak] && Rules.precisionOf(last[c.peak]) !== "unknown";
      if (!last[c.peak] || (known && (!had || Rules.sortKey(c.date) > Rules.sortKey(last[c.peak])))) last[c.peak] = c.date || "?";
    });
    return last;
  }

  function chips(options, key, draw) {
    return h("div", { class: "chips" }, options.map(function (o) {
      return h("button", { type: "button", class: "chip", "aria-pressed": String(pick[key] === o[0]), onclick: function (e) {
        pick[key] = o[0];
        Array.prototype.forEach.call(e.currentTarget.parentNode.children, function (b, i) { b.setAttribute("aria-pressed", String(pick[key] === options[i][0])); });
        draw();
      } }, o[1]);
    }));
  }

  function rowFor(peak, st, last, person) {
    var times = st.tally[peak.id] || 0, w = !!st.winter[peak.id], ph = photo(peak);
    var right = times ? (last[peak.id] && last[peak.id] !== "?" ? U.niceDate(last[peak.id]) + " · " : "") + times + "×" : "Not yet";
    var b = h("button", { type: "button", class: "pic-row" + (ph ? " pic" : "") + (times ? "" : " todo"),
      "aria-label": peak.name + ", " + peak.elev.toLocaleString() + " feet. " + (times ? "Climbed " + times + (times > 1 ? " times" : " time") + (w ? ", in winter too" : "") : "Not climbed yet") + ".",
      onclick: function () { PeakCard.open(person, peak); } },
      h("i", { class: "stamp-dot" + (w ? " w" : "") + (times ? "" : " off"), "aria-hidden": "true" }),
      h("span", { class: "grow" }, h("span", { class: "rank" }, two(PEAKS.indexOf(peak) + 1)), " ", peak.name),
      h("span", { class: "rating" }, right));
    if (ph) b.style.backgroundImage = "linear-gradient(90deg, rgba(14,15,19,.55), rgba(14,15,19,.15) 55%, rgba(14,15,19,.35)), url(\"" + new URL("img/peaks/" + peak.id + ".jpg", location.href).href + "\")";
    return b;
  }

  function list(person) {
    var st = Rules.personStats(Data.state, person.id), last = lastClimb(person.id);
    var rows = h("div", { class: "pic-rows" }), count = h("span", { class: "small" });
    function draw() {
      U.clear(rows);
      var got = PEAKS.filter(function (p) {
        return pick.show === "bagged" ? st.done[p.id] : pick.show === "todo" ? !st.done[p.id] : pick.show === "winter" ? st.winter[p.id] : true;
      });
      var by = {
        tallest: function (a, b) { return PEAKS.indexOf(a) - PEAKS.indexOf(b); },
        az: function (a, b) { return a.name < b.name ? -1 : 1; },
        last: function (a, b) { var ka = last[a.id] && last[a.id] !== "?" ? Rules.sortKey(last[a.id]) : "", kb = last[b.id] && last[b.id] !== "?" ? Rules.sortKey(last[b.id]) : ""; return kb < ka ? -1 : kb > ka ? 1 : PEAKS.indexOf(a) - PEAKS.indexOf(b); },
        most: function (a, b) { return (st.tally[b.id] || 0) - (st.tally[a.id] || 0) || PEAKS.indexOf(a) - PEAKS.indexOf(b); }
      };
      got.sort(by[pick.sort]);
      count.textContent = got.length + " of 46";
      if (!got.length) rows.appendChild(h("p", { class: "empty" }, pick.show === "winter" ? "No winter peaks yet." : "Nothing here yet."));
      got.forEach(function (p) { rows.appendChild(rowFor(p, st, last, person)); });
    }
    draw();
    return h("section", { "aria-label": person.name + "'s peaks" },
      chips([["all", "All"], ["bagged", "Bagged"], ["todo", "Not yet"], ["winter", "Winter"]], "show", draw),
      chips([["tallest", "Tallest"], ["az", "A to Z"], ["last", "Last climbed"], ["most", "Most climbs"]], "sort", draw),
      h("div", { class: "row between list-tools" }, count),
      rows);
  }
  return { list: list };
})();
