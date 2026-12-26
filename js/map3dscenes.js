// @ts-check
// CREW SCENES: draws the crew's 3D figures on the 3D map at true size (owner, Dec 26 2026). Each scene is modeled from one
// photo and is private (js/crewfiles.js). A scene file is a WebP picture of the ground with the shapes packed in behind it;
// the light of that hour is already painted on. One is downloaded the first time it's shown, and two are held at a time.
// The drawing programs that run on the phone's graphics chip are in js/map3dpaint.js.
var Map3dScenes = (function () {
  "use strict";
  var NEAR = 17, CLOSE = 18.6, KEEP = 2, RAD = Math.PI / 180;
  /** o = [longitude, latitude, metres up] of the phone; bear = its direction. @typedef {{ o: number[], bear: number, s: number, size: number, [k: string]: any }} Shapes */
  /** @typedef {CrewScene & { spot: number[], data: Shapes | null, asked: Promise<void> | null, made: any }} Scene */
  /** @type {any} */ var map = null;
  /** @type {any} */ var gl = null;
  /** @type {Scene[]} */ var list = [];
  /** @type {Scene[]} */ var recent = [];
  /** only: in a close-up view, the one scene to draw (or none). to = the person looked at. @type {{ only: Scene | null, eye: number[] | null, to: number[] | null }} */
  var view = { only: null, eye: null, to: null };
  var snowy = false, due = 0, changed = function () {};

  // ---- Reading a scene file
  /** Undoes the squeezing: each value was stored as a step from the one before, one byte plane at a time.
      @param {Uint8Array} raw @param {number[]} at @param {number} count @param {number} sides @param {boolean} two @param {any} out @param {number} pad */
  function steps(raw, at, count, sides, two, out, pad) {
    for (var c = 0; c < sides; c++) { var v = 0, lo = at[0] + c * count, hi = lo + sides * count; for (var i = 0; i < count; i++) { v += two ? raw[lo + i] | raw[hi + i] << 8 : raw[lo + i]; out[i * pad + c] = v; } }
    return out;
  }
  /** @param {Uint8Array} raw @param {number[]} at @param {number} count */
  function corners(raw, at, count) { var o = new Uint16Array(count), hi = 0, lo = at[0]; for (var i = 0; i < count; i++) { var v = hi - (raw[lo + i] | raw[lo + count + i] << 8); o[i] = v; if (v === hi) hi++; } return o; }
  /** @param {ArrayBuffer} buffer @returns {Promise<Shapes>} */
  function read(buffer) {
    var end = new DataView(buffer).getUint32(4, true) + 8; // the picture says its own length; the shapes follow
    var shapes = new Response(/** @type {ReadableStream} */ (new Blob([buffer.slice(end)]).stream()).pipeThrough(/** @type {any} */ (new DecompressionStream("deflate")))).arrayBuffer();
    return Promise.all([shapes, createImageBitmap(new Blob([buffer.slice(0, end)], { type: "image/webp" }), { premultiplyAlpha: "none", colorSpaceConversion: "none" })]).then(function (r) {
      var size = new DataView(r[0]).getUint32(0, true), d = JSON.parse(new TextDecoder().decode(new Uint8Array(r[0], 4, size))), raw = new Uint8Array(r[0], 4 + size);
      [d.ground].concat(d.groups, d.trees || []).forEach(function (g) {
        g.p = steps(raw, g.p, g.n, 3, true, new Int16Array(g.n * 4), 4); g.i = corners(raw, g.i, g.k);
        if (g.c) g.c = steps(raw, g.c, g.n, 4, false, new Uint8Array(g.n * 4), 4);
        if (g.t) g.t = steps(raw, g.t, g.n, 2, true, new Uint16Array(g.n * 2), 2);
      });
      d.image = r[1]; return d;
    });
  }
  /** The scene's own ground under the phone, metres from the phone (so below zero). The scenes were built on finer heights than the map's,
      which run up to 16 m lower on sharp summits (measured Dec 26 2026); setting this on the map's ground keeps a scene from floating. @param {Shapes} d */
  function under(d) {
    var p = d.ground.p, best = Infinity, y = 0;
    for (var i = 0; i < p.length; i += 4) { var far = p[i] * p[i] + p[i + 2] * p[i + 2]; if (far < best) { best = far; y = p[i + 1]; } }
    return y * d.s;
  }
  /** Gets a scene ready; the ones used longest ago are let go. @param {Scene} s @returns {Promise<void>} */
  function load(s) {
    recent = [s].concat(recent.filter(function (o) { return o !== s; })); recent.splice(KEEP).forEach(drop);
    if (s.asked) return s.asked;
    var mine = s.asked = CrewFiles.scene(s.id).then(read).then(function (d) {
      return Map3dCam.height(d.o[1], d.o[0]).then(function (m) { d.o[2] = m - under(d); }, function () {}).then(function () { if (s.asked !== mine) return; s.data = d; if (map && !map.gone) map.triggerRepaint(); });
    }).catch(function (e) { if (s.asked === mine) s.asked = null; throw e; });
    return mine;
  }
  /** @param {Scene} s */
  function drop(s) { if (s.made && gl) Map3dPaint.free(gl, s.made); s.data = s.asked = s.made = null; }

  // ---- Which scenes to draw
  /** @param {Scene} s */
  function shown(s) { return !!s.data && (Map3dCam.isBusy() ? s === view.only : map.getZoom() > NEAR); }
  /** Metres from a scene. @param {Scene} s @param {number} lon @param {number} lat */
  function away(s, lon, lat) { return Math.hypot((lon - s.spot[0]) * 79700, (lat - s.spot[1]) * 111195); }
  /** Zooming in on the map itself: scenes within reach are fetched and drawn right where they are, and the ground follows the nearest one's season. */
  function nearby() {
    if (!map || map.gone || Map3dCam.isBusy()) return;
    var c = map.getCenter(), close = map.getZoom() > NEAR - .6 ? list.filter(function (s) { return away(s, c.lng, c.lat) < 400; }).sort(function (a, b) { return away(a, c.lng, c.lat) - away(b, c.lng, c.lat); }).slice(0, KEEP) : [];
    close.slice().reverse().forEach(function (s) { var had = s.data; load(s).then(function () { if (!had) { nearby(); changed(); } }, function () {}); });
    season(!!(close.length && shown(close[0]) && close[0].winter));
  }
  /** Winter: the map's summer photos are bleached toward snow. @param {boolean} winter */
  function season(winter) {
    if (winter === snowy || !map || map.gone) return; snowy = winter;
    map.setPaintProperty("back", "background-color", winter ? "#a9b1b9" : "#3a4238");
    Map3d.PHOTOS.forEach(function (l) { map.setPaintProperty(l, "raster-saturation", winter ? -1 : 0); map.setPaintProperty(l, "raster-brightness-min", winter ? .3 : 0); map.setPaintProperty(l, "raster-contrast", winter ? .35 : 0); });
    // The map keeps painted copies of far ground in the old colours, so once the change is in they are thrown away.
    map.once("render", function () { var t = map.terrain && map.terrain.tileManager; if (t && t.freeRtt) t.freeRtt(); map.triggerRepaint(); });
  }
  /** The scene drawn close up at this spot on the map, if any: its photo pins make way for the figures. @param {number} lon @param {number} lat @param {number} reach metres */
  function here(lon, lat, reach) { return !map || Map3dCam.isBusy() || map.getZoom() < CLOSE ? null : list.filter(function (s) { return shown(s) && away(s, lon, lat) < reach; })[0] || null; }

  /** @param {any} args @param {Scene} s */
  function draw(args, s) {
    var d = /** @type {Shapes} */ (s.data), eye = [0, 999, 0], to = [0, 0, 0];
    if (!s.made) s.made = Map3dPaint.upload(gl, d);
    if (Map3dCam.isBusy()) { if (view.eye && view.to) { eye = view.eye; to = view.to; } }
    else if (map.getZoom() > CLOSE) { // zoomed in on the map itself: trees in the way step aside here too
      var w = map.transform.getCameraLngLat(), p = s.stops[0], b = d.bear * RAD;
      to = [p[1] * Math.cos(b) + p[2] * Math.sin(b), p[3], p[1] * Math.sin(b) - p[2] * Math.cos(b)];
      eye = [(w.lng - d.o[0]) * 111195 * Math.cos(d.o[1] * RAD), map.transform.getCameraAltitude() - d.o[2], (d.o[1] - w.lat) * 111195];
    }
    Map3dPaint.draw(gl, s.made, Map3dPaint.matrix(args, d.o), { eye: eye, to: to, s: d.s, size: d.size, winter: !!s.winter });
  }
  var layer = { id: "crew", type: "custom", renderingMode: "3d",
    onAdd: /** @param {any} _ @param {any} g */ function (_, g) { gl = g; Map3dPaint.start(); list.forEach(function (s) { s.made = null; drop(s); }); }, // also after the phone took the graphics memory back
    render: /** @param {any} _ @param {any} args */ function (_, args) { list.forEach(function (s) { if (shown(s)) draw(args, s); }); } };

  /** @param {any} m the map @param {CrewBook} book @param {() => void} after called when a scene has appeared on the map */
  function start(m, book, after) {
    map = m; changed = after; snowy = false; recent = []; view.only = null;
    list = book.scenes.map(function (s) { var p = book.photos[s.photo]; return Object.assign({}, s, { spot: [p.lo, p.la], data: null, asked: null, made: null }); });
    map.addLayer(layer, "peaks");
    map.on("move", function () { if (!due) due = window.setTimeout(function () { due = 0; nearby(); }, 250); });
  }
  /** Close-up views: draw only this scene, or none. @param {Scene | null} s */
  function only(s) { view.only = s; view.eye = view.to = null; }
  /** @param {number[]} eye @param {number[]} to metres east, up, south of the scene's phone */
  function looking(eye, to) { view.eye = eye; view.to = to; }
  function stop() { if (map) list.forEach(function (s) { s.data = s.asked = s.made = null; }); list = []; recent = []; map = gl = null; only(null); }
  /** The scene made from a photo. @param {number} n @returns {Scene | null} */
  function ofPhoto(n) { return list.filter(function (s) { return s.photo === n; })[0] || null; }
  /** The scene on a peak. @param {string} id @returns {Scene | null} */
  function onPeak(id) { return list.filter(function (s) { return s.peak === id; })[0] || null; }
  return { start: start, stop: stop, load: load, only: only, looking: looking, season: season, nearby: nearby, here: here, ofPhoto: ofPhoto, onPeak: onPeak, all: function () { return list; } };
})();
