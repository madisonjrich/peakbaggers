// @ts-check
// BONUS LISTS (owner, Dec 11 2026: "add these bonus lists to the app under peaks, as a clickable checklist").
// On a hiker's Peaks page, under the board: one row per list (data/bonuslists.js) with how far along they are.
// Tap a list for its checklist page (#person/ID/bonus/LIST). Tap a peak there to tick or untick it; the tick is saved
// on the sheet's Bonus tab (Data.send "saveBonus"), one row per person + peak, so a peak on several lists is ticked
// once. Peaks of the 46 are ticked from the hike log instead (BonusRules.forty6) and open the peak card.
// Two lists fill in by themselves: The Grid (from the log) and Hiking Simulator (from finished simulator hikes).
// Only the hiker (or whoever logs for them, App.canActFor) can tick; everyone else sees the list read-only.
// Dec 12 2026 (owner): an X closes a list and lands back at the same spot on Peaks; ticking asks the date (Bonus tab
// `date` column); more lists that aren't on Peakbagger (data/challenges.js), shown under their own small headings.
var Bonus = (function () {
  "use strict";
  var h = U.h;

  /** @param {Person} person */
  function hasFor(person) {
    var has = BonusRules.ticked(Data.state.bonus || [], person.id, Rules.personStats(Data.state, person.id).done);
    Object.keys(OtherTrips.bonusFor(person.id)).forEach(function (k) { has[k] = true; }); // done on an other trip (Dec 15 2026)
    return has;
  }
  /** @param {number} done @param {number} goal */
  function count(done, goal) {
    return h("span", { class: "bonus-count" + (done >= goal ? " full" : "") }, done + " / " + goal);
  }

  // The section on the Peaks page: The Grid and Hiking Simulator first, then the lists in file order, under small
  // headings by kind (BonusList.set; the Peakbagger lists have none).
  /** @param {Person} person */
  function section(person) {
    var has = hasFor(person), sets = /** @type {string[]} */ ([]);
    BONUS_LISTS.forEach(function (l) { var t = l.set || "Peakbagger lists"; if (sets.indexOf(t) < 0) sets.push(t); });
    return h("section", { class: "bonus", "aria-label": person.name + "'s bonus lists" },
      h("h3", { class: "mt caps" }, "Bonus lists"),
      gridRow(person),
      simRow(person),
      sets.map(function (t) {
        return [h("h3", { class: "sub" }, t), BONUS_LISTS.filter(function (l) { return (l.set || "Peakbagger lists") === t; }).map(function (l) {
          var pr = BonusRules.progress(l, has);
          return listRow(person, l.id, l.name, pr.done, pr.goal);
        })];
      }));
  }
  // One list's row. Tapping it remembers how far down Peaks was scrolled, so closing the list lands back there.
  /** @param {Person} person @param {string} id @param {string} name @param {number} done @param {number} goal */
  function listRow(person, id, name, done, goal) {
    return h("a", { class: "pick-row bonus-row", href: "#person/" + person.id + "/bonus/" + id, "aria-label": name + ", " + done + " of " + goal,
      onclick: function (/** @type {Event} */ e) { remember(person.id, /** @type {HTMLElement} */ (e.currentTarget)); } },
      h("span", { class: "pick-name grow" }, name), count(done, goal));
  }

  // ---- Back to the same spot (owner, Dec 12 2026) ----
  // The app redraws Peaks from scratch, so its scroll position is kept here when a list opens and put back when
  // Peaks is drawn right after leaving a list (X, swipe back, or the Peaks tab).
  /** @type {{ person: Id, top: number } | null} */ var saved = null;
  var fromList = false, fromPeaks = false;
  window.addEventListener("hashchange", function (e) {
    var list = /#person\/[^/]+\/bonus\//;
    fromList = list.test(e.oldURL);
    if (list.test(e.newURL)) fromPeaks = /#person\/[^/]+\/peaks$/.test(e.oldURL);
  });
  /** @param {Id} personId @param {HTMLElement} el */
  function remember(personId, el) {
    var sc = el.closest(".screen");
    saved = { person: personId, top: sc ? sc.scrollTop : 0 };
  }
  /** Called by js/screens/person.js once Peaks is on screen. @param {Id} personId */
  function restore(personId) {
    if (!fromList || !saved || saved.person !== personId) return;
    var sc = document.querySelector("#app .screen"), top = saved.top;
    if (sc) sc.scrollTop = top;
  }
  // The X at the top right of a list: back to Peaks. If Peaks opened the list, go back in history (as a swipe would).
  /** @param {Person} person */
  function xButton(person) {
    var href = "#person/" + person.id + "/peaks";
    return h("a", { class: "bonus-x", href: href, "aria-label": "Close the list", onclick: function (/** @type {Event} */ e) {
      e.preventDefault();
      if (fromPeaks && history.length > 1) history.back(); else location.replace(href);
    } }, App.icon("close"));
  }

  // The Grid (all 46 in every calendar month, js/screens/peaks.js) as the first bonus list (owner, Dec 11 2026:
  // "make the 46er grid a bonus list"). It fills in from the log, so it has no ticks of its own.
  /** @param {Person} person */
  function gridRow(person) {
    var filled = Rules.grid(Data.state, person.id).filled;
    return listRow(person, "grid", "The Grid", filled, 552);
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
    return listRow(person, "sim", "Hiking Simulator", n, 46);
  }
  // Its page: the 19 routes as headings, each route's peaks under it, ticked from finished simulator hikes.
  /** @param {Person} person */
  function simPage(person) {
    var got = simDone(person.id), n = Object.keys(got).length;
    return h("section", { class: "bonus-page", "aria-label": "Hiking Simulator peaks" },
      h("div", { class: "row bonus-title" }, h("h2", { class: "grow" }, "Hiking Simulator"), count(n, 46)),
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

  // What a row shows: the check box, the name with a small line under it (county, town, miles, or the date it was
  // done), and the elevation (none for stops that aren't summits; waterfall points are in the group headings).
  /** @param {BonusList} l @param {BonusPeak} pk @param {string} [when] */
  function rowKids(l, pk, when) {
    var under = l.id === "ny-county-hp" && pk[2] ? pk[2] + " County" : pk[3] || "";
    var sub = h("span", { class: "pick-sub" }, [under, when ? U.niceDate(when) : ""].filter(Boolean).join(" · "));
    return [box(), h("span", { class: "pick-text" }, h("span", { class: "pick-name" }, pk[0]), sub),
      pk[1] ? h("span", { class: "bonus-elev" }, Math.round(pk[1]).toLocaleString() + " ft") : null];
  }
  /** The date this hiker gave for a hand tick, if any. @param {Id} personId @param {string} k */
  function tickDate(personId, k) {
    var t = (Data.state.bonus || []).filter(function (x) { return x.person === personId && x.peak === k && x.on === "Y"; })[0];
    return t && t.date || "";
  }

  // A stop the hiker ticks by hand: tap to tick, tap again to untick. Saved at once (works with no signal: outbox).
  // Ticking then asks when (owner, Dec 12 2026); Skip keeps the tick with no date.
  /** @param {Person} person @param {BonusList} l @param {BonusPeak} pk @param {string} k @param {boolean} on @param {() => void} recount */
  function tickButton(person, l, pk, k, on, recount) {
    var b = h("button", { type: "button", class: "pick-row bonus-peak" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", onclick: function () {
      on = !on;
      Data.send("saveBonus", { tick: { id: U.newId(), person: person.id, peak: k, on: on ? "Y" : "" } });
      draw(on ? tickDate(person.id, k) : "");
      recount();
      if (on) askDate(person, pk, k, draw);
    } }, rowKids(l, pk, on ? tickDate(person.id, k) : ""));
    /** @param {string} when */
    function draw(when) {
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
      U.clear(b); rowKids(l, pk, when).forEach(function (c) { if (c) b.appendChild(c); });
    }
    return b;
  }

  // "When?" after a tick: typed any way, read like the Log's date box (Rules.parseDate). Starts on today.
  /** @param {Person} person @param {BonusPeak} pk @param {string} k @param {(when: string) => void} done */
  function askDate(person, pk, k, done) {
    var input = h("input", { type: "text", id: "bonus-date", autocomplete: "off", maxlength: "40", value: U.niceDate(U.today()) });
    var read = h("p", { class: "small date-read", "aria-live": "polite" });
    function check() {
      var v = Rules.parseDate(input.value);
      read.classList.toggle("bad", v === null);
      read.textContent = v === null ? "Can't read that date. Try 9/12/2026, Aug 2012 or 2012." : v === "" ? "Saves with no date" : "Saves as " + U.niceDate(v);
      return v;
    }
    input.addEventListener("input", check);
    var close = App.sheet(pk[0], h("div", { class: "bonus-when" },
      h("label", { for: "bonus-date" }, "When did you do it?"), input, read,
      h("div", { class: "row bonus-when-btns" },
        h("button", { type: "button", class: "btn light grow", onclick: function () { close(); } }, "Skip"),
        h("button", { type: "button", class: "btn grow", onclick: function () {
          var v = check();
          if (v === null) return;
          if (v) Data.send("saveBonus", { tick: { id: U.newId(), person: person.id, peak: k, on: "Y", date: v } });
          done(v || ""); close();
        } }, "Save"))), "bonus-when-sheet");
    check();
  }

  // One peak row. A 46er opens the peak card (it's ticked from the log); else mine = a tick button; else plain text.
  /** @param {Person} person @param {BonusList} l @param {BonusPeak} pk @param {Record<string, boolean>} has @param {() => void} recount */
  function row(person, l, pk, has, recount) {
    var k = BonusRules.itemKey(l, pk), on = !!has[k], cls = "pick-row bonus-peak" + (on ? " on" : "");
    var peak46 = PEAKS.filter(function (p) { return p.id === BonusRules.forty6(k); })[0];
    if (peak46) {
      var p46 = peak46;
      return h("button", { type: "button", class: cls, "aria-label": pk[0] + (on ? ", climbed" : ", not yet") + ", one of the 46: open its card",
        onclick: function () { PeakCard.open(person, p46); } }, rowKids(l, pk, firstClimb(person.id, p46.id)));
    }
    // Done on an other trip (owner, Dec 15 2026: "connect the bonus lists peaks to other trips"): ticked by the trip,
    // dated by it, and tapping opens its card. Taking the peak off the trip unticks it.
    var trip = OtherTrips.bonusFor(person.id)[k];
    if (trip) {
      var tr = trip;
      return h("button", { type: "button", class: "pick-row bonus-peak on", "aria-label": pk[0] + ", done on a trip: open its card",
        onclick: function () { OtherTrips.open(tr.id); } }, rowKids(l, pk, tr.start || ""));
    }
    if (App.canActFor(person.id)) return tickButton(person, l, pk, k, on, recount);
    return h("div", { class: cls, role: "listitem", "aria-label": pk[0] + (on ? ", done" : ", not yet") }, rowKids(l, pk, on ? tickDate(person.id, k) : ""));
  }

  /** When a hiker first climbed one of the 46, from the log. @param {Id} personId @param {string} peakId */
  function firstClimb(personId, peakId) {
    var c = Rules.personStats(Data.state, personId).first[peakId];
    return c && c.date || "";
  }

  // Group headings where a list has two kinds of stop.
  /** @param {BonusList} l @returns {[string, BonusPeak[]][]} */
  function groups(l) {
    if (l.count === "29er") return [["Main peaks", l.peaks.filter(function (p) { return p[2] !== "alt"; })],
      ["Alternates", l.peaks.filter(function (p) { return p[2] === "alt"; })]];
    if (l.count === "tower") return [["Adirondack towers", l.peaks.filter(function (p) { return p[2] !== "C"; })],
      ["Catskill towers", l.peaks.filter(function (p) { return p[2] === "C"; })]];
    if (l.count === "points") return ["1", "2", "3", "4"].map(function (n) {
      return /** @type {[string, BonusPeak[]]} */ ([POINTS[n], l.peaks.filter(function (p) { return p[2] === n; })]);
    });
    if (l.count === "tiers") return ["4", "3", "2", "1"].map(function (n) {
      return /** @type {[string, BonusPeak[]]} */ ([TIERS[n], l.peaks.filter(function (p) { return p[2] === n; })]);
    });
    var extra = l.peaks.filter(function (p) { return p[2] === "bonus"; });
    if (extra.length) return [["", l.peaks.filter(function (p) { return p[2] !== "bonus"; })], ["Bonus", extra]];
    return [["", l.peaks]];
  }
  /** @type {Record<string, string>} */
  var POINTS = { "1": "Easy, 1 point", "2": "Easy to moderate, 2 points", "3": "Moderate, 3 points", "4": "Difficult, 4 points" };
  /** @type {Record<string, string>} */
  var TIERS = { "4": "Easy, pick 4", "3": "Moderate, pick 3", "2": "Difficult, pick 2", "1": "Signature peak, pick 1" };
  /** @type {Record<string, string>} */
  var RULE = { all: "", "29er": "Any 29 of these: alternates can stand in for main peaks.",
    tower: "18 of the 27 Adirondack towers and all 5 Catskill towers." };

  // The checklist page for one list.
  /** @param {Person} person @param {string} listId */
  function page(person, listId) {
    var pg = listPage(person, listId), title = pg.querySelector(".bonus-title");
    if (title) title.appendChild(xButton(person));
    return pg;
  }
  /** @param {Person} person @param {string} listId @returns {HTMLElement} */
  function listPage(person, listId) {
    if (listId === "grid") return Peaks.grid(person);
    if (listId === "sim") return simPage(person);
    var l = BONUS_LISTS.filter(function (x) { return x.id === listId; })[0];
    if (!l) return h("section", { class: "bonus-page" }, h("div", { class: "row bonus-title" }, h("h2", { class: "grow" }, "Not found")),
      h("p", null, "That list isn't in the app."));
    var list = l, has = hasFor(person), pr = BonusRules.progress(list, has);
    var counter = count(pr.done, pr.goal), pts = list.count === "points" ? " points" : "";
    counter.textContent += pts;
    function recount() {
      var now = BonusRules.progress(list, hasFor(person));
      counter.textContent = now.done + " / " + now.goal + pts;
      counter.classList.toggle("full", now.done >= now.goal);
    }
    var any46 = list.peaks.some(function (pk) { return BonusRules.forty6(BonusRules.itemKey(list, pk)); });
    var src = list.lid ? h("a", { href: "https://www.peakbagger.com/list.aspx?lid=" + list.lid, target: "_blank", rel: "noopener" }, "Peakbagger.com")
      : list.src ? h("a", { href: list.src, target: "_blank", rel: "noopener" }, list.srcName || "source") : list.srcName || null;
    return h("section", { class: "bonus-page", "aria-label": list.name },
      h("div", { class: "row bonus-title" }, patchImg(list), h("h2", { class: "grow" }, list.name), counter),
      groups(list).map(function (g) {
        return h("div", { class: "bonus-group", role: App.canActFor(person.id) ? null : "list" },
          g[0] ? h("h3", { class: "sub" }, g[0]) : null,
          g[1].map(function (pk) { return row(person, list, pk, has, recount); }));
      }),
      h("p", { class: "fine mt" }, list.rule || RULE[list.count] ? (list.rule || RULE[list.count]) + " " : "",
        any46 ? "Peaks of the 46 tick themselves from the log. " : "", src ? ["List: ", src, "."] : null),
      officialLinks(list.id));
  }

  /** The list's patch (owner, Dec 15 2026), from the owner's Drive through Photos.patch("bonus-<list id>"), never
   * from the repo. Shown only once it loads: a list with no patch set up shows none.
   * @param {BonusList} list */
  function patchImg(list) {
    var img = h("img", { class: "bonus-patch", alt: list.name + " patch", hidden: true });
    img.onload = function () { img.hidden = false; };
    img.onerror = function () { img.remove(); };
    Photos.patch("bonus-" + list.id).then(function (u) { img.src = u; }).catch(function () { img.remove(); });
    return img;
  }

  /** Official site and rules page of a list (data/bonuslinks.js), as light buttons side by side.
   * @param {string} id */
  function officialLinks(id) {
    var k = (typeof BONUS_LINKS !== "undefined" && BONUS_LINKS[id]) || {};
    if (!k.site && !k.rules) return null;
    function a(/** @type {string} */ href, /** @type {string} */ label) {
      return h("a", { class: "btn light", href: href, target: "_blank", rel: "noopener" }, label);
    }
    return h("p", { class: "bonus-links" }, k.site ? a(k.site, "Official site") : null, k.rules ? a(k.rules, "Rules") : null);
  }

  return { section: section, page: page, restore: restore };
})();
