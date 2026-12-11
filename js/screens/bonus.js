// @ts-check
// BONUS LISTS (owner, Dec 11 2026: "add these bonus lists to the app under peaks, as a clickable checklist").
// On a hiker's Peaks page, under the board: one row per list (data/bonuslists.js) with how far along they are.
// Tap a list for its checklist page (#person/ID/bonus/LIST). Tap a peak there to tick or untick it; the tick is saved
// on the sheet's Bonus tab (Data.send "saveBonus"), one row per person + peak, so a peak on several lists is ticked
// once. Peaks of the 46 are ticked from the hike log instead (BonusRules.forty6) and open the peak card.
// Two lists fill in by themselves: The Grid (from the log) and Hiking Simulator (from finished simulator hikes).
// Only the hiker (or whoever logs for them, App.canActFor) can tick; everyone else sees the list read-only.
var Bonus = (function () {
  "use strict";
  var h = U.h, K = BonusRules.key;

  /** @param {Person} person */
  function hasFor(person) {
    return BonusRules.ticked(Data.state.bonus || [], person.id, Rules.personStats(Data.state, person.id).done);
  }
  /** @param {number} done @param {number} goal */
  function count(done, goal) {
    return h("span", { class: "bonus-count" + (done >= goal ? " full" : "") }, done + " / " + goal);
  }

  // The section on the Peaks page: one row per list, in the order of data/bonuslists.js.
  /** @param {Person} person */
  function section(person) {
    var has = hasFor(person);
    return h("section", { class: "bonus", "aria-label": person.name + "'s bonus lists" },
      h("h3", { class: "mt caps" }, "Bonus lists"),
      gridRow(person),
      simRow(person),
      BONUS_LISTS.map(function (l) {
        var pr = BonusRules.progress(l, has), href = "#person/" + person.id + "/bonus/" + l.id;
        return h("a", { class: "pick-row bonus-row", href: href, "aria-label": l.name + ", " + pr.done + " of " + pr.goal },
          h("span", { class: "pick-name grow" }, l.name), count(pr.done, pr.goal));
      }));
  }

  // The Grid (all 46 in every calendar month, js/screens/peaks.js) as the first bonus list (owner, Dec 11 2026:
  // "make the 46er grid a bonus list"). It fills in from the log, so it has no ticks of its own.
  /** @param {Person} person */
  function gridRow(person) {
    var filled = Rules.grid(Data.state, person.id).filled;
    return h("a", { class: "pick-row bonus-row", href: "#person/" + person.id + "/bonus/grid", "aria-label": "The Grid, " + filled + " of 552" },
      h("span", { class: "pick-name grow" }, "The Grid"), count(filled, 552));
  }

  // Hiking Simulator peaks (owner, Dec 11 2026: "Add simulator peaks to bonus list"): all 46, each ticked once the
  // hiker has finished a Hiking Simulator hike (SimHikes tab) on a route that climbs it. No ticks of its own.
  /** @param {Id} personId @returns {Record<string, boolean>} peak ids */
  function simDone(personId) {
    /** @type {Record<string, boolean>} */ var got = {};
    (Data.state.simhikes || []).forEach(function (s) {
      if (s.person !== personId) return;
      var g = GROUPS.filter(function (x) { return x.id === s.route; })[0];
      if (g) g.peaks.forEach(function (p) { got[p] = true; });
    });
    return got;
  }
  /** @param {Person} person */
  function simRow(person) {
    var n = Object.keys(simDone(person.id)).length;
    return h("a", { class: "pick-row bonus-row", href: "#person/" + person.id + "/bonus/sim", "aria-label": "Hiking Simulator, " + n + " of 46" },
      h("span", { class: "pick-name grow" }, "Hiking Simulator"), count(n, 46));
  }
  // Its page: the 19 routes as headings, each route's peaks under it, ticked from finished simulator hikes.
  /** @param {Person} person */
  function simPage(person) {
    var got = simDone(person.id), n = Object.keys(got).length;
    return h("section", { class: "bonus-page", "aria-label": "Hiking Simulator peaks" },
      h("div", { class: "row between bonus-title" }, h("h2", null, "Hiking Simulator"), count(n, 46)),
      HikeSim.routes().map(function (g) {
        return h("div", { class: "bonus-group", role: "list" }, h("h3", { class: "sub" }, g.name),
          g.peaks.map(function (pid) {
            var p = U.peak(pid), on = !!got[pid];
            return h("div", { class: "pick-row bonus-peak" + (on ? " on" : ""), role: "listitem", "aria-label": p.name + (on ? ", done" : ", not yet") },
              box(), h("span", { class: "pick-text" }, h("span", { class: "pick-name" }, p.name)), h("span", { class: "bonus-elev" }, p.elev.toLocaleString() + " ft"));
          }));
      }),
      h("p", { class: "fine mt" }, "Ticks itself when you finish a hike in the ", h("a", { href: "#hike/pick" }, "Hiking Simulator"), "."));
  }

  // The check box: an empty rounded square, or green with a drawn tick (no text glyphs, impeccable craft floor).
  function box() {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(s.namespaceURI, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "bonus-box");
    p.setAttribute("d", "M6 12.5l4 4 8-9"); s.appendChild(p);
    return s;
  }

  // What a row shows: the check box, the name (and county), the elevation.
  /** @param {BonusPeak} pk */
  function rowKids(pk) {
    var county = pk[2] && pk[2] !== "alt" && pk[2] !== "C" ? pk[2] + " County" : "";
    return [box(), h("span", { class: "pick-text" }, h("span", { class: "pick-name" }, pk[0]),
      county ? h("span", { class: "pick-sub" }, county) : null), h("span", { class: "bonus-elev" }, Math.round(pk[1]).toLocaleString() + " ft")];
  }

  // A peak the hiker ticks by hand: tap to tick, tap again to untick. Saved at once (works with no signal: outbox).
  /** @param {Person} person @param {BonusPeak} pk @param {string} k @param {boolean} on @param {() => void} recount */
  function tickButton(person, pk, k, on, recount) {
    var b = h("button", { type: "button", class: "pick-row bonus-peak" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", onclick: function () {
      on = !on;
      Data.send("saveBonus", { tick: { id: U.newId(), person: person.id, peak: k, on: on ? "Y" : "" } });
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
      recount();
    } }, rowKids(pk));
    return b;
  }

  // One peak row. A 46er opens the peak card (it's ticked from the log); else mine = a tick button; else plain text.
  /** @param {Person} person @param {BonusPeak} pk @param {Record<string, boolean>} has @param {() => void} recount */
  function row(person, pk, has, recount) {
    var k = K(pk[0], pk[1]), on = !!has[k], cls = "pick-row bonus-peak" + (on ? " on" : "");
    var peak46 = PEAKS.filter(function (p) { return p.id === BonusRules.forty6(k); })[0];
    if (peak46) {
      var p46 = peak46;
      return h("button", { type: "button", class: cls, "aria-label": pk[0] + (on ? ", climbed" : ", not yet") + ", one of the 46: open its card",
        onclick: function () { PeakCard.open(person, p46); } }, rowKids(pk));
    }
    if (App.canActFor(person.id)) return tickButton(person, pk, k, on, recount);
    return h("div", { class: cls, role: "listitem", "aria-label": pk[0] + (on ? ", done" : ", not yet") }, rowKids(pk));
  }

  // Group headings where a list has two kinds of peak.
  /** @param {BonusList} l @returns {[string, BonusPeak[]][]} */
  function groups(l) {
    if (l.count === "29er") return [["Main peaks", l.peaks.filter(function (p) { return p[2] !== "alt"; })],
      ["Alternates", l.peaks.filter(function (p) { return p[2] === "alt"; })]];
    if (l.count === "tower") return [["Adirondack towers", l.peaks.filter(function (p) { return p[2] !== "C"; })],
      ["Catskill towers", l.peaks.filter(function (p) { return p[2] === "C"; })]];
    return [["", l.peaks]];
  }
  var RULE = { all: "", "29er": "Any 29 of these: alternates can stand in for main peaks.",
    tower: "18 of the 27 Adirondack towers and all 5 Catskill towers." };

  // The checklist page for one list.
  /** @param {Person} person @param {string} listId */
  function page(person, listId) {
    if (listId === "grid") return Peaks.grid(person);
    if (listId === "sim") return simPage(person);
    var l = BONUS_LISTS.filter(function (x) { return x.id === listId; })[0];
    if (!l) return h("p", null, "That list isn't in the app.");
    var list = l, has = hasFor(person), pr = BonusRules.progress(list, has);
    var counter = count(pr.done, pr.goal);
    function recount() {
      var now = BonusRules.progress(list, hasFor(person));
      counter.textContent = now.done + " / " + now.goal;
      counter.classList.toggle("full", now.done >= now.goal);
    }
    return h("section", { class: "bonus-page", "aria-label": list.name },
      h("div", { class: "row between bonus-title" }, h("h2", null, list.name), counter),
      groups(list).map(function (g) {
        return h("div", { class: "bonus-group", role: App.canActFor(person.id) ? null : "list" },
          g[0] ? h("h3", { class: "sub" }, g[0]) : null,
          g[1].map(function (pk) { return row(person, pk, has, recount); }));
      }),
      h("p", { class: "fine mt" }, RULE[list.count] ? RULE[list.count] + " " : "", "Peaks of the 46 tick themselves from the log. List: ",
        h("a", { href: "https://www.peakbagger.com/list.aspx?lid=" + list.lid, target: "_blank", rel: "noopener" }, "Peakbagger.com"), "."));
  }

  return { section: section, page: page };
})();
