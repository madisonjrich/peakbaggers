// @ts-check
// CAMERA VIEW, THE DRAWING: the High Peaks' names over their summits, and the outline of the horizon while lining up (js/sight.js).
// Same rules as the 3D map (js/map3dnames.js): only the 46, bigger letters = closer. The dot on a summit has the map's colours:
// green = hiked, blue = hiked in winter, grey = not yet.
var SightNames = (function () {
  "use strict";
  var RAD = Math.PI / 180, LEAN = 60 * RAD;
  /** A peak in sight. hid = behind the trees at the summit; long, lift = its name's length and how far it is moved up to clear the others.
      @typedef {{ id: string, name: string, way: number, up: number, far: number, size: number, color: string, hid: boolean, long: number, lift: number }} Seen */
  /** A name on the screen, for taps. @typedef {{ id: string, x: number, y: number, dots: { x: number, y: number }[] }} Mark */

  /** Gives every name its place, all the way around at once, so names don't jump as you turn. Nearest first; one that would touch another
      moves up. @param {CanvasRenderingContext2D} g @param {Seen[]} list @param {number} f pixels: the lens */
  function arrange(g, list, f) {
    var round = 2 * Math.PI * f, /** @type {{ x: number, y: number, r: number }[]} */ taken = [];
    list.sort(function (a, b) { return a.far - b.far; }).forEach(function (s) {
      g.font = "500 " + s.size + "px Roboto, sans-serif"; s.long = g.measureText(s.name).width; s.lift = 0;
      /** @type {typeof taken} */ var dots = [];
      for (var k = 0; k < 16; k++) {
        var x = s.way * RAD * f, y = -s.up * RAD * f - 9 - k * 9; dots = [];
        for (var a = 0; a <= s.long; a += 5) dots.push({ x: x + a * Math.cos(LEAN), y: y - a * Math.sin(LEAN), r: s.size / 2 + 1.5 });
        s.lift = k * 9;
        if (!dots.some(function (d) { return taken.some(function (o) { var dx = Math.abs(d.x - o.x); return Math.hypot(Math.min(dx, round - dx), d.y - o.y) < d.r + o.r; }); })) break;
      }
      taken = taken.concat(dots);
    });
  }
  /** @param {CanvasRenderingContext2D} g already turned with the phone, 0,0 = the middle @param {Seen[]} list @param {{ yaw: number, pitch: number }} p @param {number} f @param {number} reach how far from the middle still shows @param {string} chosen @returns {Mark[]} */
  function names(g, list, p, f, reach, chosen) {
    /** @type {Mark[]} */ var marks = [];
    g.lineJoin = "round"; g.textBaseline = "middle"; g.textAlign = "left";
    list.slice().reverse().forEach(function (s) { // nearest last, so it lies on top
      var at = SightMath.spot(s.way, s.up, p, f); if (!at || Math.abs(at[0]) > reach || Math.abs(at[1]) > reach) return;
      var x = at[0], y = at[1], foot = y - 9 - s.lift, on = s.id === chosen; g.globalAlpha = s.hid && !on ? .5 : 1;
      g.lineCap = "round"; g.strokeStyle = "rgba(0,0,0,.55)"; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, foot); g.stroke();
      g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.stroke();
      g.beginPath(); g.arc(x, y, 4, 0, 7); g.fillStyle = s.color; g.fill(); g.strokeStyle = "#fff"; g.stroke();
      g.save(); g.translate(x, foot); g.rotate(-LEAN); g.font = "500 " + s.size + "px Roboto, sans-serif";
      g.strokeStyle = "rgba(0,0,0,.75)"; g.lineWidth = 4; g.strokeText(s.name, 4, 0); g.fillStyle = on ? "#F8BA0F" : "#fff"; g.fillText(s.name, 4, 0); g.restore();
      var dots = [{ x: x, y: y }]; for (var a = 0; a <= s.long + 4; a += 8) dots.push({ x: x + a * Math.cos(LEAN), y: foot - a * Math.sin(LEAN) });
      marks.push({ id: s.id, x: x, y: y, dots: dots });
    });
    g.globalAlpha = 1; return marks;
  }
  /** The horizon, left out where trees stand in front of it. @param {CanvasRenderingContext2D} g @param {number[]} line every quarter degree @param {number[]} trees every degree @param {{ yaw: number, pitch: number }} p @param {number} f @param {number} reach */
  function outline(g, line, trees, p, f, reach) {
    var on = false, wide = Math.min(75, Math.atan(reach / f) / RAD / Math.max(.4, Math.cos(p.pitch * RAD)) + 3), first = Math.floor((p.yaw - wide) * 4), last = Math.ceil((p.yaw + wide) * 4);
    g.beginPath();
    for (var i = first; i <= last; i++) {
      var k = (i % 1440 + 1440) % 1440, at = trees[Math.floor(k / 4)] > line[k] ? null : SightMath.spot(i / 4, line[k], p, f);
      if (at) { if (on) g.lineTo(at[0], at[1]); else g.moveTo(at[0], at[1]); } on = !!at;
    }
    g.lineJoin = "round"; g.strokeStyle = "rgba(0,0,0,.6)"; g.lineWidth = 5; g.stroke(); g.strokeStyle = "#F8BA0F"; g.lineWidth = 2; g.stroke();
  }
  /** The peak under a tap, the closest within a finger's width. @param {Mark[]} marks @param {number} x @param {number} y */
  function under(marks, x, y) {
    var best = 26, id = ""; marks.forEach(function (m) { m.dots.forEach(function (d) { var off = Math.hypot(x - d.x, y - d.y); if (off < best) { best = off; id = m.id; } }); });
    return id;
  }
  return { arrange: arrange, names: names, outline: outline, under: under };
})();
