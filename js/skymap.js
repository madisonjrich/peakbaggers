// @ts-check
// WEATHER ON THE MAP, flat and 3D (owner, Dec 30 2026: "live weather and radar overlay ... what mountains will have a view").
// One button opens a panel at the bottom of the map with two tabs that never mix:
// - Views, a forecast: every peak turns into its weather symbol for the hour on the slider, and the ladder on the left shows how much of the
//   High Peaks is in cloud at each height. Tap a height to see where on the map that cloud is (js/skymodel.js, js/skypaint.js).
// - Radar, what was seen: rain and snow over the last hour (js/skyradar.js).
// Each map hands over a small set of functions (SkyHost) to draw with; what is showing is shared, so 2D and 3D match.
var Sky = (function () {
  "use strict";
  var h = U.h, FT = [6000, 5000, 4500, 4000, 3500, 3000], FEET = .3048;
  var CLOUDY = '<svg width="26" height="22" viewBox="0 0 26 22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3.2V1.8M20.6 5.1l1-1M22.5 9.6h1.4M11.5 6.8a4.8 4.8 0 0 1 9 3.6"/><path d="M6.4 19.5h11a3.7 3.7 0 0 0 .2-7.4 5.6 5.6 0 0 0-10.7-1.2 4.4 4.4 0 0 0-.5 8.6z"/></svg>';
  /** hour 0 = the current one. */
  var state = { on: false, tab: "views", hour: 0, ft: 4500 };
  /** @type {SkyHost | null} */ var host = null;
  /** The hour on screen, once it has loaded. @type {SkyHour | null} */ var now = null;
  /** @type {HTMLElement | null} */ var panel = null;
  /** @type {HTMLElement | null} */ var ladder = null;
  var picture = document.createElement("canvas"), ask = 0, wait = 0, clockId = 0;
  /** @type {number[]} */ var frames = []; var frame = 0, playing = 0;

  /** What to draw for a peak, or null for the hiker's own icon. @param {string} id @returns {string | null} */
  function mark(id) { return !state.on || state.tab !== "views" ? null : now ? SkyModel.judge(now, U.peak(id)).state : "wait"; }
  /** Opens a peak's weather; false when the weather is off, so its peak card opens instead. @param {string} id @param {Id} who */
  function tap(id, who) { if (!mark(id)) return false; if (now) SkySheet.peak(now, U.peak(id), who); return true; }

  // ---- Views
  function hourNow() { return SkyModel.nowHour() + state.hour * SkyModel.HOUR; }
  /** @param {number} [pause] ms to wait first, while the slider is moving */
  function views(pause) {
    var mine = ++ask, t = hourNow(), have = SkyModel.have(t); clearTimeout(wait);
    now = have || null; show(have ? "" : "Loading clouds");
    wait = window.setTimeout(function () {
      Promise.all([SkyModel.load(t), SkySeen.load()]).then(function (r) { var s = r[0]; if (mine !== ask || !state.on || state.tab !== "views") return; now = s; show(""); }, function (e) { console.warn(e); if (mine === ask && !now) show("The forecast didn't load. It needs signal.", true); });
    }, pause || 0);
  }
  function cloudLayer() { if (!host) return; SkyPaint.layer(now, state.ft * FEET, picture); host.cloud(now && state.tab === "views" ? picture : null); }
  /** @param {string} note @param {boolean} [failed] */
  function show(note, failed) {
    if (!panel || !host) return;
    var body = /** @type {HTMLElement} */ (panel.querySelector(".sky-body")), old = /** @type {HTMLInputElement | null} */ (body.querySelector("input"));
    if (!old || !body.classList.contains("views")) { // built once, so the slider isn't replaced under your finger
      U.clear(body); body.className = "sky-body views";
      old = h("input", { type: "range", min: "0", max: String(SkyModel.AHEAD), step: "1", value: String(state.hour), "aria-label": "Hour", oninput: function (/** @type {Event} */ e) { state.hour = +(/** @type {HTMLInputElement} */ (e.target)).value; views(350); } });
      body.append(h("div", { class: "sky-counts", role: "status" }), h("div", { class: "sky-time" }, h("b"), h("span")), h("p", { class: "sky-seen" }), old);
    }
    old.setAttribute("aria-valuetext", SkySheet.when(hourNow()));
    var counts = U.clear(/** @type {HTMLElement} */ (body.querySelector(".sky-counts"))), time = /** @type {HTMLElement} */ (body.querySelector(".sky-time")), s = now;
    if (s) {
      var calls = PEAKS.map(function (p) { return SkyModel.judge(/** @type {SkyHour} */ (s), p).state; });
      SkySheet.STATES.forEach(function (k) {
        var n = calls.filter(function (c) { return c === k; }).length; if (!n) return;
        counts.appendChild(h("button", { type: "button", onclick: function () { SkySheet.list(/** @type {SkyHour} */ (s), /** @type {SkyHost} */ (host).who(), k); } }, SkyPaint.icon(k), h("span", null, h("b", null, String(n)), SkyPaint.WORDS[k])));
      });
    } else counts.append(h("p", null, note), failed ? h("button", { type: "button", class: "sky-again", onclick: function () { views(); } }, "Try again") : "");
    /** @type {HTMLElement} */ (time.firstChild).textContent = SkySheet.when(hourNow()) + (s && s.day === false ? ", dark" : "");
    /** @type {HTMLElement} */ (time.lastChild).textContent = s ? (s.hour - s.run > SkyModel.SURE * SkyModel.HOUR ? "Rough forecast" : "Forecast") + ", NOAA " + SkySheet.clock(s.run) + " run" : "Forecast";
    var report = SkySeen.forHour(hourNow())[0], line = /** @type {HTMLElement} */ (body.querySelector(".sky-seen")); // Lake Placid first: it is the closer one
    line.textContent = report ? "Seen at " + report.name + ", " + SkySheet.clock(report.time, true) + ": " + report.text : ""; line.hidden = !report;
    rungs(); cloudLayer(); host.peaks();
  }
  /** The ladder: how much of the High Peaks is in cloud at each height. */
  function rungs() {
    if (!ladder) return; U.clear(ladder); ladder.hidden = state.tab !== "views";
    FT.forEach(function (ft) {
      var part = now ? Math.round(SkyModel.cover(now, ft * FEET) * 100) : 0;
      /** @type {HTMLElement} */ (ladder).appendChild(h("button", { type: "button", "aria-pressed": String(ft === state.ft), "aria-label": "Cloud at " + ft.toLocaleString() + " feet" + (now ? ", " + part + " percent" : ""), style: "--part:" + part + "%", onclick: function () { state.ft = ft; rungs(); cloudLayer(); } }, h("span", null, ft.toLocaleString() + " ft"), h("small", null, now ? part + "%" : "")));
    });
  }

  // ---- Radar
  function radar() {
    var mine = ++ask, body = /** @type {HTMLElement} */ (/** @type {HTMLElement} */ (panel).querySelector(".sky-body")); clearTimeout(wait); stop();
    if (!frames.length) { U.clear(body).append(h("p", { class: "sky-note", role: "status" }, "Loading radar")); body.className = "sky-body radar"; }
    SkyRadar.frames().then(function (f) {
      if (mine !== ask || !host || !state.on) return;
      var moved = f.join() !== frames.join(), last = frame === frames.length - 1 || !frames.length; frames = f; if (last || frame >= f.length) frame = f.length - 1;
      if (moved || !body.querySelector("input")) { host.radar(f, frame); radarBody(body); } else radarTime();
    }, function (e) {
      console.warn(e); if (mine !== ask) return; frames = []; if (host) host.radar(null, 0);
      U.clear(body).append(h("p", { class: "sky-note", role: "status" }, "Radar didn't load. It needs signal."), h("button", { type: "button", class: "sky-again", onclick: radar }, "Try again"));
    });
  }
  /** @param {HTMLElement} body */
  function radarBody(body) {
    var play = h("button", { type: "button", class: "sky-play", onclick: function () { if (playing) stop(); else start(); } }), slide = h("input", { type: "range", min: "0", max: String(frames.length - 1), step: "1", value: String(frame), "aria-label": "Radar time", oninput: function () { stop(); go(+slide.value); } });
    U.clear(body).append(h("div", { class: "sky-time" }, h("b"), h("span")), h("div", { class: "sky-roll" }, play, slide), h("div", { class: "sky-scale" }, h("span", null, "Light"), h("i"), h("span", null, "Heavy")));
    body.className = "sky-body radar"; radarTime(); playIcon();
  }
  function radarTime() {
    var time = panel && panel.querySelector(".sky-time"); if (!time || !frames.length) return;
    var mins = Math.max(0, Math.round((Date.now() - frames[frame]) / 60000)), newest = Math.round((Date.now() - frames[frames.length - 1]) / 60000);
    /** @type {HTMLElement} */ (time.firstChild).textContent = "Radar at " + SkySheet.clock(frames[frame], true);
    /** @type {HTMLElement} */ (time.lastChild).textContent = "Seen " + mins + " min ago"; time.classList.toggle("old", newest > 20);
    var slide = /** @type {HTMLInputElement | null} */ (/** @type {HTMLElement} */ (panel).querySelector(".sky-roll input")); if (slide) { slide.value = String(frame); slide.setAttribute("aria-valuetext", SkySheet.clock(frames[frame], true)); }
  }
  function playIcon() { var b = panel && panel.querySelector(".sky-play"); if (!b) return; b.setAttribute("aria-label", playing ? "Pause" : "Play the last hour"); b.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="' + (playing ? "M3 2h3.5v12H3zM9.5 2H13v12H9.5z" : "M4 2l10 6-10 6z") + '"/></svg>'; }
  /** @param {number} i */
  function go(i) { frame = i; if (host) host.radar(frames, i); radarTime(); }
  function start() { playing = window.setInterval(function () { if (panel && panel.isConnected) go((frame + 1) % frames.length); else stop(); }, 450); if (frame === frames.length - 1) go(0); playIcon(); }
  function stop() { clearInterval(playing); playing = 0; playIcon(); }

  // ---- The panel
  /** @param {string} tab */
  function choose(tab) {
    state.tab = tab; if (!panel || !host) return;
    panel.querySelectorAll(".sky-tabs [role=tab]").forEach(function (b) { b.setAttribute("aria-selected", String(b.getAttribute("data-tab") === tab)); });
    if (tab === "views") { stop(); frames = []; host.radar(null, 0); views(); } else { now = null; host.cloud(null); rungs(); host.peaks(); radar(); }
  }
  function open() {
    if (!host) return; state.on = true; var into = host.into;
    /** @param {string} tab @param {string} word */
    function button(tab, word) { return h("button", { type: "button", role: "tab", "data-tab": tab, onclick: function () { choose(tab); } }, word); }
    panel = h("section", { class: "sky-panel", "aria-label": "Weather" }, h("div", { class: "sky-tabs" }, h("div", { role: "tablist" }, button("views", "Views"), button("radar", "Radar")), h("button", { type: "button", class: "sky-close", "aria-label": "Close the weather", onclick: close }, App.icon("close"))), h("div", { class: "sky-body" }));
    ladder = h("div", { class: "sky-ladder", role: "group", "aria-label": "Cloud by height" });
    into.append(ladder, panel); into.classList.add("sky-on"); host.dim(true); choose(state.tab); press();
    var tall = into.style; new ResizeObserver(function () { if (panel) tall.setProperty("--sky-h", panel.offsetHeight + 10 + "px"); }).observe(panel); // the ladder and the credits sit on top of the panel, whatever its height
    if (!into.dataset.skyFit) { into.dataset.skyFit = "1"; host.fit(); } // once per map: slide the peaks clear of the panel
    clearInterval(clockId); clockId = window.setInterval(function () { // keeps it live: new radar every 5 minutes, a new run when there is one
      if (!panel || !panel.isConnected) { clearInterval(clockId); return; } if (document.hidden) return;
      if (state.tab === "radar" && !playing) { radarTime(); if (!frames.length || Date.now() - frames[frames.length - 1] > SkyRadar.STEP * 2) radar(); } else if (state.tab === "views" && now && (now.hour !== hourNow() || !SkyModel.fresh(now.hour))) views();
    }, 60000);
  }
  function close() {
    state.on = false; stop(); ask++; clearTimeout(wait); clearInterval(clockId); now = null; frames = [];
    if (host) { host.into.classList.remove("sky-on"); host.cloud(null); host.radar(null, 0); host.dim(false); host.peaks(); }
    if (panel) panel.remove(); if (ladder) ladder.remove(); panel = ladder = null; press();
  }
  function press() { document.querySelectorAll(".sky-open").forEach(function (b) { b.setAttribute("aria-pressed", String(state.on)); }); }
  /** The button that opens and closes it. */
  function button() { var b = h("button", { type: "button", class: "m3-switch sky-open", "aria-label": "Weather", "aria-pressed": String(state.on), onclick: function () { if (state.on) close(); else open(); } }); b.innerHTML = CLOUDY; return b; }
  /** A map that is ready to draw; opens the panel again if it was open on the other map. @param {SkyHost} to */
  function attach(to) { stop(); ask++; host = to; now = null; frames = []; panel = ladder = null; if (state.on) open(); }
  return { button: button, attach: attach, mark: mark, tap: tap, state: state };
})();
