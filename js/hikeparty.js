// @ts-check
// HIKING SIMULATOR: PARTY TIME (owner, Dec 12 2026: "Save party time for summit. Make it super colorful and ridiculous
// and flashy and stroby and over the top"). With the Party time power on, each summit party gets this instead of the
// plain black confetti: a strobing colour wash, two sweeping spotlights, a disco ball, fireworks and colour confetti,
// and bigger jumps. The strobe changes colour 2.5 times a second: under the 3-flashes-a-second limit that the WCAG
// accessibility guidelines set for flashing (Claude's choice, so it can't set off photosensitive seizures).
var HikeParty = (function () {
  "use strict";
  var S = 5; // seconds the party lasts
  var COLS = ["#D21219", "#F8BA0F", "#047A3B", "#3A9FD8", "#8EE0A8"]; // the ADK logo set + the app's light green
  /** fades everything out over the last half second @param {number} t */
  function fade(t) { return Math.max(0, Math.min(1, (S - t) / 0.5)); }

  // Under the scene: the strobing colour wash and the spotlights.
  /** @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {number} t */
  function back(g, w, h, t) {
    var i = Math.floor(t * 2.5), L = h * 1.6;
    g.save();
    g.globalAlpha = 0.5 * fade(t); g.fillStyle = COLS[i % COLS.length]; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.4 * fade(t);
    [[0, 1], [w, -1]].forEach(function (b, j) { // from the bottom corners, sweeping back and forth
      var a = -Math.PI / 2 + b[1] * (0.55 + 0.4 * Math.sin(t * 3 + j * 2));
      g.fillStyle = COLS[(i + j + 2) % COLS.length];
      g.beginPath(); g.moveTo(b[0], h);
      g.lineTo(b[0] + Math.cos(a - 0.13) * L, h + Math.sin(a - 0.13) * L); g.lineTo(b[0] + Math.cos(a + 0.13) * L, h + Math.sin(a + 0.13) * L);
      g.closePath(); g.fill();
    });
    g.restore();
  }

  // Over the scene: disco ball, fireworks, confetti.
  /** @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {number} t */
  function front(g, w, h, t) {
    g.save(); g.globalAlpha = fade(t); g.lineCap = "round";
    var bx = w / 2, by = 30, drop = Math.min(1, t * 2) * by; // the disco ball drops in from the top
    g.strokeStyle = "#000"; g.lineWidth = 1; g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx, drop - 14); g.stroke();
    g.fillStyle = "#C9CCD1"; g.beginPath(); g.arc(bx, drop, 14, 0, Math.PI * 2); g.fill(); g.stroke();
    for (var k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(bx - 14, drop + k * 5); g.lineTo(bx + 14, drop + k * 5); g.moveTo(bx + k * 5 + (t * 20 % 5), drop - 14); g.lineTo(bx + k * 5 + (t * 20 % 5), drop + 14); g.stroke(); }
    g.lineWidth = 2;
    for (var r = 0; r < 10; r++) { // sparkles off the ball
      var a = r / 10 * Math.PI * 2 + t * 2, len = 10 + 8 * Math.abs(Math.sin(t * 7 + r));
      g.strokeStyle = COLS[r % COLS.length]; g.beginPath(); g.moveTo(bx + Math.cos(a) * 18, drop + Math.sin(a) * 18); g.lineTo(bx + Math.cos(a) * (18 + len), drop + Math.sin(a) * (18 + len)); g.stroke();
    }
    [0.2, 0.9, 1.6, 2.3, 3.0, 3.7].forEach(function (at, n) { // fireworks: a burst every 0.7 s somewhere up high
      var e = t - at; if (e < 0 || e > 1.1) return;
      var fx = w * (0.15 + 0.7 * HikeArt.noise(n + 3.3)), fy = h * (0.12 + 0.3 * HikeArt.noise(n + 7.1)), rad = 10 + e * 55;
      g.globalAlpha = fade(t) * (1 - e / 1.1); g.lineWidth = 2.5;
      for (var s = 0; s < 14; s++) {
        var an = s / 14 * Math.PI * 2;
        g.strokeStyle = COLS[(s + n) % COLS.length]; g.beginPath(); g.moveTo(fx + Math.cos(an) * rad * 0.6, fy + Math.sin(an) * rad * 0.6); g.lineTo(fx + Math.cos(an) * rad, fy + Math.sin(an) * rad); g.stroke();
      }
    });
    g.globalAlpha = fade(t);
    for (var i = 0; i < 140; i++) { // colour confetti, lots of it
      var x = HikeArt.noise(i) * w + Math.sin(t * 4 + i) * 14, y = -10 + t * (h * 0.3 + HikeArt.noise(i + 0.4) * h * 0.4) - HikeArt.noise(i + 0.8) * h * 0.8;
      g.save(); g.translate(x, y); g.rotate(t * 8 * (HikeArt.noise(i + 0.2) - 0.5) + i);
      g.fillStyle = COLS[i % COLS.length]; g.fillRect(-4, -2, 8, 4); g.restore();
    }
    g.restore();
  }
  // The peak's name on a banner across the top while the party lasts (owner, Dec 17 2026: "A banner when you have a
  // peak party to say which peak it is"). It drops in, then fades with the party. Look (white ribbon, black ink, tails
  // folded behind) is Claude's call.
  var name = "";
  /** the summit being celebrated @param {string} peak */
  function named(peak) { name = peak || ""; }
  /** @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {number} t */
  function banner(g, w, h, t) {
    if (!name) return;
    var F = " Roboto, system-ui, sans-serif", H = 34, drop = Math.min(1, t / 0.35);
    g.save(); g.globalAlpha = fade(t); g.font = "700 18px" + F;
    var tw = Math.min(g.measureText(name).width, w - 90), bw = tw + 40, x = (w - bw) / 2, y = 14 + (1 - drop) * -60;
    g.lineJoin = "round"; g.strokeStyle = "#000"; g.lineWidth = 2;
    [[x - 14, x + 4], [x + bw + 14, x + bw - 4]].forEach(function (e) { // the tails, behind
      var out = e[0], tail = [[e[1], y + 8], [out, y + 8], [out + (out < x ? 8 : -8), y + 8 + H / 2], [out, y + 8 + H], [e[1], y + 8 + H]];
      g.fillStyle = "#d9d9d9"; g.beginPath(); tail.forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fill(); g.stroke();
    });
    g.fillStyle = "#fff"; g.beginPath(); g.rect(x, y, bw, H); g.fill(); g.stroke();
    g.fillStyle = "#000"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, w / 2, y + H / 2 + 1, w - 90);
    g.restore();
  }
  /** Jump height of the hiker t seconds in: big, bouncy, the whole time. @param {number} t */
  function hop(t) { return t >= S ? 0 : Math.abs(Math.sin(t * Math.PI * 2.4)) * 30 * fade(t); }

  return { back: back, front: front, banner: banner, named: named, hop: hop, S: S };
})();
