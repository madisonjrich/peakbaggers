// @ts-check
// WHERE A PHOTO WAS TAKEN: the 3D map's camera goes to the photo's spot, looks the way the phone pointed, and the photo lies over
// the view; a slider fades between them (owner, Dec 26 2026; first made for the private 3D page). The view is opened as wide as the
// phone's lens was, so hills in the photo and on the map come out the same size. Where a ridgeline shows, direction and tilt were
// matched to the ground heights ahead of time (CrewPhoto.a). The photos are private (js/crewfiles.js).
var Map3dPhoto = (function () {
  "use strict";
  var h = U.h, EYE = 7, WINDS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"], RAD = Math.PI / 180;
  /** @type {any} */ var map = null;
  /** @type {CrewBook} */ var book;
  /** @type {any} */ var before = null;
  /** @type {Eye3d | null} */ var eye = null;
  /** @type {Eye3d | null} */ var aim = null; // where the photo lines up
  /** @type {HTMLElement | null} */ var box = null;
  /** @type {any} */ var el = {};
  /** @type {(n: number) => void} */ var done = function () {};
  var at = -1, naming = 0;

  /** @param {number} m */
  function feet(m) { return Math.round(m * 3.28084).toLocaleString("en-US") + " ft"; }
  /** @param {CrewPhoto} p */
  function when(p) {
    var trip = book.trips[p.g]; if (trip.date || !p.t) return trip.date; // the exact day isn't known
    var d = new Date(p.t); return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) + ", " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }
  /** How its place is known, said plainly. @param {CrewPhoto} p */
  function place(p) {
    if (p.s === "gps") return p.e ? "GPS spot, good to about " + feet(p.e) : "GPS spot";
    if (p.s === "time") return "No GPS. Shown where a photo taken " + ((p.mn || 0) >= 1 ? Math.round(p.mn || 0) + " min" : "less than a minute") + " apart was";
    if (p.s === "track") return "No GPS. Spot from the ski recording at that minute";
    if (p.s === "trail") return "No GPS. About here on the trail, from the time";
    if (p.s === "view") return "No GPS. Spot worked out from the view";
    if (p.s === "peak") return "No GPS. Shown on the summit";
    return "No GPS. Shown on the summit, read from a sign or marker in the photos";
  }
  /** How the phone was held: matched to the ridges, or measured for its 3D scene. @param {number} n */
  function held(n) { var s = Map3dScenes.ofPhoto(n); return book.photos[n].a || (s && s.line) || null; }

  function make() {
    el.names = h("div", { class: "m3-names", "aria-hidden": "true" }); el.img = h("img", { class: "m3-photo", alt: "", onload: paint }); el.wide = h("canvas", { class: "m3-wide" });
    el.title = h("b"); el.count = h("span", { class: "m3-count" }); el.line = h("span"); el.how = h("span");
    el.fade = h("input", { type: "range", min: 0, max: 100, value: 100, "aria-label": "Fade between the map and the photo", oninput: function () { el.img.style.opacity = el.wide.style.opacity = el.fade.value / 100; name(); } });
    el.walk = h("button", { type: "button", class: "btn light", onclick: function () { var n = at; close(); Map3dCrew.open(map, Map3dScenes.ofPhoto(n)); } });
    el.lineup = h("button", { type: "button", class: "btn m3-lineup", onclick: function () { el.lineup.hidden = true; if (aim) glide(aim, 500); } }, "Line up");
    el.panel = h("div", { class: "m3-panel" }, h("div", { class: "m3-title" }, el.title, el.count), el.line, el.how,
      h("div", { class: "m3-keys" }, h("button", { type: "button", class: "btn light m3-step", "aria-label": "Photo before", onclick: function () { step(-1); } }, "‹"),
        h("label", { class: "m3-fade" }, "Map", el.fade, "Photo"), h("button", { type: "button", class: "btn light m3-step", "aria-label": "Next photo", onclick: function () { step(1); } }, "›")), el.walk);
    el.shut = h("button", { type: "button", class: "btn light m3-shut", onclick: close }, "Back to the map");
    box = h("div", { class: "m3-top m3-stand", role: "dialog", "aria-label": "Photo where it was taken" }, el.img, el.wide, el.names, el.shut, el.lineup, el.panel);
    el.lineup.hidden = true; touch(box);
  }
  /** One finger looks around, a pinch out goes back to the map. @param {HTMLElement} b */
  function touch(b) {
    /** @type {Record<number, { x: number, y: number }>} */ var f = {}; var gap = 0, rolled = 0;
    function apart() { var l = Object.keys(f).map(function (k) { return f[Number(k)]; }); return l.length < 2 ? 0 : Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y); }
    b.addEventListener("wheel", function (e) { if (!eye || e.target === el.fade) return; e.preventDefault(); rolled = e.deltaY > 0 ? rolled + e.deltaY : 0; if (rolled > 150) { rolled = 0; leave(); } }, { passive: false });
    b.addEventListener("pointerdown", function (e) { if (e.target instanceof Element && e.target.closest(".m3-panel, button")) return; f[e.pointerId] = { x: e.clientX, y: e.clientY }; gap = apart(); b.setPointerCapture(e.pointerId); e.preventDefault(); });
    b.addEventListener("pointermove", function (e) {
      var was = f[e.pointerId]; if (!was || !eye) return; f[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (gap) { if (apart() < gap * .75) { f = {}; gap = 0; leave(); } return; }
      Map3dCam.stop(); var deg = eye.fov / b.clientHeight, pan = !!book.photos[at].o; el.lineup.hidden = !aim || pan;
      look(Object.assign({}, eye, { bearing: eye.bearing - (e.clientX - was.x) * deg, pitch: pan ? 90 : Math.max(45, Math.min(125, eye.pitch + (e.clientY - was.y) * deg)) }));
    });
    ["pointerup", "pointercancel"].forEach(function (n) { b.addEventListener(n, function (e) { delete f[/** @type {PointerEvent} */ (e).pointerId]; gap = apart(); }); });
  }

  /** @param {Eye3d} e */
  function look(e) { eye = e; Map3dCam.aim(map, e); paint(); U.clear(el.names); clearTimeout(naming); naming = window.setTimeout(name, 300); }
  /** The High Peaks in sight. While the photo covers the map they only show if the two are known to line up. */
  function name() {
    if (at < 0 || !eye || !box) return; var p = book.photos[at], over = el.fade.value > 60, hid = over && p.hid ? p.hid.split(" ") : [];
    if (over && !(p.o || (p.a && el.lineup.hidden))) return U.clear(el.names);
    Map3dNames.write(el.names, box, eye, p.see.split(" ").filter(function (id) { return hid.indexOf(id) < 0; }).join(" "), el.panel.offsetTop - 12);
  }
  /** A panorama is a strip from a cylinder: each column of the screen gets the slice of the photo for its direction. */
  function paint() {
    var o = at >= 0 && book.photos[at].o, img = el.img; if (!o || !eye || !box || !img.naturalWidth) return;
    var k = Math.min(devicePixelRatio || 1, 2), W = box.clientWidth, H = box.clientHeight, c = el.wide.getContext("2d"), f = H / 2 / Math.tan(eye.fov * RAD / 2), F = o[1] * img.naturalHeight, STEP = 2;
    el.wide.width = W * k; el.wide.height = H * k; c.setTransform(k, 0, 0, k, 0, 0);
    var up = (.5 + o[2]) * img.naturalHeight / F, down = (.5 - o[2]) * img.naturalHeight / F;
    for (var x = 0; x < W; x += STEP) {
      var a = Math.atan((x + STEP / 2 - W / 2) / f), turn = ((eye.bearing + a / RAD - o[0]) % 360 + 540) % 360 - 180, sx = img.naturalWidth / 2 + F * turn * RAD, wide = F * STEP / f * Math.pow(Math.cos(a), 2);
      if (sx >= 0 && sx <= img.naturalWidth - wide) c.drawImage(img, sx, 0, Math.max(wide, .2), img.naturalHeight, x, H / 2 - f * up / Math.cos(a), STEP + .6, f * (up + down) / Math.cos(a));
    }
  }
  /** Sizes the photo to the screen and works out how wide the view must be for the two to match, degrees top to bottom. @param {CrewPhoto} p @param {number[] | null} L */
  function fit(p, L) {
    var b = /** @type {HTMLElement} */ (box), W = b.clientWidth, H = b.clientHeight;
    if (p.o) return 2 * Math.atan(H / 2 / Math.min(W / 2 / Math.tan(25 * RAD), H * .55)) / RAD; // about 50 degrees across a phone
    var room = 2 * (el.panel.offsetTop - H / 2 - 10), k = Math.min((W - 24) / p.w, Math.max(180, room) / p.h), t = p.h * k;
    el.img.style.width = p.w * k + "px"; el.img.style.height = t + "px"; el.img.style.transform = "translate(-50%, -50%) rotate(" + (L ? L[2] : 0) + "deg)"; // sets the horizon level
    var half = p.h > p.w ? 17.3 : 17.3 * p.h / p.w; // half the picture's height on 35 mm film, long side = 34.6 mm
    return Math.max(4, Math.min(115, 2 * Math.atan(half / (L ? L[3] : p.f || 26) * H / t) / RAD));
  }
  /** @param {Eye3d} to @param {number} ms */
  function glide(to, ms) {
    var a = eye || Map3dCam.now(map), turn = ((to.bearing - a.bearing) % 360 + 540) % 360 - 180;
    Map3dCam.over(ms, function (k) {
      if (!box) return; if (k >= 1) return look(to);
      var s = 1 - Math.pow(1 - k, 3); 
      /** @param {number} x @param {number} y */
      function mix(x, y) { return x + (y - x) * s; }
      look({ lat: mix(a.lat, to.lat), lon: mix(a.lon, to.lon), alt: mix(a.alt, to.alt), bearing: a.bearing + turn * s, pitch: mix(a.pitch, to.pitch), fov: mix(a.fov, to.fov), reach: mix(a.reach || 80, to.reach || 80) });
    });
  }
  /** @param {number} ms */
  function show(ms) {
    var n = at, p = book.photos[n], trip = book.trips[p.g], L = held(n), made = Map3dScenes.ofPhoto(n), title = p.n || trip.name, faced = p.a ? p.a[0] : p.d;
    el.title.textContent = title; el.count.textContent = (n + 1) + " of " + book.photos.length;
    el.line.textContent = [when(p), (p.s === "gps" || p.s === "track") && p.al != null ? feet(p.al) : "", p.o ? "panorama" : faced != null ? "facing " + WINDS[Math.round(faced / 45) % 8] : "", p.v ? "still from a video" : ""].filter(Boolean).join(" · ");
    el.how.textContent = place(p) + (p.o || p.a ? ". Lined up to the ridges" : p.d == null ? ". Direction not saved" : "");
    el.walk.hidden = !made; el.walk.textContent = made && made.empty ? "Walk around in 3D" : "Walk around the crew in 3D";
    el.img.style.visibility = "hidden"; el.wide.style.visibility = p.o ? "" : "hidden"; el.lineup.hidden = true; el.img.alt = title + ", " + when(p); aim = null;
    var fov = fit(p, L);
    CrewFiles.photo(n).then(function (u) { if (at !== n) return; el.img.src = u; if (!p.o) el.img.style.visibility = ""; }, function () { if (at === n) el.how.textContent = "The photo didn't load. Check the signal and try again."; });
    if (n + 1 < book.photos.length) CrewFiles.photo(n + 1).catch(function () {});
    Map3dScenes.only(made); Map3dScenes.season(!!(made && made.winter));
    Promise.all([Map3dCam.height(p.la, p.lo).catch(function () { return p.al || map.queryTerrainElevation([p.lo, p.la]) || 0; }), made ? Map3dScenes.load(made).catch(function () {}) : null]).then(function (r) {
      if (at !== n || !box) return;
      aim = { lat: p.la, lon: p.lo, alt: r[0] + EYE, bearing: p.o ? p.o[3] : L ? L[0] : p.d != null ? p.d : (eye || Map3dCam.now(map)).bearing, pitch: L ? 90 + L[1] : 88, fov: fov };
      // A photo with a 3D scene: stand exactly where the phone was, leaving out what's nearer than the scene's `near` (the hand holding it).
      if (made && made.data) Object.assign(aim, { lon: made.data.o[0], lat: made.data.o[1], alt: made.data.o[2], reach: Math.max(.3, made.near) * 25 / Math.tan(fov * RAD / 2) });
      glide(aim, ms);
    });
  }
  /** @param {number} by */
  function step(by) { at = (at + by + book.photos.length) % book.photos.length; show(900); }
  /** @param {KeyboardEvent} e */
  function keys(e) { if (e.key === "Escape") close(); else if (e.target !== el.fade && e.key === "ArrowLeft") step(-1); else if (e.target !== el.fade && e.key === "ArrowRight") step(1); }
  function again() { if (at >= 0) show(1); }

  /** @param {any} m the map @param {CrewBook} b @param {number} n the photo @param {(n: number) => void} [after] called with the last photo looked at */
  function open(m, b, n, after) {
    if (box) { at = n; return show(900); }
    map = m; book = b; done = after || function () {}; at = n; eye = null; map.stop(); before = Map3dCam.place(map); make();
    var from = Map3dCam.now(map); Map3dCam.quiet(map, true); eye = from;
    map.getContainer().parentNode.appendChild(box); document.addEventListener("keydown", keys); window.addEventListener("resize", again); show(1700); el.shut.focus({ preventScroll: true });
  }
  function close() {
    if (!box) return; var n = at; Map3dCam.stop(); clearTimeout(naming); at = -1; eye = aim = null; box.remove(); box = null;
    document.removeEventListener("keydown", keys); window.removeEventListener("resize", again);
    Map3dScenes.only(null); Map3dScenes.season(false); Map3dCam.quiet(map, false); if (map.gone) return; map.jumpTo(before); done(n);
  }
  /** Steps back from the photo, onto the map at the same spot. */
  function leave() { var p = book.photos[at], e = /** @type {Eye3d} */ (eye), alt = e.alt - EYE, b = e.bearing; close(); Map3dCam.go(map, "easeTo", { center: [p.lo, p.la], zoom: 15.4, pitch: 64, bearing: b, duration: 1300 }, alt); }
  return { open: open, close: close };
})();
