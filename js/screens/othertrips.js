// @ts-check
// OTHER TRIPS (owner, Dec 15 2026: "an other trips section with notes and photos for non peak bagging trips, like my
// canoe trip or camping and kayaking trips"). A Trips row with status "other": no peaks, so it never counts toward
// the 46, a badge or the map's bagged peaks.
// - list(): the Other trips list, under the High peaks | Other trips switch on the Trips tab and a hiker's Past trips.
//   Same photo tiles and Sort / filter panel as the 46 hikes, sorted and filtered its own way (kind instead of peak).
// - open(): the trip card: photos, nickname, dates, what kind, where, who went, stayed at, scoops, notes, Add photos,
//   Edit trip. Press and hold a line to change it, as on a hike's card (js/screens/tripcard.js lends those pieces).
// Logging or editing one: js/screens/otherlog.js (#other, #other/ID).
var OtherTrips = (function () {
  "use strict";
  var h = U.h;
  /** @typedef {{ sort: string, with: Id, kind: string, year: string }} Pick */
  /** @type {Pick} */ var BLANK = { sort: "newest", with: "", kind: "", year: "" };
  var pick = Object.assign({}, BLANK); // kept while the app is open, apart from the 46 hikes' choices

  // ---------- Line drawings, one per kind (shown when a trip has no photos yet) ----------
  // Drawn by Claude for this app: plain strokes in the muted grey, like the peak outlines. viewBox 0 0 120 64.
  /** @type {Record<string, string>} */
  var ART = {
    canoe: "M6 34C30 52 90 52 114 34 M6 34C40 39 80 39 114 34 M6 34c-2-4 0-8 4-9 M114 34c2-4 0-8-4-9 M40 38v6 M80 38v6 M46 14 94 26 M46 14c-6-3-15-3-16 0s8 5 16 0z M94 26l1 4 M91 25l6 2 M2 60h116",
    kayak: "M4 38C36 47 84 47 116 38C84 31 36 31 4 38z M50 37c0-3 20-3 20 0 M28 14l64 40 M28 14c-6-4-12-3-12 0s7 5 12 0z M92 54c6 4 12 3 12 0s-7-5-12 0z M2 58h116",
    camp: "M18 52 60 10l42 42z M60 10v42 M50 52l10-18 10 18 M60 10l-6-6 M60 10l6-6 M4 52h112 M96 18a6 6 0 1 0 .01 0",
    backpack: "M40 16h40a8 8 0 0 1 8 8v30a4 4 0 0 1-4 4H36a4 4 0 0 1-4-4V24a8 8 0 0 1 8-8z M50 16V9a10 6 0 0 1 20 0v7 M32 30c10 6 46 6 56 0 M48 40h24v12H48z M32 58v4 M88 58v4",
    other: "M10 58c20-4 24-14 40-18s28-4 34-14 10-16 26-20 M4 58h12 M104 6h12 M30 50l2-4 M58 38l2-4 M86 22l2-4"
  };
  /** The drawing for a trip's first kind. @param {string | undefined} kind @param {number} [height] */
  function art(kind, height) {
    var k = String(kind || "").split(",").filter(function (x) { return ART[x]; })[0] || "other";
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    s.setAttribute("viewBox", "0 0 120 64"); s.setAttribute("class", "kind-art"); s.setAttribute("aria-hidden", "true");
    if (height) s.setAttribute("height", String(height));
    p.setAttribute("d", ART[k]); p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor");
    p.setAttribute("stroke-width", "1.6"); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round");
    p.setAttribute("vector-effect", "non-scaling-stroke");
    s.appendChild(p); return s;
  }

  // ---------- Bonus-list stops done on a trip (owner, Dec 15 2026) ----------
  // Every stop on the bonus lists (data/bonuslists.js, data/challenges.js) except the 46, which are logged as hikes.
  // A stop on several lists is one entry (same key, see js/bonusrules.js), with the lists it's on.
  /** @typedef {{ key: string, name: string, elev: number, lists: BonusList[] }} Stop */
  /** @type {Stop[] | null} */ var stopList = null;
  /** @type {Record<string, Stop>} */ var stopByKey = {};
  /** @returns {Stop[]} */
  function stops() {
    if (stopList) return stopList;
    var out = /** @type {Stop[]} */ ([]);
    (typeof BONUS_LISTS === "undefined" ? [] : BONUS_LISTS).forEach(function (l) {
      l.peaks.forEach(function (pk) {
        var k = BonusRules.itemKey(l, pk);
        if (BonusRules.forty6(k)) return;
        var s = stopByKey[k];
        if (!s) { s = stopByKey[k] = { key: k, name: pk[0], elev: pk[1], lists: [] }; out.push(s); }
        if (s.lists.indexOf(l) < 0) s.lists.push(l);
      });
    });
    return (stopList = out.sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; }));
  }
  /** @param {string} k @returns {Stop | undefined} */
  function stop(k) { stops(); return stopByKey[k]; }
  /** A trip's bonus stops, in the order saved. @param {Trip} t @returns {Stop[]} */
  function tripStops(t) {
    return String(t.bonus || "").split(",").map(stop).filter(function (s) { return !!s; }).map(function (s) { return /** @type {Stop} */ (s); });
  }
  /** "Ampersand Mountain, Baker Mountain" (the trip's name when it has no nickname). @param {Trip} t */
  function stopNames(t) { return tripStops(t).map(function (s) { return s.name; }).join(", "); }
  // The stops a hiker has done on trips they went on: key -> the earliest such trip. Any saved trip counts: an other
  // trip, or a 46 hike with a fire tower on the same outing (owner, Dec 17 2026; js/triplinks.js).
  /** @param {Id} personId @returns {Record<string, Trip>} */
  function bonusFor(personId) {
    /** @type {Record<string, Trip>} */ var got = {};
    Data.state.trips.filter(function (t) {
      return t.bonus && t.deleted !== "Y" && !U.isPlan(t) && Trips.whoOn(t.id).indexOf(personId) >= 0;
    }).forEach(function (t) {
      String(t.bonus || "").split(",").filter(Boolean).forEach(function (k) {
        var had = got[k];
        if (!had || (t.start && (!had.start || Rules.sortKey(t.start) < Rules.sortKey(had.start)))) got[k] = t;
      });
    });
    return got;
  }

  /** @param {OtherTrip} t */
  function name(t) { return t.title ? Trips.nick(t) : U.otherName(t); }
  /** @param {Id} [personId] @returns {OtherTrip[]} */
  function all(personId) {
    return /** @type {OtherTrip[]} */ (Data.state.trips.filter(function (t) {
      return U.isOther(t) && t.deleted !== "Y" && (!personId || Trips.whoOn(t.id).indexOf(personId) >= 0);
    }));
  }

  // ---------- Sort and filter ----------
  /** @param {Id} [personId] */
  function chosen(personId) {
    var list = all(personId);
    if (pick.with) list = list.filter(function (t) { return Trips.whoOn(t.id).indexOf(pick.with) >= 0; });
    if (pick.kind) list = list.filter(function (t) { return String(t.kind || "").split(",").indexOf(pick.kind) >= 0; });
    if (pick.year) list = list.filter(function (t) { return (t.start || "").slice(0, 4) === pick.year; });
    /** @param {Trip} t */
    var when = function (t) { return Rules.precisionOf(t.start) === "unknown" ? "" : Rules.sortKey(t.start); };
    /** @type {Record<string, (a: OtherTrip, b: OtherTrip) => number>} */
    var by = {
      newest: function (a, b) { var ka = when(a), kb = when(b); return kb < ka ? -1 : kb > ka ? 1 : 0; }, // undated last
      oldest: function (a, b) { var ka = when(a) || "~", kb = when(b) || "~"; return ka < kb ? -1 : ka > kb ? 1 : 0; },
      az: function (a, b) { var na = name(a).replace(/\W/g, "").toLowerCase(), nb = name(b).replace(/\W/g, "").toLowerCase(); return na < nb ? -1 : na > nb ? 1 : 0; }
    };
    return list.sort(by[pick.sort] || by.newest);
  }
  function filtering() { return !!(pick.with || pick.kind || pick.year); }

  /** @param {Id | undefined} personId @param {() => void} redraw */
  function chooser(personId, redraw) {
    /** @param {string[][]} options @param {() => string} value @param {(v: string) => void} set */
    function chips(options, value, set) {
      return h("div", { class: "chips" }, options.map(function (o) {
        return h("button", { type: "button", class: "chip", "aria-pressed": String(value() === o[0]), onclick: /** @param {MouseEvent} e */ function (e) {
          set(value() === o[0] && o[0] !== pick.sort ? "" : o[0]);
          Array.prototype.forEach.call(/** @type {HTMLElement} */ (/** @type {HTMLElement} */ (e.currentTarget).parentNode).children, /** @param {Element} b @param {number} i */ function (b, i) { b.setAttribute("aria-pressed", String(value() === options[i][0])); });
          redraw(); } }, o[1]);
      }));
    }
    /** @type {Record<string, boolean>} */ var years = {};
    /** @type {Record<string, boolean>} */ var kinds = {};
    all(personId).forEach(function (t) {
      if (Rules.precisionOf(t.start) !== "unknown") years[t.start.slice(0, 4)] = true;
      String(t.kind || "").split(",").forEach(function (k) { kinds[k] = true; });
    });
    var close = App.sheet("Sort and filter", h("div", null,
      h("h3", { class: "caps" }, "Sort"),
      chips([["newest", "Newest"], ["oldest", "Oldest"], ["az", "A to Z"]], function () { return pick.sort; }, function (v) { pick.sort = v || "newest"; }),
      h("h3", { class: "mt caps" }, "With"),
      chips(App.hikers().filter(function (p) { return p.id !== personId; }).map(function (p) { return [p.id, p.trail || p.name]; }), function () { return pick.with; }, function (v) { pick.with = v; }),
      h("h3", { class: "mt caps" }, "Kind"),
      chips(U.OTHER_KINDS.filter(function (k) { return kinds[k[0]]; }), function () { return pick.kind; }, function (v) { pick.kind = v; }),
      h("h3", { class: "mt caps" }, "Year"),
      chips(Object.keys(years).sort().reverse().map(function (y) { return [y, y]; }), function () { return pick.year; }, function (v) { pick.year = v; }),
      h("div", { class: "row mt" },
        h("button", { class: "btn light grow", onclick: function () { pick = Object.assign({}, BLANK); redraw(); close(); } }, "Clear"),
        h("button", { class: "btn grow", onclick: function () { close(); } }, "Done"))));
  }

  // ---------- The list ----------
  /** @param {OtherTrip} t @param {Id | undefined} personId */
  function tile(t, personId) {
    var who = Trips.whoOn(t.id).map(App.person), first = TripPhotos.ordered(t)[0], kinds = U.kindLabel(t.kind);
    var img = first ? h("img", { class: "peak-photo", alt: "", loading: "lazy" }) : h("div", { class: "peak-photo no-photo kind-photo" }, art(t.kind));
    if (first && img instanceof HTMLImageElement) { var im = img; Photos.url(first).then(function (u) { im.src = u; }).catch(function () { /* no signal: stays dark */ }); }
    return h("button", { type: "button", class: "peak-tile trip-tile other-tile",
      "aria-label": name(t) + ". " + (kinds ? kinds + ". " : "") + (t.place ? t.place + ". " : "") + (t.start ? U.niceDate(t.start) + ". " : "") +
        who.map(function (p) { return p.trail || p.name; }).join(", ") + ".",
      onclick: function () { open(t.id, personId); } },
      img, h("span", { class: "peak-shade" }),
      h("span", { class: "peak-stamp" }, t.start ? U.niceDate(t.start) : "Date unknown"),
      kinds ? h("span", { class: "kind-badge" }, kinds) : null,
      h("span", { class: "peak-foot" },
        h("span", { class: "peak-info" }, h("b", { class: "trip-nick wrap" }, name(t)),
          t.place || (t.title && t.bonus) ? h("span", { class: "peak-name wrap under" }, [t.title ? stopNames(t) : "", t.place].filter(Boolean).join(" · ")) : null,
          who.length ? Faces.row(who) : null)));
  }

  /** @param {Id} [personId] */
  function list(personId) {
    var box = h("div"), rows = h("section", { class: "peak-list", "aria-label": "Other trips" });
    var btn = h("button", { type: "button", class: "chip", onclick: function () { chooser(personId, draw); } }, "Sort / filter");
    var count = h("span", { class: "page-hint" });
    function draw() {
      U.clear(rows);
      var trips = chosen(personId);
      btn.setAttribute("aria-pressed", String(filtering() || pick.sort !== "newest"));
      count.textContent = filtering() ? trips.length + " shown" : trips.length + (trips.length === 1 ? " trip" : " trips");
      if (!trips.length) rows.appendChild(filtering() ? h("p", { class: "empty" }, "No trips match.")
        : h("div", { class: "empty other-empty" }, art("canoe", 64), h("p", null, "No other trips yet."),
          h("a", { class: "btn wide", href: "#other" }, "Log another trip")));
      trips.forEach(function (t) { rows.appendChild(tile(t, personId)); });
    }
    draw();
    box.appendChild(h("div", { class: "row between list-tools" }, count, btn));
    box.appendChild(rows);
    return box;
  }

  // ---------- The card ----------
  /** @param {Trip} t */
  function fullDays(t) { return Rules.precisionOf(t.start) === "day" && t.end && Rules.precisionOf(t.end) === "day" && t.end > t.start; }

  /** @param {Id} tripId @param {Id} [personId] */
  function open(tripId, personId) {
    var s = Data.state, found = s.trips.filter(function (x) { return x.id === tripId; })[0];
    if (!found || !U.isOther(found)) return;
    var t = found, me = s.me, canEdit = !!me; // anyone on the crew can fix any saved trip (owner, Dec 14 2026)
    var who = Trips.whoOn(tripId), row = TripCard.row;
    var notes = Rules.live(s.notes).filter(function (n) { return n.trip === tripId && (!personId || n.person === personId); });
    var mine = Rules.live(s.notes).filter(function (n) { return n.trip === tripId && n.person === me; })[0];
    var days = t.start ? U.niceDate(t.start) + (t.end && t.end !== t.start ? " to " + U.niceDate(t.end) : "") : "Date unknown";
    function again() { close(); App.redraw(); open(tripId, personId); } // redraw: the list behind shows the edit at once
    function editTrip() { close(); location.hash = "#other/" + tripId; }
    /** @param {number} i */
    function viewPhotos(i) { TripPhotos.viewer(t, i, canEdit, again); }
    var hero = TripPhotos.hero(t, viewPhotos);
    var date = h("p", { class: "trip-date" }, days);
    var kinds = U.kindLabel(t.kind);
    var kindRow = row("Kind", kinds || h("span", { class: "quiet" }, "Not added"), "edit-kind");
    var placeRow = row("Where", t.place || h("span", { class: "quiet" }, "Not added"), "edit-place");
    var whoRow = row("Who went", TripCard.faces(t, who), "edit-who");
    // Bonus-list peaks done on the trip, and trips linked to this one (owner, Dec 17 2026; js/triplinks.js).
    var viewer = personId || me;
    var bonusRow = TripLinks.bonusRow(t, viewer);
    var linkRow = TripLinks.linkRow(t, function (id) { close(); TripCard.open(id, personId); });
    var stayed = TripCard.stayedRow(t, canEdit), scoops = TripCard.scoopsRow(t);
    var n = fullDays(t) ? Math.round((new Date(t.end + "T12:00:00").getTime() - new Date(t.start + "T12:00:00").getTime()) / 864e5) + 1 : 0;
    // Add your note: anyone on the crew can write their own note on any trip.
    var addNote = me && !mine && !personId ? h("button", { class: "btn light", onclick: function () {
      TripCard.editNote({ id: U.newId(), trip: t.id, person: me, text: "" }, again);
    } }, "Add your note") : null;
    var close = App.sheet(name(t), h("div", null,
      date,
      hero ? null : h("div", { class: "kind-hero" }, art(t.kind)),
      h("div", { class: "sheet-stats" }, kindRow, bonusRow, placeRow, whoRow, linkRow, stayed, scoops,
        n ? row("Days", n + " days, " + (n - 1) + (n === 2 ? " night" : " nights")) : null),
      notes.length ? h("div", { class: "trip-notes" }, h("h3", { class: "notes-head" }, personId ? "Notes" : "Trip notes"),
        notes.map(function (x) { return TripCard.noteBlock(x, again); })) : null,
      TripPhotos.strip(t, viewPhotos),
      h("div", { class: "row photo-btns trip-btns" }, Trips.addPhotos(t, again), addNote,
        canEdit ? h("button", { class: "btn light", onclick: editTrip }, "Edit trip") : null),
      canEdit ? h("p", { class: "fine trip-fine" }, "Press and hold a line to change it.") : null), "peak-sheet trip-sheet other-sheet" + (hero ? " has-hero" : ""));
    var panel = close.panel;
    if (hero) { panel.insertBefore(hero.el, panel.firstChild); TripPhotos.caption(hero.el, panel, date); }
    if (canEdit) {
      var title = /** @type {HTMLElement} */ (panel.querySelector("h2"));
      U.longPress(title, function () { TripCard.editNick(t, again); });
      [date, kindRow, placeRow, whoRow].forEach(function (el) { U.longPress(el, editTrip); });
      if (bonusRow) U.longPress(bonusRow, function () { TripLinks.editBonus(t, again); });
      if (linkRow) U.longPress(linkRow, function () { TripLinks.editLinks(t, again); });
      if (stayed) U.longPress(stayed, function () { TripCard.editStayed(t, again); });
      U.longPress(scoops, function () { close(); location.hash = "#scoops/" + tripId; });
    }
  }

  return { list: list, open: open, art: art, name: name, stops: stops, stop: stop, stopNames: stopNames, tripStops: tripStops, bonusFor: bonusFor };
})();
