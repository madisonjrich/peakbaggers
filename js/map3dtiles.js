// @ts-check
// 3D MAP SQUARES, cleaned as they come in. Ground photos near Canada: The detailed USGS photos stop at the border, and USGS sends plain white squares beyond it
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
  // ---- Heights
  // The far-off height squares (zoom 11 and out) carry a few bad spots: one near Burlington stands 8 km tall and looked like a spike from
  // Whiteface and Cascade (owner, Dec 26 2026), others are deep pits. A spot that is far off the ground around it takes the height of its
  // neighbours. Tried on all 704 squares around here at zoom 8 to 11: 828 spots changed, none within 1.5 km of a High Peak.
  var ODD = [900, 900, 900, 500, 400, 300], LONE = [1200, 1200, 350, 280, 180, 130], ROUND = [[-4, 0], [4, 0], [0, -4], [0, 4], [-3, -3], [-3, 3], [3, -3], [3, 3]]; // at zoom 6 to 11: metres off the middle of its neighbours, or past every one of them, that count as wrong. (A High Peak stands at most 264, 221, 120 and 74 above all of them at zoom 8 to 11.)
  /** @param {{ url: string }} req heights://zoom/column/row @param {AbortController} stop @returns {Promise<{ data: ArrayBuffer | ImageBitmap }>} */
  function heights(req, stop) {
    var path = req.url.replace("heights://", ""), z = Number(path.split("/")[0]);
    return fetch(Map3d.HEIGHTS.replace("{z}/{x}/{y}", path), { signal: stop.signal }).then(function (r) {
      if (!r.ok) throw new Error("heights " + r.status);
      if (z > 11) return r.arrayBuffer().then(function (b) { return { data: b }; });
      return r.blob().then(function (b) { return createImageBitmap(b, { colorSpaceConversion: "none", premultiplyAlpha: "none" }); }).then(function (img) {
        var S = img.width, c = document.createElement("canvas"); c.width = c.height = S;
        var g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d", { willReadFrequently: true })); g.drawImage(img, 0, 0);
        var all = g.getImageData(0, 0, S, S); if (smooth(all.data, S, ODD[Math.max(0, z - 6)], LONE[Math.max(0, z - 6)])) g.putImageData(all, 0, 0);
        return createImageBitmap(c).then(function (done) { return { data: done }; });
      });
    });
  }
  /** @param {Uint8ClampedArray} d the square's picture; its colours are heights @param {number} S @param {number} odd @param {number} lone @returns {number} how many spots changed */
  function smooth(d, S, odd, lone) {
    var h = new Float32Array(S * S), n = 0, near = new Float32Array(8);
    for (var i = 0; i < h.length; i++) h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
      for (var k = 0; k < 8; k++) near[k] = h[Math.max(0, Math.min(S - 1, y + ROUND[k][0])) * S + Math.max(0, Math.min(S - 1, x + ROUND[k][1]))];
      var v = h[y * S + x]; if (Math.abs(v - near[0]) < lone && v > -60 && v < 1950) continue; // nearly every spot stops here
      near.sort(); var fair = (near[3] + near[4]) / 2; if (Math.abs(v - fair) <= odd && v - near[7] <= lone && near[0] - v <= lone && v >= -60 && v <= 1950) continue;
      var up = Math.max(-60, fair) + 32768, o = (y * S + x) * 4; d[o] = Math.floor(up / 256); d[o + 1] = Math.floor(up) % 256; d[o + 2] = Math.floor(up % 1 * 256); n++;
    }
    return n;
  }
  /** Call once the map library is in. */
  function start() { maplibregl.addProtocol("usgs", square); maplibregl.addProtocol("heights", heights); }
  return { start: start, smooth: smooth };
})();
