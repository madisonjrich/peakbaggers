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
    if (has(wear, "viking")) { // sits higher, so the band is above the eyes (owner, Dec 17 2026: "Helmet needs to sit a little higher")
      hy -= rad * 0.4;
      g.beginPath(); g.arc(hx, hy, rad + 1.5, Math.PI, 0); g.closePath(); paint(g, "#9aa0a8");
      g.fillStyle = "#9aa0a8"; g.fillRect(hx - rad - 1.5, hy - 2, 2 * rad + 3, 3); g.strokeRect(hx - rad - 1.5, hy - 2, 2 * rad + 3, 3);
      [-1, 1].forEach(function (s) { g.beginPath(); g.moveTo(hx + s * rad * 0.8, hy - rad * 0.6); g.quadraticCurveTo(hx + s * (rad + 10), hy - rad, hx + s * (rad + 7), hy - rad - 12); g.quadraticCurveTo(hx + s * (rad + 4), hy - rad - 2, hx + s * rad * 0.4, hy - rad * 0.9); g.closePath(); paint(g, "#f4efe2"); });
      hy += rad * 0.4;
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
    if (has(wear, "disco")) { // floating over your head, turning; always moving, not only on steps (owner, Dec 17 2026:
      // "Disco ball should spin and float above you". Then: "show it a little higher, and look up how a disco ball actually
      // works. It should be little lights reflecting off the mirrored disco ball, not spinning colored dots"). A mirror
      // ball is covered in little flat mirrors; a spotlight shines on it and each mirror throws a small spot of light,
      // so as it turns the spots sweep round the room together. Here: rows of mirror tiles sliding round as it turns,
      // tiles catching the light (bright) as they pass the front, a few glints, and the spots (js/hikepseudo.js trail()).
      var t = now(), dx = hx - 4, dy = top - 30 + Math.sin(t * 2) * 2, R = 9, spin = (t * 0.25) % 1;
      g.strokeStyle = "#8a8d94"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(dx, dy - R); g.lineTo(dx, dy - R - 7); g.stroke(); // the hanger
      g.beginPath(); g.arc(dx, dy, R, 0, Math.PI * 2); paint(g, "#9ea3ab");
      g.save(); g.beginPath(); g.arc(dx, dy, R, 0, Math.PI * 2); g.clip();
      for (var row = -3; row <= 2; row++) { // six rows of tiles; each row's tiles slide sideways as the ball turns
        var y0 = dy + row * 3, wr = Math.sqrt(Math.max(0, R * R - (y0 + 1.5 - dy) * (y0 + 1.5 - dy)));
        for (var c2 = 0; c2 < 8; c2++) {
          var u = ((c2 + spin * 8 + (row % 2) * 0.5) / 8) % 1 * Math.PI, x0 = dx - Math.cos(u) * wr, x1 = dx - Math.cos(Math.min(Math.PI, u + Math.PI / 8)) * wr;
          var lit = Math.sin(u) * (0.5 + 0.5 * HikeArt.noise(c2 * 7 + row * 13)); // facing you and catching the light
          g.fillStyle = "rgb(" + [0, 0, 0].map(function () { return Math.round(150 + 105 * lit); }).join(",") + ")";
          g.fillRect(x0 + 0.3, y0 + 0.3, Math.max(0, x1 - x0 - 0.6), 2.4);
        }
      }
      g.restore();
      g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.arc(dx, dy, R, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = "#ffffff"; g.lineWidth = 1; // two glints, twinkling
      [[-3, -4, 0], [4, 2, 1.7]].forEach(function (gl) {
        var k = Math.max(0, Math.sin(t * 3 + gl[2])) * 3.5;
        if (k < 0.5) return;
        g.beginPath(); g.moveTo(dx + gl[0] - k, dy + gl[1]); g.lineTo(dx + gl[0] + k, dy + gl[1]); g.moveTo(dx + gl[0], dy + gl[1] - k); g.lineTo(dx + gl[0], dy + gl[1] + k); g.stroke();
      });
    }
    if (has(wear, "crown")) {
      g.beginPath(); g.moveTo(hx - rad + 1, top + 3); g.lineTo(hx - rad + 1, top - 5); g.lineTo(hx - rad * 0.5, top - 1); g.lineTo(hx, top - 7); g.lineTo(hx + rad * 0.5, top - 1); g.lineTo(hx + rad - 1, top - 5); g.lineTo(hx + rad - 1, top + 3); g.closePath(); paint(g, GOLD);
      g.fillStyle = "#D21219"; g.beginPath(); g.arc(hx, top, 1.3, 0, Math.PI * 2); g.fill();
    }
    if (has(wear, "canoe")) { // upside down on your head, as on a carry: deeper, tipped back (front end up), held up by
      // both hands (js/hikehiker.js) (owner, Dec 17 2026: "put the hands up to carry it. Make it a slightly deeper canoe and tipped back slightly")
      // Wooden, tipped back further (owner, Dec 17 2026: "Make the canoe wooden and tilt back a little more"): a cedar
      // strip canoe, honey wood with the strips showing and darker gunwales (shades are Claude's call)
      g.save(); g.translate(hx, top); g.rotate(-0.22);
      g.beginPath(); g.moveTo(-54, 0); g.quadraticCurveTo(-44, -19, 0, -19); g.quadraticCurveTo(44, -19, 54, 0); g.lineTo(-54, 0); paint(g, "#c08a4e", 1.5);
      g.save(); g.clip(); g.strokeStyle = "#9a6a35"; g.lineWidth = 0.8; // the strips, following the hull
      for (var k = 1; k <= 4; k++) { var d = k * 3.6; g.beginPath(); g.moveTo(-54, 0); g.quadraticCurveTo(-44, -19 + d, 0, -19 + d); g.quadraticCurveTo(44, -19 + d, 54, 0); g.stroke(); }
      g.restore();
      g.strokeStyle = "#5a3a1a"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-52, -1.5); g.lineTo(52, -1.5); g.stroke(); // gunwale
      g.restore();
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
    g.restore();
  }

  // ---- outfits ----
  /** sleeve colour from an outfit, or "" @param {string[]} wear */
  function sleeve(wear) { return has(wear, "tux") ? "#1d1d1d" : ""; } // (superhero suit deleted, owner Dec 17 2026)
  /** @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number[]} hip @param {number[]} neck @param {number} step */
  function body(g, wear, hip, neck, step) {
    g.save(); g.lineJoin = "round";
    if (has(wear, "kilt")) {
      g.beginPath(); g.moveTo(hip[0] - 5, hip[1] - 1); g.lineTo(hip[0] + 5, hip[1] - 1); g.lineTo(hip[0] + 9 + (step % 2 ? 1 : -1), hip[1] + 11); g.lineTo(hip[0] - 9, hip[1] + 11); g.closePath();
      paint(g, "#047A3B");
      g.save(); g.clip(); g.strokeStyle = "#D21219"; g.lineWidth = 1; g.beginPath(); for (var i = -10; i <= 10; i += 4) { g.moveTo(hip[0] + i, hip[1] - 2); g.lineTo(hip[0] + i, hip[1] + 12); } g.moveTo(hip[0] - 10, hip[1] + 4); g.lineTo(hip[0] + 10, hip[1] + 4); g.stroke(); g.restore();
    }
    if (has(wear, "tutu")) { // fluffy and pleated: two layers of tulle flaring out from the waist, scalloped edges, pleat
      // lines (owner, Dec 17 2026: "Tutu looks like a disc. It needs to be fluffy. Pleated")
      var b = step % 2 ? 1 : -1;
      /** @type {[number, number, string][]} */ var layers = [[16, 9, "#F4A6C8"], [13, 6, "#F9C9DD"]];
      layers.forEach(function (L) {
        var R = L[0] + b * 0.5, dn = L[1], x0 = hip[0], y0 = hip[1] - 1, n = 8, k;
        g.beginPath(); g.moveTo(x0 - 6, y0);
        g.lineTo(x0 - R, y0 + dn - 2);
        for (k = 0; k < n; k++) { var xa = x0 - R + (2 * R / n) * k, xb = xa + 2 * R / n; g.quadraticCurveTo((xa + xb) / 2, y0 + dn + 3, xb, y0 + dn - 2); } // fluffy scallops
        g.lineTo(x0 + 6, y0); g.closePath(); paint(g, L[2], 1);
        g.save(); g.clip(); g.strokeStyle = "rgba(200, 80, 140, .55)"; g.lineWidth = 0.7; g.beginPath(); // pleats fanning out
        for (k = -3; k <= 3; k++) { g.moveTo(x0 + k * 1.6, y0); g.lineTo(x0 + k * R / 3.2, y0 + dn + 2); }
        g.stroke(); g.restore();
      });
      g.beginPath(); g.roundRect(hip[0] - 6, hip[1] - 2.5, 12, 3, 1.2); paint(g, "#F4A6C8", 0.8); // the waistband
    }
    if (has(wear, "tux")) { // a black jacket, a wide white shirt front with black lapels, a big bow tie (owner, Dec 17 2026:
      // "a bow tie and white shirt need to be visible"); dress shoes in feet()
      g.beginPath(); g.roundRect(neck[0] - 5.5, neck[1] + 1, 11, hip[1] - neck[1] + 3, 3); paint(g, "#1d1d1d");
    }
    g.restore();
  }
  /** The tuxedo's white shirt front and bow tie, drawn over the arms so they always show (owner, Dec 17 2026: "a bow tie
   * and white shirt need to be visible"), a little below the photo head. @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number[]} neck */
  function tuxFront(g, wear, neck) {
    if (!has(wear, "tux")) return;
    g.save();
      g.fillStyle = PAPER; g.beginPath(); g.moveTo(neck[0] - 2.5, neck[1] + 3); g.lineTo(neck[0] + 6, neck[1] + 3); g.lineTo(neck[0] + 2, neck[1] + 17); g.closePath(); g.fill(); // shirt front (a V)
      g.fillStyle = INK; [8, 11, 14].forEach(function (yy) { g.beginPath(); g.arc(neck[0] + 1.9, neck[1] + yy, 0.6, 0, Math.PI * 2); g.fill(); }); // studs
      var bx = neck[0] + 1.8, by = neck[1] + 4.5; // the bow tie
      g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - 4.5, by - 2.6); g.lineTo(bx - 4.5, by + 2.6); g.closePath(); g.moveTo(bx, by); g.lineTo(bx + 4.5, by - 2.6); g.lineTo(bx + 4.5, by + 2.6); g.closePath(); g.fill();
      g.beginPath(); g.arc(bx, by, 1.1, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  /** black legs for the tuxedo @param {string[]} wear */
  function legs(wear) { return has(wear, "tux") ? "#1d1d1d" : ""; }

  // ---- feet ----
  /** @param {CanvasRenderingContext2D} g @param {number[][]} pts @param {string[]} wear */
  function feet(g, pts, wear) {
    if (!has(wear, "clown") && !has(wear, "gold") && !has(wear, "tux")) return;
    g.save();
    pts.forEach(function (f) {
      var x = f[0], y = f[1];
      if (has(wear, "clown")) { // proper clown shoes (owner, Dec 17 2026: "clown shoes don't look like clown shoes"): very long,
        // a huge round bulb of a toe, a thick white sole, yellow laces
        g.beginPath(); g.moveTo(x - 5, y + 1.5); g.lineTo(x + 24, y + 1.5); g.quadraticCurveTo(x + 27, y + 1.5, x + 27, y - 1); g.lineTo(x - 5, y - 1); g.closePath(); paint(g, PAPER, 1); // the sole
        g.beginPath(); g.moveTo(x - 5, y - 1); g.lineTo(x - 5, y - 6); g.quadraticCurveTo(x + 2, y - 8, x + 9, y - 6); // heel and ankle
        g.quadraticCurveTo(x + 13, y - 12, x + 20, y - 12); g.quadraticCurveTo(x + 28, y - 11, x + 27, y - 4); g.quadraticCurveTo(x + 26, y - 1, x + 22, y - 1); g.closePath(); paint(g, "#D21219", 1.1); // the big bulb toe
        g.strokeStyle = GOLD; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x + 3, y - 7); g.lineTo(x + 7, y - 5); g.moveTo(x + 4, y - 4.5); g.lineTo(x + 8, y - 7.5); g.stroke(); // laces
        g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.ellipse(x + 21, y - 9, 2.4, 1.2, -0.3, 0, Math.PI * 2); g.fill(); // shine
      }
      else if (has(wear, "tux")) { // shiny black dress shoes, pointed toe, a low heel (owner, Dec 17 2026: "dress shoes, not rounded feet")
        g.beginPath(); g.moveTo(x - 5.5, y + 1); g.lineTo(x - 5.5, y - 4); g.lineTo(x + 1, y - 5); g.quadraticCurveTo(x + 6, y - 3.5, x + 11, y - 0.5); g.lineTo(x + 11, y + 1); g.closePath(); paint(g, "#111", 1);
        g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(x + 4, y - 2.6, 3, 0.9); // the shine
      }
      else { // golden boots, shimmering (owner, Dec 17 2026: "Golden boots need to shimmer more"): a band of light sweeps
        // across each boot and little sparkles twinkle round them, always (not only on steps)
        var path = function () { g.beginPath(); g.moveTo(x - 3, y - 9); g.lineTo(x + 2, y - 9); g.lineTo(x + 3, y - 3); g.lineTo(x + 10, y - 2); g.lineTo(x + 10, y + 1); g.lineTo(x - 4, y + 1); g.closePath(); };
        path(); paint(g, GOLD);
        var tt = now(), sw = ((tt * 1.3 + x * 0.01) % 1.4) * 24 - 8; // the sweep, left to right, every second or so
        g.save(); path(); g.clip(); g.fillStyle = "rgba(255, 250, 220, .85)"; g.beginPath(); g.moveTo(x - 4 + sw, y + 2); g.lineTo(x - 1 + sw, y + 2); g.lineTo(x + 3 + sw, y - 10); g.lineTo(x + sw, y - 10); g.closePath(); g.fill(); g.restore();
        g.strokeStyle = "#fff3b0"; g.lineWidth = 1;
        [[-6, -10, 0], [12, -5, 1.1], [4, -13, 2.3]].forEach(function (sp) { // three sparkles, each twinkling in turn
          var k = Math.max(0, Math.sin(tt * 4 + sp[2])) * 3; if (k < 0.6) return;
          g.strokeStyle = GOLD; g.beginPath(); g.moveTo(x + sp[0] - k, y + sp[1]); g.lineTo(x + sp[0] + k, y + sp[1]); g.moveTo(x + sp[0], y + sp[1] - k); g.lineTo(x + sp[0], y + sp[1] + k); g.stroke();
        });
      }
    });
    g.restore();
  }

  // ---- on your back (drawn on top of the pack) ----
  /** @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number[]} neck @param {number} step */
  function back(g, wear, neck, step) {
    var x = neck[0], y = neck[1];
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    if (has(wear, "jetpack")) { // two tanks and little flames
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
  var HELD = ["cone", "boombox", "map", "trophy"]; // the disco ball floats now (head())
  /** which hand-held item, if any @param {string[]} wear */
  function held(wear) { return HELD.filter(function (id) { return has(wear, id); })[0] || ""; }
  /** Arms and the thing in them. stroke(col) strokes an arm path in the sleeve colour. @param {CanvasRenderingContext2D} g @param {string} id @param {number[]} neck @param {number} stride @param {(g: CanvasRenderingContext2D) => void} arm */
  function hands(g, id, neck, stride, arm) {
    var sx = neck[0] + 1, sy = neck[1] + 5;
    g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 3.2;
    if (id === "trophy") { // both arms straight out, the trophy held in front like the big rock (owner, Dec 17 2026: "Hold the trophy out in front like the rock")
      // higher (owner, Dec 17 2026: "Hold the trophy in front, but higher"): arms angled up, the trophy up by the chin
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 12, sy - 8); arm(g);
      var tx = sx + 19, ty = sy - 9;
      g.beginPath(); g.moveTo(tx - 9, ty - 16); g.lineTo(tx + 9, ty - 16); g.quadraticCurveTo(tx + 8, ty - 4, tx + 2, ty - 2); g.lineTo(tx + 2, ty + 2); g.lineTo(tx - 2, ty + 2); g.lineTo(tx - 2, ty - 2); g.quadraticCurveTo(tx - 8, ty - 4, tx - 9, ty - 16); g.closePath(); paint(g, GOLD);
      g.beginPath(); g.rect(tx - 5, ty + 2, 10, 4); paint(g, "#5b3a1c");
    } else if (id === "boombox") { // up on the shoulder, notes coming out
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 12, sy - 1); g.lineTo(sx + 17, sy - 9); arm(g);
      var bx = sx + 11, by = sy - 26; // bigger, and beside the head so the face doesn't hide it (owner, Dec 17 2026: "Make boombox bigger")
      g.beginPath(); g.moveTo(bx + 6, by); g.lineTo(bx + 9, by - 5); g.lineTo(bx + 25, by - 5); g.lineTo(bx + 28, by); g.lineWidth = 1.6; g.stroke(); g.lineWidth = 3.2; // handle
      g.beginPath(); g.roundRect(bx, by, 34, 18, 3); paint(g, "#5b5f66");
      g.fillStyle = "#1d1d1d"; g.beginPath(); g.arc(bx + 8, by + 10, 5.5, 0, Math.PI * 2); g.arc(bx + 26, by + 10, 5.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#cfd3da"; g.fillRect(bx + 14, by + 3, 6, 4); // the tape deck
      g.fillStyle = INK; for (var n = 0; n < 2; n++) { var f = (now() * 0.7 + n / 2) % 1; g.globalAlpha = 1 - f; g.beginPath(); g.ellipse(bx + 38 + f * 12, by - f * 22, 2, 1.5, -0.4, 0, Math.PI * 2); g.fill(); g.fillRect(bx + 25.4 + f * 12, by - 8 - f * 22, 1, 8); }
      g.globalAlpha = 1;
    } else { // map or cone: both arms out in front, the thing at the hands
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 13, sy + 5); arm(g);
      var hx2 = sx + 15, hy2 = sy + 4;
      if (id === "map") { // a paper map held open (owner, Dec 17 2026: "The paper map looks like a graph. Make it look like a
        // map. You make it slightly bigger"): fold panels, a green forest patch, a blue lake, brown contour rings round a
        // peak, a red dashed trail. Look is Claude's.
        var mx = hx2 - 3, my = hy2 - 38, mw = 32, mh = 42;
        g.beginPath(); g.rect(mx, my, mw, mh); paint(g, "#f3ead2");
        g.save(); g.beginPath(); g.rect(mx, my, mw, mh); g.clip();
        g.fillStyle = "#cfe3b8"; g.beginPath(); g.ellipse(mx + 7, my + 32, 10, 8, 0.3, 0, Math.PI * 2); g.fill(); // forest
        g.fillStyle = "#9fcbe6"; g.beginPath(); g.ellipse(mx + 25, my + 33, 6, 4, -0.4, 0, Math.PI * 2); g.fill(); // lake
        g.strokeStyle = "#a0703c"; g.lineWidth = 0.8; // contour rings round the peak
        [11, 8, 5].forEach(function (r, i) { g.beginPath(); g.ellipse(mx + 19 - i * 0.6, my + 13 + i * 0.4, r * 1.15, r * 0.8, -0.2, 0, Math.PI * 2); g.stroke(); });
        g.fillStyle = "#a0703c"; g.beginPath(); g.moveTo(mx + 18, my + 10); g.lineTo(mx + 15.5, my + 15); g.lineTo(mx + 20.5, my + 15); g.closePath(); g.fill(); // the summit
        g.strokeStyle = "#D21219"; g.lineWidth = 1.2; g.setLineDash([2, 1.6]); g.beginPath(); g.moveTo(mx + 4, my + 40); g.bezierCurveTo(mx + 10, my + 28, mx + 9, my + 22, mx + 17, my + 14); g.stroke(); g.setLineDash([]); // the trail
        g.strokeStyle = "rgba(120,100,60,.45)"; g.lineWidth = 0.8; g.beginPath(); // the folds
        g.moveTo(mx + mw / 3, my); g.lineTo(mx + mw / 3, my + mh); g.moveTo(mx + mw * 2 / 3, my); g.lineTo(mx + mw * 2 / 3, my + mh); g.moveTo(mx, my + mh / 2); g.lineTo(mx + mw, my + mh / 2); g.stroke();
        g.restore();
        g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.rect(mx, my, mw, mh); g.stroke();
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
    var x = neck[0] - 15, y = neck[1] + 3, bob = step % 2 ? -0.6 : 0.6; // on the pack's shoulder strap, far enough back that the photo head doesn't hide it (owner, Dec 17 2026)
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
    var poncho = has(wear, "lokiponcho"); // Little Loki in his tick poncho (owner, Dec 18 2026)
    var who = has(wear, "loki") || poncho ? "loki" : has(wear, "llama") ? "llama" : has(wear, "babymoose") ? "babymoose" : "";
    if (!who) return;
    var back = who === "loki" ? 16 : who === "llama" ? 34 : 28, p = xy(ftNow - back), q = xy(ftNow - back + 3);
    g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
    g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK;
    var s = step % 2 ? 3 : -3, wet = who === "loki" ? HikeSecrets3.shakeOff() : 0; // the rain stopped: Loki shakes the water off (hidden extra 25)
    if (wet) { HikeSecrets3.drops(g); g.translate(0, -8); g.rotate(Math.sin(performance.now() / 35) * 0.18 * wet); g.translate(0, 8); }
    if (who === "loki") { // a little grey and white cat, tail up (owner, Dec 18 2026: "Little Loki needs to be a gray and
      // white cat"; Dec 17 it was black and white): grey coat, white chest, white muzzle, white paws
      var K = "#8a8f96";
      g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, -6); g.lineTo(-6 + s * 0.6, 0); g.moveTo(5, -6); g.lineTo(5 - s * 0.6, 0); g.stroke();
      g.fillStyle = PAPER; [[-6 + s * 0.6, 0], [5 - s * 0.6, 0]].forEach(function (f) { g.beginPath(); g.arc(f[0], f[1] - 0.6, 1.4, 0, Math.PI * 2); g.fill(); g.lineWidth = 0.6; g.stroke(); }); // white paws
      g.beginPath(); g.ellipse(0, -8, 8, 4, 0, 0, Math.PI * 2); paint(g, K, 1.2);
      g.beginPath(); g.ellipse(5.5, -7, 2.6, 2.8, 0, 0, Math.PI * 2); g.fillStyle = PAPER; g.fill(); // white chest
      // a white patch on his back near the hips (owner, Dec 18 2026: "Loki needs another white spot towards the back"),
      // clipped to his body so it stays inside the outline
      g.save(); g.beginPath(); g.ellipse(0, -8, 8, 4, 0, 0, Math.PI * 2); g.clip();
      g.beginPath(); g.ellipse(-4, -10.5, 2.8, 2.2, -0.2, 0, Math.PI * 2); g.fillStyle = PAPER; g.fill(); g.restore();
      g.beginPath(); g.ellipse(0, -8, 8, 4, 0, 0, Math.PI * 2); g.lineWidth = 1.2; g.strokeStyle = INK; g.stroke();
      g.beginPath(); g.arc(9, -12, 3.6, 0, Math.PI * 2); paint(g, K, 1.2);
      g.fillStyle = K; g.beginPath(); g.moveTo(7, -15); g.lineTo(7.5, -19); g.lineTo(9.5, -15.5); g.moveTo(10, -15.5); g.lineTo(12, -18.5); g.lineTo(12, -14); g.fill(); g.stroke();
      g.fillStyle = PAPER; g.beginPath(); g.ellipse(10.8, -10.6, 1.9, 1.4, 0, 0, Math.PI * 2); g.fill(); // white muzzle
      g.strokeStyle = K; g.lineWidth = 2; g.beginPath(); g.moveTo(-7, -9); g.quadraticCurveTo(-14, -12, -12, -20); g.stroke();
      if (poncho) { // owner, Dec 18 2026: "Little Loki but with a little mini cat plastic bag poncho (to keep the ticks off
        // him)": a see-through plastic bag over his back, a hole for the head, crinkles, a tie at the neck
        g.beginPath(); g.moveTo(7, -12); g.quadraticCurveTo(0, -15, -9, -11); g.lineTo(-10, -4); g.quadraticCurveTo(-1, -2.5, 7.5, -4.5); g.closePath();
        g.fillStyle = "rgba(225, 235, 245, .7)"; g.fill(); g.strokeStyle = "#7d8590"; g.lineWidth = 0.9; g.stroke();
        g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-6, -11); g.lineTo(-4, -6); g.moveTo(-1, -12.5); g.lineTo(0, -7); g.moveTo(3.5, -12); g.lineTo(4.5, -7.5); g.stroke();
        g.strokeStyle = "#7d8590"; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-7.5, -4.2); g.lineTo(-8.5, -2.5); g.moveTo(-3, -3.4); g.lineTo(-3.5, -1.5); g.moveTo(2, -3.4); g.lineTo(2.5, -1.5); g.stroke(); // ragged hem
        g.fillStyle = GOLD; g.beginPath(); g.arc(7, -9.5, 1, 0, Math.PI * 2); g.fill(); // the twist tie at the neck
      }
    } else if (who === "llama") { // white llama, long neck, carrying your pack
      g.lineWidth = 2.2; g.beginPath(); g.moveTo(-10, -18); g.lineTo(-10 + s, 0); g.moveTo(-5, -18); g.lineTo(-5 - s, 0); g.moveTo(7, -18); g.lineTo(7 - s, 0); g.moveTo(11, -18); g.lineTo(11 + s, 0); g.stroke();
      g.beginPath(); g.ellipse(0, -21, 14, 6, 0, 0, Math.PI * 2); paint(g, "#f4efe2", 1.6);
      g.beginPath(); g.moveTo(10, -24); g.lineTo(14, -44); g.lineTo(18, -44); g.lineTo(16, -24); g.closePath(); paint(g, "#f4efe2", 1.6);
      g.beginPath(); g.ellipse(18, -45, 5, 3, 0, 0, Math.PI * 2); paint(g, "#f4efe2", 1.4);
      g.beginPath(); g.moveTo(14, -47); g.lineTo(14, -52); g.moveTo(16, -47); g.lineTo(17, -52); g.lineWidth = 1.4; g.stroke();
      // your backpack rides on the llama, not on you (owner, Dec 17 2026: "When you have the pack llama ... your backpack
      // should be put on top of the pack llama"), a bit smaller, sitting on its back
      var lk = HikeGear.look();
      g.save(); g.translate(8, -26 - 27 * 0.6); g.scale(0.6, 0.6); HikeHiker.pack(g, [0, 0], lk.pack, lk.gear, HikeGear.packColour()); g.restore();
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

  return { tuxFront: tuxFront, head: head, face: face, body: body, sleeve: sleeve, legs: legs, feet: feet, back: back, held: held, hands: hands, shoulder: shoulder, follow: follow };
})();
