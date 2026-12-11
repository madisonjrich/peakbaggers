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
   * used = super powers used on this hike; boost = steps per tap until boostEnd (ms); cheat = a cheat code moved you.
   * @typedef {{ route: string, steps: number, tapMs: number, last: number, id?: string, used?: string[], boost?: number, boostEnd?: number, cheat?: boolean }} Game */
  /** @typedef {NonNullable<ReturnType<typeof HikeSim.route>>} Route */
  /** party = when the last summit was reached (performance.now() ms), 0 = none. @typedef {{ game: Game, r: Route, scene: HTMLCanvasElement, steps: HTMLElement, time: HTMLElement, party: number, powers?: HTMLElement }} Parts */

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
    if (args[0] === "gear") return HikeGear.view();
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
      h("div", { class: "hike-start" }, h("p", null, "Pick a hike to begin."), // owner, Dec 11 2026: under the tagline
        h("a", { class: "hike-gear-btn", href: "#hike/gear" }, "Your hiker")), // head, pack, powers, cheat codes (js/hikegear.js)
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
    var powers = h("div", { class: "hike-powers" });
    parts.powers = powers;
    var body = h("main", { class: "screen hike" }, h("div", { class: "hike-count" }, h("p", null, steps, h("small", null, "steps")), time), pad, powers);
    return { top: withX(App.top(r.name, "", true), true), body: body, after: function () { draw(parts); window.addEventListener("resize", function () { draw(parts); }, { once: true }); } };
  }

  /** @param {Parts} p */
  function draw(p) {
    var a = HikeSim.at(p.r, p.game.steps), up = a.leg === "up";
    p.steps.textContent = n(p.game.steps);
    p.time.textContent = up ? HikeSim.dur(a.toSummit) + " to the top" : HikeSim.dur(a.toCar) + " to the car";
    HikeDraw.scene(p.scene, p.r, p.game.steps, p.party ? (performance.now() - p.party) / 1000 : -1);
    drawPowers(p);
  }

  // Super power buttons under the scene (each once per hike), and a Helicopter button while that cheat is on.
  /** @param {Parts} p */
  function drawPowers(p) {
    var game = p.game;
    if (!p.powers) return;
    var box = p.powers;
    var used = game.used || [], now = Date.now(), live = game.boostEnd && game.boostEnd > now;
    var want = HikeGear.POWERS.filter(function (k) { return HikeGear.unlocked(k) && used.indexOf(k.id) < 0; }).map(function (k) { return k.id; }).join(",") +
      (HikeGear.on("HELICOPTER") ? ",heli" : "") + (live ? ",live" : "");
    if (box.dataset.want === want) return; // nothing changed: leave the buttons alone
    box.dataset.want = want;
    U.clear(box);
    if (live) box.appendChild(h("p", { class: "hike-boost" }, game.boost + " steps per tap"));
    HikeGear.POWERS.forEach(function (k) {
      if (!HikeGear.unlocked(k) || used.indexOf(k.id) >= 0 || live) return;
      box.appendChild(h("button", { type: "button", class: "hike-power", onclick: function () { power(p, k); } }, k.name));
    });
    if (HikeGear.on("HELICOPTER")) box.appendChild(h("button", { type: "button", class: "hike-power cheat", onclick: function () { heli(p); } }, "Helicopter"));
  }
  /** @param {Parts} p @param {typeof HikeGear.POWERS[number]} k */
  function power(p, k) {
    var game = p.game;
    game.used = (game.used || []).concat([k.id]);
    if (k.jump) move(p, k.jump);
    else { game.boost = k.mult; game.boostEnd = Date.now() + k.secs * 1000; setTimeout(function () { if (p.scene.isConnected) draw(p); }, k.secs * 1000 + 50); }
    save(game); draw(p);
  }
  // HELICOPTER cheat: straight to the next summit (or the car after the last one). The hike won't count.
  /** @param {Parts} p */
  function heli(p) {
    /** @param {{ mi: number }} x */
    function at(x) { return Math.ceil(p.r.steps * x.mi / p.r.miles - 1e-9); }
    var next = p.r.peaks.map(at).filter(function (k) { return k > p.game.steps; }).sort(function (a, b) { return a - b; })[0];
    p.game.cheat = true;
    move(p, (next || p.r.steps) - p.game.steps);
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
    var now = Date.now();
    if (game.last && now - game.last < IDLE_MS) game.tapMs += now - game.last; // only time spent tapping counts
    game.last = now;
    HikeGear.addStep(); // lifetime taps (unlocks), one per real tap
    var boost = game.boostEnd && game.boostEnd > now ? game.boost || 1 : 1, cheat = HikeGear.cheatMult();
    if (cheat > 1) game.cheat = true; // MOOSEJUICE
    move(p, boost * cheat);
  }
  // Move k steps along (a tap, a power or a cheat), with the summit party and the finish.
  /** @param {Parts} p @param {number} k */
  function move(p, k) {
    var game = p.game, r = p.r, from = game.steps, before = HikeSim.at(r, from).bagged;
    game.steps = Math.min(r.steps, from + k);
    save(game);
    var party = HikeSim.at(r, game.steps).bagged > before || (HikeGear.on("PARTYTIME") && Math.floor(game.steps / 500) > Math.floor(from / 500));
    if (party) celebrate(p); else draw(p);
    if (game.steps >= r.steps) finish(game, r);
  }

  /** @param {Game} game @param {Route} r */
  function finish(game, r) {
    if (game.cheat) { // a cheat code moved you: no finish saved, so no badge and no bonus-list ticks (Claude's call)
      save(null);
      var shut = App.sheet("Back at the car (sort of)", h("div", null,
        h("p", null, r.name + ", with a little help from cheat codes. This one doesn't count: no badge, no ticks. Turn the cheats off on Your hiker for a hike that counts."),
        h("a", { class: "btn wide", href: "#hike/pick", onclick: function () { shut(); } }, "Pick another hike")));
      return;
    }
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
