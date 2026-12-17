// @ts-check
// LOG ANOTHER TRIP (owner, Dec 15 2026): a canoe, kayak, camping or backpacking trip, anything that isn't a 46 hike.
// #other = a new one (from the yellow + menu or the empty Other trips list), #other/ID = edit one.
// Numbered steps like Log a hike: nickname, kind, when, where, bonus list peaks, who went, then where you stayed and your note.
// Photos are added on the trip card once it's saved (Add photos), the same as a hike.
// A new trip that isn't saved yet is kept on the phone (pb.otherdraft) for 3 days, like Log a hike's draft.
var OtherLog = (function () {
  "use strict";
  var h = U.h;
  /** @typedef {{ me: Id, at: number, tripId: Id, noteId: Id, nick: string, kinds: string[], dateText: string, endText: string, place: string,
   *   people: Id[], others: string, stayed: string[], note: string, bonus?: string[] }} Draft */
  var DRAFT = "pb.otherdraft", DRAFT_DAYS = 3;

  /** @param {string[]} args @returns {View} */
  function view(args) {
    var s = Data.state, editId = args[0];
    var found = editId ? s.trips.filter(function (t) { return t.id === editId; })[0] : undefined;
    if (editId && (!found || found.deleted === "Y" || !U.isOther(found))) return gone();
    var old = found && U.isOther(found) ? found : null;
    var d = old ? null : loadDraft(s);
    var tripId = d ? d.tripId : old ? old.id : U.newId(); // made once, so a double tap can't make two trips
    var oldId = old ? old.id : "";
    var myOldNote = old ? Rules.live(s.notes).filter(function (n) { return n.trip === oldId && n.person === s.me; })[0] : undefined;
    var noteId = d ? d.noteId : myOldNote ? myOldNote.id : U.newId();
    var saving = false;
    /** @param {DateText | undefined} x */
    function shown(x) { return x ? U.niceDate(x) : ""; }

    var nick = h("input", { type: "text", id: "nick", maxlength: "80", autocomplete: "off", placeholder: "Optional",
      value: d ? d.nick : old ? old.title || "" : "" });
    /** @type {string[]} */ var kinds = d ? d.kinds.slice() : old ? String(old.kind || "").split(",").filter(Boolean) : [];
    var kindBox = h("div", { class: "chips" });
    function drawKinds() {
      U.clear(kindBox);
      U.OTHER_KINDS.forEach(function (k) {
        kindBox.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(kinds.indexOf(k[0]) >= 0),
          onclick: function () { toggle(kinds, k[0]); drawKinds(); } }, k[1]));
      });
    }

    // Dates typed any way, as on Log a hike (Rules.parseDate): "Aug 10 2025", "8/10/25", "August 2025", "2025".
    var dateIn = h("input", { type: "text", id: "date", autocomplete: "off", maxlength: "40", value: d ? d.dateText : old ? shown(old.start) : "" });
    var dateRead = h("p", { class: "small date-read", "aria-live": "polite" });
    function readDate() {
      var v = Rules.parseDate(dateIn.value), p = v === null ? "unknown" : Rules.precisionOf(v);
      dateRead.classList.toggle("bad", v === null);
      dateRead.textContent = v === null ? "Can't read that date. Try 8/10/2025, Aug 2025 or 2025." : v === "" ? "Saves with no date"
        : "Saves as " + U.niceDate(v) + (p === "month" ? " (month only)" : p === "year" ? " (year only)" : "");
    }
    var endIn = h("input", { type: "text", id: "end", autocomplete: "off", maxlength: "40", placeholder: "Same day",
      value: d ? d.endText : old && old.end && old.end !== old.start ? shown(old.end) : "" });
    var endRead = h("p", { class: "small date-read", "aria-live": "polite" });
    function readEnd() {
      var v = endIn.value.trim() ? Rules.parseDate(endIn.value) : "", a = Rules.parseDate(dateIn.value);
      endRead.classList.toggle("bad", v === null || (!!v && !!a && v < a));
      endRead.textContent = v === null ? "Can't read that date." : !v ? "" : a && v < a ? "The last day is before the first day."
        : Rules.precisionOf(v) !== "day" || !a || Rules.precisionOf(a) !== "day" ? "Both days need a day, month and year." : "Last day " + U.niceDate(v);
    }
    /** The trip's days when both are whole days (at most 30). @returns {DateText[]} */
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
    dateIn.addEventListener("input", function () { readDate(); readEnd(); drawNights(); });
    endIn.addEventListener("input", function () { readEnd(); drawNights(); });

    var place = h("input", { type: "text", id: "place", maxlength: "200", autocomplete: "off", placeholder: "A lake, a trail, a campground",
      value: d ? d.place : old ? old.place || "" : "" });

    // Bonus-list peaks done on the trip (owner, Dec 15 2026): picked from every bonus list's stops (not the 46, which
    // are logged as hikes). Saving ticks them on those lists for everyone who went (js/screens/bonus.js).
    /** @type {string[]} */ var bonus = d ? (d.bonus || []).slice() : old ? String(old.bonus || "").split(",").filter(Boolean) : [];
    var pickedBox = h("div", { class: "chips" }), findIn = h("input", { type: "search", id: "bonusFind", autocomplete: "off", maxlength: "60",
      placeholder: "Find a peak, fire tower or waterfall" }), hitsBox = h("div", { class: "bonus-found" });
    function drawBonus() {
      U.clear(pickedBox);
      bonus.forEach(function (k) {
        var st = OtherTrips.stop(k);
        pickedBox.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": "true", "aria-label": "Remove " + (st ? st.name : k),
          onclick: function () { toggle(bonus, k); drawBonus(); } }, st ? st.name : k));
      });
      U.clear(hitsBox);
      var q = findIn.value.trim().toLowerCase();
      if (q.length < 2) return;
      var hits = OtherTrips.stops().filter(function (st) {
        return st.name.toLowerCase().indexOf(q) >= 0 || st.lists.some(function (l) { return l.name.toLowerCase().indexOf(q) >= 0; });
      });
      hits.slice(0, 12).forEach(function (st) {
        var on = bonus.indexOf(st.key) >= 0, names = st.lists.map(function (l) { return l.name; });
        hitsBox.appendChild(h("button", { type: "button", class: "pick-row bonus-peak" + (on ? " on" : ""), "aria-pressed": String(on),
          onclick: function () { toggle(bonus, st.key); drawBonus(); } },
          h("span", { class: "pick-text" }, h("span", { class: "pick-name" }, st.name),
            h("span", { class: "pick-sub" }, names.slice(0, 2).join(", ") + (names.length > 2 ? " and " + (names.length - 2) + " more" : ""))),
          st.elev ? h("span", { class: "bonus-elev" }, Math.round(st.elev).toLocaleString() + " ft") : null));
      });
      if (!hits.length) hitsBox.appendChild(h("p", { class: "small quiet" }, "None found. The 46 go under Log a hike."));
      else if (hits.length > 12) hitsBox.appendChild(h("p", { class: "small quiet" }, (hits.length - 12) + " more: type more of the name."));
    }
    findIn.addEventListener("input", drawBonus);

    /** @type {Id[]} */ var people = d ? d.people.slice() : old ? Trips.whoOn(old.id) : [s.me];
    var peopleBox = h("div", { class: "chips" });
    function drawPeople() {
      U.clear(peopleBox);
      App.hikers().forEach(function (p) {
        peopleBox.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(people.indexOf(p.id) >= 0),
          onclick: function () { toggle(people, p.id); drawPeople(); } }, p.name));
      });
    }
    var others = h("input", { type: "text", id: "others", maxlength: "500", autocomplete: "off", placeholder: "Names, with commas",
      value: d ? d.others : old ? old.others || "" : "" });

    // Where they stayed, one box per night (Trips stayed column, one line per night), offering DEC lean-to and campsite names.
    /** @type {string[]} */ var stayedVals = d ? d.stayed.slice() : String(old ? old.stayed || "" : "").split("\n");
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
    var note = h("textarea", { id: "note", maxlength: "5000" }, d ? d.note : myOldNote ? myOldNote.text || "" : "");
    var msg = h("p", { role: "status", class: "small save-msg" });

    /** @param {string[]} list @param {string} v */
    function toggle(list, v) { var i = list.indexOf(v); if (i < 0) list.push(v); else list.splice(i, 1); }

    /** @param {MouseEvent} e */
    function save(e) {
      if (saving) return;
      var btn = /** @type {HTMLButtonElement} */ (e.currentTarget);
      var date = Rules.parseDate(dateIn.value);
      if (date === null) { msg.textContent = "Can't read the date. Try 8/10/2025, Aug 2025 or 2025."; return; }
      var end = endIn.value.trim() ? Rules.parseDate(endIn.value) : "";
      if (end === null || (end && (Rules.precisionOf(end) !== "day" || Rules.precisionOf(date) !== "day" || end < date))) {
        msg.textContent = "Check the last day: it needs a full date on or after the first day."; return; }
      if (!people.length) { msg.textContent = "Pick who went."; return; }
      if (!old && !people.some(App.canActFor)) { msg.textContent = "Include yourself (or someone you log for)."; return; }
      /** @type {PayloadOf<"saveOther">} */
      var payload = { trip: { id: tripId, start: date, end: end && end > date ? end : "", title: nick.value.trim(),
        kind: U.OTHER_KINDS.map(function (k) { return k[0]; }).filter(function (k) { return kinds.indexOf(k) >= 0; }).join(","),
        place: place.value.trim(), going: people.join(","), others: others.value.trim(), stayed: stayedText(), bonus: bonus.join(",") } };
      // Your note: saved with the trip (Notes tab). Emptying it deletes it.
      // Keep the snack/gear/lessons/leave a hike's note may have, so editing here can't wipe them.
      if (note.value.trim() || myOldNote) payload.note = { id: noteId, person: s.me, text: note.value.trim(),
        snack: myOldNote ? myOldNote.snack : "", gear: myOldNote ? myOldNote.gear : "", lessons: myOldNote ? myOldNote.lessons : "", leave: myOldNote ? myOldNote.leave : "" };
      saving = true; btn.disabled = true; btn.textContent = "Saving...";
      if (!old) dropDraft();
      // Safe in the phone's outbox already: open the card now; the busy bar shows while it sends (owner, Dec 17 2026).
      var sent = Data.send("saveOther", payload);
      location.replace("#trips/other");
      setTimeout(function () { OtherTrips.open(tripId); }, 60); // after the list has drawn: open the card, where photos are added
      sent.then(function (r) { if (r && r.ok !== false && Data.pending().length) setTimeout(App.toast, 80, "Saved on this phone. It sends when you have signal."); });
    }
    function del() {
      if (!old || !confirm("Delete this trip for everyone on it? It can be restored from the sheet.")) return;
      Data.send("deleteTrip", { id: old.id }); location.replace("#trips/other");
    }
    var canDelete = !!old && (old.created_by === s.me || Trips.whoOn(old.id).some(App.canActFor)); // same rule as the server (Writes.gs deleteTrip)

    function keepDraft() {
      if (old || saving) return;
      var blank = !nick.value.trim() && !kinds.length && !dateIn.value.trim() && !endIn.value.trim() && !place.value.trim() &&
        people.length === 1 && people[0] === s.me && !others.value.trim() && !stayedText() && !note.value.trim() && !bonus.length;
      if (blank) dropDraft();
      else put({ me: s.me, at: Date.now(), tripId: tripId, noteId: noteId, nick: nick.value, kinds: kinds, dateText: dateIn.value, endText: endIn.value,
        place: place.value, people: people, others: others.value, stayed: stayedVals, note: note.value, bonus: bonus });
      startOver.classList.toggle("hidden", blank);
    }
    var startOver = h("button", { type: "button", class: "btn light wide mt" + (d ? "" : " hidden"), onclick: /** @param {MouseEvent} e */ function (e) {
      if (!confirm("Clear this form and start over?")) return;
      e.stopPropagation(); dropDraft(); App.route();
    } }, "Start over");

    drawKinds(); drawPeople(); drawBonus(); drawNights(); readDate(); readEnd();
    /** @param {number} n @param {string} title */
    function step(n, title) { return h("h2", { class: "plan-step" }, h("span", { class: "step-no" }, String(n)), title); }
    var mainBtn = h("button", { class: "btn wide", onclick: save }, old ? "Save changes" : "Save trip");
    var body = h("main", { class: "screen log other-log" },
      step(1, "Trip nickname"), h("label", { for: "nick", class: "sr-only" }, "Trip nickname"), nick,
      step(2, "What kind of trip"), kindBox,
      step(3, "When"),
      h("label", { for: "date" }, "First day"), dateIn, dateRead,
      h("label", { for: "end" }, "Last day"), endIn, endRead,
      step(4, "Where"), h("label", { for: "place", class: "sr-only" }, "Where"), place,
      step(5, "Bonus list peaks"), pickedBox, h("label", { for: "bonusFind", class: "sr-only" }, "Find a bonus list peak"), findIn, hitsBox,
      step(6, "Who went"), peopleBox,
      h("label", { for: "others" }, "Others who went"), others,
      step(7, "Trip details"),
      nightsBox, Log.siteList(),
      h("label", { for: "note" }, "Your note"), note,
      old ? null : startOver,
      old && canDelete ? h("button", { class: "btn red wide mt", onclick: del }, "Delete trip") : null,
      h("div", { class: "save-bar" }, msg, mainBtn));
    body.addEventListener("input", keepDraft);
    body.addEventListener("click", keepDraft);
    /** @param {Event} e */
    function clearMsg(e) { if (e.target !== mainBtn) msg.textContent = ""; }
    body.addEventListener("click", clearMsg); body.addEventListener("input", clearMsg);
    return { top: App.top(old ? "Edit trip" : "Log another trip", old ? U.tripTitle(old) : "", !!old), body: body };
  }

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
      h("a", { class: "btn wide mt", href: "#other" }, "Log another trip")) };
  }
  return { view: view };
})();
