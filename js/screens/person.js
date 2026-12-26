// @ts-check
// PERSON: one hiker's page (owner's layout, Dec 8 2026). The main page shows their trail name, count and STATS,
// with Stats / Peaks / Past trips / Patches (was Badges until Dec 18 2026) frozen above the menu (owner, Dec 9 2026, round 17) for sub-pages: PEAKS (board of all 46 outlines),
// PAST TRIPS, and PATCHES (the real patches earned, js/screens/patches.js; replaced the drawn badges Dec 18 2026). Also the trail-name editor and sign-out.
// Addresses: #person/ID (main), #person/ID/peaks, #person/ID/bonus/LIST (a bonus list's checklist), #person/ID/trips (/other: their other trips), #person/ID/patches (was /badges).
var Person = (function () {
  "use strict";
  var h = U.h;

  /** @param {Person} p */
  function editProfile(p) {
    var trail = h("input", { type: "text", id: "trail", maxlength: "40", value: p.trail || "" });
    var finish = h("select", { id: "finish" }, h("option", { value: "" }, "No peak saved for last"),
      PEAKS.slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; }).map(function (pk) {
        return h("option", { value: pk.id, selected: p.finish === pk.id }, pk.name);
      }));
    var close = App.sheet("Update profile", h("div", null,
      // Profile picture and head cut-out (moved here from press-and-hold on the Crew tile, owner Dec 10 2026).
      Crew.pictureControls(p, function () { close(); App.route(); }),
      h("label", { for: "trail" }, "Trail name"), trail,
      h("label", { for: "finish" }, "Peak saved for your 46th (the planner skips it)"), finish,
      h("button", { class: "btn wide mt", onclick: function () {
        Data.send("saveProfile", { person: p.id, trail: trail.value.trim(), finish: finish.value });
        close(); App.route();
      } }, "Save")));
  }

  // Sign this phone out. Warns first if some changes haven't reached the sheet yet.
  function signOut() {
    var n = Data.pending().length;
    var warn = n ? n + " change" + (n > 1 ? "s haven't" : " hasn't") + " reached the sheet yet and will be lost. Sign out anyway?" : "Sign out of Peak Baggers on this phone?";
    if (!confirm(warn)) return;
    Data.signOut(); CrewFiles.forget(); location.replace("#crew"); App.route();
  }

  var SUBS = [["peaks", "Peaks"], ["trips", "Past trips"], ["patches", "Patches"]];
  // Stats (the main page), Peaks, Past trips and Badges across the top (owner, Dec 9 2026). Switching between them
  // replaces the page instead of stacking it, so one swipe back always returns to where you came from.
  /** @param {Person} p @param {string} here */
  function tabs(p, here) {
    return h("nav", { class: "person-subs person-tabs", "aria-label": p.name + "'s pages" }, [["", "Stats"]].concat(SUBS).map(function (t) {
      var href = "#person/" + p.id + (t[0] ? "/" + t[0] : "");
      return h("a", { class: "btn light", href: href, "aria-current": t[0] === here ? "page" : null,
        onclick: function (/** @type {Event} */ e) { e.preventDefault(); if (location.hash !== href) location.replace(href); } }, t[1]);
    }));
  }
  // The header: their name with their floating head cut-out beside it (owner, Dec 11 2026); a round face if no cut-out.
  /** @param {Person} p */
  function top(p) {
    var t = App.top(p.name, "", true), h1 = t.querySelector("h1");
    if (h1) { h1.classList.add("name-with-head"); h1.appendChild(Faces.head(p)); }
    return t;
  }

  /** @param {string[]} args */
  function view(args) {
    if (!Data.state.people.some(function (x) { return x.id === args[0]; })) {
      return { top: App.top("Not found", "", true), body: h("main", { class: "screen" }, h("p", null, "That person isn't on the crew list.")) };
    }
    var p = App.person(args[0]), s = Rules.personStats(Data.state, p.id);
    // A bonus list's checklist (#person/ID/bonus/LIST, owner Dec 11 2026): a page under Peaks, so Peaks stays lit below.
    if (args[1] === "bonus") {
      return { top: top(p), body: h("main", { class: "screen person-sub" }, Bonus.page(p, args[2] || "")), dock: tabs(p, "peaks") };
    }
    if (args[1] === "badges") args = [args[0], "patches"]; // the old Badges tab's address (now Patches, owner Dec 18 2026)
    var sub = SUBS.filter(function (t) { return t[0] === args[1]; })[0];
    if (sub) {
      var content = sub[0] === "peaks" ? Peaks.list(p) : sub[0] === "trips" ? Trips.list(p.id, args[2]) :
        Patches.grid(p.id);
      // The tabs sit in the dock above the menu, in thumb reach (owner, Dec 9 2026, round 17).
      return { top: top(p), body: h("main", { class: "screen person-sub" }, content), dock: tabs(p, sub[0]),
        // Back from a bonus list: land at the same spot on Peaks (owner, Dec 12 2026).
        after: sub[0] === "peaks" ? function () { Bonus.restore(p.id); } : undefined };
    }
    var body = h("main", { class: "screen person" },
      h("div", { class: "row between" },
        // The name is already in the header, so only the trail name shows here (F13 in the Dec 2026 design critique).
        h("div", { class: "grow" }, p.trail ? h("p", { class: "trail-name" }, "“" + p.trail + "”") : null),
        h("div", { class: "big-count" }, String(s.count), h("span", { class: "small" }, "/46"))),
      Stats.view(p.id),
      App.canActFor(p.id) ? h("button", { class: "btn light wide mt", onclick: function () { editProfile(p); } }, "Update profile") : null,
      p.id === Data.state.me ? h("button", { class: "btn light wide mt", onclick: signOut }, "Sign out of this phone") : null);
    return { top: top(p), body: body, dock: tabs(p, "") };
  }
  return { view: view };
})();
