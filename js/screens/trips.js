// @ts-check
// TRIPS (owner's layout, Dec 9 2026). One list of trip photo cards, used twice: the crew's TRIPS tab (every trip)
// and a hiker's PAST TRIPS page (only their trips). Both have the same SORT / FILTER panel.
// A trip tile: photo, date, star and winter mark top right, every peak's name, and the heads of who went.
// The TRIP CARD (open) is a full panel like the peak card: nickname, peaks, dates, who, where they stayed, notes,
// a few numbers, trip photos and an Add photos button. Opened from a hiker's page it shows only that hiker's
// notes and numbers. card() is the short version shown inside a peak card.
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
    if (t && U.isPlan(t)) return String(t.going || "").split(",").filter(Boolean); // a plan: who's going
    return Rules.live(Data.state.climbs).filter(function (c) { return c.trip === tripId; }).map(function (c) { return c.person; })
      .filter(function (v, i, a) { return a.indexOf(v) === i; });
  }
  /** @param {Trip} t */
  function peakNames(t) { return U.tripPeaks(t.id).map(function (p) { return p.short; }).join(", ") || "Trip"; }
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
    var first = Photos.ofTrip(t.id)[0];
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
      h("span", { class: "peak-stamp" }, t.start ? U.niceDate(t.start) : "Date unknown", winter(t) ? h("span", { class: "stamp-snow" }, snow(16)) : null),
      U.isPlan(t) ? h("span", { class: "plan-badge" }, planWord(t)) : null,
      h("span", { class: "peak-foot" },
        // Nickname first, the peaks climbed underneath (owner, Dec 9 2026, round 17); no nickname = just the peaks.
        h("span", { class: "peak-info" }, t.title ? h("b", { class: "trip-nick wrap" }, nick(t)) : null,
          h("span", { class: "peak-name wrap" + (t.title ? " under" : "") }, peakNames(t)), keyLines(t, personId), who.length ? Faces.row(who) : null)));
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
      if (ev.kind !== "star") label = label.replace(/: [^:]*$/, "");
      return h("span", null, U.star(true, 14), label); // the star is the line's bullet (round 19)
    }));
  }

  // personId: only that hiker's trips (their PAST TRIPS page); none: every trip (the TRIPS tab).
  /** @param {Id} [personId] */
  function list(personId) {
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
  function view() { return { top: App.top("Trips"), body: h("main", { class: "screen peaks" }, list()) }; }

  // ---------- The trip card ----------
  /** @param {string} label @param {Child} value */
  function row(label, value) { return h("div", { class: "stat-row" }, h("span", null, label), h("b", null, value)); }

  // A few numbers. For one hiker: the peaks that were new for them. For the crew: first-time bags added up.
  /** @param {Trip} t @param {Id | undefined} personId @param {Id[]} who */
  function numbers(t, personId, who) {
    var pk = U.tripPeaks(t.id), s = Data.state;
    /** @type {HTMLElement[]} */ var out = [];
    out.push(row("Peak count", String(pk.length)));
    if (pk[0]) out.push(row("Highest", pk[0].short + ", " + pk[0].elev.toLocaleString() + " ft"));
    /** @param {Id} id */
    var firsts = function (id) { var f = Rules.personStats(s, id).first; return pk.filter(function (p) { return f[p.id] && f[p.id].trip === t.id; }).length; };
    if (personId) {
      var n = firsts(personId);
      out.push(row("New for " + (App.person(personId).trail || App.person(personId).name), n ? n + (n === 1 ? " peak" : " peaks") : "none (repeats)"));
    } else {
      var total = who.reduce(function (a, id) { return a + firsts(id); }, 0);
      out.push(row("First-time bags", String(total)));
    }
    return out;
  }

  /** @param {Trip} t */
  function photoStrip(t) {
    var strip = h("div", { class: "trip-photos" });
    Photos.ofTrip(t.id).forEach(function (rec) {
      var im = h("img", { alt: "Trip photo from " + App.person(rec.person).name, loading: "lazy" });
      Photos.url(rec).then(function (u) { im.src = u; }).catch(function () { im.alt = "Photo not loaded (no signal)"; });
      strip.appendChild(im);
    });
    return strip.children.length ? strip : null;
  }

  /** @param {Trip} t @param {() => void} reopen */
  function addPhotos(t, reopen) {
    var me = Data.state.me;
    if (!me) return null;
    var pick = h("input", { type: "file", accept: "image/*", multiple: "multiple", "aria-hidden": "true", tabindex: "-1" });
    var btn = h("button", { type: "button", class: "btn light", onclick: function () { pick.click(); } }, "Add photos");
    pick.addEventListener("change", function () {
      if (!pick.files || !pick.files.length) return;
      btn.disabled = true; btn.textContent = "Sending " + pick.files.length + "...";
      Photos.saveTrip(me, t.id, pick.files).then(reopen, function (e) {
        btn.disabled = false; btn.textContent = "Add photos";
        App.toast(e && e.name === "TypeError" ? "No signal. Try again when you have signal." : (e && e.message) || "That didn't work.");
      });
    });
    return h("span", null, pick, btn);
  }

  // The summit weather on the trip's days (js/weather.js), filled in when the answer comes back. Nothing shows if
  // there's no full date, no signal, or the trip is still to come.
  // Round 17 layout (owner, Dec 9 2026): compact, in the card's top right corner where the x used to be. Per day a
  // weather symbol and the summit high / low, with the trailhead and wind in small print under it. The source line
  // goes in the small print at the bottom of the card (credit).
  /** @param {Trip} t @param {HTMLElement} credit */
  function weatherBox(t, credit) {
    var q = Weather.question(t);
    if (!q) return null;
    var peakName = q.peak.name;
    var box = h("div", { class: "wx-corner", hidden: "", "aria-label": "Weather on " + q.peak.name });
    Weather.forTrip(t).then(function (w) {
      var many = w.days.length > 1;
      w.days.forEach(function (d, i) {
        var b = w.base && w.base.days[i] && w.base.days[i].date === d.date ? w.base.days[i] : null;
        box.appendChild(h("div", { class: "wx-day" }, Weather.icon(d.code),
          h("div", { class: "wx-text" },
            h("div", { class: "wx-temps" }, many ? h("span", { class: "wx-date" }, U.niceDate(d.date).replace(/,? \d{4}$/, "") + " ") : null,
              h("b", null, Weather.temps(d)), h("span", null, " summit")),
            h("div", { class: "wx-line" }, (b ? Weather.temps(b) + " trailhead · " : "") + Weather.line(d)))));
      });
      credit.appendChild(h("span", null, " Weather on " + peakName + ": model estimates (°F), not station readings; trailhead = " +
        (w.base ? w.base.name : "not available") + ", the nearest DEC parking. ",
        h("a", { href: "https://open-meteo.com/", target: "_blank", rel: "noopener" }, "Weather data by Open-Meteo.com")));
      box.hidden = false;
      var sheet = box.closest(".sheet");
      if (sheet) sheet.classList.add("has-wx");
    }).catch(function () { /* no signal or no data: leave it out */ });
    return box;
  }

  // One hiker's note with their favorite snack, favorite gear, lessons and leave-behind under it (owner, Dec 11 2026).
  /** @type {["snack" | "gear" | "lessons" | "leave", string][]} */
  var EXTRAS = [["snack", "Favorite snack"], ["gear", "Favorite gear"], ["lessons", "Lessons learned"], ["leave", "Gear you would leave behind next time"]];
  /** @param {Note} n */
  function noteBlock(n) {
    return h("p", { class: "note" }, h("b", null, (App.person(n.person).trail || App.person(n.person).name) + ": "), n.text || "",
      EXTRAS.filter(function (x) { return n[x[0]]; }).map(function (x) { return h("span", { class: "note-extra" }, x[1] + ": " + n[x[0]]); }));
  }
  // personId: opened from that hiker's page, so only their notes and numbers.
  /** @param {Id} tripId @param {Id} [personId] */
  function open(tripId, personId) {
    var s = Data.state, t = tripOf(tripId);
    if (!t) return;
    if (U.isPlan(t)) { location.hash = "#planned/" + t.id; return; } // a plan has its own page (js/screens/planned.js)
    var who = whoOn(tripId), key = keyTrips(personId)[tripId], top = stockOf(t), ph = top && PHOTOS[top.id];
    var notes = Rules.live(s.notes).filter(function (n) { return n.trip === tripId && (!personId || n.person === personId); });
    var days = t.start ? U.niceDate(t.start) + (t.end && t.end !== t.start ? " to " + U.niceDate(t.end) : "") : "Date unknown";
    // Small print at the bottom: the photo credit and the weather source (round 17: smaller text).
    var credit = h("p", { class: "fine trip-fine" }, ph && !Photos.ofTrip(t.id).length ? ["Photo: " + ph.what + ", " + (ph.by || "unknown") + ", " + ph.license + ", ",
      h("a", { href: ph.page, target: "_blank", rel: "noopener" }, "Wikimedia Commons"), "."] : null);
    var close = App.sheet(t.title ? nick(t) : peakNames(t), h("div", null,
      // Round 17 (owner, Dec 9 2026): the date right under the title; weather in the top right corner.
      h("p", { class: "trip-date" }, days, winter(t) ? h("span", { class: "inline-mark" }, " ", snow(14), " winter") : null),
      weatherBox(t, credit),
      h("div", { class: "photo-gap", role: "img", "aria-label": "Trip photo" }),
      h("div", { class: "sheet-stats" },
        key ? h("div", { class: "stat-row key-event" }, h("span", null, U.star(true, 16), " Key event"), h("b", null, t.keyLabel || "Milestone")) : null,
        row("Peaks", U.tripPeaks(t.id).map(function (p) { return p.name; }).join(", ")),
        h("div", { class: "stat-row" }, h("span", null, "Who went"), h("b", { class: "who-went" }, Faces.row(who.map(App.person)),
          " ", who.map(function (id) { return App.person(id).trail || App.person(id).name; }).concat(t.others ? [t.others] : []).join(", "))),
        t.stayed ? row("Stayed at", t.stayed) : null,
        numbers(t, personId, who)),
      // Notes in the app's own style (owner, Dec 11 2026: the trail-journal paper of round 17 is gone).
      notes.length ? h("div", { class: "trip-notes" }, h("h3", { class: "notes-head" }, personId ? "Notes" : "Everyone's notes"),
        notes.map(noteBlock)) : null,
      photoStrip(t),
      // Set apart from the notes and centred (round 17).
      h("div", { class: "row photo-btns trip-btns" }, addPhotos(t, function () { close(); open(tripId, personId); }),
        // Anyone on the crew can fix a trip (owner, Dec 14 2026).
        h("button", { class: "btn light", onclick: function () { close(); location.hash = "#log/" + tripId; } }, "Edit trip")),
      credit), "peak-sheet trip-sheet" + (top || Photos.ofTrip(t.id).length ? " photo-bg" : ""));
    var panel = close.panel;
    if (top) panel.style.setProperty("--photo", "url('" + new URL("img/peaks/" + top.id + ".jpg", location.href).href + "')");
    withTripPhoto(t, function (u) { panel.style.setProperty("--photo", "url('" + u + "')"); });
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

  return { card: card, list: list, view: view, open: open, snow: snow };
})();
