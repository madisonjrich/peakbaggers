// TRIPS: the crew's TRIPS screen (a bottom-row tab since Dec 8 2026: every trip as a photo card, newest first),
// one trip as a card (used on hiker pages and the map), and a hiker's PAST TRIPS list with a SORT / FILTER button.
// A trip's name is always its peaks and date. A star marks key events.
var Trips = (function () {
  "use strict";
  var h = U.h;
  // Sort and filter choices, kept while the app is open (one set for whoever's list you're looking at)
  var pick = { sort: "newest", with: "", peak: "", year: "", winter: false, key: false };

  function tripOf(id) { return Data.state.trips.filter(function (x) { return x.id === id; })[0]; }

  // Trips that are key events: starred by hand, or found by the rules (first peak, 46th, ...).
  function keyTrips() {
    var k = {};
    Data.state.trips.forEach(function (t) { if (t.key === "Y") k[t.id] = true; });
    Rules.keyEvents(Data.state, function (id) { return U.peak(id).short; }).forEach(function (ev) { k[ev.trip] = true; });
    return k;
  }

  // One trip, with everyone's notes.
  function card(tripId) {
    var s = Data.state, t = tripOf(tripId);
    if (!t) return null;
    var cs = Rules.live(s.climbs).filter(function (c) { return c.trip === tripId; });
    var who = cs.map(function (c) { return c.person; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var notes = Rules.live(s.notes).filter(function (n) { return n.trip === tripId; });
    var isKey = keyTrips()[tripId];
    return h("div", { class: "card mt" },
      h("h3", { class: "trip-title" }, isKey ? U.star(true) : null, U.tripTitle(t)),
      Rules.isWinter(t.start) === true || t.stayed ? h("p", { class: "small" }, [Rules.isWinter(t.start) === true ? "Winter" : "", t.stayed ? "Stayed at " + t.stayed : ""].filter(Boolean).join(" · ")) : null,
      t.keyLabel ? h("p", { class: "small" }, h("b", null, t.keyLabel)) : null,
      h("p", { class: "small" }, who.map(function (id) { return App.person(id).name; }).join(", ")),
      notes.map(function (n) { return h("p", { class: "note small" }, h("b", null, App.person(n.person).name + ": "), n.text); }),
      who.some(App.canActFor) ? h("button", { class: "btn light mt", onclick: function () { location.hash = "#log/" + tripId; } }, "Edit trip") : null);
  }

  function tallest(tripId) { var p = U.tripPeaks(tripId)[0]; return p ? p.elev : 0; }

  // A hiker's trips after the sort and filter choices.
  function chosen(personId) {
    var s = Data.state, key = keyTrips(), mine = {};
    Rules.climbsOf(s, personId).forEach(function (c) { mine[c.trip] = true; });
    var list = s.trips.filter(function (t) { return mine[t.id] && t.deleted !== "Y"; });
    var people = function (id) { return Rules.live(s.climbs).filter(function (c) { return c.trip === id; }).map(function (c) { return c.person; }); };
    if (pick.with) list = list.filter(function (t) { return people(t.id).indexOf(pick.with) >= 0; });
    if (pick.peak) list = list.filter(function (t) { return U.tripPeaks(t.id).some(function (p) { return p.id === pick.peak; }); });
    if (pick.year) list = list.filter(function (t) { return (t.start || "").slice(0, 4) === pick.year; });
    if (pick.winter) list = list.filter(function (t) { return Rules.isWinter(t.start) === true; });
    if (pick.key) list = list.filter(function (t) { return key[t.id]; });
    var by = {
      newest: function (a, b) { return (b.start || "") < (a.start || "") ? -1 : (b.start || "") > (a.start || "") ? 1 : 0; },
      oldest: function (a, b) { return (a.start || "9") < (b.start || "9") ? -1 : (a.start || "9") > (b.start || "9") ? 1 : 0; },
      tallest: function (a, b) { return tallest(b.id) - tallest(a.id); },
      az: function (a, b) { return U.tripTitle(a) < U.tripTitle(b) ? -1 : 1; }
    };
    return list.sort(by[pick.sort] || by.newest);
  }
  function filtering() { return !!(pick.with || pick.peak || pick.year || pick.winter || pick.key); }

  // The SORT / FILTER panel. redraw() refreshes the list behind it.
  function chooser(personId, redraw) {
    var s = Data.state, years = {};
    Rules.climbsOf(s, personId).forEach(function (c) { if (c.date) years[c.date.slice(0, 4)] = true; });
    function chips(options, value, set) {
      return h("div", { class: "chips" }, options.map(function (o) {
        return h("button", { type: "button", class: "chip", "aria-pressed": String(value() === o[0]), onclick: function (e) {
          set(value() === o[0] && o[0] !== pick.sort ? "" : o[0]);
          Array.prototype.forEach.call(e.currentTarget.parentNode.children, function (b, i) { b.setAttribute("aria-pressed", String(value() === options[i][0])); });
          redraw(); } }, o[1]);
      }));
    }
    var peakSel = h("select", { id: "fpeak", "aria-label": "Peak" }, h("option", { value: "" }, "Any peak"),
      PEAKS.slice().sort(function (a, b) { return a.short < b.short ? -1 : 1; }).map(function (p) { return h("option", { value: p.id, selected: pick.peak === p.id }, p.short); }));
    peakSel.addEventListener("change", function () { pick.peak = peakSel.value; redraw(); });
    var close = App.sheet("Sort and filter", h("div", null,
      h("h3", { class: "caps" }, "Sort"),
      chips([["newest", "Newest"], ["oldest", "Oldest"], ["tallest", "Tallest"], ["az", "A to Z"]], function () { return pick.sort; }, function (v) { pick.sort = v || "newest"; }),
      h("h3", { class: "mt caps" }, "With"),
      chips(App.hikers().filter(function (p) { return p.id !== personId; }).map(function (p) { return [p.id, p.name]; }), function () { return pick.with; }, function (v) { pick.with = v; }),
      h("h3", { class: "mt caps" }, "Peak"), peakSel,
      h("h3", { class: "mt caps" }, "Year"),
      chips(Object.keys(years).sort().reverse().map(function (y) { return [y, y]; }), function () { return pick.year; }, function (v) { pick.year = v; }),
      h("h3", { class: "mt caps" }, "Only"),
      chips([["winter", "Winter"], ["key", "Key events"]], function () { return pick.winter ? "winter" : pick.key ? "key" : ""; },
        function (v) { pick.winter = v === "winter"; pick.key = v === "key"; }),
      h("div", { class: "row mt" },
        h("button", { class: "btn light grow", onclick: function () { pick = { sort: "newest", with: "", peak: "", year: "", winter: false, key: false }; redraw(); close(); } }, "Clear"),
        h("button", { class: "btn grow", onclick: function () { close(); } }, "Done"))));
  }

  // The PAST TRIPS tab: heading with the SORT / FILTER button beside it, then one row per trip.
  function list(personId) {
    var box = h("div"), rows = h("div", { class: "trip-list" });
    var btn = h("button", { type: "button", class: "chip caps", onclick: function () { chooser(personId, draw); } }, "Sort / filter");
    var count = h("span", { class: "small" });
    function draw() {
      U.clear(rows);
      var trips = chosen(personId), key = keyTrips();
      btn.setAttribute("aria-pressed", String(filtering() || pick.sort !== "newest"));
      count.textContent = filtering() ? trips.length + " shown" : "";
      if (!trips.length) rows.appendChild(h("p", { class: "mt" }, filtering() ? "No trips match." : "No trips logged yet."));
      trips.forEach(function (t) {
        rows.appendChild(h("button", { type: "button", class: "trip-row", onclick: function () { App.sheet(U.tripTitle(t), card(t.id)); } },
          key[t.id] ? U.star(true) : h("span", { class: "star-gap" }),
          h("span", { class: "grow" }, U.tripTitle(t))));
      });
    }
    draw();
    box.appendChild(h("div", { class: "row between" }, h("h2", { class: "caps" }, "Trips"), h("span", { class: "row" }, count, btn)));
    box.appendChild(rows);
    return box;
  }

  // The TRIPS screen: every trip the crew has logged, newest first, as a photo card (photo of its tallest peak).
  // Tap one for the trip card with who went and their notes.
  function view() {
    var s = Data.state, key = keyTrips(), all = {};
    Rules.liveClimbs(s).forEach(function (c) { all[c.trip] = true; });
    var trips = s.trips.filter(function (t) { return all[t.id] && t.deleted !== "Y"; })
      .sort(function (a, b) { // newest first; trips with no known date go last
        var ka = Rules.precisionOf(a.start) === "unknown" ? "" : Rules.sortKey(a.start), kb = Rules.precisionOf(b.start) === "unknown" ? "" : Rules.sortKey(b.start);
        return kb < ka ? -1 : kb > ka ? 1 : 0; });
    var list = h("section", { class: "peak-list", "aria-label": "Trips" }, trips.map(function (t) {
      var top = U.tripPeaks(t.id)[0], ph = top && typeof PHOTOS !== "undefined" && PHOTOS[top.id];
      var who = Rules.live(s.climbs).filter(function (c) { return c.trip === t.id; }).map(function (c) { return c.person; })
        .filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (id) { return App.person(id).name; });
      var names = U.tripPeaks(t.id).map(function (p) { return p.short; }).join(", ") || "Trip";
      return h("button", { type: "button", class: "peak-tile trip-tile", "aria-label": U.tripTitle(t) + ". " + who.join(", ") + ".",
        onclick: function () { App.sheet(U.tripTitle(t), card(t.id)); } },
        ph ? h("img", { class: "peak-photo", src: "img/peaks/" + top.id + ".jpg", alt: "", loading: "lazy" })
          : h("div", { class: "peak-photo no-photo" }, top ? PeakArt.hero(top) : null),
        h("span", { class: "peak-shade" }),
        h("span", { class: "peak-stamp" }, key[t.id] ? U.star(true, 14) : null, t.start ? U.niceDate(t.start) : "Date unknown",
          Rules.isWinter(t.start) === true ? " · winter" : ""),
        h("span", { class: "peak-foot" },
          h("span", { class: "peak-info" }, h("b", { class: "peak-name" }, names), h("span", { class: "peak-who" }, who.join(" · ")))));
    }));
    if (!trips.length) list.appendChild(h("p", { class: "empty" }, "No trips logged yet."));
    return { top: App.top("Trips"), body: h("main", { class: "screen peaks" }, list,
      Data.demo ? h("p", { class: "fine" }, "DEMO: made-up hikers. Nothing here is saved to the sheet.") : null) };
  }

  return { card: card, list: list, view: view };
})();
