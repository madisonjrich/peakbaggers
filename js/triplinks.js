// @ts-check
// TRIP LINKS (owner, Dec 17 2026: "On some of the High Peaks trips in that same weekend, we also did a fire tower.
// I need to be able to link the other trips and bonus peaks with High Peaks trips.")
// Two pieces, used by both kinds of trip (46 hikes: js/screens/tripcard.js + log.js; other trips: othertrips.js + otherlog.js):
// - Bonus peaks: any trip can carry bonus-list stops (Trips `bonus` column). They tick those lists for everyone who
//   went (js/screens/bonus.js through OtherTrips.bonusFor), the same way an other trip's do.
// - Linked trips: two saved trips marked as one outing (Trips `links` column, trip ids). The server writes a link on
//   both rows (apps-script/TripEdits.gs setLinks); the phone reads it from either side, so a half-written link still shows.
// Each piece has a picker (for Edit trip, and a sheet opened by press and hold on the card) and a card row.
var TripLinks = (function () {
  "use strict";
  var h = U.h;
  var NEAR_DAYS = 3; // "near these dates": up to 3 days before the first day or after the last

  /** @param {string | undefined} v @returns {string[]} */
  function split(v) { return String(v || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean); }
  /** @param {string[]} list @param {string} v */
  function toggle(list, v) { var i = list.indexOf(v); if (i < 0) list.push(v); else list.splice(i, 1); }
  /** A saved trip someone can open: not deleted, not a plan. @param {Trip | undefined} t */
  function live(t) { return !!t && t.deleted !== "Y" && !U.isPlan(t); }
  /** @param {Id} id @returns {Trip | undefined} */
  function tripOf(id) { return Data.state.trips.filter(function (x) { return x.id === id; })[0]; }

  // ---------- Linked trips ----------
  /** The trips linked to this one, from either side, oldest first. @param {Id} tripId @returns {Trip[]} */
  function linked(tripId) {
    var t = tripOf(tripId), ids = t ? split(t.links) : [];
    Data.state.trips.forEach(function (x) { if (x.id !== tripId && split(x.links).indexOf(tripId) >= 0 && ids.indexOf(x.id) < 0) ids.push(x.id); });
    return ids.map(tripOf).filter(live).map(function (x) { return /** @type {Trip} */ (x); }).sort(byDate);
  }
  /** @param {Trip} a @param {Trip} b */
  function byDate(a, b) { var ka = Rules.sortKey(a.start || ""), kb = Rules.sortKey(b.start || ""); return ka < kb ? -1 : ka > kb ? 1 : 0; }
  /** A trip's name for a chip or a row: nickname, else its peaks or kind. @param {Trip} t */
  function name(t) { return t.title ? Trips.nick(t) : U.isOther(t) ? U.otherName(/** @type {OtherTrip} */ (t)) : Trips.peakNames(t); }
  /** "Sep 12, 2026" or "Date unknown". @param {Trip} t */
  function when(t) { return t.start ? U.niceDate(t.start) + (t.end && t.end !== t.start ? " to " + U.niceDate(t.end) : "") : "Date unknown"; }

  /** Days between two full dates (b - a). @param {string} a @param {string} b */
  function days(a, b) { return Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 864e5); }
  /** Saved trips within NEAR_DAYS of [start, end], nearest first. Only full dates can be near. @param {Id} selfId @param {DateText} start @param {DateText} [end] */
  function near(selfId, start, end) {
    if (!start || Rules.precisionOf(start) !== "day") return [];
    var last = end && Rules.precisionOf(end) === "day" && end > start ? end : start;
    return Data.state.trips.filter(function (x) {
      if (x.id === selfId || !live(x) || !x.start || Rules.precisionOf(x.start) !== "day") return false;
      var xEnd = x.end && Rules.precisionOf(x.end) === "day" && x.end > x.start ? x.end : x.start;
      return days(last, x.start) <= NEAR_DAYS && days(xEnd, start) <= NEAR_DAYS; // the two date ranges come within 3 days
    }).sort(function (a, b) { return Math.abs(days(start, a.start)) - Math.abs(days(start, b.start)); });
  }

  /** One trip as a pick row: kind or peaks, its date, who went. @param {Trip} t @param {boolean} on @param {() => void} tap */
  function tripRow(t, on, tap) {
    var kind = U.isOther(t) ? U.kindLabel(/** @type {OtherTrip} */ (t).kind) || "Other trip" : "High peaks";
    return h("button", { type: "button", class: "pick-row link-trip", "aria-pressed": String(on), onclick: tap },
      h("span", { class: "pick-text" }, h("span", { class: "pick-name" }, name(t)),
        h("span", { class: "pick-sub" }, kind + " · " + when(t))),
      Faces.row(Trips.whoOn(t.id).map(App.person)));
  }

  /**
   * The Linked trips picker: linked ones first (tap to take off), then trips near the dates, then a search over every
   * saved trip. dates() is read each time it draws, so changing the dates on Edit trip changes the suggestions.
   * @param {Id} selfId @param {Id[]} initial @param {() => { start: DateText, end?: DateText }} dates
   * @returns {{ el: HTMLElement, get: () => Id[], redraw: () => void }}
   */
  function linkPicker(selfId, initial, dates) {
    var picked = initial.slice();
    var box = h("div", { class: "link-pick" }), onBox = h("div"), nearBox = h("div"), hitsBox = h("div", { class: "bonus-found" });
    var findIn = /** @type {HTMLInputElement} */ (h("input", { type: "search", id: "linkFind", autocomplete: "off", maxlength: "60",
      placeholder: "Find a trip by name, peak or year" }));
    function draw() {
      U.clear(onBox); U.clear(nearBox); U.clear(hitsBox);
      picked.map(tripOf).filter(live).forEach(function (t) {
        var tt = /** @type {Trip} */ (t);
        onBox.appendChild(tripRow(tt, true, function () { toggle(picked, tt.id); draw(); }));
      });
      var d = dates(), close = near(selfId, d.start, d.end).filter(function (t) { return picked.indexOf(t.id) < 0; });
      if (close.length) {
        nearBox.appendChild(h("p", { class: "bonus-label" }, "Near these dates"));
        close.slice(0, 6).forEach(function (t) { nearBox.appendChild(tripRow(t, false, function () { toggle(picked, t.id); draw(); })); });
      }
      var q = findIn.value.trim().toLowerCase();
      if (q.length < 2) return;
      var hits = Data.state.trips.filter(function (t) {
        return t.id !== selfId && live(t) && picked.indexOf(t.id) < 0 && (name(t) + " " + U.tripTitle(t) + " " + (t.start || "")).toLowerCase().indexOf(q) >= 0;
      }).sort(byDate).reverse();
      hits.slice(0, 8).forEach(function (t) { hitsBox.appendChild(tripRow(t, false, function () { toggle(picked, t.id); findIn.value = ""; draw(); })); });
      if (!hits.length) hitsBox.appendChild(h("p", { class: "small quiet" }, "No saved trip matches."));
      else if (hits.length > 8) hitsBox.appendChild(h("p", { class: "small quiet" }, (hits.length - 8) + " more: type more of the name."));
    }
    findIn.addEventListener("input", draw);
    box.appendChild(onBox); box.appendChild(nearBox);
    box.appendChild(h("label", { for: "linkFind", class: "sr-only" }, "Find a trip to link"));
    box.appendChild(findIn); box.appendChild(hitsBox);
    draw();
    return { el: box, get: function () { return picked.slice(); }, redraw: draw };
  }

  /** Same trips, any order? @param {string[]} a @param {string[]} b */
  function same(a, b) { return a.length === b.length && a.every(function (x) { return b.indexOf(x) >= 0; }); }
  /** The ids linked now (both sides), for "did it change". @param {Id} tripId */
  function linkedIds(tripId) { return linked(tripId).map(function (t) { return t.id; }); }

  /**
   * The card's Linked trips row: one button per linked trip, opening its card. Shown only when there are links.
   * @param {Trip} t @param {(id: Id) => void} go opens another trip's card (closing this one first)
   */
  function linkRow(t, go) {
    var list = linked(t.id);
    if (!list.length) return null;
    return TripCard.row("Linked trips", h("span", { class: "peak-links link-list" }, list.map(function (x) {
      return h("button", { type: "button", class: "peak-link", "aria-label": name(x) + ", " + when(x) + ": open its card",
        onclick: function () { go(x.id); } }, name(x));
    })), "edit-links");
  }
  /** Press and hold the row (or Link a trip): the picker in a sheet, saved on its own. @param {Trip} t @param {() => void} done */
  function editLinks(t, done) {
    var pick = linkPicker(t.id, linkedIds(t.id), function () { return { start: t.start, end: t.end }; });
    var close = App.sheet("Linked trips", h("div", null, pick.el,
      h("button", { class: "btn wide mt", onclick: function () {
        var ids = pick.get();
        if (!same(ids, linkedIds(t.id))) Data.send("editTrip", { id: t.id, links: ids.join(",") });
        close(); done();
      } }, "Save")), "edit-sheet");
  }

  // ---------- Bonus peaks ----------
  /**
   * The Bonus list peaks picker: picked ones as chips, a search box, matches under it (every bonus list's stops,
   * not the 46, which are logged as climbs).
   * @param {string[]} initial @param {string} [inputId] @returns {{ el: HTMLElement, get: () => string[] }}
   */
  function bonusPicker(initial, inputId) {
    var bonus = initial.slice(), id = inputId || "bonusFind";
    var pickedBox = h("div", { class: "chips" }), hitsBox = h("div", { class: "bonus-found" });
    var findIn = /** @type {HTMLInputElement} */ (h("input", { type: "search", id: id, autocomplete: "off", maxlength: "60",
      placeholder: "Find a peak, fire tower or waterfall" }));
    function draw() {
      U.clear(pickedBox);
      bonus.forEach(function (k) {
        var st = OtherTrips.stop(k);
        pickedBox.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": "true", "aria-label": "Remove " + (st ? st.name : k),
          onclick: function () { toggle(bonus, k); draw(); } }, st ? st.name : k));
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
          onclick: function () { toggle(bonus, st.key); draw(); } },
          h("span", { class: "pick-text" }, h("span", { class: "pick-name" }, st.name),
            h("span", { class: "pick-sub" }, names.slice(0, 2).join(", ") + (names.length > 2 ? " and " + (names.length - 2) + " more" : ""))),
          st.elev ? h("span", { class: "bonus-elev" }, Math.round(st.elev).toLocaleString() + " ft") : null));
      });
      if (!hits.length) hitsBox.appendChild(h("p", { class: "small quiet" }, "None found. The 46 go under Peaks."));
      else if (hits.length > 12) hitsBox.appendChild(h("p", { class: "small quiet" }, (hits.length - 12) + " more: type more of the name."));
    }
    findIn.addEventListener("input", draw);
    draw();
    return { el: h("div", { class: "bonus-pick" }, pickedBox, h("label", { for: id, class: "sr-only" }, "Find a bonus list peak"), findIn, hitsBox),
      get: function () { return bonus.slice(); } };
  }

  /** The card's Bonus peaks row: each opens its list (the first one it's on) for whoever's card this is. @param {Trip} t @param {Id} viewer */
  function bonusRow(t, viewer) {
    var ts = OtherTrips.tripStops(t);
    if (!ts.length) return null;
    return TripCard.row("Bonus peaks", h("span", { class: "peak-links" }, ts.map(function (st) {
      return h("a", { class: "peak-link", href: "#person/" + viewer + "/bonus/" + st.lists[0].id, "aria-label": st.name + ": open " + st.lists[0].name }, st.name);
    })), "edit-bonus");
  }
  /** Press and hold the row: the picker in a sheet, saved on its own. @param {Trip} t @param {() => void} done */
  function editBonus(t, done) {
    var was = split(t.bonus), pick = bonusPicker(was, "bonusFindSheet");
    var close = App.sheet("Bonus peaks", h("div", null, pick.el,
      h("button", { class: "btn wide mt", onclick: function () {
        var now = pick.get();
        if (!same(now, was) || now.join(",") !== was.join(",")) Data.send("editTrip", { id: t.id, bonus: now.join(",") });
        close(); done();
      } }, "Save")), "edit-sheet");
  }

  return { linked: linked, linkPicker: linkPicker, linkRow: linkRow, editLinks: editLinks, linkedIds: linkedIds, same: same,
    bonusPicker: bonusPicker, bonusRow: bonusRow, editBonus: editBonus, near: near, split: split };
})();
