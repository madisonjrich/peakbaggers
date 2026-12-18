// @ts-check
// HIKING SIMULATOR: THE HELICOPTER (owner, Dec 12 2026: "should go higher in the sky so you can see more of the
// mountain, this is the big reward so make animation longer and more elaborate"). S seconds (10 until Dec 17 2026, then 5, 10 again since Dec 18 2026 as a flying ride
// like every Peak Power-up, owner), f = 0..1 through it:
//   fly in from the left, hover, lower the rope, lift you (the rotor wash blowing the ground), climb high while the
//   view zooms far out, cruise to the next summit swinging on the rope, come down, let go, fly off to the right.
// Drawn in the hiker's own frame (0, 0 = the boots on the ground), by js/hikedraw.js. Timings and heights are Claude's.
var HikeHeli = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", S = HikeItems.FLY_S, /* a flying ride (owner, Dec 18 2026) */ HIGH = 230, HOVER = -106;
  /** smooth 0..1 @param {number} x */
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  /** 0..1 across the part of the flight from a to b @param {number} f @param {number} a @param {number} b */
  function part(f, a, b) { return ease((f - a) / (b - a)); }

  /** how far up you are (px, before the zoom) @param {number} f */
  function lift(f) { return 45 * part(f, 0.18, 0.26) + (HIGH - 45) * (part(f, 0.24, 0.38) - part(f, 0.7, 0.84)) - 45 * part(f, 0.82, 0.88); }
  /** how far the view has zoomed out, 0..1 (1 = almost the whole mountain shows; owner, Dec 12 2026: "should go up
   * high enough to see almost the whole mountain profile"; js/hikedraw.js works out the zoom) @param {number} f */
  function far(f) { return part(f, 0.2, 0.38) - part(f, 0.7, 0.86); }
  /** how far along the trail you've been flown, 0..1 @param {number} f */
  function go(f) { return part(f, 0.36, 0.74); }
  /** you're hanging on (arms up on the rope) @param {number} f */
  function holding(f) { return f > 0.15 && f < 0.88; }
  /** swing on the rope while flying (radians) @param {number} f @param {number} ms */
  function swing(f, ms) { return (part(f, 0.26, 0.36) - part(f, 0.72, 0.82)) * Math.sin(ms / 380) * 0.22; }

  // Where the helicopter is, from where you are: flies in from the top left, flies off to the top right.
  /** @param {number} f @returns {[number, number]} */
  function at(f) {
    if (f < 0.12) { var a = 1 - ease(f / 0.12); return [-300 * a, HOVER - 120 * a]; }
    if (f > 0.9) { var b = ease((f - 0.9) / 0.1); return [340 * b, HOVER - 160 * b]; }
    return [0, HOVER + Math.sin(f * 40) * 2]; // a little bob while it hovers and cruises
  }
  /** how much rope is out, 0..1 @param {number} f */
  function rope(f) { return part(f, 0.1, 0.16) - part(f, 0.86, 0.9); }

  // Everything: rotor wash on the ground (only near it), the helicopter, the rope. lifted = your lift (px) so the
  // ground can be found again; ms = a clock for the rotor.
  /** @param {CanvasRenderingContext2D} g @param {number} f @param {number} ms */
  function draw(g, f, ms) {
    var up = lift(f), p = at(f), x = p[0], y = p[1], spin = Math.abs(Math.cos(ms / 40));
    g.save(); g.strokeStyle = INK; g.fillStyle = PAPER; g.lineCap = "round"; g.lineJoin = "round";
    if (up < 60 && f > 0.08 && f < 0.92) { // rotor wash: curls of wind blowing out along the ground
      g.lineWidth = 1.2; g.beginPath();
      for (var i = 0; i < 6; i++) {
        var d = 14 + ((ms / 12 + i * 17) % 50), side = i % 2 ? 1 : -1, gy = up - 2;
        g.moveTo(side * d, gy); g.quadraticCurveTo(side * (d + 6), gy - 7, side * (d + 12), gy - 3);
      }
      g.stroke();
    }
    var out = rope(f), hand = -62; // your hands, held up
    if (out > 0) { // the rope: from the helicopter's belly down to your hands
      var top = y + 12, bottom = holding(f) ? hand : top + (hand - top) * out;
      g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 1, top); g.lineTo(holding(f) ? 1 : x + 1, bottom); g.stroke();
      if (!holding(f)) { g.beginPath(); g.moveTo(x - 3, bottom); g.lineTo(x + 5, bottom); g.stroke(); } // a handle at the end
    }
    g.translate(x, y); g.rotate(f < 0.12 ? 0.12 : f > 0.9 ? -0.15 : f > 0.36 && f < 0.74 ? 0.08 : 0); // nose down while flying
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(-14, 4); g.lineTo(-56, -3); g.stroke(); // tail boom
    g.beginPath(); g.arc(-57, -3, 7 * spin + 1, 0, Math.PI * 2); g.stroke(); // tail rotor, spinning
    g.beginPath(); g.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2); g.fill(); g.stroke(); // body
    g.fillStyle = "#3A9FD8"; g.beginPath(); g.ellipse(10, -2, 8, 7, 0, -Math.PI / 2, Math.PI / 2); g.fill(); g.stroke(); // window
    g.fillStyle = "#F8BA0F"; g.beginPath(); g.moveTo(-14, 3); g.lineTo(6, 3); g.lineTo(6, 7); g.lineTo(-13, 7); g.closePath(); g.fill(); // a yellow stripe
    g.beginPath(); g.moveTo(-12, 17); g.lineTo(15, 17); g.moveTo(-6, 11); g.lineTo(-6, 17); g.moveTo(6, 11); g.lineTo(6, 17); g.stroke(); // skids
    g.beginPath(); g.moveTo(0, -12); g.lineTo(0, -16); g.moveTo(-50 * spin, -16); g.lineTo(50 * spin, -16); g.stroke(); // main rotor, spinning
    g.restore();
  }

  return { S: S, lift: lift, far: far, go: go, holding: holding, swing: swing, draw: draw };
})();
