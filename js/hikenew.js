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
  /** Rainbow suit: each leg, the body, each arm and the backpack a different colour, every one moving on a colour
   * each step (owner, Dec 17 2026: "Move rainbow suit into body. Make sure each arm, each leg, and the body are a
   * different color that all change, and the backpack color should change also with every step"). part: 0 and 1 the
   * legs, 2 the body, 3 the front arm, 4 the other arm, 5 the pack. "" if not worn.
   * @param {string[]} wear @param {number} step @param {number} part */
  function rain(wear, step, part) { return has(wear, "rainbow") ? RAINBOW[(step + part + HikeSecrets3.shimmer()) % 7] : ""; } // under a rainbow the colours run and shimmer (hidden extra 26)
  /** @param {string[]} wear @param {number} step */
  function sleeve(wear, step) { return rain(wear, step, 3); }
  /** @param {string[]} wear @param {number} step */
  function legs(wear, step) { return rain(wear, step, 2); }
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
    if (has(wear, "sabres")) { // a ball cap worn forward: blue crown, gold band and button, the brim sticking out ahead
      // (owner, Dec 17 2026: "Make Saber's hat a forward-facing baseball hat")
      var by = top + rad * 0.72;
      g.beginPath(); g.arc(hx, top + rad * 0.75, rad + 0.8, Math.PI, 0); g.closePath(); paint(g, NAVY);
      g.beginPath(); g.rect(hx - rad - 0.8, top + rad * 0.62, 2 * rad + 1.6, 2.4); paint(g, GOLD, 0.8);
      g.beginPath(); g.moveTo(hx + rad * 0.4, by - 0.5); g.quadraticCurveTo(hx + rad + 8, by - 2.5, hx + rad + 12, by + 2); g.quadraticCurveTo(hx + rad + 4, by + 2.4, hx + rad * 0.4, by + 2.2); g.closePath(); paint(g, NAVY); // brim, out in front
      g.fillStyle = GOLD; g.beginPath(); g.arc(hx, top - 0.4, 1.4, 0, Math.PI * 2); g.fill();
    }
    if (has(wear, "fedora")) { // grey fedora, black band, a flap hanging down the back of the neck (dice are in the pocket: body())
      g.beginPath(); g.moveTo(hx - rad - 2, top + 3); g.lineTo(hx - rad - 4, hy + rad * 0.9); g.lineTo(hx - rad * 0.95, hy + rad * 0.9); g.lineTo(hx - rad * 0.9, top + 3); g.closePath(); paint(g, "#5a5d63", 1); // narrower so it stays off the face (owner, Dec 17 2026: "don't make it quite as wide. It's covering part of the face") // the flap, down the back of the head only, off the face (owner, Dec 17 2026: "The fedora flap needs to be on the back. Right now, it covers the face")
      g.beginPath(); g.ellipse(hx, top + 3, rad + 7, 2.6, 0, 0, Math.PI * 2); paint(g, "#6b6e75");
      g.beginPath(); g.moveTo(hx - rad + 1, top + 3); g.lineTo(hx - rad + 2.5, top - 7); g.quadraticCurveTo(hx, top - 3, hx + rad - 2.5, top - 7); g.lineTo(hx + rad - 1, top + 3); g.closePath(); paint(g, "#6b6e75");
      g.fillStyle = INK; g.fillRect(hx - rad + 1.3, top - 0.5, 2 * rad - 2.6, 2.5);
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
    if (has(wear, "fitsource")) { // the gym shirt
      // big enough for the words to fit inside (owner, Dec 17 2026: "Make the fit source shirt big enough so that the text
      // fits inside it"): a wide black tee with short sleeves, the words kept 2 px inside its edges
      var W = 24, top = y + 1, bot = hip[1] + 3;
      g.beginPath(); g.moveTo(x - W / 2, top + 2); g.lineTo(x - W / 2 - 4, top + 7); g.lineTo(x - W / 2, top + 9); g.lineTo(x - W / 2, bot);
      g.lineTo(x + W / 2, bot); g.lineTo(x + W / 2, top + 9); g.lineTo(x + W / 2 + 4, top + 7); g.lineTo(x + W / 2, top + 2);
      g.quadraticCurveTo(x + 4, top - 1, x, top + 2); g.quadraticCurveTo(x - 4, top - 1, x - W / 2, top + 2); g.closePath(); paint(g, "#1d1d1d");
      g.fillStyle = PAPER; g.font = "700 5.5px Roboto, sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic";
      g.fillText("FIT", x, top + 10, W - 4); g.fillText("SOURCE", x, top + 16, W - 4);
    } else if (has(wear, "complex")) { // normal shirt, complicated pattern: coloured lines in a maze (owner, Dec 16 2026), on blue
      // (owner, Dec 17 2026: "make the background color of it blue"; the maze's own blue lines are white now)
      shirt(g, hip, neck, "#3A9FD8");
      g.save(); g.beginPath(); g.roundRect(x - 5, y + 1, 10, hip[1] - y + 2, 3); g.clip(); g.lineWidth = 0.9; g.lineCap = "square";
      var cols = ["#D21219", GOLD, "#047A3B", PAPER, "#8B4FB0", "#F07F1A"], h2 = hip[1] - y + 2;
      for (var i = 0; i < 24; i++) { // short turning runs on a 2.5 px grid, like a maze (fixed pattern, from noise)
        var mx = x - 5 + Math.floor(HikeArt.noise(i * 3.1) * 5) * 2.5, my = y + 1 + Math.floor(HikeArt.noise(i * 5.7) * (h2 / 2.5)) * 2.5;
        g.strokeStyle = cols[i % 6]; g.beginPath(); g.moveTo(mx, my);
        for (var j = 0; j < 4; j++) { if ((i + j) % 2) mx += HikeArt.noise(i + j * 1.3) > 0.5 ? 2.5 : -2.5; else my += HikeArt.noise(i * 2 + j) > 0.5 ? 2.5 : -2.5; g.lineTo(mx, my); }
        g.stroke();
      }
      g.restore();
    } else if (has(wear, "tugger")) { // a shirt with a knob on the belly, pulled out a little each step
      shirt(g, hip, neck, "#047A3B");
      var pull = step % 2 ? 2.5 : 1;
      g.strokeStyle = INK; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x + 2, y + 13); g.lineTo(x + 5 + pull, y + 14); g.moveTo(x + 2, y + 17); g.lineTo(x + 5 + pull, y + 14); g.stroke(); // the stretch
      g.beginPath(); g.arc(x + 6 + pull, y + 14, 1.8, 0, Math.PI * 2); paint(g, GOLD, 0.8);
    }
    if (has(wear, "fedora")) { // two dice in your pocket, peeking out at the hip
      [[-1, 0], [2.4, -1.4]].forEach(function (d) { g.beginPath(); g.rect(x + 1 + d[0], hip[1] - 5 + d[1], 3.2, 3.2); paint(g, PAPER, 0.7); g.fillStyle = INK; g.beginPath(); g.arc(x + 2.6 + d[0], hip[1] - 3.4 + d[1], 0.5, 0, Math.PI * 2); g.fill(); });
    }
    g.restore();
  }

  // ---- on your back ----
  /** @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number[]} neck @param {number} step */
  function back(g, wear, neck, step) {
    var x = neck[0], y = neck[1];
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    if (has(wear, "yogamat")) { // rolled up, standing up the side of the pack; bigger, with the spiral end showing on top
      // (owner, Dec 17 2026: "slightly bigger so the rolled-up nature of it is more obvious")
      var cx = x - 15, top = y - 6, r = 5.5;
      g.beginPath(); g.rect(cx - r, top, 2 * r, 36); paint(g, "#8B4FB0", 1); // the roll
      g.strokeStyle = "#5e2f7d"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx - r, top + 10); g.lineTo(cx + r, top + 10); g.moveTo(cx - r, top + 26); g.lineTo(cx + r, top + 26); g.stroke(); // two straps
      g.beginPath(); g.ellipse(cx, top, r, 3, 0, 0, Math.PI * 2); paint(g, "#c9a3e3", 1); // the end
      g.strokeStyle = "#5e2f7d"; g.lineWidth = 0.8; g.beginPath(); // a spiral on the end
      for (var k = 0; k <= 30; k++) { var a = k * 0.6, rr = 0.4 + k * (r - 1) / 30; var px = cx + Math.cos(a) * rr, py = top + Math.sin(a) * rr * 0.5; if (k) g.lineTo(px, py); else g.moveTo(px, py); }
      g.stroke();
    }
    g.restore();
  }

  // ---- in your hands (instead of the pole) ----
  var HELD = ["pillows", "rockband", "chaos", "pikachu", "tommy", "bucatini", "sevens", "sleeve"];
  /** which new hand-held thing, if any @param {string[]} wear */
  function held(wear) { return HELD.filter(function (id) { return has(wear, id); })[0] || ""; }
  /** @param {string} id */
  function mine(id) { return HELD.indexOf(id) >= 0; }
  /** Arms and the thing in them. arm(g) strokes an arm path in the sleeve colour.
   * @param {CanvasRenderingContext2D} g @param {string} id @param {number[]} neck @param {number} stride @param {(g: CanvasRenderingContext2D) => void} arm */
  function hands(g, id, neck, stride, arm) {
    var sx = neck[0] + 1, sy = neck[1] + 5, t = now();
    g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 3.2;
    if (id === "pillows") { // carried in front in both arms (owner, Dec 17 2026: "Hold them in both arms"), three pillows
      // stacked against the chest, wobbling with each step; the arms wrap round the front of the stack
      var px0 = sx + 13, py0 = sy + 12;
      for (var i = 0; i < 3; i++) {
        var px = px0 + stride * i * 0.8, py = py0 - i * 6.5;
        g.lineWidth = 1.2; g.beginPath(); g.moveTo(px - 9, py); g.quadraticCurveTo(px - 10, py - 5, px - 8, py - 6); g.quadraticCurveTo(px, py - 4.5, px + 8, py - 6); g.quadraticCurveTo(px + 10, py - 5, px + 9, py); g.quadraticCurveTo(px, py + 1.5, px - 9, py); paint(g, i === 1 ? "#cfe3f5" : PAPER);
      }
      g.strokeStyle = INK; g.lineWidth = 3.2; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 8, sy + 9); g.lineTo(sx + 19, sy + 3); arm(g); // lower arm under the stack
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 11, sy - 3); g.lineTo(sx + 21, sy - 7); arm(g); // upper arm across the top
    } else if (id === "rockband") { // a plastic guitar across the body, five coloured buttons on the neck; bigger, with the white
      // strum bar ("trigger flap") on the body (owner, Dec 17 2026: "Make the rock band guitar bigger and add the little white trigger flap")
      g.save(); g.translate(sx - 2, sy + 14); g.rotate(-0.55); g.scale(1.6, 1.6);
      g.beginPath(); g.moveTo(-10, -5); g.quadraticCurveTo(-14, 0, -10, 6); g.quadraticCurveTo(-3, 9, 2, 4); g.lineTo(2, -3); g.quadraticCurveTo(-3, -9, -10, -5); paint(g, "#D21219", 1.2);
      g.beginPath(); g.rect(2, -1.6, 22, 3.2); paint(g, "#1d1d1d", 1);
      ["#047A3B", "#D21219", GOLD, "#3A9FD8", "#F07F1A"].forEach(function (c, i) { g.fillStyle = c; g.fillRect(15 + i * 1.8, -1.2, 1.4, 2.4); });
      g.beginPath(); g.roundRect(-6.5, -1.6 + Math.sin(t * 9) * 0.4, 4.5, 3.2, 0.8); paint(g, PAPER, 0.6); // the strum bar, flicking
      g.restore();
      g.lineWidth = 3.2; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 14, sy - 1); g.lineTo(sx + 21, sy - 1); arm(g); // fret hand up the neck
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - 2, sy + 11); g.lineTo(sx - 6, sy + 17); arm(g); // strumming hand on the bar
    } else if (id === "chaos") { // arms out, two blades swinging on chains, glowing orange
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 12, sy + 2); arm(g);
      [0, 1].forEach(function (i) { // bigger, real swords: pommel, grip, crossguard, a long curved blade pointing out
        // (owner, Dec 17 2026: "Make Blaze of Chaos bigger and more sword-like")
        var a = t * 5 + i * Math.PI, bx = sx + 24 + Math.cos(a) * 14, by = sy + 2 + Math.sin(a) * 12;
        g.strokeStyle = "#5b5f66"; g.lineWidth = 1; g.setLineDash([1.6, 1.2]); g.beginPath(); g.moveTo(sx + 12, sy + 2); g.lineTo(bx, by); g.stroke(); g.setLineDash([]);
        g.save(); g.translate(bx, by); g.rotate(a); g.strokeStyle = INK;
        g.beginPath(); g.arc(0, 0, 1.6, 0, Math.PI * 2); paint(g, "#5b5f66", 0.8); // pommel
        g.beginPath(); g.rect(1.5, -1.2, 5, 2.4); paint(g, "#5b3a1c", 0.8); // grip
        g.beginPath(); g.rect(6.5, -4.5, 2, 9); paint(g, "#8a8d94", 0.8); // crossguard
        g.shadowColor = "#F07F1A"; g.shadowBlur = 7;
        g.beginPath(); g.moveTo(8.5, -2.4); g.quadraticCurveTo(20, -4.5, 32, -1); g.lineTo(34, 0.5); g.quadraticCurveTo(20, 1, 8.5, 2.4); g.closePath(); paint(g, "#c9ccd1", 1); // blade, curving to a point
        g.shadowBlur = 0; g.strokeStyle = "#F07F1A"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(10, -0.6); g.quadraticCurveTo(20, -2, 30, -0.4); g.stroke(); // glowing edge
        g.restore();
      });
    } else if (id === "pikachu") { // both hands, the card held up high in its plastic case (no picture copied)
      g.beginPath(); g.moveTo(sx - 11, sy - 32); g.lineTo(sx, sy - 2); g.lineTo(sx + 13, sy - 32); arm(g);
      // bigger, with a made-up yellow critter in the picture (owner, Dec 17 2026: "Make the Pikachu card bigger with a
      // copyright-safe imitation"): a round yellow body, two plain pointed ears and a lightning bolt beside it. On
      // purpose none of the character's own marks (no red cheeks, no black ear tips, no zigzag tail).
      var cx = sx + 1, cy = sy - 58;
      g.beginPath(); g.roundRect(cx - 13, cy - 5, 26, 33, 2); g.fillStyle = "rgba(220, 235, 245, .7)"; g.fill(); g.lineWidth = 1; g.stroke(); // the case
      g.beginPath(); g.rect(cx - 10, cy - 1.5, 20, 26); paint(g, GOLD, 0.8);
      g.beginPath(); g.rect(cx - 8, cy + 1, 16, 12); paint(g, "#fbf6e9", 0.6); // the picture
      g.save(); g.beginPath(); g.rect(cx - 8, cy + 1, 16, 12); g.clip(); g.lineWidth = 0.6;
      [-1, 1].forEach(function (k) { g.beginPath(); g.moveTo(cx - 1 + k * 2, cy + 7); g.lineTo(cx - 1 + k * 4.5, cy + 2); g.lineTo(cx - 1 + k * 4.2, cy + 7.5); g.closePath(); paint(g, "#ffd84a", 0.6); }); // ears
      g.beginPath(); g.ellipse(cx - 1, cy + 10, 4.2, 3.6, 0, 0, Math.PI * 2); paint(g, "#ffd84a", 0.6); // body
      g.fillStyle = INK; g.fillRect(cx - 2.6, cy + 8.6, 0.9, 0.9); g.fillRect(cx + 0.6, cy + 8.6, 0.9, 0.9); // eyes
      g.beginPath(); g.moveTo(cx + 6, cy + 2); g.lineTo(cx + 4, cy + 6.5); g.lineTo(cx + 5.6, cy + 6.5); g.lineTo(cx + 4.2, cy + 11); g.lineTo(cx + 7.4, cy + 5.4); g.lineTo(cx + 5.8, cy + 5.4); g.closePath(); paint(g, GOLD, 0.5); // a lightning bolt
      g.restore();
      g.fillStyle = "#5b3a1c"; g.fillRect(cx - 7, cy + 16, 14, 1.2); g.fillRect(cx - 7, cy + 19, 10, 1.2); // the text lines
      g.fillStyle = "rgba(255,255,255,.9)"; var sp = (t * 1.5) % 1; g.beginPath(); g.arc(cx - 9 + sp * 20, cy - 3 + sp * 30, 1.4, 0, Math.PI * 2); g.fill(); // a glint
    } else if (id === "tommy") { // held out in front; bullets come out of the barrel
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 8, sy + 8); g.lineTo(sx + 13, sy + 6); arm(g);
      var gx = sx + 6, gy = sy + 4;
      g.beginPath(); g.moveTo(gx - 8, gy + 1); g.lineTo(gx - 1, gy - 1); g.lineTo(gx - 1, gy + 3); g.lineTo(gx - 7, gy + 5); g.closePath(); paint(g, "#8a5a2b", 1); // stock
      g.beginPath(); g.rect(gx - 1, gy - 2, 16, 4); paint(g, "#2a2a2a", 1);
      g.beginPath(); g.rect(gx + 15, gy - 1, 8, 2); paint(g, "#2a2a2a", 0.8);
      g.beginPath(); g.arc(gx + 6, gy + 5, 4, 0, Math.PI * 2); paint(g, "#2a2a2a", 1); // the drum
      // bullets flying straight out of the barrel, a little muzzle flash (owner, Dec 17 2026: "should have bullets that
      // shoot straight out of it, not wavy colored dots")
      for (var c = 0; c < 5; c++) { var f = (t * 2.2 + c / 5) % 1; g.globalAlpha = f > 0.85 ? (1 - f) / 0.15 : 1; g.beginPath(); g.roundRect(gx + 25 + f * 70, gy - 0.9, 4, 1.8, 0.9); paint(g, "#c9a046", 0.5); }
      g.globalAlpha = 1;
      if ((t * 12) % 1 < 0.5) { g.fillStyle = GOLD; g.beginPath(); g.moveTo(gx + 23, gy - 2.5); g.lineTo(gx + 28, gy); g.lineTo(gx + 23, gy + 2.5); g.closePath(); g.fill(); } // flash
    } else if (id === "bucatini") { // arm down at your side, holding one very long noodle that dangles and wiggles along
      // behind you (owner, Dec 17 2026: "The bucatini wiggle looks good, but keep your arms at your side, hold on to it, and have it dangle behind you")
      var nx = sx - 3, ny = sy + 15;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - 2, sy + 8); g.lineTo(nx, ny); arm(g);
      g.strokeStyle = "#e8c36a"; g.lineWidth = 2; g.beginPath(); g.moveTo(nx, ny);
      for (var n = 1; n <= 14; n++) g.lineTo(nx - n * 2.6, Math.min(ny + n * 2.8 + Math.sin(n * 0.9 + t * 4) * (1 + n * 0.3), -1.5)); // trailing behind, never through the ground
      g.stroke();
    } else if (id === "sevens") { // a latte held out in front, with 7s on the side of the cup (owner, Dec 16 2026)
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 8, sy + 7); g.lineTo(sx + 13, sy + 2); arm(g);
      var lx = sx + 15, ly = sy - 4;
      g.beginPath(); g.moveTo(lx - 4.5, ly - 7); g.lineTo(lx + 4.5, ly - 7); g.lineTo(lx + 3.4, ly + 5); g.lineTo(lx - 3.4, ly + 5); g.closePath(); paint(g, PAPER, 1); // the cup
      g.beginPath(); g.ellipse(lx, ly - 7, 4.5, 1.3, 0, 0, Math.PI * 2); paint(g, "#c49a6c", 0.8); // the latte
      g.fillStyle = "#D21219"; g.font = "700 5px Roboto, sans-serif"; g.textAlign = "center"; g.fillText("7S", lx, ly + 2); // "7S", not 77 (owner, Dec 17 2026)
      g.strokeStyle = "rgba(140,140,140,.7)"; g.lineWidth = 0.8; var st = Math.sin(t * 3) * 1.5; g.beginPath(); g.moveTo(lx - 1, ly - 9); g.quadraticCurveTo(lx - 3 + st, ly - 13, lx - 1, ly - 17); g.stroke(); // steam
    } else if (id === "sleeve") { // a long sleeve over the near (left) arm, right down past the hand (owner, Dec 16 2026)
      g.strokeStyle = "#5b6b8a"; g.lineWidth = 6; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 6, sy + 9); g.lineTo(sx + 13, sy + 11); g.stroke();
      g.strokeStyle = INK; g.lineWidth = 0.8; g.beginPath(); g.moveTo(sx + 14, sy + 8); g.quadraticCurveTo(sx + 17, sy + 11, sx + 14, sy + 14); g.stroke(); // the closed cuff: no hand showing
    }
    g.restore();
  }

  // ---- friends behind you ----
  /** Rex (owner, Dec 16 2026: "The ghost of a bearded dragon"): a see-through lizard with a spiky beard, floating
   * and bobbing behind you. Hector and Edna (owner: "One black cat, one black cat with white on the chest. The black
   * cat is bigger."): two black cats trotting behind, the bigger one first.
   * @param {CanvasRenderingContext2D} g @param {(ft: number) => [number, number]} xy @param {number} ftNow @param {string[]} wear */
  function follow(g, xy, ftNow, wear) {
    var t = now();
    if (has(wear, "rex")) { // the ghost of a bearded dragon, floating a little above and behind you (owner, Dec 17 2026:
      // "Make Rex sit slightly above and behind you. Also, not a lizard with a beard. Look up a bearded dragon"): a wide,
      // flat body with spiky sides, a broad triangular head with a spiny beard under the jaw and spikes at the back of
      // the head, four sprawled legs, a long tapering tail. Pale and see-through.
      var p = xy(ftNow - 26), bob = Math.sin(t * 2.5) * 2, wag = Math.sin(t * 3) * 2; // higher and further back, floating like a ghost (owner, Dec 17 2026)
      var rx = HikeSecrets3.rex(ftNow - 26); // at a summit he puffs up and goes dark; passing a tree he fades (hidden extra 43)
      g.save(); g.translate(p[0] + 2, p[1] - 80 + bob); g.scale(1.4, 1.4); g.globalAlpha = rx.alpha; g.lineJoin = "round"; g.lineCap = "round";
      g.strokeStyle = "#8a7a5a"; g.lineWidth = 1.1; g.fillStyle = rx.puff ? "#5a4a30" : "#efe4c8";
      g.beginPath(); [[-7, 2], [-3, 3], [4, 2], [8, 3]].forEach(function (l, i) { g.moveTo(l[0], l[1] - 1); g.lineTo(l[0] + (i % 2 ? 3 : -3), l[1] + 4); g.lineTo(l[0] + (i % 2 ? 5 : -1), l[1] + 4); }); g.stroke(); // sprawled legs
      g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-22, 1 + wag, -32, 3 + wag); g.quadraticCurveTo(-21, -2 + wag * 0.5, -10, -3); g.closePath(); g.fill(); g.stroke(); // long tail
      g.beginPath(); g.ellipse(0, -1, 11, 4.5, 0, 0, Math.PI * 2); g.fill(); g.stroke(); // wide flat body
      g.beginPath(); for (var k = -8; k <= 7; k += 3) { g.moveTo(k - 1, -5); g.lineTo(k + 0.5, -7.5); g.lineTo(k + 2, -5); } g.fill(); g.stroke(); // spikes along the back
      g.beginPath(); g.moveTo(9, -4); g.lineTo(19, -2.5); g.quadraticCurveTo(21, -1, 19, 0.5); g.lineTo(10, 2.5); g.closePath(); g.fill(); g.stroke(); // triangular head
      var bd = rx.puff ? 3.5 : 1; // the beard puffed right out (hidden extra 43)
      g.beginPath(); for (var j = 0; j < 4; j++) { g.moveTo(11 + j * 2, 2); g.lineTo(10.5 + j * 2 - (bd - 1), 2 + 3.5 * bd); g.lineTo(12.5 + j * 2, 1.5); } g.fill(); g.stroke(); // the spiny beard under the jaw
      g.beginPath(); g.moveTo(10, -4); g.lineTo(9, -7); g.lineTo(12, -4.2); g.moveTo(12.5, -4); g.lineTo(12.5, -6.5); g.lineTo(14.5, -3.7); g.stroke(); // spikes behind the head
      g.globalAlpha = Math.min(0.9, rx.alpha + 0.25); g.fillStyle = rx.puff ? GOLD : INK; g.beginPath(); g.arc(16, -1.8, 0.9, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    // now and then they chase each other round your feet; a bear near and they arch their backs and hiss (hidden extra 44)
    if (has(wear, "hectoredna")) [[24, 1, false], [40, 0.8, true]].forEach(function (c, ci) {
      var ch = HikeSecrets3.chase(ci), hs = HikeSecrets3.hiss();
      var back = ch ? ch.back : /** @type {number} */ (c[0]), k = /** @type {number} */ (c[1]), p2 = xy(ftNow - back), q = xy(ftNow - back + 3), s2 = Math.sin(t * (ch ? 20 : 9) + ci * 7) * (hs ? 0 : 2.5);
      g.save(); g.translate(p2[0], p2[1]); g.rotate(Math.atan2(q[1] - p2[1], q[0] - p2[0])); g.scale(ch && ch.flip ? -k : k, k); g.lineCap = "round"; g.lineJoin = "round";
      var lg = hs ? 9 : 6; // arched: up on straight legs
      g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-6, -lg); g.lineTo(-6 + s2, 0); g.moveTo(5, -lg); g.lineTo(5 - s2, 0); g.stroke(); // legs
      if (hs) { g.translate(0, -3); HikeSecrets3.hissWords(g); }
      g.fillStyle = "#111"; g.beginPath(); if (hs) { g.moveTo(-9, -8); g.quadraticCurveTo(0, -20, 9, -8); g.quadraticCurveTo(0, -4, -9, -8); } else g.ellipse(0, -8, 9, 4.4, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(10, -12, 3.8, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(8, -15); g.lineTo(8.5, -19.5); g.lineTo(10.5, -15.5); g.moveTo(11, -15.5); g.lineTo(13, -19); g.lineTo(13, -14); g.fill(); // ears
      g.strokeStyle = "#111"; g.lineWidth = 2; g.beginPath(); g.moveTo(-8, -9); g.quadraticCurveTo(-15, -12, -13, -20); g.stroke(); // tail up
      if (c[2]) { g.fillStyle = PAPER; g.beginPath(); g.ellipse(7.5, -8, 2, 2.6, 0, 0, Math.PI * 2); g.fill(); } // white on the chest
      g.fillStyle = GOLD; g.beginPath(); g.arc(11.4, -12.6, 0.8, 0, Math.PI * 2); g.fill(); // an eye
      g.restore();
    });
  }

  return { has: has, sleeve: sleeve, rain: rain, legs: legs, tent: tent, head: head, body: body, back: back, held: held, mine: mine, hands: hands, follow: follow };
})();
