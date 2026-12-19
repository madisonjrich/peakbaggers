// @ts-check
// HIKING SIMULATOR: MORE THINGS YOUR HIKER CAN CARRY OR RIDE (owner, Dec 12 2026), drawn in the hiker's own frame
// (0, 0 = the boots on the trail, the neck at [0, -46]) by js/hikehiker.js:
//  - Shardblade: a comically large sword strapped on the back (replaces the summit flag).
//  - The million dollar check: held up over the head with both arms, in front of everything else, the writing readable.
//  - Snorkel and fins (the animals turn into sea creatures while you wear them: js/hikesea.js).
//  - Skis (winter), and the bike for the Bike Peak Power-up, with the legs pedalling.
var HikeKit = (function () {
  "use strict";
  var INK = "#000000";

  // A skateboard push: the front foot stays on the board, the back foot swings down past the board's tail to the trail
  // and back up (owner, Dec 18 2026: "Add a push animation for the skateboard"). k = 0..1 through the kick.
  /** @param {number} k @returns {number[][][]} */
  function kickLegs(k) {
    var s = Math.sin(Math.PI * k), y = 6 * (k < 0.5 ? s : s * s * s); // 6 = the trail under the wheels // on the way back the foot lifts off first
    return [[[7, -12], [4, 0]], [[2 - 9 * s, -12 + 3 * s], [-2 - 22 * s, y]]];
  }
  /** @param {CanvasRenderingContext2D} g @param {number[]} neck */
  function blade(g, neck) {
    // leaned back over the shoulder. Not flipped: the Dec 18 flip along its length was turned back (owner, Dec 18 2026:
    // "I think the shard blade needs turned around"); the other weapons keep their flip (js/hikeweapons.js)
    g.save(); g.translate(neck[0] - 7, neck[1] + 8); g.rotate(-0.62); g.scale(1.15, 1.15); /* 15% bigger, like the other weapons (owner, Dec 18 2026) */
    g.strokeStyle = INK; g.lineJoin = "round"; g.lineWidth = 1.6;
    g.fillStyle = "#dfe4ea"; g.beginPath(); // the blade: long, wide, with a notched back edge and a hooked tip
    g.moveTo(-6, -4); g.lineTo(-7, -60); g.lineTo(-11, -66); g.lineTo(-7, -72); g.lineTo(-8, -118); g.lineTo(-14, -128); g.lineTo(-2, -150);
    g.lineTo(6, -132); g.lineTo(7, -90); g.lineTo(11, -84); g.lineTo(7, -78); g.lineTo(6, -4); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = "#8fa3b8"; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, -126); g.stroke(); // the fuller
    g.strokeStyle = INK; g.lineWidth = 1.6; g.fillStyle = "#3a3d44";
    g.beginPath(); g.moveTo(-18, -2); g.quadraticCurveTo(-10, -9, 0, -4); g.quadraticCurveTo(10, -9, 18, -2); g.quadraticCurveTo(10, 2, 0, 1); g.quadraticCurveTo(-10, 2, -18, -2); g.fill(); g.stroke(); // crossguard
    g.fillRect(-2, 1, 4, 12); g.beginPath(); g.arc(0, 15, 3, 0, Math.PI * 2); g.fill(); // grip and pommel
    g.restore();
  }

  // Both arms up, hands where the check's bottom corners are.
  /** @param {CanvasRenderingContext2D} g @param {number[]} neck @param {string} sleeve puffy / suit sleeve colour, or "" @param {string} [ink] */
  function checkArms(g, neck, sleeve, ink) {
    g.lineWidth = 3.2; g.strokeStyle = ink || INK; g.beginPath(); // ink: the hiker's own (invisible in the previews)
    g.moveTo(neck[0] - 18, neck[1] - 34); g.lineTo(neck[0] - 8, neck[1] - 12); g.lineTo(neck[0], neck[1] + 4);
    g.moveTo(neck[0] + 22, neck[1] - 34); g.lineTo(neck[0] + 10, neck[1] - 12); g.lineTo(neck[0], neck[1] + 4);
    HikeWear.limb(g, sleeve);
  }
  // The check itself, absurdly large, over the head. to = your name, from = who signed it (developer mode).
  /** @param {CanvasRenderingContext2D} g @param {number[]} neck @param {string} to @param {string} from */
  function check(g, neck, to, from) {
    var W = 200, H = 84, x = neck[0] + 2 - W / 2, y = neck[1] - 34 - H, F = " Roboto, system-ui, sans-serif";
    g.save(); g.strokeStyle = INK; g.fillStyle = "#eef6ea"; g.lineWidth = 1.8;
    g.beginPath(); g.rect(x, y, W, H); g.fill(); g.stroke();
    g.fillStyle = INK; g.textBaseline = "alphabetic"; g.textAlign = "left"; // every line has a maxWidth so nothing overlaps
    g.font = "500 7px" + F; g.fillText("FIRST NATIONAL BANK OF MARCY DAM", x + 6, y + 12, 140);
    g.textAlign = "right"; g.fillText("No. 0046", x + W - 6, y + 12, 40);
    g.textAlign = "left"; g.font = "500 6px" + F; g.fillText("PAY TO THE", x + 6, y + 27, 36); g.fillText("ORDER OF", x + 6, y + 34, 36);
    g.font = "italic 500 12px" + F; g.fillText(fitText(g, to, 92), x + 46, y + 33, 94);
    g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 44, y + 36); g.lineTo(x + 140, y + 36); g.stroke();
    g.lineWidth = 1.2; g.strokeRect(x + 146, y + 21, 48, 16);
    g.font = "700 8px" + F; g.textAlign = "center"; g.fillText("$1,000,000.00", x + 170, y + 32, 44);
    g.textAlign = "left"; g.font = "500 9px" + F; g.fillText("One million and 00/100 dollars", x + 6, y + 53, W - 12);
    g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 6, y + 56); g.lineTo(x + W - 6, y + 56); g.stroke();
    g.font = "500 6.5px" + F; g.fillText("MEMO: definitely real (maybe)", x + 6, y + 76, 96);
    g.font = "italic 500 10px" + F; g.textAlign = "center"; g.fillText(fitText(g, from, 86), x + 152, y + 72, 86);
    g.beginPath(); g.moveTo(x + 110, y + 76); g.lineTo(x + W - 6, y + 76); g.stroke();
    g.restore();
  }
  /** shorten text to fit a width @param {CanvasRenderingContext2D} g @param {string} t @param {number} w */
  function fitText(g, t, w) { while (t.length > 1 && g.measureText(t).width > w) t = t.slice(0, -2) + "…"; return t; }

  // Snorkel: the face looks out of the screen (photo heads face you; owner, Dec 17 2026: "Remember that the face is not
  // turned to the right but is facing the screen. Fix the snorkel and goggles so they cover the eyes, and the snorkel
  // lines up with the mouth"): a dive mask across both eyes with its strap round the head, and the tube from the mouth
  // up the side of the head, orange tip. Eye and mouth heights are where they sit on a usual head-and-shoulders photo.
  /** @param {CanvasRenderingContext2D} g @param {number} hx @param {number} hy @param {number} rad */
  function snorkel(g, hx, hy, rad) {
    var ey = hy - rad * 0.2, my = hy + rad * 0.62, /* the mouth, lower than the nose (owner, Dec 19 2026: "it need to be lower to line up with the mouth"; was 0.42) */ side = hx + rad + 2;
    g.save(); g.strokeStyle = INK; g.lineJoin = "round"; g.lineCap = "round";
    g.lineWidth = 2.2; g.strokeStyle = "#F07F1A"; g.beginPath(); g.moveTo(hx + rad * 0.15, my); g.quadraticCurveTo(side, my + 2, side, hy - rad * 0.4); g.lineTo(side, hy - rad - 8); g.stroke(); // tube
    g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(side - 1.5, hy - rad - 8); g.lineTo(side + 1.5, hy - rad - 8); g.stroke();
    g.fillStyle = "#F07F1A"; g.fillRect(side - 1.5, hy - rad - 11, 3, 3); // the orange tip
    g.fillStyle = "#1d1d1d"; g.beginPath(); g.ellipse(hx + rad * 0.15, my, 2.6, 1.8, 0, 0, Math.PI * 2); g.fill(); // mouthpiece
    g.strokeStyle = "#1d1d1d"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(hx - rad, ey); g.lineTo(hx + rad, ey); g.stroke(); // strap
    g.fillStyle = "rgba(170, 220, 245, 0.55)"; g.strokeStyle = INK; g.lineWidth = 1.4;
    g.beginPath(); g.roundRect(hx - rad * 0.68, ey - rad * 0.26, rad * 1.36, rad * 0.5, 3); g.fill(); g.stroke(); // the mask over both eyes
    g.beginPath(); g.moveTo(hx, ey - rad * 0.26); g.lineTo(hx, ey + rad * 0.24); g.stroke(); // the nose pocket
    g.restore();
  }
  // On each foot: long yellow fins, or red skis with turned-up tips (winter).
  /** @param {CanvasRenderingContext2D} g @param {number[][]} pts @param {string[]} wear */
  function feet(g, pts, wear) {
    var fins = wear.indexOf("snorkel") >= 0, skis = wear.indexOf("skis") >= 0;
    if (!fins && !skis) return;
    g.save(); g.strokeStyle = INK; g.lineWidth = 1.3; g.lineJoin = "round";
    pts.forEach(function (f) {
      var x = f[0], y = f[1];
      if (skis) { g.fillStyle = "#D21219"; g.beginPath(); g.moveTo(x - 16, y + 1); g.lineTo(x + 22, y + 1); g.quadraticCurveTo(x + 28, y + 1, x + 29, y - 4); g.lineTo(x + 26, y - 2); g.lineTo(x - 16, y - 1); g.closePath(); g.fill(); g.stroke(); }
      else { g.fillStyle = "#F8BA0F"; g.beginPath(); g.moveTo(x - 2, y - 3); g.lineTo(x + 22, y - 1); g.lineTo(x + 24, y + 3); g.lineTo(x - 2, y + 2); g.closePath(); g.fill(); g.stroke(); }
    });
    g.restore();
  }

  // The bike under you (owner, Dec 12 2026: "bike that you have to pedal"), wheels turning with a = the crank angle.
  /** @param {CanvasRenderingContext2D} g @param {number} a @param {string} col */
  function bike(g, a, col) {
    var r = 7, back = [-15, -7], front = [18, -7], crank = [2, -8], seat = [-3, -23], bars = [13, -28];
    g.save(); g.strokeStyle = INK; g.lineWidth = 1.6; g.lineCap = "round"; g.lineJoin = "round";
    [back, front].forEach(function (c) {
      g.beginPath(); g.arc(c[0], c[1], r, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 0.8; g.beginPath(); for (var s = 0; s < 3; s++) { var t = a + s * Math.PI / 3; g.moveTo(c[0] - Math.cos(t) * r, c[1] - Math.sin(t) * r); g.lineTo(c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r); } g.stroke(); g.lineWidth = 1.6;
    });
    g.strokeStyle = col; g.lineWidth = 2.2; g.beginPath(); // frame
    g.moveTo(back[0], back[1]); g.lineTo(crank[0], crank[1]); g.lineTo(seat[0], seat[1] + 3); g.lineTo(back[0], back[1]);
    g.moveTo(crank[0], crank[1]); g.lineTo(bars[0] - 2, bars[1] + 6); g.lineTo(seat[0] + 1, seat[1] + 5); g.moveTo(bars[0] - 2, bars[1] + 6); g.lineTo(front[0], front[1]);
    g.stroke();
    g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(seat[0] - 4, seat[1] + 2); g.lineTo(seat[0] + 4, seat[1] + 2); // saddle
    g.moveTo(bars[0] - 2, bars[1] + 6); g.lineTo(bars[0], bars[1]); g.lineTo(bars[0] + 4, bars[1] + 1); g.stroke(); // handlebars
    g.restore();
  }
  /** The legs on the pedals: [[knee, foot], [knee, foot]] for the crank angle a. @param {number} a @returns {number[][][]} */
  function pedalLegs(a) {
    var crank = [2, -8], hip = [-2, -22];
    return [a, a + Math.PI].map(function (t) {
      var foot = [crank[0] + Math.cos(t) * 5, crank[1] + Math.sin(t) * 5], mx = (hip[0] + foot[0]) / 2, my = (hip[1] + foot[1]) / 2;
      return [[mx + 6, my - 3], foot];
    });
  }

  return { blade: blade, check: check, checkArms: checkArms, snorkel: snorkel, feet: feet, bike: bike, pedalLegs: pedalLegs, kickLegs: kickLegs };
})();
