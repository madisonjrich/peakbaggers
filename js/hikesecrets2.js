// @ts-check
// HIKING SIMULATOR: HIDDEN EXTRAS, BATCH 2 (owner, Dec 20 2026; numbers are the Hidden extras review page's; batch 1 is
// js/hikesecrets.js). 3 Log grind, 4 Scooter combo tricks, 6 Dirt bike Jump button, 8 Deer hides from the T. rex,
// 10 Flying with the birds, 12 UFO takes everyone, 14 Everything floats, 16 Chipmunk ride.
// Sizes, times and spacings are Claude's.
var HikeSecrets2 = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff";
  function now() { return performance.now(); }
  /** @param {number} n */
  function noise(n) { return HikeArt.noise(n); }

  // What you're doing this frame (js/hikedraw.js tells it before anything is drawn).
  var mode = { carry: "", frac: 0, ft: 0 };
  /** @param {string} carry @param {number} frac @param {number} ft where you are */
  function frame(carry, frac, ft) { mode.carry = carry; mode.frac = frac; mode.ft = ft; }

  // ---- 3 Logs: a fallen log across the trail now and then on every hike, drawn in black and white. Walkers step up
  // and over it; on the board, scooter or rollerblades, a Trick on it grinds along the top in sparks ----
  var LOG_GAP = 700, LOG_LEN = 30, LOG_R = 5; // ft: one stretch each, the log's length along the trail, its radius
  /** where log i starts (ft), or -1 for none in that stretch (a bit under half have one) @param {number} i */
  function logAt(i) { return i < 1 || noise(i + 0.83) > 0.45 ? -1 : i * LOG_GAP + noise(i + 0.61) * (LOG_GAP - LOG_LEN - 60); }
  /** how far along the log at ft you are (0..LOG_LEN), or -1 when not on one @param {number} ft */
  function onLog(ft) { var s = logAt(Math.floor(ft / LOG_GAP)); return s >= 0 && ft >= s && ft <= s + LOG_LEN ? ft - s : -1; }
  /** how high a walker at ft is lifted to cross a log (ft): up, along the top, down @param {number} ft */
  function over(ft) {
    var d = onLog(ft); if (d < 0) return 0;
    var ramp = 3, top = LOG_R * 2;
    return top * Math.min(1, d / ramp, (LOG_LEN - d) / ramp);
  }
  /** @param {CanvasRenderingContext2D} g @param {(ft: number) => [number, number]} xy @param {number} px @param {number} a @param {number} b @param {number} end */
  function logs(g, xy, px, a, b, end) {
    for (var i = Math.max(1, Math.floor(a / LOG_GAP)); i <= b / LOG_GAP; i++) {
      var s = logAt(i); if (s < 0 || s > end - LOG_LEN) continue;
      var p = xy(s), q = xy(s + LOG_LEN), len = Math.hypot(q[0] - p[0], q[1] - p[1]), r = LOG_R * px;
      g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
      g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.fillStyle = PAPER; g.lineWidth = 1.5;
      g.beginPath(); g.rect(0, -2 * r, len, 2 * r); g.fill(); g.stroke(); // the trunk lying on the trail
      g.lineWidth = 1; g.beginPath(); // bark: broken lines along it
      for (var k = 0; k < 7; k++) { var x0 = (k * 0.137 + noise(i + k) * 0.08) * len, y0 = -2 * r * (0.25 + (k % 3) * 0.25); g.moveTo(x0, y0); g.lineTo(x0 + len * 0.16, y0 + (k % 2 ? 0.6 : -0.6)); }
      g.stroke();
      g.lineWidth = 1.5; g.beginPath(); g.moveTo(len * 0.62, -2 * r); g.lineTo(len * 0.7, -3.6 * r); g.lineTo(len * 0.74, -3.3 * r); g.lineTo(len * 0.68, -2 * r); g.fill(); g.stroke(); // a broken-off branch
      g.beginPath(); g.ellipse(len, -r, r * 0.55, r, 0, 0, Math.PI * 2); g.fill(); g.stroke(); // the sawn end, with its rings
      g.lineWidth = 0.8; g.beginPath(); g.ellipse(len, -r, r * 0.32, r * 0.6, 0, 0, Math.PI * 2); g.moveTo(len + r * 0.12, -r); g.ellipse(len, -r, r * 0.12, r * 0.25, 0, 0, Math.PI * 2); g.stroke();
      g.restore();
    }
  }
  /** sparks off the board grinding the log (you at 0, 0) @param {CanvasRenderingContext2D} g */
  function sparks(g) {
    g.save(); g.strokeStyle = "#F8BA0F"; g.lineWidth = 1.4; g.lineCap = "round";
    for (var k = 0; k < 9; k++) { var f = (now() / 260 + k / 9) % 1, a = -2.4 + noise(k + 0.4) * 1.2, d = 4 + f * 26;
      g.globalAlpha = 1 - f; g.beginPath(); g.moveTo(-10 + Math.cos(a) * d, Math.sin(a) * d * 0.7); g.lineTo(-10 + Math.cos(a) * (d + 5), Math.sin(a) * (d + 5) * 0.7); g.stroke(); }
    g.restore();
  }

  // ---- 4 Scooter combo tricks: tap Trick fast during a Trick. 1 = the scooter spins under you, 2 = the handlebars spin
  // too, 3 = you and the scooter spin round together ----
  var combo = 1;
  /** a Trick started (n = 1) or another fast tap (n = 2, 3) @param {number} n */
  function setCombo(n) { combo = Math.max(1, Math.min(3, n)); }
  function comboNow() { return combo; }

  // ---- 6 Dirt bike Jump button: a small hop anywhere; right at a rock or a log, a big jump ----
  var jumpAt = -1e9, jumpBig = false, SMALL_MS = 450, BIG_MS = 1100;
  /** tapped Jump at ft @param {number} ft */
  function jump(ft) {
    if (now() - jumpAt < (jumpBig ? BIG_MS : SMALL_MS)) return;
    jumpAt = now(); jumpBig = HikeArt.rockNear(ft, -4, 26) || logStartNear(ft, -4, 26);
  }
  /** is a log's start between a and b ft from ft? @param {number} ft @param {number} a @param {number} b */
  function logStartNear(ft, a, b) { var s = logAt(Math.floor((ft + b) / LOG_GAP)), s0 = logAt(Math.floor((ft + a) / LOG_GAP)); return [s, s0].some(function (x) { return x >= 0 && x - ft >= a && x - ft <= b; }); }
  /** how high the dirt bike is in its jump (px), and its nose-up tilt */
  function jumpNow() {
    var len = jumpBig ? BIG_MS : SMALL_MS, t = (now() - jumpAt) / len;
    if (t < 0 || t > 1) return { y: 0, tilt: 0 };
    return { y: Math.sin(t * Math.PI) * (jumpBig ? 80 : 18), tilt: (jumpBig ? 0.35 : 0.12) * Math.cos(t * Math.PI) };
  }

  // ---- 8 Deer hides from the T. rex: riding the T. rex, a deer up ahead ducks behind a tree until you're gone ----
  /** dist = the deer's ft from you @param {number} dist */
  function hiding(dist) { return mode.carry === "trex" && dist > -60 && dist < 260; }
  /** a spruce in front of the crouching deer, filled white so it hides it (deer at 0, 0; k = its scale) @param {CanvasRenderingContext2D} g @param {number} k */
  function hideTree(g, k) {
    var tall = 46 * k, wide = tall * 0.32, x = 2 * k;
    g.save(); g.strokeStyle = INK; g.fillStyle = PAPER; g.lineWidth = 1.5; g.lineJoin = "round";
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, -tall); g.stroke();
    for (var j = 0; j < 3; j++) { var y = -tall * (0.25 + j * 0.27), w = wide * (1 - j * 0.25);
      g.beginPath(); g.moveTo(x - w, y + w * 0.6); g.lineTo(x, y - w * 0.55); g.lineTo(x + w, y + w * 0.6); g.closePath(); g.fill(); g.stroke(); }
    g.restore();
  }

  // ---- 10 Flying with the birds: Hang glider through a flock and they fly in a V beside you ----
  var flockAt = -1e9;
  /** birds dist ft from you: true = they've joined you (the scenery skips them) @param {number} dist */
  function joins(dist) { if (mode.carry !== "glider" || Math.abs(dist) > 320) return false; flockAt = now(); return true; }
  /** the V of birds around the glider (in the glider's own frame) @param {CanvasRenderingContext2D} g */
  function formation(g) {
    if (now() - flockAt > 200) return;
    g.save(); g.strokeStyle = INK; g.lineWidth = 1.5; g.lineCap = "round";
    [[-62, -60], [-80, -70], [-50, -78], [-98, -80], [-68, -90]].forEach(function (b, i) {
      var f = Math.sin(now() / 120 + i * 0.9) * 3, x = b[0], y = b[1] + Math.sin(now() / 500 + i) * 2;
      g.beginPath(); g.moveTo(x - 6, y - 2 + f); g.quadraticCurveTo(x - 3, y - 4, x, y); g.quadraticCurveTo(x + 3, y - 4, x + 6, y - 2 + f); g.stroke();
    });
    g.restore();
  }

  // ---- 12 UFO takes everyone / 14 Everything floats: hikers and animals on screen go up with you ----
  /** how high others are lifted (px; i makes each bob on its own) @param {number} i */
  function lift(i) {
    var f = mode.frac, up = 0;
    if (mode.carry === "ufo") up = (f < 0.25 ? f / 0.25 : f > 0.45 ? Math.max(0, (0.65 - f) / 0.2) : 1) * 90;
    else if (mode.carry === "gravity") up = Math.pow(Math.sin(Math.PI * f), 2) * 60;
    return up ? up * (0.85 + 0.15 * Math.sin(now() / 450 + i * 1.3)) : 0;
  }
  /** their slow turn as they float @param {number} i */
  function turn(i) { var up = lift(i); return up ? Math.sin(now() / 700 + i) * 0.25 * Math.min(1, up / 60) : 0; }
  /** the UFO's beam under each one it takes (drawn at their feet, before they're lifted) @param {CanvasRenderingContext2D} g @param {number} up */
  function beam(g, up) {
    if (mode.carry !== "ufo" || up < 2) return;
    g.save(); g.fillStyle = "rgba(248, 186, 15, .22)"; g.beginPath(); g.moveTo(-6, -up - 70); g.lineTo(6, -up - 70); g.lineTo(18, 4); g.lineTo(-18, 4); g.closePath(); g.fill(); g.restore();
  }
  /** Gravity off: which worn items float off (hat, face things, hand items) and how far @returns {{ cats: string[], k: number }} */
  function drift() {
    if (mode.carry !== "gravity") return { cats: [], k: 0 };
    return { cats: ["head", "face", "hands"], k: Math.pow(Math.sin(Math.PI * mode.frac), 2) };
  }
  /** pack contents drifting out of the pack (you at 0, 0; k = 0..1) @param {CanvasRenderingContext2D} g @param {number} k */
  function packOut(g, k) {
    if (k <= 0) return;
    var t = now() / 1000;
    g.save(); g.strokeStyle = INK; g.lineWidth = 1.2; g.lineJoin = "round";
    [[-24, -52, 0], [-30, -66, 1], [-18, -76, 2]].forEach(function (o, i) {
      g.save(); g.translate(o[0] - k * (14 + i * 6), o[1] - k * (16 + i * 9) + Math.sin(t * 2 + i) * 2); g.rotate(Math.sin(t + i * 2) * 0.6 * k);
      if (o[2] === 0) { g.fillStyle = "#3A9FD8"; g.beginPath(); g.roundRect(-2.5, -7, 5, 12, 1.5); g.fill(); g.stroke(); g.fillStyle = INK; g.fillRect(-1.5, -9, 3, 2); } // water bottle
      else if (o[2] === 1) { g.fillStyle = "#e8c98a"; g.beginPath(); g.moveTo(-6, 3); g.lineTo(6, 3); g.lineTo(0, -6); g.closePath(); g.fill(); g.stroke(); } // a sandwich half
      else { g.fillStyle = PAPER; g.beginPath(); g.rect(-6, -4, 12, 8); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-2, -4); g.lineTo(-2, 4); g.moveTo(2, -4); g.lineTo(2, 4); g.stroke(); } // the trail map
      g.restore();
    });
    g.restore();
  }

  // ---- 16 Chipmunk ride: in Tiny mode, pass a chipmunk on the trail and it zooms you 300 steps up the trail ----
  var CHIP_STEPS = 300, CHIP_S = 3;
  /** @type {Record<string, boolean>} */ var rode = {};
  var onRoute = "";
  /** chipmunk i went off with you (the scenery leaves it out) @param {number} i */
  function gone(i) { return !!rode[onRoute + ":" + i]; }
  /** a chipmunk just ahead of ft to ride (each one once a hike), or false @param {string} route @param {number} ft */
  function chipmunk(route, ft) {
    onRoute = route;
    var c = HikeArt.critters(ft - 2, ft + 12).filter(function (s) { return s.kind === "chipmunk" && !rode[route + ":" + s.i]; })[0];
    if (!c) return false;
    rode[route + ":" + c.i] = true; return true;
  }
  /** the chipmunk under you (hiker's own frame, already shrunk for Tiny mode) @param {CanvasRenderingContext2D} g @param {number} k its size @param {number} ms */
  function chipSeat(g, k, ms) {
    var hop = Math.abs(Math.sin(ms / 70)) * 3;
    g.save(); g.translate(0, -hop); g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 1.6 * k / 2; g.lineCap = "round"; HikeArt.zoo[1](g, k); g.restore();
    return 5.6 * k + hop; // a little above its back, so you show against it
  }

  return { frame: frame, logs: logs, onLog: onLog, over: over, sparks: sparks, setCombo: setCombo, combo: comboNow, jump: jump, jumpNow: jumpNow,
    hiding: hiding, hideTree: hideTree, joins: joins, formation: formation, lift: lift, turn: turn, beam: beam, drift: drift, packOut: packOut,
    chipmunk: chipmunk, gone: gone, chipSeat: chipSeat, CHIP_STEPS: CHIP_STEPS, CHIP_S: CHIP_S, LOG_R: LOG_R };
})();
