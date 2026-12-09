// LOG: add or edit a trip. Pick the date, the peaks (tap a hike group to pick them all; peaks are A to Z), and who went.
// If not everyone did every peak, tap them off under WHO DID WHICH. The trip's name is its peaks and date.
var Log = (function () {
  "use strict";
  var h = U.h;

  function view(args) {
    var s = Data.state, editId = args[0], old = editId && s.trips.filter(function (t) { return t.id === editId; })[0];
    if (editId && (!old || old.deleted === "Y")) return gone();
    var oldClimbs = old ? Rules.live(s.climbs).filter(function (c) { return c.trip === editId; }) : [];
    // A planned trip (owner, Dec 9 2026): "Start the trip log" opens it here, filled in from the plan.
    var plan = U.isPlan(old);
    // Only people on a trip (or logging for someone on it) can change it. Others can join it. A plan has no climbs yet: anyone can log it.
    var canEdit = !old || plan || oldClimbs.some(function (c) { return App.canActFor(c.person); });
    // A new trip that was started but not saved comes back (after switching tabs, a call, or iOS reloading the app).
    var draft = old ? null : loadDraft(s);
    var tripId = draft ? draft.tripId : old ? old.id : U.newId(), newIds = draft ? draft.newIds : {}; // made once, so a double tap can't make two trips
    var saving = false;
    var sel = draft ? draft.sel : { peaks: [], people: [], skip: {} };
    if (plan) {
      sel.peaks = String(old.plan || "").split(",").filter(Boolean);
      sel.people = String(old.going || "").split(",").filter(Boolean);
    } else if (old) {
      oldClimbs.forEach(function (c) { if (sel.peaks.indexOf(c.peak) < 0) sel.peaks.push(c.peak); if (sel.people.indexOf(c.person) < 0) sel.people.push(c.person); });
      sel.people.forEach(function (p) { sel.peaks.forEach(function (k) {
        if (!oldClimbs.some(function (c) { return c.person === p && c.peak === k; })) sel.skip[p + "|" + k] = true; }); });
    } else if (!draft) sel.people.push(s.me);
    var myOldNote = old && Rules.live(s.notes).filter(function (n) { return n.trip === editId && n.person === s.me; })[0];

    var d = draft || {};
    var fuzzy = draft ? d.fuzzy : old && !plan && Rules.precisionOf(old.start) !== "day";
    var dateIn = h("input", { type: "date", id: "date", value: draft ? d.date : old ? (fuzzy ? "" : old.start || U.today()) : U.today(), max: "2100-12-31" });
    var fuzzyIn = h("input", { type: "text", id: "fuzzy", placeholder: "2012-08, 2012, or blank if unknown", value: draft ? d.fuzzyText : fuzzy ? old.start : "", inputmode: "numeric" });
    var fuzzyBox = h("div", { class: fuzzy ? "" : "hidden" }, h("label", { for: "fuzzy" }, "Month or year (YYYY-MM or YYYY)"), fuzzyIn);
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
    var peakBox = h("div", { class: "chips" }), groupBox = h("div", { class: "chips" }), pickedBox = h("div", { class: "picked" }), peopleBox = h("div", { class: "chips" }), grid = h("div", { class: "mt" });
    var msg = h("p", { role: "status", class: "small save-msg" });
    // Find a peak: type part of its name (old names work too, e.g. "South Dix"). The full A to Z list shows
    // by default (owner, Dec 2026) and can be hidden.
    var find = h("input", { type: "search", id: "peakFind", placeholder: "Find a peak", "aria-label": "Find a peak", autocomplete: "off", enterkeyhint: "done" });
    var showAll = true;
    var allBtn = h("button", { type: "button", class: "chip", "aria-expanded": "true", "aria-controls": "peakList", onclick: function () {
      showAll = !showAll; find.value = ""; drawPeaks(); } }, "Hide A to Z");
    find.addEventListener("input", function () { drawPeaks(); });

    function toggle(list, v) { var i = list.indexOf(v); if (i < 0) list.push(v); else list.splice(i, 1); }
    var ABC = PEAKS.slice().sort(function (a, b) { return a.short < b.short ? -1 : 1; }); // A to Z
    function redraw() { drawPicked(); drawGroups(); drawPeaks(); drawGrid(); drawTrails(); }
    // Picked peaks, A to Z, in one row at the top, so a tired hiker can check the list at a glance. Tap one to take it off.
    function drawPicked() {
      U.clear(pickedBox);
      var picked = ABC.filter(function (k) { return sel.peaks.indexOf(k.id) >= 0; });
      pickedBox.classList.toggle("hidden", !picked.length);
      if (!picked.length) return;
      pickedBox.appendChild(h("p", { class: "picked-count" }, picked.length + (picked.length > 1 ? " PEAKS" : " PEAK")));
      pickedBox.appendChild(h("div", { class: "chips" }, picked.map(function (k) {
        return h("button", { type: "button", class: "chip", "aria-pressed": "true", "aria-label": "Remove " + k.short,
          onclick: function () { toggle(sel.peaks, k.id); redraw(); } }, k.short);
      })));
    }
    // Hike groups. Pressed when all its peaks are picked, half-pressed ("mixed") when some are.
    // Tap: picks the rest of the group, or, when all are picked, takes the whole group off.
    function drawGroups() {
      U.clear(groupBox);
      GROUPS.forEach(function (g) {
        var n = g.peaks.filter(function (k) { return sel.peaks.indexOf(k) >= 0; }).length;
        groupBox.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": n === g.peaks.length ? "true" : n ? "mixed" : "false",
          onclick: function () {
            var all = n === g.peaks.length;
            g.peaks.forEach(function (k) { var i = sel.peaks.indexOf(k); if (all && i >= 0) sel.peaks.splice(i, 1); if (!all && i < 0) sel.peaks.push(k); });
            redraw(); } }, g.name));
      });
    }
    // Single peaks: the ones matching what's typed, or all 46 when the A to Z list is open.
    function drawPeaks() {
      U.clear(peakBox);
      var q = find.value.trim().toLowerCase();
      allBtn.setAttribute("aria-expanded", String(showAll || !!q));
      allBtn.textContent = showAll && !q ? "Hide A to Z" : "All 46 A to Z";
      var list = q ? ABC.filter(function (p) { return (p.name + " " + p.short).toLowerCase().indexOf(q) >= 0; }) : showAll ? ABC : [];
      peakBox.classList.toggle("hidden", !list.length && !q);
      if (q && !list.length) peakBox.appendChild(h("p", { class: "small" }, "No high peak matches “" + find.value.trim() + "”."));
      list.forEach(function (p) {
          peakBox.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(sel.peaks.indexOf(p.id) >= 0),
            onclick: function () { toggle(sel.peaks, p.id); redraw(); } }, p.short));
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
      grid.appendChild(h("h2", { class: "caps" }, "Who did which"));
      sel.people.forEach(function (p) {
        grid.appendChild(h("div", { class: "who-did" }, h("b", null, App.person(p).name),
          h("div", { class: "chips" }, ABC.filter(function (k) { return sel.peaks.indexOf(k.id) >= 0; }).map(function (k) {
            var key = p + "|" + k.id;
            return h("button", { type: "button", class: "chip", "aria-pressed": String(!sel.skip[key]),
              "aria-label": App.person(p).name + ": " + k.short, onclick: function (e) {
                if (sel.skip[key]) delete sel.skip[key]; else sel.skip[key] = true;
                e.currentTarget.setAttribute("aria-pressed", String(!sel.skip[key])); } }, k.short);
          }))));
      });
    }

    function save(e) {
      if (saving) return;
      var date = fuzzyBox.classList.contains("hidden") ? dateIn.value : fuzzyIn.value.trim();
      if (date && Rules.precisionOf(date) === "unknown") { msg.textContent = "Date must look like 2026-09-12, 2026-08 or 2026."; return; }
      if (!sel.peaks.length) { msg.textContent = "Pick at least one peak."; return; }
      if (!sel.people.length) { msg.textContent = "Pick who went."; return; }
      if (!sel.people.some(App.canActFor) && (!old || plan)) { msg.textContent = "Include yourself (or someone you log for)."; return; }
      var climbs = [];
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
      var payload = { trip: { id: tripId, start: date, end: old && old.end && (!date || old.end >= date) ? old.end : "", title: nick.value.trim(), stayed: stayed.value.trim(),
        key: starOn ? "Y" : "", keyLabel: starOn ? starLabel.value.trim() : "", keyFor: starOn ? forList().join(",") : "",
        trails: trailPick ? TrailUse.join(trailPick) : "", status: "" }, climbs: climbs,
        known: oldClimbs.map(function (c) { return c.id; }) };
      if (note.value.trim() || myOldNote) payload.note = { id: myOldNote ? myOldNote.id : U.newId(), person: s.me, text: note.value.trim() };
      var label = e.target.textContent; saving = true; e.target.disabled = true; e.target.textContent = "Saving...";
      if (!old) dropDraft(); // from here the trip is in the phone's outbox, so the draft isn't needed
      Data.send("saveTrip", payload).then(function (r) {
        if (r && r.ok === false) { e.target.textContent = label; return; } // App shows what went wrong (or offers to join a duplicate); stays off so it can't be sent twice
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
    function joinIt(e) {
      if (saving) return; saving = true; e.target.disabled = true;
      var peaks = sel.peaks.slice();
      Data.send("joinTrip", { trip: old.id, climbs: peaks.map(function (k) { return { id: U.newId(), person: s.me, peak: k, date: old.start }; }),
        note: note.value.trim() ? { id: U.newId(), person: s.me, text: note.value.trim() } : null });
      location.replace("#person/" + s.me);
    }
    function del() {
      if (!confirm(plan ? "Delete this plan for everyone going? It can be restored from the sheet." : "Delete this trip for everyone on it? It can be restored from the sheet.")) return;
      Data.send("deleteTrip", { id: old.id }); location.hash = "#crew";
    }

    // Keep the draft up to date after every tap or keystroke (new trips only).
    function keepDraft() {
      if (old || saving) return;
      var blank = !sel.peaks.length && sel.people.length === 1 && sel.people[0] === s.me && !Object.keys(sel.skip).length &&
        dateIn.value === U.today() && fuzzyBox.classList.contains("hidden") && !fuzzyIn.value.trim() &&
        !stayed.value.trim() && !note.value.trim() && !starOn && !starLabel.value.trim() && keyFor === null && trailPick === null;
      if (blank) dropDraft(); else put({ me: s.me, at: Date.now(), tripId: tripId, newIds: newIds, sel: sel, date: dateIn.value,
        fuzzy: !fuzzyBox.classList.contains("hidden"), fuzzyText: fuzzyIn.value, stayed: stayed.value, nick: nick.value, note: note.value, starOn: starOn, starLabel: starLabel.value, keyFor: keyFor, trails: trailPick });
      startOver.classList.toggle("hidden", blank);
    }
    var startOver = h("button", { type: "button", class: "btn light wide mt" + (draft ? "" : " hidden"), onclick: function (e) {
      if (!confirm("Clear this form and start over?")) return;
      e.stopPropagation(); // so keepDraft below doesn't save the old form again
      dropDraft(); App.route();
    } }, "Start over");

    redraw(); drawPeople(); drawFor();
    peakBox.id = "peakList";
    var mainBtn = canEdit ? h("button", { class: "btn wide", onclick: save }, old && !plan ? "Save changes" : "Save trip")
      : h("button", { class: "btn wide", onclick: joinIt }, "I was there: add me");
    var body = h("main", { class: "screen log" },
      h("label", { for: "date" }, "Date"), dateIn,
      h("button", { type: "button", class: "chip mt", onclick: function () { fuzzyBox.classList.toggle("hidden"); } }, "I only know the month or year"),
      fuzzyBox,
      h("h2", { class: "caps" }, "Peaks"),
      pickedBox,
      h("h3", { class: "sub" }, "Hike groups"), groupBox,
      h("h3", { class: "sub" }, "One peak"),
      h("div", { class: "find-row" }, find, allBtn),
      h("div", { class: "mt" }, peakBox),
      trailBox,
      h("h2", { class: "caps" }, "Who went"), peopleBox, grid,
      h("label", { for: "nick" }, "Trip nickname"), nick,
      h("label", { for: "stayed" }, "Stayed at"), stayed, siteList,
      h("label", { for: "note" }, "Your note"), note,
      h("div", { class: "mt" }, starBtn), starLabel, forBox,
      // Save stays in reach at the bottom of the screen, with any problem shown right above it.
      old ? null : startOver,
      old && canEdit && !plan ? h("button", { class: "btn red wide mt", onclick: del }, "Delete trip") : null,
      h("div", { class: "save-bar" }, msg, mainBtn));
    body.addEventListener("input", keepDraft);
    body.addEventListener("click", keepDraft); // runs after each button's own handler
    // A problem message goes away as soon as the person changes something.
    function clearMsg(e) { if (e.target !== mainBtn) msg.textContent = ""; }
    body.addEventListener("click", clearMsg); body.addEventListener("input", clearMsg);
    return { top: App.top(plan ? "Log the trip" : old ? "Edit trip" : "Log a hike", old ? U.tripTitle(old) : "", !!old), body: body };
  }
  // The unsaved new trip lives in localStorage ("pb.draft") so it survives iOS closing the app.
  // It's dropped once saved, after 3 days, if it belongs to someone else, or if its trip already exists.
  var DRAFT = "pb.draft", DRAFT_DAYS = 3;
  function put(v) { try { localStorage.setItem(DRAFT, JSON.stringify(v)); } catch (e) { /* storage full: carry on */ } }
  function dropDraft() { try { localStorage.removeItem(DRAFT); } catch (e) { /* ignore */ } }
  function loadDraft(s) {
    var d; try { d = JSON.parse(localStorage.getItem(DRAFT) || "null"); } catch (e) { d = null; }
    if (!d || d.me !== s.me || Date.now() - d.at > DRAFT_DAYS * 864e5 || s.trips.some(function (t) { return t.id === d.tripId; })) { dropDraft(); return null; }
    return d;
  }

  function gone() {
    return { top: App.top("Trip not found", "", true), body: h("main", { class: "screen" },
      h("p", null, "That trip isn't here. It may have been deleted, or this phone hasn't caught up yet."),
      h("a", { class: "btn wide mt", href: "#log" }, "Log a new hike")) };
  }
  return { view: view };
})();
