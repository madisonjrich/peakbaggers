// @ts-check
// HIKING SIMULATOR: EXTRA DRAWINGS for the side view (js/hikedraw.js), kept here so that file stays small:
// Bunny hop ears, the expedition sled, the guitar, the rides (Moose friend, Friendly stranger's piggyback, a bear), Bigfoot
// feet and footprints, the winter accessories and the winter snow.
// All drawn in the hiker's own frame: (0, 0) = where the boots touch the trail, the neck about 46 above.
var HikeExtras = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff";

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

  // Expedition sled (owner, Dec 12 2026; "needs to be bigger" the same night, "longer" Dec 12 round 6): a long low sled with a turned-up
  // front, piled with a duffel, on the trail behind the hiker, pulled by a rope from a hip belt.
  /** @param {CanvasRenderingContext2D} g @param {string} col */
  function sled(g, col) {
    g.strokeStyle = INK; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-3, -22); g.lineTo(3, -22); g.stroke(); // hip belt
    g.lineWidth = 1.2; g.beginPath(); g.moveTo(-2, -21); g.lineTo(-30, -9); g.stroke(); // the rope
    g.lineWidth = 2; g.fillStyle = col;
    g.beginPath(); g.moveTo(-124, -1); g.lineTo(-36, -1); g.quadraticCurveTo(-28, -1, -29, -12); g.lineTo(-34, -17); g.lineTo(-124, -17); g.closePath(); g.fill(); g.stroke(); // the tub
    g.beginPath(); g.moveTo(-124, -9); g.lineTo(-33, -9); g.stroke(); // rim line
    g.fillStyle = PAPER; g.beginPath(); g.roundRect(-76, -29, 34, 12, 4); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-116, -27, 34, 10, 4); g.fill(); g.stroke(); // two duffels on top
    g.beginPath(); g.moveTo(-64, -29); g.lineTo(-64, -17); g.moveTo(-52, -29); g.lineTo(-52, -17); g.stroke(); // straps
  }

  // Under you while you're carried: the Moose friend, or the Friendly stranger (a plain stick hiker, drawn by
  // person()). Returns where you sit, as [x, y] to move to before drawing your hiker.
  /** @param {CanvasRenderingContext2D} g @param {string} kind "moose" | "stranger" | "bear" @param {number} ms a clock, for the legs @param {(g: CanvasRenderingContext2D) => void} person @returns {[number, number]} */
  function under(g, kind, ms, person) {
    if (kind === "moose") { moose(g, ms); return [-2, -36]; }
    if (kind === "slide") { spray(g, ms); return [0, 21]; } // a butt slide: sitting on the snow, legs out front
    if (kind === "scoot") return [Math.abs(Math.sin(ms / 120)) * 3, 21 - Math.abs(Math.sin(ms / 120)) * 2]; // not steep enough: scooting along on your bottom
    if (kind === "bear") { HikeArt.bear(g, 2.2, Math.sin(ms / 45) * 2.5); return [-2, -36]; } // a bear ride: galloping (js/hikemeet.js)
    person(g); // the stranger, walking; you ride piggyback, sitting on their pack
    return [-9, -30];
  }
  // Snow spraying up behind a butt slide.
  /** @param {CanvasRenderingContext2D} g @param {number} ms */
  function spray(g, ms) {
    g.save(); g.fillStyle = "#e4e9f1"; g.strokeStyle = "#a9b2c0"; g.lineWidth = 1;
    for (var i = 0; i < 9; i++) {
      var f = ((ms / 420 + i / 9) % 1), x = -8 - f * 40, y = -2 - Math.sin(f * Math.PI) * (10 + (i % 3) * 6);
      g.globalAlpha = 1 - f; g.beginPath(); g.arc(x, y, 2 + (i % 3), 0, Math.PI * 2); g.fill(); g.stroke();
    }
    g.restore();
  }
  // The Moose friend, walking (owner, Dec 12 2026: "Moose friend legs should move"): the same moose as on the trail
  // (js/hikeart.js), bigger, its legs swinging in pairs.
  /** @param {CanvasRenderingContext2D} g @param {number} ms */
  function moose(g, ms) {
    var k = 2.2, sw = Math.sin(ms / 55) * 4 * k; // galloping now (owner, Dec 12 2026: 500 steps, "speed up")
    g.save(); g.translate(4, 0); g.strokeStyle = INK; g.fillStyle = PAPER; g.lineWidth = 2.4; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); // legs: front-left with back-right, then the other pair
    g.moveTo(-10 * k, -15 * k); g.lineTo(-11 * k + sw, 0); g.moveTo(-6 * k, -14 * k); g.lineTo(-5 * k - sw, 0);
    g.moveTo(5 * k, -16 * k); g.lineTo(5 * k - sw, 0); g.moveTo(9 * k, -17 * k); g.lineTo(10 * k + sw, 0);
    g.stroke();
    g.beginPath(); g.moveTo(-12 * k, -17 * k); g.quadraticCurveTo(-4 * k, -21 * k, 4 * k, -26 * k); g.quadraticCurveTo(9 * k, -22 * k, 10 * k, -17 * k);
    g.quadraticCurveTo(0, -13 * k, -12 * k, -14 * k); g.closePath(); g.fill(); g.stroke(); // body
    g.beginPath(); g.moveTo(8 * k, -22 * k); g.lineTo(14 * k, -22 * k); g.lineTo(19 * k, -18 * k); g.lineTo(17 * k, -16 * k); g.lineTo(12 * k, -18 * k); // head
    g.moveTo(12 * k, -18 * k); g.lineTo(12 * k, -14 * k);
    g.moveTo(11 * k, -23 * k); g.lineTo(8 * k, -27 * k); g.lineTo(3 * k, -28 * k); g.lineTo(4 * k, -31 * k); g.lineTo(7 * k, -30 * k); g.lineTo(9 * k, -33 * k); g.lineTo(11 * k, -30 * k); g.lineTo(11 * k, -23 * k);
    g.moveTo(13 * k, -23 * k); g.lineTo(16 * k, -28 * k); g.lineTo(21 * k, -29 * k); g.lineTo(20 * k, -32 * k); g.lineTo(17 * k, -31 * k); g.lineTo(15 * k, -34 * k); g.lineTo(13 * k, -30 * k); g.lineTo(13 * k, -23 * k);
    g.stroke(); g.restore();
  }

  // On each foot (pts = where the feet are): Bigfoot feet (owner, Dec 12 2026: "make them look like big foot feet"):
  // big, black, five toes, hairy ankles. (Snowshoes, microspikes and flip-flops: js/hikewear.js.)
  /** @param {CanvasRenderingContext2D} g @param {number[][]} pts @param {boolean} big */
  function feet(g, pts, big) {
    if (!big) return;
    g.save(); g.strokeStyle = INK; g.fillStyle = INK; g.lineCap = "round";
    pts.forEach(function (f) {
      g.save(); g.translate(f[0], f[1]); g.scale(1.4, 1.4); // as big as when the whole hiker grew (the body stays its size now, owner Dec 17 2026)
      var x = 0, y = 0;
      g.beginPath(); g.ellipse(x + 5, y - 3, 12, 5, 0, 0, Math.PI * 2); g.fill(); // the foot
      for (var t = 0; t < 5; t++) { g.beginPath(); g.arc(x + 16 + (t < 2 ? 1 : 0), y - 7 + t * 2, 2.1 - t * 0.2, 0, Math.PI * 2); g.fill(); } // toes
      g.lineWidth = 1; g.beginPath(); for (var hr = -2; hr <= 4; hr += 2) { g.moveTo(x + hr - 2, y - 7); g.lineTo(x + hr - 4, y - 12); } g.stroke(); // hair
      g.restore();
    });
    g.restore();
  }
  // Bigfoot's footprints on the trail behind you, every 14 ft (owner, Dec 12 2026: "a little further apart"), left and right a little apart. xy = feet -> screen.
  /** @param {CanvasRenderingContext2D} g @param {(ft: number) => [number, number]} xy @param {number} ftNow @param {number} px */
  function prints(g, xy, ftNow, px) {
    g.save(); g.fillStyle = "#9a9a9a";
    for (var i = 1; i <= 16; i++) {
      var ft = Math.floor(ftNow / 14) * 14 - i * 14; if (ft < 0) break;
      var p = xy(ft), q = xy(ft + 2), a = Math.atan2(q[1] - p[1], q[0] - p[0]), s = Math.max(0.6, px);
      g.save(); g.translate(p[0], p[1] - 1 - (i % 2) * 2); g.rotate(a); g.scale(s, s);
      g.beginPath(); g.ellipse(0, 0, 5, 1.8, 0, 0, Math.PI * 2); g.fill();
      for (var t = 0; t < 4; t++) { g.beginPath(); g.arc(6, -1.5 + t, 0.8, 0, Math.PI * 2); g.fill(); }
      g.restore();
    }
    g.restore();
  }
  // Puffy jacket: a fat quilted jacket over the body, ADK blue.
  /** @param {CanvasRenderingContext2D} g @param {number[]} hip @param {number[]} neck */
  function puffy(g, hip, neck) {
    g.save(); g.fillStyle = "#3A9FD8"; g.strokeStyle = INK; g.lineWidth = 1.6;
    g.beginPath(); g.roundRect(neck[0] - 6, neck[1] + 1, 12, hip[1] - neck[1] + 1, 5); g.fill(); g.stroke();
    for (var q = 1; q < 4; q++) { var y = neck[1] + 1 + q * (hip[1] - neck[1]) / 4; g.beginPath(); g.moveTo(neck[0] - 5, y); g.lineTo(neck[0] + 5, y); g.stroke(); }
    g.restore();
  }
  // Goggles: a strap round the head and a yellow lens at the front.
  /** @param {CanvasRenderingContext2D} g @param {number} hx @param {number} hy @param {number} rad */
  function goggles(g, hx, hy, rad) {
    // facing the screen like the face: a wide yellow lens across both eyes, strap round the head (owner, Dec 17 2026)
    var ey = hy - rad * 0.2;
    g.save(); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(hx - rad, ey); g.lineTo(hx + rad, ey); g.stroke();
    g.fillStyle = "rgba(248, 186, 15, 0.8)"; g.lineWidth = 1.4; g.beginPath(); g.roundRect(hx - rad * 0.72, ey - rad * 0.26, rad * 1.44, rad * 0.5, rad * 0.22); g.fill(); g.stroke();
    g.fillStyle = "rgba(255,255,255,.6)"; g.fillRect(hx - rad * 0.5, ey - rad * 0.16, rad * 0.35, 1.2); // a glint
    g.restore();
  }
  // Winter (Dec 21 to Mar 21): snow lying on the trail and snow falling. ms = a clock, so the flakes drift.
  /** @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {number} ms */
  function snowfall(g, w, h, ms) {
    g.save(); g.fillStyle = "#b9bcc2";
    for (var i = 0; i < 70; i++) {
      var x = (HikeArt.noise(i) * w + ms / 60 * (0.3 + HikeArt.noise(i + 1))) % w, y = (HikeArt.noise(i + 2) * h + ms / 25 * (0.5 + HikeArt.noise(i + 3))) % h;
      g.beginPath(); g.arc(x, y, 1.2 + HikeArt.noise(i + 4) * 1.6, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }

  // Lean-to guitar (owner, Dec 12 2026: "Fix guitar graphic, make it bigger"): an acoustic guitar slung across the
  // back, body low behind the pack, neck up and back past the shoulder. (x, y) = the middle of the body.
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y */
  function guitar(g, x, y) {
    g.save(); g.translate(x, y); g.rotate(-0.55); g.strokeStyle = INK; g.lineWidth = 1.6; g.lineJoin = "round";
    g.fillStyle = "#C9A26B"; g.beginPath(); g.roundRect(-2.2, -44, 4.4, 34, 1); g.fill(); g.stroke(); // neck
    g.beginPath(); g.moveTo(-3.4, -44); g.lineTo(3.4, -44); g.lineTo(2.8, -52); g.lineTo(-2.8, -52); g.closePath(); g.fill(); g.stroke(); // headstock
    g.lineWidth = 1; g.beginPath(); for (var f = -40; f > -12; f -= 5) { g.moveTo(-2.2, f); g.lineTo(2.2, f); } // frets
    [-49, -46].forEach(function (py) { g.moveTo(-3, py); g.lineTo(-5, py); g.moveTo(3, py); g.lineTo(5, py); }); g.stroke(); // tuning pegs
    g.lineWidth = 1.6; g.fillStyle = "#E8C48A"; g.beginPath(); // body: small upper bout, waist, big lower bout
    g.moveTo(0, -14); g.bezierCurveTo(8, -14, 9, -6, 6, -3); g.bezierCurveTo(12, 1, 12, 13, 0, 13);
    g.bezierCurveTo(-12, 13, -12, 1, -6, -3); g.bezierCurveTo(-9, -6, -8, -14, 0, -14); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(0, -3, 2.8, 0, Math.PI * 2); g.fill(); // sound hole
    g.fillRect(-3.5, 6, 7, 1.8); // bridge
    g.lineWidth = 0.6; g.beginPath(); g.moveTo(-1, -50); g.lineTo(-1, 7); g.moveTo(1, -50); g.lineTo(1, 7); g.stroke(); // strings
    g.restore();
  }

  return { ears: ears, sled: sled, under: under, guitar: guitar, feet: feet, prints: prints, puffy: puffy, goggles: goggles, snowfall: snowfall };
})();
