// @ts-check
// RADAR: rain and snow the radars actually saw, the last hour in 5-minute steps (owner, Dec 30 2026). Observed, never a forecast, so it has
// its own tab, apart from the clouds (js/skymodel.js). Source: the National Weather Service radars, joined into one picture every 5 minutes and
// served as map squares by Iowa State University (https://mesonet.agron.iastate.edu/ogc/), free and without a key. Every square is asked
// for by its exact time, so the time on screen is the time of the picture.
var SkyRadar = (function () {
  "use strict";
  var HOST = "https://mesonet.agron.iastate.edu/", STEP = 300000, COUNT = 12;
  /** @param {number} n */ function two(n) { return (n < 10 ? "0" : "") + n; }
  /** @param {number} t ms */
  function url(t) { var d = new Date(t); return HOST + "cache/tile.py/1.0.0/ridge::USCOMP-N0Q-" + d.getUTCFullYear() + two(d.getUTCMonth() + 1) + two(d.getUTCDate()) + two(d.getUTCHours()) + two(d.getUTCMinutes()) + "/{z}/{x}/{y}.png"; }
  /** The times to show, oldest first, ending with the newest picture there is. @returns {Promise<number[]>} */
  function frames() {
    return fetch(HOST + "data/gis/images/4326/USCOMP/n0q_0.json", { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("radar " + r.status); return r.json(); }).then(function (j) {
      var t = Date.parse(j && j.meta && j.meta.valid); if (!t || t > Date.now() + STEP) throw new Error("radar time");
      t = Math.floor(t / STEP) * STEP;
      var out = []; for (var i = COUNT - 1; i >= 0; i--) out.push(t - i * STEP); return out;
    });
  }
  return { frames: frames, url: url, STEP: STEP, ZOOM: 8, CREDIT: "Radar: NWS, Iowa State University" }; // ZOOM: the radar's own detail (about 1 km) ends here; closer in, squares are enlarged
})();
