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
 * boost = steps per tap until boostEnd (ms), from Peak Power-up boostId; wait = when each Peak Power-up can be used again
 * (ms); cheat = the Helicopter moved you (no badge); taps = taps so far (the legs swap every tap); popped = the
 * balloon pack's balloons are popped on this hike.
 * @typedef {{ route: string, steps: number, tapMs: number, last: number, id?: string, boost?: number, boostEnd?: number, boostId?: string, puId?: string, puFrom?: number, sel?: string, swId?: string, swEnd?: number, wait?: Record<string, number>, cheat?: boolean, foot?: "L" | "R", popped?: boolean, taps?: number, avalAt?: number, best?: number }} Game */
/** @typedef {NonNullable<ReturnType<typeof HikeSim.route>>} SimRoute */
/** party = when the last summit was reached (performance.now() ms), 0 = none; carry = being carried (Moose friend,
 * Friendly stranger, Helicopter): by what, by which power, how far through (0..1); float = when the balloon float
 * began (performance.now() ms), 0 = none; hop = when the last bunny hop began; holding = a hold button is down
 * (Moose friend, Car, Ski); pedal = the Bike going (until end, pedal turns, steps a pedal); ski = holding Ski;
 * fin = when the drive home began (performance.now() ms), 0 = not yet. meet = a hiker or bear stopping you (js/hikemeet.js): which,
 * what you chose, when it began; met = who you've already met; gone = bears that gave you a ride. All kept on screen only.
 * @typedef {{ game: Game, r: SimRoute, scene: HTMLCanvasElement, steps: HTMLElement, time: HTMLElement, party: number, carry?: { kind: string, id: string, frac: number, end: number, from?: number, to?: number }, float?: number, hop?: number, hopAt?: number, hopLen?: number, holding?: boolean, pedal?: { end: number, turn: number, mult: number, side?: "L" | "R", look?: string, id?: string, at?: number, owed?: number, wheelie?: boolean, v?: number, from?: number, len?: number }, ski?: boolean, fin?: number, powers?: HTMLElement, feet?: HTMLElement, go?: HTMLButtonElement, meet?: { kind: string, i: number, choice: string, t0: number }, met?: Record<string, boolean>, passed?: boolean, gone?: number[], owed?: number, slowAt?: number, spinAt?: number, spinLen?: number, auto?: number, deck?: Deck, fallAt?: number , mj?: boolean, mjAt?: number }} Parts */
