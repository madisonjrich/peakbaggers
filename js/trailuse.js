// @ts-check
// TRAIL USE: which DEC trails a hiker has walked, for the map (owner, Dec 9 2026, round 16: used trails light green,
// the rest ghost grey). Owner chose "guess, then correct":
// - GUESS: a trip used every named trail that comes within 250 m of a summit it bagged (the whole named trail lights
//   up, e.g. all of "Van Hoevenberg Trail To Marcy"). Approach trails that don't reach a summit, unnamed trails and
//   herd paths not in the DEC data (9 peaks have none within 250 m) are not guessed.
// - CORRECT: the Log's "Trails" chips save the real list on the trip (Trips `trails` column, names joined by " | ").
//   A trip with a saved list uses only that list.
// Trails are matched by name because data/trails.js can be rebuilt; one name can be several pieces of line.
var TrailUse = (function () {
  "use strict";
  var SEP = " | ", REACH_KM = 0.25, NEAR_KM = 6;
  /** Peak id -> { trail name: km from the summit }. @type {Record<string, Record<string, number>>} */ var summitCache = {};

  /** @param {number} lat1 @param {number} lon1 @param {number} lat2 @param {number} lon2 */
  function km(lat1, lon1, lat2, lon2) {
    var k = Math.cos(lat1 * Math.PI / 180), dy = (lat2 - lat1) * 111.2, dx = (lon2 - lon1) * 111.2 * k;
    return Math.sqrt(dx * dx + dy * dy);
  }
  /** @param {string} n */
  function named(n) { return n && !/^unnamed/i.test(n); }
  /** @returns {TrailLine[]} */
  function trails() { return typeof TRAILS !== "undefined" ? TRAILS : []; }

  // Closest distance (km) from a peak's summit to each named trail.
  /** @param {Peak} peak */
  function distances(peak) {
    if (summitCache[peak.id]) return summitCache[peak.id];
    /** @type {Record<string, number>} */ var out = {};
    trails().forEach(function (t) {
      if (!named(t[0])) return;
      var c = t[1], m = Infinity;
      for (var i = 0; i < c.length; i += 2) m = Math.min(m, km(peak.lat, peak.lon, c[i], c[i + 1]));
      if (!(t[0] in out) || m < out[t[0]]) out[t[0]] = m;
    });
    return (summitCache[peak.id] = out);
  }

  /** @param {string[]} peakIds */
  function guess(peakIds) {
    /** @type {Record<string, boolean>} */ var got = {};
    peakIds.forEach(function (id) {
      var pk = U.peak(id), d = pk && distances(pk);
      if (d) Object.keys(d).forEach(function (n) { if (d[n] <= REACH_KM) got[n] = true; });
    });
    return Object.keys(got).sort();
  }

  // Trail names near the chosen peaks, nearest first, for the Log's chips.
  /** @param {string[]} peakIds */
  function near(peakIds) {
    /** @type {Record<string, number>} */ var best = {};
    peakIds.forEach(function (id) {
      var pk = U.peak(id), d = pk && distances(pk);
      if (d) Object.keys(d).forEach(function (n) { if (d[n] <= NEAR_KM && (!(n in best) || d[n] < best[n])) best[n] = d[n]; });
    });
    return Object.keys(best).sort(function (a, b) { return best[a] - best[b] || (a < b ? -1 : 1); });
  }

  // Any trip row can carry the trails column (planned trips just leave it empty).
  /** @param {Trip | null | undefined} t */
  function saved(t) { return String((t && /** @type {{ trails?: string }} */ (t).trails) || "").split("|").map(function (x) { return x.trim(); }).filter(Boolean); }
  /** @param {string[]} list */
  function join(list) { return list.join(SEP); }

  // One trip's trails: its saved list, else the guess from its peaks.
  /** @param {Trip} t */
  function forTrip(t) {
    var list = saved(t);
    return list.length ? list : guess(U.tripPeaks(t.id).map(function (p) { return p.id; }));
  }

  // Every trail this hiker has used, as { name: true }. Unsaved trips guess from the peaks THIS hiker climbed on them.
  /** @param {Id} personId @returns {Record<string, boolean>} */
  function forPerson(personId) {
    var s = Data.state;
    /** @type {Record<Id, string[]>} */ var mine = {};
    /** @type {Record<string, boolean>} */ var used = {};
    Rules.climbsOf(s, personId).forEach(function (c) { (mine[c.trip] = mine[c.trip] || []).push(c.peak); });
    Rules.live(s.trips).forEach(function (t) {
      if (!mine[t.id]) return;
      var list = saved(t);
      (list.length ? list : guess(mine[t.id])).forEach(function (n) { used[n] = true; });
    });
    return used;
  }

  return { guess: guess, near: near, saved: saved, join: join, forTrip: forTrip, forPerson: forPerson };
})();
