// @ts-check
// HIKING SIMULATOR SCENERY (owner, Dec 11 2026): sparse rocks, a few animals, flags on the summits you've reached,
// and the summit party (the hiker jumps with arms up while black and white confetti falls). Black line drawings only,
// to match the Line Rider look. js/hikedraw.js calls these; each thing sits at the same spot every time.
var HikeArt = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff";
  var PARTY_S = 2.2; // how long the summit party lasts (seconds)
  /** feet along the trail -> screen point @typedef {(ft: number) => [number, number]} XY */

  // Same made-up number every time for the same spot.
  /** @param {number} n */
  function noise(n) { var x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }
  /** @param {CanvasRenderingContext2D} g @param {number} w */
  function pen(g, w) { g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; }

  // Rocks: about one in five 80 ft stretches has a small boulder sitting on the trail's edge.
  /** @param {CanvasRenderingContext2D} g @param {XY} xy @param {number} px @param {number} a @param {number} b @param {number} end */
  function rocks(g, xy, px, a, b, end) {
    pen(g, 1.5);
    for (var i = Math.floor(a / 80); i <= b / 80; i++) {
      var at = i * 80 + noise(i + 0.11) * 50;
      if (noise(i + 0.5) > 0.2 || at < 0 || at > end) continue;
      var p = xy(at), s = (7 + noise(i + 0.9) * 9) * px;
      g.beginPath(); g.moveTo(p[0] - s, p[1]); g.lineTo(p[0] - s * 0.8, p[1] - s * 0.6); g.lineTo(p[0] - s * 0.1, p[1] - s * 0.9);
      g.lineTo(p[0] + s * 0.7, p[1] - s * 0.55); g.lineTo(p[0] + s, p[1]); g.fillStyle = PAPER; g.fill(); g.stroke();
    }
  }

  // Animals: about one in three 700 ft stretches has one: a deer, a chipmunk or two birds overhead.
  /** @param {CanvasRenderingContext2D} g @param {XY} xy @param {number} px @param {number} a @param {number} b @param {number} end */
  function animals(g, xy, px, a, b, end) {
    for (var i = Math.floor(a / 700); i <= b / 700; i++) {
      var at = i * 700 + 100 + noise(i + 0.23) * 500;
      if (noise(i + 0.61) > 0.33 || at < 0 || at > end) continue;
      var p = xy(at), kind = Math.floor(noise(i + 0.37) * 3), k = px * 1.5;
      g.save(); g.translate(p[0], p[1]); pen(g, 1.6);
      if (kind === 0) deer(g, k); else if (kind === 1) chipmunk(g, k); else birds(g, k);
      g.restore();
    }
  }
  /** @param {CanvasRenderingContext2D} g @param {number} k scale (px per ft-ish) */
  function deer(g, k) {
    g.beginPath();
    g.ellipse(0, -14 * k, 9 * k, 4 * k, 0, 0, Math.PI * 2); // body
    g.moveTo(-6 * k, -11 * k); g.lineTo(-7 * k, 0); g.moveTo(-3 * k, -11 * k); g.lineTo(-2 * k, 0); // back legs
    g.moveTo(4 * k, -11 * k); g.lineTo(4 * k, 0); g.moveTo(7 * k, -11 * k); g.lineTo(8 * k, 0); // front legs
    g.moveTo(8 * k, -16 * k); g.lineTo(11 * k, -23 * k); // neck
    g.moveTo(11 * k, -23 * k); g.lineTo(15 * k, -21 * k); // head
    g.moveTo(10 * k, -24 * k); g.lineTo(9 * k, -27 * k); g.moveTo(11.5 * k, -24 * k); g.lineTo(12 * k, -27 * k); // ears
    g.moveTo(-9 * k, -15 * k); g.lineTo(-11 * k, -17 * k); // tail
    g.stroke();
  }
  /** @param {CanvasRenderingContext2D} g @param {number} k */
  function chipmunk(g, k) {
    g.beginPath(); g.ellipse(0, -2.5 * k, 3.5 * k, 2.2 * k, 0, 0, Math.PI * 2); g.fill(); // body
    g.beginPath(); g.arc(3.8 * k, -4 * k, 1.6 * k, 0, Math.PI * 2); g.fill(); // head
    g.beginPath(); g.moveTo(-3.2 * k, -3 * k); g.quadraticCurveTo(-7 * k, -5 * k, -5 * k, -9 * k); g.stroke(); // tail up
  }
  /** @param {CanvasRenderingContext2D} g @param {number} k */
  function birds(g, k) {
    [[0, -70], [9, -76]].forEach(function (b) {
      var x = b[0] * k, y = b[1] * k;
      g.beginPath(); g.moveTo(x - 4 * k, y - 2 * k); g.quadraticCurveTo(x - 2 * k, y - 3 * k, x, y); g.quadraticCurveTo(x + 2 * k, y - 3 * k, x + 4 * k, y - 2 * k); g.stroke();
    });
  }

  // A small flag on every summit already reached. rise 0..1 = how far up the newest one is (it goes up in the party).
  /** @param {CanvasRenderingContext2D} g @param {XY} xy @param {{ mi: number }[]} peaks @param {number} mi @param {number} rise */
  function flags(g, xy, peaks, mi, rise) {
    pen(g, 1.5);
    var got = peaks.filter(function (p) { return p.mi <= mi + 1e-9; });
    got.forEach(function (p, i) {
      var q = xy(p.mi * 5280), tall = 34 * (i === got.length - 1 ? rise : 1);
      if (tall <= 1) return;
      g.beginPath(); g.moveTo(q[0] + 12, q[1]); g.lineTo(q[0] + 12, q[1] - tall); g.stroke();
      g.beginPath(); g.moveTo(q[0] + 12, q[1] - tall); g.lineTo(q[0] + 26, q[1] - tall + 5); g.lineTo(q[0] + 12, q[1] - tall + 10); g.closePath(); g.fill();
    });
  }

  // The summit party, t seconds in: confetti falling over the whole picture, some black, some outlined.
  /** @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {number} t */
  function confetti(g, w, h, t) {
    pen(g, 1.2);
    for (var i = 0; i < 46; i++) {
      var x = noise(i) * w + Math.sin(t * 3 + i) * 10, y = -10 + t * (h * 0.45 + noise(i + 0.4) * h * 0.5) - noise(i + 0.8) * 60;
      g.save(); g.translate(x, y); g.rotate(t * 6 * (noise(i + 0.2) - 0.5) + i);
      if (i % 2) g.fillRect(-3, -1.5, 6, 3); else g.strokeRect(-3, -1.5, 6, 3);
      g.restore();
    }
  }
  /** Jump height (px) of the hiker t seconds into the party: three hops, smaller each time. @param {number} t */
  function hop(t) { return t >= PARTY_S ? 0 : Math.abs(Math.sin(t / PARTY_S * Math.PI * 3)) * 16 * (1 - t / PARTY_S); }

  return { rocks: rocks, animals: animals, flags: flags, confetti: confetti, hop: hop, PARTY_S: PARTY_S };
})();
