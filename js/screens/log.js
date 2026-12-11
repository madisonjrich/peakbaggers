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
   *   fuzzy?: boolean, fuzzyText?: string, others?: string, snack?: string, gear?: string, lessons?: string, leave?: string,
   *   stayed?: string, nick?: string, note?: string, starOn?: boolean, starLabel?: string, keyFor?: Id[] | null,
   *   trails?: string[] | null }} Draft */

  /** @param {string[]} args @returns {View} */
  function view(args) {
    var s = Data.state, editId = args[0], old = editId ? s.trips.filter(function (t) { return t.id === editId; })[0] : undefined;
    if (editId && (!old || old.deleted === "Y")) return gone();
    var oldClimbs = old ? Rules.live(s.climbs).filter(function (c) { return c.trip === editId; }) : [];
    // A planned trip (owner, Dec 9 2026): "Start the trip log" opens it here, filled in from the plan.
    var plan = !!old && U.isPlan(old);
    // Only people on a trip (or logging for someone on it) can change it. Others can join it. A plan has no climbs yet: anyone can log it.
    var canEdit = !old || plan || oldClimbs.some(function (c) { return App.canActFor(c.person); });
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
    dateIn.addEventListener("input", readDate);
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
    var stayed = h("input", { type: "text", id: "stayed", maxlength: "120", list: "siteList", autocomplete: "off", value: draft ? d.stayed : old ? old.stayed || "" : "" });
    var siteList = h("datalist", { id: "siteList" }, (typeof LEANTOS === "undefined" ? [] : LEANTOS.concat(CAMPSITES))
      .map(function (p) { return p[0]; }).filter(function (n, i, all) { return !/^campsite$/i.test(n) && all.indexOf(n) === i; }).sort()
      .map(function (n) { return h("option", { value: n }); }));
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
    // Trails taken (owner, Dec 9 2026, round 16: "guess, then correct"). Chips for the named DEC trails near the picked
    // peaks; the map's guess (js/trailuse.js) starts pressed. Untouched = save nothing and keep guessing; a tap saves the list.
    /** @type {string[] | null} */
    var trailPick = draft ? d.trails || null : old && TrailUse.saved(old).length ? TrailUse.saved(old) : null;
    var trailBox = h("div", { class: "trail-pick" });
    function drawTrails() {
      U.clear(trailBox);
      var on = trailPick || TrailUse.guess(sel.peaks), names = TrailUse.near(sel.peaks).slice(0, 16);
      on.forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); });
      trailBox.classList.toggle("hidden", !names.length);
      trailBox.appendChild(h("h3", { class: "sub" }, "Trails taken"));
      trailBox.appendChild(h("div", { class: "chips" }, names.map(function (n) {
        return h("button", { type: "button", class: "chip", "aria-pressed": String(on.indexOf(n) >= 0), onclick: function () {
          if (trailPick === null) trailPick = on.slice();
          toggle(trailPick, n); drawTrails(); } }, n);
      })));
    }
    var peakBox = h("div", { class: "chips peak-pick" }), pickedBox = h("div", { class: "picked" }), peopleBox = h("div", { class: "chips" }), grid = h("div", { class: "mt" });
    var msg = h("p", { role: "status", class: "small save-msg" });
    // Find a peak: type part of its name (old names work too, e.g. "South Dix"); narrows the buttons below.
    var find = h("input", { type: "search", id: "peakFind", placeholder: "Find a peak", "aria-label": "Find a peak", autocomplete: "off", enterkeyhint: "done" });
    find.addEventListener("input", function () { drawPeaks(); });

    /** @param {string[]} list @param {string} v */
    function toggle(list, v) { var i = list.indexOf(v); if (i < 0) list.push(v); else list.splice(i, 1); }
    var ABC = PEAKS.slice().sort(function (a, b) { return a.short < b.short ? -1 : 1; }); // A to Z
    // Renamed peaks show their old name too (owner, Dec 11 2026): "Grace Peak (East Dix)". The old name is the part
    // in brackets of the peak's full name in data/peaks.js.
    /** @param {Peak} p */
    function label(p) { var was = /\(([^)]+)\)/.exec(p.name); return p.short + (was ? " (" + was[1] + ")" : ""); }
    function redraw() { drawPicked(); drawPeaks(); drawGrid(); drawTrails(); }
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
    // Typing in Find narrows both.
    function drawPeaks() {
      U.clear(peakBox);
      var q = find.value.trim().toLowerCase();
      /** @param {string} text */
      function hit(text) { return !q || text.toLowerCase().indexOf(q) >= 0; }
      var groups = GROUPS.filter(function (g) { return hit(g.name); });
      var list = ABC.filter(function (p) { return hit(p.name + " " + p.short); });
      if (q && !list.length && !groups.length) peakBox.appendChild(h("p", { class: "small" }, "No high peak matches “" + find.value.trim() + "”."));
      groups.forEach(function (g) {
        var n = g.peaks.filter(function (k) { return sel.peaks.indexOf(k) >= 0; }).length;
        peakBox.appendChild(h("button", { type: "button", class: "chip group-chip", "aria-pressed": n === g.peaks.length ? "true" : n ? "mixed" : "false",
          onclick: function () {
            var all = n === g.peaks.length;
            g.peaks.forEach(function (k) { var i = sel.peaks.indexOf(k); if (all && i >= 0) sel.peaks.splice(i, 1); if (!all && i < 0) sel.peaks.push(k); });
            redraw(); } }, g.name));
      });
      if (groups.length && list.length) peakBox.appendChild(h("span", { class: "chip-break", "aria-hidden": "true" }));
      list.forEach(function (p) {
        peakBox.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(sel.peaks.indexOf(p.id) >= 0),
          onclick: function () { toggle(sel.peaks, p.id); redraw(); } }, label(p)));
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
      if (!sel.peaks.length) { msg.textContent = "Pick at least one peak."; return; }
      if (!sel.people.length) { msg.textContent = "Pick who went."; return; }
      if (!sel.people.some(App.canActFor) && (!old || plan)) { msg.textContent = "Include yourself (or someone you log for)."; return; }
      /** @type {ClimbIn[]} */ var climbs = [];
      sel.people.forEach(function (p) { sel.peaks.forEach(function (k) {
        if (sel.skip[p + "|" + k]) return;
        var prev = oldClimbs.filter(function (c) { return c.person === p && c.peak === k; })[0];
        var keepDate = prev && old && old.start === date ? prev.date : date; // keeps day-2 dates on multi-day trips
        var id = prev ? prev.id : (newIds[p + "|" + k] = newIds[p + "|" + k] || U.newId());
        climbs.push({ id: id, person: p, peak: k, date: keepDate });
      }); });
      if (!climbs.length) { msg.textContent = "Every box is unticked."; return; }
      if (starOn && !forList().length) { msg.textContent = "Pick whose key event it is."; return; }
      // title: the trip's nickname (the trip is still listed by its peaks and date)
      /** @type {PayloadOf<"saveTrip">} */
      var payload = { trip: { id: tripId, start: date, end: old && old.end && (!date || old.end >= date) ? old.end : "", title: nick.value.trim(), stayed: stayed.value.trim(), others: others.value.trim(),
        key: starOn ? "Y" : "", keyLabel: starOn ? starLabel.value.trim() : "", keyFor: starOn ? forList().join(",") : "",
        trails: trailPick ? TrailUse.join(trailPick) : "", status: "" }, climbs: climbs,
        known: oldClimbs.map(function (c) { return c.id; }) };
      if (anyNote() || myOldNote) payload.note = noteOf(myOldNote ? myOldNote.id : U.newId());
      var label = btn.textContent; saving = true; btn.disabled = true; btn.textContent = "Saving...";
      if (!old) dropDraft(); // from here the trip is in the phone's outbox, so the draft isn't needed
      Data.send("saveTrip", payload).then(function (r) {
        if (r && r.ok === false) { btn.textContent = label; return; } // App shows what went wrong (or offers to join a duplicate); stays off so it can't be sent twice
        // replace (not a new step) so BACK from the passport doesn't land on this form again
        var who = sel.people.indexOf(s.me) >= 0 ? s.me : (sel.people.filter(App.canActFor)[0] || sel.people[0]);
        location.replace("#person/" + who);
        setTimeout(function () { // after the passport screen has drawn
          App.sheet("Saved", h("div", null, h("p", null, Data.pending().length ? "Saved on this phone. It sends when you have signal." : "Trip saved."),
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
        !stayed.value.trim() && !anyNote() && !starOn && !starLabel.value.trim() && keyFor === null && trailPick === null;
      if (blank) dropDraft(); else put({ me: s.me, at: Date.now(), tripId: tripId, newIds: newIds, sel: sel, dateText: dateIn.value,
        others: others.value, snack: snack.value, gear: gear.value, lessons: lessons.value, leave: leave.value, stayed: stayed.value, nick: nick.value, note: note.value, starOn: starOn, starLabel: starLabel.value, keyFor: keyFor, trails: trailPick });
      startOver.classList.toggle("hidden", blank);
    }
    var startOver = h("button", { type: "button", class: "btn light wide mt" + (draft ? "" : " hidden"), onclick: /** @param {MouseEvent} e */ function (e) {
      if (!confirm("Clear this form and start over?")) return;
      e.stopPropagation(); // so keepDraft below doesn't save the old form again
      dropDraft(); App.route();
    } }, "Start over");

    redraw(); drawPeople(); drawFor(); readDate();
    peakBox.id = "peakList";
    /** @param {number} n @param {string} title */
    function step(n, title) { return h("h2", { class: "plan-step" }, h("span", { class: "step-no" }, String(n)), title); }
    var mainBtn = canEdit ? h("button", { class: "btn wide", onclick: save }, old && !plan ? "Save changes" : "Save trip")
      : h("button", { class: "btn wide", onclick: joinIt }, "I was there: add me");
    var body = h("main", { class: "screen log" },
      step(1, "When"),
      h("label", { for: "date", class: "sr-only" }, "Date"), dateIn, dateRead,
      step(2, "Peaks"),
      pickedBox,
      find,
      h("div", { class: "mt" }, peakBox),
      trailBox,
      step(3, "Who went"), peopleBox,
      h("label", { for: "others" }, "Others who went"), others,
      grid,
      step(4, "Trip details"),
      h("label", { for: "nick" }, "Trip nickname"), nick,
      h("label", { for: "stayed" }, "Stayed at"), stayed, siteList,
      step(5, "Favorite snack"), h("label", { for: "snack", class: "sr-only" }, "Favorite snack"), snack,
      step(6, "Favorite gear"), h("label", { for: "gear", class: "sr-only" }, "Favorite gear"), gear,
      step(7, "Lessons learned"),
      h("label", { for: "lessons", class: "sr-only" }, "Lessons learned"), lessons,
      h("label", { for: "leave" }, "Leave behind next time"), leave,
      step(8, "Your note"), h("label", { for: "note", class: "sr-only" }, "Your note"), note,
      step(9, "Key event"),
      starBtn, starLabel, forBox,
      // Save stays in reach at the bottom of the screen, with any problem shown right above it.
      old ? null : startOver,
      old && canEdit && !plan ? h("button", { class: "btn red wide mt", onclick: del }, "Delete trip") : null,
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

  function gone() {
    return { top: App.top("Trip not found", "", true), body: h("main", { class: "screen" },
      h("p", null, "That trip isn't here. It may have been deleted, or this phone hasn't caught up yet."),
      h("a", { class: "btn wide mt", href: "#log" }, "Log a new hike")) };
  }
  return { view: view };
})();
