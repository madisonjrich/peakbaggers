// @ts-check
// HIKING SIMULATOR: BOARDS, SKATES AND THE SCOOTER, with real controls (owner's Excel notes, Dec 17 2026):
//  - Rollerblades / Ice skates: "Left/Right skate buttons, Coast above, Trick above that (jump 360). Look like skating.
//    5 s starts on first action."
//  - Skateboard / Snowboard: "Pump, Coast, Kickflip; 5 s starts on first action; Coast goes downhill (maybe backwards)."
//  - Scooter: "Push; Trick button jumps and spins the scooter round under you."
// Picking it (the small button) puts you on it and its buttons take the place of Left / Right (owner, Dec 17 2026); its
// 10 s start with your first push or trick. Pick something else (or tap it again) and you step off. No step limit
// (tapping, owner Dec 17 2026).
// ROLLING (owner, Dec 19 2026: "We need to work on the coasting mechanics for the scooter, skateboard, and rollerblades
// ... give me your recommendations", then "Yes" to Claude's recommendation): your speed carries over, like a real board.
//  - Each push or stride adds PUSH steps a second of speed (pushing can't take you past TOP).
//  - Let go and you keep rolling; rolling friction (fr, steps/s every second) and drag (drag x speed) slow you down.
//  - The slope pulls you along it: G x grade. G = 12 steps/s every second is real gravity (9.81 m/s2) at 2.64 ft
//    (0.805 m) a step, so a 10% grade speeds you up 1.2 steps/s every second, minus friction.
//  - Uphill you slow down, stop, and only then roll back, and only if the slope is steeper than friction can hold.
//  - A trick doesn't cost you speed (owner, Dec 19 2026: "trick should not stop forward progress").
//  - The scooter rolls farthest, then the skateboard, then rollerblades (smaller wheels). Snowboard and ice skates
//    use their summer partner's numbers.
// G is physics; PUSH, TOP, fr and drag are Claude's numbers, to tune with the owner (no reliable published rolling
// friction figures for boards or skates were found, Dec 19 2026). Letting go IS coasting; holding a push or stride past
// HOLD_MS turns that button's word to "Coast" until you let go (owner, Dec 20 2026: "action button should change to
// 'coast' after a short hold"). Holding doesn't change the speed: you roll on the same either way (Claude's call).
// Faster (owner, Dec 20 2026: "the speed feels too limited right now, you should be able to go faster especially on flat
// or downhill"): TOP 20 -> 30 from pushing, MAX 45 with a downhill, about a third of the drag (Claude's numbers).
/** @typedef {{ id: string, look: string, mult: number, end: number, armed: number, trickAt?: number, v?: number, side?: "L" | "R", held?: string, at?: number }} Deck */
var HikeDeck = (function () {
  "use strict";
  var KICK_MS = 420, kickAt0 = 0; // a push's kick, start time of the last one (Claude's length)
  /** 0..1 through the last push's kick on a board, or -1 */
  function kick() { var t = (performance.now() - kickAt0) / KICK_MS; return kickAt0 && t < 1 ? t : -1; }
  var TRICK_MS = 600;
  var G = 12, PUSH = 3, TOP = 30, MAX = 45, BACK = -15, HOLD_MS = 300; // see ROLLING above; BACK = fastest you roll backwards
  /** @type {Record<string, { fr: number, drag: number }>} */
  var FEEL = { scooter: { fr: 0.5, drag: 0.12 }, board: { fr: 0.7, drag: 0.15 }, skate: { fr: 0.9, drag: 0.2 } };
  /** which set of controls @param {string} look @returns {"skate" | "board" | "scooter"} */
  function style(look) { return look === "blades" || look === "skates" ? "skate" : look === "scooter" ? "scooter" : "board"; }
  /** the push button's word @param {string} look */
  function pushWord(look) { return look === "scooter" || style(look) === "board" ? "Push" : "Pump"; } // Skateboard / Snowboard: "Push" (owner, Dec 17 2026)
  /** the trick button's word @param {string} look */
  function trickWord(look) { return style(look) === "board" ? "Kickflip" : "Trick"; }

  /** Get on (picked in the game). Nothing runs yet. @param {Parts} p @param {Power} k */
  function arm(p, k) {
    if (p.deck) return;
    p.deck = { id: k.id, look: k.look || "skate", mult: k.mult, end: 0, armed: Date.now() };
  }
  /** the first push or trick starts its 10 s and the rolling @param {Parts} p @param {Deck} d */
  function start(p, d) {
    if (d.end) return;
    var kit = HikePowers.kit;
    kit.stopOthers(p.game); kit.begin(p.game, d.id);
    d.end = Date.now() + HikeItems.S * 1000; kit.rest(p.game, d.id, d.end);
    (function tick() {
      if (p.deck !== d) return;
      if (!p.scene.isConnected || Date.now() >= d.end) { p.deck = undefined; kit.save(p); if (p.scene.isConnected) HikePowers.redraw(p); return; }
      setTimeout(tick, 100);
    })();
    roll(p, d);
  }
  /** Rolling, every frame while you're on it: speed d.v (steps a second, negative = backwards) @param {Parts} p @param {Deck} d */
  function roll(p, d) {
    var last = performance.now(), owed = 0, f = FEEL[style(d.look)];
    (function frame() {
      if (p.deck !== d || !p.scene.isConnected) return;
      var now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (HikePowers.held(p)) { d.v = 0; owed = 0; requestAnimationFrame(frame); return; } // stopped to talk, or under an avalanche
      d.v = speedAfter(d.v || 0, -G * HikeSim.at(p.r, p.game.steps).grade / 100, f, dt);
      if (p.game.steps <= 0 && d.v < 0) d.v = 0; // back at the trailhead
      owed += d.v * dt;
      var k = owed > 0 ? Math.floor(owed) : Math.ceil(owed);
      if (k) { owed -= k; HikePowers.kit.move(p, k); }
      if (p.deck === d && p.game.steps < p.r.steps) requestAnimationFrame(frame);
    })();
  }
  /** One frame of rolling: speed v, slope pull a (steps/s every second), friction f, dt seconds @param {number} v @param {number} a @param {{ fr: number, drag: number }} f @param {number} dt */
  function speedAfter(v, a, f, dt) {
    if (v === 0 && Math.abs(a) <= f.fr) return 0; // standing still: friction holds you on a gentle slope
    var dir = v !== 0 ? Math.sign(v) : Math.sign(a);
    var nv = v + (a - dir * f.fr - f.drag * v) * dt;
    if (v !== 0 && Math.sign(nv) !== Math.sign(v)) nv = 0; // slowed to a stop: stop first, roll back next frame (if it's steep enough)
    return Math.max(BACK, Math.min(MAX, nv)); // downhill can take you past TOP
  }
  /** a push or a skating stride: adds speed (see ROLLING) @param {Parts} p @param {"L" | "R"} [side] @param {number} [pid] the finger (pointerId) */
  function push(p, side, pid) {
    var d = p.deck;
    if (!d || HikePowers.held(p)) return; // pushing goes on during a trick (owner, Dec 19 2026: "trick should not stop forward progress")
    if (side) { if (d.side === side) return; d.side = side; } // skates: Left and Right take turns, like walking
    start(p, d);
    d.at = performance.now(); // last stride: skates coast with both feet down 0.35 s later (js/hikepowers.js mode)
    var v = d.v || 0;
    if (v < TOP) d.v = Math.min(TOP, v + PUSH);
    HikePowers.kit.tap(p, 0); // counts as a tap (time spent tapping); the steps come from rolling
    if (style(d.look) !== "skate") { // a push (skateboard, snowboard, scooter): your back foot kicks the trail (owner, Dec 18 2026: "Add a push animation for the skateboard")
      var t0 = kickAt0 = performance.now();
      (function frame() { if (!p.scene.isConnected || p.deck !== d || kickAt0 !== t0) return; HikePowers.redraw(p); if (performance.now() - t0 < KICK_MS) requestAnimationFrame(frame); })();
    }
    // held past HOLD_MS: that button says Coast until this finger lifts
    var which = side || "push", up = false, dk = d;
    var t = setTimeout(function () { if (!up && p.deck === dk) { dk.held = which; HikePowers.redraw(p); } }, HOLD_MS); // skates: js/hikepowers.js words Left / Right
    HikePowers.kit.lift(pid, function () { up = true; clearTimeout(t); if (dk.held === which) { dk.held = undefined; HikePowers.redraw(p); } });
  }
  /** a trick: a jump and a spin (skates), a kickflip (boards), the scooter spun round under you @param {Parts} p */
  function trick(p) {
    var d = p.deck;
    if (!d || HikePowers.held(p) || busyTrick(d)) return;
    start(p, d);
    var t0 = d.trickAt = performance.now();
    (function frame() { if (!p.scene.isConnected || p.deck !== d) return; HikePowers.redraw(p); if (performance.now() - t0 < TRICK_MS) requestAnimationFrame(frame); })();
    HikePowers.kit.tap(p, 2); // 2 steps on top of your rolling (owner, Dec 17 2026: "Reduce most of the step power-ups to 2-to-1 steps")
  }
  /** @param {Deck} d */
  function busyTrick(d) { return !!d.trickAt && performance.now() - d.trickAt < TRICK_MS; }
  /** 0..1 through a trick, or -1 @param {Parts} p */
  function trickAt(p) { var d = p.deck; return d && d.trickAt && performance.now() - d.trickAt < TRICK_MS ? (performance.now() - d.trickAt) / TRICK_MS : -1; }

  /** The controls (js/screens/hike.js puts them in the feet box): Trick and Push, each shown by CSS for its style.
   * @param {Parts} p @returns {HTMLElement[]} */
  function controls(p) {
    var h = U.h;
    var tr = h("button", { type: "button", class: "hike-deck hike-deck-trick no-swipe" }, "Trick");
    tr.addEventListener("pointerdown", function (e) { e.preventDefault(); trick(p); });
    var pu = h("button", { type: "button", class: "hike-deck hike-deck-push no-swipe" }, h("span", { class: "hike-fill", "aria-hidden": "true" }), h("span", { class: "hike-lbl" }, "Pump"));
    pu.addEventListener("pointerdown", function (e) { e.preventDefault(); push(p, undefined, e.pointerId); });
    return [tr, pu];
  }
  /** the feet box's look while on a board @param {Parts} p */
  function paint(p) {
    var f0 = p.feet, d = p.deck;
    if (!f0) return;
    var f = f0;
    var st = d ? style(d.look) : "";
    f.classList.toggle("decking", !!d);
    ["skate", "board", "scooter"].forEach(function (s) { f.classList.toggle("deck-" + s, st === s); });
    if (!d) return;
    var pu = /** @type {HTMLElement | null} */ (f.querySelector(".hike-deck-push")), tr = f.querySelector(".hike-deck-trick");
    var pw = d.held === "push" ? "Coast" : pushWord(d.look);
    var lbl = pu && pu.querySelector(".hike-lbl"), fill = pu && /** @type {HTMLElement | null} */ (pu.querySelector(".hike-fill"));
    if (lbl && lbl.textContent !== pw) lbl.textContent = pw;
    // its 10 s drain once you've started, like every other action button (owner, Dec 19 2026: "The depletion bar also
    // isn't working for the scooter")
    if (pu && fill && pu.dataset.run !== String(d.end)) {
      pu.dataset.run = String(d.end); pu.classList.toggle("run", !!d.end);
      fill.className = "hike-fill"; void fill.offsetWidth; // restart the animation
      if (d.end) HikePowers.bar(fill, HikeItems.S * 1000, d.end - Date.now(), true);
    }
    if (tr && tr.textContent !== trickWord(d.look)) tr.textContent = trickWord(d.look);
  }

  return { speedAfter: speedAfter, G: G, kick: kick, arm: arm, push: push, trick: trick, trickAt: trickAt, controls: controls, paint: paint, style: style };
})();
