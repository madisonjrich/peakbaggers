// HIKING SIMULATOR (#hike), from the + menu (owner, Dec 11 2026): a mini game where every tap is one step, on one of
// the crew's 19 routes at its real length. Shows steps, time on the trail, time left to the summit, then time left
// back to the car. Progress is kept on this phone (localStorage) so closing the app doesn't lose it. Finishing earns
// the "Sore Thumbs" badge (owner, Dec 11 2026), also kept on this phone only. Numbers: js/hikesim.js; drawings: js/hikedraw.js.
var Hike = (function () {
  "use strict";
  var h = U.h, KEY = "pb-hike", DONE = "pb-hike-done", IDLE_MS = 10000;

  function read(k, empty) { try { return JSON.parse(localStorage.getItem(k) || "") || empty; } catch (e) { return empty; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: the game still works, just isn't kept */ } }
  function n(x) { return Math.round(x).toLocaleString("en-US"); }

  // Finished hikes, per signed-in person (this phone only). Used by the Badges tab.
  function finished(personId) { return (read(DONE, {})[personId] || []); }
  function badge(personId) {
    var k = finished(personId).length;
    return { id: "sim", name: "Sore Thumbs", got: k > 0, have: Math.min(k, 1), need: 1, hint: "Finish a Hiking Simulator hike" };
  }

  function view(args) {
    var game = read(KEY, null), r = game && HikeSim.route(game.route);
    if (args[0] === "pick" || !r) return picker(game && r ? game : null);
    return play(game, r);
  }

  // Pick a hike: the crew's routes, shortest first, with what each one costs in taps.
  function picker(current) {
    var list = HikeSim.routes().slice().sort(function (a, b) { return (a.miles || 0) - (b.miles || 0); });
    var body = h("main", { class: "screen hike-pick" },
      current ? h("a", { class: "btn wide", href: "#hike" }, "Keep going: " + HikeSim.route(current.route).name) : null,
      h("ul", { class: "hike-routes" }, list.map(function (g) {
        var r = HikeSim.route(g.id);
        return h("li", null, h("button", { type: "button", class: "hike-route", onclick: function () { start(g.id, current); } },
          h("b", null, r.name),
          h("span", null, r.miles + " mi · " + n(r.gain) + " ft up · from " + r.trailhead),
          h("span", { class: "hike-taps" }, n(r.steps) + " taps")));
      })));
    return { top: App.top("Hiking Simulator", "", true), body: body };
  }

  function start(routeId, current) {
    function go() { write(KEY, { route: routeId, steps: 0, tapMs: 0, last: 0 }); location.hash = "#hike"; App.route(); }
    if (!current || !current.steps) return go();
    var close = App.sheet("Start over?", h("div", null,
      h("p", null, "You're " + n(current.steps) + " steps into " + HikeSim.route(current.route).name + ". A new hike starts from the car."),
      h("button", { type: "button", class: "btn wide", onclick: function () { close(); go(); } }, "Start the new hike"),
      h("button", { type: "button", class: "btn wide light mt", onclick: function () { close(); } }, "Keep my hike")));
  }

  function play(game, r) {
    var scene = h("canvas", { class: "hike-scene", "aria-hidden": "true" }), strip = h("canvas", { class: "hike-strip", "aria-hidden": "true" });
    var stats = h("dl", { class: "hike-stats", "aria-live": "off" }), hint = h("p", { class: "hike-hint" }, "Tap to take a step");
    var height = h("p", { class: "hike-height" }), count = h("p", { class: "hike-count" });
    var pad = h("button", { type: "button", class: "hike-pad no-swipe", "aria-label": "Take a step" }, scene, height, hint);
    var body = h("main", { class: "screen hike" }, count, stats, strip, pad,
      h("a", { class: "btn wide light", href: "#hike/pick" }, "Pick another hike"),
      h("p", { class: "fine" }, HikeSim.STEPS_PER_MILE.toLocaleString("en-US") + " steps a mile. Time: " + Math.round(HikeSim.HOURS_PER_MILE * 60) +
        " min a mile plus " + Math.round(HikeSim.HOURS_PER_1000FT * 60) + " min per 1,000 ft up (fitted to adirondack.net's hike times). " +
        "Trailhead and summit heights are real (USGS); the shape between them is a sketch that climbs the route's listed " + n(r.gain) + " ft."));

    function draw() {
      var a = HikeSim.at(r, game.steps), up = a.leg === "up";
      U.clear(count); U.clear(stats);
      count.appendChild(h("b", null, n(game.steps)));
      count.appendChild(document.createTextNode(" of " + n(up ? r.summitStep : r.steps) + " steps" + (up ? " to the summit" : " back to the car")));
      [["On the trail", HikeSim.dur(a.hours)],
       up ? ["To the summit", HikeSim.dur(a.toSummit)] : ["To the car", HikeSim.dur(a.toCar)],
       ["Your thumbs", HikeSim.dur(game.tapMs / 3600000)]
      ].forEach(function (s) { stats.appendChild(h("div", null, h("dt", null, s[0]), h("dd", null, s[1]))); });
      height.textContent = n(a.ft) + " ft · " + (a.grade >= 0 ? "+" : "−") + Math.abs(Math.round(a.grade)) + "% grade";
      HikeDraw.scene(scene, r, game.steps); HikeDraw.strip(strip, r, game.steps);
      hint.classList.toggle("gone", game.steps > 0);
    }

    function step() {
      if (game.steps >= r.steps) return;
      var now = Date.now(), before = HikeSim.at(r, game.steps);
      if (game.last && now - game.last < IDLE_MS) game.tapMs += now - game.last; // only time spent tapping counts
      game.last = now; game.steps++;
      write(KEY, game);
      var after = HikeSim.at(r, game.steps);
      if (after.bagged > before.bagged) {
        var pk = r.peaks[after.bagged - 1];
        App.toast(pk.name + ", " + n(pk.ft) + " ft." + (after.bagged === r.peaks.length ? " Now walk back: " + n(r.steps - r.summitStep) + " steps." : ""), 5000);
      }
      if (after.leg === "done") finish();
      draw();
    }

    function finish() {
      var all = read(DONE, {}), me = Data.state.me || "me";
      (all[me] = all[me] || []).push({ route: r.id, steps: r.steps, day: U.today() });
      write(DONE, all);
      var close = App.sheet("Back at the car", h("div", null,
        h("p", null, r.name + ": " + n(r.steps) + " steps, " + HikeSim.dur(HikeSim.at(r, r.steps).hours) + " on the trail, " +
          HikeSim.dur(game.tapMs / 3600000) + " of tapping."),
        finished(me).length === 1 ? h("p", null, "New badge: Sore Thumbs.") : null,
        h("a", { class: "btn wide", href: "#hike/pick", onclick: function () { close(); } }, "Pick another hike")));
      write(KEY, null);
    }

    pad.addEventListener("pointerdown", function (e) { e.preventDefault(); step(); });
    pad.addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); step(); } });
    return { top: App.top(r.name, "Hiking Simulator", true), body: body, after: function () { draw(); window.addEventListener("resize", draw, { once: true }); } };
  }

  return { view: view, badge: badge };
})();
