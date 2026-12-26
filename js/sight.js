// @ts-check
// CAMERA VIEW: hold the phone up on a summit and the High Peaks in sight are named over the live picture (owner, Dec 26 2026).
// Opened by the camera button on the Map. Everything it needs is on the phone (data/skylines.json), so it works with no signal, and
// neither the picture nor the place leaves the phone.
// - Which summit: the phone's GPS, within 150 metres. Anywhere else you can pick a summit you've hiked and try it out.
// - Which way: compass and motion sensors (js/sightmath.js). A phone's compass is often 3 to 10 degrees off, so "Line up" shows the
//   outline of the horizon: drag it onto the real one (pinch if its size is off). From then on the motion sensors alone hold it, because
//   the compass would pull it away again. That lasts until you leave the app or close the camera; the size is remembered.
// - A home-screen app on iOS 26 can get the picture lying on its side (Apple developer forums, thread 801146). "Turn picture" puts it upright.
var Sight = (function () {
  "use strict";
  var h = U.h, RAD = Math.PI / 180, NEAR = 150, LENS = 67; // LENS: degrees along the picture's long side; about right for an iPhone's 1x video, no web page can ask the phone
  var WINDS = ["North", "Northeast", "East", "Southeast", "South", "Southwest", "West", "Northwest"];
  /** One summit's own data (tools/build-skylines.py). @typedef {{ at: number[], see: string, line: number[], trees: number[] }} Place */
  /** @type {Record<string, { at: number[], see: string, line: string, trees: string }> | null} */ var book = null;
  /** @type {HTMLElement | null} */ var box = null;
  /** @type {any} */ var el = {};
  /** @type {MediaStream | null} */ var stream = null;
  /** @type {any} */ var awake = null;
  /** @type {Place | null} */ var place = null;
  /** @type {Parameters<typeof SightNames.arrange>[1]} */ var seen = [];
  /** @type {ReturnType<typeof SightNames.names>} */ var marks = [];
  /** @type {ReturnType<typeof SightMath.pose> | null} */ var pose = null;
  /** @type {GeolocationCoordinates | null} */ var gps = null;
  var north = SightMath.north(), peak = "", chosen = "", here = false, lining = false, lined = false, error = -1, watch = 0, due = 0, fitted = 0, starts = 0, picked = false;
  var turned = 0, lift = 0, zoom = 1, lens = LENS, quarter = 0, held = 0; // turned, lift = your lining up, degrees; held = north at that moment
  var was = { turned: 0, lift: 0, lens: LENS };

  /** @param {string} key @param {number} usual */
  function kept(key, usual) { try { var v = Number(localStorage.getItem(key)); return v || usual; } catch (e) { return usual; } }
  /** @param {string} key @param {number} v */
  function keep(key, v) { try { localStorage.setItem(key, String(v)); } catch (e) { /* private window */ } }
  function load() {
    if (book) return Promise.resolve(book);
    return fetch("data/skylines.json").then(function (r) { if (!r.ok) throw new Error("skylines " + r.status); return r.json(); }).then(function (d) { return book = /** @type {NonNullable<typeof book>} */ (d); });
  }

  // ---- Sensors
  /** iPhone asks for permission, and only from inside a tap. */
  function motion() {
    var D = /** @type {any} */ (window).DeviceOrientationEvent, ask = D && D.requestPermission ? D.requestPermission() : Promise.resolve(D ? "granted" : "no");
    return ask.then(/** @param {string} a */ function (a) { if (a !== "granted") throw new Error(a); window.addEventListener("deviceorientation", moved); });
  }
  /** @param {any} e the browser's event, with Apple's own compass fields */
  function moved(e) {
    if (e.alpha === null || e.alpha === undefined) return;
    pose = SightMath.pose(e.alpha, e.beta, e.gamma, innerWidth > innerHeight);
    if (typeof e.webkitCompassHeading === "number" && !lined && !lining) { error = e.webkitCompassAccuracy; north.feed(pose, e.webkitCompassHeading, error, e.timeStamp); }
    soon();
  }
  function camera() {
    var mine = starts;
    if (!navigator.mediaDevices) return Promise.reject(new Error("no camera"));
    return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } } }).then(function (s) {
      if (mine !== starts || !box) return s.getTracks().forEach(function (t) { t.stop(); });
      dark(); stream = s; el.video.srcObject = s; return el.video.play();
    });
  }
  function dark() { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
  /** Holding the phone up isn't touching it, so without this the screen would go dark. */
  function wake() { var w = /** @type {any} */ (navigator).wakeLock; if (w) w.request("screen").then(/** @param {any} l */ function (l) { if (box) awake = l; else l.release(); }, function () { /* not allowed: no harm */ }); }
  function findMe() {
    if (!navigator.geolocation) return;
    watch = navigator.geolocation.watchPosition(function (p) { gps = p.coords; settle(); }, function (e) { if (e.code === 1) say("Location is off"); }, { enableHighAccuracy: true, maximumAge: 5000 });
  }

  // ---- Which summit
  /** @param {string} id metres from you to a summit */
  function away(id) { var t = SUMMITS[id]; return gps ? SightMath.toward({ lat: gps.latitude, lon: gps.longitude, alt: 0 }, t).far : Infinity; }
  /** A new GPS reading: are you on a summit? */
  function settle() {
    if (!book || !box || !gps) return;
    var top = PEAKS.map(function (p) { return p.id; }).sort(function (a, b) { return away(a) - away(b); })[0], on = away(top) <= NEAR + Math.min(50, gps.accuracy);
    if (picked) return stand(peak); // you chose one yourself
    if (on) { list(top); if (peak === top && here) return place ? aim() : undefined; stand(top); }
    else { list(""); stand(peak && !here ? peak : mine().sort(function (a, b) { return away(a) - away(b); })[0] || ""); }
  }
  function mine() { var d = Rules.personStats(Data.state, Data.state.me).done; return PEAKS.filter(function (p) { return d[p.id]; }).map(function (p) { return p.id; }); }
  /** Fills the list: summits you've hiked, and the one you're on. @param {string} also */
  function list(also) {
    var ids = mine(); if (also && ids.indexOf(also) < 0) ids.push(also); if (el.pick.dataset.ids === ids.join()) return; el.pick.dataset.ids = ids.join();
    U.clear(el.pick); ids.map(U.peak).sort(function (a, b) { return a.name < b.name ? -1 : 1; }).forEach(function (p) { el.pick.appendChild(h("option", { value: p.id }, p.name)); }); el.pick.value = peak;
  }
  /** @param {string} id */
  function stand(id) {
    if (!book) return; here = !!id && away(id) <= NEAR + 50; if (!id) { say("Get to a summit to see its view"); return; }
    if (id !== peak) { peak = id; chosen = ""; var b = book[id]; place = { at: b.at, see: b.see, line: SightMath.unpack(b.line), trees: SightMath.unpack(b.trees) }; }
    el.pick.value = id; el.line.disabled = false; aim();
  }
  /** Directions to every peak in sight, from your own spot when the GPS is sure of it. */
  function aim() {
    if (!place) return; var p = place, near = here && gps && gps.accuracy <= 20 ? gps : null, eye = { lat: near ? near.latitude : p.at[1], lon: near ? near.longitude : p.at[0], alt: p.at[2] + 1.6 };
    var done = Rules.personStats(Data.state, Data.state.me).done, icon = MapScreen.marks(Data.state.me);
    seen = p.see.split(" ").filter(Boolean).map(function (id) {
      var t = SightMath.toward(eye, SUMMITS[id]), kind = icon.kind(id);
      return { id: id, name: U.peak(id).short, way: t.way, up: t.up, far: t.far, size: Math.max(12, Math.min(19, 19 - 7 * Math.log(t.far / 1600) / Math.log(18))), color: !done[id] ? "#C9CCD1" : kind === "winter" ? PeakIcon.WINTER_BLUE : PeakIcon.GREEN, hid: p.trees[Math.floor(t.way) % 360] > t.up, long: 0, lift: 0 };
    });
    fitted = 0; soon();
  }

  // ---- Drawing
  /** Lays the picture over the whole screen. @returns {number} the lens, in pixels */
  function fit() {
    var b = /** @type {HTMLElement} */ (box), v = el.video, vw = v.videoWidth || 1080, vh = v.videoHeight || 1920, W = b.clientWidth, H = b.clientHeight, side = quarter % 180 !== 0;
    if (!v.videoWidth && W > H) { vw = 1920; vh = 1080; }
    var s = Math.max(W / (side ? vh : vw), H / (side ? vw : vh));
    v.style.width = vw * s + "px"; v.style.height = vh * s + "px"; v.style.transform = "translate(-50%, -50%) rotate(" + quarter + "deg) scale(" + zoom + ")";
    return Math.max(vw, vh) * s * zoom / 2 / Math.tan(lens / 2 * RAD);
  }
  /** Where the camera points, with north and your lining up added. */
  function look() { var p = /** @type {NonNullable<typeof pose>} */ (pose); return { yaw: ((p.yaw + (lined || lining ? held : north.offset()) + turned) % 360 + 360) % 360, pitch: p.pitch + lift, roll: p.roll }; }
  function soon() { if (!due && box) due = requestAnimationFrame(draw); }
  function draw() {
    due = 0; if (!box) return;
    var W = box.clientWidth, H = box.clientHeight, r = Math.min(3, devicePixelRatio || 1), c = el.ink, g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
    if (c.width !== Math.round(W * r) || c.height !== Math.round(H * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); }
    var f = fit(); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); marks = []; words();
    if (!pose || !place || !(north.ready() || lined || lining)) return;
    if (Math.abs(f - fitted) > .5) { SightNames.arrange(g, seen, f); fitted = f; }
    var p = look(), reach = Math.hypot(W, H) / 2 + 20; g.translate(W / 2, H / 2); g.rotate(p.roll * RAD);
    if (lining) SightNames.outline(g, place.line, place.trees, p, f, reach);
    marks = SightNames.names(g, seen, p, f, reach, chosen);
  }
  /** @param {string} t a line of small print */
  function say(t) { if (el.fine) el.fine.textContent = t; }
  /** @param {HTMLElement} e @param {string} t */
  function put(e, t) { if (e.textContent !== t) e.textContent = t; }
  function words() {
    var s = seen.filter(function (x) { return x.id === chosen; })[0], ok = pose && (north.ready() || lined || lining);
    if (lining) { put(el.name, "Drag the line onto the skyline"); put(el.way, ""); }
    else if (s) { put(el.name, U.peak(s.id).name); put(el.way, U.peak(s.id).elev.toLocaleString("en-US") + " ft, " + (s.far / 1609.344).toFixed(1) + " mi"); }
    else { put(el.name, peak ? (here ? "On " : "As seen from ") + U.peak(peak).short : ""); put(el.way, ok ? WINDS[Math.round(look().yaw / 45) % 8] : peak ? "Finding north" : ""); }
    if (peak && !lining) say(lined ? "Lined up" : ok && error >= 0 ? "Compass could be off by " + Math.round(error) + "° or more" : "");
  }

  // ---- Lining up
  /** @param {boolean} yes */
  function line(yes) {
    if (yes && (!pose || !north.ready() && !lined)) return App.toast("Point the phone at the mountains first.");
    if (yes) { was = { turned: turned, lift: lift, lens: lens }; if (!lined) held = north.offset(); chosen = ""; }
    lining = yes; el.row.hidden = yes; el.rowline.hidden = !yes; if (yes) say(""); fitted = 0; soon();
  }
  function done() { lined = true; keep("pb-lens", lens); line(false); }
  function undo() { turned = was.turned; lift = was.lift; lens = was.lens; line(false); }

  // ---- Fingers
  /** @param {HTMLElement} b */
  function touch(b) {
    /** @type {Record<number, { x: number, y: number }>} */ var fingers = {};
    var gap = 0, went = 0;
    function apart() { var k = Object.keys(fingers).map(Number); return k.length < 2 ? 0 : Math.hypot(fingers[k[0]].x - fingers[k[1]].x, fingers[k[0]].y - fingers[k[1]].y); }
    b.addEventListener("pointerdown", function (e) { if (e.target !== el.ink) return; e.preventDefault(); b.setPointerCapture(e.pointerId); if (!Object.keys(fingers).length) went = 0; fingers[e.pointerId] = { x: e.clientX, y: e.clientY }; gap = apart(); });
    b.addEventListener("pointermove", function (e) {
      var a = fingers[e.pointerId]; if (!a) return; var dx = e.clientX - a.x, dy = e.clientY - a.y, old = gap; a.x = e.clientX; a.y = e.clientY; gap = apart(); went += Math.hypot(dx, dy);
      if (old > 10 && gap > 10) {
        if (lining) lens = Math.max(35, Math.min(110, 2 * Math.atan(Math.tan(lens / 2 * RAD) * old / gap) / RAD)); else zoom = Math.max(1, Math.min(8, zoom * gap / old));
      } else if (lining && pose) {
        var p = look(), f = fit(), s = Math.sin(p.roll * RAD), c = Math.cos(p.roll * RAD); // along the horizon, however the phone leans
        turned -= (dx * c + dy * s) / f / RAD / Math.max(.3, Math.cos(p.pitch * RAD)); lift = Math.max(-25, Math.min(25, lift + (dy * c - dx * s) / f / RAD));
      }
      soon();
    });
    b.addEventListener("pointerup", function (e) {
      if (!fingers[e.pointerId]) return; delete fingers[e.pointerId]; gap = apart(); if (Object.keys(fingers).length || went > 8 || lining || !pose) return;
      var q = b.getBoundingClientRect(), x = e.clientX - q.left - b.clientWidth / 2, y = e.clientY - q.top - b.clientHeight / 2, a = look().roll * RAD;
      chosen = SightNames.under(marks, x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)); soon();
    });
    b.addEventListener("pointercancel", function (e) { delete fingers[e.pointerId]; gap = apart(); });
  }
  /** @param {KeyboardEvent} e */
  function keys(e) { if (e.key === "Escape") { if (lining) undo(); else close(); } }
  /** The motion sensors' zero can change while the app is away, so north is found afresh, and the camera is started again. */
  function back() {
    if (!box) return; if (document.hidden) { starts++; return dark(); }
    if (lining) undo(); lined = false; turned = lift = 0; pose = null; north = SightMath.north(); wake(); camera().catch(noPicture); soon();
  }
  /** @param {any} e */
  function noPicture(e) { console.warn(e); if (box) App.toast(e && e.name === "NotAllowedError" ? "The camera is off for this app. Close this, open it again and tap Allow." : "The camera didn't start."); }

  function make() {
    el.video = h("video", { playsinline: true, muted: true, autoplay: true, "aria-hidden": "true" }); el.video.muted = true; el.ink = h("canvas", { "aria-hidden": "true" });
    el.video.addEventListener("resize", soon); el.video.addEventListener("loadedmetadata", soon);
    el.name = h("b"); el.way = h("span", { class: "sight-way" }); el.fine = h("p", { class: "sight-fine", role: "status" });
    el.pick = h("select", { "aria-label": "Pick a summit", onchange: function () { picked = true; stand(el.pick.value); } });
    el.line = h("button", { type: "button", class: "btn", disabled: true, onclick: function () { line(true); } }, "Line up");
    el.turn = h("button", { type: "button", class: "btn light", onclick: function () { quarter = (quarter + 90) % 360; keep("pb-camera-turn", quarter); soon(); } }, "Turn picture");
    el.row = h("div", { class: "sight-row" }, el.pick, el.line);
    el.rowline = h("div", { class: "sight-row three", hidden: true }, h("button", { type: "button", class: "btn light", onclick: undo }, "Cancel"), el.turn, h("button", { type: "button", class: "btn", onclick: done }, "Done"));
    el.shut = h("button", { type: "button", class: "sight-shut", "aria-label": "Close the camera", onclick: close }, App.icon("close"));
    return h("div", { class: "sight no-swipe", role: "dialog", "aria-modal": "true", "aria-label": "Peak names through the camera" }, el.video, el.ink, el.shut,
      h("div", { class: "sight-panel" }, h("div", { class: "sight-title" }, el.name, el.way), el.row, el.rowline, el.fine));
  }
  function open() {
    if (box) return; var allowed = motion(); // first of all: iPhone only allows the question right in the tap
    starts++; lens = kept("pb-lens", LENS); quarter = kept("pb-camera-turn", 0); peak = chosen = ""; place = null; seen = []; gps = null; pose = null; here = lining = lined = picked = false; turned = lift = 0; zoom = 1; error = -1; north = SightMath.north();
    box = make(); touch(box); document.body.appendChild(box); el.shut.focus({ preventScroll: true }); wake();
    document.addEventListener("keydown", keys); document.addEventListener("visibilitychange", back); window.addEventListener("hashchange", close); window.addEventListener("resize", soon);
    load().then(function () { if (!box) return; list(""); if (gps) settle(); else stand(mine()[0] || ""); }, function (e) { console.warn(e); say("The peaks didn't load. Close this and open it again with signal once."); });
    // One question at a time: motion, then camera, then location
    var mine_ = starts;
    allowed.catch(function () { if (box) App.toast("Motion is off for this app, so it can't tell which way you're looking. Close this, open it again and tap Allow."); })
      .then(function () { if (mine_ === starts && box) return camera().catch(noPicture); }).then(function () { if (mine_ === starts && box) findMe(); });
    setTimeout(function () { if (mine_ === starts && box && !pose) say("No compass on this device"); }, 15000);
  }
  function close() {
    if (!box) return; starts++; box.remove(); box = null; dark(); cancelAnimationFrame(due); due = 0; if (watch) navigator.geolocation.clearWatch(watch); watch = 0; if (awake) awake.release(); awake = null;
    window.removeEventListener("deviceorientation", moved); document.removeEventListener("keydown", keys); document.removeEventListener("visibilitychange", back); window.removeEventListener("hashchange", close); window.removeEventListener("resize", soon);
  }
  /** The camera button on the Map. */
  function button() {
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", "24"); s.setAttribute("height", "24"); s.setAttribute("aria-hidden", "true");
    p.setAttribute("d", "M4 7.5h3.2L9 5h6l1.8 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.500a1 1 0 0 1 1-1z M6.500 16.200l3.700-5.200 2.300 3 1.300-1.700 3.700 3.900z"); // a camera with a mountain in it
    p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor"); p.setAttribute("stroke-width", "1.6"); p.setAttribute("stroke-linejoin", "round"); s.appendChild(p);
    return h("button", { type: "button", class: "m3-switch", "aria-label": "Name the peaks through the camera", onclick: open }, /** @type {any} */ (s));
  }
  return { button: button, open: open, close: close, isOpen: function () { return !!box; }, look: function () { return pose ? look() : null; }, marks: function () { return marks; } };
})();
