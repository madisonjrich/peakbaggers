// @ts-check
// HIKING SIMULATOR DRAWING: the side view. Owner, Dec 11 2026: white background, one black line, a black stick
// hiker ("think Line Rider"), no text. Heights are drawn VERT times taller than they are (owner: "exaggerate the
// vertical scale"), like a vertical exaggeration on a profile sheet. Numbers come from js/hikesim.js.
var HikeDraw = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", TICK = "#d4d4d4";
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
    // the trail: one black line; a faint tick every 25 ft under it so each step shows as movement on the flat
    var from = ftNow - VIEW_FT, to = ftNow + VIEW_FT;
    dots(v, from, to);
    line(v, from, to, INK);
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
    v.g.fillStyle = TICK;
    for (var f = Math.ceil(a / 25) * 25; f <= b; f += 25) { if (f < 0) continue; var p = v.xy(f); v.g.fillRect(p[0] - 0.5, p[1] + 6, 1, 4); }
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
    g.fillStyle = PAPER; g.lineWidth = 2; g.beginPath(); g.roundRect(neck[0] - 14, neck[1] + 1, 10, 18, 3); g.fill(); g.stroke(); g.lineWidth = 3.2; // pack
    g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(neck[0], neck[1]); g.stroke(); // body
    g.beginPath(); g.moveTo(neck[0] + 1, neck[1] + 5); g.lineTo(neck[0] + 9, neck[1] + 15 + stride * 2); g.stroke(); // arm
    g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(neck[0] + 9, neck[1] + 13); g.lineTo(neck[0] + 14 + stride * 4, 1); g.stroke(); // pole
    g.fillStyle = INK; g.beginPath(); g.arc(neck[0] + 3, neck[1] - 7, 6, 0, Math.PI * 2); g.fill(); // head
    g.fillStyle = INK; g.beginPath(); g.moveTo(neck[0] + 3, neck[1] - 11); g.lineTo(neck[0] + 13, neck[1] - 9); g.lineTo(neck[0] + 3, neck[1] - 6); g.fill(); // cap brim
    g.restore();
  }

  return { scene: scene, VERT: VERT };
})();
