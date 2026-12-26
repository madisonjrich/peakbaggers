// @ts-check
// WALK AROUND THE CREW: a close look at one of the crew's 3D scenes on the 3D map (owner, Dec 26 2026). One finger walks around, two
// zoom and slide, the arrows go from person to person, and the list goes to another scene. Zooming far out lands back on the map
// there. The drawing itself is in js/map3dscenes.js; the scenes are private (js/crewfiles.js).
var Map3dCrew = (function () {
  "use strict";
  var h = U.h, FOV = 58, OUT = 30, RAD = Math.PI / 180;
  /** A look: x, y, z = the point looked at (metres right, away, up from the phone); far = metres back; turn = degrees round from the
      photo's direction; high = degrees up. @typedef {{ x: number, y: number, z: number, far: number, turn: number, high: number }} Look */
  /** @type {any} */ var map = null;
  /** @type {CrewBook} */ var book;
  /** @type {any} */ var before = null;
  /** @type {HTMLElement | null} */ var box = null;
  /** @type {any} */ var el = {};
  /** @type {Look | null} */ var cam = null;
  /** @type {any} */ var scene = null;
  var at = 0;

  function make() {
    var all = Map3dScenes.all().slice().sort(function (a, b) { return a.tab < b.tab ? -1 : 1; });
    /** @param {string} label @param {boolean} summit */
    function group(label, summit) { var l = all.filter(function (s) { return !!s.peak === summit; }); return l.length ? h("optgroup", { label: label }, l.map(function (s) { return h("option", { value: s.id }, s.tab); })) : null; }
    el.name = h("b"); el.day = h("span", { class: "m3-count" }); el.who = h("span", { class: "m3-who", "aria-live": "polite" });
    el.prev = h("button", { type: "button", class: "btn light m3-step", "aria-label": "Person before", onclick: function () { next(-1); } }, "‹");
    el.next = h("button", { type: "button", class: "btn light m3-step", "aria-label": "Next person", onclick: function () { next(1); } }, "›");
    el.pick = h("select", { "aria-label": "Pick a scene", onchange: function () { visit(all.filter(function (s) { return s.id === el.pick.value; })[0]); } }, group("Summits", true), group("Off the summits", false));
    el.shut = h("button", { type: "button", class: "btn light m3-shut", onclick: close }, "Back to the map");
    box = h("div", { class: "m3-top m3-crew", role: "dialog", "aria-label": "The crew in 3D" }, el.shut, h("div", { class: "m3-panel" }, h("div", { class: "m3-title" }, el.name, el.day),
      h("div", { class: "m3-keys" }, el.prev, el.who, el.next),
      h("div", { class: "m3-row" }, el.pick, h("button", { type: "button", class: "btn light", onclick: function () { var n = scene.photo; close(); Map3dPhoto.open(map, book, n); } }, "See the photo"))));
    touch(box);
  }

  /** Longitude and latitude of the point looked at, moved some metres east and north. @param {Look} c @param {number} east @param {number} north */
  function spot(c, east, north) { var d = scene.data, b = d.bear * RAD, e = c.x * Math.cos(b) + c.y * Math.sin(b) + east, n = c.y * Math.cos(b) - c.x * Math.sin(b) + north; return [d.o[0] + e / (111195 * Math.cos(d.o[1] * RAD)), d.o[1] + n / 111195]; }
  /** @param {Look} c */
  function look(c) {
    var d = scene.data; if (!d) return;
    c.high = Math.max(-2, Math.min(80, c.high)); c.far = Math.max(1.8, Math.min(45, c.far)); var b = (d.bear + c.turn) * RAD;
    // The camera stays a metre above the ground: any lower and the map library asks for detail that doesn't exist and stops drawing.
    for (; c.high < 80; c.high += .5) {
      var back = c.far * Math.cos(c.high * RAD), under = map.queryTerrainElevation(spot(c, -back * Math.sin(b), -back * Math.cos(b)));
      if (d.o[2] + c.z + c.far * Math.sin(c.high * RAD) >= Math.max(under == null ? -9e9 : under + 1, d.o[2] + scene.low)) break;
    }
    // The map aims at a point at least 10 metres off, past the figure if need be.
    cam = c; var reach = Math.max(c.far, 10), past = reach - c.far, flat = past * Math.cos(c.high * RAD), to = spot(c, flat * Math.sin(b), flat * Math.cos(b));
    var g = d.bear * RAD, p = [c.x * Math.cos(g) + c.y * Math.sin(g), c.z, c.x * Math.sin(g) - c.y * Math.cos(g)], f = c.far * Math.cos(c.high * RAD);
    Map3dScenes.looking([p[0] - f * Math.sin(b), c.z + c.far * Math.sin(c.high * RAD), p[2] + f * Math.cos(b)], p);
    map.jumpTo({ center: to, elevation: d.o[2] + c.z - past * Math.sin(c.high * RAD), zoom: Map3dCam.zoomAt(map, to[1], reach, FOV), bearing: d.bear + c.turn, pitch: 90 - (Math.abs(c.high) < .2 ? .2 : c.high) });
  }
  /** @param {Look} to @param {number} ms */
  function glide(to, ms) {
    var a = /** @type {Look} */ (cam), turn = ((to.turn - a.turn) % 360 + 540) % 360 - 180;
    Map3dCam.over(ms, function (k) {
      if (!box) return; var s = k * k * (3 - 2 * k); 
      /** @param {"x" | "y" | "z" | "far" | "high"} p */
      function mix(p) { return a[p] + (to[p] - a[p]) * s; }
      look({ x: mix("x"), y: mix("y"), z: mix("z"), far: mix("far"), turn: a.turn + turn * s, high: mix("high") });
    });
  }
  /** @param {number} n @returns {Look} */
  function stop(n) {
    var s = scene.stops[n], b = /** @type {HTMLElement} */ (box), wide = b.clientWidth / b.clientHeight; at = n; el.who.textContent = s[0];
    return { x: s[1], y: s[2], z: s[3], far: s[4] * (n ? Math.max(1, .52 / wide) : Math.max(.62, Math.min(1.25, .55 / wide))), turn: s[5], high: s[6] }; // a wide screen can stand closer
  }
  /** @param {number} by */
  function next(by) { if (cam && scene.stops.length > 1) glide(stop((at + by + scene.stops.length) % scene.stops.length), 1100); }
  /** Goes to a scene: its first look is a slow drift in. @param {any} s */
  function visit(s) {
    Map3dCam.stop(); cam = null; scene = s; el.name.textContent = s.name; el.day.textContent = s.day; el.pick.value = s.id; el.who.textContent = "Loading";
    el.prev.style.visibility = el.next.style.visibility = s.stops.length < 2 ? "hidden" : ""; el.prev.disabled = el.next.disabled = true; Map3dScenes.only(s);
    Map3dScenes.load(s).then(function () {
      if (!box || scene !== s || !s.data) return; Map3dScenes.season(!!s.winter); el.prev.disabled = el.next.disabled = false;
      var end = stop(0); look(Object.assign({}, end, { far: end.far * .72, turn: end.turn + 14, high: end.high * .6 })); glide(end, 2400);
    }).catch(function (e) { console.warn(e); if (box && scene === s) el.who.textContent = "It didn't load. Check the signal."; });
  }

  /** @param {HTMLElement} b */
  function touch(b) {
    /** @type {Record<number, { x: number, y: number }>} */ var fingers = {}; var gap = 0, mid = { x: 0, y: 0 };
    function pinch() {
      var f = Object.keys(fingers).map(function (k) { return fingers[Number(k)]; }); if (f.length < 2) { gap = 0; return f.length; }
      gap = Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y); mid = { x: (f[0].x + f[1].x) / 2, y: (f[0].y + f[1].y) / 2 }; return f.length;
    }
    /** @param {Look} c @param {number} far */
    function move(c, far) { if (c.far > OUT && c.far > far) leave(); else look(c); }
    b.addEventListener("pointerdown", function (e) { if (e.target !== b || !cam) return; Map3dCam.stop(); fingers[e.pointerId] = { x: e.clientX, y: e.clientY }; b.setPointerCapture(e.pointerId); e.preventDefault(); pinch(); });
    b.addEventListener("pointermove", function (e) {
      var f = fingers[e.pointerId]; if (!f || !cam) return; var dx = e.clientX - f.x, dy = e.clientY - f.y, g = gap, m = mid, c = Object.assign({}, cam); f.x = e.clientX; f.y = e.clientY;
      if (pinch() === 1) { c.turn += dx * .35; c.high += dy * .25; return move(c, cam.far); }
      if (g > 10 && gap > 10) c.far *= Math.pow(g / gap, Map3d.PINCH);
      var s = c.far / (b.clientHeight / 2 / Math.tan(FOV * RAD / 2)), t = c.turn * RAD, x = -(mid.x - m.x) * s;
      c.x = Math.max(-7, Math.min(7, c.x + x * Math.cos(t))); c.y = Math.max(-3, Math.min(14, c.y - x * Math.sin(t))); c.z = Math.max(-2.6, Math.min(1.8, c.z + (mid.y - m.y) * s)); move(c, cam.far);
    });
    ["pointerup", "pointercancel"].forEach(function (n) { b.addEventListener(n, function (e) { delete fingers[/** @type {PointerEvent} */ (e).pointerId]; pinch(); }); });
    b.addEventListener("wheel", function (e) { if (!cam) return; e.preventDefault(); Map3dCam.stop(); move(Object.assign({}, cam, { far: cam.far * Math.exp(e.deltaY * .0015) }), cam.far); }, { passive: false });
  }
  /** @param {KeyboardEvent} e */
  function keys(e) { if (e.key === "Escape") close(); else if (e.target !== el.pick && e.key === "ArrowLeft") next(-1); else if (e.target !== el.pick && e.key === "ArrowRight") next(1); }
  function again() { if (cam) look(cam); }

  /** @param {CrewBook} b */
  function start(b) { book = b; }
  /** @param {any} m the map @param {any} s a scene from Map3dScenes */
  function open(m, s) {
    if (box || !s) return; map = m; map.stop(); before = Map3dCam.place(map); make(); map.getContainer().parentNode.appendChild(box);
    Map3dCam.quiet(map, true); map.setVerticalFieldOfView(FOV); document.addEventListener("keydown", keys); window.addEventListener("resize", again); el.shut.focus({ preventScroll: true }); visit(s);
  }
  function close() {
    if (!box) return; Map3dCam.stop(); cam = null; box.remove(); box = null; document.removeEventListener("keydown", keys); window.removeEventListener("resize", again);
    Map3dScenes.only(null); Map3dScenes.season(false); Map3dCam.quiet(map, false); if (!map.gone) map.jumpTo(before);
  }
  /** Zooming far out walks out of the scene: the map takes over right here. */
  function leave() { var o = scene.data.o.slice(), b = map.getBearing(); close(); Map3dCam.go(map, "easeTo", { center: [o[0], o[1]], zoom: 15.4, pitch: 64, bearing: b, duration: 1300 }, o[2] - 1.5); }
  return { start: start, open: open, close: close };
})();
