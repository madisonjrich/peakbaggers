// @ts-check
// 3D MAP GROUND PHOTOS near Canada. The detailed USGS photos stop at the border, and USGS sends plain white squares beyond it
// (checked Dec 26 2026: zoom 9 to 12, north of 45 degrees). Those squares are made see-through and the last few miles fade out, so
// the coarse satellite picture of the whole world lies there instead (layer "far" in js/map3d.js). All other squares pass untouched.
var Map3dTiles = (function () {
  "use strict";
  var FADE = 44.93, GONE = 45.0, ONTARIO = [44.3, -74.6]; // Ontario comes in from the north-west, below 45 degrees
  /** @param {number} y @param {number} z the latitude of a square's top edge */
  function lat(y, z) { return Math.atan(Math.sinh(Math.PI * (1 - 2 * y / Math.pow(2, z)))) * 180 / Math.PI; }
  /** @param {{ url: string }} req usgs://zoom/row/column @param {AbortController} stop @returns {Promise<{ data: ArrayBuffer | ImageBitmap }>} */
  function square(req, stop) {
    var p = req.url.replace("usgs://", "").split("/").map(Number), z = p[0], y = p[1], x = p[2];
    var top = lat(y, z), west = x / Math.pow(2, z) * 360 - 180, border = top > FADE, west2 = top > ONTARIO[0] && west < ONTARIO[1];
    return fetch(Map3d.USGS + "USGSImageryOnly/MapServer/tile/" + z + "/" + y + "/" + x, { signal: stop.signal }).then(function (r) {
      if (!r.ok) throw new Error("photo " + r.status);
      if (!border && !west2) return r.arrayBuffer().then(function (b) { return { data: b }; });
      return r.blob().then(function (b) { return createImageBitmap(b); }).then(function (img) {
        var S = img.width, c = document.createElement("canvas"); c.width = c.height = S;
        var g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d", { willReadFrequently: true })); g.drawImage(img, 0, 0);
        var all = g.getImageData(0, 0, S, S), d = all.data;
        for (var row = 0; row < S; row++) {
          var here = lat(y + row / S, z), keep = Math.max(0, Math.min(1, (GONE - here) / (GONE - FADE)));
          for (var i = row * S * 4, end = i + S * 4; i < end; i += 4) d[i + 3] = d[i] > 252 && d[i + 1] > 252 && d[i + 2] > 252 ? 0 : 255 * keep;
        }
        g.putImageData(all, 0, 0); return createImageBitmap(c).then(function (done) { return { data: done }; });
      });
    });
  }
  /** Call once the map library is in. */
  function start() { maplibregl.addProtocol("usgs", square); }
  return { start: start };
})();