var Hike = (function () {
  "use strict";
  var h = U.h, KEY = "pb-hike", IDLE_MS = 10000, SLOW_MS = 700, SPIN_MS = 450, AUTO_MS = 400; // Slow mode: each step takes 0.7 s (owner, Dec 17 2026)
  // Under the title on the list of hikes (owner, Dec 11 2026: option 4 of Claude's drafts of the owner's own line).
  var TAGLINE = "Hiking, but with your thumbs. Real routes, real waypoints, real summit-level determination.";

  /** @returns {Game | null} */
  function load() { try { return JSON.parse(localStorage.getItem(HikeGear.mine(KEY)) || "null"); } catch (e) { return null; } }
  /** @param {Game | null} g */
  function save(g) {
    try { if (g) localStorage.setItem(HikeGear.mine(KEY), JSON.stringify(g)); else localStorage.removeItem(HikeGear.mine(KEY)); } catch (e) { /* private mode: still playable */ }
    HikeLive.mine(g); // the live leaderboard (js/hikelive.js, owner Dec 18 2026)
  }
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
    if (args[0] === "pick" || args[0] === "gear" || !game || !r) { // #hike/gear: the list with "Pick your hiker" open
      var v = picker(game && r ? { game: game, r: r } : null);
      if (args[0] === "gear") v.after = function () { HikeSheet.open(); };
      return v;
    }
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
    // owner, Dec 17 2026: "Use the real peak patches for the hiking simulator completion. But run them through an
    // inverted color filter": the route's own peak patches (from the owner's Drive, js/photos.js), colours inverted,
    // in place of the Sore Thumbs badge once one loads (none set up or offline: the badge stays).
    /** @param {SimRoute} r */
    function patch(r) {
      if (!done[r.id]) return null;
      var p = Badges.patch(badge(Data.state.me)); p.setAttribute("width", "40"); p.setAttribute("height", "40");
      var box = h("span", { class: "hike-badge", title: "Sore Thumbs" }, p);
      peakPatches(r, box, p);
      return box;
    }
    var body = h("main", { class: "screen hike-pick" },
      HikeBoard.board(), // owner, Dec 17 2026: a leaderboard above "Select a hike to begin." (js/hikeboard.js)
      h("div", { class: "hike-start" }, h("p", null, "Select a hike to begin.")), // owner, Dec 11 2026 (wording Dec 17 2026). Customize is in the game only (owner, Dec 12 2026)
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
    var close = HikeSheet.pop("Start over?", h("div", null,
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
    // Hidden extras (owner, Dec 20 2026; js/hikesecrets5.js): a quick tap on the picture pokes whatever is under your
    // finger (your hiker, a passing hiker, a deer, a chipmunk, a tree, the summit, the sky). A drag (steering a flier) isn't a tap.
    var downAt = 0, downX = 0, downY = 0;
    scene.addEventListener("pointerdown", function (e) { downAt = performance.now(); downX = e.clientX; downY = e.clientY; });
    scene.addEventListener("pointerup", function (e) {
      if (performance.now() - downAt > 350 || Math.hypot(e.clientX - downX, e.clientY - downY) > 12) return;
      var b = scene.getBoundingClientRect(), d = scene.width / (b.width || 1);
      if (!HikeSecrets5.poke((e.clientX - b.left) * d, (e.clientY - b.top) * d, r.id)) return;
      (function frame() { if (!scene.isConnected) return; draw(parts); if (HikeSecrets5.busy()) requestAnimationFrame(frame); })();
    });
    HikeLive.watch(scene, function () { draw(parts); }); // crew on the same hike, where they last were (hidden extra 46): every 30 s while you hike
    HikeDisaster.reset();
    // Left and right step buttons (owner, Dec 12 2026). Feet take turns, like real walking: the same foot twice in a
    // row doesn't move you (Claude's call), and the foot to tap next is the filled one.
    /** @param {"L" | "R"} f @param {string} label */
    function foot(f, label) {
      // plain Left / Right buttons (owner, Dec 12 2026: footprints and boots tried, then "just the buttons for steps")
      var b = h("button", { type: "button", class: "hike-foot no-swipe", "data-foot": f, "aria-label": label + " foot" },
        h("span", { class: "hike-lbl" }, label));
      b.addEventListener("pointerdown", function (e) { e.preventDefault(); tapFoot(parts, f, e.pointerId); });
      b.addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); tapFoot(parts, f); } });
      return b;
    }
    // Bunny hop: one Hop button instead (owner, Dec 12 2026); CSS shows it while .hopping is on (js/hikepowers.js).
    var hopBtn = h("button", { type: "button", class: "hike-hop no-swipe" }, "Hop");
    hopBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); tapHop(parts); });
    hopBtn.addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); tapHop(parts); } });
    // Bike: Left and Right pedals that take turns while it's going; Skis (winter accessory): a Ski button to hold (owner, Dec 12 2026).
    /** @param {"L" | "R"} side */
    function pedalBtn(side) {
      var b = h("button", { type: "button", class: "hike-pedal no-swipe", "data-pedal": side, "aria-label": (side === "L" ? "Left" : "Right") + " pedal" }, side === "L" ? "Left" : "Right");
      b.addEventListener("pointerdown", function (e) { e.preventDefault(); HikePowers.pedalOnce(parts, side); });
      return b;
    }
    var skiBtn = h("button", { type: "button", class: "hike-ski no-swipe" }, "Ski");
    skiBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); HikePowers.ski(parts); });
    // The go button above Left / Right starts the selected Peak Power-up (owner, Dec 17 2026; js/hikepowers.js)
    var goBtn = /** @type {HTMLButtonElement} */ (h("button", { type: "button", class: "hike-go no-swipe", hidden: true }));
    // Every action button goes the moment your finger touches it, not when you lift it (owner, Dec 20 2026: "Angry Bear,
    // start when the button is pushed, not released"); the click that follows the same touch is then skipped. A keyboard
    // Enter or Space (a click with no touch before it) still works.
    var touched = false;
    goBtn.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      if (goBtn.classList.contains("hold")) { HikePowers.goPress(parts, true, e.pointerId); return; }
      touched = true; HikePowers.goPress(parts, false);
    });
    goBtn.addEventListener("click", function () { if (touched) { touched = false; return; } HikePowers.goPress(parts, false); });
    parts.go = goBtn;
    // the Dirt bike's Jump button (hidden extra 6, owner Dec 20 2026): a hop, or a big jump right at a rock or log
    var jumpBtn = /** @type {HTMLButtonElement} */ (h("button", { type: "button", class: "hike-deck hike-jump no-swipe", disabled: true }, "Jump"));
    jumpBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); if (parts.carry && parts.carry.kind === "dirtbike") HikeSecrets2.jump(HikeSim.at(parts.r, parts.game.steps).mi * 5280); });
    var feet = h("div", { class: "hike-feet" }, goBtn, jumpBtn, ...HikeDeck.controls(parts), foot("L", "Left"), foot("R", "Right"), hopBtn, pedalBtn("L"), pedalBtn("R"), skiBtn);
    parts.feet = feet;
    // a light tap you feel on every step / action button press (owner, Dec 17 2026; js/hikehaptic.js)
    feet.addEventListener("pointerdown", function (e) {
      var b = e.target instanceof Element ? e.target.closest("button") : null;
      if (b && !(/** @type {HTMLButtonElement} */ (b).disabled)) HikeHaptic.tap();
    }, true);
    var powers = h("div", { class: "hike-powers" });
    parts.powers = powers;
    // "Customize", bottom right of the picture (owner, Dec 12 2026). Demo shows play from here too.
    pad.appendChild(h("button", { type: "button", class: "hike-pick-btn no-swipe", onclick: function () {
      HikeSheet.open({ done: function () { powers.dataset.want = ""; draw(parts); }, play: function (kind) { show(parts, kind); } });
    } }, "Customize"));
    // "Developer mode: on/off", bottom left, across from Customize (owner, Dec 16 2026), only for the sheet's owner (or the demo)
    var devRows = h("div", { class: "hike-dev-rows" });
    // An on/off switch, not a menu (owner, Dec 17 2026; js/hikedev.js)
    if (HikeDev.allowed()) pad.appendChild(HikeDev.button(function () { powers.dataset.want = ""; testRows(parts, devRows); draw(parts); }));
    testRows(parts, devRows);
    var body = h("main", { class: "screen hike" }, h("div", { class: "hike-count" }, h("p", null, steps, h("small", null, "steps")), time), pad, feet, powers, devRows);
    return { top: withX(App.top(r.name, "", true), true), body: body, after: function () {
      draw(parts);
      // every resize or turn of the phone redraws (it used to be the first one only), until the game is closed
      window.addEventListener("resize", function again() { if (scene.isConnected) draw(parts); else window.removeEventListener("resize", again); });
      // Back at the car but not finished (closed during a ride or the drive home): finish now (review, Dec 13 2026)
      if (game.steps >= r.steps) home(parts);
      // the countdowns; if the buttons changed how tall the picture is, redraw it at once so it's never stretched
      var tick = setInterval(function () {
        if (!scene.isConnected) { clearInterval(tick); return; }
        var h0 = scene.getBoundingClientRect().height;
        HikePowers.buttons(parts);
        if (Math.abs(scene.getBoundingClientRect().height - h0) > 0.5 || HikeSecrets3.asleep() || HikeSecrets4.late() || (HikeSecrets3.idle() > 29000 && HikeSecrets3.idle() < 120000)) draw(parts); // a Pillow nap's z's; the late night owl; a snowman being built, a snack break
      }, 250);
      // Weather and winter snow keep moving between taps: redraw about 30 times a second while there's any.
      var odd = false;
      (function sky() {
        if (!scene.isConnected) return;
        odd = !odd;
        if (odd && !parts.carry && !parts.float && !parts.party && !parts.fin && !parts.holding) {
          var wx = HikeWeather.at(HikeSim.at(r, game.steps).mi * 5280, HikeGear.winter());
          if (wx.k || wx.bow || HikeGear.winter() || HikeWorld.leaving() || HikeGear.wearing("disco")) draw(parts); // the disco ball keeps spinning (owner, Dec 17 2026)
        }
        requestAnimationFrame(sky);
      })();
    } };
  }

  // Developer mode's test rows under the Peak Power-ups (owner, Dec 16 2026: "Another row of buttons for weather in
  // developer mode", "And another row of buttons for interactions"): each row scrolls sideways. Weather: the weather
  // picker (the demo's list) on for this hike; interactions: the summit party, the drive home, a passing hiker, a bear,
  // and animals on every stretch. Only while Developer mode is on (js/hikedev.js).
  /** @param {Parts} p @param {HTMLElement} box */
  function testRows(p, box) {
    // keep each row's sideways scroll as the buttons are rebuilt (owner, Dec 17 2026: "Keep the scroll left-right
    // location intact")
    var was = /** @type {number[]} */ (Array.prototype.map.call(box.querySelectorAll(".hike-dev-row"), function (/** @type {HTMLElement} */ r) { return r.scrollLeft; }));
    U.clear(box);
    if (!HikeDev.tools()) return;
    var cur = HikeDemo.wx();
    var wx = h("div", { class: "hike-dev-row", role: "group", "aria-label": "Weather" }, HikeDemo.KINDS.map(function (k) {
      return h("button", { type: "button", class: "hike-power no-swipe" + (k[0] === cur ? " on" : ""), "aria-pressed": String(k[0] === cur),
        onclick: function () { HikeDemo.setWx(k[0]); HikeDisaster.again(); testRows(p, box); draw(p); } }, h("span", { class: "hike-lbl" }, k[1]));
    }));
    var zoo = HikeDemo.zoo();
    var meet = h("div", { class: "hike-dev-row", role: "group", "aria-label": "Interactions" }, HikeDemo.SHOWS.map(function (k) {
      return h("button", { type: "button", class: "hike-power no-swipe", onclick: function () { show(p, k[0]); } }, h("span", { class: "hike-lbl" }, k[1]));
    }).concat([h("button", { type: "button", class: "hike-power no-swipe" + (zoo ? " on" : ""), "aria-pressed": String(zoo),
      onclick: function () { HikeDemo.setZoo(!zoo); testRows(p, box); draw(p); } }, h("span", { class: "hike-lbl" }, "Animals everywhere"))]));
    box.append(wx, meet);
    [wx, meet].forEach(function (r, i) { r.scrollLeft = was[i] || 0; });
  }

  /** @param {Parts} p */
  function draw(p) {
    var a = HikeSim.at(p.r, p.game.steps), up = a.leg === "up";
    // Tiny mode on (a quarter step a tap): the count shows its decimals (owner, Dec 17 2026: "add a decimal point to
    // the steps counter" for tiny mode), two places so every quarter shows
    p.steps.textContent = HikeGear.on("tiny") ? (p.game.steps + (p.owed || 0)).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : n(p.game.steps);
    p.time.textContent = up ? HikeSim.dur(a.toSummit) + " to the top" : HikeSim.dur(a.toCar) + " to the car";
    HikePowers.buttons(p); // first: the buttons can change how tall the picture is
    var now = performance.now(), m = HikePowers.mode(p);
    HikeDraw.scene(p.scene, p.r, p.game.steps, p.party ? (now - p.party) / 1000 : -1,
      { big: m.big || m.pre === "bigfoot", pre: m.pre, carry: p.carry ? p.carry.kind : m.deckCarry, frac: p.carry ? p.carry.frac : m.deckCarry ? m.trick : 0, span: p.carry && (p.carry.kind === "zip" || p.carry.kind === "cannon") && p.carry.to !== undefined ? [HikeSim.at(p.r, p.carry.from || 0).mi, HikeSim.at(p.r, p.carry.to).mi] : undefined, float: p.float ? (now - p.float) / 1000 : -1, popped: !!p.game.popped,
        pose: p.game.taps || 0, hop: p.hop ? (now - p.hop) / (p.hopLen || 500) * 0.5 : -1, /* 0..0.5 through the hop, however long it is (HikePowers.fit) */ ms: now, meet: HikeMeet.now(p), gone: p.gone || [],
        chase: m.chase, pedal: m.pedal >= 0 ? m.pedal : m.pre === "bike" || m.pre === "uni" ? 0 : -1, ski: m.ski, scoot: m.scoot, glide: m.glide, look: m.deckLook || m.look || (m.pre === "pogo" || m.pre === "tramp" ? m.pre : ""), uni: m.uni || m.pre === "uni", finale: p.fin ? (now - p.fin) / 1000 : -1,
        tween: p.slowAt && now - p.slowAt < SLOW_MS ? (now - p.slowAt) / SLOW_MS : -1, wheelie: m.wheelie, mj: !!p.mj,
        fall: p.fallAt ? (now - p.fallAt) / 1000 : -1,
        spin: m.deckLook ? m.trick : p.spinAt && now - p.spinAt < (p.spinLen || SPIN_MS) ? (now - p.spinAt) / (p.spinLen || SPIN_MS) : -1 });
  }

  // A tap on a foot button: a step only if it's the other foot from last time.
  /** @param {Parts} p @param {"L" | "R"} f @param {number} [pid] the finger (pointerId) */
  function tapFoot(p, f, pid) {
    if (p.carry && p.carry.kind === "gravity") { // Gravity off: Left / Right only kick your legs (owner, Dec 17 2026)
      if (p.game.foot !== f) { p.game.foot = f; p.game.taps = (p.game.taps || 0) + 1; draw(p); }
      return;
    }
    if (p.deck) { HikeDeck.push(p, f, pid); return; } // on skates: Left and Right are skating strides (js/hikedeck.js)
    if (p.carry || p.float || p.meet || p.pedal || p.ski || p.fin) return; // carried, up in the air, stopped, biking, skiing, driving home
    if (HikeDisaster.stuck()) { // under an avalanche: every tap digs (js/hikedisaster.js)
      if (HikeDisaster.dig()) p.game.taps = (p.game.taps || 0) + 1; // digging out isn't a step toward unlocks
      draw(p); return;
    }
    if (HikeGear.look().pack === "balloon" && !p.game.popped) { HikePowers.floatAway(p); return; } // first step with the balloon pack
    HikePowers.walkStart(p); // a walking Peak Power-up picked and charged: this tap starts it (owner, Dec 17 2026)
    var boosting = HikePowers.live(p.game) ? p.game.boostId : "";
    if (boosting === "speed" && p.auto) return; // Speed walker: the feet are already going on their own
    if (boosting === "speed") { p.game.foot = f; step(p); autoWalk(p); return; } // its first tap, either foot: off it goes (a repeat foot used to do nothing)
    if (p.game.foot === f) return; // same foot again: you're hopping, not walking
    // Slow mode (owner, Dec 17 2026: "actually slow down the animation, and don't switch the left-right buttons as
    // fast"): a step takes 0.7 s, the legs move through it slowly, and a tap before it's done does nothing
    var slow = HikeGear.on("sloth"), t0 = performance.now();
    if (slow && p.slowAt && t0 - p.slowAt < SLOW_MS) return;
    p.game.foot = f;
    if (slow) { p.slowAt = t0; (function frame() { if (!p.scene.isConnected) return; draw(p); if (performance.now() - t0 < SLOW_MS) requestAnimationFrame(frame); })(); }
    step(p);
    if (HikeGear.on("moonwalk") && HikeSecrets.moonStep()) moonSlide(p, f, pid); // the spotlight's on: hold to slide (js/hikesecrets.js)
    HikeDisaster.maybe(p); // an avalanche can catch you while you walk
  }
  // Moonwalk spotlight (hidden extra 17, owner Dec 20 2026: "if you hold on to one of the buttons, you grab your
  // crotch, put your hand up, and continue to slide"): held 0.3 s, the pose, and you slide on a step every 0.4 s until
  // you let go. Those steps aren't taps, so they don't count toward unlocks.
  /** @param {Parts} p @param {"L" | "R"} f @param {number} [pid] */
  function moonSlide(p, f, pid) {
    var up = false, t0 = performance.now();
    HikePowers.kit.lift(pid, function () { up = true; p.mj = false; draw(p); });
    (function frame() {
      if (up || !p.scene.isConnected || !HikeGear.on("moonwalk") || p.carry || p.meet) { p.mj = false; return; }
      var t = performance.now() - t0;
      if (t > 300) { p.mj = true; if (t - (p.mjAt || 0) > AUTO_MS) { p.mjAt = t; p.game.foot = p.game.foot === "L" ? "R" : "L"; tap(p, 1); } else draw(p); }
      requestAnimationFrame(frame);
    })();
    p.mjAt = 0;
  }
  // Speed walker (owner, Dec 17 2026: "after the first tap they flash back and forth on their own for 5 s"): Left and
  // Right take turns by themselves every 0.4 s (slower than 3 flashes a second) until its 5 s are up.
  // Those strides aren't your taps, so they don't count toward unlocks.
  /** @param {Parts} p */
  function autoWalk(p) {
    p.auto = window.setInterval(function () {
      if (!p.scene.isConnected || !HikePowers.live(p.game) || p.game.boostId !== "speed" || HikePowers.room(p) <= 0 || p.meet || p.carry) {
        clearInterval(p.auto); p.auto = undefined; if (p.scene.isConnected) draw(p); return;
      }
      p.game.foot = p.game.foot === "L" ? "R" : "L";
      step(p, 1);
    }, AUTO_MS);
  }
  // A tap on Spin (owner, Dec 17 2026: Ninja renamed Spin, one action button): a clean flip from upright to upright.
  /** @param {Parts} p */
  function spinTap(p) {
    if (!HikePowers.live(p.game) || p.game.boostId !== "ninja" || p.carry || p.float || p.meet || p.pedal || p.fin) return;
    // every tap counts, the spin shortens to fit before your next tap (HikePowers.fit; owner, Dec 20 2026: taps used to be
    // ignored for 0.45 s, so fast tapping lost most of them)
    var now = performance.now(), len = p.spinLen = HikePowers.fit(p.spinAt || 0, now, SPIN_MS);
    var s0 = p.spinAt = now;
    (function frame() { if (!p.scene.isConnected || p.spinAt !== s0) return; draw(p); if (performance.now() - s0 < len) requestAnimationFrame(frame); })();
    step(p); HikeDisaster.maybe(p);
  }
  // A tap on Hop (Bunny hop on): one springy hop, one step.
  /** @param {Parts} p */
  function tapHop(p) {
    var pogo = HikePowers.live(p.game) && (p.game.boostId === "pogo" || p.game.boostId === "tramp"); // the Boing / Bounce button (owner, Dec 17 2026)
    if (p.carry || p.float || p.meet || p.pedal || p.fin || (!HikeGear.on("bunny") && !pogo)) return;
    if (HikeDisaster.stuck()) { // buried: a hop digs, like a step (review, Dec 13 2026)
      if (HikeDisaster.dig()) p.game.taps = (p.game.taps || 0) + 1; // digging out isn't a step toward unlocks
      draw(p); return;
    }
    if (pogo) { if (p.game.boostId === "tramp") HikePowers.hop(p); step(p); HikeDisaster.maybe(p); return; } // a bounce goes up like a hop // a boing: one step, times the pogo's 3
    HikePowers.hop(p);
    step(p, 2); // a hop goes further (owner, Dec 13 2026: "Hop button makes you go further")
    HikeDisaster.maybe(p); // an avalanche can catch you hopping too
  }
  // Summit party (owner, Dec 11 2026: "fun animation upon reaching top"; Dec 12 2026: "Party time is not an upgrade
  // it's just the default for reaching the summit, after reaching the summit make fun of the user..."): the
  // over-the-top party (js/hikeparty.js) every time, then a little ribbing about the time spent. mock = false for the demo.
  /** @param {Parts} p @param {string} [peak] the summit's name @param {boolean} [mock] */
  function celebrate(p, peak, mock) {
    p.party = performance.now();
    HikeParty.named(peak || (p.r.peaks[0] ? p.r.peaks[0].name : "")); // the banner (the demo's party: this route's first peak)
    (function frame() {
      if (!p.scene.isConnected) return; // left the screen
      draw(p);
      if (performance.now() - p.party < HikeParty.S * 1000) { requestAnimationFrame(frame); return; }
      p.party = 0; draw(p);
      if (mock !== false) ribbing(p, peak || "the summit");
    })();
  }
  // Words are Claude's draft; the owner can change them.
  /** @param {Parts} p @param {string} peak */
  function ribbing(p, peak) {
    var g = p.game, mins = Math.max(1, Math.round(g.tapMs / 60000)), taps = g.taps || 0;
    var close = HikeSheet.pop("You made it. Sort of.", h("div", null,
      h("p", null, "Congratulations on standing on top of " + peak + ", a mountain made of pixels. It took you " + n(taps) + " taps and " +
        (mins === 1 ? "a whole minute" : n(mins) + " minutes") + " of your one real life, spent poking a piece of glass."),
      h("p", null, "The real one is still out there. It has views, and it doesn't need your thumbs."),
      h("button", { type: "button", class: "btn wide", onclick: function () { close(); } }, "Keep tapping anyway")));
  }
  // The demo's shows (js/hikesheet.js; owner, Dec 12 2026: "a way to see all features in demo"). The passing hiker and
  // the bear move you to just before the next one on this route.
  /** @param {Parts} p @param {string} kind */
  function show(p, kind) {
    if (kind === "party") { celebrate(p, "", false); return; }
    if (kind === "car") { p.fin = performance.now(); (function frame() { if (!p.scene.isConnected) return; draw(p); if (performance.now() - (p.fin || 0) < HikeCar.S * 1000) requestAnimationFrame(frame); else { p.fin = 0; draw(p); } })(); return; }
    var at = HikeMeet.next(p, kind === "bear" ? "bear" : "hiker");
    if (at < 0) { App.toast("None left on this hike."); return; }
    p.game.steps = Math.max(0, at - 2); p.met = {}; save(p.game); move(p, 2);
  }

  // One step (or a hop, base 2), times any speed boost, times Tiny mode (a quarter) or Sloth mode (a half), or the Tent (none).
  /** @param {Parts} p @param {number} [base] */
  function step(p, base) {
    // owner, Dec 16 2026: "Only unlock for real steps, though, not for skiing, skateboarding, or other power-ups":
    // only a plain Left/Right step counts toward unlocks (once per tap, even with a boost on); hops, pedals, digs,
    // rides and holds don't
    if (HikePseudo.mapStop(p.game.steps)) { draw(p); setTimeout(function () { draw(p); }, 2100); return; } // the Paper map: stopped to check it (js/hikepseudo.js)
    if (!base && p.game.steps < p.r.steps) unlockNote(p, HikeGear.news(HikeGear.addStep));
    var game = p.game, now = Date.now(), slow = HikeGear.on("tiny") ? 0.25 : HikeGear.on("sloth") ? 0.5 : HikeGear.on("giant") ? giantMult() : 1; // Giant: its mult a step (10 until Dec 19 2026, now 2: owner "We need them all to be about the same") (was: owner, Dec 17 2026)
    if (HikeGear.on("giant")) HikeSecrets.stomp(); // the trees and animals nearby shake (js/hikesecrets.js)
    HikeSecrets3.stepped(); // wakes you from a Pillow nap (js/hikesecrets3.js)
    if (HikeSecrets5.beat()) { HikeLines.sing(8, function () { draw(p); }); (function frame() { if (!p.scene.isConnected) return; draw(p); if (HikeSecrets5.singing()) requestAnimationFrame(frame); })(); } // stomp, stomp, clap x3: you sing (hidden extra 34)
    var ft0 = HikeSim.at(p.r, p.game.steps).mi * 5280;
    // Tiny mode and a chipmunk right there on the trail: it gives you a quick ride (hidden extra 16; once per chipmunk)
    if (HikeGear.on("tiny") && !p.carry && !p.pedal && !p.deck && HikeSecrets2.chipmunk(p.r.name, HikeSim.at(p.r, p.game.steps).mi * 5280)) { HikePowers.ride(p, "chip", "chipride", HikeSecrets2.CHIP_STEPS, HikeSecrets2.CHIP_S); return; }
    if (HikeGear.on("tent")) slow = 0; // the Tent Peak Power-up: tents don't hike
    slow *= HikeWeather.drag(HikeWeather.at(HikeSim.at(p.r, game.steps).mi * 5280, HikeGear.winter())); // wind: half steps // the Tent look (new idea, Dec 16 2026): tents don't hike
    // a boost of 0 (the Calf workout: calf raises in place) really is 0, not "no boost"
    tap(p, (base || 1) * (game.boostEnd && game.boostEnd > now ? (typeof game.boost === "number" ? game.boost : 1) : 1) * slow);
    var ate = HikeSecrets5.eat(p.r.id, ft0, HikeSim.at(p.r, p.game.steps).mi * 5280); if (ate && p.game.steps < p.r.steps) move(p, ate); // walked over a dropped snack: +10 steps (hidden extra 38)
  }
  /** Giant mode's steps a step, from its list entry (js/hikeitems.js) */
  function giantMult() { var k = HikeItems.POWERS.filter(function (x) { return x.id === "giant"; })[0]; return k ? k.mult : 1; }
  // One real tap (a step, a hop or a pedal) that moves you k steps.
  /** @param {Parts} p @param {number} k */
  function tap(p, k) {
    var game = p.game, r = p.r;
    if (game.steps >= r.steps) return;
    var now = Date.now();
    if (game.last && now - game.last < IDLE_MS) game.tapMs += now - game.last; // only time spent tapping counts
    game.last = now;
    game.taps = (game.taps || 0) + 1;
    if (k !== Math.round(k)) { p.owed = (p.owed || 0) + k; k = Math.floor(p.owed); p.owed -= k; } // part steps add up
    k = Math.min(k, HikePowers.room(p)); // a Peak Power-up moves you 50 steps at most (owner, Dec 17 2026)
    if (k) move(p, k); else draw(p);
    HikePowers.capCheck(p);
  }
  // Move k steps along (a tap, a power or a cheat; k < 0 = sliding back on skis), with the summit party and the finish.
  /** @param {Parts} p @param {number} k */
  function move(p, k) {
    var game = p.game, r = p.r, from = game.steps, before = HikeSim.at(r, from).bagged;
    // best = the most summits reached on this hike: sliding back down on skis and walking up again doesn't replay a
    // summit's party (review, Dec 13 2026). Hikes started before then: the summits behind you count as reached.
    var best = Math.max(game.best || 0, before);
    var to = Math.max(0, Math.min(r.steps, from + k)), top = best < r.peaks.length ? Math.ceil(r.steps * r.peaks[best].mi / r.miles - 1e-9) : -1;
    // Always stop at the top (owner, Dec 13 2026: "always stop at the top of the peak, no matter what super power is
    // being used"): a move that would carry you past the next summit you haven't reached stops on it, and the cheat
    // code going on ends there (its recharge starts).
    if (top > from && to >= top) { to = top; if (!(p.carry && p.carry.kind === "heli")) HikePowers.halt(p); }
    game.steps = to;
    var after = HikeSim.at(r, game.steps).bagged, topped = after > best, peak = topped ? r.peaks[after - 1] : null;
    game.best = Math.max(best, after);
    save(game);
    if (peak && !game.cheat) { var pid = peak.id; unlockNote(p, HikeGear.news(function () { HikeGear.addSummit(pid); })); } // virtual peaks (the Shardblade, the check); not by Helicopter
    // No ribbing about your taps when the Helicopter flew you there (review, Dec 13 2026)
    if (peak && !p.party) celebrate(p, peak.name, !(p.carry && p.carry.kind === "heli")); else draw(p);
    if (!topped) HikeMeet.check(p, from, game.steps); // a hiker coming down, or a bear by the trail
    if (game.steps >= r.steps && !p.carry) home(p); // a ride ends with the finish itself (carry)
  }

  // A little note over the picture when something new unlocks (owner, Dec 13 2026): "New! Accessory: Bandana",
  // gone after 3.5 s; a second one waits its turn.
  /** @param {Parts} p @param {string[]} what */
  function unlockNote(p, what) {
    var pad = p.scene.parentElement;
    if (!pad || !what.length) return;
    var q = (pad.dataset.notes ? JSON.parse(pad.dataset.notes) : []).concat(what);
    pad.dataset.notes = JSON.stringify(q);
    if (pad.querySelector(".hike-new")) return;
    (function next() {
      var list = JSON.parse(pad.dataset.notes || "[]"), text = list.shift();
      pad.dataset.notes = JSON.stringify(list);
      if (!text || !pad.isConnected) return;
      var note = h("p", { class: "hike-new", role: "status" }, h("b", null, "New! "), text);
      pad.appendChild(note);
      setTimeout(function () { note.remove(); next(); }, 3500);
    })();
  }

  // Back at the car (owner, Dec 12 2026: "Add animation for back to car, hopping in the car and speeding away"),
  // then the finish.
  /** @param {Parts} p */
  function home(p) {
    if (p.fin) return;
    p.fin = performance.now(); p.holding = false; p.ski = false;
    (function frame() {
      if (!p.scene.isConnected) return;
      draw(p);
      if (performance.now() - (p.fin || 0) < HikeCar.S * 1000) requestAnimationFrame(frame); else finish(p.game, p.r);
    })();
  }

  /** @param {Game} game @param {SimRoute} r */
  function finish(game, r) {
    if (game.cheat) { // the Helicopter moved you: no finish saved, so no badge and no bonus-list ticks (owner, Dec 12 2026)
      save(null);
      var shut = HikeSheet.pop("Back at the car (sort of)", h("div", null,
        h("p", null, r.name + ", with a little help from the Helicopter. This one doesn't count: no badge, no ticks. Leave it off for a hike that counts."),
        h("a", { class: "btn wide", href: "#hike/pick", onclick: function () { shut(); } }, "Pick another hike")));
      return;
    }
    var first = !badge(Data.state.me).got;
    Data.send("saveSimHike", { hike: { id: game.id || U.newId(), route: r.id, steps: r.steps, date: U.today() } });
    save(null);
    var row = h("div", { class: "hike-done-patches" }); peakPatches(r, row, null);
    var close = HikeSheet.pop("Back at the car", h("div", null, row,
      h("p", null, r.name + ": " + n(r.steps) + " steps, " + HikeSim.dur(HikeSim.at(r, r.steps).hours) + " on the trail, " +
        HikeSim.dur(game.tapMs / 3600000) + " of tapping."),
      first ? h("p", null, "New badge: Sore Thumbs.") : null,
      h("a", { class: "btn wide", href: "#hike/pick", onclick: function () { close(); } }, "Pick another hike")));
  }

  // The route's peak patches, colours inverted (owner, Dec 17 2026), added to box as each loads; stand-in (the Sore
  // Thumbs badge) goes once the first one shows. A peak with no patch set up just doesn't show.
  /** @param {SimRoute} r @param {HTMLElement} box @param {Element | null} stand */
  function peakPatches(r, box, stand) {
    if (r.peaks.length > 3) box.classList.add("many"); // a long route: smaller, overlapping more, so the name keeps its room
    r.peaks.forEach(function (pk) {
      var img = h("img", { class: "hike-patch", alt: pk.name + " patch", hidden: true });
      img.onload = function () { img.hidden = false; if (stand) { stand.remove(); stand = null; box.classList.add("patches"); } };
      img.onerror = function () { img.remove(); };
      box.appendChild(img);
      Photos.patch("peak-" + pk.id).then(function (u) { img.src = u; }).catch(function () { img.remove(); });
    });
  }

  // The first hop, boing, spin or stride that comes with pressing the action button (js/hikepowers.js goPress)
  /** @param {Parts} p @param {string} id */
  function first(p, id) {
    if (id === "bunny" || id === "pogo" || id === "tramp") tapHop(p);
    else if (id === "ninja") spinTap(p); // Spin: one clean flip
    else tapFoot(p, p.game.foot === "L" ? "R" : "L"); // Ninja: a spin; Speed walker: the first stride, then the feet go on their own
  }

  HikePowers.bind({ draw: draw, move: move, tap: tap, save: save, finish: function (p) { home(p); }, first: first });

  return { view: view, badge: badge };
})();
