// @ts-check
// HIKING SIMULATOR: 50 MORE ACCESSORY IDEAS, part 2 (owner, Dec 18 2026; the list is in js/hikeideas.js). What's held
// in your hands (instead of the pole), worn on the back, and the friends that come along. Claude's first sketches.
var HikeIdeas2 = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", GOLD = "#F8BA0F";
  var has = HikeIdeas.has, paint = HikeIdeas.paint, now = HikeIdeas.now;

  // ---- in your hands (instead of the arm and the pole) ----
  var HELD = ["rod", "smore", "canister", "compass", "selfie", "butterfly", "lantern", "pan", "syrup", "foamfinger", "kite", "walkie", "grayjay"];
  /** @param {string[]} wear */
  function held(wear) { var id = HELD.filter(function (x) { return has(wear, x); })[0]; return id ? "x-" + id : ""; }
  /** @param {string} id */
  function mine(id) { return id.slice(0, 2) === "x-" && HELD.indexOf(id.slice(2)) >= 0; }
  /** Arms and the thing in them. arm(g) strokes an arm path in the sleeve colour.
   * @param {CanvasRenderingContext2D} g @param {string} id @param {number[]} neck @param {number} stride @param {(g: CanvasRenderingContext2D) => void} arm */
  function hands(g, id, neck, stride, arm) {
    var sx = neck[0] + 1, sy = neck[1] + 5, t = now(), k = id.slice(2), i;
    g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 3.2;
    /** one arm out to (hx, hy) @param {number} hx @param {number} hy */
    function reach(hx, hy) { g.strokeStyle = INK; g.lineWidth = 3.2; g.beginPath(); g.moveTo(sx, sy); g.lineTo((sx + hx) / 2 + 1, (sy + hy) / 2 + 3); g.lineTo(hx, hy); arm(g); }
    var hx = sx + 13, hy = sy + 4; // the hand, held out in front
    if (k === "rod") { reach(hx, hy); g.strokeStyle = "#5b3a1c"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(hx - 3, hy + 3); g.lineTo(hx + 26, hy - 26); g.stroke();
      var sw = Math.sin(t * 2.5) * 3; g.strokeStyle = "#9aa0a8"; g.lineWidth = 0.6; g.beginPath(); g.moveTo(hx + 26, hy - 26); g.lineTo(hx + 30 + sw, hy - 2); g.stroke();
      g.save(); g.translate(hx + 30 + sw, hy + 4); g.rotate(Math.PI / 2 + Math.sin(t * 4) * 0.3); g.beginPath(); g.ellipse(0, 0, 7, 2.8, 0, 0, Math.PI * 2); paint(g, "#9bb56a", 0.9); g.beginPath(); g.moveTo(6, 0); g.lineTo(10, -2.6); g.lineTo(10, 2.6); g.closePath(); paint(g, "#9bb56a", 0.9);
      g.fillStyle = "#e46a6a"; g.fillRect(-4, -0.4, 8, 0.9); g.fillStyle = INK; g.beginPath(); g.arc(-4.5, -0.6, 0.6, 0, Math.PI * 2); g.fill(); g.restore(); }
    if (k === "smore") { reach(hx, hy); g.strokeStyle = "#8a5a2b"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(hx - 2, hy + 2); g.lineTo(hx + 22, hy - 10); g.stroke();
      g.beginPath(); g.roundRect(hx + 19, hy - 15, 7, 6, 2); paint(g, (t % 4) < 1.2 ? "#5b3a1c" : "#f4e6c4", 0.9);
      if ((t % 4) < 1.2) { g.fillStyle = "#F07F1A"; g.beginPath(); g.moveTo(hx + 19, hy - 15); g.quadraticCurveTo(hx + 22 + Math.sin(t * 20), hy - 26, hx + 23, hy - 22); g.quadraticCurveTo(hx + 25, hy - 26, hx + 26, hy - 15); g.closePath(); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.arc(hx + 22.5, hy - 17, 2, 0, Math.PI * 2); g.fill(); } }
    if (k === "canister") { // both arms up, a black bear canister held high
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 5, sy - 10); g.lineTo(sx + 6, sy - 22); arm(g); g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 11, sy - 9); g.lineTo(sx + 14, sy - 22); arm(g);
      g.beginPath(); g.roundRect(sx + 2, sy - 38, 16, 17, 3); paint(g, "#1d1d1d", 1.2); g.fillStyle = "#5b5f66"; g.fillRect(sx + 2, sy - 34, 16, 1.4); g.fillRect(sx + 2, sy - 27, 16, 1.4); g.fillStyle = GOLD; g.font = "bold 5px sans-serif"; g.fillText("BEAR", sx + 4, sy - 29); }
    if (k === "compass") { reach(hx, hy); g.beginPath(); g.arc(hx + 4, hy - 2, 5.2, 0, Math.PI * 2); paint(g, "#c9a24a", 1); g.beginPath(); g.arc(hx + 4, hy - 2, 3.8, 0, Math.PI * 2); g.fillStyle = PAPER; g.fill();
      var a = t * 3; g.fillStyle = "#D21219"; g.beginPath(); g.moveTo(hx + 4 + Math.cos(a) * 3.4, hy - 2 + Math.sin(a) * 3.4); g.lineTo(hx + 4 + Math.cos(a + 1.6) * 0.9, hy - 2 + Math.sin(a + 1.6) * 0.9); g.lineTo(hx + 4 - Math.cos(a + 1.6) * 0.9, hy - 2 - Math.sin(a + 1.6) * 0.9); g.closePath(); g.fill(); }
    if (k === "selfie") { reach(hx, hy - 4); g.strokeStyle = "#5b5f66"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(hx, hy - 4); g.lineTo(hx + 18, hy - 30); g.stroke();
      g.beginPath(); g.roundRect(hx + 14, hy - 40, 9, 13, 1.5); paint(g, "#1d1d1d", 1); g.fillStyle = (t % 2) < 0.12 ? PAPER : "#3A9FD8"; g.fillRect(hx + 15.5, hy - 38.5, 6, 10); }
    if (k === "butterfly") { reach(hx, hy); g.strokeStyle = "#8a5a2b"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(hx - 2, hy + 2); g.lineTo(hx + 22, hy - 18); g.stroke();
      g.beginPath(); g.ellipse(hx + 27, hy - 22, 6, 7, -0.7, 0, Math.PI * 2); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); g.fillStyle = "rgba(255,255,255,.6)"; g.fill();
      g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 0.5; g.beginPath(); for (i = -2; i <= 2; i++) { g.moveTo(hx + 27 + i * 2, hy - 29); g.lineTo(hx + 27 + i * 2.5, hy - 15); } g.stroke();
      var bx = hx + 40 + Math.sin(t * 1.7) * 5, by = hy - 30 + Math.cos(t * 2.3) * 4, fl = Math.abs(Math.sin(t * 14)); g.fillStyle = "#F07F1A"; g.beginPath(); g.ellipse(bx - 2, by, 2.6 * fl + 0.6, 3, -0.4, 0, Math.PI * 2); g.ellipse(bx + 2, by, 2.6 * fl + 0.6, 3, 0.4, 0, Math.PI * 2); g.fill(); g.fillStyle = INK; g.fillRect(bx - 0.4, by - 2.5, 0.8, 5); }
    if (k === "lantern") { reach(hx, hy); var lx = hx + 2, ly = hy + 2;
      g.fillStyle = "rgba(248,186,15," + (0.25 + Math.sin(t * 5) * 0.05) + ")"; g.beginPath(); g.arc(lx, ly + 9, 13, 0, Math.PI * 2); g.fill();
      g.strokeStyle = INK; g.lineWidth = 0.9; g.beginPath(); g.arc(lx, ly, 3, Math.PI, 0); g.stroke();
      g.beginPath(); g.roundRect(lx - 4, ly + 2, 8, 3, 1); paint(g, "#b3241e", 0.9); g.beginPath(); g.roundRect(lx - 3.5, ly + 5, 7, 8, 2); paint(g, "#fff3b8", 0.9); g.fillStyle = "#F07F1A"; g.beginPath(); g.ellipse(lx, ly + 9, 1.2, 2.2, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.roundRect(lx - 4.5, ly + 13, 9, 3, 1); paint(g, "#b3241e", 0.9); }
    if (k === "pan") { reach(hx, hy); g.strokeStyle = "#1d1d1d"; g.lineWidth = 2; g.beginPath(); g.moveTo(hx - 1, hy + 1); g.lineTo(hx + 9, hy - 1); g.stroke(); g.beginPath(); g.ellipse(hx + 17, hy - 2, 9, 2.6, 0, 0, Math.PI * 2); paint(g, "#2a2a2a", 1);
      var up = Math.abs(Math.sin(t * 2.2)) * 16, rot = (t * 2.2 / Math.PI % 1) * Math.PI * 2; g.save(); g.translate(hx + 17, hy - 5 - up); g.scale(1, Math.cos(rot)); g.beginPath(); g.ellipse(0, 0, 6.5, 2, 0, 0, Math.PI * 2); paint(g, "#d9a55b", 0.8); g.restore(); }
    if (k === "syrup") { reach(hx, hy); g.beginPath(); g.moveTo(hx - 1, hy + 2); g.quadraticCurveTo(hx - 3, hy + 14, hx + 3, hy + 15); g.lineTo(hx + 11, hy + 15); g.quadraticCurveTo(hx + 15, hy + 12, hx + 12, hy + 4); g.lineTo(hx + 9, hy + 1); g.lineTo(hx + 9, hy - 3); g.lineTo(hx + 5, hy - 3); g.lineTo(hx + 5, hy + 1); g.closePath(); paint(g, "#8a4b16", 1);
      g.beginPath(); g.roundRect(hx + 4.5, hy - 5, 5, 2.5, 0.8); paint(g, "#D21219", 0.7); g.fillStyle = "#f4e6c4"; g.fillRect(hx + 1, hy + 7, 9, 4); g.fillStyle = "#047A3B"; g.beginPath(); g.moveTo(hx + 5.5, hy + 7.5); g.lineTo(hx + 7, hy + 9); g.lineTo(hx + 5.5, hy + 10.5); g.lineTo(hx + 4, hy + 9); g.closePath(); g.fill(); }
    if (k === "foamfinger") { g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 9, sy - 6); g.lineTo(sx + 13, sy - 16); arm(g);
      g.save(); g.translate(sx + 14, sy - 20); g.rotate(0.2); g.beginPath(); g.roundRect(-6, -2, 12, 10, 3); paint(g, GOLD, 1); g.beginPath(); g.roundRect(-2.5, -16, 5, 16, 2.5); paint(g, GOLD, 1); g.fillStyle = INK; g.font = "bold 6px sans-serif"; g.fillText("#1", -4, 6); g.restore(); }
    if (k === "kite") { reach(hx, hy - 3); var kx = hx - 30 + Math.sin(t * 1.3) * 4, ky = hy - 62 + Math.cos(t * 1.7) * 3;
      g.strokeStyle = "#5b5f66"; g.lineWidth = 0.6; g.beginPath(); g.moveTo(hx, hy - 3); g.quadraticCurveTo(hx - 10, hy - 30, kx, ky + 8); g.stroke();
      g.beginPath(); g.moveTo(kx, ky - 9); g.lineTo(kx + 7, ky); g.lineTo(kx, ky + 9); g.lineTo(kx - 7, ky); g.closePath(); paint(g, "#D21219", 1); g.strokeStyle = INK; g.lineWidth = 0.6; g.beginPath(); g.moveTo(kx, ky - 9); g.lineTo(kx, ky + 9); g.moveTo(kx - 7, ky); g.lineTo(kx + 7, ky); g.stroke();
      g.strokeStyle = "#3A9FD8"; g.lineWidth = 1; g.beginPath(); g.moveTo(kx, ky + 9); for (i = 1; i <= 4; i++) g.lineTo(kx + Math.sin(t * 5 + i) * 2.5, ky + 9 + i * 4); g.stroke(); }
    if (k === "walkie") { g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 9, sy + 2); g.lineTo(sx + 7, sy - 8); arm(g);
      g.beginPath(); g.roundRect(sx + 4, sy - 17, 6, 11, 1.5); paint(g, "#2a2a2a", 1); g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.moveTo(sx + 5.5, sy - 17); g.lineTo(sx + 5.5, sy - 23); g.stroke(); g.fillStyle = "#047A3B"; g.fillRect(sx + 5.2, sy - 15.5, 3.6, 2.4);
      if ((t % 3) < 1.2) { g.strokeStyle = "#5b5f66"; g.lineWidth = 0.7; [3, 5.5].forEach(function (r) { g.beginPath(); g.arc(sx + 7, sy - 20, r, -0.9, 0.2); g.stroke(); }); } }
    if (k === "grayjay") { reach(hx, hy - 2); var jb = Math.sin(t * 3) * 0.6;
      g.save(); g.translate(hx + 2, hy - 6 + jb); g.beginPath(); g.ellipse(0, 0, 5.5, 3.6, -0.2, 0, Math.PI * 2); paint(g, "#9aa0a8", 0.9); g.beginPath(); g.moveTo(-4.5, 0.5); g.lineTo(-11, 2.5); g.lineTo(-10, -0.5); g.closePath(); paint(g, "#7d8590", 0.8);
      g.beginPath(); g.arc(4, -3.5, 3, 0, Math.PI * 2); paint(g, PAPER, 0.9); g.fillStyle = "#3b3f46"; g.beginPath(); g.arc(3.4, -5, 2.4, Math.PI * 1.1, Math.PI * 1.95); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(5, -3.6, 0.7, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(6.8, -3.2); g.lineTo(8.6, -2.8); g.lineTo(6.8, -2.3); g.fill(); g.restore(); }
    g.restore();
  }

  // ---- on your back (on or by the pack) ----
  /** @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number[]} neck @param {number} step */
  function back(g, wear, neck, step) {
    var x = neck[0], y = neck[1], t = now(), i;
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    if (has(wear, "paddle")) { g.save(); g.translate(x - 20, y + 8); g.rotate(-0.95); g.strokeStyle = "#1d1d1d"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-28, 0); g.lineTo(28, 0); g.stroke();
      [-1, 1].forEach(function (s) { g.beginPath(); g.ellipse(s * 30, 0, 7, 3.2, 0, 0, Math.PI * 2); paint(g, s > 0 ? GOLD : "#D21219", 1); }); g.restore(); }
    if (has(wear, "noodles")) ["#F07F1A", "#3A9FD8", "#8B4FB0"].forEach(function (c, k) { g.save(); g.translate(x - 26 + k * 5, y + 6); g.rotate(-0.7 + k * 0.3 + Math.sin(t * 4 + k) * 0.08); g.beginPath(); g.roundRect(-3, -34, 6, 50, 3); paint(g, c, 1); g.restore(); });
    if (has(wear, "pizza")) for (i = 0; i < 4; i++) { var wob = Math.sin(t * 3 + i * 0.7) * i * 0.8; g.beginPath(); g.rect(x - 34 + wob, y - 3 - i * 4.5, 22, 4.5); paint(g, "#e7d3a7", 1); g.fillStyle = "#D21219"; g.fillRect(x - 26 + wob, y - 1.8 - i * 4.5, 6, 1.6); }
    if (has(wear, "percolator")) { var cx = x - 30, cy = y + 12; g.strokeStyle = INK; g.lineWidth = 0.8; g.beginPath(); g.moveTo(cx + 4, cy - 3); g.lineTo(cx + 7, cy - 9); g.stroke();
      g.beginPath(); g.moveTo(cx, cy - 3); g.lineTo(cx + 8, cy - 3); g.lineTo(cx + 9, cy + 10); g.lineTo(cx - 1, cy + 10); g.closePath(); paint(g, "#c9ccd1", 1); g.beginPath(); g.arc(cx + 4, cy - 4, 2, Math.PI, 0); paint(g, "#a9b2c0", 0.8);
      g.strokeStyle = "rgba(160,160,160,.7)"; g.lineWidth = 1.2; for (i = 0; i < 3; i++) { var f = (t * 0.6 + i / 3) % 1; g.globalAlpha = 1 - f; g.beginPath(); g.moveTo(cx + 4, cy - 7 - f * 14); g.quadraticCurveTo(cx + 1 + Math.sin(f * 6 + i) * 3, cy - 10 - f * 14, cx + 4, cy - 13 - f * 14); g.stroke(); } g.globalAlpha = 1; }
    if (has(wear, "raccoon")) { var rx = x - 22, ry = y - 2 + Math.sin(t * 2) * 1; // peeking out of the top of the pack, with a snack
      g.beginPath(); g.arc(rx, ry, 5.5, 0, Math.PI * 2); paint(g, "#9aa0a8", 1); [-1, 1].forEach(function (s) { g.beginPath(); g.moveTo(rx + s * 3, ry - 4); g.lineTo(rx + s * 5, ry - 8); g.lineTo(rx + s * 5.5, ry - 3); g.closePath(); paint(g, "#7d8590", 0.8); });
      g.fillStyle = "#1d1d1d"; g.beginPath(); g.ellipse(rx, ry - 0.5, 5, 1.9, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = PAPER; [-2, 2].forEach(function (s) { g.beginPath(); g.arc(rx + s, ry - 0.6, 0.9, 0, Math.PI * 2); g.fill(); });
      g.fillStyle = PAPER; g.beginPath(); g.ellipse(rx + 2.5, ry + 3, 2.5, 1.6, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(rx + 4, ry + 2.6, 0.7, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.roundRect(rx + 4, ry + 1 + Math.sin(t * 8) * 0.6, 5, 3.5, 1); paint(g, GOLD, 0.6); }
    g.restore();
  }

  // ---- friends on the trail ----
  /** @param {CanvasRenderingContext2D} g @param {(ft: number) => [number, number]} xy @param {number} ftNow @param {string[]} wear @param {number} step */
  function follow(g, xy, ftNow, wear, step) {
    var t = now(), s = step % 2 ? 2 : -2, i;
    /** stand on the trail `back` ft behind you, square to the slope @param {number} back */
    function at(back) { var p = xy(ftNow - back), q = xy(ftNow - back + 3); g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); g.lineCap = "round"; g.lineJoin = "round"; }
    if (has(wear, "porcupine")) { at(20);
      g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-4, -3); g.lineTo(-4 + s * 0.5, 0); g.moveTo(4, -3); g.lineTo(4 - s * 0.5, 0); g.stroke();
      g.strokeStyle = "#cdbf9f"; g.lineWidth = 0.9; g.beginPath(); for (i = 0; i < 16; i++) { var a = Math.PI * (1.05 + i / 17 * 0.9); g.moveTo(-1 + Math.cos(a) * 6, -6 + Math.sin(a) * 4.5); g.lineTo(-1 + Math.cos(a) * 11, -6 + Math.sin(a) * 9); } g.stroke();
      g.beginPath(); g.ellipse(-1, -6, 8, 4.8, 0, 0, Math.PI * 2); paint(g, "#4a3a2a", 1); g.beginPath(); g.ellipse(8, -4.5, 3, 2.4, 0.3, 0, Math.PI * 2); paint(g, "#6b5440", 0.9); g.fillStyle = INK; g.beginPath(); g.arc(9, -5.2, 0.6, 0, Math.PI * 2); g.fill();
      g.restore(); }
    if (has(wear, "loon")) { at(34);
      g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-1, -4); g.lineTo(-1 + s * 0.6, 0); g.moveTo(2, -4); g.lineTo(2 - s * 0.6, 0); g.stroke();
      g.beginPath(); g.ellipse(0, -7, 9, 4, -0.05, 0, Math.PI * 2); paint(g, "#1d1d1d", 1); g.fillStyle = PAPER; for (i = 0; i < 6; i++) g.fillRect(-6 + i * 2.2, -9 + (i % 2), 0.9, 0.9);
      g.beginPath(); g.arc(8, -11, 3, 0, Math.PI * 2); paint(g, "#1d1d1d", 1); g.fillStyle = "#D21219"; g.beginPath(); g.arc(9, -11.5, 0.8, 0, Math.PI * 2); g.fill();
      g.fillStyle = INK; g.beginPath(); g.moveTo(10.5, -11.5); g.lineTo(15, -10.5); g.lineTo(10.5, -10); g.fill(); g.strokeStyle = PAPER; g.lineWidth = 0.6; g.beginPath(); g.moveTo(6, -8.5); g.lineTo(9, -8.5); g.stroke();
      if ((t % 4) < 1) { g.fillStyle = INK; g.font = "6px sans-serif"; g.fillText("ooo-OOO", 4, -18); }
      g.restore(); }
  }

  return { held: held, mine: mine, hands: hands, back: back, follow: follow };
})();
