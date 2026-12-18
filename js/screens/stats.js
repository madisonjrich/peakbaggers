// @ts-check
// STATS: one hiker's numbers, counted straight from their logged climbs; only the coldest / hottest hike rows use
// weather estimates (Open-Meteo, credited at the bottom).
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

  // Weather records (owner, Dec 18 2026): coldest (lowest summit low), hottest (highest summit high), wettest (most rain
  // and melted snow over the trip's days) and snowiest (most new snow) of this hiker's past trips with a full date, from
  // the same Open-Meteo summit estimates the trip cards show (Weather.forTrip; each trip's answer is kept on the phone,
  // so this asks once per trip, 3 at a time). Tap a row to open that trip.
  // The four results are kept on the phone per hiker (owner, Dec 18 2026: "Just keep them on here, static"), with the
  // list of trips they came from: they show at once, and are worked out again only when that list changes (a trip
  // logged, edited or deleted). Key: pb.wxstats.<person id>.
  /** @typedef {{ t: Trip, v: number, peak: string }} Rec */
  /** @param {Id} personId @param {Id[]} tripIds @param {Record<"cold" | "hot" | "wet" | "snow", HTMLElement>} rows */
  function extremes(personId, tripIds, rows) {
    var list = tripIds.map(function (id) { return Data.state.trips.filter(function (t) { return t.id === id && t.deleted !== "Y"; })[0]; })
      .filter(function (t) { return !!t && !U.isPlan(t) && !!Weather.question(t); });
    /** @type {Record<string, Rec | null>} */ var best = { cold: null, hot: null, wet: null, snow: null };
    var KEY = "pb.wxstats." + personId;
    var sig = list.map(function (t) { var x = /** @type {Trip} */ (t); return x.id + "@" + x.start + "-" + (x.end || ""); }).sort().join(",");
    /** @type {{ sig: string, best: Record<string, { trip: Id, v: number, peak: string } | null> } | null} */ var kept = null;
    try { kept = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { kept = null; }
    var next = 0, asked = 0;
    /** @param {HTMLElement} rowEl @param {Rec | null} x @param {(v: number) => string} fmt */
    function show(rowEl, x, fmt) {
      var b = rowEl.querySelector("b");
      if (!b) return;
      if (!x) { rowEl.remove(); return; }
      var r = x;
      b.textContent = fmt(r.v) + " · " + U.peak(r.peak).short + ", " + U.niceDate(r.t.start);
      rowEl.onclick = function () { TripCard.open(r.t.id, personId); };
      rowEl.classList.add("tappable"); rowEl.setAttribute("role", "button"); rowEl.tabIndex = 0;
      rowEl.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); TripCard.open(r.t.id, personId); } };
    }
    /** @param {string} k @param {Trip} t @param {number} v @param {string} peak @param {boolean} low */
    function offer(k, t, v, peak, low) {
      var cur = best[k];
      if (typeof v === "number" && isFinite(v) && (!cur || (low ? v < cur.v : v > cur.v))) best[k] = { t: t, v: v, peak: peak };
    }
    /** @returns {Promise<void>} */
    function lane() {
      if (next >= list.length) return Promise.resolve();
      var t = /** @type {Trip} */ (list[next++]);
      return Weather.forTrip(t).then(function (w) {
        asked++;
        var wet = 0, snow = 0;
        w.days.forEach(function (d) {
          offer("cold", t, d.lo, w.peak, true); offer("hot", t, d.hi, w.peak, false);
          wet += d.rain || 0; snow += d.snow || 0;
        });
        if (wet > 0) offer("wet", t, wet, w.peak, false);
        if (snow > 0) offer("snow", t, snow, w.peak, false);
      }, function () { /* no answer for this trip (no signal): leave it out */ }).then(lane);
    }
    if (!list.length) { Object.keys(rows).forEach(function (k) { /** @type {Record<string, HTMLElement>} */ (rows)[k].remove(); }); return; }
    /** @param {number} v */ function deg(v) { return Math.round(v) + "°"; }
    /** @param {number} v */ function inch(v) { return (v < 10 ? v.toFixed(1) : String(Math.round(v))) + " in"; }
    function showAll() { show(rows.cold, best.cold, deg); show(rows.hot, best.hot, deg); show(rows.wet, best.wet, inch); show(rows.snow, best.snow, inch); }
    // Kept results for the same trips: show them now, ask nothing.
    if (kept && kept.sig === sig && kept.best) {
      var kb = kept.best;
      Object.keys(best).forEach(function (k) {
        var x = kb[k], t = x ? Data.state.trips.filter(function (tr) { return tr.id === /** @type {{ trip: Id }} */ (x).trip; })[0] : null;
        best[k] = x && t ? { t: t, v: x.v, peak: x.peak } : null;
      });
      showAll();
      return;
    }
    var lanes = [];
    for (var i = 0; i < Math.min(3, list.length); i++) lanes.push(lane());
    Promise.all(lanes).then(function () {
      showAll();
      /** @type {Record<string, { trip: Id, v: number, peak: string } | null>} */ var save = {};
      Object.keys(best).forEach(function (k) { var x = best[k]; save[k] = x ? { trip: x.t.id, v: x.v, peak: x.peak } : null; });
      // Only keep a full set: with no signal some trips had no answer, so work it out again next time.
      if (asked === list.length) { try { localStorage.setItem(KEY, JSON.stringify({ sig: sig, best: save })); } catch (e) { /* storage full: fine */ } }
    });
  }

  // Miles hiked and feet climbed (owner, Dec 18 2026), an estimate: for each trip, every hike group (data/plangroups.js,
  // the owner's AllTrails routes) that the hiker climbed at least one peak of counts once, with that route's round-trip
  // miles and gain. A trip that took a different or shorter route still counts the group's route.
  /** @param {Id} personId @returns {{ miles: number, gain: number }} */
  function distance(personId) {
    /** @type {Record<string, boolean>} */ var seen = {};
    var miles = 0, gain = 0;
    Rules.climbsOf(Data.state, personId).forEach(function (c) {
      PLAN_GROUPS.forEach(function (g) {
        var k = c.trip + "|" + g.id;
        if (seen[k] || !g.miles || g.peaks.indexOf(c.peak) < 0) return;
        seen[k] = true; miles += g.miles; gain += g.gain || 0;
      });
    });
    return { miles: miles, gain: gain };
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

    var wx = { cold: row("Coldest hike", "…"), hot: row("Hottest hike", "…"), wet: row("Wettest hike", "…"), snow: row("Snowiest hike", "…") };
    extremes(personId, Object.keys(trips), wx);
    var far = distance(personId);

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
      far.miles ? row("Miles hiked", "about " + Math.round(far.miles).toLocaleString("en-US")) : null,
      far.gain ? row("Feet climbed", "about " + (Math.round(far.gain / 100) * 100).toLocaleString("en-US")) : null,
      wx.cold, wx.hot, wx.wet, wx.snow,
      yearList.length ? h("h3", { class: "mt caps" }, "By year") : null,
      yearList.map(function (y) {
        return h("div", { class: "year-row" }, h("span", null, y),
          h("div", { class: "pbar" }, h("div", { class: "fill", style: "width:" + (years[y].climbs / maxC * 100).toFixed(1) + "%" })),
          h("b", null, years[y].firsts + " new · " + years[y].climbs + " climbs"));
      }),
      // Open-Meteo's licence asks for this credit next to its data (coldest / hottest hike).
      h("p", { class: "fine mt" }, "Miles and feet: each hike group's AllTrails route, once per trip. Weather: summit estimates. ",
        h("a", { href: "https://open-meteo.com/", target: "_blank", rel: "noopener" }, "Weather data by Open-Meteo.com")));
  }
  return { view: view };
})();
