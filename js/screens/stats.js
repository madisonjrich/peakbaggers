// @ts-check
// STATS: one hiker's numbers, all counted straight from their logged climbs (nothing estimated).
var Stats = (function () {
  "use strict";
  var h = U.h;

  /** @param {string} label @param {Child} value */
  function row(label, value) { return h("div", { class: "stat-row" }, h("span", null, label), h("b", null, value)); }

  // The couple's shared goal (owner, Dec 8 2026): peaks the two have stood on together, shown on each of their
  // Stats tabs instead of a page of its own. Who's a couple is set once in the sheet (Roster "team" column).
  /** @param {Id} personId */
  function together(personId) {
    var teams = Rules.teamMembers(Data.state), /** @type {HTMLElement[] | null} */ out = null;
    Object.keys(teams).forEach(function (k) {
      var ids = teams[k];
      if (ids.length < 2 || ids.indexOf(personId) < 0) return;
      var t = Rules.teamStats(Data.state, ids), others = ids.filter(function (i) { return i !== personId; }).map(function (i) { return App.person(i).name; });
      out = [row("Together with " + others.join(" + "), t.count + " / 46"), row("Together in winter", t.winterCount + " / 46")];
    });
    return out;
  }

  /** @param {Id} personId */
  function view(personId) {
    var s = Data.state, st = Rules.personStats(s, personId), cs = Rules.climbsOf(s, personId);
    /** @type {Record<Id, boolean>} */ var trips = {};
    /** @type {Record<DateText, boolean>} */ var days = {};
    /** @type {Record<string, { climbs: number, firsts: number }>} */ var years = {};
    /** @type {Record<Id, Record<Id, boolean>>} */ var partners = {};
    cs.forEach(function (c) {
      trips[c.trip] = true; if (c.date) days[c.date] = true;
      var y = (c.date || "").slice(0, 4) || "Unknown";
      years[y] = years[y] || { climbs: 0, firsts: 0 }; years[y].climbs++;
    });
    st.order.forEach(function (c) { var y = (c.date || "").slice(0, 4) || "Unknown"; years[y].firsts++; });
    Rules.live(s.climbs).forEach(function (c) {
      if (c.person !== personId && trips[c.trip]) { partners[c.person] = partners[c.person] || {}; partners[c.person][c.trip] = true; }
    });
    var most = Object.keys(st.tally).sort(function (a, b) { return st.tally[b] - st.tally[a]; })[0];
    var buddy = Object.keys(partners).sort(function (a, b) { return Object.keys(partners[b]).length - Object.keys(partners[a]).length; })[0];
    var first = st.order[0], latest = st.order[st.order.length - 1];
    var firstWinter = Object.keys(st.winter).map(function (k) { return st.winter[k]; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; })[0];
    /** @param {{ peak: string, date: DateText }} c */
    function peakOn(c) { return U.peak(c.peak).short + (c.date ? ", " + U.niceDate(c.date) : ""); }
    var yearList = Object.keys(years).sort();
    var maxC = Math.max.apply(null, yearList.map(function (y) { return years[y].climbs; }).concat([1]));

    return h("div", { class: "stats mt" },
      row("Peaks bagged", st.count + " / 46"),
      row("Winter peaks", st.winterCount + " / 46"),
      together(personId),
      row("Summits stood on", String(st.climbs)),
      row("Trips", String(Object.keys(trips).length)),
      row("Hiking days", String(Object.keys(days).length)),
      first ? row("First high peak", peakOn(first)) : null,
      latest && latest !== first ? row("Newest peak", peakOn(latest)) : null,
      firstWinter ? row("First winter peak", peakOn(firstWinter)) : null,
      most && st.tally[most] > 1 ? row("Most climbed", U.peak(most).short + " ×" + st.tally[most]) : null,
      buddy ? row("Most trips with", App.person(buddy).name + " (" + Object.keys(partners[buddy]).length + ")") : null,
      yearList.length ? h("h3", { class: "mt caps" }, "By year") : null,
      yearList.map(function (y) {
        return h("div", { class: "year-row" }, h("span", null, y),
          h("div", { class: "pbar" }, h("div", { class: "fill", style: "width:" + (years[y].climbs / maxC * 100).toFixed(1) + "%" })),
          h("b", null, years[y].firsts + " new · " + years[y].climbs + " climbs"));
      }));
  }
  return { view: view };
})();
