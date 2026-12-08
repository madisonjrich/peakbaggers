// PEAKS (home, from the Juice design, Dec 2026): every peak the crew has bagged, as a photo card.
// Chips on top pick whose peaks to show (All, You, or one hiker). Tap a card for the peak's numbers and who has it.
// Numbers on the cards ("01") are the peak's height rank among the 46 (data/peaks.js is in height order).
var Peaks = (function () {
  "use strict";
  var h = U.h, filter = "all"; // remembered while the app is open, so going back keeps your choice

  function rank(peak) { return PEAKS.indexOf(peak) + 1; }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function photo(peak) { return typeof PHOTOS !== "undefined" && PHOTOS[peak.id]; }
  function firstName(p) { return p.id === Data.state.me ? "You" : p.name; }

  // Who has bagged each peak (and who did it in winter), for the hikers in view.
  function tally(people) {
    var out = {};
    people.forEach(function (p) {
      var st = Rules.personStats(Data.state, p.id);
      Object.keys(st.done).forEach(function (k) {
        var e = out[k] = out[k] || { who: [], winter: 0, climbs: 0 };
        e.who.push(p); e.climbs += st.tally[k] || 0;
        if (st.winter[k]) e.winter++;
      });
    });
    return out;
  }

  // "Ash · Birch · Cedar +2": first three names, then how many more.
  function names(who) {
    var n = who.map(firstName);
    return n.length > 3 ? n.slice(0, 3).join(" · ") + " +" + (n.length - 3) : n.join(" · ");
  }

  function card(peak, e) {
    var ph = photo(peak);
    var pic = ph ? h("img", { class: "peak-photo", src: "img/peaks/" + peak.id + ".jpg", alt: "", loading: "lazy" })
      : h("div", { class: "peak-photo no-photo" }, PeakArt.hero(peak));
    return h("button", { type: "button", class: "peak-tile", onclick: function () { detail(peak); },
      "aria-label": peak.name + ", " + peak.elev.toLocaleString() + " feet. Bagged by " + e.who.map(firstName).join(", ") + "." },
      pic,
      h("span", { class: "peak-shade" }),
      h("span", { class: "peak-stamp" }, h("i", { class: "stamp-dot" + (e.winter ? " w" : "") }), two(rank(peak)), e.winter ? " · winter" : ""),
      h("span", { class: "peak-foot" },
        h("span", { class: "peak-info" }, h("b", { class: "peak-name" }, peak.name), h("span", { class: "peak-who" }, names(e.who))),
        h("span", { class: "peak-elev" }, peak.elev.toLocaleString() + " ft")));
  }

  function row(label, value) { return h("div", { class: "stat-row" }, h("span", null, label), h("b", null, value)); }

  // The slide-up panel for one peak. Numbers from data/peaks.js (sourced there); crew numbers from the log.
  function detail(peak) {
    var all = tally(App.hikers())[peak.id] || { who: [], winter: 0, climbs: 0 }, ph = photo(peak);
    App.sheet(peak.name, h("div", { class: "peak-detail" },
      h("div", { class: "sheet-stats" },
        row("Elevation", peak.elev.toLocaleString() + " ft"),
        row("Ascent", peak.ascent ? peak.ascent.toLocaleString() + " ft" : "unknown"),
        row("Height rank", two(rank(peak)) + " of 46"),
        row("Crew who have it", all.who.length + " of " + App.hikers().length),
        row("Crew climbs", String(all.climbs) + (all.winter ? " (" + all.winter + " in winter)" : ""))),
      all.who.length ? h("p", { class: "small peak-names" }, all.who.map(firstName).join(" · ")) : null,
      h("a", { class: "btn wide sheet-action", href: "#log" }, "Log a hike"),
      h("p", { class: "fine" }, "Elevation and ascent: adirondack.net high peaks table.",
        ph ? [" Photo: " + ph.what + ", " + (ph.by || "unknown") + ", " + ph.license + ", ", h("a", { href: ph.page, target: "_blank", rel: "noopener" }, "Wikimedia Commons")] : null)),
      "juice-detail");
  }

  function view() {
    var hikers = App.hikers(), me = Data.state.me;
    if (filter !== "all" && !hikers.some(function (p) { return p.id === filter; })) filter = "all";
    // Chips: All, You, then everyone else, most peaks first.
    var order = hikers.slice().sort(function (a, b) {
      if (a.id === me) return -1; if (b.id === me) return 1;
      return Rules.personStats(Data.state, b.id).count - Rules.personStats(Data.state, a.id).count;
    });
    var list = h("section", { class: "peak-list", "aria-label": "Bagged peaks" });
    var chips = h("nav", { class: "chips filter-row", "aria-label": "Whose peaks" });
    function draw() {
      U.clear(chips); U.clear(list);
      [{ id: "all", name: "All" }].concat(order).forEach(function (p) {
        chips.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(filter === p.id),
          onclick: function () { filter = p.id; draw(); } }, p.id === "all" ? "All" : firstName(p)));
      });
      var t = tally(filter === "all" ? hikers : hikers.filter(function (p) { return p.id === filter; }));
      var got = PEAKS.filter(function (k) { return t[k.id]; });
      sub.textContent = got.length + (got.length === 1 ? " peak" : " peaks") + (filter === "all" ? " bagged by the crew" : "");
      if (!got.length) list.appendChild(h("p", { class: "empty" }, "No peaks yet."));
      got.forEach(function (k) { list.appendChild(card(k, t[k.id])); });
    }
    var sub = h("span", { class: "caps" }, " "), head = App.top("High Peaks", sub);
    draw();
    return { top: head, body: h("main", { class: "screen peaks" }, chips, list,
      Data.demo ? h("p", { class: "fine" }, "DEMO: made-up hikers. Nothing here is saved to the sheet.") : null) };
  }
  return { view: view };
})();
