// @ts-check
// VIEW FROM THE TOP: stand on a summit in the 3D map and look around (owner, Dec 26 2026). Drag to turn; the other High
// Peaks in sight are named (js/map3dnames.js).
// Which peaks are in sight was worked out ahead of time (data/summits.js, tools/build-summits.py). Trees aren't counted.
var Map3dTop = (function () {
  "use strict";
  var h = U.h, RAD = Math.PI / 180, EYE = 8, FOV = 42;
  /** @type {any} */ var map = null;
  /** @type {any} */ var before = null;
  /** @type {Eye3d | null} */ var eye = null;
  /** @type {HTMLElement | null} */ var box = null;
  /** @type {HTMLElement} */ var names;
  var peak = "", timer = 0;

  function look() {
    if (!eye || !map || !box) return;
    Map3dCam.aim(map, eye);
    Map3dNames.write(names, box, eye, SUMMITS[peak][3], box.clientHeight - 70);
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
    close(); map = m; peak = id; var t = SUMMITS[id];
    map.stop(); before = Map3dCam.place(map);
    names = h("div", { class: "m3-names", "aria-hidden": "true" });
    var shut = h("button", { type: "button", class: "btn light", onclick: close }, "Back to the map");
    box = h("div", { class: "m3-top", role: "dialog", "aria-label": "View from the top of " + U.peak(id).name }, names, h("b", { class: "m3-where" }, U.peak(id).name), shut);
    map.getContainer().parentNode.appendChild(box); drag(box); document.addEventListener("keydown", keys); window.addEventListener("resize", look);
    eye = { lat: t[0], lon: t[1], alt: t[2] + EYE, bearing: bestWay(id), pitch: 87, fov: FOV };
    Map3dCam.quiet(map, true); look(); shut.focus({ preventScroll: true });
    timer = window.setTimeout(look, 600); // once more when the panel has its final size
  }
  function close() {
    if (!box) return;
    clearTimeout(timer); box.remove(); box = null; eye = null;
    document.removeEventListener("keydown", keys); window.removeEventListener("resize", look);
    Map3dCam.quiet(map, false); if (!map.gone) map.jumpTo(before);
  }
  return { open: open, close: close, isOpen: function () { return !!box; } };
})();
