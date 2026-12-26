// @ts-check
// THE CREW ON THE 3D MAP: a small picture where each photo was taken, and a yellow pin where each 3D scene stands (owner, Dec 26 2026).
// They come in as you zoom in, so the whole-map view stays about the peaks. Ones that would overlap share a pin with a count; a
// dashed edge = not an exact GPS spot. Private (js/crewfiles.js): signed out, in the demo or not set up, nothing here shows.
var Map3dPins = (function () {
  "use strict";
  var h = U.h, FROM = 11.6, PHOTO = 54, SCENE = 48; // FROM: the zoom they start at; the others: closest two pins can sit, px
  var ICON = '<svg width="22" height="17" viewBox="0 0 26 20" fill="currentColor" aria-hidden="true"><circle cx="8" cy="4.5" r="3.5"/><path d="M1.5 20v-4.5a6.5 6.5 0 0 1 13 0V20z"/><circle cx="18.5" cy="5.5" r="3"/><path d="M16.5 20v-4.5a8.4 8.4 0 0 0-1.7-5.1A5.5 5.5 0 0 1 24.5 15v5z"/></svg>';
  /** @type {any} */ var map = null;
  /** @type {CrewBook | null} */ var book = null;
  /** @typedef {{ remove: () => void, fill: (list: number[]) => void }} Pin */
  /** @type {Record<string, Pin>} */ var pins = {};
  /** @type {number[]} */ var order = []; // photos, near-black ones last so they never front a group
  var on = true, picked = -1, due = 0, last = 0;

  /** Is there higher ground between the camera and this spot? @param {number} lon @param {number} lat */
  function hidden(lon, lat) {
    var cam = map.transform.getCameraLngLat(), top = map.transform.getCameraAltitude(), z = map.transform.tileZoom, t = map.terrain; if (!t) return false;
    /** @param {number} x @param {number} y */
    function ground(x, y) { return t.getElevationForLngLatZoom(new maplibregl.LngLat(x, y), z); }
    var end = ground(lon, lat) + 15;
    for (var i = 1; i < 30; i++) { var f = i / 31; if (ground(cam.lng + (lon - cam.lng) * f, cam.lat + (lat - cam.lat) * f) > top + (end - top) * f + 10) return true; }
    return false;
  }
  /** Sorts spots into pins that don't overlap. @param {number[]} list @param {(n: number) => number[]} where longitude, latitude @param {number} cell */
  function groups(list, where, cell) {
    var cam = map.transform.getCameraLngLat(), turn = map.getBearing() * Math.PI / 180, tilted = map.getPitch() > 40, W = map.getContainer().clientWidth, H = map.getContainer().clientHeight;
    /** @type {{ x: number, y: number, list: number[] }[]} */ var out = [];
    /** @type {Record<string, { list: number[] } | null>} */ var spots = {};
    list.forEach(function (n) {
      var p = where(n), key = p.join(), seen = spots[key]; if (seen !== undefined) { if (seen) seen.list.push(n); return; } // same spot as an earlier one, so same answer
      spots[key] = null;
      if (tilted && (p[0] - cam.lng) * .717 * Math.sin(turn) + (p[1] - cam.lat) * Math.cos(turn) < 0) return; // behind you
      if (Map3dScenes.here(p[0], p[1], 30)) return; // the figures stand here instead
      var s = map.project(p); if (s.x < -30 || s.y < -10 || s.x > W + 30 || s.y > H + 100) return;
      var g = out.filter(function (o) { return Math.abs(o.x - s.x) < cell && Math.abs(o.y - s.y) < cell; })[0];
      if (g) g.list.push(n); else out.push(g = { x: s.x, y: s.y, list: [n] });
      spots[key] = g;
    });
    return out;
  }
  function place() {
    last = Date.now(); due = 0; if (!map || map.gone || !book) return;
    var photos = book.photos, scenes = Map3dScenes.all(), show = on && !Map3dCam.isBusy() && map.getZoom() >= FROM, /** @type {Record<string, boolean>} */ keep = {};
    if (show) {
      groups((picked >= 0 ? [picked] : []).concat(order.filter(function (n) { return n !== picked; })), function (n) { return [photos[n].lo, photos[n].la]; }, PHOTO).forEach(function (g) { put("p" + g.list[0], photoPin, g.list, keep); });
      groups(scenes.map(function (_, i) { return i; }), function (n) { return scenes[n].spot; }, SCENE).forEach(function (g) { put("s" + g.list[0], scenePin, g.list, keep); });
    }
    Object.keys(pins).forEach(function (k) { if (!keep[k]) { pins[k].remove(); delete pins[k]; } });
  }
  /** @param {string} id @param {(n: number) => Pin} make @param {number[]} list @param {Record<string, boolean>} keep */
  function put(id, make, list, keep) { keep[id] = true; (pins[id] = pins[id] || make(list[0])).fill(list); }
  /** @param {HTMLElement} el @param {number[]} spot */
  function marker(el, spot) { var m = new maplibregl.Marker({ element: el, anchor: "bottom" }); m._updateOpacity = function () {}; return m.setLngLat(spot).addTo(map); } // hidden() decides instead: the library's own check misreads iPhone screens

  /** @param {number} n @returns {Pin} */
  function photoPin(n) {
    var all = /** @type {CrewBook} */ (book).photos, p = all[n], img = h("img", { alt: "" }), many = h("b"), b = h("button", { type: "button", class: "m3-pin", onclick: function (/** @type {Event} */ e) { e.stopPropagation(); Map3dPhoto.open(map, /** @type {CrewBook} */ (book), n, function (k) { picked = k; place(); }); } }, h("i", null, img), many), m = marker(b, [p.lo, p.la]);
    CrewFiles.thumb(n).then(function (u) { /** @type {HTMLImageElement} */ (img).src = u; }, function () {});
    return { remove: function () { m.remove(); }, fill: function (l) {
      many.textContent = String(l.length); many.hidden = l.length < 2; b.setAttribute("aria-label", l.length > 1 ? l.length + " photos" : "Photo");
      b.classList.toggle("rough", l.every(function (x) { var q = all[x]; return (q.s !== "gps" && q.s !== "track") || (q.e || 0) > 150; })); b.classList.toggle("on", n === picked); b.classList.toggle("behind", n !== picked && hidden(p.lo, p.la));
    } };
  }
  /** Stands on a tall stem, so the photos fit in between; the stem is its own marker, behind them. @param {number} n @returns {Pin} */
  function scenePin(n) {
    var s = Map3dScenes.all()[n], many = h("b"), list = [n], b = h("button", { type: "button", onclick: function (/** @type {Event} */ e) { e.stopPropagation(); if (list.length < 2) Map3dCrew.open(map, s); else closer(list); } }), box = h("div", { class: "m3-flag" }, b), stem = h("div", { class: "m3-flag stem" });
    b.innerHTML = ICON + "<span>3D</span>"; b.appendChild(many);
    var both = [marker(stem, s.spot), marker(box, s.spot)];
    return { remove: function () { both.forEach(function (m) { m.remove(); }); }, fill: function (l) {
      list = l; many.textContent = String(l.length); many.hidden = l.length < 2; b.setAttribute("aria-label", l.length > 1 ? l.length + " crew scenes in 3D. Zoom in" : s.name + ", in 3D");
      var behind = l.every(function (i) { var q = Map3dScenes.all()[i].spot; return hidden(q[0], q[1]); }); box.classList.toggle("behind", behind); stem.classList.toggle("behind", behind);
    } };
  }
  /** Zooms in until the scenes sharing a pin come apart. @param {number[]} l */
  function closer(l) {
    var spots = l.map(function (i) { return Map3dScenes.all()[i].spot; });
    /** @param {number} k */
    function mid(k) { var v = spots.map(function (s) { return s[k]; }); return (Math.min.apply(null, v) + Math.max.apply(null, v)) / 2; }
    var c = [mid(0), mid(1)], far = 2 * Math.max.apply(null, spots.map(function (s) { return Math.hypot((s[0] - c[0]) * 79700, (s[1] - c[1]) * 111195); }));
    var to = { center: c, zoom: Math.min(16.5, Math.max(map.getZoom() + 1, Math.log2(40075017 * .717 / 512 / (far / 190)))), pitch: Math.min(map.getPitch(), 45), duration: 900 };
    Map3dCam.height(c[1], c[0]).catch(function () { return null; }).then(function (m) { if (!map.gone) Map3dCam.go(map, "easeTo", to, m); });
  }
  function soon() { if (!due) due = window.setTimeout(place, Math.max(0, 160 - (Date.now() - last))); }

  /** Adds the crew to a map that has loaded; resolves true if there is anything to show. @param {any} m @returns {Promise<boolean>} */
  function start(m) {
    return CrewFiles.load().then(function (b) {
      if (!b || m.gone) return false;
      map = m; book = b; pins = {}; picked = -1; var dark = /** @type {number[]} */ ([]); order = [];
      b.photos.forEach(function (p, n) { (p.k ? dark : order).push(n); }); order = order.concat(dark);
      Map3dCam.limit.zoom = 20.5; if (!Map3dCam.isBusy()) map.setMaxZoom(20.5); // close enough to see the figures
      Map3dScenes.start(map, b, soon); Map3dCrew.start(b); place();
      map.on("move", function () { if (!due) due = window.setTimeout(place, Math.max(120, 500 - (Date.now() - last))); }); // regrouping is slow, so twice a second at most while moving
      map.on("moveend", function () { clearTimeout(due); due = 0; soon(); });
      map.on("idle", function () { if (Date.now() - last > 400) soon(); }); map.on("resize", soon);
      return true;
    });
  }
  /** @param {any} m the map being closed */
  function stop(m) { if (map !== m) return; Map3dPhoto.close(); Map3dCrew.close(); Map3dScenes.stop(); Object.keys(pins).forEach(function (k) { pins[k].remove(); }); pins = {}; map = book = null; Map3dCam.limit.zoom = 17.5; }
  /** The button that shows and hides them. */
  function button() {
    var b = h("button", { type: "button", class: "m3-switch", "aria-label": "Crew photos and figures", "aria-pressed": String(on), onclick: function () { on = !on; b.setAttribute("aria-pressed", String(on)); place(); } });
    b.innerHTML = ICON; return b;
  }
  return { start: start, stop: stop, button: button };
})();
