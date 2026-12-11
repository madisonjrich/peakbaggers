// @ts-check
// HIKING SIMULATOR: the numbers behind the mini game (no screen code, so tests/hikesim-test.js can run it in Node).
// One tap = one step. A route is one of the crew's 19 picked hikes (data/plangroups.js: round-trip miles, total
// climb, trailhead). Where each summit sits along the way comes from the crew's own route tracks (data/simpoints.js,
// a share of the way, scaled to the sheet's miles; Dec 11 2026); the hike turns for home at the last summit reached
// and walks back down to the car. Every other number below is an ASSUMPTION, stated so the owner can change it:
var HikeSim = (function () {
  "use strict";

  // Steps: 2,000 a mile (a stride of about 2.6 ft), the same on climbs and on the flat. A round number often quoted
  // for walking; not measured on Adirondack trails. Change it here if the crew's phones say otherwise.
  var STEPS_PER_MILE = 2000;
  // Time: the crew's own pace (owner, Dec 11 2026): 3 mph on the flats, 1 mph on steep ground, about 2 mph for the
  // day. Grade up to FLAT_GRADE % walks at 3 mph, STEEP_GRADE % or more (up or down) at 1 mph, in between slows evenly.
  // The two grades are Claude's choice: with them, the 19 routes average 2.0 mph overall, matching the crew's day pace.
  // (Before Dec 11 2026: 40 min a mile + 47 min per 1,000 ft, fitted to adirondack.net's times.)
  var FLAT_MPH = 3, STEEP_MPH = 1, FLAT_GRADE = 5, STEEP_GRADE = 25;

  // Trailhead ground heights (feet), USGS Elevation Point Query Service (epqs.nationalmap.gov, 3DEP), read Dec 11 2026
  // at the TRAILHEAD_POINTS spots in data/plangroups.js. Matched by the start of the planner's trailhead name.
  /** @type {Record<string, number>} */
  var TRAILHEAD_FT = { "Adirondack Loj": 2194, "Upper Works": 1787, "The Garden": 1522, "AMR (St Huberts)": 1264,
    "Cascade, Route 73": 2142, "Roaring Brook Falls": 1270, "Elk Lake Rd": 2073, "ASRC": 1964, "Coreys Rd": 1734, "Tahawus Rd": 1753 };

  /** @typedef {{ mi: number, ft: number, peak?: string }} ProfilePoint */
  /** @typedef {{ id: string, name: string, trailhead: string, startFt: number, miles: number, gain: number, steps: number,
   *   summitStep: number, pts: ProfilePoint[], hrs: number[], peaks: { id: string, name: string, mi: number, ft: number }[],
   *   spots: { mi: number, kind: string, name: string }[] }} HikeRoute */

  // Summits and named places along a route (data/simpoints.js), if that file is loaded.
  /** @param {string} id */
  function places(id) { return typeof SIM_POINTS !== "undefined" && SIM_POINTS[id] ? SIM_POINTS[id] : null; }

  /** @param {string} name */
  function trailheadFt(name) {
    var k = Object.keys(TRAILHEAD_FT).filter(function (t) { return name.indexOf(t) === 0; })[0];
    return k ? TRAILHEAD_FT[k] : null;
  }

  /** The 19 routes that have miles, climb and a known trailhead height. @returns {Group[]} */
  function routes() {
    return PLAN_GROUPS.filter(function (g) { return g.miles && g.gain && g.trailhead && trailheadFt(g.trailhead) !== null; });
  }

  // The side-view shape. Real: trailhead height, summit heights, miles, total climb, and where along the way each
  // summit is (`at`, from the route tracks). MADE UP (a sketch): the dips. Any climb the sheet lists beyond
  // trailhead-to-summits goes into the dips between summits (or, with one summit, a dip on the approach), so the
  // climbing adds up to the sheet's figure. The way back from the last summit is all downhill.
  /** @param {number} start @param {number[]} tops @param {number} gain @param {number[]} at miles of each summit, in order @returns {{ pts: ProfilePoint[], at: number[] }} */
  function outbound(start, tops, gain, at) {
    var net = 0, prev = start;
    tops.forEach(function (e) { if (e > prev) net += e - prev; prev = e; });
    var extra = Math.max(0, gain - net), n = tops.length, out = at[n - 1];
    /** @type {ProfilePoint[]} */
    var pts = [{ mi: 0, ft: start }];
    if (n === 1) {
      var x = extra + 0.2 * (tops[0] - start); // up a shoulder, down into a hollow, then the summit climb
      pts.push({ mi: out * 0.3, ft: start + x }, { mi: out * 0.45, ft: Math.max(start, start + x - extra) });
    } else pts.push({ mi: at[0] * 0.45, ft: start + 0.25 * (tops[0] - start) });
    tops.forEach(function (e, i) {
      if (i > 0) pts.push({ mi: (at[i - 1] + at[i]) / 2, ft: Math.max(start + 100, Math.min(tops[i - 1], e) - extra / (n - 1)) });
      pts.push({ mi: at[i], ft: e });
    });
    return { pts: pts, at: at };
  }

  /** @param {string} id @returns {HikeRoute | null} */
  function route(id) {
    var g = routes().filter(function (r) { return r.id === id; })[0];
    if (!g || !g.miles || !g.gain || !g.trailhead) return null;
    var start = /** @type {number} */ (trailheadFt(g.trailhead)), miles = g.miles, sp = places(g.id);
    // Summits in the order the track reaches them (no track: evenly spread over the way out, turning at half way).
    var peaks = g.peaks.map(function (pid, i) {
      return { p: U.peak(pid), share: sp ? sp.tops[i] : 0.5 * (0.6 + 0.4 * (g.peaks.length > 1 ? i / (g.peaks.length - 1) : 1)) };
    }).sort(function (a, b) { return a.share - b.share; });
    var shape = outbound(start, peaks.map(function (x) { return x.p.elev; }), g.gain, peaks.map(function (x) { return x.share * miles; }));
    var pts = shape.pts, top = pts[pts.length - 1].ft, out = shape.at[shape.at.length - 1];
    pts.push({ mi: out + 0.3 * (miles - out), ft: top - 0.75 * (top - start) }, { mi: miles, ft: start });
    // The real side view (owner, Dec 11 2026: "Build the real profiles"): USGS ground heights along the crew's track,
    // stretched to the sheet's miles. Replaces the sketch above when data/simpoints.js has it.
    if (sp && sp.ft && sp.ft.length > 1) {
      var n = sp.ft.length - 1;
      pts = sp.ft.map(function (ft, i) { return { mi: miles * i / n, ft: ft }; });
      start = sp.ft[0];
    }
    var steps = Math.round(miles * STEPS_PER_MILE);
    return { id: g.id, name: g.name, trailhead: g.trailhead, startFt: start, miles: miles, gain: g.gain, steps: steps,
      summitStep: Math.ceil(steps * out / miles - 1e-9), pts: pts, hrs: clock(pts),
      peaks: peaks.map(function (x, i) { return { id: x.p.id, name: x.p.name, mi: shape.at[i], ft: x.p.elev }; }),
      spots: (sp ? sp.spots : []).map(function (s) { return { mi: s[0] * miles, kind: s[1], name: s[2] }; }) };
  }

  // Walking speed (mph) on a stretch with this grade (%), up or down.
  /** @param {number} grade */
  function mph(grade) {
    var f = Math.max(0, Math.min(1, (Math.abs(grade) - FLAT_GRADE) / (STEEP_GRADE - FLAT_GRADE)));
    return FLAT_MPH - f * (FLAT_MPH - STEEP_MPH);
  }
  // Hours on the trail at each point of the shape.
  /** @param {ProfilePoint[]} pts */
  function clock(pts) {
    var t = 0;
    return pts.map(function (p, i) {
      if (i > 0) { var q = pts[i - 1], d = p.mi - q.mi; if (d > 0) t += d / mph((p.ft - q.ft) / (d * 5280) * 100); }
      return t;
    });
  }

  // Height, hours on the trail and grade (rise over run, %) at a given mile, read off the shape.
  /** @param {{ pts: ProfilePoint[], hrs: number[] }} r @param {number} mi */
  function along(r, mi) {
    var lo = 0, hi = r.pts.length - 1; // the stretch [i - 1, i] that holds `mi` (halving search: the real shapes have 401 points)
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (r.pts[m].mi < mi) lo = m; else hi = m; }
    var i = hi;
    var a = r.pts[i - 1], b = r.pts[i], f = b.mi > a.mi ? (mi - a.mi) / (b.mi - a.mi) : 0;
    return { ft: a.ft + f * (b.ft - a.ft), hours: r.hrs[i - 1] + f * (r.hrs[i] - r.hrs[i - 1]),
      grade: b.mi > a.mi ? (b.ft - a.ft) / ((b.mi - a.mi) * 5280) * 100 : 0 };
  }

  // Where the hiker is after `step` taps, and the clocks.
  /** @param {HikeRoute} r @param {number} step */
  function at(r, step) {
    var k = Math.max(0, Math.min(r.steps, step)), mi = r.miles * k / r.steps, here = along(r, mi);
    var summitHours = along(r, r.miles * r.summitStep / r.steps).hours, total = r.hrs[r.hrs.length - 1];
    return { step: k, mi: mi, ft: here.ft, grade: here.grade, hours: here.hours,
      toSummit: Math.max(0, summitHours - here.hours), toCar: total - here.hours,
      leg: k >= r.steps ? "done" : k >= r.summitStep ? "down" : "up",
      bagged: r.peaks.filter(function (p) { return p.mi <= mi + 1e-9; }).length };
  }

  // Ground height at any mile (for drawing).
  /** @param {HikeRoute} r @param {number} mi */
  function groundAt(r, mi) { return along(r, Math.max(0, Math.min(r.miles, mi))).ft; }

  // "3 h 05 min", "12 min", "45 s"
  /** @param {number} hours */
  function dur(hours) {
    var s = Math.round(hours * 3600);
    if (s < 60) return s + " s";
    var m = Math.round(s / 60);
    if (m < 60) return m + " min";
    return Math.floor(m / 60) + " h " + ("0" + (m % 60)).slice(-2) + " min";
  }

  return { STEPS_PER_MILE: STEPS_PER_MILE, mph: mph,
    routes: routes, route: route, at: at, groundAt: groundAt, dur: dur, trailheadFt: trailheadFt };
})();
if (typeof module !== "undefined" && module.exports) module.exports = HikeSim; // for the tests (Node)
