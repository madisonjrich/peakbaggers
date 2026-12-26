// @ts-check
// NAMES IN SIGHT: writes the High Peaks' names over their summits in the 3D map's stand-here views. Bigger letters = closer
// (owner's rule from the 3D photo page, Dec 24 2026).
var Map3dNames = (function () {
  "use strict";
  var h = U.h, RAD = Math.PI / 180;
  /** @typedef {{ x: number, y: number, r: number }} Dot */

  /** Where a summit falls on the screen. @param {HTMLElement} box @param {Eye3d} e @param {string} id */
  function spot(box, e, id) {
    var t = SUMMITS[id], turn = e.bearing * RAD, tip = (e.pitch - 90) * RAD, f = box.clientHeight / 2 / Math.tan(e.fov * RAD / 2);
    var east = (t[1] - e.lon) * 111195 * Math.cos((e.lat + t[0]) / 2 * RAD), north = (t[0] - e.lat) * 111195, far = Math.hypot(east, north);
    var up = t[2] - e.alt - far * far / 14900000; // the last part is the Earth's curve
    var side = east * Math.cos(turn) - north * Math.sin(turn), ahead = east * Math.sin(turn) + north * Math.cos(turn), deep = ahead * Math.cos(tip) + up * Math.sin(tip);
    return { name: U.peak(id).short, far: far, size: Math.max(11, Math.min(18, 18 - 7 * Math.log(far / 1600) / Math.log(18))), deep: deep, // 18 px within a mile, down to 11 px from about 18 miles
      x: box.clientWidth / 2 + f * side / deep, y: box.clientHeight / 2 - f * (up * Math.cos(tip) - ahead * Math.sin(tip)) / deep };
  }
  /** Names lean up from their summits, nearest first; one that would touch another moves up a little.
      @param {HTMLElement} names where they go @param {HTMLElement} box the view @param {Eye3d} e @param {string} ids peaks in sight, spaces between @param {number} floor px from the top; nothing below this */
  function write(names, box, e, ids, floor) {
    U.clear(names);
    var W = box.clientWidth, pen = /** @type {CanvasRenderingContext2D} */ (document.createElement("canvas").getContext("2d")), lean = 60 * RAD;
    /** @type {Dot[]} */ var taken = [];
    ids.split(" ").filter(Boolean).map(function (id) { return spot(box, e, id); }).filter(function (s) { return s.far > 150 && s.deep > 0 && s.x > 4 && s.x < W - 4 && s.y > 90 && s.y < floor; })
      .sort(function (a, b) { return b.size - a.size; }).forEach(function (s) {
        pen.font = "500 " + s.size + "px Roboto"; var long = pen.measureText(s.name).width;
        for (var k = 0; k < 14; k++) {
          var foot = s.y - 8 - k * 9, left = s.x + long * Math.cos(lean) > W - 4, /** @type {Dot[]} */ dots = [];
          for (var a = 0; a <= long; a += 5) dots.push({ x: s.x + (left ? -1 : 1) * a * Math.cos(lean), y: foot - a * Math.sin(lean), r: s.size / 2 + 1 });
          if (foot - long * Math.sin(lean) < 60) return;
          if (dots.some(function (d) { return taken.some(function (o) { return Math.hypot(d.x - o.x, d.y - o.y) < d.r + o.r; }); })) continue;
          taken = taken.concat(dots);
          names.appendChild(h("i", { style: "left:" + s.x + "px;top:" + foot + "px;height:" + (s.y - foot) + "px" }));
          names.appendChild(h("span", { class: left ? "left" : null, style: "left:" + s.x + "px;top:" + foot + "px;font-size:" + s.size + "px" }, s.name)); return;
        }
      });
  }
  return { write: write };
})();
