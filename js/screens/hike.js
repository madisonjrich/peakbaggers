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
/** The hike in progress. tapMs = time spent tapping (gaps over IDLE_MS don't count); last = time of the last tap.
 * boost = steps per tap until boostEnd (ms), from cheat code boostId; wait = when each cheat code can be used again
 * (ms); cheat = the Helicopter moved you (no badge); taps = taps so far (the legs swap every tap); popped = the
 * balloon pack's balloons are popped on this hike.
 * @typedef {{ route: string, steps: number, tapMs: number, last: number, id?: string, boost?: number, boostEnd?: number, boostId?: string, wait?: Record<string, number>, cheat?: boolean, foot?: "L" | "R", popped?: boolean, taps?: number }} Game */
/** @typedef {NonNullable<ReturnType<typeof HikeSim.route>>} SimRoute */
/** party = when the last summit was reached (performance.now() ms), 0 = none; carry = being carried (Moose friend,
 * Friendly stranger, Helicopter): by what, by which power, how far through (0..1); float = when the balloon float
 * began (performance.now() ms), 0 = none; hop = when the last bunny hop began; said = the cheat code last tapped,
 * whose explanation shows under the buttons while it's on. meet = a hiker or bear stopping you (js/hikemeet.js): which,
 * what you chose, when it began; met = who you've already met; gone = bears that gave you a ride. All kept on screen only.
 * @typedef {{ game: Game, r: SimRoute, scene: HTMLCanvasElement, steps: HTMLElement, time: HTMLElement, party: number, carry?: { kind: string, id: string, frac: number }, float?: number, hop?: number, said?: string, powers?: HTMLElement, what?: HTMLElement, feet?: HTMLElement, meet?: { kind: string, i: number, choice: string, t0: number }, met?: Record<string, boolean>, gone?: number[] }} Parts */
