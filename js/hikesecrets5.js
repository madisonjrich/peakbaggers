// @ts-check
// HIKING SIMULATOR: HIDDEN EXTRAS, BATCH 4b: taps (owner, Dec 20 2026; numbers are the Hidden extras review page's).
// 34 Stomp, stomp, clap; 37 Poke the hiker; 38 Dropped snack; 39 Summit selfie; 42 Poke anything (a deer bolts, a
// chipmunk drops an acorn, a tree drops a pine cone, the sky rains for a second). The picture tells this file where
// things are as it draws them (mark); a tap on the picture (js/screens/hike.js) finds what's under the finger.
// Times, sizes and counts are Claude's unless a line says the owner's.
var HikeSecrets5 = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff";
  function now() { return performance.now(); }

  // ---- where things are on the canvas this frame (canvas pixels) ----
  /** @type {{ kind: string, i: number, x: number, y: number, r: number, ft: number }[]} */ var spots = [];
  function clear() { spots = []; }
  /** something tappable at x, y (radius r) in g's current drawing frame @param {CanvasRenderingContext2D} g @param {string} kind @param {number} i @param {number} x @param {number} y @param {number} r @param {number} [ft] */
  function mark(g, kind, i, x, y, r, ft) {
    var m = g.getTransform(), p = m.transformPoint(new DOMPoint(x, y));
    spots.push({ kind: kind, i: i, x: p.x, y: p.y, r: Math.max(r * Math.hypot(m.a, m.b), 22 * (window.devicePixelRatio || 1)), ft: ft || 0 });
  }

  // ---- what each tap does ----
  var pokes = 0, pokeAt = -1e9, annoyedAt = -1e9, waveAt = -1e9, selfieAt = -1e9, summitTapAt = -1e9;
  /** @type {Record<string, number>} */ var hits = {};
  /** @type {Record<number, number>} */ var bolted = {};
  /** @type {Record<number, number>} */ var cones = {};
  /** @type {Record<number, boolean>} */ var acorns = {};
  /** @type {{ route: string, ft: number }[]} */ var snacks = [];
  /** @type {{ x: number, y: number, at: number } | null} */ var cloud = null;
  /** A tap on the picture at canvas pixel x, y. Returns true if it hit something. @param {number} x @param {number} y @param {string} route */
  function poke(x, y, route) {
    var hit = spots.filter(function (s) { return Math.hypot(s.x - x, s.y - y) <= s.r; }).sort(function (a, b) { return a.r - b.r; })[0], t = now();
    if (!hit) { // empty sky: a little cloud rains for a second
      var me = spots.filter(function (s) { return s.kind === "hiker"; })[0];
      if (me && y < me.y - 60 * (window.devicePixelRatio || 1)) { cloud = { x: x, y: y, at: t }; return true; }
      return false;
    }
    if (hit.kind === "hiker") { // 37: a wave; 10 pokes close together and they're annoyed
      pokes = t - pokeAt < 4000 ? pokes + 1 : 1; pokeAt = t;
      if (pokes >= 10) { annoyedAt = t; pokes = 0; } else waveAt = t;
    } else if (hit.kind === "passer") { // 38: 3 taps and they drop a trail snack on the trail
      var key = route + ":" + hit.i; hits[key] = (hits[key] || 0) + 1;
      if (hits[key] === 3) snacks.push({ route: route, ft: hit.ft });
    } else if (hit.kind === "summit") { // 39: a double tap = a summit selfie
      if (t - summitTapAt < 450) selfieAt = t;
      summitTapAt = t;
    } else if (hit.kind === "deer") bolted[hit.i] = t; // 42
    else if (hit.kind === "chipmunk") acorns[hit.i] = true;
    else if (hit.kind === "tree") { if (!cones[hit.i]) cones[hit.i] = t; }
    return true;
  }
  /** something going that needs the picture redrawn */
  function busy() { var t = now(); return t - waveAt < 1200 || t - annoyedAt < 2600 || t - selfieAt < 1600 || (!!cloud && t - cloud.at < 1300) || Object.keys(bolted).some(function (k) { return t - bolted[+k] < 1600; }) || Object.keys(cones).some(function (k) { return t - cones[+k] < 700; }) || singing(); }

  // 37 the hiker: { arm: a wave for the hiker's arm, or none; words over the head }
  function hiker() {
    var t = now();
    if (t - selfieAt < 1600) return { wave: 0.35, words: "" }; // arm up, holding the phone out
    if (t - annoyedAt < 2600) return { wave: -1, words: "Hey!" };
    if (t - waveAt < 1200) return { wave: (t - waveAt) / 1000, words: "" };
    return { wave: -1, words: "" };
  }
  /** the selfie's phone and flash (hiker frame) and words (hiker's head at 0, -60) @param {CanvasRenderingContext2D} g @param {number} w @param {number} h */
  function hikerOver(g, w, h) {
    var t = now(), s = (t - selfieAt) / 1600, hk = hiker();
    if (hk.words) { g.save(); g.font = "700 14px Roboto, sans-serif"; g.textAlign = "center"; g.lineWidth = 4; g.strokeStyle = PAPER; g.strokeText(hk.words, 0, -88); g.fillStyle = INK; g.fillText(hk.words, 0, -88); g.restore(); }
    if (s >= 0 && s < 1) {
      g.save(); g.fillStyle = INK; g.fillRect(22, -96, 5, 9); g.restore(); // the phone, held up
      if (s > 0.35 && s < 0.6) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 - (s - 0.35) / 0.25; g.fillStyle = PAPER; g.fillRect(0, 0, w * 4, h * 4); g.restore(); } // the flash
    }
  }
  // 42 a deer bolts: how far it has run (ft-ish units the caller scales), or -1 when gone for good
  /** @param {number} i */
  function bolt(i) { var t0 = bolted[i]; if (t0 === undefined) return 0; var t = (now() - t0) / 1000; return t > 1.5 ? -1 : t * t * 120; }
  /** @param {number} i */
  function acorn(i) { return !!acorns[i]; }
  /** the acorn beside the chipmunk (chipmunk at 0, 0, scale k) @param {CanvasRenderingContext2D} g @param {number} k */
  function drawAcorn(g, k) {
    g.save(); g.fillStyle = "#8a5a2b"; g.strokeStyle = INK; g.lineWidth = 0.8;
    g.beginPath(); g.ellipse(-7 * k, -1.4 * k, 1.2 * k, 1.5 * k, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = "#5b3a1c"; g.beginPath(); g.ellipse(-7 * k, -2.8 * k, 1.4 * k, 0.6 * k, 0, 0, Math.PI * 2); g.fill(); g.restore();
  }
  /** a pine cone falling from tree i and lying at its foot @param {CanvasRenderingContext2D} g @param {number} i @param {[number, number]} foot @param {number} tall */
  function cone(g, i, foot, tall) {
    var t0 = cones[i]; if (t0 === undefined) return;
    var f = Math.min(1, (now() - t0) / 600), x = foot[0] + 7, y = foot[1] - tall * 0.55 * (1 - f * f);
    g.save(); g.translate(x, y - 2); g.rotate(f * 3); g.fillStyle = "#8a5a2b"; g.strokeStyle = INK; g.lineWidth = 0.8;
    g.beginPath(); g.ellipse(0, 0, 1.8, 3, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
  }
  /** the little rain cloud (in canvas pixels) @param {CanvasRenderingContext2D} g */
  function drawCloud(g) {
    if (!cloud) return;
    var t = (now() - cloud.at) / 1300; if (t > 1) { cloud = null; return; }
    var d = window.devicePixelRatio || 1, x = cloud.x, y = cloud.y;
    g.save(); g.setTransform(d, 0, 0, d, 0, 0); x /= d; y /= d; g.globalAlpha = t > 0.8 ? (1 - t) / 0.2 : 1;
    g.fillStyle = "#cfd4da"; g.strokeStyle = INK; g.lineWidth = 1.2;
    g.beginPath(); g.arc(x - 9, y, 7, Math.PI * 0.5, Math.PI * 1.5); g.arc(x, y - 5, 9, Math.PI, 0); g.arc(x + 10, y, 7, Math.PI * 1.5, Math.PI * 0.5); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = "#3A9FD8"; g.lineWidth = 1.2;
    for (var i = 0; i < 6; i++) { var yy = y + 10 + ((now() / 4 + i * 11) % 30); g.beginPath(); g.moveTo(x - 10 + i * 4, yy); g.lineTo(x - 11 + i * 4, yy + 5); g.stroke(); }
    g.restore();
  }
  // 38 the dropped snacks: drawn on the trail, eaten as you walk over them (+10 steps each)
  /** @param {CanvasRenderingContext2D} g @param {(ft: number) => [number, number]} xy @param {string} route */
  function drawSnacks(g, xy, route) {
    snacks.forEach(function (s) { if (s.route !== route) return; var p = xy(s.ft);
      g.save(); g.translate(p[0], p[1] - 3); g.fillStyle = "#F8BA0F"; g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.rect(-5, -3, 10, 5); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-5, -0.5); g.lineTo(-7, -2); g.moveTo(5, -0.5); g.lineTo(7, -2); g.stroke(); g.restore(); }); // a wrapped bar
  }
  var SNACK_STEPS = 10;
  /** you're at ft now (were at from): steps for each snack you walked over (it's eaten) @param {string} route @param {number} from @param {number} ft */
  function eat(route, from, ft) {
    var n = 0;
    snacks = snacks.filter(function (s) { var hit = s.route === route && s.ft > from - 1 && s.ft <= ft + 2; if (hit) n += SNACK_STEPS; return !hit; });
    return n;
  }

  // ---- 34 Stomp, stomp, clap: tap that rhythm 3 times in a row (beat, beat, beat, rest) and your hiker sings, music
  // notes rising, while everyone on screen stomps along. Words, if any, only from the private sheet (SimLines "song"). ----
  /** @type {number[]} */ var taps = [];
  var singAt = -1e9, SING_MS = 8000;
  /** a Left or Right tap; true when it finishes the rhythm */
  function beat() {
    var t = now(); taps.push(t); if (taps.length > 9) taps.shift();
    if (taps.length < 9 || singing()) return false;
    var d = taps.slice(1).map(function (x, i) { return x - taps[i]; }), want = [1, 1, 2, 1, 1, 2, 1, 1];
    var a = (d[0] + d[1] + d[3] + d[4] + d[6] + d[7]) / 6;
    if (a < 200 || a > 900) return false;
    var ok = d.every(function (x, i) { return Math.abs(x - want[i] * a) <= 0.3 * a; });
    if (ok) { singAt = t; taps = []; }
    return ok;
  }
  function singing() { return now() - singAt < SING_MS; }
  /** everyone else stomping along: how far up (px) for one of them @param {number} i */
  function stomp(i) { return singing() ? Math.max(0, Math.sin(now() / 160 + (i % 2) * 0.2)) * 4 : 0; }
  /** music notes rising off you (hiker frame) @param {CanvasRenderingContext2D} g */
  function notes(g) {
    if (!singing()) return;
    var t = now() / 1000;
    g.save(); g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 1.2;
    for (var i = 0; i < 3; i++) { var f = (t / 1.6 + i / 3) % 1, x = 14 + f * 22 + Math.sin(t * 3 + i) * 3, y = -70 - f * 40;
      g.globalAlpha = 1 - f; g.beginPath(); g.ellipse(x, y, 2.6, 1.9, -0.4, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(x + 2.3, y); g.lineTo(x + 2.3, y - 9); g.lineTo(x + 6, y - 7); g.stroke(); }
    g.restore();
  }

  /** where the first thing of a kind is on the canvas (tests) @param {string} kind */
  function find(kind) { return spots.filter(function (s) { return s.kind === kind; })[0] || null; }
  return { clear: clear, mark: mark, poke: poke, find: find, busy: busy, hiker: hiker, hikerOver: hikerOver, bolt: bolt, acorn: acorn, drawAcorn: drawAcorn, cone: cone,
    drawCloud: drawCloud, drawSnacks: drawSnacks, eat: eat, beat: beat, singing: singing, stomp: stomp, notes: notes };
})();
