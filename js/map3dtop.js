// @ts-check
// VIEW FROM THE TOP: stand on a summit in the 3D map, eyes 1.6 metres above the rock, and look around (owner, Dec 26 2026).
// Side to side is quick and glides on after a flick; up and down is slow and settles back to the horizon. Pinch = a longer
// lens. Tap a peak on the horizon to go and stand on it. You can only stand on summits you've hiked (owner, Dec 26 2026): the signed-in
// person's own log decides, not the hiker the map is showing; the other names are ghost grey. "Hide trees" takes the woods away.
// data/summitview3/list.json says, for each peak: at = where to stand; see = High Peaks in sight over the ground; cover = how high the
// trees reach in each of the 360 directions, in quarter degrees; when = the survey;
// ledge = feet from the highest point, where the view is from an open ledge nearby. The trees themselves: js/map3dtrees.js.
var Map3dTop = (function () {
  "use strict";
  /** @typedef {{ at: number[], see: string, cover: number[], when: string, ledge?: number }} Stand */
  var h = U.h, RAD = Math.PI / 180, EYE = 1.6, FOV = 62, LEVEL = 87, REACH = 1500; // REACH: aimed at much closer, the library leaves the far mountains flat and drops squares of ground
  var FAST = 2.1, SLOW = .4, HOLD = 9, LOW = 62, HIGH = 112; // side to side and up and down, against the picture's own size; tilts within HOLD degrees of LEVEL settle back to it
  var WINDS = ["North", "Northeast", "East", "Southeast", "South", "Southwest", "West", "Northwest"];
  /** @type {any} */ var map = null;
  /** @type {any} */ var before = null;
  /** @type {Eye3d | null} */ var eye = null;
  /** @type {HTMLElement | null} */ var box = null;
  /** @type {any} */ var el = {};
  /** @type {Record<string, Stand> | null} */ var list = null;
  /** @type {ReturnType<typeof Map3dNames.write>} */ var marks = [];
  /** @type {PersonStats["done"]} */ var hiked = {};
  var peak = "", wooded = true, due = 0;

  /** @returns {Promise<Record<string, Stand>>} */
  function load() {
    if (list) return Promise.resolve(list);
    return fetch("data/summitview3/list.json").then(function (r) { if (!r.ok) throw new Error("summits " + r.status); return r.json(); }).then(function (d) { return list = d; });
  }
  /** Has the signed-in person hiked it? @param {string} id */
  function mine(id) { return !!Rules.personStats(Data.state, Data.state.me).done[id]; }
  /** The same while standing here, where it's asked for every name in every frame. @param {string} id */
  function lit(id) { return !!hiked[id]; }
  function stand() { return /** @type {Record<string, Stand>} */ (list)[peak]; }

  /** Summer from up here: the USGS photo, whose colours suit the trees. The State's sharper photos were taken in spring, and from a summit
      their detail can't be made out anyway. No topo map or trail lines either (up close a line is a green slab). false puts back what was showing. @param {boolean} yes */
  function summer(yes) {
    if (map.gone) return; if (yes) before.sky = map.getSky();
    map.setSky(yes ? Object.assign({}, before.sky, { "fog-ground-blend": .3 }) : before.sky); // more haze far off, over the edge of the map
    if (yes) before.layers = Map3d.PHOTOS.concat("topo", "trail-edge", "trail", "trail-used").map(function (l) { return [l, map.getLayoutProperty(l, "visibility")]; });
    before.layers.forEach(/** @param {string[]} l */ function (l) { map.setLayoutProperty(l[0], "visibility", !yes ? l[1] : l[0] === "far" || l[0] === "photo" ? "visible" : "none"); });
  }

  // ---- Looking
  function look() {
    due = 0; if (!eye || !map || !box) return;
    Map3dCam.aim(map, eye); far(); el.way.textContent = WINDS[Math.round(eye.bearing / 45) % 8];
    marks = Map3dNames.write(el.names, box, eye, inSight(), el.panel.offsetTop - 8, lit);
  }
  /** Lets the map draw only what lies past the measured ground around you (js/map3dtrees.js reaches 165 metres). Closer in, the library cuts its own
      ground open and shows gray walls inside it (owner, Dec 26 2026). Its units are pixels at the distance it aims for. */
  function far() {
    var e = /** @type {Eye3d} */ (eye), t = map.transform, one = t.cameraToCenterDistance / REACH, c = map.getContainer(), corner = Math.tan(e.fov / 2 * RAD) * Math.hypot(1, c.clientWidth / c.clientHeight);
    t.overrideNearFarZ(158 / Math.hypot(1, corner) * one, 250000 * one); map.triggerRepaint();
  }
  function soon() { if (!due) due = requestAnimationFrame(look); }
  /** Direction and tilt of a peak's top from the eye. @param {string} id */
  function toward(id) {
    var e = /** @type {Eye3d} */ (eye), t = SUMMITS[id], east = (t[1] - e.lon) * 111195 * Math.cos((t[0] + e.lat) / 2 * RAD), north = (t[0] - e.lat) * 111195, far = Math.hypot(east, north);
    return { way: (Math.atan2(east, north) / RAD + 360) % 360, up: Math.atan2(t[2] - e.alt - far * far / 14900000, far) / RAD, far: far };
  }
  /** The peaks in sight; with the trees on, only those that show between or above them. */
  function inSight() {
    var s = stand(); if (!wooded) return s.see;
    return s.see.split(" ").filter(function (id) { if (!id) return false; var t = toward(id); return s.cover[Math.floor(t.way) % 360] / 4 < t.up; }).join(" ");
  }
  /** Looks first where the most peaks show, near ones counting more; walled in by trees, toward the lowest of them. */
  function bestWay() {
    var s = stand(), peaks = inSight().split(" ").filter(Boolean).map(toward), top = 0, way = 0, low = Infinity, lowest = 0;
    for (var b = 0; b < 360; b += 5) {
      var n = 0, sum = 0; peaks.forEach(function (p) { var d = Math.abs((p.way - b + 540) % 360 - 180); if (d < 16) n += (1 - d / 24) / (1 + p.far / 9000); });
      for (var a = -12; a <= 12; a += 3) { var c = s.cover[(b + a + 360) % 360]; sum += c; if (c < -8) n += .06; }
      if (n > top) { top = n; way = b; } if (sum < low) { low = sum; lowest = b; }
    }
    return top ? way : lowest;
  }
  /** Glides to a look. @param {{ bearing: number, pitch: number, fov: number }} to @param {number} ms @param {() => void} [then] */
  function glide(to, ms, then) {
    if (!eye) return; var a = Object.assign({}, eye), turn = (to.bearing - a.bearing + 540) % 360 - 180;
    Map3dCam.over(ms, function (k) { if (!eye) return; var s = 1 - Math.pow(1 - k, 3); set(a.bearing + turn * s, a.pitch + (to.pitch - a.pitch) * s, a.fov + (to.fov - a.fov) * s); if (k >= 1 && then) then(); });
  }
  /** @param {number} bearing @param {number} pitch @param {number} fov */
  function set(bearing, pitch, fov) {
    if (!eye) return; eye.bearing = (bearing % 360 + 360) % 360; eye.pitch = Math.max(LOW, Math.min(HIGH, pitch)); eye.fov = Math.max(15, Math.min(80, fov)); soon();
  }

  // ---- Fingers
  /** @param {HTMLElement} b */
  function touch(b) {
    /** @type {Record<number, { x: number, y: number }>} */ var fingers = {};
    var gap = 0, went = 0, tall = false, chosen = false, sx = 0, sy = 0, speed = 0, last = 0, many = false;
    function apart() { var f = Object.keys(fingers).map(function (k) { return fingers[Number(k)]; }); return f.length < 2 ? 0 : Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y); }
    /** Degrees for each pixel as the picture has it, side to side. With a long lens the extra speed eases off, so far peaks stay easy to center. */
    function rate() { var e = /** @type {Eye3d} */ (eye); return e.fov / b.clientHeight * (1 + (FAST - 1) * Math.min(1, e.fov / FOV)); }
    b.addEventListener("pointerdown", function (e) {
      if (e.target !== b || !eye) return; Map3dCam.stop(); e.preventDefault(); b.setPointerCapture(e.pointerId);
      if (!Object.keys(fingers).length) { went = sx = sy = speed = 0; tall = chosen = many = false; last = e.timeStamp; } else many = true;
      fingers[e.pointerId] = { x: e.clientX, y: e.clientY }; gap = apart();
    });
    b.addEventListener("pointermove", function (e) {
      var f = fingers[e.pointerId]; if (!f || !eye) return; var dx = e.clientX - f.x, dy = e.clientY - f.y, was = gap; f.x = e.clientX; f.y = e.clientY; gap = apart();
      if (was > 10 && gap > 10) { set(eye.bearing - dx / 2 * eye.fov / b.clientHeight, eye.pitch, eye.fov * Math.pow(was / gap, Map3d.PINCH)); return; }
      went += Math.hypot(dx, dy); sx += dx; sy += dy;
      if (!chosen) { if (went < 8) return; chosen = true; tall = Math.abs(sy) > Math.abs(sx) * 1.5; dx = sx; dy = sy; } // a mostly sideways drag stays level
      var turn = -dx * rate(), ms = Math.max(1, e.timeStamp - last); last = e.timeStamp; speed = speed * .6 + turn / ms * .4;
      set(eye.bearing + turn, eye.pitch + (tall ? dy * SLOW * eye.fov / b.clientHeight : 0), eye.fov);
    });
    b.addEventListener("pointerup", function (e) {
      if (!fingers[e.pointerId]) return; delete fingers[e.pointerId]; gap = apart(); if (Object.keys(fingers).length || !eye) return;
      if (!many && went < 8) { var r = b.getBoundingClientRect(), id = Map3dNames.under(marks, e.clientX - r.left, e.clientY - r.top); if (id) return go(id); }
      settle(many || e.timeStamp - last > 80 ? 0 : speed);
    });
    b.addEventListener("pointercancel", function (e) { delete fingers[e.pointerId]; gap = apart(); });
    b.addEventListener("wheel", function (e) { if (!eye) return; e.preventDefault(); Map3dCam.stop(); if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) set(eye.bearing + e.deltaX * rate() * .6, eye.pitch, eye.fov); else set(eye.bearing, eye.pitch, eye.fov * Math.exp(e.deltaY * .001)); }, { passive: false });
  }
  /** A let-go turn glides to a stop, and a small tilt comes back to the horizon. @param {number} speed degrees a millisecond */
  function settle(speed) {
    if (!eye) return; if (matchMedia("(prefers-reduced-motion: reduce)").matches) speed = 0;
    var b = eye.bearing, p = eye.pitch, held = Math.abs(p - LEVEL) < HOLD ? LEVEL : p, v = Math.max(-.3, Math.min(.3, Math.abs(speed) < .015 ? 0 : speed)), ms = v ? 1300 : 350, slide = 250;
    if (!v && held === p) return;
    Map3dCam.over(ms, function (k) { if (!eye) return; var t = Math.min(1, k * ms / 350); set(b + v * slide * (1 - Math.exp(-k * ms / slide)), p + (held - p) * t * t * (3 - 2 * t), eye.fov); });
  }
  /** @param {KeyboardEvent} e */
  function keys(e) {
    if (e.key === "Escape") return close(); if (!eye || e.target === el.pick) return;
    var d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key]; if (d) { Map3dCam.stop(); set(eye.bearing + d[0], eye.pitch + d[1], eye.fov); }
  }

  // ---- Going to a summit
  /** Turns to a peak on the horizon, draws it closer, then stands on it. @param {string} id */
  function go(id) { if (!lit(id)) { App.clearToasts(); return App.toast("Hike " + U.peak(id).short + " to see its view."); } App.clearToasts(); var t = toward(id); if (Map3dCam.still()) return visit(id); Map3dTrees.load(id).catch(function () {}); glide({ bearing: t.way, pitch: 90 + t.up, fov: 18 }, 750, function () { visit(id); }); }
  /** @param {string} id */
  function visit(id) {
    Map3dCam.stop(); eye = null; peak = id; marks = []; U.clear(el.names); if (box) box.classList.add("m3-going");
    el.name.textContent = U.peak(id).name; el.pick.value = id; el.way.textContent = "Loading"; el.fine.textContent = ""; el.trees.hidden = true;
    var here = function () { return !!box && peak === id; };
    Promise.all([load(), Map3dTrees.load(id)]).then(function (r) { var s = r[0][id]; return Map3dCam.height(s.at[1], s.at[0]).catch(function () { return -9999; }).then(function (ground) {
      if (!here()) return; var up = Math.max(0, ground + 1.05 - s.at[2] - EYE); // the library stops drawing when the eye is under a metre above its own, coarser ground
      Map3dTrees.show(map, r[1], [s.at[0], s.at[1], s.at[2] + up]); grow(true);
      eye = { lat: s.at[1], lon: s.at[0], alt: s.at[2] + EYE + up, bearing: 0, pitch: LEVEL, fov: FOV, reach: REACH }; eye.bearing = bestWay();
      el.trees.hidden = false;
      el.fine.textContent = "Trees as surveyed by laser, " + s.when + (s.ledge ? ". Seen from the open ledge " + s.ledge + " ft from the highest point" : ""); look();
      var shown = function () { if (here() && box) box.classList.remove("m3-going"); }; map.once("idle", shown); setTimeout(shown, 1200);
      if (!Map3dCam.still()) { var end = eye.bearing; set(end - 25, LEVEL, FOV); glide({ bearing: end, pitch: LEVEL, fov: FOV }, 1800); }
    }); }).catch(function (e) { console.warn(e); if (!here() || !box) return; box.classList.remove("m3-going"); el.way.textContent = ""; el.fine.textContent = "It didn't load. Check the signal, then pick it again."; });
  }
  /** @param {boolean} yes */
  function grow(yes) { wooded = yes; Map3dTrees.trees(yes); el.trees.textContent = yes ? "Hide trees" : "Show trees"; soon(); }

  function make() {
    el.names = h("div", { class: "m3-names", "aria-hidden": "true" }); el.name = h("b"); el.way = h("span", { class: "m3-count" }); el.fine = h("p", { class: "m3-fine" });
    el.pick = h("select", { "aria-label": "Pick a summit", onchange: function () { visit(el.pick.value); } }, PEAKS.filter(function (p) { return lit(p.id); }).sort(function (a, b) { return a.name < b.name ? -1 : 1; }).map(function (p) { return h("option", { value: p.id }, p.name); }));
    el.trees = h("button", { type: "button", class: "btn light", onclick: function () { grow(!wooded); } }, "Hide trees"); el.shut = h("button", { type: "button", class: "btn light m3-shut", onclick: close }, "Back to the map");
    el.row = h("div", { class: "m3-row" }, el.pick, el.trees); el.panel = h("div", { class: "m3-panel" }, h("div", { class: "m3-title" }, el.name, el.way), el.row, el.fine);
    return box = h("div", { class: "m3-top m3-stand", role: "dialog", "aria-label": "View from the top" }, el.names, el.shut, el.panel);
  }
  /** @param {any} m the map @param {string} id the peak */
  function open(m, id) {
    if (!mine(id)) return; close(); hiked = Rules.personStats(Data.state, Data.state.me).done; map = m; map.stop(); before = Object.assign({ id: id }, Map3dCam.place(map)); var b = make(); touch(b); map.getContainer().parentNode.appendChild(b);
    document.addEventListener("keydown", keys); window.addEventListener("resize", soon); Map3dCam.quiet(map, true); summer(true); el.shut.focus({ preventScroll: true }); visit(id);
  }
  /** Back to the map: where it was, or over the summit you ended up on. */
  function close() {
    if (!box) return; var t = SUMMITS[peak], way = eye ? eye.bearing : 0, to = before; if (peak !== before.id) to = { center: [t[1], t[0]], elevation: t[2], zoom: 13.4, pitch: 68, bearing: way };
    Map3dCam.stop(); cancelAnimationFrame(due); due = 0; box.remove(); box = null; eye = null; marks = []; Map3dTrees.clear();
    document.removeEventListener("keydown", keys); window.removeEventListener("resize", soon); Map3dCam.quiet(map, false); summer(false); if (!map.gone) map.transform.clearNearFarZOverride(); if (!map.gone) map.jumpTo({ center: to.center, elevation: to.elevation, zoom: to.zoom, pitch: to.pitch, bearing: to.bearing });
  }
  return { mine: mine, open: open, close: close, isOpen: function () { return !!box; }, eye: function () { return eye; } };
})();
