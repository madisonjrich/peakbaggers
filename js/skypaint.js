// @ts-check
// WEATHER PICTURES for the map: the four summit symbols, the cloud layer at one height, and the slice through a mountain on its sheet.
// Each symbol has its own shape as well as its own colour: sunlit mountain = clear view, mountain standing out of a cloud = above the
// clouds, mountain with a question mark = could go either way, cloud over the mountain = in cloud.
var SkyPaint = (function () {
  "use strict";
  var MTN = "M1.5 20.5 9.5 5l3.6 6.2L15.8 8l8.7 12.5z", EDGE = 'stroke="#fff" stroke-width="1.6" stroke-linejoin="round"';
  /** @param {number} y @param {string} fill */
  function puff(y, fill) { return '<path transform="translate(0 ' + y + ')" d="M6 12.5h14.5a4 4 0 0 0 .3-8 5.8 5.8 0 0 0-10.9-1.6A4.9 4.9 0 0 0 6 12.5z" fill="' + fill + '" stroke="#15171c" stroke-width="1.2"/>'; }
  /** @type {Record<string, string>} */
  var INSIDE = {
    clear: '<path d="' + MTN + '" fill="#F8BA0F" ' + EDGE + "/>",
    above: '<path d="M4 18 11 2l3.4 6L17 5l6 13z" fill="#3A9FD8" ' + EDGE + "/>" + '<path d="M3.6 21.2h18.6a3.3 3.3 0 0 0 .3-6.6 4.4 4.4 0 0 0-7.6-1.2 4.6 4.6 0 0 0-7.4.6 3.7 3.7 0 0 0-3.9 7.2z" fill="#fff" stroke="#15171c" stroke-width="1.2"/>',
    maybe: '<path d="' + MTN + '" fill="#C9CCD1" ' + EDGE + '/><text x="11.6" y="19.4" text-anchor="middle" font-family="Roboto, Arial, sans-serif" font-weight="700" font-size="12" fill="#15171c">?</text>',
    cloud: '<path d="' + MTN + '" fill="#4b5160" ' + EDGE + "/>" + puff(4.5, "#C9CCD1"),
    wait: '<path d="' + MTN + '" fill="#6b6e76" ' + EDGE + "/>"
  };
  var WORDS = { clear: "Clear view", above: "Above cloud", maybe: "Maybe", cloud: "In cloud", wait: "Loading" };
  /** @param {string} state */
  function svg(state) { return '<svg class="peak-icon sky-' + state + '" width="26" height="22" viewBox="0 0 26 22" aria-hidden="true">' + INSIDE[state] + "</svg>"; }
  /** @param {string} state */
  function icon(state) { var s = document.createElement("span"); s.className = "sky-icon"; s.innerHTML = svg(state); return s; }

  /** How solid cloud looks: nothing where you can see 10 km, two thirds where you see 1 km. @param {number} e light lost per km */
  function solid(e) { return e <= .39 ? 0 : Math.min(.88, .68 * Math.log10(e / .39)); }

  // ---- The cloud layer: one picture over the area, lined up with the web map's own projection
  var W = 240, H = 0, /** @type {Int32Array | null} */ cells = null, /** @type {Float32Array | null} */ parts = null;
  /** @param {number} lat */ function mercator(lat) { return Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)); }
  function plan() {
    var top = mercator(SkyModel.LAT[1]), low = mercator(SkyModel.LAT[0]), wide = (SkyModel.LON[1] - SkyModel.LON[0]) * Math.PI / 180, B = SkyModel.BOX, bw = B.i1 - B.i0;
    H = Math.round(W * (top - low) / wide); cells = new Int32Array(W * H); parts = new Float32Array(W * H * 2);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var lat = (Math.atan(Math.exp(top + (low - top) * (y + .5) / H)) * 2 - Math.PI / 2) * 180 / Math.PI, c = SkyGrib.cell(lat, SkyModel.LON[0] + (SkyModel.LON[1] - SkyModel.LON[0]) * (x + .5) / W), i = Math.floor(c[0]), j = Math.floor(c[1]), n = y * W + x;
      cells[n] = (j - B.j0) * bw + i - B.i0; parts[2 * n] = c[0] - i; parts[2 * n + 1] = c[1] - j;
    }
  }
  /** Draws the cloud at one height. @param {SkyHour | null} s @param {number} m metres @param {HTMLCanvasElement} canvas */
  function layer(s, m, canvas) {
    if (!cells) plan();
    var g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d")), at = /** @type {Int32Array} */ (cells), part = /** @type {Float32Array} */ (parts);
    canvas.width = W; canvas.height = H; if (!s) return;
    var bw = SkyModel.BOX.i1 - SkyModel.BOX.i0, a = s.cloud[0].map(function (_, n) { return solid(SkyModel.at(/** @type {SkyHour} */ (s), n, m)); }), img = g.createImageData(W, H);
    for (var n = 0; n < W * H; n++) {
      var c = at[n], fx = part[2 * n], fy = part[2 * n + 1], v = (a[c] * (1 - fx) + a[c + 1] * fx) * (1 - fy) + (a[c + bw] * (1 - fx) + a[c + bw + 1] * fx) * fy;
      var x = n % W, y = (n - x) / W, rim = Math.min(1, Math.min(x, y, W - 1 - x, H - 1 - y) / 14); // the edge fades, so the end of the data doesn't look like the end of a cloud
      img.data[4 * n] = 236; img.data[4 * n + 1] = 240; img.data[4 * n + 2] = 246; img.data[4 * n + 3] = 255 * v * rim;
    }
    g.putImageData(img, 0, 0);
  }

  // ---- The slice: 1,800 to 6,500 ft at one mountain, the 9 squares around it side by side
  /** @param {SkyHour} s @param {Peak} p */
  function slice(s, p) {
    var t = SkyModel.topOf(p), near = SkyModel.around(t[0], t[1]), LOW = 1800, HIGH = 6500, X = 44, w = 320, tall = 190, wide = w - X;
    /** @param {number} ft */ function y(ft) { return tall - 6 - (ft - LOW) / (HIGH - LOW) * (tall - 12); }
    var out = "", rows = 47, step = (HIGH - LOW) / rows, id = "sky-soft";
    near.forEach(function (n, k) { for (var r = 0; r < rows; r++) { var ft = LOW + r * step, o = solid(SkyModel.at(s, n, (ft + step / 2) * .3048)); if (o > .02) out += '<rect x="' + (X + k * wide / 9).toFixed(1) + '" y="' + y(ft + step).toFixed(1) + '" width="' + (wide / 9 + .6).toFixed(1) + '" height="' + (step / (HIGH - LOW) * (tall - 12) + .6).toFixed(1) + '" fill="#ECF0F6" opacity="' + o.toFixed(2) + '"/>'; } });
    var mid = X + wide / 2, top = y(p.elev), lines = [2000, 3000, 4000, 5000, 6000].map(function (ft) { return '<line x1="' + X + '" x2="' + w + '" y1="' + y(ft) + '" y2="' + y(ft) + '" stroke="#fff" stroke-opacity=".14"/><text x="' + (X - 6) + '" y="' + (y(ft) + 4) + '" text-anchor="end" font-size="12" fill="#a3a8b2">' + ft.toLocaleString() + "</text>"; }).join("");
    var box = document.createElement("div"); box.className = "sky-slice";
    box.innerHTML = '<svg viewBox="0 0 ' + w + " " + tall + '" role="img" aria-label="Cloud by height at ' + U.esc(p.name) + '"><defs><filter id="' + id + '" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation="5 2"/></filter><clipPath id="sky-box"><rect x="' + X + '" y="0" width="' + wide + '" height="' + tall + '"/></clipPath></defs>' +
      '<rect x="' + X + '" width="' + wide + '" height="' + tall + '" fill="#2b4a66"/>' + lines + '<path d="M' + (mid - 118) + " " + tall + " L" + (mid - 46) + " " + (top + (tall - top) * .5) + " L" + (mid - 30) + " " + (top + (tall - top) * .42) + " L" + mid + " " + top + " L" + (mid + 40) + " " + (top + (tall - top) * .55) + " L" + (mid + 58) + " " + (top + (tall - top) * .5) + " L" + (mid + 122) + " " + tall + '" fill="#1d2a26" stroke="#F8BA0F" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<g clip-path="url(#sky-box)"><g filter="url(#' + id + ')">' + out + "</g></g></svg>";
    return box;
  }
  return { svg: svg, icon: icon, WORDS: WORDS, INSIDE: INSIDE, layer: layer, slice: slice, solid: solid };
})();
