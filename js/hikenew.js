// @ts-check
// HIKING SIMULATOR: THE NEW IDEAS (owner's list, Dec 16 2026), drawn. They are drafts in js/hikeitems.js: only the
// owner sees them (developer mode, "Try the new ideas on my hiker") until she puts each one in the game.
// Owner: "Most avatars are forward-facing photos, so each accessory must sit on a front-facing head or body", so the
// hats and hair here are drawn facing you, centred on the round head, not from the side.
// Drawn in the hiker's frame ((0, 0) = the boots, neck [0, -46], hip [0, -24]) except follow(), which uses the side
// view's feet -> screen. Shapes and colours are Claude's. No team logos or game art are copied: the Sabres hat is
// just blue and gold, the card has no picture on it, the blades are plain blades.
var HikeNew = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", GOLD = "#F8BA0F", NAVY = "#1d3a8a";
  var RAINBOW = ["#D21219", "#F07F1A", "#F8BA0F", "#047A3B", "#3A9FD8", "#3F4AA8", "#8B4FB0"];
  /** @param {string[]} wear @param {string} id */
  function has(wear, id) { return wear.indexOf(id) >= 0; }
  /** @param {CanvasRenderingContext2D} g @param {string} fill @param {number} [lw] */
  function paint(g, fill, lw) { g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = lw || 1.2; g.stroke(); }
  /** seconds, for slow movement */
  function now() { return performance.now() / 1000; }

  // ---- looks ----
  /** Rainbow: arms one colour, legs and body another, moving on a colour each step. @param {string[]} wear @param {number} step */
  function sleeve(wear, step) { return has(wear, "rainbow") ? RAINBOW[step % 7] : ""; }
  /** @param {string[]} wear @param {number} step */
  function legs(wear, step) { return has(wear, "rainbow") ? RAINBOW[(step + 3) % 7] : ""; }
  /** no pack on the naked egg @param {string[]} wear */
  function noPack(wear) { return has(wear, "egg"); }
  /** You are a tent (owner: "hiker becomes a tent that sits in the middle of the trail and doesn't move"): a yellow
   * A-frame with the door zipped and someone asleep inside. @param {CanvasRenderingContext2D} g */
  function tent(g) {
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    g.strokeStyle = "#8a8d94"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -30); g.lineTo(-30, 0); g.moveTo(0, -30); g.lineTo(30, 0); g.stroke(); // guy lines
    g.beginPath(); g.moveTo(-22, 0); g.lineTo(0, -30); g.lineTo(22, 0); g.closePath(); paint(g, GOLD, 1.6);
    g.beginPath(); g.moveTo(-8, 0); g.lineTo(0, -18); g.lineTo(8, 0); g.closePath(); paint(g, "#d99a00", 1.2); // the door
    g.strokeStyle = INK; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -18); g.lineTo(0, 0); g.stroke(); // zip
    g.fillStyle = INK; g.font = "500 9px Roboto, sans-serif"; var z = now() % 3;
    g.globalAlpha = 1 - z / 3; g.fillText("z", 10 + z * 4, -30 - z * 8); g.fillText("z", 16 + z * 5, -38 - z * 9); g.globalAlpha = 1;
    g.restore();
  }

  // ---- head (front-facing, centred on the head) ----
  /** @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number} hx @param {number} hy @param {number} rad @param {number} top */
  function head(g, wear, hx, hy, rad, top) {
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    if (has(wear, "slick")) { // dark hair combed straight back, shiny
      g.beginPath(); g.arc(hx, hy, rad + 1, Math.PI * 1.08, Math.PI * 1.92); g.quadraticCurveTo(hx, top + rad * 0.55, hx - (rad + 1) * Math.cos(Math.PI * 0.08), hy - (rad + 1) * Math.sin(Math.PI * 0.08)); paint(g, "#2a1a0e");
      g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 0.8; g.beginPath(); [-0.45, 0, 0.45].forEach(function (s) { g.moveTo(hx + s * rad, top + rad * 0.45); g.quadraticCurveTo(hx + s * rad * 0.8, top + 1, hx + s * rad * 0.5, top - 0.4); }); g.stroke();
    }
    if (has(wear, "mafiawig")) { // big black curls round the top and sides
      g.fillStyle = "#151515"; g.strokeStyle = INK; g.lineWidth = 0.8;
      for (var a = 0; a <= 8; a++) { var t = Math.PI * (0.95 + a * 0.1375), r = rad + 2.2; g.beginPath(); g.arc(hx + Math.cos(t) * r, hy + Math.sin(t) * r, 3.4, 0, Math.PI * 2); g.fill(); }
      [-1, 1].forEach(function (s) { g.beginPath(); g.ellipse(hx + s * (rad + 1.5), hy + 3, 2.8, 6, 0, 0, Math.PI * 2); g.fill(); }); // sideburn curls
    }
    if (has(wear, "sabres")) { // a ball cap facing you: blue crown, gold band and button, the brim seen from the front
      g.beginPath(); g.arc(hx, top + rad * 0.75, rad + 0.8, Math.PI, 0); g.closePath(); paint(g, NAVY);
      g.beginPath(); g.rect(hx - rad - 0.8, top + rad * 0.62, 2 * rad + 1.6, 2.4); paint(g, GOLD, 0.8);
      g.beginPath(); g.ellipse(hx, top + rad * 0.75 + 2.6, rad * 0.95, 2.6, 0, 0, Math.PI); paint(g, NAVY); // brim, curving down at you
      g.fillStyle = GOLD; g.beginPath(); g.arc(hx, top - 0.4, 1.4, 0, Math.PI * 2); g.fill();
    }
    if (has(wear, "fedora")) { // grey fedora, black band, fuzzy dice hanging off the brim
      g.beginPath(); g.ellipse(hx, top + 3, rad + 7, 2.6, 0, 0, Math.PI * 2); paint(g, "#6b6e75");
      g.beginPath(); g.moveTo(hx - rad + 1, top + 3); g.lineTo(hx - rad + 2.5, top - 7); g.quadraticCurveTo(hx, top - 3, hx + rad - 2.5, top - 7); g.lineTo(hx + rad - 1, top + 3); g.closePath(); paint(g, "#6b6e75");
      g.fillStyle = INK; g.fillRect(hx - rad + 1.3, top - 0.5, 2 * rad - 2.6, 2.5);
      var sw = Math.sin(now() * 3) * 2, dx = hx + rad + 4;
      g.strokeStyle = INK; g.lineWidth = 0.7; g.beginPath(); g.moveTo(dx, top + 4); g.lineTo(dx + sw, top + 11); g.stroke();
      [[0, 11], [2.6, 14]].forEach(function (d) { g.beginPath(); g.rect(dx + sw + d[0] - 2, top + d[1], 4, 4); paint(g, PAPER, 0.8); g.fillStyle = INK; g.beginPath(); g.arc(dx + sw + d[0], top + d[1] + 2, 0.6, 0, Math.PI * 2); g.fill(); });
    }
    if (has(wear, "bugtent")) { // pink bug net over the whole head, down to the shoulders, a little crown on top
      g.beginPath(); g.moveTo(hx - rad - 5, hy + rad + 4); g.quadraticCurveTo(hx - rad - 5, top - 6, hx, top - 6); g.quadraticCurveTo(hx + rad + 5, top - 6, hx + rad + 5, hy + rad + 4); g.closePath();
      g.fillStyle = "rgba(240, 120, 190, .32)"; g.fill(); g.strokeStyle = "#c2408a"; g.lineWidth = 1.2; g.stroke();
      g.save(); g.clip(); g.strokeStyle = "rgba(194, 64, 138, .45)"; g.lineWidth = 0.5; g.beginPath();
      for (var k = -30; k <= 30; k += 3) { g.moveTo(hx + k, top - 8); g.lineTo(hx + k + 20, hy + rad + 6); g.moveTo(hx + k, top - 8); g.lineTo(hx + k - 20, hy + rad + 6); } g.stroke(); g.restore();
      g.beginPath(); g.moveTo(hx - 4, top - 5); g.lineTo(hx - 4, top - 10); g.lineTo(hx - 2, top - 7.5); g.lineTo(hx, top - 11); g.lineTo(hx + 2, top - 7.5); g.lineTo(hx + 4, top - 10); g.lineTo(hx + 4, top - 5); g.closePath(); paint(g, GOLD, 0.8);
    }
    g.restore();
  }

  // ---- body ----
  /** a shirt over the body line (a rounded block from the neck to the hips) @param {CanvasRenderingContext2D} g @param {number[]} hip @param {number[]} neck @param {string} fill */
  function shirt(g, hip, neck, fill) { g.beginPath(); g.roundRect(neck[0] - 5, neck[1] + 1, 10, hip[1] - neck[1] + 2, 3); paint(g, fill); }
  /** @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number[]} hip @param {number[]} neck @param {number} step */
  function body(g, wear, hip, neck, step) {
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    var x = neck[0], y = neck[1];
    if (has(wear, "egg")) { // the naked egg hiker: just an egg, with legs (and the head on top)
      g.beginPath(); g.ellipse(x, y + 12, 11, 15, 0, 0, Math.PI * 2); paint(g, "#fbf6e9", 1.6);
      g.fillStyle = "rgba(0,0,0,.06)"; g.beginPath(); g.ellipse(x + 3, y + 16, 6, 9, 0, 0, Math.PI * 2); g.fill();
    } else if (has(wear, "fitsource")) { // the gym shirt
      shirt(g, hip, neck, "#1d1d1d");
      g.fillStyle = PAPER; g.font = "700 5px Roboto, sans-serif"; g.textAlign = "center"; g.fillText("FIT", x, y + 9); g.fillText("SOURCE", x, y + 14.5);
    } else if (has(wear, "complex")) { // stripes, plaid pocket, three zips, buttons, a second hood
      shirt(g, hip, neck, "#3A9FD8");
      g.save(); g.beginPath(); g.roundRect(x - 5, y + 1, 10, hip[1] - y + 2, 3); g.clip();
      ["#D21219", GOLD, "#047A3B"].forEach(function (c, i) { g.fillStyle = c; g.fillRect(x - 5, y + 4 + i * 6, 10, 2); });
      g.strokeStyle = INK; g.lineWidth = 0.6; g.beginPath(); [-3, 0, 3].forEach(function (d) { g.moveTo(x + d, y + 2); g.lineTo(x + d + 1, hip[1]); }); g.stroke();
      g.fillStyle = PAPER; for (var b = 0; b < 4; b++) { g.beginPath(); g.arc(x + 1.6, y + 5 + b * 4.5, 0.8, 0, Math.PI * 2); g.fill(); }
      g.restore();
      g.beginPath(); g.ellipse(x - 6, y + 2, 4, 3, 0.4, 0, Math.PI * 2); paint(g, "#8B4FB0", 0.8); // hood number two
    } else if (has(wear, "tugger")) { // a shirt with a knob on the belly, pulled out a little each step
      shirt(g, hip, neck, "#047A3B");
      var pull = step % 2 ? 2.5 : 1;
      g.strokeStyle = INK; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x + 2, y + 13); g.lineTo(x + 5 + pull, y + 14); g.moveTo(x + 2, y + 17); g.lineTo(x + 5 + pull, y + 14); g.stroke(); // the stretch
      g.beginPath(); g.arc(x + 6 + pull, y + 14, 1.8, 0, Math.PI * 2); paint(g, GOLD, 0.8);
    }
    g.restore();
  }

  // ---- on your back ----
  /** @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number[]} neck @param {number} step */
  function back(g, wear, neck, step) {
    var x = neck[0], y = neck[1];
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    if (has(wear, "yogamat")) { // rolled up, standing up the side of the pack
      g.beginPath(); g.roundRect(x - 30, y - 10, 7, 30, 3); paint(g, "#8B4FB0");
      g.beginPath(); g.ellipse(x - 26.5, y - 10, 3.5, 1.6, 0, 0, Math.PI * 2); paint(g, "#b98ad6", 0.8);
      g.strokeStyle = INK; g.lineWidth = 0.6; g.beginPath(); g.arc(x - 26.5, y - 10, 1.2, 0, Math.PI * 1.6); g.stroke(); // the roll
    }
    if (has(wear, "pillows")) { // three pillows stacked on top of the pack, wobbling
      var w = step % 2 ? 1 : -1;
      for (var i = 0; i < 3; i++) {
        var px = x - 20 + w * i * 0.8, py = y - 6 - i * 6.5;
        g.beginPath(); g.moveTo(px - 9, py); g.quadraticCurveTo(px - 10, py - 5, px - 8, py - 6); g.quadraticCurveTo(px, py - 4.5, px + 8, py - 6); g.quadraticCurveTo(px + 10, py - 5, px + 9, py); g.quadraticCurveTo(px, py + 1.5, px - 9, py); paint(g, i === 1 ? "#cfe3f5" : PAPER);
      }
    }
    g.restore();
  }

  // ---- in your hands (instead of the pole) ----
  var HELD = ["rockband", "chaos", "pikachu", "tommy", "bucatini", "meatballs", "crooner"];
  /** which new hand-held thing, if any @param {string[]} wear */
  function held(wear) { return HELD.filter(function (id) { return has(wear, id); })[0] || ""; }
  /** @param {string} id */
  function mine(id) { return HELD.indexOf(id) >= 0; }
  /** Arms and the thing in them. arm(g) strokes an arm path in the sleeve colour.
   * @param {CanvasRenderingContext2D} g @param {string} id @param {number[]} neck @param {number} stride @param {(g: CanvasRenderingContext2D) => void} arm */
  function hands(g, id, neck, stride, arm) {
    var sx = neck[0] + 1, sy = neck[1] + 5, t = now();
    g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 3.2;
    if (id === "rockband") { // a plastic guitar across the body, five coloured buttons on the neck
      g.save(); g.translate(sx - 2, sy + 14); g.rotate(-0.55);
      g.beginPath(); g.moveTo(-10, -5); g.quadraticCurveTo(-14, 0, -10, 6); g.quadraticCurveTo(-3, 9, 2, 4); g.lineTo(2, -3); g.quadraticCurveTo(-3, -9, -10, -5); paint(g, "#D21219", 1.2);
      g.beginPath(); g.rect(2, -1.6, 22, 3.2); paint(g, "#1d1d1d", 1);
      ["#047A3B", "#D21219", GOLD, "#3A9FD8", "#F07F1A"].forEach(function (c, i) { g.fillStyle = c; g.fillRect(15 + i * 1.8, -1.2, 1.4, 2.4); });
      g.restore();
      g.lineWidth = 3.2; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 10, sy + 2); g.lineTo(sx + 14, sy + 4); arm(g);
    } else if (id === "chaos") { // arms out, two blades swinging on chains, glowing orange
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 12, sy + 2); arm(g);
      [0, 1].forEach(function (i) {
        var a = t * 5 + i * Math.PI, bx = sx + 22 + Math.cos(a) * 12, by = sy + 4 + Math.sin(a) * 10;
        g.strokeStyle = "#5b5f66"; g.lineWidth = 1; g.setLineDash([1.6, 1.2]); g.beginPath(); g.moveTo(sx + 12, sy + 2); g.lineTo(bx, by); g.stroke(); g.setLineDash([]);
        g.save(); g.translate(bx, by); g.rotate(a + Math.PI / 2);
        g.beginPath(); g.moveTo(0, -8); g.quadraticCurveTo(4, -2, 0, 6); g.quadraticCurveTo(-2, 0, 0, -8); g.shadowColor = "#F07F1A"; g.shadowBlur = 6; paint(g, "#c9ccd1", 1); g.restore();
      });
    } else if (id === "pikachu") { // both hands, the card held up high in its plastic case (no picture copied)
      g.beginPath(); g.moveTo(sx - 9, sy - 26); g.lineTo(sx, sy - 2); g.lineTo(sx + 11, sy - 26); arm(g);
      var cx = sx + 1, cy = sy - 44;
      g.beginPath(); g.roundRect(cx - 9, cy - 4, 18, 22, 1.5); g.fillStyle = "rgba(220, 235, 245, .7)"; g.fill(); g.lineWidth = 1; g.stroke(); // the case
      g.beginPath(); g.rect(cx - 6.5, cy - 1, 13, 17); paint(g, GOLD, 0.8);
      g.beginPath(); g.rect(cx - 5, cy + 1, 10, 7); paint(g, "#fbf6e9", 0.6);
      g.fillStyle = "rgba(255,255,255,.9)"; var sp = (t * 1.5) % 1; g.beginPath(); g.arc(cx - 6 + sp * 14, cy - 2 + sp * 20, 1.2, 0, Math.PI * 2); g.fill(); // a glint
    } else if (id === "tommy") { // held out in front; confetti comes out of the barrel
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 8, sy + 8); g.lineTo(sx + 13, sy + 6); arm(g);
      var gx = sx + 6, gy = sy + 4;
      g.beginPath(); g.moveTo(gx - 8, gy + 1); g.lineTo(gx - 1, gy - 1); g.lineTo(gx - 1, gy + 3); g.lineTo(gx - 7, gy + 5); g.closePath(); paint(g, "#8a5a2b", 1); // stock
      g.beginPath(); g.rect(gx - 1, gy - 2, 16, 4); paint(g, "#2a2a2a", 1);
      g.beginPath(); g.rect(gx + 15, gy - 1, 8, 2); paint(g, "#2a2a2a", 0.8);
      g.beginPath(); g.arc(gx + 6, gy + 5, 4, 0, Math.PI * 2); paint(g, "#2a2a2a", 1); // the drum
      for (var c = 0; c < 6; c++) { var f = (t * 1.3 + c / 6) % 1; g.fillStyle = ["#D21219", GOLD, "#3A9FD8", "#047A3B", "#8B4FB0", "#F07F1A"][c]; g.globalAlpha = 1 - f; g.fillRect(gx + 24 + f * 26, gy - 2 + Math.sin(c * 7 + f * 6) * 6 * f, 2, 2); }
      g.globalAlpha = 1;
    } else if (id === "bucatini") { // a fork held up, one very long noodle hanging off it, swaying
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 8, sy - 4); g.lineTo(sx + 11, sy - 14); arm(g);
      g.lineWidth = 1.2; g.strokeStyle = "#8a8d94"; g.beginPath(); g.moveTo(sx + 11, sy - 12); g.lineTo(sx + 13, sy - 26); [-1.5, 0, 1.5].forEach(function (d) { g.moveTo(sx + 13 + d, sy - 26); g.lineTo(sx + 13 + d, sy - 31); }); g.stroke();
      g.strokeStyle = "#e8c36a"; g.lineWidth = 2; g.beginPath(); g.moveTo(sx + 13, sy - 28);
      for (var n = 1; n <= 12; n++) { var yy = sy - 28 + n * 6; g.lineTo(sx + 14 + Math.sin(n * 0.9 + t * 2) * (2 + n * 0.5), Math.min(yy, -2)); } g.stroke();
    } else if (id === "meatballs") { // a bowl held out in front, three meatballs (no meat)
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 13, sy + 5); arm(g);
      var mx = sx + 18, my = sy + 4;
      [[-4, -2], [0, -4], [4, -2]].forEach(function (d) { g.beginPath(); g.arc(mx + d[0], my + d[1], 2.6, 0, Math.PI * 2); paint(g, "#7b4a2a", 0.8); });
      g.beginPath(); g.moveTo(mx - 8, my - 1); g.quadraticCurveTo(mx, my + 9, mx + 8, my - 1); g.closePath(); paint(g, PAPER, 1);
    } else if (id === "crooner") { // microphone held out by the chin (in front of the face), notes floating out behind
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 10, sy + 4); g.lineTo(sx + 15, sy - 4); arm(g);
      g.lineWidth = 2.4; g.strokeStyle = "#2a2a2a"; g.beginPath(); g.moveTo(sx + 15, sy - 3); g.lineTo(sx + 16, sy - 10); g.stroke();
      g.beginPath(); g.arc(sx + 16.5, sy - 13, 3.2, 0, Math.PI * 2); paint(g, "#9aa0a8", 1);
      g.fillStyle = INK; for (var m = 0; m < 3; m++) { var q = (t * 0.6 + m / 3) % 1; g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(sx - 4 - q * 30, sy - 18 - q * 22 + Math.sin(q * 8) * 3, 2, 1.5, -0.4, 0, Math.PI * 2); g.fill(); g.fillRect(sx - 2.6 - q * 30, sy - 26 - q * 22 + Math.sin(q * 8) * 3, 1, 8); }
      g.globalAlpha = 1;
    }
    g.restore();
  }

  // ---- feet ----
  // Minimalist sandals (owner: "other hikers are jealous, but they fall off"): every 40 steps one comes off and is
  // left lying on the trail behind you for a few steps, then it's back on (Claude's numbers).
  /** @param {CanvasRenderingContext2D} g @param {number[][]} pts @param {string[]} wear @param {number} step */
  function feet(g, pts, wear, step) {
    if (!has(wear, "sandals")) return;
    var off = step % 40 < 6, lost = step % 2; // which foot loses it
    g.save(); g.lineCap = "round";
    pts.forEach(function (f, i) {
      if (off && i === lost) return;
      g.strokeStyle = "#8a5a2b"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(f[0] - 4, f[1] + 1); g.lineTo(f[0] + 7, f[1] + 1); g.stroke();
      g.strokeStyle = INK; g.lineWidth = 0.8; g.beginPath(); g.moveTo(f[0] + 1, f[1] + 1); g.lineTo(f[0] - 1, f[1] - 3); g.stroke();
    });
    if (off) { var x = -16 - (step % 40) * 5; g.strokeStyle = "#8a5a2b"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 5, 1); g.lineTo(x + 5, 1); g.stroke(); }
    g.restore();
  }

  // ---- friends behind you ----
  /** Rex, the ghost: a see-through sheet floating behind you, bobbing.
   * @param {CanvasRenderingContext2D} g @param {(ft: number) => [number, number]} xy @param {number} ftNow @param {string[]} wear */
  function follow(g, xy, ftNow, wear) {
    if (!has(wear, "rex")) return;
    var p = xy(ftNow - 30), bob = Math.sin(now() * 2.5) * 3, t = now();
    g.save(); g.translate(p[0], p[1] - 30 + bob); g.globalAlpha = 0.6;
    g.beginPath(); g.moveTo(-9, 10); g.lineTo(-9, -4); g.arc(0, -4, 9, Math.PI, 0);
    g.lineTo(9, 10); for (var i = 0; i < 4; i++) g.quadraticCurveTo(9 - i * 4.5 - 2.25, 10 + (i % 2 ? -3 : 3) * Math.sin(t * 4), 9 - (i + 1) * 4.5, 10);
    g.closePath(); g.fillStyle = PAPER; g.fill(); g.strokeStyle = "#8a8d94"; g.lineWidth = 1.2; g.stroke();
    g.globalAlpha = 0.85; g.fillStyle = INK; g.beginPath(); g.ellipse(-3, -5, 1.4, 2, 0, 0, Math.PI * 2); g.ellipse(3.5, -5, 1.4, 2, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  return { has: has, sleeve: sleeve, legs: legs, noPack: noPack, tent: tent, head: head, body: body, back: back, held: held, mine: mine, hands: hands, feet: feet, follow: follow };
})();
