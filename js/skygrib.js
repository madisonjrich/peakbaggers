// @ts-check
// WEATHER FILE READER. NOAA publishes its forecasts as "GRIB2" files: big grids of numbers, squeezed small. This reads one of those
// grids and keeps only the few rows and columns around the High Peaks. Checked number for number against ECMWF's own reader
// (eccodes) in tests/sky-test.js. It handles the one packing NOAA uses here (template 5.3, "complex packing with spatial
// differencing") and stops with an error on anything else, so a change at NOAA shows as "not available", never as wrong clouds.
var SkyGrib = (function () {
  "use strict";
  // GridBox: columns i0..i1-1, rows j0..j1-1 (types/model.d.ts)

  /** Reads numbers that are any count of bits long. @param {Uint8Array} b @param {number} at first byte */
  function bits(b, at) {
    var pos = at * 8;
    return {
      /** @param {number} n */
      read: function (n) {
        var v = 0, left = n;
        while (left > 0) {
          var off = pos & 7, take = Math.min(8 - off, left);
          v = v * (1 << take) + ((b[pos >> 3] >> (8 - off - take)) & ((1 << take) - 1));
          pos += take; left -= take;
        }
        return v;
      },
      /** @param {number} n */ skip: function (n) { pos += n; },
      align: function () { pos = (pos + 7) & ~7; }
    };
  }
  /** GRIB writes a minus sign as the top bit. @param {number} v @param {number} n bits */
  function signed(v, n) { var top = Math.pow(2, n - 1); return v >= top ? top - v : v; }

  /** One grid, cut to the box, row by row. @param {Uint8Array} b the bytes of one message @param {GridBox} box @returns {Float32Array} */
  function decode(b, box) {
    var d = new DataView(b.buffer, b.byteOffset, b.byteLength);
    if (d.getUint32(0) !== 0x47524942 || b[7] !== 2) throw new Error("grib: not a GRIB2 message");
    var at = 16, nx = 0, ny = 0, s5 = -1, s7 = -1;
    while (at + 5 <= b.length && d.getUint32(at) !== 0x37373737) {
      var len = d.getUint32(at), n = b[at + 4];
      if (len < 5) throw new Error("grib: broken section");
      if (n === 3) {
        if (d.getUint16(at + 12) !== 30) throw new Error("grib: not the grid we know");
        nx = d.getUint32(at + 30); ny = d.getUint32(at + 34);
        if (b[at + 64] !== 0x40) throw new Error("grib: rows run another way");
      }
      if (n === 5) s5 = at;
      if (n === 6 && b[at + 5] !== 255) throw new Error("grib: has a bitmap");
      if (n === 7) s7 = at + 5;
      at += len;
    }
    if (s5 < 0 || s7 < 0 || box.i1 > nx || box.j1 > ny) throw new Error("grib: incomplete");
    var kind = d.getUint16(s5 + 9), ref = d.getFloat32(s5 + 11), E = Math.pow(2, signed(d.getUint16(s5 + 15), 16)), D = Math.pow(10, -signed(d.getUint16(s5 + 17), 16)), width = b[s5 + 19];
    var w = box.i1 - box.i0, out = new Float32Array(w * (box.j1 - box.j0));
    if (width === 0 && kind === 0) return out.fill(ref * D); // the same number everywhere
    if (kind !== 3) throw new Error("grib: packing " + kind);
    var missing = b[s5 + 22], groups = d.getUint32(s5 + 31), refW = b[s5 + 35], bitsW = b[s5 + 36], refL = d.getUint32(s5 + 37), stepL = b[s5 + 41], lastL = d.getUint32(s5 + 42), bitsL = b[s5 + 46], order = b[s5 + 47], nb = b[s5 + 48];
    if (missing > 1 || order < 1 || order > 2) throw new Error("grib: packing options");
    var r = bits(b, s7), first = r.read(nb * 8), second = order === 2 ? r.read(nb * 8) : 0, low = signed(r.read(nb * 8), nb * 8), g;
    first = signed(first, nb * 8); second = signed(second, nb * 8);
    var refs = new Float64Array(groups), widths = new Uint8Array(groups), lens = new Uint32Array(groups);
    for (g = 0; g < groups; g++) refs[g] = r.read(width); r.align();
    for (g = 0; g < groups; g++) widths[g] = refW + r.read(bitsW); r.align();
    for (g = 0; g < groups; g++) lens[g] = refL + stepL * r.read(bitsL); r.align();
    lens[groups - 1] = lastL;
    // Each number is stored as the change of the change from the one before it, so every point up to our last row has to be read in turn.
    var end = box.j1 * nx, p = 0, seen = 0, a1 = 0, a2 = 0, noneRef = Math.pow(2, width) - 1;
    for (g = 0; g < groups && p < end; g++) {
      var gw = widths[g], gr = refs[g], none = Math.pow(2, gw) - 1;
      for (var k = lens[g]; k > 0 && p < end; k--, p++) {
        var raw = gw ? r.read(gw) : 0, v;
        if (missing && (gw ? raw === none : gr === noneRef)) v = NaN;
        else {
          if (seen === 0) v = first; else if (seen === 1 && order === 2) v = second;
          else v = order === 2 ? raw + gr + low + 2 * a1 - a2 : raw + gr + low + a1;
          seen++; a2 = a1; a1 = v;
        }
        var col = p % nx;
        if (p >= box.j0 * nx && col >= box.i0 && col < box.i1) out[((p - col) / nx - box.j0) * w + col - box.i0] = (ref + v * E) * D;
      }
    }
    if (p < end) throw new Error("grib: too short");
    return out;
  }

  // The grid itself: HRRR's 3 km squares on a cone-shaped (Lambert) map, numbers from the files' own header.
  var R = 6371229, STEP = 3000, RAD = Math.PI / 180, N = Math.sin(38.5 * RAD), LON0 = 262.5 - 360;
  var F = Math.cos(38.5 * RAD) * Math.pow(Math.tan(Math.PI / 4 + 38.5 * RAD / 2), N) / N;
  /** @param {number} lat @param {number} lon @returns {[number, number]} */
  function flat(lat, lon) { var rho = R * F / Math.pow(Math.tan(Math.PI / 4 + lat * RAD / 2), N), t = N * (lon - LON0) * RAD; return [rho * Math.sin(t), -rho * Math.cos(t)]; }
  var ORIGIN = flat(21.138123, 237.280472 - 360);
  /** Column and row (with fractions) of a place. @param {number} lat @param {number} lon @returns {[number, number]} */
  function cell(lat, lon) { var q = flat(lat, lon); return [(q[0] - ORIGIN[0]) / STEP, (q[1] - ORIGIN[1]) / STEP]; }

  return { decode: decode, cell: cell };
})();
