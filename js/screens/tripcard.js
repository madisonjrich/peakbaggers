// @ts-check
// TRIP CARD: the open card for one logged trip (owner's round, Dec 14 2026). Top to bottom:
// - The trip's photos: swipe through them, dots show how many, tap for full screen (js/tripphotos.js). No trip
//   photos yet: its tallest peak's photo, as before.
// - Nickname, dates, and the summit weather in the corner: picture, date, summit high / low, one day at a time; tap
//   it for the next day, press and hold it for the rest.
// - Peaks in the order they were hiked (grouped by day on a multi-day trip). Tap one for its peak card, as seen
//   by whoever is signed in.
// - Who went (faces only), where they stayed (one line per night), the Stewart's scoops rated on the trip, and the
//   numbers that are special to this trip (days and nights, first-time bags, milestones, everyone's count after it).
// - Trip notes, each with the hiker's face and trail name; a blank one for each hiker on the trip with none yet.
// - The trip's photos small, Add photos and Edit trip.
// Press and hold any line to change it (nickname, dates, peaks' order, who went, stayed at, scoops, your note).
// Opened from a hiker's page it shows only that hiker's notes and numbers.
var TripCard = (function () {
  "use strict";
  var h = U.h;

  /** @param {string} label @param {Child} value @param {string} [cls] */
  function row(label, value, cls) { return h("div", { class: "stat-row" + (cls ? " " + cls : "") }, h("span", null, label), h("b", null, value)); }
  /** @param {Id} id */
  function trail(id) { var p = App.person(id); return p.trail || p.name; }
  /** @param {DateText} d @param {number} n */
  function addDays(d, n) { var x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); }
  /** @param {DateText} d */
  function short(d) { return U.niceDate(d).replace(/,? \d{4}$/, ""); }
  /** @param {DateText} a @param {DateText} b */
  function daysBetween(a, b) { return Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 864e5); }
  /** @param {Trip} t */
  function fullDays(t) { return Rules.precisionOf(t.start) === "day" && t.end && Rules.precisionOf(t.end) === "day" && t.end > t.start; }

  // ---------- Weather: one day at a time ----------
  // Round 17 put the summit weather in the card's top right corner. A multi-day trip used to stack every day there
  // and cover the text below (owner, Dec 14 2026): now one day shows, and a tap moves to the next (dots say how many).
  // Owner, Dec 16 2026: the corner shows only the weather picture, the date and the summit temperature (high / low);
  // press and hold it for the rest (trailhead temperature, rain or snow, wind) for every day of the trip.
  /** @param {Trip} t @param {HTMLElement} credit */
  function weatherBox(t, credit) {
    var q = Weather.question(t);
    if (!q) return null;
    var peakName = q.peak.name;
    var box = h("button", { type: "button", class: "wx-corner", hidden: "", "aria-label": "Weather on " + peakName });
    Weather.forTrip(t).then(function (w) {
      var i = 0, n = w.days.length;
      function draw() {
        var d = w.days[i];
        U.clear(box).appendChild(h("div", { class: "wx-day" }, Weather.icon(d.code),
          h("div", { class: "wx-text" },
            h("div", { class: "wx-date" }, short(d.date)),
            // H and L label the high and low (owner, Dec 16 2026); the full words are in the press-and-hold sheet.
            h("div", { class: "wx-temps" }, h("span", null, "H "), h("b", null, Math.round(d.hi) + "°"), h("span", null, " L "), h("b", null, Math.round(d.lo) + "°"))),
          n > 1 ? h("div", { class: "wx-dots", "aria-hidden": "true" }, w.days.map(function (_, k) { return h("span", { class: k === i ? "on" : "" }); })) : null));
        box.setAttribute("aria-label", "Summit weather on " + peakName + ", " + U.niceDate(d.date) + ": " + Weather.temps(d) + ", " + d.what + "." +
          (n > 1 ? " Tap for the next day." : "") + " Press and hold for more.");
      }
      if (n > 1) box.addEventListener("click", function () { i = (i + 1) % n; draw(); });
      U.longPress(box, function () { weatherSheet(w, peakName); });
      draw();
      credit.appendChild(h("span", null, " " + wxSource(w, peakName) + " ",
        h("a", { href: "https://open-meteo.com/", target: "_blank", rel: "noopener" }, "Weather data by Open-Meteo.com")));
      box.hidden = false;
      var sheet = box.closest(".sheet");
      if (sheet) sheet.classList.add("has-wx");
    }).catch(function () { /* no signal or no data: leave it out */ });
    return box;
  }
  /** @param {WxResult} w @param {string} peakName */
  function wxSource(w, peakName) {
    return "Weather on " + peakName + ": model estimates (°F), not station readings; trailhead = " +
      (w.base ? w.base.name : "not available") + ", the nearest DEC parking.";
  }
  // The whole weather, every day of the trip, in its own sheet (press and hold the corner). Owner, Dec 16 2026:
  // more in it. Each day: summit temps and feels like, trailhead temps, rain or snow (and for how long), summit wind
  // with its direction, sunrise to sunset, hours of daylight. A line the service didn't send is left out.
  /** @param {WxResult} w @param {string} peakName */
  function weatherSheet(w, peakName) {
    /** @param {string} label @param {Child} value */
    function line(label, value) { return value ? [h("dt", null, label), h("dd", null, value)] : null; }
    App.sheet("Weather", h("div", { class: "wx-full" },
      w.days.map(function (d, k) {
        var b = w.base && w.base.days[k] && w.base.days[k].date === d.date ? w.base.days[k] : null;
        return h("section", { class: "wx-full-day" },
          h("div", { class: "wx-full-head" }, Weather.icon(d.code),
            h("div", null, h("p", { class: "wx-full-date" }, U.niceDate(d.date)), d.what ? h("p", { class: "wx-full-what" }, d.what) : null)),
          h("dl", { class: "wx-facts" },
            line("Summit", h("b", null, Weather.temps(d))),
            line("Feels like", Weather.feels(d)),
            line("Trailhead", b ? Weather.temps(b) : ""),
            line("Rain or snow", Weather.wet(d)),
            line("Summit wind", Weather.wind(d)),
            line("Sun", Weather.sun(d)),
            line("Daylight", Weather.daylight(d))));
      }),
      h("p", { class: "fine" }, wxSource(w, peakName) + " Feels like counts wind, humidity and sun. ",
        h("a", { href: "https://open-meteo.com/", target: "_blank", rel: "noopener" }, "Weather data by Open-Meteo.com"))), "edit-sheet wx-sheet");
  }

  // ---------- Peaks, in hiking order ----------
  /** @param {Trip} t */
  function peaksValue(t) {
    var me = App.person(Data.state.me), list = U.hikedPeaks(t.id);
    var days = list.map(function (x) { return x.day; }).filter(function (d, i, a) { return a.indexOf(d) === i; });
    /** @param {{ peak: Peak }} x */
    var chip = function (x) {
      return h("button", { type: "button", class: "peak-link", onclick: function () { PeakCard.open(me, x.peak); } }, x.peak.short);
    };
    if (days.length < 2) return h("span", { class: "peak-links" }, list.map(chip));
    return h("span", { class: "peak-days" }, days.map(function (d) {
      return h("span", { class: "peak-day" }, h("span", { class: "peak-day-date" }, d ? short(d) : "Day unknown"),
        h("span", { class: "peak-links" }, list.filter(function (x) { return x.day === d; }).map(chip)));
    }));
  }

  // Change the hiking order: each day's peaks with up and down buttons.
  /** @param {Trip} t @param {() => void} done */
  function editOrder(t, done) {
    var list = U.hikedPeaks(t.id), box = h("div", { class: "order-list" });
    function draw() {
      U.clear(box);
      list.forEach(function (x, i) {
        var sameDayUp = i > 0 && list[i - 1].day === x.day, sameDayDown = i < list.length - 1 && list[i + 1].day === x.day;
        /** @param {number} k */
        var swap = function (k) { var tmp = list[i]; list[i] = list[k]; list[k] = tmp; draw(); };
        if (i === 0 || list[i - 1].day !== x.day) box.appendChild(h("h3", { class: "sub" }, x.day ? U.niceDate(x.day) : "Peaks"));
        box.appendChild(h("div", { class: "order-row" }, h("span", { class: "order-no" }, String(i + 1)), h("b", null, x.peak.short),
          h("button", { type: "button", class: "btn light", "aria-label": "Move " + x.peak.short + " up", disabled: !sameDayUp, onclick: function () { swap(i - 1); } }, App.icon("up")),
          h("button", { type: "button", class: "btn light", "aria-label": "Move " + x.peak.short + " down", disabled: !sameDayDown, onclick: function () { swap(i + 1); } }, App.icon("down"))));
      });
    }
    draw();
    var close = App.sheet("Hiking order", h("div", null, box,
      h("p", { class: "fine" }, "The day each peak was hiked is set in Edit trip."),
      h("button", { class: "btn wide mt", onclick: function () {
        Data.send("editTrip", { id: t.id, order: list.map(function (x) { return x.peak.id; }).join(",") }); close(); done();
      } }, "Save order")), "edit-sheet");
  }

  // ---------- Stayed at: one line per night ----------
  /** @param {Trip} t */
  function nights(t) { return fullDays(t) ? daysBetween(t.start, /** @type {string} */ (t.end)) : 0; }
  /** @param {Trip} t */
  function stayedLines(t) { return String(t.stayed || "").split("\n").map(function (s) { return s.trim(); }); }
  /** @param {Trip} t @param {boolean} canEdit */
  function stayedRow(t, canEdit) {
    var lines = stayedLines(t), n = nights(t);
    if (!lines.some(Boolean)) return canEdit ? row("Stayed at", h("span", { class: "quiet" }, "Not added"), "edit-stayed") : null;
    if (lines.length === 1 && n < 2) return row("Stayed at", lines[0], "edit-stayed");
    return row("Stayed at", h("span", { class: "night-list" }, lines.map(function (s, i) {
      return s ? h("span", { class: "night" }, h("span", { class: "night-date" }, n ? short(addDays(t.start, i)) : "Night " + (i + 1)), " ", s) : null;
    })), "edit-stayed");
  }
  /** @param {Trip} t @param {() => void} done */
  function editStayed(t, done) {
    var lines = stayedLines(t), n = Math.max(1, nights(t), lines.length);
    /** @type {HTMLInputElement[]} */ var boxes = [];
    for (var i = 0; i < n; i++) {
      boxes.push(/** @type {HTMLInputElement} */ (h("input", { type: "text", maxlength: "120", list: "siteList", autocomplete: "off", value: lines[i] || "",
        "aria-label": nights(t) ? "Night of " + U.niceDate(addDays(t.start, i)) : "Night " + (i + 1) })));
    }
    var close = App.sheet("Stayed at", h("div", null,
      boxes.map(function (b, k) { return [h("label", null, nights(t) ? "Night of " + U.niceDate(addDays(t.start, k)) : n > 1 ? "Night " + (k + 1) : "Where you stayed"), b]; }),
      Log.siteList(),
      h("button", { class: "btn wide mt", onclick: function () {
        Data.send("editTrip", { id: t.id, stayed: boxes.map(function (b) { return b.value.trim(); }).join("\n").replace(/\n+$/, "") }); close(); done();
      } }, "Save")), "edit-sheet");
  }

  /** @param {Trip} t @param {() => void} done */
  function editNick(t, done) {
    var box = h("input", { type: "text", maxlength: "80", autocomplete: "off", value: t.title || "", "aria-label": "Trip nickname" });
    var close = App.sheet("Trip nickname", h("div", null, box,
      h("button", { class: "btn wide mt", onclick: function () { Data.send("editTrip", { id: t.id, title: box.value.trim() }); close(); done(); } }, "Save")), "edit-sheet");
    box.focus();
  }

  // ---------- Who went: faces only (owner, Dec 14 2026) ----------
  // People typed in under "Others who went" have no picture, so they get a face with their initials.
  /** @param {Trip} t @param {Id[]} who */
  function faces(t, who) {
    var others = String(t.others || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean)
      .map(function (n, i) { return /** @type {Person} */ ({ id: "other-" + i, name: n }); });
    return Faces.row(who.map(App.person).concat(others), who.map(trail).concat(others.map(function (p) { return p.name; })).join(", "));
  }

  // ---------- Scoops eaten on this trip ----------
  /** @param {Trip} t */
  function scoopsRow(t) {
    /** @type {Record<string, Rating>} */ var latest = {};
    Rules.live(Data.state.ratings).forEach(function (r) {
      if (r.trip !== t.id) return;
      var k = r.person + "|" + r.flavor, cur = latest[k];
      if (!cur || (r.updated_at || "") > (cur.updated_at || "")) latest[k] = r;
    });
    var list = Object.keys(latest).map(function (k) { return latest[k]; });
    var value = list.length ? h("span", { class: "scoop-list" }, list.map(function (r) {
      return h("span", { class: "scoop-line" }, Faces.head(App.person(r.person)), " ", U.flavorName(r.flavor, Data.state.flavors),
        r.score !== "" && r.score != null ? h("span", { class: "scoop-score" }, " " + r.score + "/46") : null);
    })) : h("a", { class: "link", href: "#scoops/" + t.id }, "Rate the Stewart's stop");
    return row("Scoops", value, "edit-scoops");
  }

  // ---------- Numbers special to this trip ----------
  /** @param {Trip} t @param {Id | undefined} personId @param {Id[]} who */
  function numbers(t, personId, who) {
    var s = Data.state, pk = U.tripPeaks(t.id), out = [];
    if (fullDays(t)) {
      var d = daysBetween(t.start, /** @type {string} */ (t.end)) + 1;
      out.push(row("Days", d + " days, " + (d - 1) + (d === 2 ? " night" : " nights")));
    }
    out.push(row("Peak count", String(pk.length)));
    var people = personId ? [personId] : who;
    // For each hiker: the peaks that were new for them, and where that left their count.
    var news = people.map(function (id) {
      var st = Rules.personStats(s, id), mine = st.order.filter(function (c) { return c.trip === t.id; });
      var at = mine.length ? st.order.indexOf(mine[mine.length - 1]) + 1 : 0;
      return { id: id, n: mine.length, at: at };
    });
    if (personId) out.push(row("New for " + trail(personId), news[0].n ? news[0].n + (news[0].n === 1 ? " peak" : " peaks") : "none (repeats)"));
    else out.push(row("First-time bags", String(news.reduce(function (a, x) { return a + x.n; }, 0))));
    var moved = news.filter(function (x) { return x.n; });
    if (moved.length) out.push(row("46 count after", h("span", { class: "count-list" }, moved.map(function (x) {
      return h("span", { class: "count-line" }, Faces.head(App.person(x.id)), " " + x.at + "/46");
    }))));
    // Milestones from the rules (first peak, 46th, first winter peak...), one line each.
    Trips.events(personId).forEach(function (ev) {
      if (ev.trip !== t.id || ev.kind === "star") return;
      var who2 = ev.person ? App.person(ev.person) : null, label = ev.label;
      if (who2 && label.indexOf(who2.name + "'s ") === 0) label = U.possessive(who2.trail || who2.name) + label.slice(who2.name.length + 2);
      else if (who2 && label.indexOf(who2.name + " ") === 0) label = (who2.trail || who2.name) + label.slice(who2.name.length);
      out.push(h("div", { class: "stat-row key-event" }, h("span", null, U.star(true, 16), " Milestone"), h("b", null, label)));
    });
    return out;
  }

  // ---------- Trip notes ----------
  /** @type {["snack" | "gear" | "lessons" | "leave", string][]} */
  var EXTRAS = [["snack", "Favorite snack"], ["gear", "Favorite gear"], ["lessons", "Lessons learned"], ["leave", "Gear you would leave behind next time"]];
  /** @param {Note} n */
  function hasWords(n) { return !!(n.text || EXTRAS.some(function (x) { return n[x[0]]; })); }
  /** @param {Note} n @param {() => void} done */
  function noteBlock(n, done) {
    if (!hasWords(n)) return blankNote(n.person, n.trip, done, n);
    var el = h("div", { class: "note" },
      h("p", { class: "note-who" }, Faces.head(App.person(n.person)), h("b", null, trail(n.person))),
      n.text ? h("p", { class: "note-text" }, n.text) : null,
      EXTRAS.filter(function (x) { return n[x[0]]; }).map(function (x) { return h("p", { class: "note-extra" }, h("span", null, x[1] + ": "), n[x[0]] || ""); }));
    if (App.canActFor(n.person)) U.longPress(el, function () { editNote(n, done); });
    return el;
  }
  // A blank note for a hiker on the trip who hasn't written one yet (owner, Dec 16 2026: "leave a blank note in
  // the app for people to fill in"). Only shown to someone who can write it: the hiker, or whoever logs for them.
  /** @param {Id} person @param {Id} tripId @param {() => void} done @param {Note} [had] the empty note row, if there is one */
  function blankNote(person, tripId, done, had) {
    if (!App.canActFor(person)) return null;
    var n = had || { id: U.newId(), trip: tripId, person: person, text: "" };
    return h("div", { class: "note note-blank" },
      h("p", { class: "note-who" }, Faces.head(App.person(person)), h("b", null, trail(person))),
      h("button", { class: "note-add", onclick: function () { editNote(n, done); } }, person === Data.state.me ? "Add your note" : "Add a note"));
  }
  // The notes part of a trip card: everyone's notes, then a blank one for each hiker on the trip who has none.
  /** @param {Id} tripId @param {Id | undefined} personId @param {Id[]} who @param {() => void} done */
  function notesPart(tripId, personId, who, done) {
    var notes = Rules.live(Data.state.notes).filter(function (n) { return n.trip === tripId && (!personId || n.person === personId); });
    var blocks = notes.map(function (n) { return noteBlock(n, done); });
    who.filter(function (p) { return (!personId || p === personId) && !notes.some(function (n) { return n.person === p; }); })
      .forEach(function (p) { blocks.push(blankNote(p, tripId, done)); });
    blocks = blocks.filter(Boolean);
    return blocks.length ? h("div", { class: "trip-notes" }, h("h3", { class: "notes-head" }, personId ? "Notes" : "Trip notes"), blocks) : null;
  }
  // The note editor: the note, then favorite snack, favorite gear, lessons learned and what to leave behind
  // (the same boxes as Edit trip, so a blank note can be filled in from the card).
  /** @param {Note} n @param {() => void} done */
  function editNote(n, done) {
    var box = h("textarea", { class: "big-note", maxlength: "5000", "aria-label": "Note" }, n.text || "");
    /** @type {Record<string, HTMLInputElement | HTMLTextAreaElement>} */
    var more = {};
    var fields = EXTRAS.map(function (x) {
      var id = "note-" + x[0], long = x[0] === "lessons" || x[0] === "leave";
      more[x[0]] = /** @type {HTMLInputElement | HTMLTextAreaElement} */ (long
        ? h("textarea", { id: id, maxlength: "2000" }, n[x[0]] || "")
        : h("input", { type: "text", id: id, maxlength: "200", autocomplete: "off", value: n[x[0]] || "" }));
      return [h("label", { for: id }, x[1]), more[x[0]]];
    });
    var close = App.sheet(U.possessive(trail(n.person)) + " note", h("div", null, box, h("div", { class: "note-more" }, fields),
      h("button", { class: "btn wide mt", onclick: function () {
        /** @type {Note} */ var out = Object.assign({}, n, { text: box.value.trim() });
        EXTRAS.forEach(function (x) { out[x[0]] = more[x[0]].value.trim(); });
        Data.send("saveNote", { note: out }); close(); done();
      } }, "Save note")), "edit-sheet");
  }

  // ---------- The card ----------
  /** @param {Id} tripId @param {Id} [personId] */
  function open(tripId, personId) {
    var s = Data.state, t = Data.state.trips.filter(function (x) { return x.id === tripId; })[0];
    if (!t) return;
    if (U.isPlan(t)) { location.hash = "#planned/" + t.id; return; } // a plan has its own page (js/screens/planned.js)
    if (U.isOther(t)) { OtherTrips.open(t.id, personId); return; } // canoe, camping...: js/screens/othertrips.js
    var trip = t;
    var who = Trips.whoOn(tripId), key = Trips.keyTrips(personId)[tripId], top = Trips.stockOf(t), ph = top && PHOTOS[top.id];
    var canEdit = !!s.me; // anyone on the crew can fix any saved trip (owner, Dec 14 2026)
    var days = t.start ? U.niceDate(t.start) + (t.end && t.end !== t.start ? " to " + U.niceDate(t.end) : "") : "Date unknown";
    var tripPhotos = Photos.ofTrip(t.id);
    function again() { close(); App.redraw(); open(tripId, personId); } // redraw: the list behind shows the edit at once
    function editTrip() { close(); location.hash = "#log/" + tripId; }
    /** @param {number} i */
    function viewPhotos(i) { TripPhotos.viewer(trip, i, canEdit, again); }
    // Small print at the bottom: the photo credit and the weather source (round 17: smaller text).
    var credit = h("p", { class: "fine trip-fine" }, ph && !tripPhotos.length ? ["Photo: " + ph.what + ", " + (ph.by || "unknown") + ", " + ph.license + ", ",
      h("a", { href: ph.page, target: "_blank", rel: "noopener" }, "Wikimedia Commons"), ". "] : null,
      canEdit ? "Press and hold a line to change it." : null);
    var hero = TripPhotos.hero(t, viewPhotos);
    // No crew photos yet: the tallest peak's Wikimedia photo stands in, shown the same way.
    var photo = hero ? hero.el : top && ph ? TripPhotos.still("img/peaks/" + top.id + ".jpg", ph.what) : null;
    var date = h("p", { class: "trip-date" }, days, Trips.winter(t) ? h("span", { class: "inline-mark" }, " ", Trips.snow(14), " winter") : null);
    var peaks = row("Peaks", peaksValue(t), "edit-peaks");
    var whoRow = row("Who went", faces(t, who), "edit-who");
    var stayed = stayedRow(t, canEdit), scoops = scoopsRow(t);
    // Bonus-list peaks done on the same outing, and linked trips (owner, Dec 17 2026; js/triplinks.js).
    var bonusRow = TripLinks.bonusRow(t, personId || s.me);
    var linkRow = TripLinks.linkRow(t, function (id) { close(); open(id, personId); });
    var close = App.sheet(t.title ? Trips.nick(t) : Trips.peakNames(t), h("div", null,
      date,
      h("div", { class: "sheet-stats" },
        key ? h("div", { class: "stat-row key-event" }, h("span", null, U.star(true, 16), " Key event"), h("b", null, t.keyLabel || "Milestone")) : null,
        peaks, bonusRow, whoRow, linkRow, stayed, scoops,
        numbers(t, personId, who)),
      notesPart(tripId, personId, who, again),
      TripPhotos.strip(t, viewPhotos),
      h("div", { class: "row photo-btns trip-btns" }, Trips.addPhotos(t, again),
        canEdit ? h("button", { class: "btn light", onclick: editTrip }, "Edit trip") : null),
      credit), "peak-sheet trip-sheet" + (photo ? " has-hero" : ""));
    var panel = close.panel;
    // The weather sits on the card itself, not in the text column, so it lands in the photo's top right corner
    // (owner, Dec 16 2026: inside the column it was pushed down below the title and dates).
    var wx = weatherBox(t, credit);
    if (wx) panel.appendChild(wx);
    // The whole photo at the top of the card, above the name (owner, Dec 16 2026): not cropped or stretched behind
    // the text any more. The 46-R patch sits on its bottom left corner.
    if (photo) {
      var patch = Trips.finishPatch(t, personId, "on-card");
      if (patch) photo.appendChild(patch);
      panel.insertBefore(photo, panel.firstChild);
      TripPhotos.caption(photo, panel, date);
    }
    if (canEdit) {
      var title = /** @type {HTMLElement} */ (panel.querySelector("h2"));
      U.longPress(title, function () { editNick(trip, again); });
      U.longPress(date, editTrip);
      U.longPress(peaks, function () { editOrder(trip, again); });
      U.longPress(whoRow, editTrip);
      if (stayed) U.longPress(stayed, function () { editStayed(trip, again); });
      if (bonusRow) U.longPress(bonusRow, function () { TripLinks.editBonus(trip, again); });
      if (linkRow) U.longPress(linkRow, function () { TripLinks.editLinks(trip, again); });
      U.longPress(scoops, function () { close(); location.hash = "#scoops/" + tripId; });
    }
  }

  // Pieces the other-trip card (js/screens/othertrips.js) uses too.
  return { open: open, stayedRow: stayedRow, editStayed: editStayed, editNick: editNick, faces: faces, scoopsRow: scoopsRow, noteBlock: noteBlock, editNote: editNote, notesPart: notesPart, row: row };
})();
