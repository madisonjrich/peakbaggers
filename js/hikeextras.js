// @ts-check
// HIKING SIMULATOR: EXTRA DRAWINGS for the side view (js/hikedraw.js), kept here so that file stays small:
// Bunny hop ears, the expedition sled, and the rides (Moose friend, Friendly stranger's piggyback, Helicopter).
// All drawn in the hiker's own frame: (0, 0) = where the boots touch the trail, the neck about 46 above.
var HikeExtras = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff";
  /** smooth 0..1 @param {number} x */
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  // Bunny hop ears (owner, Dec 12 2026: "bunny ears that flop"): two long white ears on top of the head, flopping
  // forward on one step and back on the next.
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} top @param {number} step */
  function ears(g, x, top, step) {
    var flop = step % 2 ? 0.55 : -0.35;
    g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 1.6;
    [[-2, -0.15], [3, 0.2]].forEach(function (e) {
      g.save(); g.translate(x + e[0], top + 1); g.rotate(e[1] + flop * (e[0] < 0 ? 0.7 : 1));
      g.beginPath(); g.ellipse(0, -11, 3.5, 11, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(0, -4); g.lineTo(0, -17); g.stroke(); // inner line
      g.restore();
    });
  }

  // Expedition sled (owner, Dec 12 2026; "needs to be bigger" the same night): a long low sled with a turned-up
  // front, piled with a duffel, on the trail behind the hiker, pulled by a rope from a hip belt.
  /** @param {CanvasRenderingContext2D} g @param {string} col */
  function sled(g, col) {
    g.strokeStyle = INK; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-3, -22); g.lineTo(3, -22); g.stroke(); // hip belt
    g.lineWidth = 1.2; g.beginPath(); g.moveTo(-2, -21); g.lineTo(-30, -9); g.stroke(); // the rope
    g.lineWidth = 2; g.fillStyle = col;
    g.beginPath(); g.moveTo(-82, -1); g.lineTo(-36, -1); g.quadraticCurveTo(-28, -1, -29, -12); g.lineTo(-34, -17); g.lineTo(-82, -17); g.closePath(); g.fill(); g.stroke(); // the tub
    g.beginPath(); g.moveTo(-82, -9); g.lineTo(-33, -9); g.stroke(); // rim line
    g.fillStyle = PAPER; g.beginPath(); g.roundRect(-76, -29, 34, 12, 4); g.fill(); g.stroke(); // duffel on top
    g.beginPath(); g.moveTo(-64, -29); g.lineTo(-64, -17); g.moveTo(-52, -29); g.lineTo(-52, -17); g.stroke(); // straps
  }

  // Under you while you're carried: the Moose friend, or the Friendly stranger (a plain stick hiker, drawn by
  // person()). Returns where you sit, as [x, y] to move to before drawing your hiker.
  /** @param {CanvasRenderingContext2D} g @param {string} kind "moose" | "stranger" @param {number} step @param {(g: CanvasRenderingContext2D) => void} person @returns {[number, number]} */
  function under(g, kind, step, person) {
    if (kind === "moose") {
      g.save(); g.strokeStyle = INK; g.lineWidth = 2.4; g.lineCap = "round"; g.lineJoin = "round";
      g.translate(4, 0); HikeArt.zoo[3](g, 2.2); g.restore();
      return [-2, -36];
    }
    person(g); // the stranger, walking; you ride piggyback, sitting on their pack
    void step;
    return [-9, -30];
  }

  // Helicopter: how far up you're lifted, 0..1 through the flight (up, across, back down at the next summit).
  /** @param {number} f */
  function heliLift(f) { return 45 * (f < 0.2 ? ease(f / 0.2) : f > 0.8 ? ease((1 - f) / 0.2) : 1); }
  // The helicopter over you, with you hanging from its rope by both hands. ms = a clock, for the spinning rotor.
  /** @param {CanvasRenderingContext2D} g @param {number} ms */
  function heli(g, ms) {
    var y = -106, spin = Math.abs(Math.cos(ms / 40));
    g.save(); g.strokeStyle = INK; g.fillStyle = PAPER; g.lineWidth = 2; g.lineCap = "round"; g.lineJoin = "round";
    g.lineWidth = 1.2; g.beginPath(); g.moveTo(1, y + 12); g.lineTo(1, -62); g.stroke(); g.lineWidth = 2; // the rope, down to your hands
    g.beginPath(); g.moveTo(-14, y + 4); g.lineTo(-52, y - 2); g.stroke(); // tail boom
    g.beginPath(); g.moveTo(-52, y - 9); g.lineTo(-52, y + 5); g.stroke(); // tail rotor
    g.beginPath(); g.ellipse(0, y, 18, 11, 0, 0, Math.PI * 2); g.fill(); g.stroke(); // body
    g.fillStyle = "#3A9FD8"; g.beginPath(); g.ellipse(9, y - 2, 7, 6, 0, -Math.PI / 2, Math.PI / 2); g.fill(); g.stroke(); // window
    g.beginPath(); g.moveTo(-12, y + 16); g.lineTo(14, y + 16); g.moveTo(-6, y + 10); g.lineTo(-6, y + 16); g.moveTo(6, y + 10); g.lineTo(6, y + 16); g.stroke(); // skids
    g.beginPath(); g.moveTo(0, y - 11); g.lineTo(0, y - 15); g.moveTo(-44 * spin, y - 15); g.lineTo(44 * spin, y - 15); g.stroke(); // main rotor, spinning
    g.restore();
  }

  return { ears: ears, sled: sled, under: under, heliLift: heliLift, heli: heli };
})();
