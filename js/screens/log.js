// @ts-check
// LOG: add or edit a trip, in numbered steps like Plan a trip (owner, Dec 11 2026). Type the date any way; pick the
// peaks (hike groups first, then single peaks A to Z), who went (crew buttons, anyone else typed in), and your own
// favorite snack, favorite gear, lessons and note. If not everyone did every peak, tap them off under Who did which.
var Log = (function () {
  "use strict";
  var h = U.h;
  /** What's picked: peaks, people, and who skipped which peak (skip["personId|peakId"]). @typedef {{ peaks: string[], people: Id[], skip: Record<string, boolean> }} Sel */
  /** A new trip not saved yet, kept on the phone. Older drafts may have date/fuzzy/fuzzyText instead of dateText.
   * @typedef {{ me: Id, at: number, tripId: Id, newIds: Record<string, Id>, sel: Sel, dateText?: string, date?: DateText,
   *   fuzzy?: boolean, fuzzyText?: string, endText?: string, days?: Record<string, DateText>, others?: string, snack?: string, gear?: string, lessons?: string, leave?: string,
   *   stayed?: string, nick?: string, note?: string, starOn?: boolean, starLabel?: string, keyFor?: Id[] | null,
   *   trails?: string[] | null, bonus?: string[], links?: Id[] }} Draft */

  /** @param {string[]} args @returns {View} */
  function view(args) {
    var s = Data.state, editId = args[0], old = editId ? s.trips.filter(function (t) { return t.id === editId; })[0] : undefined;
    if (editId && (!old || old.deleted === "Y")) return gone();
    if (old && U.isOther(old)) return OtherLog.view(args); // a canoe or camping trip has its own form (js/screens/otherlog.js)
    var oldClimbs = old ? Rules.live(s.climbs).filter(function (c) { return c.trip === editId; }) : [];
    // A planned trip (owner, Dec 9 2026): "Start the trip log" opens it here, filled in from the plan.
    var plan = !!old && U.isPlan(old);
    // Anyone on the crew can fix a saved trip (owner, Dec 14 2026). A plan has no climbs yet: its maker or anyone
    // going can log it. Deleting a whole trip: its maker, or when all its climbs are yours
    // (the server checks the same, Writes.gs).
    var canEdit = !old || !plan ||
      (plan && (old.created_by === s.me || String(old.going || "").split(",").some(function (id) { return App.canActFor(id); })));
    var canDelete = !!old && (old.created_by === s.me || (oldClimbs.length > 0 && oldClimbs.every(function (c) { return App.canActFor(c.person); })));
    // A new trip that was started but not saved comes back (after switching tabs, a call, or iOS reloading the app).
    var draft = old ? null : loadDraft(s);
    var tripId = draft ? draft.tripId : old ? old.id : U.newId(); // made once, so a double tap can't make two trips
    /** @type {Record<string, Id>} */ var newIds = draft ? draft.newIds : {};
    var saving = false;
    /** @type {Sel} */
    var sel = draft ? draft.sel : { peaks: [], people: [], skip: {} };
    if (old && U.isPlan(old)) {
      sel.peaks = String(old.plan || "").split(",").filter(Boolean);
      sel.people = String(old.going || "").split(",").filter(Boolean);
    } else if (old) {
      oldClimbs.forEach(function (c) { if (sel.peaks.indexOf(c.peak) < 0) sel.peaks.push(c.peak); if (sel.people.indexOf(c.person) < 0) sel.people.push(c.person); });
      sel.people.forEach(function (p) { sel.peaks.forEach(function (k) {
        if (!oldClimbs.some(function (c) { return c.person === p && c.peak === k; })) sel.skip[p + "|" + k] = true; }); });
    } else if (!draft) sel.people.push(s.me);
    var myOldNote = old && Rules.live(s.notes).filter(function (n) { return n.trip === editId && n.person === s.me; })[0];

    /** @type {Partial<Draft>} */ var d = draft || {};
    // The date is typed any way (owner, Dec 11 2026): "Sep 12 2026", "9/12/26", "August 2012", "2012" or blank.
    // Rules.parseDate turns it into a real date; only a month or a year is kept as just that. The line under the
    // box says what will be saved.
    /** @param {DateText | undefined} x */
    function shown(x) { return x ? U.niceDate(x) : ""; }
    var TODAY_TEXT = shown(U.today());
    var dateIn = h("input", { type: "text", id: "date", autocomplete: "off", maxlength: "40",
      value: draft ? (d.dateText !== undefined ? d.dateText : d.fuzzy ? d.fuzzyText || "" : shown(d.date)) : old ? shown(old.start) : TODAY_TEXT });
    var dateRead = h("p", { class: "small date-read", "aria-live": "polite" });
    function readDate() {
      var v = Rules.parseDate(dateIn.value), p = v === null ? "unknown" : Rules.precisionOf(v);
      dateRead.classList.toggle("bad", v === null);
      dateRead.textContent = v === null ? "Can't read that date. Try 9/12/2026, Aug 2012 or 2012." : v === "" ? "Saves with no date"
        : "Saves as " + U.niceDate(v) + (p === "month" ? " (month only)" : p === "year" ? " (year only)" : "");
    }
    dateIn.addEventListener("input", function () { readDate(); drawDays(); linkPick.redraw(); });
    // The last day (owner, Dec 14 2026): a trip runs from the hike in to the hike out, and every day of it counts as
    // the trip's dates. Blank = a one-day trip.
    var endIn = h("input", { type: "text", id: "end", autocomplete: "off", maxlength: "40", placeholder: "Same day",
      value: draft ? d.endText || "" : old && old.end && old.end !== old.start ? shown(old.end) : "" });
    var endRead = h("p", { class: "small date-read", "aria-live": "polite" });
    /** The trip's days when both dates are whole days and the last is after the first (else just the first). @returns {DateText[]} */
    function tripDays() {
      var a = Rules.parseDate(dateIn.value), b = Rules.parseDate(endIn.value);
      if (!a || Rules.precisionOf(a) !== "day") return a ? [a] : [];
      if (!b || Rules.precisionOf(b) !== "day" || b <= a) return [a];
      /** @type {DateText[]} */ var out = [];
      for (var x = a; x <= b && out.length < 30; x = nextDay(x)) out.push(x);
      return out;
    }
    /** @param {DateText} x */
    function nextDay(x) { var t = new Date(x + "T12:00:00"); t.setDate(t.getDate() + 1); return t.toISOString().slice(0, 10); }
    function readEnd() {
      var v = endIn.value.trim() ? Rules.parseDate(endIn.value) : "", a = Rules.parseDate(dateIn.value);
      endRead.classList.toggle("bad", v === null || (!!v && !!a && v < a));
      endRead.textContent = v === null ? "Can't read that date." : !v ? "" : a && v < a ? "The last day is before the first day."
        : Rules.precisionOf(v) !== "day" || !a || Rules.precisionOf(a) !== "day" ? "Both days need a day, month and year." : "Last day " + U.niceDate(v);
    }
    endIn.addEventListener("input", function () { readEnd(); drawDays(); linkPick.redraw(); });

    // Bonus-list peaks and linked trips (owner, Dec 17 2026: "On some of the High Peaks trips in that same weekend, we
    // also did a fire tower"). Pickers in js/triplinks.js. Bonus peaks tick their lists for everyone on the trip;
    // a linked trip (an other trip, or another hike) shows on both cards. Suggests saved trips near the dates.
    var bonusPick = TripLinks.bonusPicker(draft ? (d.bonus || []) : old ? TripLinks.split(old.bonus) : []);
    var oldLinks = old ? TripLinks.linkedIds(old.id) : [];
    var linkPick = TripLinks.linkPicker(tripId, draft ? (d.links || []) : oldLinks, function () {
      var a = Rules.parseDate(dateIn.value), b = endIn.value.trim() ? Rules.parseDate(endIn.value) : "";
      return { start: a || "", end: b || "" };
    });
    // Which day each peak was hiked (multi-day trips). dayOf[peakId] = date.
    /** @type {Record<string, DateText>} */ var dayOf = draft ? d.days || {} : {};
    if (!draft) oldClimbs.forEach(function (c) { if (!dayOf[c.peak] || c.date < dayOf[c.peak]) dayOf[c.peak] = c.date; });
    var daysBox = h("div", { class: "hiked-days" });
    // Where they stayed, one box per night (owner, Dec 14 2026). Saved one line per night in the Trips stayed column.
    /** @type {string[]} */ var stayedVals = String(draft ? d.stayed || "" : old ? old.stayed || "" : "").split("\n");
    var nightsBox = h("div", { class: "nights" });
    function drawNights() {
      U.clear(nightsBox);
      var days = tripDays(), n = Math.max(1, days.length - 1, days.length > 1 ? 0 : stayedVals.filter(Boolean).length);
      for (var i = 0; i < n; i++) night(i, days, n);
    }
    /** @param {number} i @param {DateText[]} days @param {number} n */
    function night(i, days, n) {
      var box = h("input", { type: "text", id: "stayed" + i, maxlength: "120", list: "siteList", autocomplete: "off", value: stayedVals[i] || "" });
      box.addEventListener("input", function () { stayedVals[i] = box.value; });
      nightsBox.appendChild(h("label", { for: "stayed" + i }, days.length > 1 ? "Stayed at, night of " + U.niceDate(days[i]) : n > 1 ? "Stayed at, night " + (i + 1) : "Stayed at"));
      nightsBox.appendChild(box);
    }
    function stayedText() {
      var days = tripDays(), n = days.length > 1 ? days.length - 1 : stayedVals.length;
      return stayedVals.slice(0, Math.max(1, n)).map(function (x) { return (x || "").trim(); }).join("\n").replace(/\n+$/, "");
    }
    function drawDays() {
      U.clear(daysBox);
      drawNights();
      var days = tripDays();
      if (days.length < 2 || !sel.peaks.length) return;
      daysBox.appendChild(h("h3", { class: "sub" }, "Day each peak was hiked"));
      // In hiking order where the trip has one, then A to Z.
      var hiked = old ? U.hikedPeaks(old.id).map(function (x) { return x.peak.id; }) : [];
      /** @param {Peak} k */ var at = function (k) { var i = hiked.indexOf(k.id); return i < 0 ? 1e3 + ABC.indexOf(k) : i; };
      ABC.filter(function (k) { return sel.peaks.indexOf(k.id) >= 0; }).sort(function (a, b) { return at(a) - at(b); }).forEach(function (k) {
        if (days.indexOf(dayOf[k.id]) < 0) dayOf[k.id] = days[Math.min(1, days.length - 1)]; // day 1 is usually the hike in
        daysBox.appendChild(h("div", { class: "who-did" }, h("b", null, label(k)), h("div", { class: "chips" }, days.map(function (dd) {
          return h("button", { type: "button", class: "chip", "aria-pressed": String(dayOf[k.id] === dd), "aria-label": label(k) + ": " + U.niceDate(dd),
            onclick: function () { dayOf[k.id] = dd; drawDays(); } }, U.niceDate(dd).replace(/,? \d{4}$/, ""));
        }))));
      });
    }
    // Whoever else went who isn't on the crew list (owner, Dec 11 2026), typed in, e.g. on older hikes. Trips `others` column.
    var others = h("input", { type: "text", id: "others", maxlength: "500", autocomplete: "off", placeholder: "Names, with commas",
      value: draft ? d.others || "" : old ? old.others || "" : "" });
    // Your own favorite snack, favorite gear, lessons learned and what to leave behind next time (owner, Dec 11 2026).
    // They go with your note (Notes tab columns snack, gear, lessons, leave), so each hiker has their own.
    /** @param {"snack" | "gear" | "lessons" | "leave"} k */
    function mine(k) { return draft ? d[k] || "" : myOldNote ? myOldNote[k] || "" : ""; }
    var snack = h("input", { type: "text", id: "snack", maxlength: "200", autocomplete: "off", value: mine("snack") });
    var gear = h("input", { type: "text", id: "gear", maxlength: "200", autocomplete: "off", value: mine("gear") });
    var lessons = h("textarea", { id: "lessons", maxlength: "2000" }, mine("lessons"));
    var leave = h("textarea", { id: "leave", maxlength: "2000" }, mine("leave"));
    /** @param {Id} id @returns {NoteIn} */
    function noteOf(id) { return { id: id, person: s.me, text: note.value.trim(), snack: snack.value.trim(), gear: gear.value.trim(),
      lessons: lessons.value.trim(), leave: leave.value.trim() }; }
    function anyNote() { return [note, snack, gear, lessons, leave].some(function (x) { return x.value.trim(); }); }
    // Stayed at: typing offers the DEC lean-to and campsite names, so the map can colour the ones you stayed at.
    // Anything else can still be typed (an Airbnb, a town).
    // Trip nickname (owner, Dec 9 2026): shown at the top of the trip card. Stored in the Trips tab's title column.
    var nick = h("input", { type: "text", id: "nick", maxlength: "80", autocomplete: "off", value: draft ? d.nick || "" : old ? old.title || "" : "" });
    var siteList = makeSiteList();
    var note = h("textarea", { id: "note", maxlength: "5000" }, draft ? d.note : myOldNote ? myOldNote.text : "");
    // Key event: a star button. When it's on, a box for what made the day special appears.
    var starOn = draft ? d.starOn : !!(old && old.key === "Y");
    var starLabel = h("input", { type: "text", id: "starLabel", maxlength: "200", value: draft ? d.starLabel : old ? old.keyLabel || "" : "", placeholder: "What made it special",
      "aria-label": "What made it special", class: starOn ? "" : "hidden" });
    var starBtn = h("button", { type: "button", class: "chip star-btn", "aria-pressed": String(starOn), onclick: function () {
      starOn = !starOn; starBtn.setAttribute("aria-pressed", String(starOn)); U.clear(starBtn).appendChild(U.star(starOn));
      starBtn.appendChild(document.createTextNode(" Key event")); starLabel.classList.toggle("hidden", !starOn); drawFor();
    } }, U.star(starOn), " Key event");
    // Whose key event it is (owner, Dec 8 2026): only their maps get the star. null = not picked yet = everyone who went.
    /** @type {Id[] | null} */
    var keyFor = draft ? d.keyFor || null : old && old.key === "Y" && old.keyFor ? old.keyFor.split(",") : null;
    var forBox = h("div", { class: "key-for" });
    function forList() { return sel.people.filter(function (id) { return keyFor === null || keyFor.indexOf(id) >= 0; }); }
    function drawFor() {
      U.clear(forBox);
      forBox.classList.toggle("hidden", !starOn || sel.people.length < 2); // one hiker: it's theirs
      forBox.appendChild(h("h3", { class: "sub" }, "Whose key event"));
      forBox.appendChild(h("div", { class: "chips" }, sel.people.map(function (id) {
        return h("button", { type: "button", class: "chip", "aria-pressed": String(forList().indexOf(id) >= 0), onclick: function () {
          if (keyFor === null) keyFor = sel.people.slice();
          toggle(keyFor, id); drawFor(); } }, App.person(id).name);
      })));
    }
    // Trails taken: the picker is gone (owner, Dec 11 2026: "Delete trails taken section"). A trip that already has a
    // saved list keeps it; others save nothing, and the map keeps guessing from the peaks (js/trailuse.js).
    /** @type {string[] | null} */
    var trailPick = draft ? d.trails || null : old && TrailUse.saved(old).length ? TrailUse.saved(old) : null;
    var peakBox = h("div", { class: "chips peak-pick" }), pickedBox = h("div", { class: "picked" }), peopleBox = h("div", { class: "chips" }), grid = h("div", { class: "mt" });
    var msg = h("p", { role: "status", class: "small save-msg" });

    /** @param {string[]} list @param {string} v */
    function toggle(list, v) { var i = list.indexOf(v); if (i < 0) list.push(v); else list.splice(i, 1); }
    var ABC = PEAKS.slice().sort(function (a, b) { return a.short < b.short ? -1 : 1; }); // A to Z
    // Renamed peaks show their old name too (owner, Dec 11 2026): "Grace Peak (East Dix)". The old name is the part
    // in brackets of the peak's full name in data/peaks.js.
    /** @param {Peak} p */
    function label(p) { var was = /\(([^)]+)\)/.exec(p.name); return p.short + (was ? " (" + was[1] + ")" : ""); }
    function redraw() { drawPicked(); drawPeaks(); drawGrid(); drawDays(); }
    // Picked peaks, A to Z, in one row at the top, so a tired hiker can check the list at a glance. Tap one to take it off.
    function drawPicked() {
      U.clear(pickedBox);
      var picked = ABC.filter(function (k) { return sel.peaks.indexOf(k.id) >= 0; });
      pickedBox.classList.toggle("hidden", !picked.length);
      if (!picked.length) return;
      pickedBox.appendChild(h("p", { class: "picked-count" }, picked.length + (picked.length > 1 ? " PEAKS" : " PEAK")));
      pickedBox.appendChild(h("div", { class: "chips" }, picked.map(function (k) {
        return h("button", { type: "button", class: "chip", "aria-pressed": "true", "aria-label": "Remove " + k.short,
          onclick: function () { toggle(sel.peaks, k.id); redraw(); } }, label(k));
      })));
    }
    // One block of buttons (owner, Dec 11 2026: no "Hike groups" / "One peak" subtitles): hike groups first, then the
    // single peaks A to Z on their own below. A group is pressed when all its peaks are picked, half-pressed ("mixed")
    // when some are; a tap picks the rest of the group, or, when all are picked, takes the whole group off.
    // Owner, Dec 11 2026: groups of one peak (Colden, Big Slide, Marshall, Allen) aren't group buttons, just their
    // peak button; each group and its peaks below share one colour; "Find a peak" removed.
    // Colours (owner, Dec 14 2026: darker, not faded, and more different from each other): 15 dark colours, one per
    // group, all with white text at 5:1 contrast or better. They step around the colour wheel 4 places at a time, so
    // groups next to each other in the list never get neighbouring hues, and alternate two shades of darkness.
    // Claude's picks; no yellow, which means picked. Peaks in no group: dark grey.
    var TINTS = ["#9f3e4b", "#575700", "#007688", "#623c8c", "#9f4323", "#2f6100", "#006e9f", "#763377", "#954e00", "#006736",
      "#2863ab", "#842d5b", "#835c00", "#006859", "#5558ab"];
    var BIG = GROUPS.filter(function (g) { return g.peaks.length > 1; });
    /** @type {Record<string, string>} */ var tintOf = {};
    BIG.forEach(function (g, i) { g.peaks.forEach(function (k) { tintOf[k] = TINTS[i % TINTS.length]; }); });
    function drawPeaks() {
      U.clear(peakBox);
      BIG.forEach(function (g, i) {
        var n = g.peaks.filter(function (k) { return sel.peaks.indexOf(k) >= 0; }).length;
        var b = h("button", { type: "button", class: "chip group-chip tinted", "aria-pressed": n === g.peaks.length ? "true" : n ? "mixed" : "false",
          onclick: function () {
            var all = n === g.peaks.length;
            g.peaks.forEach(function (k) { var i = sel.peaks.indexOf(k); if (all && i >= 0) sel.peaks.splice(i, 1); if (!all && i < 0) sel.peaks.push(k); });
            redraw(); } }, g.name);
        b.style.setProperty("--tint", TINTS[i % TINTS.length]);
        peakBox.appendChild(b);
      });
      peakBox.appendChild(h("span", { class: "chip-break", "aria-hidden": "true" }));
      ABC.forEach(function (p) {
        var b = h("button", { type: "button", class: "chip tinted", "aria-pressed": String(sel.peaks.indexOf(p.id) >= 0),
          onclick: function () { toggle(sel.peaks, p.id); redraw(); } }, label(p));
        b.style.setProperty("--tint", tintOf[p.id] || "#3a3d45");
        peakBox.appendChild(b);
      });
    }
    function drawPeople() {
      U.clear(peopleBox);
      App.hikers().forEach(function (p) {
        peopleBox.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(sel.people.indexOf(p.id) >= 0),
          onclick: function () { toggle(sel.people, p.id); drawPeople(); drawGrid(); drawFor(); } }, p.name));
      });
    }
    // Who did which: each person's peaks, all on to start. Tap one off if they skipped it. Wraps; never scrolls sideways.
    function drawGrid() {
      U.clear(grid);
      if (sel.peaks.length < 2 || sel.people.length < 2) return;
      grid.appendChild(h("h3", { class: "sub" }, "Who did which"));
      sel.people.forEach(function (p) {
        grid.appendChild(h("div", { class: "who-did" }, h("b", null, App.person(p).name),
          h("div", { class: "chips" }, ABC.filter(function (k) { return sel.peaks.indexOf(k.id) >= 0; }).map(function (k) {
            var key = p + "|" + k.id;
            return h("button", { type: "button", class: "chip", "aria-pressed": String(!sel.skip[key]),
              "aria-label": App.person(p).name + ": " + label(k), onclick: /** @param {MouseEvent} e */ function (e) {
                if (sel.skip[key]) delete sel.skip[key]; else sel.skip[key] = true;
                /** @type {HTMLElement} */ (e.currentTarget).setAttribute("aria-pressed", String(!sel.skip[key])); } }, label(k));
          }))));
      });
    }

    /** @param {MouseEvent} e */
    function save(e) {
      if (saving) return;
      var btn = /** @type {HTMLButtonElement} */ (e.currentTarget);
      var parsed = Rules.parseDate(dateIn.value);
      if (parsed === null) { msg.textContent = "Can't read the date. Try 9/12/2026, Aug 2012 or 2012."; return; }
      var date = parsed; // a real date, a month, a year, or "" (no date)
      var endParsed = endIn.value.trim() ? Rules.parseDate(endIn.value) : "";
      if (endParsed === null || (endParsed && (Rules.precisionOf(endParsed) !== "day" || Rules.precisionOf(date) !== "day" || endParsed < date))) {
        msg.textContent = "Check the last day: it needs a full date on or after the first day."; return; }
      var days = tripDays();
      if (!sel.peaks.length) { msg.textContent = "Pick at least one peak."; return; }
      if (!sel.people.length) { msg.textContent = "Pick who went."; return; }
      if (!sel.people.some(App.canActFor) && (!old || plan)) { msg.textContent = "Include yourself (or someone you log for)."; return; }
      /** @type {ClimbIn[]} */ var climbs = [];
      sel.people.forEach(function (p) { sel.peaks.forEach(function (k) {
        if (sel.skip[p + "|" + k]) return;
        var prev = oldClimbs.filter(function (c) { return c.person === p && c.peak === k; })[0];
        var keepDate = days.length > 1 ? dayOf[k] || date : date; // multi-day: the day picked for that peak
        var id = prev ? prev.id : (newIds[p + "|" + k] = newIds[p + "|" + k] || U.newId());
        climbs.push({ id: id, person: p, peak: k, date: keepDate });
      }); });
      if (!climbs.length) { msg.textContent = "Every box is unticked."; return; }
      if (starOn && !forList().length) { msg.textContent = "Pick whose key event it is."; return; }
      // title: the trip's nickname (the trip is still listed by its peaks and date)
      /** @type {PayloadOf<"saveTrip">} */
      var payload = { trip: { id: tripId, start: date, end: endParsed && endParsed > date ? endParsed : "", title: nick.value.trim(), stayed: stayedText(), others: others.value.trim(),
        key: starOn ? "Y" : "", keyLabel: starOn ? starLabel.value.trim() : "", keyFor: starOn ? forList().join(",") : "",
        trails: trailPick ? TrailUse.join(trailPick) : "", status: "", bonus: bonusPick.get().join(",") }, climbs: climbs,
        known: oldClimbs.map(function (c) { return c.id; }) };
      var links = linkPick.get();
      if (!TripLinks.same(links, oldLinks)) payload.trip.links = links.join(","); // sent only when changed: the server writes both sides
      if (anyNote() || myOldNote) payload.note = noteOf(myOldNote ? myOldNote.id : U.newId());
      saving = true; btn.disabled = true; btn.textContent = "Saving...";
      if (!old) dropDraft(); // from here the trip is in the phone's outbox, so the draft isn't needed
      // The trip is already safe in the phone's outbox, so go straight to the hiker's page instead of waiting for
      // the server (owner, Dec 17 2026: "make it faster"). The busy bar shows while it sends; the "Saved" note comes
      // when the server answers. If the server says no (or finds a duplicate), App shows that instead, as before.
      // replace (not a new step) so BACK from the passport doesn't land on this form again
      var who = sel.people.indexOf(s.me) >= 0 ? s.me : (sel.people.filter(App.canActFor)[0] || sel.people[0]);
      var sent = Data.send("saveTrip", payload);
      location.replace("#person/" + who);
      sent.then(function (r) {
        if (r && r.ok === false) return;
        setTimeout(function () { // after the hiker's page has drawn
          var text = Data.pending().length ? "Saved on this phone. It sends when you have signal." : "Trip saved.";
          // Moved on to another screen (or a panel) while it sent: a short note instead of a panel in the way.
          if (location.hash !== "#person/" + who || document.querySelector(".veil")) return App.toast(text);
          App.sheet("Saved", h("div", null, h("p", null, text),
            h("a", { class: "btn wide mt", href: "#scoops/" + tripId }, "Stewart's on the way home? Rate it")));
        }, 60);
      });
    }
    // Not on this trip: add me (all its peaks) without changing anything else.
    /** @param {MouseEvent} e */
    function joinIt(e) {
      if (saving || !old) return; saving = true; /** @type {HTMLButtonElement} */ (e.currentTarget).disabled = true;
      var t = old;
      var peaks = sel.peaks.slice();
      Data.send("joinTrip", { trip: t.id, climbs: peaks.map(function (k) { return { id: U.newId(), person: s.me, peak: k, date: t.start }; }),
        note: anyNote() ? noteOf(U.newId()) : undefined });
      location.replace("#person/" + s.me);
    }
    function del() {
      if (!old || !confirm(plan ? "Delete this plan for everyone going? It can be restored from the sheet." : "Delete this trip for everyone on it? It can be restored from the sheet.")) return;
      Data.send("deleteTrip", { id: old.id }); location.hash = "#crew";
    }

    // Keep the draft up to date after every tap or keystroke (new trips only).
    function keepDraft() {
      if (old || saving) return;
      var blank = !sel.peaks.length && sel.people.length === 1 && sel.people[0] === s.me && !Object.keys(sel.skip).length &&
        dateIn.value === TODAY_TEXT && !others.value.trim() && !nick.value.trim() &&
        !stayedText() && !endIn.value.trim() && !anyNote() && !starOn && !starLabel.value.trim() && keyFor === null && trailPick === null &&
        !bonusPick.get().length && !linkPick.get().length;
      if (blank) dropDraft(); else put({ me: s.me, at: Date.now(), tripId: tripId, newIds: newIds, sel: sel, dateText: dateIn.value,
        others: others.value, snack: snack.value, gear: gear.value, lessons: lessons.value, leave: leave.value, stayed: stayedText(), endText: endIn.value, days: dayOf, nick: nick.value, note: note.value, starOn: starOn, starLabel: starLabel.value, keyFor: keyFor, trails: trailPick,
        bonus: bonusPick.get(), links: linkPick.get() });
      startOver.classList.toggle("hidden", blank);
    }
    var startOver = h("button", { type: "button", class: "btn light wide mt" + (draft ? "" : " hidden"), onclick: /** @param {MouseEvent} e */ function (e) {
      if (!confirm("Clear this form and start over?")) return;
      e.stopPropagation(); // so keepDraft below doesn't save the old form again
      dropDraft(); App.route();
    } }, "Start over");

    redraw(); drawPeople(); drawFor(); readDate(); readEnd();
    peakBox.id = "peakList";
    /** @param {number} n @param {string} title */
    function step(n, title) { return h("h2", { class: "plan-step" }, h("span", { class: "step-no" }, String(n)), title); }
    var mainBtn = canEdit ? h("button", { class: "btn wide", onclick: save }, old && !plan ? "Save changes" : "Save trip")
      : h("button", { class: "btn wide", onclick: joinIt }, "I was there: add me");
    var body = h("main", { class: "screen log" },
      // Owner, Dec 11 2026: nickname is step 1; snack, gear, lessons, note and key event all sit under Trip details.
      step(1, "Trip nickname"), h("label", { for: "nick", class: "sr-only" }, "Trip nickname"), nick,
      step(2, "When"),
      h("label", { for: "date" }, "First day"), dateIn, dateRead,
      h("label", { for: "end" }, "Last day"), endIn, endRead,
      step(3, "Peaks"),
      pickedBox,
      h("div", { class: "mt" }, peakBox),
      step(4, "Who went"), peopleBox,
      h("label", { for: "others" }, "Others who went"), others,
      grid, daysBox,
      step(5, "Bonus list peaks"), bonusPick.el,
      step(6, "Linked trips"), linkPick.el,
      step(7, "Trip details"),
      nightsBox, siteList,
      h("label", { for: "snack" }, "Favorite snack"), snack,
      h("label", { for: "gear" }, "Favorite gear"), gear,
      h("label", { for: "lessons" }, "Lessons learned"), lessons,
      h("label", { for: "leave" }, "Gear you would leave behind next time"), leave,
      h("label", { for: "note" }, "Your note"), note,
      h("label", { for: "starLabel", class: "key-label" }, "Key event"),
      starBtn, starLabel, forBox,
      // Save stays in reach at the bottom of the screen, with any problem shown right above it.
      old ? null : startOver,
      old && canDelete && !plan ? h("button", { class: "btn red wide mt", onclick: del }, "Delete trip") : null,
      h("div", { class: "save-bar" }, msg, mainBtn));
    body.addEventListener("input", keepDraft);
    body.addEventListener("click", keepDraft); // runs after each button's own handler
    // A problem message goes away as soon as the person changes something.
    /** @param {Event} e */
    function clearMsg(e) { if (e.target !== mainBtn) msg.textContent = ""; }
    body.addEventListener("click", clearMsg); body.addEventListener("input", clearMsg);
    return { top: App.top(plan ? "Log the trip" : old ? "Edit trip" : "Log a hike", old ? U.tripTitle(old) : "", !!old), body: body };
  }
  // The unsaved new trip lives in localStorage ("pb.draft") so it survives iOS closing the app.
  // It's dropped once saved, after 3 days, if it belongs to someone else, or if its trip already exists.
  var DRAFT = "pb.draft", DRAFT_DAYS = 3;
  /** @param {Draft} v */
  function put(v) { try { localStorage.setItem(DRAFT, JSON.stringify(v)); } catch (e) { /* storage full: carry on */ } }
  function dropDraft() { try { localStorage.removeItem(DRAFT); } catch (e) { /* ignore */ } }
  /** @param {AppState} s @returns {Draft | null} */
  function loadDraft(s) {
    /** @type {Draft | null} */ var d; try { d = JSON.parse(localStorage.getItem(DRAFT) || "null"); } catch (e) { d = null; }
    var tid = d ? d.tripId : "";
    if (!d || d.me !== s.me || Date.now() - d.at > DRAFT_DAYS * 864e5 || s.trips.some(function (t) { return t.id === tid; })) { dropDraft(); return null; }
    return d;
  }

  // A recorded hike (js/screens/record.js) opens the Log with its date and summits filled in. A log already started and
  // not saved is never written over: returns false and leaves it alone.
  /** @param {DateText} date @param {string[]} peaks @returns {boolean} */
  function fill(date, peaks) {
    var s = Data.state;
    if (loadDraft(s)) return false;
    put({ me: s.me, at: Date.now(), tripId: U.newId(), newIds: {}, sel: { peaks: peaks, people: [s.me], skip: {} }, dateText: U.niceDate(date) });
    return true;
  }

  // Typing where you stayed offers the DEC lean-to and campsite names (also used on the trip card's Stayed at editor).
  function makeSiteList() {
    return h("datalist", { id: "siteList" }, (typeof LEANTOS === "undefined" ? [] : LEANTOS.concat(CAMPSITES))
      .map(function (p) { return p[0]; }).filter(function (n, i, all) { return !/^campsite$/i.test(n) && all.indexOf(n) === i; }).sort()
      .map(function (n) { return h("option", { value: n }); }));
  }

  function gone() {
    return { top: App.top("Trip not found", "", true), body: h("main", { class: "screen" },
      h("p", null, "That trip isn't here. It may have been deleted, or this phone hasn't caught up yet."),
      h("a", { class: "btn wide mt", href: "#log" }, "Log a new hike")) };
  }
  return { view: view, siteList: makeSiteList, fill: fill };
})();
