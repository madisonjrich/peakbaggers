// @ts-check
// WHAT THE AIRPORTS SEE: the cloud heights measured right now at Lake Placid and Saranac Lake (Adirondack Regional), the two stations next to
// the High Peaks, from Iowa State University's copy of the airport weather reports: free, no key. Added Dec 30 2026, when the model had
// most summits clear while both airports reported a solid ceiling below them. So a real report beats a confident forecast: for the next
// 2 hours a summit above a reported ceiling is never called "Clear view", only "Maybe" (js/skymodel.js).
var SkySeen = (function () {
  "use strict";
  var MIN = 60000, OLD = 90 * MIN, REACH = 120 * MIN;
  /** Station, its name, and its ground in feet: reports count from the ground up. @type {[string, string, number][]} */
  var STATIONS = [["LKP", "Lake Placid airport", 1742], ["SLK", "Saranac Lake airport", 1663]];
  /** @type {Record<string, string>} */ var HOW = { FEW: "a few clouds", SCT: "scattered cloud", BKN: "mostly cloudy", OVC: "overcast", VV: "fog" };
  /** @type {SkyReport[]} */ var kept = []; var askedAt = 0;
  /** @param {any} j @param {string} name @param {number} ground @returns {SkyReport | null} */
  function read(j, name, ground) {
    var o = j && j.last_ob, t = o ? Date.parse(o.utc_valid) : NaN, codes = o && o["skycover[code]"], up = o && o["skylevel[ft]"];
    if (!t || !Array.isArray(codes) || !Array.isArray(up) || !codes[0]) return null; // no report is not the same as no cloud
    /** @param {string[]} kinds */
    function first(kinds) { for (var i = 0; i < codes.length; i++) if (kinds.indexOf(codes[i]) >= 0 && typeof up[i] === "number") return i; return -1; }
    var roof = first(["BKN", "OVC", "VV"]), any = roof >= 0 ? roof : first(["SCT", "FEW"]);
    if (any < 0 && ["CLR", "SKC", "NSC", "NCD"].indexOf(codes[0]) < 0) return null;
    var ft = any < 0 ? null : Math.round((ground + up[any]) / 100) * 100;
    return { name: name, time: t, ceiling: roof >= 0 ? ground + up[roof] : null, text: ft === null ? "no cloud below " + (Math.round((ground + 12000) / 1000) * 1000).toLocaleString() + " ft" : HOW[codes[any]] + " at " + ft.toLocaleString() + " ft" };
  }
  /** Asks again after 5 minutes; a station that doesn't answer is left out. @returns {Promise<SkyReport[]>} */
  function load() {
    if (Date.now() - askedAt < 5 * MIN) return Promise.resolve(now());
    return Promise.all(STATIONS.map(function (s) {
      return fetch("https://mesonet.agron.iastate.edu/json/current.py?station=" + s[0] + "&network=NY_ASOS", { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("airport"); return r.json(); }).then(function (j) { return read(j, s[1], s[2]); }).catch(function () { return null; });
    })).then(function (all) { kept = /** @type {SkyReport[]} */ (all.filter(Boolean)); askedAt = kept.length ? Date.now() : 0; return now(); });
  }
  /** Reports still fresh enough to mean something. */
  function now() { return kept.filter(function (r) { return Date.now() - r.time < OLD; }); }
  /** The ones that count for an hour on the slider: only the next 2 hours. @param {number} hour */
  function forHour(hour) { return Math.abs(hour - Date.now()) <= REACH ? now() : []; }
  /** Is there a solid ceiling reported below this height? @param {number} hour @param {number} ft */
  function roofUnder(hour, ft) { return forHour(hour).some(function (r) { return r.ceiling !== null && r.ceiling < ft; }); }
  return { load: load, forHour: forHour, roofUnder: roofUnder, read: read };
})();
