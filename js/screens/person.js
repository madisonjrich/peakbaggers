// PERSON: one hiker's page (owner's layout, Dec 8 2026). The main page shows their trail name, count and STATS,
// with Stats / Peaks / Past trips / Badges across the top (owner, Dec 9 2026; were three buttons at the bottom) for sub-pages: PEAKS (their bagged peaks as photo cards),
// PAST TRIPS, and BADGES (the board of all 46 above the badges). Also the trail-name editor and sign-out.
// Addresses: #person/ID (main), #person/ID/peaks, #person/ID/trips, #person/ID/badges.
var Person = (function () {
  "use strict";
  var h = U.h;

  // The board: all 46 peaks as tiles, bagged ones filled in. Each opens the peak card.
  function board(p, s) {
    return h("div", { class: "board mt" }, PEAKS.map(function (pk) {
      var c = s.first[pk.id], info = { bagged: !!c, winter: !!s.winter[pk.id], times: s.tally[pk.id] || 0, winterTimes: s.winterTally[pk.id] || 0 };
      var label = pk.name + (c ? ", climbed " + info.times + (info.times > 1 ? " times" : " time") + ", first " + U.niceDate(c.date) : ", not yet");
      return h("button", { type: "button", class: "tile" + (c ? " on" : "") + (info.winter ? " w" : ""), "aria-label": label,
        onclick: function () { PeakCard.open(p, pk); } }, PeakArt.tile(pk, info));
    }));
  }

  function editProfile(p) {
    var trail = h("input", { type: "text", id: "trail", maxlength: "40", value: p.trail || "" });
    var finish = h("select", { id: "finish" }, h("option", { value: "" }, "No peak saved for last"),
      PEAKS.slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; }).map(function (pk) {
        return h("option", { value: pk.id, selected: p.finish === pk.id }, pk.name);
      }));
    var close = App.sheet("Update profile", h("div", null,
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
    Data.signOut(); location.replace("#crew"); App.route();
  }

  var SUBS = [["peaks", "Peaks"], ["trips", "Past trips"], ["badges", "Badges"]];
  // Stats (the main page), Peaks, Past trips and Badges across the top (owner, Dec 9 2026). Switching between them
  // replaces the page instead of stacking it, so one swipe back always returns to where you came from.
  function tabs(p, here) {
    return h("nav", { class: "person-subs person-tabs", "aria-label": p.name + "'s pages" }, [["", "Stats"]].concat(SUBS).map(function (t) {
      var href = "#person/" + p.id + (t[0] ? "/" + t[0] : "");
      return h("a", { class: "btn light", href: href, "aria-current": t[0] === here ? "page" : null,
        onclick: function (e) { e.preventDefault(); if (t[0] !== here) location.replace(href); } }, t[1]);
    }));
  }
  function view(args) {
    if (!Data.state.people.some(function (x) { return x.id === args[0]; })) {
      return { top: App.top("Not found", "", true), body: h("main", { class: "screen" }, h("p", null, "That person isn't on the crew list.")) };
    }
    var p = App.person(args[0]), s = Rules.personStats(Data.state, p.id);
    var sub = SUBS.filter(function (t) { return t[0] === args[1]; })[0];
    if (sub) {
      var content = sub[0] === "peaks" ? Peaks.list(p) : sub[0] === "trips" ? Trips.list(p.id) :
        h("div", null, board(p, s), h("h2", { class: "caps mt" }, "Badges"), Badges.grid(p.id));
      return { top: App.top(p.name, "", true), body: h("main", { class: "screen person-sub" }, tabs(p, sub[0]), content) };
    }
    var body = h("main", { class: "screen person" },
      tabs(p, ""),
      h("div", { class: "row between" },
        // The name is already in the header, so only the trail name shows here (F13 in the Dec 2026 design critique).
        h("div", { class: "grow" }, p.trail ? h("p", { class: "trail-name" }, "“" + p.trail + "”") : null),
        h("div", { class: "big-count" }, String(s.count), h("span", { class: "small" }, "/46"))),
      Stats.view(p.id),
      App.canActFor(p.id) ? h("button", { class: "btn light wide mt", onclick: function () { editProfile(p); } }, "Update profile") : null,
      p.id === Data.state.me ? h("button", { class: "btn light wide mt", onclick: signOut }, "Sign out of this phone") : null);
    return { top: App.top(p.name, "", true), body: body };
  }
  return { view: view };
})();
