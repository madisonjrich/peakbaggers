// @ts-check
// TRIPS (owner's layout, Dec 9 2026). One list of trip photo cards, used twice: the crew's TRIPS tab (every trip)
// and a hiker's PAST TRIPS page (only their trips). Both have the same SORT / FILTER panel.
// A trip tile: photo, date, star and winter mark top right, every peak's name, and the heads of who went.
// The TRIP CARD (open) is js/screens/tripcard.js. card() is the short version shown inside a peak card.
var Trips = (function () {
  "use strict";
  var h = U.h;
  /** Sort and filter choices. @typedef {{ sort: string, with: Id, peak: string, year: string, winter: boolean, key: boolean }} Pick */
  /** @type {Pick} */
  var BLANK = { sort: "newest", with: "", peak: "", year: "", winter: false, key: false };
  // Sort and filter choices, kept while the app is open (one set for whichever list you're looking at)
  var pick = Object.assign({}, BLANK);

  /** @param {Id} id */
  function tripOf(id) { return Data.state.trips.filter(function (x) { return x.id === id; })[0]; }
  /** @param {Id} tripId @returns {Id[]} */
  function whoOn(tripId) {
    var t = tripOf(tripId);
    if (t && (U.isPlan(t) || U.isOther(t))) return String(t.going || "").split(",").filter(Boolean); // a plan: who's going; an other trip: who went
    return Rules.live(Data.state.climbs).filter(function (c) { return c.trip === tripId; }).map(function (c) { return c.person; })
      .filter(function (v, i, a) { return a.indexOf(v) === i; });
  }
  /** @param {Trip} t */
  function peakNames(t) { return U.hikedPeaks(t.id).map(function (x) { return x.peak.short; }).join(", ") || "Trip"; } // in hiking order (owner, Dec 14 2026)
  /** @param {Trip} t */
  function winter(t) { return Rules.isWinter(t.start) === true; }

  // Trips that are key events: starred by hand, or found by the rules (first peak, 46th, ...).
  // personId: only that hiker's own key events (their Past trips page), the same ones keyLines shows.
  /** @param {Id} [personId] */
  function keyTrips(personId) {
    /** @type {Record<Id, boolean>} */ var k = {};
    events(personId).forEach(function (ev) { k[ev.trip] = true; });
    return k;
  }
  /** @param {Id} [personId] */
  function events(personId) {
    return Rules.keyEvents(Data.state, function (id) { return U.peak(id).short; })
      .filter(function (ev) { return !personId || (ev.kind === "star" ? !ev.keyFor.length || ev.keyFor.indexOf(personId) >= 0 : ev.person === personId); });
  }

  // A snowflake drawn as a picture, in the map's winter blue: marks a winter trip.
  /** @param {number} [size] @param {string} [colour] */
  function snow(size, colour) { // colour: optional stroke colour (default the map's winter blue)
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", String(size || 16)); s.setAttribute("height", String(size || 16));
    s.setAttribute("class", "snow"); s.setAttribute("aria-hidden", "true");
    // Six arms, each with two pairs of branches (round 2, owner Dec 9 2026: the first try didn't read as a snowflake).
    var d = "";
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 3, c = Math.cos(a), s2 = Math.sin(a);
      /** @param {number} x @param {number} y */
      var pt = function (x, y) { return (12 + x * c - y * s2).toFixed(2) + " " + (12 + x * s2 + y * c).toFixed(2); };
      d += "M12 12L" + pt(0, -10.5) + "M" + pt(0, -5) + "L" + pt(-3, -7.8) + "M" + pt(0, -5) + "L" + pt(3, -7.8) +
        "M" + pt(0, -8) + "L" + pt(-2, -9.8) + "M" + pt(0, -8) + "L" + pt(2, -9.8);
    }
    p.setAttribute("d", d);
    p.setAttribute("stroke", colour || "#3A9FD8"); p.setAttribute("stroke-width", "1.7"); p.setAttribute("stroke-linejoin", "round"); p.setAttribute("stroke-linecap", "round"); p.setAttribute("fill", "none");
    s.appendChild(p); return s;
  }

  // The picture behind a trip: its first trip photo if the crew added one, else its tallest peak's photo.
  /** @param {Trip} t */
  function stockOf(t) { var top = U.tripPeaks(t.id)[0]; return top && typeof PHOTOS !== "undefined" && PHOTOS[top.id] ? top : null; }
  /** @param {Trip} t @param {(url: string) => void} use */
  function withTripPhoto(t, use) {
    var first = TripPhotos.ordered(t)[0]; // the photo picked for the trip card, else the first one added
    if (first) Photos.url(first).then(use).catch(function () { /* no signal: keep the peak photo */ });
  }

  // ---------- Sort and filter ----------
  /** @param {Id} tripId */
  function tallest(tripId) { var p = U.tripPeaks(tripId)[0]; return p ? p.elev : 0; }
  /** @param {Id} [personId] */
  function chosen(personId) {
    var s = Data.state, key = keyTrips(personId);
    /** @type {Record<Id, boolean>} */ var on = {};
    (personId ? Rules.climbsOf(s, personId) : Rules.liveClimbs(s)).forEach(function (c) { on[c.trip] = true; });
    // Plans show in the list too, marked "Upcoming" or "Planned" (owner, Dec 9 2026); on a hiker's page, if they're going.
    s.trips.forEach(function (t) { if (U.isPlan(t) && (!personId || String(t.going || "").split(",").indexOf(personId) >= 0)) on[t.id] = true; });
    var list = s.trips.filter(function (t) { return on[t.id] && t.deleted !== "Y"; });
    if (pick.with) list = list.filter(function (t) { return whoOn(t.id).indexOf(pick.with) >= 0; });
    if (pick.peak) list = list.filter(function (t) { return U.tripPeaks(t.id).some(function (p) { return p.id === pick.peak; }); });
    if (pick.year) list = list.filter(function (t) { return (t.start || "").slice(0, 4) === pick.year; });
    if (pick.winter) list = list.filter(winter);
    if (pick.key) list = list.filter(function (t) { return key[t.id]; });
    /** @param {Trip} t */
    var when = function (t) { return Rules.precisionOf(t.start) === "unknown" ? "" : Rules.sortKey(t.start); };
    /** @type {Record<string, (a: Trip, b: Trip) => number>} */
    var by = {
      newest: function (a, b) { var ka = when(a), kb = when(b); return kb < ka ? -1 : kb > ka ? 1 : 0; }, // undated last
      oldest: function (a, b) { var ka = when(a) || "~", kb = when(b) || "~"; return ka < kb ? -1 : ka > kb ? 1 : 0; },
      tallest: function (a, b) { return tallest(b.id) - tallest(a.id); },
      az: function (a, b) { return peakNames(a) < peakNames(b) ? -1 : 1; }
    };
    return list.sort(by[pick.sort] || by.newest);
  }
  function filtering() { return !!(pick.with || pick.peak || pick.year || pick.winter || pick.key); }

  // The SORT / FILTER panel. redraw() refreshes the list behind it.
  /** @param {Id | undefined} personId @param {() => void} redraw */
  function chooser(personId, redraw) {
    /** @type {Record<string, boolean>} */ var years = {};
    chosenYears(personId).forEach(function (y) { years[y] = true; });
    /** @param {string[][]} options @param {() => string} value @param {(v: string) => void} set */
    function chips(options, value, set) {
      return h("div", { class: "chips" }, options.map(function (o) {
        return h("button", { type: "button", class: "chip", "aria-pressed": String(value() === o[0]), onclick: /** @param {MouseEvent} e */ function (e) {
          set(value() === o[0] && o[0] !== pick.sort ? "" : o[0]);
          Array.prototype.forEach.call(/** @type {HTMLElement} */ (/** @type {HTMLElement} */ (e.currentTarget).parentNode).children, /** @param {Element} b @param {number} i */ function (b, i) { b.setAttribute("aria-pressed", String(value() === options[i][0])); });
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
      chips(App.hikers().filter(function (p) { return p.id !== personId; }).map(function (p) { return [p.id, p.trail || p.name]; }), function () { return pick.with; }, function (v) { pick.with = v; }),
      h("h3", { class: "mt caps" }, "Peak"), peakSel,
      h("h3", { class: "mt caps" }, "Year"),
      chips(Object.keys(years).sort().reverse().map(function (y) { return [y, y]; }), function () { return pick.year; }, function (v) { pick.year = v; }),
      h("h3", { class: "mt caps" }, "Only"),
      chips([["winter", "Winter"], ["key", "Key events"]], function () { return pick.winter ? "winter" : pick.key ? "key" : ""; },
        function (v) { pick.winter = v === "winter"; pick.key = v === "key"; }),
      h("div", { class: "row mt" },
        h("button", { class: "btn light grow", onclick: function () { pick = Object.assign({}, BLANK); redraw(); close(); } }, "Clear"),
        h("button", { class: "btn grow", onclick: function () { close(); } }, "Done"))));
  }
  /** @param {Id} [personId] */
  function chosenYears(personId) {
    /** @type {Record<string, boolean>} */ var y = {};
    (personId ? Rules.climbsOf(Data.state, personId) : Rules.liveClimbs(Data.state)).forEach(function (c) { if (c.date) y[c.date.slice(0, 4)] = true; });
    return Object.keys(y);
  }

  // ---------- The list ----------
  /** @param {Trip} t @param {Id | undefined} personId @param {Record<Id, boolean>} key */
  function tile(t, personId, key) {
    var top = stockOf(t), who = whoOn(t.id).map(App.person);
    var img = top ? h("img", { class: "peak-photo", src: "img/peaks/" + top.id + ".jpg", alt: "", loading: "lazy" })
      : h("div", { class: "peak-photo no-photo" }, U.tripPeaks(t.id)[0] ? PeakArt.hero(U.tripPeaks(t.id)[0]) : null);
    withTripPhoto(t, function (u) { if (img instanceof HTMLImageElement) img.src = u; });
    return h("button", { type: "button", class: "peak-tile trip-tile",
      "aria-label": (t.title ? t.title + ". " : "") + U.tripTitle(t) + ". " + who.map(function (p) { return p.trail || p.name; }).join(", ") + "." + (U.isPlan(t) ? " " + planWord(t) + "." : "") + (key[t.id] ? " Key event." : "") + (winter(t) ? " Winter." : ""),
      onclick: function () { open(t.id, personId); } },
      img, h("span", { class: "peak-shade" }),
      // Snowflake right after the date; the star moved to the key-event lines (owner, Dec 9 2026, round 19).
      // Top row: date on the left, nickname on the right (owner, Dec 18 2026). An upcoming trip's badge sits after the
      // date; the 46er patches sit under the nickname.
      h("span", { class: "trip-top" },
        h("span", { class: "peak-stamp" }, t.start ? U.niceDate(t.start) : "Date unknown", winter(t) ? h("span", { class: "stamp-snow" }, snow(16)) : null,
          U.isPlan(t) ? h("span", { class: "plan-badge inline" }, planWord(t)) : null),
        h("span", { class: "trip-top-r" }, t.title ? h("b", { class: "trip-nick wrap" }, nick(t)) : null,
          U.isPlan(t) ? null : finishPatch(t, personId, "on-tile"))),
      h("span", { class: "peak-foot" },
        // Peaks on the left, who went on the right of the same line (wraps under when there's no room; owner, Dec 18 2026).
        h("span", { class: "peak-info" },
          h("span", { class: "trip-line1" }, h("span", { class: "peak-name wrap" }, peakNames(t)),
            who.length ? Faces.row(who) : null),
          keyLines(t, personId))));
  }

  // The 46er patch on a trip that holds someone's 46th peak (owner, Dec 16 2026), on its button and on its card. The
  // winter rocker goes under it when the trip finished someone's winter 46. One patch for each person who finished on
  // the trip (owner, Dec 16 2026), in the order they reached it, overlapping a little like a stack of patches.
  // The pictures come from the owner's Drive (Photos.patch; never in the public repo): with none there (no signal, or
  // the public demo) nothing shows.
  // personId: only count that hiker's own finish (their Past trips page).
  /** @param {Trip} t @param {Id | undefined} personId @param {string} cls */
  function finishPatch(t, personId, cls) {
    if (U.isPlan(t)) return null;
    var evs = events(personId).filter(function (ev) { return ev.trip === t.id && (ev.kind === "finish" || ev.kind === "winter46"); });
    if (!evs.length) return null;
    /** @type {Id[]} */ var people = [];
    evs.forEach(function (ev) { if (ev.kind !== "star" && people.indexOf(ev.person) < 0) people.push(ev.person); });
    /** @param {string} name @param {string} c @param {string} alt */
    function img(name, c, alt) {
      var el = h("img", { class: c, alt: alt, hidden: true });
      el.onload = function () { el.hidden = false; };
      el.onerror = function () { el.remove(); };
      Photos.patch(name).then(function (u) { el.src = u; }).catch(function () { el.remove(); });
      return el;
    }
    return h("span", { class: "finish-patches " + cls + (people.length > 2 ? " many" : "") }, people.map(function (id) {
      var who = App.person(id), name = who.trail || who.name;
      var winter46 = evs.some(function (ev) { return ev.kind === "winter46" && ev.person === id; });
      return h("span", { class: "finish-patch" }, img("46r", "finish-46r", "46-R patch: " + name),
        winter46 ? img("winter", "finish-rocker", "Winter 46-R rocker: " + name) : null);
    }));
  }

  // A plan (owner, Dec 9 2026, round 19) is marked "Upcoming" until its first day, then "Planned" (not logged yet).
  /** @param {Trip} t */
  function planWord(t) { return t.start && t.start >= U.today() ? "Upcoming" : "Planned"; }

  // A trip's nickname, in quotes (owner, Dec 9 2026, round 19).
  /** @param {Trip} t */
  function nick(t) { return "\u201C" + t.title + "\u201D"; }

  // The key events of a trip, one line each, on its button (owner, Dec 9 2026): "Birch's first high peak: Cascade".
  // On a hiker's Past trips only their own.
  /** @param {Trip} t @param {Id} [personId] */
  function keyLines(t, personId) {
    if (U.isPlan(t)) return null;
    var evs = events(personId).filter(function (ev) { return ev.trip === t.id; });
    if (!evs.length) return null;
    return h("span", { class: "trip-keys" }, evs.map(function (ev) {
      var who = ev.kind !== "star" && ev.person ? App.person(ev.person) : null, label = ev.kind === "star" ? (t.keyLabel || "Key event") : ev.label;
      // keyEvents words them "Name's first winter peak: Cascade". The app shows the trail name, as a proper
      // possessive ("Nine Lives' first winter peak"), and drops the peak: it's already on the button (owner, Dec 9 2026).
      if (who && ev.kind !== "star" && label.indexOf(who.name + "'s ") === 0) label = U.possessive(who.trail || who.name) + label.slice(who.name.length + 2);
      else if (who && ev.kind !== "star" && label.indexOf(who.name + " ") === 0) label = (who.trail || who.name) + label.slice(who.name.length); // "Ash finished the winter 46"
      if (ev.kind !== "star") label = label.replace(/: [^:]*$/, "");
      return h("span", null, U.star(true, 12), label); // the star is the line's bullet (round 19)
    }));
  }

  // personId: only that hiker's trips (their PAST TRIPS page); none: every trip (the TRIPS tab).
  // which: "other" = the Other trips list (canoe, camping...; js/screens/othertrips.js) instead of the 46 hikes.
  /** @param {Id} [personId] @param {string} [which] */
  function list(personId, which) {
    var other = which === "other";
    return h("div", null, kindSwitch(personId, other), other ? OtherTrips.list(personId) : hikeList(personId));
  }
  // High peaks | Other trips, across the top (owner, Dec 15 2026: "an other trips section ... for non peak bagging
  // trips"). Switching replaces the page, so one swipe back still returns to where you came from.
  /** @param {Id | undefined} personId @param {boolean} other */
  function kindSwitch(personId, other) {
    var base = personId ? "#person/" + personId + "/trips" : "#trips";
    return h("nav", { class: "trip-switch", "aria-label": "Which trips" }, [["", "High peaks"], ["/other", "Other trips"]].map(function (t) {
      var href = base + t[0];
      return h("a", { class: "btn light", href: href, "aria-current": (t[0] === "/other") === other ? "page" : null,
        onclick: function (/** @type {Event} */ e) { e.preventDefault(); if (location.hash !== href) location.replace(href); } }, t[1]);
    }));
  }
  /** @param {Id} [personId] */
  function hikeList(personId) {
    var box = h("div"), rows = h("section", { class: "peak-list", "aria-label": "Trips" });
    var btn = h("button", { type: "button", class: "chip", onclick: function () { chooser(personId, draw); } }, "Sort / filter");
    var count = h("span", { class: "page-hint" }); // same top line as Crew and Scoops (owner, Dec 11 2026)
    function draw() {
      U.clear(rows);
      var trips = chosen(personId), key = keyTrips(personId);
      btn.setAttribute("aria-pressed", String(filtering() || pick.sort !== "newest"));
      count.textContent = filtering() ? trips.length + " shown" : trips.length + (trips.length === 1 ? " trip" : " trips");
      if (!trips.length) rows.appendChild(h("p", { class: "empty" }, filtering() ? "No trips match." : "No trips logged yet."));
      trips.forEach(function (t) { rows.appendChild(tile(t, personId, key)); });
    }
    draw();
    box.appendChild(h("div", { class: "row between list-tools" }, count, btn));
    box.appendChild(rows);
    return box;
  }

  /** @returns {View} */
  /** @param {string[]} [args] */
  function view(args) { return { top: App.top("Trips"), body: h("main", { class: "screen peaks" }, list(undefined, args && args[0])) }; }

  // ---------- The trip card: js/screens/tripcard.js ----------
  /** @param {Id} tripId @param {Id} [personId] */
  function open(tripId, personId) { TripCard.open(tripId, personId); }

  // Add photos button (on the trip card).
  /** @param {Trip} t @param {() => void} reopen */
  function addPhotos(t, reopen) {
    var me = Data.state.me;
    if (!me) return null;
    var pick = h("input", { type: "file", accept: "image/*", multiple: "multiple", "aria-hidden": "true", tabindex: "-1" });
    var btn = h("button", { type: "button", class: "btn light", onclick: function () { pick.click(); } }, "Add photos");
    pick.addEventListener("change", function () {
      if (!pick.files || !pick.files.length) return;
      btn.disabled = true; btn.textContent = U.sentCount(0, pick.files.length);
      Photos.saveTrip(me, t.id, pick.files, function (d, n) { btn.textContent = U.sentCount(d, n); }).then(reopen, function (e) {
        btn.disabled = false; btn.textContent = "Add photos";
        App.toast(e && e.name === "TypeError" ? "No signal. Try again when you have signal." : (e && e.message) || "That didn't work.");
      });
    });
    return h("span", null, pick, btn);
  }

  // The short version, inside a peak card: nickname or peaks and date, star, who went, notes.
  /** @param {Id} tripId @param {Id} [personId] */
  function card(tripId, personId) {
    var s = Data.state, t = tripOf(tripId);
    if (!t) return null;
    var who = whoOn(tripId), notes = Rules.live(s.notes).filter(function (n) { return n.trip === tripId && (!personId || n.person === personId); });
    return h("button", { type: "button", class: "card mt trip-mini", onclick: function () { open(tripId, personId); } },
      h("h3", { class: "trip-title" }, keyTrips()[tripId] ? U.star(true) : null, t.title ? t.title + " · " + U.tripTitle(t) : U.tripTitle(t)),
      h("p", { class: "small" }, Faces.row(who.map(App.person)), " ", who.map(function (id) { return App.person(id).trail || App.person(id).name; }).join(", ")),
      notes.map(function (n) { return h("p", { class: "note small" }, h("b", null, (App.person(n.person).trail || App.person(n.person).name) + ": "), n.text); }));
  }

  return { card: card, list: list, view: view, open: open, snow: snow, whoOn: whoOn, keyTrips: keyTrips, events: events, stockOf: stockOf,
    winter: winter, nick: nick, peakNames: peakNames, addPhotos: addPhotos, finishPatch: finishPatch };
})();
