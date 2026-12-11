// @ts-check
// HIKING SIMULATOR DRAWINGS: the side view (the hiker on the slope) and the whole-route strip. Black and white only,
// as plain as possible (owner, Dec 11 2026), with heights drawn VERT times taller than they are (owner: "exaggerate
// the vertical scale"), like a vertical exaggeration on a profile sheet. Numbers come from js/hikesim.js.
var HikeDraw = (function () {
  "use strict";
  var INK = "#ffffff", AHEAD = "#5c5c5c", QUIET = "#9a9a9a";
  var VIEW_FT = 320; // feet of trail across the side view
  var VERT = 3; // vertical exaggeration of the side view (the strip is squeezed to fit, so it has its own)
  /** @typedef {NonNullable<ReturnType<typeof HikeSim.route>>} HikeRoute */
  /** What the side-view helpers share: the pen, the route, where the hiker is, feet -> screen. @typedef {{ g: CanvasRenderingContext2D, r: HikeRoute, ftNow: number, px: number, xy: (ft: number) => [number, number] }} SceneView */

  /** Canvas sized for the screen's pixel density. @param {HTMLCanvasElement} c */
  function fit(c) {
    var r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    if (c.width !== Math.round(r.width * d) || c.height !== Math.round(r.height * d)) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
    var g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
    g.setTransform(d, 0, 0, d, 0, 0);
    return { g: g, w: r.width, h: r.height };
  }

  /** The side view. @param {HTMLCanvasElement} c @param {HikeRoute} r @param {number} step */
  function scene(c, r, step) {
    var s = fit(c), g = s.g, w = s.w, h = s.h, here = HikeSim.at(r, step), px = w / VIEW_FT;
    var ftNow = here.mi * 5280, hx = w * 0.42;
    // Keep the trail ahead and behind in the frame: the hiker sits lower on the way up, higher on the way down,
    // going by the average slope across the view (smooth, so the picture doesn't jump at a bend).
    var slope = (HikeSim.groundAt(r, (ftNow + VIEW_FT / 2) / 5280) - HikeSim.groundAt(r, (ftNow - VIEW_FT / 2) / 5280)) / VIEW_FT * VERT;
    var hy = h * (0.6 + 0.2 * Math.max(-1, Math.min(1, slope)));
    /** @param {number} ft feet along the trail @returns {[number, number]} */
    function xy(ft) { return [hx + (ft - ftNow) * px, hy - (HikeSim.groundAt(r, ft / 5280) - here.ft) * px * VERT]; }
    g.clearRect(0, 0, w, h);
    /** @type {SceneView} */ var v = { g: g, r: r, ftNow: ftNow, px: px, xy: xy };
    // the trail: a white line behind the hiker, grey ahead; a dot every 25 ft so each step shows as movement
    var from = ftNow - VIEW_FT, to = ftNow + VIEW_FT;
    line(v, from, ftNow, INK); line(v, ftNow, to, AHEAD);
    dots(v, from, to);
    markers(v, from, to);
    g.save(); g.translate(hx, hy); hiker(g, here.grade, step); g.restore();
  }

  /** @param {SceneView} v @param {number} a @param {number} b @param {string} col */
  function line(v, a, b, col) {
    var g = v.g, xy = v.xy;
    g.beginPath(); g.moveTo(xy(a)[0], xy(a)[1]);
    for (var f = a; f <= b; f += 4) g.lineTo(xy(f)[0], xy(f)[1]);
    g.lineTo(xy(b)[0], xy(b)[1]); g.strokeStyle = col; g.lineWidth = 2; g.lineJoin = "round"; g.stroke();
  }

  // Small marks under the trail every 25 ft (fixed to the ground, so they slide past as you walk).
  /** @param {SceneView} v @param {number} a @param {number} b */
  function dots(v, a, b) {
    v.g.fillStyle = AHEAD;
    for (var f = Math.ceil(a / 25) * 25; f <= b; f += 25) { if (f < 0) continue; var p = v.xy(f); v.g.fillRect(p[0] - 0.5, p[1] + 6, 1, 4); }
  }

  // Mile posts and summit signs that are in view.
  /** @param {SceneView} v @param {number} a @param {number} b */
  function markers(v, a, b) {
    var g = v.g, r = v.r, xy = v.xy;
    g.font = "400 12px Roboto, sans-serif"; g.textAlign = "center";
    for (var m = Math.ceil(a / 5280); m * 5280 <= b; m++) {
      if (m <= 0 || m >= r.miles) continue;
      var p = xy(m * 5280);
      g.fillStyle = QUIET; g.fillRect(p[0] - 0.5, p[1] + 4, 1, 22);
      g.fillText(m + " mi", p[0], p[1] + 40);
    }
    r.peaks.forEach(function (pk) {
      var ft = pk.mi * 5280;
      if (ft < a || ft > b) return;
      var p = xy(ft);
      g.fillStyle = INK; g.fillRect(p[0] - 0.5, p[1] - 64, 1, 58);
      g.fillText(pk.name, p[0], p[1] - 72); // above the hiker's head when they stand on the summit
    });
  }

  // The hiker from the side, facing right (the way the trail goes): pack, two legs that swap each step, a pole.
  // Leans into the slope going up, back a little coming down.
  // Drawn around (0, 0) = where the boots touch the trail.
  /** @param {CanvasRenderingContext2D} g @param {number} grade @param {number} step */
  function hiker(g, grade, step) {
    var lean = Math.max(-0.25, Math.min(0.45, grade / 100 * 0.9)), stride = step % 2 ? 1 : -1;
    g.save(); g.rotate(Math.atan(VERT * grade / 100) * 0.35); // tilts with the slope as drawn
    g.strokeStyle = INK; g.lineWidth = 3.2; g.lineCap = "round"; g.lineJoin = "round";
    var hip = [0, -24], neck = [lean * 22, -46];
    g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(9 * stride, 0); g.moveTo(hip[0], hip[1]); g.lineTo(-8 * stride, -1); g.stroke(); // legs
    g.fillStyle = "#000"; g.lineWidth = 2; g.beginPath(); g.roundRect(neck[0] - 14, neck[1] + 1, 10, 18, 3); g.fill(); g.stroke(); g.lineWidth = 3.2; // pack
    g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(neck[0], neck[1]); g.stroke(); // body
    g.beginPath(); g.moveTo(neck[0] + 1, neck[1] + 5); g.lineTo(neck[0] + 9, neck[1] + 15 + stride * 2); g.stroke(); // arm
    g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(neck[0] + 9, neck[1] + 13); g.lineTo(neck[0] + 14 + stride * 4, 1); g.stroke(); // pole
    g.fillStyle = INK; g.beginPath(); g.arc(neck[0] + 3, neck[1] - 7, 6, 0, Math.PI * 2); g.fill(); // head
    g.fillStyle = INK; g.beginPath(); g.moveTo(neck[0] + 3, neck[1] - 11); g.lineTo(neck[0] + 13, neck[1] - 9); g.lineTo(neck[0] + 3, neck[1] - 6); g.fill(); // cap brim
    g.restore();
  }

  /** The whole route, squashed to fit, walked part green. @param {HTMLCanvasElement} c @param {HikeRoute} r @param {number} step */
  function strip(c, r, step) {
    var s = fit(c), g = s.g, w = s.w, h = s.h, lo = r.startFt, hi = Math.max(...r.pts.map(function (p) { return p.ft; }));
    var here = HikeSim.at(r, step);
    /** @param {number} mi @returns {[number, number]} */
    function xy(mi) { return [6 + mi / r.miles * (w - 12), h - 6 - (HikeSim.groundAt(r, mi) - lo) / (hi - lo) * (h - 18)]; }
    g.clearRect(0, 0, w, h);
    /** @param {number} a @param {number} b @param {string} col */
    function seg(a, b, col) {
      g.beginPath(); g.moveTo(xy(a)[0], xy(a)[1]);
      r.pts.forEach(function (p) { if (p.mi > a && p.mi < b) g.lineTo(xy(p.mi)[0], xy(p.mi)[1]); });
      g.lineTo(xy(b)[0], xy(b)[1]); g.strokeStyle = col; g.lineWidth = 1.5; g.stroke();
    }
    seg(0, here.mi, INK); seg(here.mi, r.miles, AHEAD);
    var me = xy(here.mi);
    g.fillStyle = INK; g.beginPath(); g.arc(me[0], me[1], 4, 0, Math.PI * 2); g.fill();
  }

  return { scene: scene, strip: strip, VERT: VERT };
})();
