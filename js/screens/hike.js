// @ts-check
// HIKING SIMULATOR (#hike), from the + menu (owner, Dec 11 2026): a mini game where every tap is one step, on one of
// the crew's 19 routes at its real length. Shows steps, time on the trail, time left to the summit, then time left
// back to the car. The hike in progress is kept on this phone (localStorage) so closing the app doesn't lose it.
// Finishing saves a row on the sheet's SimHikes tab (Data.send "saveSimHike"), which gives that person the
// "Sore Thumbs" badge on their Badges page, seen by the whole crew (owner, Dec 11 2026).
// Look (owner, Dec 11 2026): extremely minimal, black and white only. Numbers: js/hikesim.js; drawings: js/hikedraw.js.
var Hike = (function () {
  "use strict";
  var h = U.h, KEY = "pb-hike", IDLE_MS = 10000;
  /** The hike in progress. tapMs = time spent tapping (gaps over IDLE_MS don't count); last = time of the last tap.
   * @typedef {{ route: string, steps: number, tapMs: number, last: number, id?: string }} Game */
  /** @typedef {NonNullable<ReturnType<typeof HikeSim.route>>} Route */
  /** @typedef {{ game: Game, r: Route, scene: HTMLCanvasElement, strip: HTMLCanvasElement, count: HTMLElement, stats: HTMLElement, height: HTMLElement, hint: HTMLElement }} Parts */

  /** @returns {Game | null} */
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  /** @param {Game | null} g */
  function save(g) { try { if (g) localStorage.setItem(KEY, JSON.stringify(g)); else localStorage.removeItem(KEY); } catch (e) { /* private mode: still playable */ } }
  /** @param {number} x */
  function n(x) { return Math.round(x).toLocaleString("en-US"); }

  // The badge, for anyone: earned once they have a finished simulator hike on the sheet.
  /** @param {Id} personId @returns {Badge} */
  function badge(personId) {
    var k = (Data.state.simhikes || []).filter(function (x) { return x.person === personId; }).length;
    return { id: "sim", name: "Sore Thumbs", got: k > 0, have: Math.min(k, 1), need: 1, hint: "Finish a Hiking Simulator hike" };
  }

  /** @param {string[]} args @returns {View} */
  function view(args) {
    var game = load(), r = game && HikeSim.route(game.route);
    if (args[0] === "pick" || !game || !r) return picker(game && r ? { game: game, r: r } : null);
    return play(game, r);
  }

  // Pick a hike: the crew's routes, fewest taps first.
  /** @param {{ game: Game, r: Route } | null} current @returns {View} */
  function picker(current) {
    var list = HikeSim.routes().map(function (g) { return HikeSim.route(g.id); }).filter(isRoute)
      .sort(function (a, b) { return a.steps - b.steps; });
    var body = h("main", { class: "screen hike-pick" },
      current ? h("a", { class: "hike-resume", href: "#hike" }, "Keep going: " + current.r.name + ", step " + n(current.game.steps)) : null,
      h("ul", { class: "hike-routes" }, list.map(function (r) {
        return h("li", null, h("button", { type: "button", class: "hike-route", onclick: function () { start(r.id, current); } },
          h("b", null, r.name), h("span", { class: "hike-taps" }, n(r.steps)),
          h("span", null, r.miles + " mi · " + n(r.gain) + " ft up")));
      })));
    return { top: App.top("Hiking Simulator", "", true), body: body };
  }
  /** @param {Route | null} r @returns {r is Route} */
  function isRoute(r) { return !!r; }

  /** @param {string} routeId @param {{ game: Game, r: Route } | null} current */
  function start(routeId, current) {
    function go() {
      save({ route: routeId, steps: 0, tapMs: 0, last: 0, id: U.newId() });
      if (location.hash === "#hike") App.route(); else location.hash = "#hike"; // same address: no hashchange, so redraw
    }
    if (!current || !current.game.steps) return go();
    var close = App.sheet("Start over?", h("div", null,
      h("p", null, "You're " + n(current.game.steps) + " steps into " + current.r.name + "."),
      h("button", { type: "button", class: "btn wide", onclick: function () { close(); go(); } }, "Start the new hike"),
      h("button", { type: "button", class: "btn wide light mt", onclick: function () { close(); } }, "Keep my hike")));
  }

  /** @param {Game} game @param {Route} r @returns {View} */
  function play(game, r) {
    var scene = h("canvas", { class: "hike-scene", "aria-hidden": "true" }), strip = h("canvas", { class: "hike-strip", "aria-hidden": "true" });
    var count = h("p", { class: "hike-count" }), stats = h("dl", { class: "hike-stats" });
    var height = h("p", { class: "hike-height" }), hint = h("p", { class: "hike-hint" }, "Tap to take a step");
    var pad = h("button", { type: "button", class: "hike-pad no-swipe", "aria-label": "Take a step" }, scene, height, hint);
    /** @type {Parts} */ var parts = { game: game, r: r, scene: scene, strip: strip, count: count, stats: stats, height: height, hint: hint };
    pad.addEventListener("pointerdown", function (e) { e.preventDefault(); step(parts); });
    pad.addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); step(parts); } });
    var body = h("main", { class: "screen hike" }, count, stats, strip, pad,
      h("a", { class: "hike-other", href: "#hike/pick" }, "Pick another hike"),
      h("p", { class: "fine" }, n(HikeSim.STEPS_PER_MILE) + " steps a mile; " + Math.round(HikeSim.HOURS_PER_MILE * 60) + " min a mile plus " +
        Math.round(HikeSim.HOURS_PER_1000FT * 60) + " min per 1,000 ft up (fitted to adirondack.net's hike times). Trailhead and summit heights are " +
        "real (USGS); the shape between is a sketch that climbs the route's " + n(r.gain) + " ft."));
    return { top: App.top(r.name, "", true), body: body, after: function () { draw(parts); window.addEventListener("resize", function () { draw(parts); }, { once: true }); } };
  }

  /** @param {Parts} p */
  function draw(p) {
    var a = HikeSim.at(p.r, p.game.steps), up = a.leg === "up";
    U.clear(p.count); U.clear(p.stats);
    p.count.appendChild(h("b", null, n(p.game.steps)));
    p.count.appendChild(document.createTextNode(" of " + n(up ? p.r.summitStep : p.r.steps) + " steps" + (up ? " to the summit" : " back to the car")));
    [["On the trail", HikeSim.dur(a.hours)],
     up ? ["To the summit", HikeSim.dur(a.toSummit)] : ["To the car", HikeSim.dur(a.toCar)],
     ["Your thumbs", HikeSim.dur(p.game.tapMs / 3600000)]
    ].forEach(function (s) { p.stats.appendChild(h("div", null, h("dt", null, s[0]), h("dd", null, s[1]))); });
    p.height.textContent = n(a.ft) + " ft · " + (a.grade >= 0 ? "+" : "−") + Math.abs(Math.round(a.grade)) + "% · heights ×" + HikeDraw.VERT;
    HikeDraw.scene(p.scene, p.r, p.game.steps); HikeDraw.strip(p.strip, p.r, p.game.steps);
    p.hint.classList.toggle("gone", p.game.steps > 0);
  }

  /** @param {Parts} p */
  function step(p) {
    var game = p.game, r = p.r;
    if (game.steps >= r.steps) return;
    var now = Date.now(), before = HikeSim.at(r, game.steps);
    if (game.last && now - game.last < IDLE_MS) game.tapMs += now - game.last; // only time spent tapping counts
    game.last = now; game.steps++;
    save(game);
    var after = HikeSim.at(r, game.steps);
    if (after.bagged > before.bagged) {
      var pk = r.peaks[after.bagged - 1];
      App.toast(pk.name + ", " + n(pk.ft) + " ft." + (after.bagged === r.peaks.length ? " Now walk back: " + n(r.steps - r.summitStep) + " steps." : ""), 5000);
    }
    draw(p);
    if (after.leg === "done") finish(game, r);
  }

  /** @param {Game} game @param {Route} r */
  function finish(game, r) {
    var first = !badge(Data.state.me).got;
    Data.send("saveSimHike", { hike: { id: game.id || U.newId(), route: r.id, steps: r.steps, date: U.today() } });
    save(null);
    var close = App.sheet("Back at the car", h("div", null,
      h("p", null, r.name + ": " + n(r.steps) + " steps, " + HikeSim.dur(HikeSim.at(r, r.steps).hours) + " on the trail, " +
        HikeSim.dur(game.tapMs / 3600000) + " of tapping."),
      first ? h("p", null, "New badge: Sore Thumbs.") : null,
      h("a", { class: "btn wide", href: "#hike/pick", onclick: function () { close(); } }, "Pick another hike")));
  }

  return { view: view, badge: badge };
})();
