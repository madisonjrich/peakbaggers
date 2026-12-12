// @ts-check
// HIKING SIMULATOR: SEA CREATURES (owner, Dec 12 2026: "Add snorkel and fins to the accessories, turn animals to sea
// creatures while its being worn"). Same spots as the land animals (js/hikeart.js): a deer becomes a fish, a chipmunk a
// crab, the birds a jellyfish, the moose an octopus and the bear a shark. Black line drawings around (0, 0) = the
// ground, k = size. Which becomes which is Claude's call.
var HikeSea = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff";
  /** @param {CanvasRenderingContext2D} g @param {number} k */
  function fish(g, k) { // a small school of three, swimming above the trail
    [[0, -26, 1], [12, -34, 0.8], [-10, -38, 0.7]].forEach(function (f) {
      var x = f[0] * k, y = f[1] * k, s = f[2] * k;
      g.beginPath(); g.ellipse(x, y, 7 * s, 3.5 * s, 0, 0, Math.PI * 2);
      g.moveTo(x - 7 * s, y); g.lineTo(x - 12 * s, y - 4 * s); g.lineTo(x - 12 * s, y + 4 * s); g.closePath(); g.stroke(); // tail
      g.beginPath(); g.arc(x + 4 * s, y - 1 * s, 0.9 * s, 0, Math.PI * 2); g.fill(); // eye
    });
  }
  /** @param {CanvasRenderingContext2D} g @param {number} k */
  function crab(g, k) {
    g.beginPath(); g.ellipse(0, -5 * k, 7 * k, 3.5 * k, 0, Math.PI, 0); g.closePath(); g.stroke(); // shell
    g.beginPath();
    for (var i = -1; i <= 1; i += 2) for (var j = 0; j < 3; j++) { g.moveTo(i * (3 + j * 2) * k, -5 * k); g.lineTo(i * (6 + j * 2) * k, -2 * k); g.lineTo(i * (7 + j * 2) * k, 0); } // legs
    g.moveTo(-5 * k, -7 * k); g.lineTo(-9 * k, -12 * k); g.moveTo(5 * k, -7 * k); g.lineTo(9 * k, -12 * k); // arms
    g.moveTo(-2 * k, -8 * k); g.lineTo(-2 * k, -11 * k); g.moveTo(2 * k, -8 * k); g.lineTo(2 * k, -11 * k); // eye stalks
    g.stroke();
    [-9, 9].forEach(function (x) { g.beginPath(); g.arc(x * k, -14 * k, 2.5 * k, 0.3, Math.PI * 2 - 0.3); g.stroke(); }); // claws, open
  }
  /** @param {CanvasRenderingContext2D} g @param {number} k */
  function jelly(g, k) { // a jellyfish floating high up
    var y = -40 * k;
    g.fillStyle = PAPER; g.beginPath(); g.arc(0, y, 8 * k, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = INK;
    g.beginPath();
    for (var i = -6; i <= 6; i += 3) { g.moveTo(i * k, y); g.quadraticCurveTo((i + 3) * k, y + 7 * k, i * k, y + 13 * k); g.quadraticCurveTo((i - 3) * k, y + 18 * k, i * k, y + 22 * k); }
    g.stroke();
  }
  /** @param {CanvasRenderingContext2D} g @param {number} k */
  function octopus(g, k) {
    g.fillStyle = PAPER; g.beginPath(); g.ellipse(0, -22 * k, 9 * k, 11 * k, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = INK; // head
    g.beginPath(); g.arc(-3 * k, -21 * k, 1.2 * k, 0, Math.PI * 2); g.arc(3 * k, -21 * k, 1.2 * k, 0, Math.PI * 2); g.fill(); // eyes
    g.beginPath();
    for (var i = 0; i < 6; i++) { var x = (-7.5 + i * 3) * k, out = (i - 2.5) * 3 * k; g.moveTo(x, -13 * k); g.bezierCurveTo(x, -6 * k, x + out, -6 * k, x + out * 1.2, 0); g.quadraticCurveTo(x + out * 1.5, 2 * k, x + out * 1.6, -2 * k); } // eight arms (six show)
    g.stroke();
  }
  /** @param {CanvasRenderingContext2D} g @param {number} k */
  function shark(g, k) {
    var y = -20 * k;
    g.fillStyle = PAPER; g.beginPath();
    g.moveTo(20 * k, y); g.quadraticCurveTo(8 * k, y - 8 * k, -12 * k, y - 2 * k); g.lineTo(-22 * k, y - 10 * k); g.lineTo(-19 * k, y); // back, tail top
    g.lineTo(-22 * k, y + 7 * k); g.lineTo(-12 * k, y + 2 * k); g.quadraticCurveTo(8 * k, y + 7 * k, 20 * k, y); g.closePath(); g.fill(); g.stroke(); // tail bottom, belly
    g.beginPath(); g.moveTo(0, y - 5 * k); g.lineTo(-4 * k, y - 15 * k); g.lineTo(-7 * k, y - 3.5 * k); // dorsal fin
    g.moveTo(4 * k, y + 4 * k); g.lineTo(-1 * k, y + 10 * k); g.lineTo(-2 * k, y + 4 * k); // side fin
    for (var i = 0; i < 3; i++) { g.moveTo((7 - i * 2) * k, y - 2 * k); g.lineTo((7 - i * 2) * k, y + 2 * k); } // gills
    g.moveTo(17 * k, y + 2 * k); g.lineTo(11 * k, y + 3 * k); // mouth
    g.stroke();
    g.beginPath(); g.arc(14 * k, y - 2 * k, 1 * k, 0, Math.PI * 2); g.fill(); // eye
  }
  /** Bubbles rising from each creature. @param {CanvasRenderingContext2D} g @param {number} k @param {number} i */
  function bubbles(g, k, i) {
    g.save(); g.lineWidth = 1;
    for (var b = 0; b < 3; b++) { g.beginPath(); g.arc((6 + b * 3 + (i % 3)) * k, -(44 + b * 7) * k, (1.2 + b * 0.5) * k, 0, Math.PI * 2); g.stroke(); }
    g.restore();
  }
  /** kind 0..4 = the land animal it stands in for; i = its stretch (for the bubbles)
   * @param {CanvasRenderingContext2D} g @param {number} k @param {number} kind @param {number} i */
  function draw(g, k, kind, i) {
    [fish, crab, jelly, octopus, shark][kind](g, k);
    bubbles(g, k, i);
  }
  return { draw: draw };
})();
