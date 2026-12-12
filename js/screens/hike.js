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
   * used = super powers used on this hike; boost = steps per tap until boostEnd (ms); cheat = Stewart's sugar rush (id "moose") or Helicopter moved you.
   * @typedef {{ route: string, steps: number, tapMs: number, last: number, id?: string, used?: string[], boost?: number, boostEnd?: number, boostId?: string, cheat?: boolean, foot?: "L" | "R", popped?: boolean }} Game */
  /** @typedef {NonNullable<ReturnType<typeof HikeSim.route>>} Route */
  /** party = when the last summit was reached (performance.now() ms), 0 = none; carry = being carried (Moose friend,
   * Friendly stranger, Helicopter): by what, by which power, how far through (0..1); float = when the balloon float
   * began (performance.now() ms), 0 = none; said = the power last tapped, whose explanation shows under the buttons
   * while it's on. All kept on screen only.
   * @typedef {{ game: Game, r: Route, scene: HTMLCanvasElement, steps: HTMLElement, time: HTMLElement, party: number, carry?: { kind: string, id: string, frac: number }, float?: number, said?: string, powers?: HTMLElement, what?: HTMLElement, feet?: HTMLElement }} Parts */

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
        h("a", { class: "hike-gear-btn", href: "#hike/gear" }, "Your hiker")), // hiker, pack, accessories, super powers (js/hikegear.js)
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
    var pad = h("div", { class: "hike-pad" }, scene);
    /** @type {Parts} */ var parts = { game: game, r: r, scene: scene, steps: steps, time: time, party: 0 };
    // Left and right step buttons (owner, Dec 12 2026). Feet take turns, like real walking: the same foot twice in a
    // row doesn't move you (Claude's call), and the foot to tap next is the filled one.
    /** @param {"L" | "R"} f @param {string} label */
    function foot(f, label) {
      // shaped like a bare footprint (owner, Dec 12 2026: "Make the step buttons look like feet"); the left one is the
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
    var feet = h("div", { class: "hike-feet" }, foot("L", "Left"), foot("R", "Right"));
    parts.feet = feet;
    var powers = h("div", { class: "hike-powers" });
    parts.powers = powers;
    var what = h("p", { class: "hike-what", "aria-live": "polite" }); // the explanation of the power just turned on
    parts.what = what;
    var body = h("main", { class: "screen hike" }, h("div", { class: "hike-count" }, h("p", null, steps, h("small", null, "steps")), time), pad, feet, powers, what);
    return { top: withX(App.top(r.name, "", true), true), body: body, after: function () { draw(parts); window.addEventListener("resize", function () { draw(parts); }, { once: true }); } };
  }

  /** @param {Parts} p */
  function draw(p) {
    var a = HikeSim.at(p.r, p.game.steps), up = a.leg === "up";
    p.steps.textContent = n(p.game.steps);
    p.time.textContent = up ? HikeSim.dur(a.toSummit) + " to the top" : HikeSim.dur(a.toCar) + " to the car";
    var big = p.game.boostId === "big" && !!p.game.boostEnd && p.game.boostEnd > Date.now();
    HikeDraw.scene(p.scene, p.r, p.game.steps, p.party ? (performance.now() - p.party) / 1000 : -1,
      { big: big, carry: p.carry ? p.carry.kind : "", frac: p.carry ? p.carry.frac : 0, float: p.float ? (performance.now() - p.float) / 1000 : -1, popped: !!p.game.popped });
    drawPowers(p);
  }

  // Under the step buttons: one button per unlocked super power (owner, Dec 12 2026: "super power buttons that can be
  // turned on and off"). Switch powers turn on and off; timed ones are on for their seconds, then used up for this
  // hike; Helicopter works every time. Filled black = on.
  /** @param {Parts} p */
  function drawPowers(p) {
    var game = p.game;
    if (p.feet) { var next = game.foot === "L" ? "R" : game.foot === "R" ? "L" : ""; p.feet.querySelectorAll("button").forEach(function (b) { b.classList.toggle("next", !!next && b.getAttribute("data-foot") === next); }); }
    if (!p.powers) return;
    var box = p.powers;
    var used = game.used || [], now = Date.now(), live = !!(game.boostEnd && game.boostEnd > now);
    var mine = HikeGear.POWERS.filter(function (k) { return HikeGear.ready(k); }); // unlocked and chosen on Your hiker
    // the explanation of the power last tapped, while it's on (owner, Dec 12 2026)
    var said = mine.filter(function (k) { return k.id === p.said && (HikeGear.on(k.id) || (live && game.boostId === k.id) || (!!p.carry && p.carry.id === k.id)); })[0];
    var want = mine.map(function (k) { return k.id + (HikeGear.on(k.id) ? "+" : "") + (used.indexOf(k.id) >= 0 ? "u" : ""); }).join(",") + (live ? ",live" + game.boost : "") +
      (p.carry ? ",carry" : "") + "|" + (said ? said.id : "");
    if (box.dataset.want === want) return; // nothing changed: leave the buttons alone
    if (p.what) p.what.textContent = said ? said.what : "";
    box.dataset.want = want;
    U.clear(box);
    mine.forEach(function (k) {
      var isOn = k.kind === "switch" ? HikeGear.on(k.id) : live && game.boostId === k.id;
      var gone = k.kind === "button" && !k.many && used.indexOf(k.id) >= 0 && !isOn;
      var busy = (!isOn && live && k.mult > 1) || (!!p.carry && k.kind === "button"); // one speed boost at a time; nothing while carried
      box.appendChild(h("button", { type: "button", class: "hike-power" + (isOn ? " on" : "") + (k.cheat ? " cheat" : ""), "aria-pressed": k.kind === "switch" ? String(isOn) : null,
        disabled: gone || busy || (isOn && k.kind === "button"),
        onclick: function () {
          p.said = k.id;
          if (k.kind === "switch") { HikeGear.toggle(k.id); draw(p); }
          else if (k.id === "heli") heli(p); else power(p, k);
        } }, k.name));
    });
  }
  // A tap on a foot button: a step only if it's the other foot from last time.
  /** @param {Parts} p @param {"L" | "R"} f */
  function tapFoot(p, f) {
    if (p.carry || p.float) return; // you're being carried, or you're up in the air
    if (HikeGear.look().pack === "balloon" && !p.game.popped) { floatAway(p); return; } // first step with the balloon pack
    if (p.game.foot === f && !HikeGear.on("bunny")) return; // same foot again: you're hopping, not walking (unless Bunny hop is on)
    p.game.foot = f;
    step(p);
  }
  /** @param {Parts} p @param {typeof HikeGear.POWERS[number]} k */
  function power(p, k) {
    var game = p.game;
    game.used = (game.used || []).concat([k.id]);
    if (k.ride) carry(p, k.ride.kind, k.id, k.ride.steps, k.ride.secs);
    else if (k.jump) move(p, k.jump);
    else { game.boost = k.mult; game.boostId = k.id; game.boostEnd = Date.now() + k.secs * 1000; setTimeout(function () { if (p.scene.isConnected) draw(p); }, k.secs * 1000 + 50); }
    save(game); draw(p);
  }
  // Carried along n steps in secs seconds (owner, Dec 12 2026): the Moose friend, the Friendly stranger's piggyback
  // ride, the Helicopter (which lifts you for the first and last fifth, flying the steps in between). Taps do nothing meanwhile.
  /** @param {Parts} p @param {string} kind @param {string} id @param {number} n @param {number} secs */
  function carry(p, kind, id, n, secs) {
    var t0 = performance.now(), from = p.game.steps;
    p.carry = { kind: kind, id: id, frac: 0 };
    (function frame() {
      if (!p.scene.isConnected) { p.carry = undefined; return; }
      var f = Math.min(1, (performance.now() - t0) / (secs * 1000)), go = kind === "heli" ? Math.max(0, Math.min(1, (f - 0.2) / 0.6)) : f;
      p.carry = { kind: kind, id: id, frac: f };
      var want = Math.min(p.r.steps, from + Math.round(n * go));
      if (want > p.game.steps) move(p, want - p.game.steps); else draw(p);
      if (f < 1) requestAnimationFrame(frame); else { p.carry = undefined; draw(p); if (p.game.steps >= p.r.steps) finish(p.game, p.r); }
    })();
  }
  // Balloon pack (js/hikeballoon.js): float up, zoom out, a bird pops the balloons, back down. No steps change.
  /** @param {Parts} p */
  function floatAway(p) {
    p.game.popped = true; save(p.game);
    p.float = performance.now();
    (function frame() {
      if (!p.scene.isConnected) return;
      if (performance.now() - (p.float || 0) >= HikeBalloon.FLOAT_S * 1000) { p.float = 0; draw(p); return; }
      draw(p); requestAnimationFrame(frame);
    })();
  }
  // Helicopter: straight to the next summit (or the car after the last one). The hike won't count.
  /** @param {Parts} p */
  function heli(p) {
    /** @param {{ mi: number }} x */
    function at(x) { return Math.ceil(p.r.steps * x.mi / p.r.miles - 1e-9); }
    var next = p.r.peaks.map(at).filter(function (k) { return k > p.game.steps; }).sort(function (a, b) { return a - b; })[0];
    p.game.cheat = true; save(p.game);
    carry(p, "heli", "heli", (next || p.r.steps) - p.game.steps, 3.5);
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
    var boost = game.boostEnd && game.boostEnd > now ? game.boost || 1 : 1, cheat = HikeGear.tapMult();
    if (cheat > 1) game.cheat = true; // Stewart's sugar rush (10 steps a tap)
    move(p, boost * cheat);
  }
  // Move k steps along (a tap, a power or a cheat), with the summit party and the finish.
  /** @param {Parts} p @param {number} k */
  function move(p, k) {
    var game = p.game, r = p.r, from = game.steps, before = HikeSim.at(r, from).bagged;
    game.steps = Math.min(r.steps, from + k);
    save(game);
    var topped = HikeSim.at(r, game.steps).bagged > before, wild = HikeGear.on("party");
    if (topped && !game.cheat) HikeGear.addSummit(); // unlocks the Summit flag (not by Helicopter or Moose juice)
    if (topped) celebrate(p, wild ? HikeParty.S : HikeArt.PARTY_S); else draw(p);
    if (game.steps >= r.steps && !p.carry) finish(game, r); // a ride ends with the finish itself (carry)
  }

  /** @param {Game} game @param {Route} r */
  function finish(game, r) {
    if (game.cheat) { // Moose juice or Helicopter moved you: no finish saved, so no badge and no bonus-list ticks (Claude's call)
      save(null);
      var shut = App.sheet("Back at the car (sort of)", h("div", null,
        h("p", null, r.name + ", with a little help from Stewart's sugar rush or the Helicopter. This one doesn't count: no badge, no ticks. Leave those off for a hike that counts."),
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
