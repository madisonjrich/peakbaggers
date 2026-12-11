// @ts-check
// HIKING SIMULATOR DRAWINGS: the side view (the hiker on the slope, true to scale: 1 ft across = 1 ft up) and the
// whole-route strip under it. Plain canvas drawing; the numbers come from js/hikesim.js.
var HikeDraw = (function () {
  "use strict";
  var GREEN = "#047A3B", WALKED = "#8EE0A8", GHOST = "#5b5e66", INK = "#f7f7f7", YELLOW = "#F8BA0F", GROUND = "#1c1d21";
  var VIEW_FT = 320; // feet of trail across the side view
  /** @typedef {NonNullable<ReturnType<typeof HikeSim.route>>} HikeRoute */
  /** What the side-view helpers share: the pen, the route, where the hiker is, feet -> screen. @typedef {{ g: CanvasRenderingContext2D, r: HikeRoute, ftNow: number, px: number, xy: (ft: number) => [number, number] }} View */

  /** Canvas sized for the screen's pixel density. @param {HTMLCanvasElement} c */
  function fit(c) {
    var r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    if (c.width !== Math.round(r.width * d) || c.height !== Math.round(r.height * d)) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
    var g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
    g.setTransform(d, 0, 0, d, 0, 0);
    return { g: g, w: r.width, h: r.height };
  }

  // Same made-up number every time for the same spot (trees don't move between taps).
  /** @param {number} n */
  function noise(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

  /** The side view. @param {HTMLCanvasElement} c @param {HikeRoute} r @param {number} step */
  function scene(c, r, step) {
    var s = fit(c), g = s.g, w = s.w, h = s.h, here = HikeSim.at(r, step), px = w / VIEW_FT;
    var hx = w * 0.42, hy = h * 0.66, ftNow = here.mi * 5280;
    /** @param {number} ft feet along the trail @returns {[number, number]} */
    function xy(ft) { return [hx + (ft - ftNow) * px, hy - (HikeSim.groundAt(r, ft / 5280) - here.ft) * px]; }
    g.clearRect(0, 0, w, h);
    /** @type {View} */ var v = { g: g, r: r, ftNow: ftNow, px: px, xy: xy };
    trees(v);
    // ground: filled below the trail line; walked part of the line green, the rest grey
    var from = ftNow - VIEW_FT, to = ftNow + VIEW_FT;
    g.beginPath(); g.moveTo(xy(from)[0], h);
    for (var f = from; f <= to; f += 4) g.lineTo(xy(f)[0], xy(f)[1]);
    g.lineTo(xy(to)[0], h); g.closePath(); g.fillStyle = GROUND; g.fill();
    line(v, from, ftNow, WALKED); line(v, ftNow, to, GHOST);
    markers(v, from, to);
    g.save(); g.translate(hx, hy); hiker(g, here.grade, step); g.restore();
  }

  /** @param {View} v @param {number} a @param {number} b @param {string} col */
  function line(v, a, b, col) {
    var g = v.g, xy = v.xy;
    g.beginPath(); g.moveTo(xy(a)[0], xy(a)[1]);
    for (var f = a; f <= b; f += 4) g.lineTo(xy(f)[0], xy(f)[1]);
    g.lineTo(xy(b)[0], xy(b)[1]); g.strokeStyle = col; g.lineWidth = 3; g.lineJoin = "round"; g.stroke();
  }

  // Spruce and fir, roughly every 18 ft, 25 to 60 ft tall, off the trail a little (behind it).
  /** @param {View} v */
  function trees(v) {
    var g = v.g, r = v.r, ftNow = v.ftNow, xy = v.xy, px = v.px;
    var top = Math.max(...r.peaks.map(function (p) { return p.ft; }));
    g.fillStyle = GREEN; g.globalAlpha = 0.45;
    for (var i = Math.floor((ftNow - 400) / 18); i < (ftNow + 400) / 18; i++) {
      var n = noise(i), at = i * 18 + n * 10;
      if (at < 0 || at > r.miles * 5280 || n < 0.25) continue;
      var p = xy(at), ground = HikeSim.groundAt(r, at / 5280), tall = (25 + noise(i + 0.5) * 35) * (ground > top - 300 ? 0.35 : 1) * px;
      g.beginPath(); g.moveTo(p[0], p[1] - tall); g.lineTo(p[0] - tall * 0.22, p[1] + 2); g.lineTo(p[0] + tall * 0.22, p[1] + 2); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
  }

  // Mile posts and summit signs that are in view.
  /** @param {View} v @param {number} a @param {number} b */
  function markers(v, a, b) {
    var g = v.g, r = v.r, xy = v.xy;
    g.font = "400 12px Roboto, sans-serif"; g.textAlign = "center";
    for (var m = Math.ceil(a / 5280); m * 5280 <= b; m++) {
      if (m <= 0 || m >= r.miles) continue;
      var p = xy(m * 5280);
      g.fillStyle = "#8a4b16"; g.fillRect(p[0] - 2, p[1] - 22, 4, 22);
      g.fillStyle = INK; g.fillText(m + " mi", p[0], p[1] - 28);
    }
    r.peaks.forEach(function (pk) {
      var ft = pk.mi * 5280;
      if (ft < a || ft > b) return;
      var p = xy(ft);
      g.fillStyle = YELLOW; g.fillRect(p[0] - 1, p[1] - 40, 2, 40);
      g.beginPath(); g.moveTo(p[0] + 1, p[1] - 40); g.lineTo(p[0] + 18, p[1] - 34); g.lineTo(p[0] + 1, p[1] - 28); g.closePath(); g.fill();
      g.fillStyle = INK; g.fillText(pk.name, p[0], p[1] - 72); // above the hiker's head when they stand on the summit
    });
  }

  // The hiker from the side, facing right (the way the trail goes): pack, two legs that swap each step, a pole.
  // Leans into the slope going up, back a little coming down.
  // Drawn around (0, 0) = where the boots touch the trail.
  /** @param {CanvasRenderingContext2D} g @param {number} grade @param {number} step */
  function hiker(g, grade, step) {
    var lean = Math.max(-0.25, Math.min(0.45, grade / 100 * 0.9)), stride = step % 2 ? 1 : -1;
    g.save(); g.rotate(Math.atan(grade / 100) * 0.5);
    g.strokeStyle = INK; g.lineWidth = 3.2; g.lineCap = "round"; g.lineJoin = "round";
    var hip = [0, -24], neck = [lean * 22, -46];
    g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(9 * stride, 0); g.moveTo(hip[0], hip[1]); g.lineTo(-8 * stride, -1); g.stroke(); // legs
    g.fillStyle = YELLOW; g.beginPath(); g.roundRect(neck[0] - 14, neck[1] + 1, 10, 18, 3); g.fill(); // pack
    g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(neck[0], neck[1]); g.stroke(); // body
    g.beginPath(); g.moveTo(neck[0] + 1, neck[1] + 5); g.lineTo(neck[0] + 9, neck[1] + 15 + stride * 2); g.stroke(); // arm
    g.lineWidth = 1.6; g.strokeStyle = "#91949b";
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
    function xy(mi) { return [6 + mi / r.miles * (w - 12), h - 6 - (HikeSim.groundAt(r, mi) - lo) / (hi - lo) * (h - 26)]; }
    g.clearRect(0, 0, w, h);
    g.beginPath(); g.moveTo(xy(0)[0], h);
    r.pts.forEach(function (p) { g.lineTo(xy(p.mi)[0], xy(p.mi)[1]); });
    g.lineTo(xy(r.miles)[0], h); g.closePath(); g.fillStyle = GROUND; g.fill();
    /** @param {number} a @param {number} b @param {string} col */
    function seg(a, b, col) {
      g.beginPath(); g.moveTo(xy(a)[0], xy(a)[1]);
      r.pts.forEach(function (p) { if (p.mi > a && p.mi < b) g.lineTo(xy(p.mi)[0], xy(p.mi)[1]); });
      g.lineTo(xy(b)[0], xy(b)[1]); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
    }
    seg(0, here.mi, WALKED); seg(here.mi, r.miles, GHOST);
    g.fillStyle = YELLOW;
    r.peaks.forEach(function (p) { var q = xy(p.mi); g.fillRect(q[0] - 1, q[1] - 9, 2, 7); });
    var me = xy(here.mi);
    g.beginPath(); g.arc(me[0], me[1], 5, 0, Math.PI * 2); g.fill();
  }

  return { scene: scene, strip: strip };
})();
