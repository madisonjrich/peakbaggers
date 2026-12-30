// @ts-check
// CLOUD BY ELEVATION: which summits will be clear, in cloud or above it (owner, Dec 30 2026).
// Source: NOAA's HRRR forecast model (3 km squares, a new run every hour), read straight from NOAA's public files, free and without a key:
// https://registry.opendata.aws/noaa-hrrr-pds/ . We take the actual cloud water and ice the model puts at 7 pressure levels, from about
// 1,800 to 6,300 ft, only for the hour being looked at (about 2 MB). Free weather services offer only a cloud guess made from humidity:
// tried on 48 past hours, that guess was right about "above the clouds" 1 time in 5, so it isn't used.
// - How far you can see at a height comes from that water and ice with the formulas NOAA's own visibility uses (CALVIS_GSD.f, after
//   Stoelinga and Warner 1999): under 1 km counts as in cloud, the usual meaning of fog.
// - The model can be a few km or a few hundred feet off, so each summit is judged on 27 readings: its own square and the 8 around it, at
//   the summit's height and 90 m (300 ft) above and below. Nearly all agree: we say so. Otherwise: "Maybe".
// - How far to trust it, measured on 79 daytime hours of 2026 (4 hours ahead) and up to 40 (other leads), against NOAA's own map made at that
//   hour: "in cloud" was right 6 times in 10 up to 4 hours ahead but only 3 or 4 in 10 from 8 hours on; not in cloud about 9 in 10 at any lead;
//   "above the clouds" about 6 in 10 up to 2 hours ahead, then rarely. Cloud base was half the time within 500 ft. So "in cloud" is only
//   said up to SURE hours ahead and "above" up to SOON; later they turn into "Maybe". 
//   Against real ceiling reports from the Lake Placid and Saranac Lake airports (77 hours): cloud below 4,500 ft was right 15 of 18 times 4
//   hours ahead and 18 of 24 the next day; "none" was wrong 25 of 135 and 22 of 129 times. So a report also overrules it: js/skyseen.js.
// - How high each pressure level sits that hour: Open-Meteo, or the file's own 850 hPa height when that doesn't answer.
var SkyModel = (function () {
  "use strict";
  var FILES = "https://noaa-hrrr-bdp-pds.s3.amazonaws.com/", HOUR = 3600000, AHEAD = 36, FOG = 3.912, FULL = 2 * FOG; // FOG: extinction per km where you see 1 km
  var LEVELS = [950, 925, 900, 875, 850, 825, 800], MID = 4;
  var FLAT = [540, 762, 988, 1220, 1457, 1701, 1949]; // metres in a standard atmosphere, for the spacing when only 850 hPa is known
  var LAT = [43.62, 44.72], LON = [-75.05, -72.95]; // the area kept, a bit more than the whole flat map
  var SOON = 2, SURE = 6, CLOUD = .7, OPEN = .2; // share of the 27 readings in cloud: from CLOUD up = in cloud, to OPEN = not
  /** @type {GridBox} */ var BOX = (function () {
    var c = [SkyGrib.cell(LAT[0], LON[0]), SkyGrib.cell(LAT[0], LON[1]), SkyGrib.cell(LAT[1], LON[0]), SkyGrib.cell(LAT[1], LON[1])], x = c.map(function (q) { return q[0]; }), y = c.map(function (q) { return q[1]; });
    return { i0: Math.floor(Math.min.apply(null, x)), i1: Math.ceil(Math.max.apply(null, x)) + 1, j0: Math.floor(Math.min.apply(null, y)), j1: Math.ceil(Math.max.apply(null, y)) + 1 };
  })();
  var W = BOX.i1 - BOX.i0, H = BOX.j1 - BOX.j0;

  // ---- Getting an hour ----
  /** @param {number} n */ function two(n) { return (n < 10 ? "0" : "") + n; }
  /** @param {number} run @param {number} hour both ms since 1970 */
  function fileFor(run, hour) {
    var d = new Date(run), f = Math.round((hour - run) / HOUR);
    return FILES + "hrrr." + d.getUTCFullYear() + two(d.getUTCMonth() + 1) + two(d.getUTCDate()) + "/conus/hrrr.t" + two(d.getUTCHours()) + "z.wrfprsf" + two(f) + ".grib2";
  }
  /** Runs that can hold this hour, newest first. Every run reaches 18 hours, the ones at 0, 6, 12 and 18 UTC reach 48. @param {number} hour @param {number} now */
  function runs(hour, now) {
    var out = [], newest = Math.floor(now / HOUR) * HOUR;
    for (var r = Math.min(newest, hour); out.length < 5 && r > newest - 15 * HOUR; r -= HOUR) if (hour - r <= (new Date(r).getUTCHours() % 6 ? 18 : 48) * HOUR) out.push(r);
    return out;
  }
  /** The file's list of contents, from the newest run that has this hour. @param {number} hour @returns {Promise<{ run: number, url: string, list: string[][] }>} */
  function newest(hour) {
    var tries = runs(hour, Date.now());
    /** @param {number} i @returns {Promise<any>} */
    function next(i) {
      if (i >= tries.length) return Promise.reject(new Error("no forecast file"));
      var url = fileFor(tries[i], hour);
      return fetch(url + ".idx", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("none"); return r.text(); })
        .then(function (t) { return { run: tries[i], url: url, list: t.trim().split("\n").map(function (l) { return l.split(":"); }) }; }, function () { return next(i + 1); });
    }
    return next(0);
  }
  /** The grids asked for; ones that sit next to each other in the file come in one request. @param {{ url: string, list: string[][] }} file @param {string[]} names "CLMR 850 mb" */
  function grids(file, names) {
    /** @type {{ from: number, to: number, parts: { name: string, at: number, end: number }[] }[]} */ var asks = [];
    var found = 0;
    file.list.forEach(function (l, i) {
      var name = l[3] + " " + l[4]; if (names.indexOf(name) < 0) return;
      var at = +l[1], next = file.list[i + 1]; if (!next) return;
      var end = +next[1], last = asks[asks.length - 1]; found++;
      if (last && last.to === at) { last.to = end; last.parts.push({ name: name, at: at, end: end }); } else asks.push({ from: at, to: end, parts: [{ name: name, at: at, end: end }] });
    });
    if (found !== names.length) return Promise.reject(new Error("forecast file changed"));
    /** @type {Record<string, Float32Array>} */ var out = {};
    return Promise.all(asks.map(function (a) {
      return fetch(file.url, { headers: { Range: "bytes=" + a.from + "-" + (a.to - 1) } }).then(function (r) { if (r.status !== 206) throw new Error("forecast " + r.status); return r.arrayBuffer(); }).then(function (buf) {
        // a breath between grids, so the map keeps moving while they are read
        return a.parts.reduce(function (p, part) { return p.then(function () { return new Promise(function (done, fail) { setTimeout(function () {
          try { out[part.name] = SkyGrib.decode(new Uint8Array(buf, part.at - a.from, part.end - part.at), BOX); done(undefined); } catch (e) { fail(e); } }, 0); }); }); }, /** @type {Promise<any>} */ (Promise.resolve()));
      });
    })).then(function () { return out; });
  }
  /** @type {Promise<Record<number, { z: (number | null)[], day: boolean }>> | null} */ var asked = null; var askedAt = 0;
  /** Height of each level by the hour (metres) and whether it's daylight, for the middle of the High Peaks. They change by under 10 m across the area. */
  function heights() {
    if (asked && Date.now() - askedAt < 3 * HOUR) return asked;
    askedAt = Date.now();
    asked = fetch("https://api.open-meteo.com/v1/forecast?latitude=44.13&longitude=-73.95&forecast_days=4&timeformat=unixtime&hourly=is_day," + LEVELS.map(function (l) { return "geopotential_height_" + l + "hPa"; }).join(","))
      .then(function (r) { if (!r.ok) throw new Error("heights " + r.status); return r.json(); }).then(function (j) {
        /** @type {Record<number, { z: (number | null)[], day: boolean }>} */ var out = {};
        j.hourly.time.forEach(/** @param {number} t @param {number} i */ function (t, i) { out[t * 1000] = { z: fill(LEVELS.map(function (l) { var v = j.hourly["geopotential_height_" + l + "hPa"]; return v ? v[i] : null; })), day: !!j.hourly.is_day[i] }; });
        return out;
      });
    asked.catch(function () { asked = null; });
    return asked;
  }
  /** Levels the service leaves out sit between their neighbours, spaced as in a standard atmosphere. @param {(number | null)[]} z */
  function fill(z) {
    return z.map(function (v, i) {
      if (typeof v === "number") return v; var a = i - 1, b = i + 1; while (a >= 0 && typeof z[a] !== "number") a--; while (b < z.length && typeof z[b] !== "number") b++;
      return a < 0 || b >= z.length ? null : /** @type {number} */ (z[a]) + (/** @type {number} */ (z[b]) - /** @type {number} */ (z[a])) * (FLAT[i] - FLAT[a]) / (FLAT[b] - FLAT[a]);
    });
  }
  /** Seven heights that make sense: all there, rising, and near where they always are. @param {(number | null)[]} z */
  function sound(z) { return z.every(function (v, i) { return typeof v === "number" && Math.abs(v - FLAT[i]) < 500 && (!i || v > /** @type {number} */ (z[i - 1]) + 100); }); }

  /** @type {Record<string, { p: Promise<SkyHour>, at: number, got?: SkyHour }>} */ var kept = {};
  /** The start of the hour nearest to now. */
  function nowHour() { return Math.round(Date.now() / HOUR) * HOUR; }
  /** The clouds for one hour; asked for again after 30 minutes, when a newer run may be out. @param {number} hour @returns {Promise<SkyHour>} */
  function load(hour) {
    var k = kept[hour]; if (k && Date.now() - k.at < HOUR / 2) return k.p;
    var names = LEVELS.reduce(function (all, l) { return all.concat(["CLMR " + l + " mb", "CIMIXR " + l + " mb"]); }, ["RWMR 850 mb", "SNMR 850 mb"]);
    var p = Promise.all([newest(hour), heights().then(function (t) { return t[hour] || null; }, function () { return null; })]).then(function (r) {
      var file = r[0], hs = r[1], good = hs && sound(hs.z) ? /** @type {number[]} */ (hs.z) : null;
      return grids(file, good ? names : names.concat("HGT 850 mb")).then(function (g) {
        if (!good) { var up = g["HGT 850 mb"][Math.floor(H / 2) * W + (W >> 1)] - FLAT[MID]; good = FLAT.map(function (z) { return z + up; }); }
        return hourOf(hour, file.run, good, g, hs ? hs.day : null);
      });
    });
    var slot = kept[hour] = { p: p, at: Date.now(), got: k && k.got };
    p.then(function (s) { slot.got = s; }, function () { if (kept[hour] === slot) delete kept[hour]; });
    return p;
  }
  /** An hour already on the phone. @param {number} hour @returns {SkyHour | undefined} */
  function have(hour) { return kept[hour] && kept[hour].got; }

  /** Was this hour loaded in the last 30 minutes? @param {number} hour */
  function fresh(hour) { return !!kept[hour] && Date.now() - kept[hour].at < HOUR / 2; }

  /** Drops the hours kept in memory (for the tests). */
  function forget() { kept = {}; }

  // ---- Reading it ----
  /** How much light each km takes away. @param {number} q kg per kg @param {number} a @param {number} b */
  function dims(q, a, b) { return q > 0 ? a * Math.pow(q * 1050, b) : 0; } // 1050 = grams of water per m3 for 1 kg/kg in air this high up
  /** @param {number} hour @param {number} run @param {number[]} z @param {Record<string, Float32Array>} g @param {boolean | null} day @returns {SkyHour} */
  function hourOf(hour, run, z, g, day) {
    var cloud = LEVELS.map(function (l) { var w = g["CLMR " + l + " mb"], c = g["CIMIXR " + l + " mb"]; return w.map(function (v, i) { return dims(v, 144.7, .88) + dims(c[i], 327.8, 1); }); });
    var rain = g["RWMR 850 mb"], snow = g["SNMR 850 mb"];
    return { hour: hour, run: run, z: z, day: day, cloud: cloud, falling: rain.map(function (v, i) { return dims(v, 2.24, .75) + dims(snow[i], 10.36, .7776); }), snowing: snow.map(function (v, i) { return v > rain[i] ? 1 : 0; }) };
  }
  /** Which two levels a height is between, and how far up. @param {SkyHour} s @param {number} m @returns {[number, number]} */
  function between(s, m) { var k = 0; while (k < s.z.length - 2 && m > s.z[k + 1]) k++; return [k, Math.min(1, Math.max(0, (m - s.z[k]) / (s.z[k + 1] - s.z[k])))]; }
  /** Light lost per km at a height over one square. Thick cloud counts as FULL at most, so that between a level in cloud and a dry one the
      cloud's edge falls halfway, not next to the dry one. @param {SkyHour} s @param {number} n @param {number} m */
  function at(s, n, m) { var b = between(s, m); return Math.min(FULL, s.cloud[b[0]][n]) * (1 - b[1]) + Math.min(FULL, s.cloud[b[0] + 1][n]) * b[1]; }
  /** @param {number} lat @param {number} lon the square a place is in, and the 8 around it @returns {number[]} */
  function around(lat, lon) {
    var c = SkyGrib.cell(lat, lon), i = Math.round(c[0]) - BOX.i0, j = Math.round(c[1]) - BOX.j0, out = [];
    for (var y = -1; y < 2; y++) for (var x = -1; x < 2; x++) out.push((j + y) * W + i + x);
    return out;
  }
  /** @param {Peak} p @returns {[number, number, number]} latitude, longitude, metres */
  function topOf(p) { var t = typeof SUMMITS !== "undefined" && SUMMITS[p.id]; return [t ? t[0] : p.lat, t ? t[1] : p.lon, p.elev * .3048]; }
  /** What a summit will be like. @param {SkyHour} s @param {Peak} p @returns {SkyCall} */
  function judge(s, p) {
    var t = topOf(p), near = around(t[0], t[1]), hits = 0, under = 0;
    near.forEach(function (n) {
      [-90, 0, 90].forEach(function (up) { if (at(s, n, t[2] + up) >= FOG) hits++; });
      for (var m = s.z[0]; m < t[2] - 90; m += 60) if (at(s, n, m) >= FOG) { under++; break; }
    });
    var share = hits / 27, falling = near.map(function (n) { return s.falling[n]; }).sort(function (a, b) { return a - b; })[4], snow = near.filter(function (n) { return s.snowing[n]; }).length > 4;
    var ahead = (s.hour - s.run) / HOUR, wet = falling >= FOG / 5; // rain or snow that cuts the view to 5 km
    /** @param {SkyCall["state"]} state @param {SkyCall["why"]} [why] @returns {SkyCall} */
    function call(state, why) { return { state: state, share: share, why: why || "" }; }
    if (share >= CLOUD) return ahead <= SURE ? call("cloud") : call("maybe", "cloud");
    if (share > OPEN) return call("maybe");
    if (wet) return call("maybe", snow ? "snow" : "rain");
    if (under >= 5) return ahead <= SOON ? call("above") : call("maybe", "below");
    return SkySeen.roofUnder(s.hour, p.elev) ? call("maybe", "seen") : call("clear"); // an airport next door sees a ceiling below this summit (js/skyseen.js)
  }
  /** Share of the High Peaks area in cloud at a height. @param {SkyHour} s @param {number} m */
  function cover(s, m) { return squares().filter(function (n) { return at(s, n, m) >= FOG; }).length / squares().length; }
  /** @type {number[] | null} */ var area = null;
  /** The squares with a High Peak in or next to them. */
  function squares() {
    if (area) return area;
    /** @type {Record<string, boolean>} */ var seen = {};
    PEAKS.forEach(function (p) { around(p.lat, p.lon).forEach(function (n) { seen[n] = true; }); });
    return area = Object.keys(seen).map(Number);
  }

  return { LEVELS: LEVELS, LAT: LAT, LON: LON, BOX: BOX, FOG: FOG, AHEAD: AHEAD, HOUR: HOUR, SURE: SURE, load: load, have: have, fresh: fresh, forget: forget, nowHour: nowHour, runs: runs, fileFor: fileFor, hourOf: hourOf, at: at, judge: judge, cover: cover, around: around, topOf: topOf };
})();
