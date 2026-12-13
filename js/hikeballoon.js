// @ts-check
// HIKING SIMULATOR: THE BALLOON PACK (owner, Dec 12 2026: "Add a backpack with balloons that just makes you float away
// while the mountain zooms out until a bird pops in and you land back down dragging the popped balloons").
// On your first step of a hike with the balloon pack, the balloons lift you off the trail while the view zooms out;
// a bird flies in and pops them; you drift back down to the same spot (no steps gained or lost) and drag the popped
// balloons for the rest of that hike. A new hike comes with new balloons. Timings and the "first step" trigger are
// Claude's calls. Drawn by js/hikedraw.js; the game (js/screens/hike.js) runs the clock.
var HikeBalloon = (function () {
  "use strict";
  var INK = "#000000";
  var COLS = ["#D21219", "#F8BA0F", "#3A9FD8"]; // ADK logo red, yellow, blue
  var UP = 2.5, POP = 3.1, DOWN = 3.7, FLOAT_S = 6; // seconds: rising + zooming out, the pop, coming back down, landed
  var HIGH = 200; // how high you float, in the hiker's own units (about 4 hikers tall)

  /** smooth 0..1 @param {number} x */
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  /** how far up, at t seconds into the float @param {number} t */
  function rise(t) { return t < DOWN ? HIGH * ease(t / UP) : HIGH * (1 - ease((t - DOWN) / (FLOAT_S - 0.3 - DOWN))); }
  /** the view's zoom (1 = normal), out to 0.3 while you're up high @param {number} t */
  function zoom(t) { return 1 - 0.7 * ease(t < DOWN ? t / (UP * 0.6) : 1 - (t - DOWN) / (FLOAT_S - 0.3 - DOWN) * 1.5); } // zooms out ahead of the rise, so you stay in view
  /** @param {number} t */
  function popped(t) { return t >= POP; }

  // The balloons, tied to the top of the pack (x, y in the hiker's frame). Before the pop: three round balloons on
  // strings. After: limp scraps; hanging under you while you're in the air, then dragged along the trail behind.
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y @param {"up" | "air" | "drag"} state */
  function balloons(g, x, y, state) {
    g.strokeStyle = INK; g.lineCap = "round"; g.lineJoin = "round";
    var spots = state === "up" ? [[-20, -74], [-2, -88], [-38, -84]] : state === "air" ? [[-14, 26], [-8, 30], [-20, 30]] : [[-40, 0], [-50, 0], [-60, 0]];
    spots.forEach(function (sp, i) {
      var bx = x + sp[0], by = state === "drag" ? -2 : y + sp[1];
      g.lineWidth = 1; g.beginPath(); g.moveTo(x - 10, y + 2);
      g.quadraticCurveTo((x - 10 + bx) / 2 - (state === "up" ? 4 : 0), (y + by) / 2 + (state === "drag" ? 10 : 0), bx, by + (state === "up" ? 14 : 0)); g.stroke();
      g.fillStyle = COLS[i]; g.lineWidth = 1.5; g.beginPath();
      if (state === "up") { g.ellipse(bx, by, 11, 14, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.beginPath(); g.moveTo(bx - 2.5, by + 14); g.lineTo(bx + 2.5, by + 14); g.lineTo(bx, by + 17); g.closePath(); g.fill(); g.stroke(); } // bigger (owner, Dec 12 2026)
      else { g.moveTo(bx - 3, by - 2); g.lineTo(bx + 1, by - 4); g.lineTo(bx + 4, by - 1); g.lineTo(bx + 1, by + 2); g.lineTo(bx - 2, by + 1); g.closePath(); g.fill(); g.stroke(); } // a popped scrap
    });
  }

  // The bird: flies in from the right to the balloons, pops them (a little burst), and flies off up and away.
  // Drawn in the hiker's frame, the balloons being about (-16, -112) above the boots.
  /** @param {CanvasRenderingContext2D} g @param {number} t */
  function bird(g, t) {
    var a = POP - 0.9, at = [-16, -112];
    if (t < a || t > POP + 1.2) return;
    var bx = t < POP ? at[0] + 220 * (1 - ease((t - a) / 0.9)) : at[0] + 160 * (t - POP), by = t < POP ? at[1] - 30 * (1 - ease((t - a) / 0.9)) : at[1] - 120 * (t - POP);
    var flap = Math.sin(t * 30) * 8;
    g.strokeStyle = INK; g.lineWidth = 3.5; g.lineCap = "round"; // drawn big: the view is zoomed far out by now
    g.beginPath(); g.moveTo(bx - 20, by - 6 - flap); g.quadraticCurveTo(bx - 9, by - 12, bx, by); g.quadraticCurveTo(bx + 9, by - 12, bx + 20, by - 6 - flap); g.stroke();
    if (t >= POP && t < POP + 0.35) { // pop!
      g.lineWidth = 3;
      for (var i = 0; i < 8; i++) { var an = i / 8 * Math.PI * 2, r0 = 18, r1 = 18 + (t - POP) * 120; g.beginPath(); g.moveTo(at[0] + Math.cos(an) * r0, at[1] + Math.sin(an) * r0); g.lineTo(at[0] + Math.cos(an) * r1, at[1] + Math.sin(an) * r1); g.stroke(); }
    }
  }

  return { rise: rise, zoom: zoom, popped: popped, balloons: balloons, bird: bird, FLOAT_S: FLOAT_S };
})();
