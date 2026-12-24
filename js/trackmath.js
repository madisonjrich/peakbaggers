// @ts-check
// TRACK MATH: turns raw GPS points into a hike: distance, climb, moving time, summits reached, nearest mapped trail,
// sunset. Pure functions, no phone features, so tests/track-test.js runs all of it in Node.
// A point is [time in ms, latitude, longitude, altitude in metres or null, accuracy in metres, altitude accuracy or null].
// Raw points are always kept as recorded; only the numbers worked out from them are filtered. So if a rule here
// improves later, old hikes can be counted again.
var TrackMath = (function () {
  "use strict";
  // The limits (Claude's numbers, Dec 2026, to be tuned on real hikes):
  var MAX_ACC = 50;       // m: a point the phone itself says could be off by more than this isn't used
  var MAX_SPEED = 6;      // m/s (13 mph): faster than this on foot is a GPS jump
  var STEP = 10;          // m: a move must be this big, or 1.5 times the phone's own accuracy figure, to count (GPS wobbles)
  var CLIMB_STEP = 8;     // m: height must change this much before it counts, or GPS height noise adds up as climb
  var STILL = 0.25;       // m/s (half a mile an hour): slower than this over the last WINDOW is a rest, and GPS wandering
  var WINDOW = 40000;     // ms   about during a rest isn't walking. A steep scramble is about 0.45 m/s.
  var SUMMIT_R = 100;     // m from the summit coordinates counts as reached
  var ON_TRAIL = 40;      // m: this close to a mapped trail counts as on it
  // Second spots that also count as the summit. On Dec 23 2026 all the peaks' map pins were compared with the highest
  // ground nearby in USGS lidar heights (3DEP). Most pins are within 50 m; at these the high ground is 60 to 190 m from
  // the pin, so both count. Porter is the odd one (188 m apart, 4,085 ft against the official 4,059): not settled.
  /** @type {Record<string, [number, number]>} */
  var ALSO = { gray: [44.11131, -73.93618], wright: [44.15163, -73.97952], armstrong: [44.13467, -73.84978],
    marshall: [44.12763, -74.01323], donaldson: [44.15361, -74.21191], porter: [44.21253, -73.85393], couchsachraga: [44.09601, -74.16068] };
  var FT = 3.28084, MI = 1609.344, RAD = Math.PI / 180;

  /** Metres between two spots (flat-earth, good to well under 0.1% over a hike). @param {number} la1 @param {number} lo1 @param {number} la2 @param {number} lo2 */
  function metres(la1, lo1, la2, lo2) {
    var k = Math.cos((la1 + la2) / 2 * RAD), dy = (la2 - la1) * 111195, dx = (lo2 - lo1) * 111195 * k;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /** A hike being counted. add() each point as it comes. @returns {TrackSum} */
  function begin() {
    return { metres: 0, up: 0, down: 0, moving: 0, first: 0, last: 0, used: 0, dropped: 0, line: [], summits: [],
      at: null, anchor: null, odd: null, recent: [], heights: [], ref: null, gap: false };
  }

  /** Middle value of the last few heights, so one bad reading can't add climb. @param {TrackSum} s @param {number} alt */
  function smooth(s, alt) {
    s.heights.push(alt); if (s.heights.length > 5) s.heights.shift();
    return s.heights.slice().sort(function (a, b) { return a - b; })[Math.floor(s.heights.length / 2)];
  }

  /** Is this point usable? Jumps are dropped unless the next point agrees with the jump. @param {TrackSum} s @param {TrackPoint} p */
  function usable(s, p) {
    if (!(p[4] >= 0 && p[4] <= MAX_ACC) || !isFinite(p[1]) || !isFinite(p[2])) return false;
    var a = s.at;
    if (!a) return true;
    var dt = (p[0] - a[0]) / 1000;
    if (dt <= 0) return false;
    if (tooFast(a, p, dt)) {
      var o = s.odd; s.odd = p;
      if (!o || p[0] <= o[0] || tooFast(o, p, (p[0] - o[0]) / 1000)) return false;
      s.gap = true; // two in a row agree: the hiker really is there. The jump itself isn't counted as walking.
    }
    s.odd = null;
    return true;
  }
  /** @param {TrackPoint} a @param {TrackPoint} b @param {number} dt */
  function tooFast(a, b, dt) { return (metres(a[1], a[2], b[1], b[2]) - a[4] - b[4]) / dt > MAX_SPEED; }

  /** Start a new stretch after a pause: the way from here to the next point isn't counted. @param {TrackSum} s */
  function breakLine(s) { s.gap = true; }

  /** @param {TrackSum} s @param {TrackPoint} p @param {Peak[]} [peaks] @returns {boolean} true if the point was used */
  function add(s, p, peaks) {
    if (!usable(s, p)) { s.dropped++; return false; }
    s.at = p; s.used++; s.last = p[0];
    s.recent.push(p); while (s.recent.length > 2 && p[0] - s.recent[1][0] >= WINDOW) s.recent.shift();
    if (!s.first) s.first = p[0];
    climb(s, p);
    if (peaks) summit(s, p, peaks);
    var a = s.anchor;
    if (!a || s.gap) { s.anchor = p; s.gap = false; s.recent = [p]; s.line.push([[p[1], p[2]]]); return true; }
    var d = metres(a[1], a[2], p[1], p[2]), dt = (p[0] - a[0]) / 1000;
    if (d < Math.max(STEP, Math.min(30, p[4] * 1.5))) return true; // still at the same spot, as far as GPS can tell
    s.anchor = p;
    var r = s.recent[0]; // where they were about 40 seconds ago
    if (metres(r[1], r[2], p[1], p[2]) / ((p[0] - r[0]) / 1000) < STILL) return true; // resting: the drift isn't counted
    s.metres += d;
    s.moving += Math.min(dt * 1000, d / STILL * 1000); // a rest before setting off again isn't moving time
    s.line[s.line.length - 1].push([p[1], p[2]]);
    return true;
  }

  /** @param {TrackSum} s @param {TrackPoint} p */
  function climb(s, p) {
    if (p[3] === null || (p[5] !== null && (p[5] < 0 || p[5] > 20))) return;
    var alt = smooth(s, p[3]);
    if (s.ref === null) { if (s.heights.length === 5) s.ref = alt; return; }
    var d = alt - s.ref;
    if (Math.abs(d) < CLIMB_STEP) return;
    if (d > 0) s.up += d; else s.down -= d;
    s.ref = alt;
  }

  /** @param {TrackSum} s @param {TrackPoint} p @param {Peak[]} peaks */
  function summit(s, p, peaks) {
    peaks.forEach(function (k) {
      var d = metres(p[1], p[2], k.lat, k.lon), also = ALSO[k.id];
      if (also) d = Math.min(d, metres(p[1], p[2], also[0], also[1]));
      if (d > SUMMIT_R) return;
      var had = s.summits.filter(function (x) { return x.peak === k.id; })[0];
      if (!had) s.summits.push({ peak: k.id, at: p[0], metres: d });
      else if (d < had.metres) had.metres = d; // the time stays the moment they got there
    });
  }

  /** Count a whole hike again from its saved points. null in the list = a pause. @param {(TrackPoint | null)[]} pts @param {Peak[]} [peaks] */
  function sum(pts, peaks) {
    var s = begin();
    pts.forEach(function (p) { if (p) add(s, p, peaks); else breakLine(s); });
    return s;
  }

  /** The closest mapped trail: its name and how far, or null when nothing is within 2 km.
   * @param {number} lat @param {number} lon @param {TrailLine[]} trails @returns {{ name: string, metres: number } | null} */
  function nearest(lat, lon, trails) {
    var best = 2000, name = "", kx = 111195 * Math.cos(lat * RAD), ky = 111195;
    trails.forEach(function (t) {
      var c = t[1];
      for (var i = 0; i + 3 < c.length; i += 2) {
        var ax = (c[i + 1] - lon) * kx, ay = (c[i] - lat) * ky, bx = (c[i + 3] - lon) * kx, by = (c[i + 2] - lat) * ky;
        var ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey, u = l ? Math.max(0, Math.min(1, -(ax * ex + ay * ey) / l)) : 0;
        var x = ax + u * ex, y = ay + u * ey, d = Math.sqrt(x * x + y * y);
        if (d < best) { best = d; name = t[0]; }
      }
    });
    return best < 2000 ? { name: name, metres: best } : null;
  }

  /** Sunset for a day and place, in ms (NOAA's sunrise equation, good to about a minute here; a valley loses the sun
   * earlier). No signal needed. @param {number} when @param {number} lat @param {number} lon */
  function sunset(when, lat, lon) {
    var noon = new Date(when); noon.setHours(12, 0, 0, 0);
    var n = Math.round(noon.getTime() / 864e5 - 10957.5 + lon / 360); // days since Jan 1 2000, noon
    var j = n - lon / 360, m = (357.5291 + 0.98560028 * j) % 360;
    var c = 1.9148 * Math.sin(m * RAD) + 0.02 * Math.sin(2 * m * RAD) + 0.0003 * Math.sin(3 * m * RAD);
    var l = (m + c + 282.9372) % 360, tr = j + 0.0053 * Math.sin(m * RAD) - 0.0069 * Math.sin(2 * l * RAD);
    var sd = Math.sin(l * RAD) * Math.sin(23.4397 * RAD), cd = Math.cos(Math.asin(sd));
    var w = Math.acos((Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * sd) / (Math.cos(lat * RAD) * cd)) / RAD;
    return (tr + w / 360 + 10957.5) * 864e5;
  }

  /** Battery used while recording, leaving out pauses and time plugged in. null if there's under an hour to go on.
   * @param {BatteryLine[]} lines @returns {BatteryUse | null} */
  function battery(lines) {
    var percent = 0, time = 0;
    for (var i = 1; i < lines.length; i++) {
      var a = lines[i - 1], b = lines[i];
      if (a[4] === 1 || b[4] === 2 || a[2] || b[2] || b[1] > a[1]) continue;
      percent += a[1] - b[1]; time += b[0] - a[0];
    }
    return time >= 3600000 ? { percent: percent, time: time } : null;
  }

  /** The hike as a GPX file, the format every other hiking app reads. @param {string} name @param {(TrackPoint | null)[]} pts */
  function gpx(name, pts) {
    var esc = name.replace(/[&<>"]/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; });
    var out = '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Peak Baggers" xmlns="http://www.topografix.com/GPX/1/1">\n<trk><name>' + esc + "</name><trkseg>\n";
    pts.forEach(function (p) {
      out += p ? '<trkpt lat="' + p[1].toFixed(6) + '" lon="' + p[2].toFixed(6) + '">' + (p[3] === null ? "" : "<ele>" + p[3].toFixed(1) + "</ele>") +
        "<time>" + new Date(p[0]).toISOString() + "</time></trkpt>\n" : "</trkseg><trkseg>\n";
    });
    return out + "</trkseg></trk>\n</gpx>\n";
  }

  return { begin: begin, add: add, breakLine: breakLine, sum: sum, metres: metres, nearest: nearest, sunset: sunset, gpx: gpx, battery: battery, FT: FT, MI: MI, ON_TRAIL: ON_TRAIL, SUMMIT_R: SUMMIT_R };
})();
if (typeof module !== "undefined" && module.exports) module.exports = TrackMath; // for the tests (Node)