var Hike = (function () {
  "use strict";
  var h = U.h, KEY = "pb-hike", IDLE_MS = 10000;
  // Under the title on the list of hikes (owner, Dec 11 2026: option 4 of Claude's drafts of the owner's own line).
  var TAGLINE = "Hiking, but with your thumbs. Real routes, real waypoints, real summit-level determination.";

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
  /** @param {{ game: Game, r: SimRoute } | null} current @returns {View} */
  function picker(current) {
    var list = HikeSim.routes().map(function (g) { return HikeSim.route(g.id); }).filter(isRoute)
      .sort(function (a, b) { return going(b) - going(a) || a.steps - b.steps; }); // the hike in progress on top, then fewest taps
    /** @param {SimRoute} r */
    function going(r) { return current && current.r.id === r.id ? 1 : 0; }
    // Routes you've finished show the Sore Thumbs badge (owner, Dec 11 2026: "If you complete a hike add the badge to
    // the simulator hike list"), from your own finishes on the SimHikes tab.
    /** @type {Record<string, boolean>} */ var done = {};
    (Data.state.simhikes || []).forEach(function (x) { if (x.person === Data.state.me) done[x.route] = true; });
    /** @param {SimRoute} r */
    function patch(r) {
      if (!done[r.id]) return null;
      var p = Badges.patch(badge(Data.state.me)); p.setAttribute("width", "40"); p.setAttribute("height", "40");
      return h("span", { class: "hike-badge", title: "Sore Thumbs" }, p);
    }
    var body = h("main", { class: "screen hike-pick" },
      h("div", { class: "hike-start" }, h("p", null, "Pick a hike to begin."), // owner, Dec 11 2026: under the tagline
        h("a", { class: "hike-gear-btn", href: "#hike/gear" }, "Customize")), // hiker, pack, accessories, cheat codes (js/hikegear.js; owner, Dec 12 2026)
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
  /** @param {SimRoute | null} r @returns {r is SimRoute} */
  function isRoute(r) { return !!r; }

  /** @param {string} routeId @param {{ game: Game, r: SimRoute } | null} current */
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

  /** @param {Game} game @param {SimRoute} r @returns {View} */
  function play(game, r) {
    var scene = h("canvas", { class: "hike-scene", "aria-hidden": "true" });
    var steps = h("b", null), time = h("p", { class: "hike-time" });
    var pad = h("div", { class: "hike-pad" }, scene);
    /** @type {Parts} */ var parts = { game: game, r: r, scene: scene, steps: steps, time: time, party: 0 };
    // Left and right step buttons (owner, Dec 12 2026). Feet take turns, like real walking: the same foot twice in a
    // row doesn't move you (Claude's call), and the foot to tap next is the filled one.
    /** @param {"L" | "R"} f @param {string} label */
    function foot(f, label) {
      // shaped like a bare footprint (owner, Dec 12 2026: "Make the step buttons look like feet"; boots tried and dropped, owner Dec 12 2026: "Change back to original step buttons"); the left one is the
      // right one mirrored. Fixed drawing, no typed values, so innerHTML is safe here.
      var b = h("button", { type: "button", class: "hike-foot no-swipe", "data-foot": f, "aria-label": label + " foot" });
      b.innerHTML = '<svg viewBox="0 0 60 100" aria-hidden="true"' + (f === "L" ? ' style="transform:scaleX(-1)"' : "") + '>' +
        '<path d="M31 97C17 97 13 84 15 70C17 57 11 47 13 37C15 27 25 23 34 24C45 25 49 35 47 46C45 57 44 64 46 74C48 88 44 97 31 97Z"/>' +
        '<ellipse cx="16" cy="17" rx="6" ry="7.5"/><ellipse cx="27" cy="11" rx="4.6" ry="5.6"/><ellipse cx="36" cy="10" rx="4" ry="5"/>' +
        '<ellipse cx="44" cy="14" rx="3.6" ry="4.4"/><ellipse cx="50" cy="21" rx="3.2" ry="3.8"/></svg>';
      b.addEventListener("pointerdown", function (e) { e.preventDefault(); tapFoot(parts, f); });
      b.addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); tapFoot(parts, f); } });
      return b;
    }
    // Bunny hop: one Hop button instead (owner, Dec 12 2026); CSS shows it while .hopping is on (js/hikepowers.js).
    var hopBtn = h("button", { type: "button", class: "hike-hop no-swipe" }, "Hop");
    hopBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); tapHop(parts); });
    hopBtn.addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); tapHop(parts); } });
    var feet = h("div", { class: "hike-feet" }, foot("L", "Left"), foot("R", "Right"), hopBtn);
    parts.feet = feet;
    var powers = h("div", { class: "hike-powers" });
    parts.powers = powers;
    var what = h("p", { class: "hike-what", "aria-live": "polite" }); // the explanation of the power just turned on
    parts.what = what;
    var body = h("main", { class: "screen hike" }, h("div", { class: "hike-count" }, h("p", null, steps, h("small", null, "steps")), time), pad, feet, powers, what);
    return { top: withX(App.top(r.name, "", true), true), body: body, after: function () {
      draw(parts); window.addEventListener("resize", function () { draw(parts); }, { once: true });
      var tick = setInterval(function () { if (!scene.isConnected) clearInterval(tick); else HikePowers.buttons(parts); }, 250); // the countdowns
      // Weather and winter snow keep moving between taps: redraw about 30 times a second while there's any.
      var odd = false;
      (function sky() {
        if (!scene.isConnected) return;
        odd = !odd;
        if (odd && !parts.carry && !parts.float && !parts.party) {
          var wx = HikeWeather.at(HikeSim.at(r, game.steps).mi * 5280, HikeGear.winter());
          if (wx.k || wx.bow || HikeGear.winter()) draw(parts);
        }
        requestAnimationFrame(sky);
      })();
    } };
  }

  /** @param {Parts} p */
  function draw(p) {
    var a = HikeSim.at(p.r, p.game.steps), up = a.leg === "up";
    p.steps.textContent = n(p.game.steps);
    p.time.textContent = up ? HikeSim.dur(a.toSummit) + " to the top" : HikeSim.dur(a.toCar) + " to the car";
    var now = performance.now(), big = p.game.boostId === "big" && HikePowers.live(p.game);
    HikeDraw.scene(p.scene, p.r, p.game.steps, p.party ? (now - p.party) / 1000 : -1,
      { big: big, carry: p.carry ? p.carry.kind : "", frac: p.carry ? p.carry.frac : 0, float: p.float ? (now - p.float) / 1000 : -1, popped: !!p.game.popped,
        pose: p.game.taps || 0, hop: p.hop ? (now - p.hop) / 1000 : -1, ms: now, meet: HikeMeet.now(p), gone: p.gone || [] });
    HikePowers.buttons(p);
  }

  // A tap on a foot button: a step only if it's the other foot from last time.
  /** @param {Parts} p @param {"L" | "R"} f */
  function tapFoot(p, f) {
    if (p.carry || p.float || p.meet) return; // you're being carried, up in the air, or someone stopped you
    if (HikeGear.look().pack === "balloon" && !p.game.popped) { HikePowers.floatAway(p); return; } // first step with the balloon pack
    if (p.game.foot === f) return; // same foot again: you're hopping, not walking
    p.game.foot = f;
    step(p);
  }
  // A tap on Hop (Bunny hop on): one springy hop, one step.
  /** @param {Parts} p */
  function tapHop(p) {
    if (p.carry || p.float || p.meet || !HikeGear.on("bunny")) return;
    HikePowers.hop(p);
    step(p);
  }
  // Summit party (owner, Dec 11 2026: "fun animation upon reaching top"): redraw every frame while it plays.
  /** @param {Parts} p @param {number} secs how long it plays (Party time's is longer) */
  function celebrate(p, secs) {
    p.party = performance.now();
    (function frame() {
      if (!p.scene.isConnected) return; // left the screen
      draw(p);
      if (performance.now() - p.party < secs * 1000) requestAnimationFrame(frame); else { p.party = 0; draw(p); }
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
    game.taps = (game.taps || 0) + 1;
    var boost = game.boostEnd && game.boostEnd > now ? game.boost || 1 : 1;
    move(p, boost);
  }
  // Move k steps along (a tap, a power or a cheat), with the summit party and the finish.
  /** @param {Parts} p @param {number} k */
  function move(p, k) {
    var game = p.game, r = p.r, from = game.steps, before = HikeSim.at(r, from).bagged;
    game.steps = Math.min(r.steps, from + k);
    save(game);
    var topped = HikeSim.at(r, game.steps).bagged > before, wild = HikeGear.on("party");
    if (topped && !game.cheat) HikeGear.addSummit(); // unlocks the Summit flag (not by Helicopter)
    if (topped) celebrate(p, wild ? HikeParty.S : HikeArt.PARTY_S); else draw(p);
    if (!topped) HikeMeet.check(p, from, game.steps); // a hiker coming down, or a bear by the trail
    if (game.steps >= r.steps && !p.carry) finish(game, r); // a ride ends with the finish itself (carry)
  }

  /** @param {Game} game @param {SimRoute} r */
  function finish(game, r) {
    if (game.cheat) { // the Helicopter moved you: no finish saved, so no badge and no bonus-list ticks (owner, Dec 12 2026)
      save(null);
      var shut = App.sheet("Back at the car (sort of)", h("div", null,
        h("p", null, r.name + ", with a little help from the Helicopter. This one doesn't count: no badge, no ticks. Leave it off for a hike that counts."),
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

  HikePowers.bind({ draw: draw, move: move, save: save, finish: finish });

  return { view: view, badge: badge };
})();
