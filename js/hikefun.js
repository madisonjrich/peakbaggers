// @ts-check
// HIKING SIMULATOR: THE NEW ACCESSORIES (owner approved the list Dec 13 2026): hats, face things, outfits, shoes,
// things on your back, things in your hands, and friends (on your shoulder, or walking behind you). Drawn in the
// hiker's frame ((0, 0) = the boots, neck [0, -46], hip [0, -24]) except follow(), which uses the side view's
// feet -> screen. Shapes and colours are Claude's.
var HikeFun = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", GOLD = "#E8B10E", BROWN = "#8a5a2b";
  /** @param {string[]} wear @param {string} id */
  function has(wear, id) { return wear.indexOf(id) >= 0; }
  /** @param {CanvasRenderingContext2D} g @param {string} fill @param {number} [lw] */
  function paint(g, fill, lw) { g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = lw || 1.2; g.stroke(); }
  /** something slow and smooth to move by, in seconds */
  function now() { return performance.now() / 1000; }

  // ---- head ----
  /** @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number} hx @param {number} hy @param {number} rad @param {number} top */
  function head(g, wear, hx, hy, rad, top) {
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    if (has(wear, "cowboy")) {
      g.beginPath(); g.ellipse(hx, top + 3, rad + 9, 2.6, 0, 0, Math.PI * 2); paint(g, BROWN);
      g.beginPath(); g.moveTo(hx - rad + 1, top + 3); g.lineTo(hx - rad + 2, top - 7); g.quadraticCurveTo(hx, top - 4, hx + rad - 2, top - 7); g.lineTo(hx + rad - 1, top + 3); g.closePath(); paint(g, BROWN);
    }
    if (has(wear, "viking")) {
      g.beginPath(); g.arc(hx, hy, rad + 1.5, Math.PI, 0); g.closePath(); paint(g, "#9aa0a8");
      g.fillStyle = "#9aa0a8"; g.fillRect(hx - rad - 1.5, hy - 2, 2 * rad + 3, 3); g.strokeRect(hx - rad - 1.5, hy - 2, 2 * rad + 3, 3);
      [-1, 1].forEach(function (s) { g.beginPath(); g.moveTo(hx + s * rad * 0.8, hy - rad * 0.6); g.quadraticCurveTo(hx + s * (rad + 10), hy - rad, hx + s * (rad + 7), hy - rad - 12); g.quadraticCurveTo(hx + s * (rad + 4), hy - rad - 2, hx + s * rad * 0.4, hy - rad * 0.9); g.closePath(); paint(g, "#f4efe2"); });
    }
    if (has(wear, "pirate")) {
      g.beginPath(); g.moveTo(hx - rad - 6, top + 4); g.quadraticCurveTo(hx, top - 14, hx + rad + 6, top + 4); g.quadraticCurveTo(hx, top - 1, hx - rad - 6, top + 4); paint(g, "#111");
      g.fillStyle = PAPER; g.beginPath(); g.arc(hx, top - 3, 1.8, 0, Math.PI * 2); g.fill(); // the skull, very small
    }
    if (has(wear, "wizard")) {
      g.beginPath(); g.moveTo(hx - rad - 1, top + 3); g.lineTo(hx + 6, top - rad * 3.2); g.lineTo(hx + rad + 1, top + 3); g.closePath(); paint(g, "#3F4AA8");
      g.beginPath(); g.ellipse(hx, top + 3, rad + 5, 2, 0, 0, Math.PI * 2); paint(g, "#3F4AA8");
      g.fillStyle = "#F8BA0F"; [[0, -0.9], [2, -1.9], [-1.5, -1.5]].forEach(function (s) { star(g, hx + s[0] * rad * 0.5, top + s[1] * rad, 1.8); });
    }
    if (has(wear, "unicorn")) {
      var L = rad * 2.2, W = rad * 0.45;
      g.save(); g.translate(hx + rad * 0.5, hy - rad * 0.8); g.rotate(0.5);
      g.beginPath(); g.moveTo(-W, 0); g.lineTo(0, -L); g.lineTo(W, 0); g.closePath(); paint(g, PAPER);
      var cols = ["#D21219", "#F8BA0F", "#047A3B", "#3A9FD8"];
      g.save(); g.clip(); for (var i = 0; i < 4; i++) { g.strokeStyle = cols[i]; g.lineWidth = L / 9; g.beginPath(); g.moveTo(-W, -L * (0.1 + i * 0.2)); g.lineTo(W, -L * (0.2 + i * 0.2)); g.stroke(); } g.restore();
      g.beginPath(); g.moveTo(-W, 0); g.lineTo(0, -L); g.lineTo(W, 0); g.closePath(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke();
      g.restore();
    }
    if (has(wear, "crown")) {
      g.beginPath(); g.moveTo(hx - rad + 1, top + 3); g.lineTo(hx - rad + 1, top - 5); g.lineTo(hx - rad * 0.5, top - 1); g.lineTo(hx, top - 7); g.lineTo(hx + rad * 0.5, top - 1); g.lineTo(hx + rad - 1, top - 5); g.lineTo(hx + rad - 1, top + 3); g.closePath(); paint(g, GOLD);
      g.fillStyle = "#D21219"; g.beginPath(); g.arc(hx, top, 1.3, 0, Math.PI * 2); g.fill();
    }
    if (has(wear, "canoe")) { // upside down on your head, as on a carry
      g.beginPath(); g.moveTo(hx - 52, top - 2); g.quadraticCurveTo(hx - 40, top - 12, hx, top - 12); g.quadraticCurveTo(hx + 40, top - 12, hx + 52, top - 2); g.lineTo(hx - 52, top - 2); paint(g, "#D21219", 1.5);
      g.strokeStyle = "#8a1010"; g.beginPath(); g.moveTo(hx - 46, top - 5); g.lineTo(hx + 46, top - 5); g.stroke(); // gunwale
    }
    g.restore();
  }
  /** a little five-point star @param {CanvasRenderingContext2D} g @param {number} x @param {number} y @param {number} r */
  function star(g, x, y, r) {
    g.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fill();
  }

  // ---- face ----
  /** @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number} hx @param {number} hy @param {number} rad */
  function face(g, wear, hx, hy, rad) {
    g.save();
    if (has(wear, "bugnet")) { // a mesh hood over the whole head
      g.beginPath(); g.arc(hx, hy, rad + 3, 0, Math.PI * 2); g.fillStyle = "rgba(60, 70, 60, .28)"; g.fill();
      g.save(); g.clip(); g.strokeStyle = "rgba(0, 0, 0, .45)"; g.lineWidth = 0.6; g.beginPath();
      for (var d = -rad - 4; d <= rad + 4; d += 2.2) { g.moveTo(hx + d, hy - rad - 4); g.lineTo(hx + d, hy + rad + 4); g.moveTo(hx - rad - 4, hy + d); g.lineTo(hx + rad + 4, hy + d); }
      g.stroke(); g.restore();
      g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.arc(hx, hy, rad + 3, 0, Math.PI * 2); g.stroke();
    }
    if (has(wear, "clava")) { // dark wool all over, a slot for the eyes
      g.beginPath(); g.arc(hx, hy, rad + 1, 0, Math.PI * 2); g.rect(hx - rad * 0.2, hy - rad * 0.45, rad * 1.3, rad * 0.4);
      g.fillStyle = "#2b2b33"; g.fill("evenodd");
    }
    if (has(wear, "stache")) {
      var x = hx + rad * 0.55, y = hy + rad * 0.25;
      g.fillStyle = "#3a2410"; g.beginPath(); g.moveTo(x - 4, y); g.quadraticCurveTo(x - 1, y - 3, x + 1, y - 0.5); g.quadraticCurveTo(x + 4, y - 3, x + 7, y + 1); g.quadraticCurveTo(x + 3, y + 1, x + 1, y + 0.6); g.quadraticCurveTo(x - 1, y + 2, x - 4, y); g.fill();
    }
    g.restore();
  }

  // ---- outfits ----
  /** sleeve colour from an outfit, or "" @param {string[]} wear */
  function sleeve(wear) { return has(wear, "hero") ? "#2d5bd1" : has(wear, "tux") ? "#1d1d1d" : ""; }
  /** @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number[]} hip @param {number[]} neck @param {number} step */
  function body(g, wear, hip, neck, step) {
    g.save(); g.lineJoin = "round";
    if (has(wear, "kilt")) {
      g.beginPath(); g.moveTo(hip[0] - 5, hip[1] - 1); g.lineTo(hip[0] + 5, hip[1] - 1); g.lineTo(hip[0] + 9 + (step % 2 ? 1 : -1), hip[1] + 11); g.lineTo(hip[0] - 9, hip[1] + 11); g.closePath();
      paint(g, "#047A3B");
      g.save(); g.clip(); g.strokeStyle = "#D21219"; g.lineWidth = 1; g.beginPath(); for (var i = -10; i <= 10; i += 4) { g.moveTo(hip[0] + i, hip[1] - 2); g.lineTo(hip[0] + i, hip[1] + 12); } g.moveTo(hip[0] - 10, hip[1] + 4); g.lineTo(hip[0] + 10, hip[1] + 4); g.stroke(); g.restore();
    }
    if (has(wear, "tutu")) {
      var b = step % 2 ? 1 : -1;
      g.beginPath(); g.ellipse(hip[0], hip[1] + 2, 13, 4 + b * 0.6, 0, 0, Math.PI * 2); paint(g, "#F4A6C8");
      g.beginPath(); g.ellipse(hip[0], hip[1] + 0.5, 9, 2.6, 0, 0, Math.PI * 2); paint(g, "#F9C9DD");
    }
    if (has(wear, "tux")) { // a jacket over the body, white shirt front, bow tie
      g.beginPath(); g.roundRect(neck[0] - 5, neck[1] + 1, 10, hip[1] - neck[1] + 3, 3); paint(g, "#1d1d1d");
      g.beginPath(); g.moveTo(neck[0] + 1, neck[1] + 1); g.lineTo(neck[0] + 5, neck[1] + 1); g.lineTo(neck[0] + 3, neck[1] + 12); g.closePath(); g.fillStyle = PAPER; g.fill();
      g.fillStyle = INK; g.beginPath(); g.moveTo(neck[0] + 3, neck[1] + 2); g.lineTo(neck[0] + 7, neck[1] - 0.5); g.lineTo(neck[0] + 7, neck[1] + 4.5); g.closePath(); g.moveTo(neck[0] + 3, neck[1] + 2); g.lineTo(neck[0] - 1, neck[1] - 0.5); g.lineTo(neck[0] - 1, neck[1] + 4.5); g.closePath(); g.fill();
    }
    if (has(wear, "hero")) { // a short red cape and an H on the chest (the arms and legs are blue sleeves)
      var w = step % 2 ? 2 : -2;
      g.beginPath(); g.moveTo(neck[0] - 1, neck[1] + 1); g.quadraticCurveTo(neck[0] - 14, neck[1] + 10 + w, hip[0] - 18, hip[1] + 2); g.lineTo(hip[0] - 6, hip[1]); g.closePath(); paint(g, "#D21219");
      g.beginPath(); g.roundRect(neck[0] - 4.5, neck[1] + 1, 9, hip[1] - neck[1] + 1, 3); paint(g, "#2d5bd1");
      g.strokeStyle = "#F8BA0F"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(neck[0] - 2, neck[1] + 5); g.lineTo(neck[0] - 2, neck[1] + 11); g.moveTo(neck[0] + 2, neck[1] + 5); g.lineTo(neck[0] + 2, neck[1] + 11); g.moveTo(neck[0] - 2, neck[1] + 8); g.lineTo(neck[0] + 2, neck[1] + 8); g.stroke();
    }
    g.restore();
  }
  /** blue legs and body for the superhero suit @param {string[]} wear */
  function legs(wear) { return has(wear, "hero") ? "#2d5bd1" : has(wear, "tux") ? "#1d1d1d" : ""; }

  // ---- feet ----
  /** @param {CanvasRenderingContext2D} g @param {number[][]} pts @param {string[]} wear */
  function feet(g, pts, wear) {
    if (!has(wear, "clown") && !has(wear, "gold")) return;
    g.save();
    pts.forEach(function (f) {
      var x = f[0], y = f[1];
      if (has(wear, "clown")) { g.beginPath(); g.ellipse(x + 9, y - 2, 15, 4, 0, 0, Math.PI * 2); paint(g, "#D21219"); }
      else { g.beginPath(); g.moveTo(x - 3, y - 9); g.lineTo(x + 2, y - 9); g.lineTo(x + 3, y - 3); g.lineTo(x + 10, y - 2); g.lineTo(x + 10, y + 1); g.lineTo(x - 4, y + 1); g.closePath(); paint(g, GOLD); }
    });
    g.restore();
  }

  // ---- on your back (drawn on top of the pack) ----
  /** @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number[]} neck @param {number} step */
  function back(g, wear, neck, step) {
    var x = neck[0], y = neck[1];
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    if (has(wear, "chair")) { // a folded camp chair strapped on
      g.beginPath(); g.roundRect(x - 26, y - 4, 7, 26, 2); paint(g, "#3A9FD8");
      g.strokeStyle = "#5b5f66"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 27, y - 6); g.lineTo(x - 18, y + 24); g.moveTo(x - 18, y - 6); g.lineTo(x - 27, y + 24); g.stroke();
    }
    if (has(wear, "hammock")) { // rolled up on top of the pack, a loose end swinging
      g.beginPath(); g.roundRect(x - 22, y - 6, 18, 6, 3); paint(g, "#047A3B");
      g.strokeStyle = "#047A3B"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 22, y - 3); g.quadraticCurveTo(x - 30, y + 2 + (step % 2 ? 3 : -1), x - 28, y + 10); g.stroke();
    }
    if (has(wear, "jetpack")) { // two tanks and little flames (looks only)
      g.beginPath(); g.roundRect(x - 27, y, 6, 20, 3); paint(g, "#9aa0a8"); g.beginPath(); g.roundRect(x - 22, y, 6, 20, 3); paint(g, "#9aa0a8");
      var fl = 5 + Math.sin(now() * 20) * 2;
      g.fillStyle = "#F07F1A"; [-24, -19].forEach(function (dx) { g.beginPath(); g.moveTo(x + dx - 2.5, y + 20); g.lineTo(x + dx, y + 20 + fl); g.lineTo(x + dx + 2.5, y + 20); g.closePath(); g.fill(); });
    }
    if (has(wear, "bubbles")) { // a small machine, bubbles drifting up and back
      g.beginPath(); g.roundRect(x - 26, y + 2, 10, 9, 2); paint(g, "#8B4FB0");
      g.strokeStyle = "rgba(58, 159, 216, .8)"; g.lineWidth = 1;
      for (var i = 0; i < 7; i++) { var f = (now() * 0.45 + i / 7) % 1; g.globalAlpha = 1 - f; g.beginPath(); g.arc(x - 28 - f * 40 + Math.sin(f * 9 + i) * 4, y + 2 - f * 50, 2.5 + (i % 3), 0, Math.PI * 2); g.stroke(); }
      g.globalAlpha = 1;
    }
    g.restore();
  }

  // ---- in your hands (instead of the pole) ----
  var HELD = ["poles", "cone", "boombox", "map", "disco", "trophy"];
  /** which hand-held item, if any @param {string[]} wear */
  function held(wear) { return HELD.filter(function (id) { return has(wear, id); })[0] || ""; }
  /** Arms and the thing in them. stroke(col) strokes an arm path in the sleeve colour. @param {CanvasRenderingContext2D} g @param {string} id @param {number[]} neck @param {number} stride @param {(g: CanvasRenderingContext2D) => void} arm */
  function hands(g, id, neck, stride, arm) {
    var sx = neck[0] + 1, sy = neck[1] + 5;
    g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 3.2;
    if (id === "poles") { // a pole in each hand, swinging opposite ways
      [stride, -stride].forEach(function (s) {
        var hx = sx + 3 - s * 6, hy = sy + 11;
        g.lineWidth = 3.2; g.beginPath(); g.moveTo(sx, sy); g.lineTo(hx, hy); arm(g);
        g.lineWidth = 1.4; g.beginPath(); g.moveTo(hx, hy - 2); g.lineTo(hx + 5 - s * 4, 1); g.stroke();
      });
    } else if (id === "trophy") { // both hands, held overhead
      g.beginPath(); g.moveTo(sx - 9, sy - 26); g.lineTo(sx, sy - 2); g.lineTo(sx + 11, sy - 26); arm(g);
      var tx = sx + 1, ty = sy - 30;
      g.beginPath(); g.moveTo(tx - 9, ty - 16); g.lineTo(tx + 9, ty - 16); g.quadraticCurveTo(tx + 8, ty - 4, tx + 2, ty - 2); g.lineTo(tx + 2, ty + 2); g.lineTo(tx - 2, ty + 2); g.lineTo(tx - 2, ty - 2); g.quadraticCurveTo(tx - 8, ty - 4, tx - 9, ty - 16); g.closePath(); paint(g, GOLD);
      g.beginPath(); g.rect(tx - 5, ty + 2, 10, 4); paint(g, "#5b3a1c");
    } else if (id === "disco") { // one arm up, the ball on a stick, sparkles turning slowly
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 8, sy - 12); g.lineTo(sx + 12, sy - 26); arm(g);
      g.lineWidth = 1.4; g.beginPath(); g.moveTo(sx + 12, sy - 22); g.lineTo(sx + 14, sy - 46); g.stroke();
      g.beginPath(); g.arc(sx + 14, sy - 52, 7, 0, Math.PI * 2); paint(g, "#cfd3da");
      g.save(); g.clip(); g.strokeStyle = "#8a8d94"; g.lineWidth = 0.7; g.beginPath(); for (var k = -7; k <= 7; k += 2.8) { g.moveTo(sx + 7, sy - 52 + k); g.lineTo(sx + 21, sy - 52 + k); g.moveTo(sx + 14 + k + (now() * 3) % 2.8, sy - 59); g.lineTo(sx + 14 + k + (now() * 3) % 2.8, sy - 45); } g.stroke(); g.restore();
    } else if (id === "boombox") { // up on the shoulder, notes coming out
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 9, sy - 2); g.lineTo(sx + 6, sy - 10); arm(g);
      var bx = sx - 4, by = sy - 22;
      g.beginPath(); g.roundRect(bx, by, 20, 11, 2); paint(g, "#5b5f66");
      g.fillStyle = "#1d1d1d"; g.beginPath(); g.arc(bx + 5, by + 6, 3, 0, Math.PI * 2); g.arc(bx + 15, by + 6, 3, 0, Math.PI * 2); g.fill();
      g.fillStyle = INK; for (var n = 0; n < 2; n++) { var f = (now() * 0.7 + n / 2) % 1; g.globalAlpha = 1 - f; g.beginPath(); g.ellipse(bx + 24 + f * 12, by - f * 22, 2, 1.5, -0.4, 0, Math.PI * 2); g.fill(); g.fillRect(bx + 25.4 + f * 12, by - 8 - f * 22, 1, 8); }
      g.globalAlpha = 1;
    } else { // map or cone: both arms out in front, the thing at the hands
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 13, sy + 5); arm(g);
      var hx2 = sx + 15, hy2 = sy + 4;
      if (id === "map") { // a huge map held open, folds showing
        g.beginPath(); g.rect(hx2 - 2, hy2 - 30, 26, 34); paint(g, "#f3ead2");
        g.strokeStyle = "#b9ab88"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(hx2 + 6.6, hy2 - 30); g.lineTo(hx2 + 6.6, hy2 + 4); g.moveTo(hx2 + 15.3, hy2 - 30); g.lineTo(hx2 + 15.3, hy2 + 4); g.moveTo(hx2 - 2, hy2 - 13); g.lineTo(hx2 + 24, hy2 - 13); g.stroke();
        g.strokeStyle = "#047A3B"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(hx2 + 2, hy2 - 4); g.quadraticCurveTo(hx2 + 10, hy2 - 24, hx2 + 20, hy2 - 22); g.stroke(); // a trail on it
      } else { // a Stewart's cone, two scoops
        g.beginPath(); g.moveTo(hx2 - 3, hy2 - 4); g.lineTo(hx2 + 3, hy2 - 4); g.lineTo(hx2, hy2 + 6); g.closePath(); paint(g, "#d9a55b");
        g.beginPath(); g.arc(hx2, hy2 - 7, 4, 0, Math.PI * 2); paint(g, "#f6e7c8"); g.beginPath(); g.arc(hx2, hy2 - 13, 4, 0, Math.PI * 2); paint(g, "#7b4a2a");
      }
    }
    g.restore();
  }

  // ---- friends ----
  /** on your shoulder: the chipmunk or the parrot @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number[]} neck @param {number} step */
  function shoulder(g, wear, neck, step) {
    var x = neck[0] - 9, y = neck[1] + 3, bob = step % 2 ? -0.6 : 0.6; // on top of the pack's shoulder strap, behind the head
    g.save(); g.lineJoin = "round";
    if (has(wear, "chipmunk")) {
      g.beginPath(); g.ellipse(x - 1, y - 4 + bob, 4.5, 3.2, -0.2, 0, Math.PI * 2); paint(g, "#9a6a3a", 1);
      g.beginPath(); g.arc(x + 3.5, y - 6.5 + bob, 2.4, 0, Math.PI * 2); paint(g, "#9a6a3a", 1);
      g.beginPath(); g.moveTo(x - 5, y - 4 + bob); g.quadraticCurveTo(x - 10, y - 10, x - 7, y - 13); g.strokeStyle = "#9a6a3a"; g.lineWidth = 2.4; g.stroke(); // tail up
      g.strokeStyle = INK; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x - 4, y - 5 + bob); g.lineTo(x + 2, y - 6 + bob); g.stroke(); // a stripe
    }
    if (has(wear, "parrot")) {
      g.beginPath(); g.ellipse(x, y - 6 + bob, 3.6, 5.5, 0.3, 0, Math.PI * 2); paint(g, "#D21219", 1);
      g.beginPath(); g.arc(x + 2, y - 11 + bob, 2.8, 0, Math.PI * 2); paint(g, "#D21219", 1);
      g.fillStyle = "#F8BA0F"; g.beginPath(); g.moveTo(x + 4.5, y - 11.5 + bob); g.lineTo(x + 7, y - 10 + bob); g.lineTo(x + 4.5, y - 9.5 + bob); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(x - 2, y - 4 + bob); g.lineTo(x - 7, y + 6); g.lineTo(x - 3, y + 5); g.closePath(); paint(g, "#047A3B", 1); // tail
      g.beginPath(); g.ellipse(x - 1, y - 6 + bob, 2, 4, 0.3, 0, Math.PI * 2); paint(g, "#3A9FD8", 0.8); // wing
    }
    g.restore();
  }
  // Friends walking behind you on the trail: Little Loki (a little cat), the pack llama, the baby moose. Each sits a
  // set distance back and walks with your steps.
  /** @param {CanvasRenderingContext2D} g @param {(ft: number) => [number, number]} xy @param {number} ftNow @param {string[]} wear @param {number} step */
  function follow(g, xy, ftNow, wear, step) {
    if (has(wear, "beaver") || has(wear, "partyshark")) { doodlePet(g, xy, ftNow, has(wear, "beaver") ? "beaver" : "partyshark", step); return; }
    var who = has(wear, "loki") ? "loki" : has(wear, "llama") ? "llama" : has(wear, "babymoose") ? "babymoose" : "";
    if (!who) return;
    var back = who === "loki" ? 16 : who === "llama" ? 34 : 28, p = xy(ftNow - back), q = xy(ftNow - back + 3);
    g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
    g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK;
    var s = step % 2 ? 3 : -3;
    if (who === "loki") { // a little grey cat, tail up
      g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, -6); g.lineTo(-6 + s * 0.6, 0); g.moveTo(5, -6); g.lineTo(5 - s * 0.6, 0); g.stroke();
      g.beginPath(); g.ellipse(0, -8, 8, 4, 0, 0, Math.PI * 2); paint(g, "#6b6e75", 1.2);
      g.beginPath(); g.arc(9, -12, 3.6, 0, Math.PI * 2); paint(g, "#6b6e75", 1.2);
      g.fillStyle = "#6b6e75"; g.beginPath(); g.moveTo(7, -15); g.lineTo(7.5, -19); g.lineTo(9.5, -15.5); g.moveTo(10, -15.5); g.lineTo(12, -18.5); g.lineTo(12, -14); g.fill(); g.stroke();
      g.strokeStyle = "#6b6e75"; g.lineWidth = 2; g.beginPath(); g.moveTo(-7, -9); g.quadraticCurveTo(-14, -12, -12, -20); g.stroke();
    } else if (who === "llama") { // white llama with two bags, long neck
      g.lineWidth = 2.2; g.beginPath(); g.moveTo(-10, -18); g.lineTo(-10 + s, 0); g.moveTo(-5, -18); g.lineTo(-5 - s, 0); g.moveTo(7, -18); g.lineTo(7 - s, 0); g.moveTo(11, -18); g.lineTo(11 + s, 0); g.stroke();
      g.beginPath(); g.ellipse(0, -21, 14, 6, 0, 0, Math.PI * 2); paint(g, "#f4efe2", 1.6);
      g.beginPath(); g.moveTo(10, -24); g.lineTo(14, -44); g.lineTo(18, -44); g.lineTo(16, -24); g.closePath(); paint(g, "#f4efe2", 1.6);
      g.beginPath(); g.ellipse(18, -45, 5, 3, 0, 0, Math.PI * 2); paint(g, "#f4efe2", 1.4);
      g.beginPath(); g.moveTo(14, -47); g.lineTo(14, -52); g.moveTo(16, -47); g.lineTo(17, -52); g.lineWidth = 1.4; g.stroke();
      g.beginPath(); g.roundRect(-9, -26, 9, 10, 2); paint(g, "#D21219"); g.beginPath(); g.roundRect(1, -26, 8, 10, 2); paint(g, "#3A9FD8");
    } else { // a baby moose: brown, long legs, no antlers yet
      g.lineWidth = 2; g.beginPath(); g.moveTo(-8, -14); g.lineTo(-8 + s, 0); g.moveTo(-4, -14); g.lineTo(-4 - s, 0); g.moveTo(6, -14); g.lineTo(6 - s, 0); g.moveTo(9, -14); g.lineTo(9 + s, 0); g.stroke();
      g.beginPath(); g.ellipse(0, -17, 12, 5, 0, 0, Math.PI * 2); paint(g, "#6b4423", 1.4);
      g.beginPath(); g.moveTo(9, -19); g.lineTo(13, -26); g.lineTo(21, -24); g.lineTo(20, -21); g.lineTo(14, -21); g.closePath(); paint(g, "#6b4423", 1.4);
      g.beginPath(); g.moveTo(13, -26); g.lineTo(12, -30); g.lineTo(15, -27); g.lineWidth = 1.2; g.stroke(); // an ear
    }
    g.restore();
  }

  // The notebook pets (owner, Dec 15 2026: "the Beaver, Shark in Party Hat should be pets for the game as accessories"):
  // pen drawings from a crew notebook, cut out of the photo (img/sim/). The beaver waddles behind you, rocking side to
  // side with your steps; the shark swims a little above the trail, its body swaying. Sizes are Claude's.
  /** @type {Record<string, HTMLImageElement>} */ var pets = {};
  /** @param {string} id */
  function petImg(id) {
    if (!pets[id]) { pets[id] = new Image(); pets[id].src = "img/sim/" + (id === "beaver" ? "beaver" : "party-shark") + ".png"; }
    var im = pets[id]; return im.complete && im.naturalWidth ? im : null;
  }
  /** @param {CanvasRenderingContext2D} g @param {(ft: number) => [number, number]} xy @param {number} ftNow @param {string} id @param {number} step */
  function doodlePet(g, xy, ftNow, id, step) {
    var im = petImg(id);
    if (!im) return;
    var shark = id === "partyshark", back = shark ? 40 : 26, p = xy(ftNow - back), q = xy(ftNow - back + 3);
    var hgt = shark ? 34 : 44, w = im.naturalWidth / im.naturalHeight * hgt;
    g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
    if (shark) { g.translate(0, -24 - (step % 2) * 2); g.rotate(step % 2 ? 0.05 : -0.05); g.drawImage(im, -w / 2, -hgt / 2, w, hgt); }
    else { g.rotate(step % 2 ? 0.08 : -0.08); g.drawImage(im, -w * 0.6, -hgt, w, hgt); } // mirrored (owner, Dec 15 2026): tail out behind
    g.restore();
  }

  return { head: head, face: face, body: body, sleeve: sleeve, legs: legs, feet: feet, back: back, held: held, hands: hands, shoulder: shoulder, follow: follow };
})();
