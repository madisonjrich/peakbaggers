// @ts-check
// HIKING SIMULATOR: UNDER-THE-SEA ACCESSORIES (owner, Dec 18 2026: "More ideas: A Krabby Patty, Hydro-Dynamic Spatula,
// The Magic Conch Shell, King Neptune's Crown, Mermaid Man's Utility Belt, The Invisible Boatmobile. Make a shirt that
// looks like a sponge called Sponge Robert Shirt"), plus the 1-billion-step secret formula's list entry lives in
// js/hikeitems.js. Names are the owner's; drawings, taglines and unlock spots are Claude's. Plain shapes only: no
// show art, and the conch's answers are plain words, not lines from the show (quotes never go in this public code).
// Drawn in the hiker's frame like js/hikeideas.js (neck [0, -46], hip [0, -24]); head things face you.
var HikeIdeas3 = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", GOLD = "#F8BA0F";
  var has = HikeIdeas.has, paint = HikeIdeas.paint, now = HikeIdeas.now;
  /** id, name, category, what it is */
  var LIST = [
    ["patty", "A Krabby Patty", "hands", "Fresh off the grill. Smells like the sea."],
    ["spatula", "Hydro-Dynamic Spatula", "hands", "Shiny, slotted and very fast."],
    ["conch", "The Magic Conch Shell", "hands", "Ask it anything. Now and then it answers."],
    ["crown", "King Neptune's Crown", "head", "Tall gold points for the ruler of the sea."],
    ["belt", "Mermaid Man's Utility Belt", "body", "Pouches for every emergency."],
    ["boatmobile", "The Invisible Boatmobile", "body", "You're driving it. You just can't see it."],
    ["spongeshirt", "Sponge Robert Shirt", "body", "Yellow, square and full of holes."]
  ].map(function (x) { return { id: "x-" + x[0], name: x[1], cat: x[2], what: x[3] }; });
  var HELD = ["patty", "spatula", "conch"];

  /** King Neptune's crown @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number} hx @param {number} r @param {number} top */
  function head(g, wear, hx, r, top) {
    if (!has(wear, "crown")) return;
    var b = top + r * 0.95, w = r + 1.5, i;
    g.save(); g.lineJoin = "round";
    g.beginPath(); g.moveTo(hx - w, b);
    var pts = 5; for (i = 0; i <= pts * 2; i++) { var x = hx - w + i / (pts * 2) * 2 * w, tall = i % 2 ? (i === pts ? 2.1 : 1.5) : 0.55; g.lineTo(x, b - r * tall); }
    g.lineTo(hx + w, b); g.closePath(); paint(g, GOLD, 1.1);
    g.beginPath(); g.roundRect(hx - w - 0.5, b - 2.5, 2 * w + 1, 3.5, 1); paint(g, "#d9a50c", 0.9); // the band
    [-0.55, 0, 0.55].forEach(function (s, k) { g.beginPath(); g.arc(hx + s * w, b - 0.8, 1.1, 0, Math.PI * 2); g.fillStyle = k === 1 ? "#3A9FD8" : "#D21219"; g.fill(); });
    for (i = 1; i < pts * 2; i += 2) { g.beginPath(); g.arc(hx - w + i / (pts * 2) * 2 * w, b - r * (i === pts ? 2.1 : 1.5), 1, 0, Math.PI * 2); paint(g, PAPER, 0.5); } // pearls on the tips
    g.restore();
  }

  /** a block over the body line @param {CanvasRenderingContext2D} g @param {number[]} hip @param {number[]} neck @param {number} w @param {string} fill */
  function block(g, hip, neck, w, fill) { g.beginPath(); g.roundRect(neck[0] - w / 2, neck[1] + 1, w, hip[1] - neck[1] + 3, 2); paint(g, fill); }
  /** body things @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number[]} hip @param {number[]} neck */
  function body(g, wear, hip, neck) {
    var x = neck[0], y = neck[1], t = now(), i;
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    if (has(wear, "spongeshirt")) { // square, yellow, full of holes, with a white collar and a little red tie
      block(g, hip, neck, 14, "#f5e04a");
      g.fillStyle = "#b8a52a"; [[-4, 5, 1.6], [3, 7, 1.1], [-2, 12, 1.2], [4, 14, 1.7], [-4, 18, 1], [1, 20, 1.3], [5, 3, 0.9]].forEach(function (p) { g.beginPath(); g.ellipse(x + p[0], y + p[1], p[2], p[2] * 1.2, 0, 0, Math.PI * 2); g.fill(); });
      g.fillStyle = PAPER; g.beginPath(); g.moveTo(x - 4, y + 1); g.lineTo(x, y + 4); g.lineTo(x + 4, y + 1); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.6; g.stroke();
      g.fillStyle = "#D21219"; g.beginPath(); g.moveTo(x - 1, y + 4); g.lineTo(x + 1, y + 4); g.lineTo(x + 1.6, y + 9); g.lineTo(x, y + 10.5); g.lineTo(x - 1.6, y + 9); g.closePath(); g.fill();
    }
    if (has(wear, "belt")) { // a wide belt with pouches and a big round buckle
      var by = hip[1] - 4;
      g.beginPath(); g.roundRect(x - 8, by, 16, 4, 1); paint(g, "#5b3a1c", 0.9);
      [-6.5, 4].forEach(function (px) { g.beginPath(); g.roundRect(x + px, by + 1, 3.5, 5, 1); paint(g, "#8a5a2b", 0.7); });
      g.beginPath(); g.arc(x, by + 2, 2.8, 0, Math.PI * 2); paint(g, GOLD, 0.8); g.fillStyle = "#d9a50c"; g.beginPath(); g.arc(x, by + 2, 1.3, 0, Math.PI * 2); g.fill();
    }
    if (has(wear, "boatmobile")) { // the invisible boat: only a faint dashed shimmer of its outline round you
      var sh = 0.45 + Math.sin(t * 3) * 0.2, bb = hip[1] + 4;
      g.strokeStyle = "rgba(90, 140, 190," + sh + ")"; g.lineWidth = 1.2; g.setLineDash([3, 2.5]);
      g.beginPath(); g.moveTo(x - 24, bb - 12); g.lineTo(x + 18, bb - 12); g.quadraticCurveTo(x + 28, bb - 11, x + 30, bb - 18); g.quadraticCurveTo(x + 26, bb + 2, x + 14, bb + 4); g.lineTo(x - 20, bb + 4); g.quadraticCurveTo(x - 25, bb, x - 24, bb - 12); g.stroke(); // the hull
      g.beginPath(); g.moveTo(x + 8, bb - 12); g.lineTo(x + 13, bb - 24); g.lineTo(x + 17, bb - 12); g.stroke(); // the windshield
      g.beginPath(); g.arc(x + 4, bb - 17, 3.5, 0, Math.PI * 2); g.stroke(); // the steering wheel
      g.setLineDash([]);
      for (i = 0; i < 3; i++) { var f = (t * 0.8 + i / 3) % 1; g.fillStyle = "rgba(255,255,255," + (1 - f) + ")"; g.strokeStyle = "rgba(90,140,190," + (0.6 * (1 - f)) + ")"; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x - 4 + i * 12, bb - 22 - f * 6); g.lineTo(x - 3 + i * 12, bb - 20 - f * 6); g.lineTo(x - 2 + i * 12, bb - 22 - f * 6); g.lineTo(x - 3 + i * 12, bb - 24 - f * 6); g.closePath(); g.fill(); g.stroke(); } // sparkles
    }
    g.restore();
  }

  /** things held out in one hand. reach(hx, hy) draws the arm out to there.
   * @param {CanvasRenderingContext2D} g @param {string} k @param {number} hx @param {number} hy @param {(x: number, y: number) => void} reach */
  function hands(g, k, hx, hy, reach) {
    var t = now(), i;
    if (k === "patty") { reach(hx, hy - 2); var px = hx + 5, py = hy - 6; // a burger: bun, lettuce, cheese, patty, bun
      g.beginPath(); g.roundRect(px - 7, py + 3, 14, 3, 1.5); paint(g, "#d9a55b", 0.9);
      g.beginPath(); g.roundRect(px - 7.5, py, 15, 3.2, 1.5); paint(g, "#6b3e1f", 0.9);
      g.fillStyle = GOLD; g.beginPath(); g.moveTo(px - 7, py); g.lineTo(px + 7, py); g.lineTo(px + 4, py + 2.5); g.lineTo(px + 2, py); g.closePath(); g.fill();
      g.strokeStyle = "#5bb04a"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(px - 7.5, py - 0.6); for (i = 1; i <= 6; i++) g.lineTo(px - 7.5 + i * 2.5, py - 0.6 + (i % 2 ? 1 : -0.4)); g.stroke();
      g.beginPath(); g.moveTo(px - 7, py - 1); g.quadraticCurveTo(px - 7, py - 8, px, py - 8); g.quadraticCurveTo(px + 7, py - 8, px + 7, py - 1); g.closePath(); paint(g, "#d9a55b", 0.9);
      g.fillStyle = "#f4e6c4"; [[-3, -5], [0, -6.3], [3, -4.8], [-0.5, -3.6]].forEach(function (d) { g.beginPath(); g.ellipse(px + d[0], py + d[1], 0.7, 0.4, 0.4, 0, Math.PI * 2); g.fill(); });
      g.strokeStyle = "rgba(160,160,160,.6)"; g.lineWidth = 0.8; for (i = 0; i < 2; i++) { var f = (t * 0.7 + i / 2) % 1; g.globalAlpha = 1 - f; g.beginPath(); g.moveTo(px - 2 + i * 4, py - 9 - f * 8); g.quadraticCurveTo(px + i * 4, py - 12 - f * 8, px - 2 + i * 4, py - 15 - f * 8); g.stroke(); } g.globalAlpha = 1; }
    if (k === "spatula") { reach(hx, hy - 2); // raised up, shining, with speed lines
      g.save(); g.translate(hx, hy - 2); g.rotate(-0.9 + Math.sin(t * 3) * 0.08);
      g.beginPath(); g.roundRect(-1.3, -2, 11, 2.6, 1.2); paint(g, "#1d1d1d", 0.6); // handle
      g.strokeStyle = "#9aa0a8"; g.lineWidth = 1; g.beginPath(); g.moveTo(9.5, -0.7); g.lineTo(14, -0.7); g.stroke(); // neck
      g.beginPath(); g.roundRect(14, -4.5, 10, 7.6, 1.5); paint(g, "#d8dce2", 0.9); // blade
      g.fillStyle = "#7d8590"; for (i = 0; i < 3; i++) g.fillRect(16 + i * 2.6, -3, 1, 4.6); // slots
      g.restore();
      if ((t % 2) < 0.4) { g.fillStyle = PAPER; g.strokeStyle = GOLD; g.lineWidth = 0.8; var sx = hx + 16, sy = hy - 24; g.beginPath(); for (i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2, rr = i % 2 ? 1.2 : 3.4; g.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } g.closePath(); g.fill(); g.stroke(); }
      g.strokeStyle = "rgba(58,159,216,.6)"; g.lineWidth = 0.8; g.beginPath(); for (i = 0; i < 3; i++) { g.moveTo(hx - 3 - i * 2, hy - 8 - i * 4); g.lineTo(hx - 9 - i * 2, hy - 6 - i * 4); } g.stroke(); }
    if (k === "conch") { reach(hx, hy); var cx = hx + 4, cy = hy - 3; // a pink and cream spiral shell with a pull string
      g.beginPath(); g.moveTo(cx - 7, cy + 2); g.quadraticCurveTo(cx - 6, cy - 6, cx + 1, cy - 6); g.lineTo(cx + 9, cy - 3); g.quadraticCurveTo(cx + 7, cy + 4, cx - 1, cy + 5); g.closePath(); paint(g, "#f3c9a8", 1);
      g.beginPath(); g.moveTo(cx - 4, cy + 2.5); g.quadraticCurveTo(cx + 1, cy + 1, cx + 7, cy - 2.4); g.strokeStyle = "#e48a9b"; g.lineWidth = 1.6; g.stroke();
      g.strokeStyle = "#b07a60"; g.lineWidth = 0.6; g.beginPath(); g.arc(cx - 3, cy - 2, 2.4, 0, Math.PI * 1.6); g.arc(cx - 3, cy - 2, 1, Math.PI * 1.6, Math.PI * 3); g.stroke(); // the spiral
      g.strokeStyle = "#f2e2c4"; g.lineWidth = 1; [-1, 2.5, 6].forEach(function (d) { g.beginPath(); g.moveTo(cx + d, cy - 6 + Math.abs(d) * 0.3); g.lineTo(cx + d + 0.6, cy - 8.5 + Math.abs(d) * 0.3); g.stroke(); }); // the knobs
      g.strokeStyle = "#5b5f66"; g.lineWidth = 0.5; g.beginPath(); g.moveTo(cx + 8, cy - 2); g.lineTo(cx + 11, cy + 2); g.stroke(); g.beginPath(); g.arc(cx + 11.5, cy + 3, 1.2, 0, Math.PI * 2); g.stroke(); // the pull ring
      var ph = t % 5;
      if (ph > 3) { var ans = ["Yes.", "No.", "Not today."][Math.floor(t / 5) % 3]; g.font = "bold 7px Roboto, Arial, sans-serif"; var tw = g.measureText(ans).width;
        g.beginPath(); g.roundRect(cx + 4, cy - 22, tw + 6, 10, 3); paint(g, PAPER, 0.8); g.fillStyle = INK; g.textBaseline = "middle"; g.fillText(ans, cx + 7, cy - 17); } }
  }

  return { LIST: LIST, HELD: HELD, head: head, body: body, hands: hands };
})();
