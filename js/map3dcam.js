// @ts-check
// 3D MAP CAMERA: moves shared by the 3D map's close-up views: from the top (js/map3dtop.js), where a photo was taken
// (js/map3dphoto.js) and walking around a crew scene (js/map3dcrew.js). Uses inner parts of MapLibre 5.24.2.
var Map3dCam = (function () {
  "use strict";
  var RAD = Math.PI / 180, REACH = 80, USUAL = 36.87; // USUAL: the map library's own lens, degrees top to bottom
  var LABELS = ["peaks", "names", "sites", "parking"], EDGES = [[-83, 38.5], [-67, 49]]; // New York and its neighbors (owner, Dec 26 2026: the first, tighter fence stopped zooming out)
  var busy = false, run = 0;
  var limit = { zoom: 17.5, out: 5, edges: EDGES }; // goes up when there are crew scenes to get close to (js/map3dpins.js)

  /** Puts the camera at a spot in the air (pitch 90 = level). The library aims at a point in front of the camera and loads
      detail to suit that point, so the point is kept close: that keeps the ground underfoot sharp. @param {any} map @param {Eye3d} e */
  function aim(map, e) {
    var reach = e.reach || REACH, pitch = Math.abs(e.pitch - 90) < .05 ? 89.95 : e.pitch; // dead level makes the library ask for endless detail and stop
    var out = reach * Math.sin(pitch * RAD), lat = e.lat + out * Math.cos(e.bearing * RAD) / 111195;
    if (map.getVerticalFieldOfView() !== e.fov) map.setVerticalFieldOfView(e.fov);
    map.jumpTo({ center: [e.lon + out * Math.sin(e.bearing * RAD) / (111195 * Math.cos(e.lat * RAD)), lat], elevation: e.alt - reach * Math.cos(pitch * RAD), zoom: zoomAt(map, lat, reach, e.fov), bearing: e.bearing, pitch: pitch });
  }
  /** (40030229 = the library's own size of the Earth, metres round.) The zoom at which a point this many metres off fills the view as this lens would. @param {any} map @param {number} lat @param {number} metres @param {number} fov */
  function zoomAt(map, lat, metres, fov) { return Math.log2(40030229 * Math.cos(lat * RAD) / 512 / (metres / (map.getContainer().clientHeight / 2 / Math.tan(fov * RAD / 2)))); }
  /** Where the camera is now. @param {any} map @returns {Eye3d} */
  function now(map) {
    var t = map.transform, c = t.getCameraLngLat(), m = map.getCenter(), alt = t.getCameraAltitude();
    return { lat: c.lat, lon: c.lng, alt: alt, bearing: map.getBearing(), pitch: map.getPitch(), fov: map.getVerticalFieldOfView(),
      reach: Math.hypot((m.lng - c.lng) * 111195 * Math.cos(c.lat * RAD), (m.lat - c.lat) * 111195, alt - map.getCenterElevation()) };
  }
  function still() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  /** Runs a move over some time; a new move or stop() ends it. step gets 0 to 1. @param {number} ms @param {(k: number) => void} step */
  function over(ms, step) {
    var t0 = performance.now(), mine = ++run; if (still() || ms <= 0) return step(1);
    (function frame() { if (mine !== run) return; var k = Math.min(1, (performance.now() - t0) / ms); step(k); if (k < 1) requestAnimationFrame(frame); })();
  }
  function stop() { run++; }

  /** Hides the map's own signs and lets the camera go anywhere; false puts it back. @param {any} map @param {boolean} yes */
  function quiet(map, yes) {
    busy = yes; document.body.classList.toggle("m3-full", yes); if (map.gone) return; // the whole screen for the view: no menu or hikers' names (css/map3d.css)
    map.getContainer().parentNode.classList.toggle("m3-looking", yes); map.resize();
    LABELS.forEach(function (l) { map.setLayoutProperty(l, "visibility", yes ? "none" : "visible"); });
    map.setMaxBounds(yes ? null : EDGES);
    map.setMaxPitch(yes ? 130 : 82); map.setMinZoom(yes ? 0 : limit.out); map.setMaxZoom(yes ? 24 : limit.zoom); map.setCenterClampedToGround(!yes);
    if (!yes) map.setVerticalFieldOfView(USUAL);
  }
  /** Where the map is, to come back to. @param {any} map */
  function place(map) { var c = map.getCenter(); return { center: [c.lng, c.lat], zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), elevation: map.getCenterElevation() }; }

  /** Moves the map over a spot whose height is known. The library only knows the ground it has loaded, so it is told the height
      first; without this the camera could end up inside the mountain. @param {any} map @param {string} how flyTo or easeTo @param {any} to @param {number | null} alt metres */
  function go(map, how, to, alt) {
    var t = map.terrain;
    if (t) {
      delete t.getElevationForLngLatZoom;
      var real = t.getElevationForLngLatZoom;
      if (alt !== null) t.getElevationForLngLatZoom = /** @param {any} at @param {number} z */ function (at, z) { return Math.abs(at.lng - to.center[0]) + Math.abs(at.lat - to.center[1]) < 1e-6 ? alt : real.call(t, at, z); };
    }
    if (still()) to = Object.assign({}, to, { duration: 0 });
    map[how](to);
  }

  /** Ground height at one spot, metres, from the same height squares the map uses. @param {number} lat @param {number} lon @returns {Promise<number>} */
  function height(lat, lon) {
    var n = 1 << 15, x = (lon + 180) / 360 * n, y = (1 - Math.asinh(Math.tan(lat * RAD)) / Math.PI) / 2 * n;
    return fetch(Map3d.HEIGHTS.replace("{z}", "15").replace("{x}", String(Math.floor(x))).replace("{y}", String(Math.floor(y)))).then(function (r) {
      if (!r.ok) throw new Error("heights " + r.status); return r.blob();
    }).then(function (b) { return createImageBitmap(b, { premultiplyAlpha: "none", colorSpaceConversion: "none" }); }).then(function (img) {
      var c = document.createElement("canvas"); c.width = c.height = 1;
      var g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d")); g.drawImage(img, -Math.floor(x % 1 * 256), -Math.floor(y % 1 * 256));
      var d = g.getImageData(0, 0, 1, 1).data; return d[0] * 256 + d[1] + d[2] / 256 - 32768;
    });
  }
  return { aim: aim, zoomAt: zoomAt, now: now, over: over, stop: stop, quiet: quiet, place: place, go: go, height: height, still: still, limit: limit, isBusy: function () { return busy; } };
})();
