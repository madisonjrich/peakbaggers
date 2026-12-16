// @ts-check
// HIKING SIMULATOR: CLOTHES AND WINTER GROUND (owner, Dec 12 2026, round 7): sunglasses, wool hat, gaiters, rain poncho,
// cape, flip-flops, the expedition suit (and puffy sleeves), triangle microspikes, old-school woven snowshoes and their
// prints, and the snow lying on the ground that you pack down behind you. Drawn in the hiker's frame ((0, 0) = the
// boots) except snow() and prints(), which use the side view's feet -> screen. Shapes and colours are Claude's.
var HikeWear = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", WOOD = "#8a4b16", LEATHER = "#C9A26B";

  /** Stroke the current path as an arm, leg or body: plain black, or a fat sleeve in col (puffy jacket, expedition
   * suit; owner: "Puffy jacket on the sleeves also"). @param {CanvasRenderingContext2D} g @param {string} col */
  function limb(g, col) {
    if (!col) { g.stroke(); return; }
    var w = g.lineWidth;
    g.save(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); g.strokeStyle = col; g.lineWidth = 6.6; g.stroke(); g.restore();
    g.lineWidth = w;
  }
  /** fur-trimmed hood round the head (expedition suit) @param {CanvasRenderingContext2D} g @param {number} hx @param {number} hy @param {number} rad */
  function hood(g, hx, hy, rad) {
    g.save(); g.strokeStyle = "#F07F1A"; g.lineWidth = 3; g.beginPath(); g.arc(hx, hy, rad + 2.5, Math.PI * 0.35, Math.PI * 1.85); g.stroke();
    g.strokeStyle = "#9a9a9a"; g.lineWidth = 1.2; g.setLineDash([1.5, 1.5]); g.beginPath(); g.arc(hx, hy, rad + 4.5, Math.PI * 0.35, Math.PI * 1.85); g.stroke();
    g.restore();
  }
  /** @param {CanvasRenderingContext2D} g @param {number} hx @param {number} hy @param {number} rad */
  function shades(g, hx, hy, rad) {
    g.save(); g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.moveTo(hx - rad + 1, hy - 2); g.lineTo(hx + rad - 3, hy - 2); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.roundRect(hx + rad - 5, hy - 3.5, 7, 4.5, [1, 1, 3, 3]); g.fill();
    g.restore();
  }
  /** striped wool hat with a pom-pom on top @param {CanvasRenderingContext2D} g @param {number} hx @param {number} top @param {number} rad */
  function woolhat(g, hx, top, rad) {
    var r = rad + 1;
    g.save(); g.strokeStyle = INK; g.lineWidth = 1.2;
    g.beginPath(); g.arc(hx, top + r, r, Math.PI, 0); g.closePath(); g.fillStyle = "#D21219"; g.fill(); g.stroke();
    g.save(); g.clip(); g.fillStyle = PAPER; g.fillRect(hx - r, top + r * 0.35, r * 2, r * 0.22); g.restore();
    g.fillStyle = "#D21219"; g.fillRect(hx - r - 0.5, top + r - 2, r * 2 + 1, 3); g.strokeRect(hx - r - 0.5, top + r - 2, r * 2 + 1, 3); // turned-up brim
    g.fillStyle = PAPER; g.beginPath(); g.arc(hx, top - 2, 3, 0, Math.PI * 2); g.fill(); g.stroke(); // pom-pom
    g.restore();
  }
  /** tan gaiters over the lower legs @param {CanvasRenderingContext2D} g @param {number[][][]} legs [knee, foot] pairs */
  function gaiters(g, legs) {
    g.save(); g.lineCap = "butt";
    legs.forEach(function (lg) {
      var k = lg[0], f = lg[1], a = [k[0] + (f[0] - k[0]) * 0.35, k[1] + (f[1] - k[1]) * 0.35], b = [k[0] + (f[0] - k[0]) * 0.92, k[1] + (f[1] - k[1]) * 0.92];
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = INK; g.lineWidth = 6.4; g.stroke(); g.strokeStyle = LEATHER; g.lineWidth = 4.4; g.stroke();
    });
    g.restore();
  }
  /** yellow rain poncho from the neck, over the pack @param {CanvasRenderingContext2D} g @param {number[]} hip @param {number[]} neck */
  function poncho(g, hip, neck) {
    g.save(); g.fillStyle = "#F8BA0F"; g.strokeStyle = INK; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(neck[0] - 3, neck[1] - 1); g.lineTo(neck[0] + 4, neck[1] - 1); g.lineTo(hip[0] + 9, hip[1] + 4); g.lineTo(hip[0] - 22, hip[1] + 4); g.lineTo(neck[0] - 19, neck[1] + 4); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(neck[0] - 9, neck[1] + 8); g.lineTo(hip[0] - 10, hip[1] + 3); g.stroke(); // a fold
    g.restore();
  }
  /** red cape flowing out behind, rippling with each step @param {CanvasRenderingContext2D} g @param {number[]} hip @param {number[]} neck @param {number} step */
  function cape(g, hip, neck, step) {
    var w = step % 2 ? 3 : -3;
    g.save(); g.fillStyle = "#D21219"; g.strokeStyle = INK; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(neck[0] + 1, neck[1] + 1); g.quadraticCurveTo(neck[0] - 20, neck[1] + 8 + w, hip[0] - 34, hip[1] + 6);
    g.quadraticCurveTo(hip[0] - 26, hip[1] + 12 - w, hip[0] - 18, hip[1] + 8); g.quadraticCurveTo(hip[0] - 14, neck[1] + 20, neck[0] - 2, neck[1] + 4); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  /** On each foot: triangle microspikes, woven snowshoes, or flip-flops. @param {CanvasRenderingContext2D} g @param {number[][]} pts @param {string[]} wear @param {number} step */
  function feet(g, pts, wear, step) {
    g.save(); g.strokeStyle = INK; g.lineCap = "round"; g.lineJoin = "round";
    pts.forEach(function (f, i) {
      var x = f[0], y = f[1];
      if (wear.indexOf("shoes") >= 0) shoe(g, x + 3, y - 3); // sits on the snow, not in it
      else if (wear.indexOf("spikes") >= 0) { // little triangle teeth under the boot (owner: "triangles spikes instead of lines")
        g.fillStyle = INK; g.beginPath(); for (var s = -4; s <= 6; s += 3.3) { g.moveTo(x + s - 1.4, y); g.lineTo(x + s + 1.4, y); g.lineTo(x + s, y + 3.4); g.closePath(); } g.fill();
      } else if (wear.indexOf("flops") >= 0) { // a thin sole that slaps down a beat behind the foot
        var tip = (step + i) % 2 ? 3 : 0;
        g.lineWidth = 2.4; g.strokeStyle = "#3A9FD8"; g.beginPath(); g.moveTo(x - 4, y + 1); g.lineTo(x + 8, y + 1 + tip); g.stroke();
        g.lineWidth = 1; g.strokeStyle = INK; g.beginPath(); g.moveTo(x + 4, y + 1); g.lineTo(x + 2, y - 2); g.stroke();
      }
    });
    g.restore();
  }
  // An old-school snowshoe (owner: "like old school leather woven snowshoes"): a long teardrop wooden frame, tail behind,
  // laced with crossing rawhide.
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y */
  function shoe(g, x, y) {
    g.save(); g.translate(x, y);
    var o = new Path2D(); o.moveTo(11, 0); o.bezierCurveTo(11, -4.5, 2, -4.5, -5, -2.2); o.lineTo(-17, 0); o.lineTo(-5, 2.2); o.bezierCurveTo(2, 4.5, 11, 4.5, 11, 0); o.closePath();
    g.fillStyle = "#f3e6cc"; g.fill(o);
    g.save(); g.clip(o); g.strokeStyle = "#7a5a2e"; g.lineWidth = 0.7; g.beginPath(); // the rawhide weave, criss-crossed
    for (var d = -22; d <= 14; d += 2.6) { g.moveTo(d, -5); g.lineTo(d + 5, 5); g.moveTo(d, 5); g.lineTo(d + 5, -5); } g.stroke(); g.restore();
    g.strokeStyle = WOOD; g.lineWidth = 1.8; g.stroke(o); // the bent-wood frame
    g.strokeStyle = WOOD; g.lineWidth = 1.2; g.beginPath(); g.moveTo(5, -3.6); g.lineTo(5, 3.6); g.moveTo(-4, -2.4); g.lineTo(-4, 2.4); g.stroke(); // cross bars
    g.restore();
  }
  // Winter snow on the ground (owner, Dec 12 2026: "a little snow on the ground and you should pack the snow down behind
  // you"): a soft layer ahead of you, pressed thin where you've walked.
  /** @param {CanvasRenderingContext2D} g @param {(ft: number) => [number, number]} xy @param {number} a @param {number} b @param {number} ftNow @param {number} px */
  function snow(g, xy, a, b, ftNow, px) {
    /** depth (px) at ft @param {number} ft */
    function deep(ft) { var t = Math.max(0, Math.min(1, (ft - ftNow + 2) / 6)); return (3 + 6 * t) * Math.max(0.5, px); }
    var step = Math.max(2, (b - a) / 200), top = [];
    for (var ft = a; ft <= b; ft += step) { var p = xy(ft); top.push([p[0], p[1] - deep(ft)]); }
    g.save(); g.beginPath(); g.moveTo(xy(a)[0], xy(a)[1]);
    top.forEach(function (p) { g.lineTo(p[0], p[1]); });
    for (var f2 = b; f2 >= a; f2 -= step) { var q = xy(f2); g.lineTo(q[0], q[1]); }
    g.closePath(); g.fillStyle = "#e4e9f1"; g.fill();
    g.beginPath(); top.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
    g.strokeStyle = "#a9b2c0"; g.lineWidth = 1.2; g.stroke();
    g.restore();
  }
  // Snowshoe prints in the packed snow behind you (owner: "leave prints").
  /** @param {CanvasRenderingContext2D} g @param {(ft: number) => [number, number]} xy @param {number} ftNow @param {number} px */
  function prints(g, xy, ftNow, px) {
    g.save(); g.fillStyle = "#8d97a6";
    for (var i = 1; i <= 30; i++) { // one every 10 ft so each print reads on its own
      var ft = Math.floor(ftNow / 10) * 10 - i * 10; if (ft < 0) break;
      var p = xy(ft), q = xy(ft + 2), s = Math.max(0.6, px);
      g.save(); g.translate(p[0], p[1] - 1.8 * s); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); g.scale(s, s);
      g.beginPath(); g.moveTo(5, 0); g.quadraticCurveTo(5, -1.5, 0, -1.5); g.lineTo(-6, 0); g.lineTo(0, 1.5); g.quadraticCurveTo(5, 1.5, 5, 0); g.fill(); // a teardrop pressed into the snow
      g.restore();
    }
    g.restore();
  }

  return { limb: limb, hood: hood, shades: shades, woolhat: woolhat, gaiters: gaiters, poncho: poncho, cape: cape, feet: feet, snow: snow, prints: prints };
})();
