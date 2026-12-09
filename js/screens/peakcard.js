// PEAK CARD: the one panel for a peak, opened the same way from Peaks, the Map and a hiker's passport
// (stamps, board, patches). The peak's photo fills the whole card behind the text: the hiker's own photo if they
// added one, else the Wikimedia photo (data/photos.js), else the peak's outline. Owner's request, Dec 8 2026.
// Numbers: elevation and ascent from data/peaks.js (adirondack.net); crew numbers worked out from the log.
// The photo credit sits in small print at the bottom (the Creative Commons licenses require it).
var PeakCard = (function () {
  "use strict";
  var h = U.h;

  function stock(peak) { return typeof PHOTOS !== "undefined" ? PHOTOS[peak.id] : null; }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function nameOf(p) { return p.id === Data.state.me ? "You" : p.name; }
  function row(label, value) { return h("div", { class: "stat-row" }, h("span", null, label), h("b", null, value)); }

  function credit(person, peak) {
    var parts = ["Elevation and ascent: adirondack.net high peaks table."];
    if (Photos.find(person.id, peak.id)) parts.push(" Photo: " + person.name + ".");
    else {
      var ph = stock(peak);
      if (ph) parts.push(" Photo: " + ph.what + ", " + (ph.by || "unknown") + ", " + ph.license + ", ",
        h("a", { href: ph.page, target: "_blank", rel: "noopener" }, "Wikimedia Commons"));
    }
    return h("p", { class: "fine" }, parts);
  }

  // Add / change / remove buttons, for yourself and anyone you log for.
  function photoButtons(person, peak, reopen) {
    if (!App.canActFor(person.id)) return null;
    var mine = Photos.find(person.id, peak.id), self = person.id === Data.state.me;
    var pick = h("input", { type: "file", accept: "image/*", "aria-hidden": "true", tabindex: "-1" });
    var label = mine ? "Change photo" : self ? "Add your own photo" : "Add " + person.name + "'s photo";
    var add = h("button", { type: "button", class: "btn light", onclick: function () { pick.click(); } }, label);
    function oops(e) {
      App.toast(e && e.name === "TypeError" && /fetch|network|load/i.test(e.message) ? "No signal. Try again when you have signal." : (e && e.message) || "That didn't work.");
    }
    pick.addEventListener("change", function () {
      var f = pick.files && pick.files[0];
      if (!f) return;
      add.disabled = true; add.textContent = "Sending...";
      Photos.save(person.id, peak.id, f).then(reopen, function (e) { add.disabled = false; add.textContent = label; oops(e); });
    });
    var del = mine ? h("button", { type: "button", class: "btn light", onclick: function () {
      if (!confirm("Remove this photo? The card goes back to the regular picture.")) return;
      Photos.remove(person.id, peak.id).then(reopen, oops);
    } }, "Remove photo") : null;
    return h("div", { class: "row photo-btns" }, pick, add, del);
  }

  // person: whose climbs the card is about (the hiker picked on the map or passport; "you" on Peaks)
  function open(person, peak) {
    var s = Data.state, st = Rules.personStats(s, person.id);
    var cs = Rules.climbsOf(s, person.id).filter(function (c) { return c.peak === peak.id; });
    var times = st.tally[peak.id] || 0, wt = st.winterTally[peak.id] || 0;
    var crew = App.hikers().filter(function (p) { return Rules.personStats(s, p.id).done[peak.id]; });
    var crewClimbs = Rules.liveClimbs(s).filter(function (c) { return c.peak === peak.id; }).length;
    var mine = Photos.find(person.id, peak.id), ph = stock(peak);
    // This hiker's key events on this peak (the star on the map), shown at the top of the stats (owner, Dec 8 2026)
    var events = Rules.personKeyEvents(s, person.id, function (id) { return U.peak(id).short; }).filter(function (ev) { return ev.peak === peak.id; });
    var close = App.sheet(peak.name, h("div", null,
      !mine && !ph ? h("div", { class: "hero no-photo" }, PeakArt.hero(peak)) : h("div", { class: "photo-gap", role: "img", "aria-label": "Photo of " + peak.name }),
      h("div", { class: "sheet-stats" },
        events.map(function (ev) { return h("div", { class: "stat-row key-event" }, h("span", null, U.star(true, 16), " Key event"), h("b", null, ev.what)); }),
        row("Elevation", peak.elev.toLocaleString() + " ft"),
        row("Ascent", peak.ascent ? peak.ascent.toLocaleString() + " ft" : "unknown"),
        row("Height rank", two(PEAKS.indexOf(peak) + 1) + " of 46"),
        row(nameOf(person) === "You" ? "You" : person.name, times ? "climbed " + times + (times > 1 ? " times" : " time") + (wt ? ", " + wt + " in winter" : "") : "not bagged yet"),
        row("Crew who have it", crew.length + " of " + App.hikers().length + (crewClimbs ? " · " + crewClimbs + (crewClimbs > 1 ? " climbs" : " climb") : ""))),
      crew.length ? h("p", { class: "small peak-names" }, crew.map(nameOf).join(" · ")) : null,
      cs.slice().reverse().map(function (c) { return Trips.card(c.trip, person.id); }),
      h("a", { class: "btn wide sheet-action", href: "#log" }, "Log a hike"),
      photoButtons(person, peak, function () { close(); open(person, peak); }),
      credit(person, peak)), "peak-sheet" + (ph || mine ? " photo-bg" : ""));
    var panel = close.panel;
    // Full address: a relative url() inside a CSS variable is read relative to the stylesheet (css/), so it never loaded.
    if (ph) panel.style.setProperty("--photo", "url('" + new URL("img/peaks/" + peak.id + ".jpg", location.href).href + "')");
    if (mine) {
      Photos.url(mine).then(function (u) { panel.style.setProperty("--photo", "url('" + u + "')"); }) // u: a blob: address made on this phone
        .catch(function () { /* no signal: keep the stock picture */ });
    }
  }
  return { open: open };
})();
