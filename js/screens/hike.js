// @ts-check
// HIKING SIMULATOR (#hike), from the + menu (owner, Dec 11 2026): a mini game where every tap is one step, on one of
// the crew's 19 routes at its real length. Shows steps, time on the trail, time left to the summit, then time left
// back to the car. The hike in progress is kept on this phone (localStorage) so closing the app doesn't lose it.
// Finishing saves a row on the sheet's SimHikes tab (Data.send "saveSimHike"), which gives that person the
// "Sore Thumbs" badge on their Badges page, seen by the whole crew (owner, Dec 11 2026).
// Look (owner, Dec 11 2026): white page, black line, black hiker ("think Line Rider"), no extra text: only the steps
// taken and the time to the top (then to the car). No bottom row on the game; swipe back to the list of hikes.
// An X top right closes the simulator back to the Crew page; the hike in progress is kept (owner, Dec 11 2026).
// Numbers: js/hikesim.js; drawing: js/hikedraw.js.
var Hike = (function () {
  "use strict";
  var h = U.h, KEY = "pb-hike", IDLE_MS = 10000;
  // Under the title on the list of hikes (owner, Dec 11 2026: option 4 of Claude's drafts of the owner's own line).
  var TAGLINE = "Hiking, but with your thumbs. Real routes, real waypoints, real summit-level determination.";
  /** The hike in progress. tapMs = time spent tapping (gaps over IDLE_MS don't count); last = time of the last tap.
   * @typedef {{ route: string, steps: number, tapMs: number, last: number, id?: string }} Game */
  /** @typedef {NonNullable<ReturnType<typeof HikeSim.route>>} Route */
  /** party = when the last summit was reached (performance.now() ms), 0 = none. @typedef {{ game: Game, r: Route, scene: HTMLCanvasElement, steps: HTMLElement, time: HTMLElement, party: number }} Parts */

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

  // Pick a hike: the crew's routes, fewest taps first; the one in progress on top with its progress bar.
  /** @param {{ game: Game, r: Route } | null} current @returns {View} */
  function picker(current) {
    var list = HikeSim.routes().map(function (g) { return HikeSim.route(g.id); }).filter(isRoute)
      .sort(function (a, b) { return going(b) - going(a) || a.steps - b.steps; }); // the hike in progress on top, then fewest taps
    /** @param {Route} r */
    function going(r) { return current && current.r.id === r.id ? 1 : 0; }
    // Routes you've finished show the Sore Thumbs badge (owner, Dec 11 2026: "If you complete a hike add the badge to
    // the simulator hike list"), from your own finishes on the SimHikes tab.
    /** @type {Record<string, boolean>} */ var done = {};
    (Data.state.simhikes || []).forEach(function (x) { if (x.person === Data.state.me) done[x.route] = true; });
    /** @param {Route} r */
    function patch(r) {
      if (!done[r.id]) return null;
      var p = Badges.patch(badge(Data.state.me)); p.setAttribute("width", "40"); p.setAttribute("height", "40");
      return h("span", { class: "hike-badge", title: "Sore Thumbs" }, p);
    }
    var body = h("main", { class: "screen hike-pick" },
      h("p", { class: "hike-start" }, "Pick a hike to begin."), // owner, Dec 11 2026: under the tagline
      h("ul", { class: "hike-routes" }, list.map(function (r) {
        var mine = current && current.r.id === r.id ? current.game : null; // the hike in progress: its progress, tap to keep going
        return h("li", null, h("button", { type: "button", class: "hike-route" + (mine ? " going" : "") + (done[r.id] ? " done" : ""),
          "aria-label": done[r.id] ? r.name + ", finished" : undefined,
          onclick: function () { if (mine) location.hash = "#hike"; else start(r.id, current); } },
          h("b", null, r.name), patch(r), h("span", { class: "hike-taps" }, (mine ? n(mine.steps) + " / " + n(r.steps) : n(r.steps)) + " steps"),
          h("span", null, r.miles + " mi · " + n(r.gain) + " ft up"),
          mine ? h("span", { class: "hike-bar", role: "progressbar", "aria-valuenow": String(Math.round(mine.steps / r.steps * 100)), "aria-valuemin": "0", "aria-valuemax": "100" },
            h("i", { style: "width:" + (mine.steps / r.steps * 100).toFixed(2) + "%" })) : null));
      })));
    return { top: withX(App.top("Hiking Simulator", TAGLINE, true)), body: body };
  }
  // X on the list closes the Simulator (to Crew); X on a hike goes back to the hike list, hike kept (owner, Dec 11 2026).
  /** @param {HTMLElement} top @param {boolean} [inHike] @returns {HTMLElement} */
  function withX(top, inHike) {
    top.appendChild(h("a", { class: "hike-x", href: inHike ? "#hike/pick" : "#crew", "aria-label": inHike ? "Back to the hike list" : "Close the Hiking Simulator" }, App.icon("close")));
    return top;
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
    var scene = h("canvas", { class: "hike-scene", "aria-hidden": "true" });
    var steps = h("b", null), time = h("p", { class: "hike-time" });
    var pad = h("button", { type: "button", class: "hike-pad no-swipe", "aria-label": "Take a step" }, scene);
    /** @type {Parts} */ var parts = { game: game, r: r, scene: scene, steps: steps, time: time, party: 0 };
    pad.addEventListener("pointerdown", function (e) { e.preventDefault(); step(parts); });
    pad.addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); step(parts); } });
    var body = h("main", { class: "screen hike" }, h("div", { class: "hike-count" }, h("p", null, steps, h("small", null, "steps")), time), pad);
    return { top: withX(App.top(r.name, "", true), true), body: body, after: function () { draw(parts); window.addEventListener("resize", function () { draw(parts); }, { once: true }); } };
  }

  /** @param {Parts} p */
  function draw(p) {
    var a = HikeSim.at(p.r, p.game.steps), up = a.leg === "up";
    p.steps.textContent = n(p.game.steps);
    p.time.textContent = up ? HikeSim.dur(a.toSummit) + " to the top" : HikeSim.dur(a.toCar) + " to the car";
    HikeDraw.scene(p.scene, p.r, p.game.steps, p.party ? (performance.now() - p.party) / 1000 : -1);
  }

  // Summit party (owner, Dec 11 2026: "fun animation upon reaching top"): redraw every frame while it plays.
  /** @param {Parts} p */
  function celebrate(p) {
    p.party = performance.now();
    (function frame() {
      if (!p.scene.isConnected) return; // left the screen
      draw(p);
      if (performance.now() - p.party < HikeArt.PARTY_S * 1000) requestAnimationFrame(frame); else { p.party = 0; draw(p); }
    })();
  }

  /** @param {Parts} p */
  function step(p) {
    var game = p.game, r = p.r;
    if (game.steps >= r.steps) return;
    var now = Date.now(), before = HikeSim.at(r, game.steps).bagged;
    if (game.last && now - game.last < IDLE_MS) game.tapMs += now - game.last; // only time spent tapping counts
    game.last = now; game.steps++;
    save(game);
    if (HikeSim.at(r, game.steps).bagged > before) celebrate(p); else draw(p);
    if (game.steps >= r.steps) finish(game, r);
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
