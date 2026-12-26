// @ts-check
// VIEW FROM THE TOP: stand on a summit in the 3D map and look around (owner, Dec 26 2026). Drag to turn; the other High
// Peaks in sight are named, bigger letters = closer (owner's rule from the 3D photo page, Dec 24 2026).
// Which peaks are in sight was worked out ahead of time (data/summits.js, tools/build-summits.py). Trees aren't counted.
var Map3dTop = (function () {
  "use strict";
  var h = U.h, RAD = Math.PI / 180, EYE = 8, REACH = 80, FOV = 42, USUAL = 36.87; // USUAL: the map library's own lens
  var LABELS = ["peaks", "names", "sites", "parking"];
  /** @typedef {{ lat: number, lon: number, alt: number, bearing: number, pitch: number }} Eye pitch 90 = level */
  /** @type {any} */ var map = null;
  /** @type {any} */ var before = null;
  /** @type {Eye | null} */ var eye = null;
  /** @type {HTMLElement | null} */ var box = null;
  /** @type {HTMLElement} */ var names;
  var peak = "", timer = 0;

  /** Puts the camera at the summit. The library aims at a point in front of the camera and loads detail to suit that
      point, so the point is kept close (REACH metres): that keeps the ground underfoot sharp. */
  function look() {
    if (!eye || !map || !box) return;
    var pitch = Math.abs(eye.pitch - 90) < .05 ? 89.95 : eye.pitch; // dead level makes the library ask for endless detail and stop
    var out = REACH * Math.sin(pitch * RAD), lat = eye.lat + out * Math.cos(eye.bearing * RAD) / 111195;
    var metres = REACH / (box.clientHeight / 2 / Math.tan(FOV * RAD / 2)); // on the ground, per pixel
    map.jumpTo({ center: [eye.lon + out * Math.sin(eye.bearing * RAD) / (111195 * Math.cos(eye.lat * RAD)), lat], elevation: eye.alt - REACH * Math.cos(pitch * RAD),
      zoom: Math.log2(40075017 * Math.cos(lat * RAD) / 512 / metres), bearing: eye.bearing, pitch: pitch });
    write();
  }

  /** Where another summit falls on the screen. @param {string} id */
  function spot(id) {
    var e = /** @type {Eye} */ (eye), b = /** @type {HTMLElement} */ (box), t = SUMMITS[id], turn = e.bearing * RAD, tip = (e.pitch - 90) * RAD, f = b.clientHeight / 2 / Math.tan(FOV * RAD / 2);
    var east = (t[1] - e.lon) * 111195 * Math.cos((e.lat + t[0]) / 2 * RAD), north = (t[0] - e.lat) * 111195, far = Math.hypot(east, north);
    var up = t[2] - e.alt - far * far / 14900000; // the last part is the Earth's curve
    var side = east * Math.cos(turn) - north * Math.sin(turn), ahead = east * Math.sin(turn) + north * Math.cos(turn), deep = ahead * Math.cos(tip) + up * Math.sin(tip);
    return { name: U.peak(id).short, size: Math.max(11, Math.min(18, 18 - 7 * Math.log(far / 1600) / Math.log(18))), deep: deep, // 18 px within a mile, down to 11 px from about 18 miles
      x: b.clientWidth / 2 + f * side / deep, y: b.clientHeight / 2 - f * (up * Math.cos(tip) - ahead * Math.sin(tip)) / deep };
  }
  /** Names lean up from their summits, nearest first; one that would touch another moves up a little. */
  function write() {
    U.clear(names); if (!eye || !box) return;
    var W = box.clientWidth, H = box.clientHeight, pen = /** @type {CanvasRenderingContext2D} */ (document.createElement("canvas").getContext("2d")), lean = 60 * RAD;
    /** @type {{ x: number, y: number, r: number }[]} */ var taken = [];
    SUMMITS[peak][3].split(" ").filter(Boolean).map(spot).filter(function (s) { return s.deep > 0 && s.x > 4 && s.x < W - 4 && s.y > 90 && s.y < H - 70; })
      .sort(function (a, b) { return b.size - a.size; }).forEach(function (s) {
        pen.font = "500 " + s.size + "px Roboto"; var long = pen.measureText(s.name).width;
        for (var k = 0; k < 14; k++) {
          var foot = s.y - 8 - k * 9, left = s.x + long * Math.cos(lean) > W - 4, /** @type {{ x: number, y: number, r: number }[]} */ dots = [];
          for (var a = 0; a <= long; a += 5) dots.push({ x: s.x + (left ? -1 : 1) * a * Math.cos(lean), y: foot - a * Math.sin(lean), r: s.size / 2 + 1 });
          if (foot - long * Math.sin(lean) < 60) return;
          if (dots.some(function (d) { return taken.some(function (o) { return Math.hypot(d.x - o.x, d.y - o.y) < d.r + o.r; }); })) continue;
          taken = taken.concat(dots);
          names.appendChild(h("i", { style: "left:" + s.x + "px;top:" + foot + "px;height:" + (s.y - foot) + "px" }));
          names.appendChild(h("span", { class: left ? "left" : null, style: "left:" + s.x + "px;top:" + foot + "px;font-size:" + s.size + "px" }, s.name)); return;
        }
      });
  }

  /** @param {number} right @param {number} up degrees */
  function turn(right, up) { if (eye) { eye.bearing = (eye.bearing + right + 360) % 360; eye.pitch = Math.max(50, Math.min(115, eye.pitch + up)); look(); } }
  /** @param {HTMLElement} el */
  function drag(el) {
    /** @type {{ x: number, y: number, id: number } | null} */ var from = null;
    el.addEventListener("pointerdown", function (e) { if (from || (e.target instanceof Element && e.target.closest("button"))) return; from = { x: e.clientX, y: e.clientY, id: e.pointerId }; el.setPointerCapture(e.pointerId); });
    el.addEventListener("pointermove", function (e) { if (!from || e.pointerId !== from.id) return; var deg = FOV / el.clientHeight; turn(-(e.clientX - from.x) * deg, (e.clientY - from.y) * deg); from.x = e.clientX; from.y = e.clientY; });
    el.addEventListener("pointerup", function () { from = null; }); el.addEventListener("pointercancel", function () { from = null; });
  }
  /** @param {KeyboardEvent} e */
  function keys(e) {
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") turn(-8, 0);
    if (e.key === "ArrowRight") turn(8, 0);
  }
  /** Hides the map's own signs and lets the camera go anywhere; false puts it back. @param {boolean} yes */
  function quiet(yes) {
    LABELS.forEach(function (l) { map.setLayoutProperty(l, "visibility", yes ? "none" : "visible"); });
    map.setMaxBounds(yes ? null : [[-75.2, 43.4], [-72.8, 44.9]]); // the same edges as js/map3d.js
    map.setMaxPitch(yes ? 130 : 82); map.setMinZoom(yes ? 0 : 8); map.setMaxZoom(yes ? 24 : 17.5); map.setCenterClampedToGround(!yes);
    map.setVerticalFieldOfView(yes ? FOV : USUAL);
  }

  /** Looks first toward the middle of the peaks in sight that are within about 10 miles. @param {string} id */
  function bestWay(id) {
    var a = SUMMITS[id], x = 0, y = 0;
    a[3].split(" ").filter(Boolean).forEach(function (o) {
      var t = SUMMITS[o], e = (t[1] - a[1]) * .717, n = t[0] - a[0], far = Math.hypot(e, n) * 111195;
      if (far < 16000) { x += e / far; y += n / far; }
    });
    return (Math.atan2(x, y) / RAD + 360) % 360;
  }
  /** @param {any} m the map @param {string} id the peak */
  function open(m, id) {
    close(); map = m; peak = id; var t = SUMMITS[id], c = map.getCenter();
    map.stop(); before = { center: [c.lng, c.lat], zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), elevation: map.getCenterElevation() };
    names = h("div", { class: "m3-names", "aria-hidden": "true" });
    var shut = h("button", { type: "button", class: "btn light", onclick: close }, "Back to the map");
    box = h("div", { class: "m3-top", role: "dialog", "aria-label": "View from the top of " + U.peak(id).name }, names, h("b", { class: "m3-where" }, U.peak(id).name), shut);
    map.getContainer().parentNode.appendChild(box); map.getContainer().parentNode.classList.add("m3-looking"); drag(box); document.addEventListener("keydown", keys); window.addEventListener("resize", look);
    eye = { lat: t[0], lon: t[1], alt: t[2] + EYE, bearing: bestWay(id), pitch: 87 };
    quiet(true); look(); shut.focus({ preventScroll: true });
    timer = window.setTimeout(look, 600); // once more when the panel has its final size
  }
  function close() {
    if (!box) return;
    clearTimeout(timer); box.remove(); box = null; eye = null;
    document.removeEventListener("keydown", keys); window.removeEventListener("resize", look);
    map.getContainer().parentNode.classList.remove("m3-looking");
    if (map.gone) return;
    quiet(false); map.jumpTo(before);
  }
  return { open: open, close: close, isOpen: function () { return !!box; } };
})();
