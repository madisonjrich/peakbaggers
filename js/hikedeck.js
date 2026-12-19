// @ts-check
// HIKING SIMULATOR: BOARDS, SKATES AND THE SCOOTER, with real controls (owner's Excel notes, Dec 17 2026):
//  - Rollerblades / Ice skates: "Left/Right skate buttons, Coast above, Trick above that (jump 360). Look like skating.
//    5 s starts on first action."
//  - Skateboard / Snowboard: "Pump, Coast, Kickflip; 5 s starts on first action; Coast goes downhill (maybe backwards)."
//  - Scooter: "Push; Trick button jumps and spins the scooter round under you."
// Picking it (the small button) puts you on it and its buttons take the place of Left / Right (owner, Dec 17 2026); its
// 5 s start with your first push, coast or trick. Pick something else (or tap it again) and you step off. No step limit
// (tapping, owner Dec 17 2026). Each push or stride: the Power-up's mult steps; a trick: 2 steps; Coast: hold it, and you roll with the
// slope, at most 10 steps a second, backwards uphill (Claude's numbers).
/** @typedef {{ id: string, look: string, mult: number, end: number, armed: number, trickAt?: number, coast?: boolean, side?: "L" | "R", owed?: number }} Deck */
var HikeDeck = (function () {
  "use strict";
  var KICK_MS = 420, kickAt0 = 0; // a push's kick, start time of the last one (Claude's length)
  /** 0..1 through the last push's kick on a board, or -1 */
  function kick() { var t = (performance.now() - kickAt0) / KICK_MS; return kickAt0 && t < 1 ? t : -1; }
  var TRICK_MS = 600, HOLD_MS = 300; // HOLD_MS: Push held this long starts a coast (Claude's number)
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
  /** the first push, coast or trick starts its 5 s @param {Parts} p @param {Deck} d */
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
  }
  /** a push or a skating stride @param {Parts} p @param {"L" | "R"} [side] @param {number} [pid] the finger (pointerId) */
  function push(p, side, pid) {
    var d = p.deck;
    if (!d || HikePowers.held(p)) return; // pushing goes on during a trick (owner, Dec 19 2026: "trick should not stop forward progress")
    if (side) { if (d.side === side) return; d.side = side; } // skates: Left and Right take turns, like walking
    start(p, d);
    HikePowers.kit.tap(p, d.mult);
    if (style(d.look) !== "skate") { // a push (skateboard, snowboard, scooter): your back foot kicks the trail (owner, Dec 18 2026: "Add a push animation for the skateboard")
      var t0 = kickAt0 = performance.now();
      (function frame() { if (!p.scene.isConnected || p.deck !== d || kickAt0 !== t0) return; HikePowers.redraw(p); if (performance.now() - t0 < KICK_MS) requestAnimationFrame(frame); })();
    }
    // No Coast button on any of them (owner, Dec 17 2026: "Get rid of the coast button or anything else that has the
    // coast button. Just holding the action coasts. After you start"): a push or stride held past HOLD_MS coasts.
    var t = setTimeout(function () { if (p.deck === d) coast(p, pid); }, HOLD_MS);
    HikePowers.kit.lift(pid, function () { clearTimeout(t); });
  }
  /** Coast: held. Only lifting that same finger ends it, so a Trick tapped with another finger keeps you rolling
   * (owner, Dec 19 2026). @param {Parts} p @param {number} [pid] */
  function coast(p, pid) {
    var d0 = p.deck;
    if (!d0 || HikePowers.held(p) || d0.coast) return; // the scooter coasts too (owner, Dec 19 2026)
    var d = d0; start(p, d); d.coast = true; paint(p); // the button now says Coast (owner, Dec 19 2026)
    HikePowers.kit.lift(pid, function () { d.coast = false; paint(p); });
    HikePowers.kit.glide(p, function () { return Math.max(-10, Math.min(10, -HikeSim.at(p.r, p.game.steps).grade * 1.5)); },
      function () { return p.deck === d && !!d.coast; }, function () { p.deck = undefined; HikePowers.kit.save(p); HikePowers.redraw(p); }, pid);
  }
  /** a trick: a jump and a spin (skates), a kickflip (boards), the scooter spun round under you @param {Parts} p */
  function trick(p) {
    var d = p.deck;
    if (!d || HikePowers.held(p) || busyTrick(d)) return;
    start(p, d);
    var t0 = d.trickAt = performance.now();
    (function frame() { if (!p.scene.isConnected || p.deck !== d) return; HikePowers.redraw(p); if (performance.now() - t0 < TRICK_MS) requestAnimationFrame(frame); })();
    HikePowers.kit.tap(p, 2); // 2 steps (owner, Dec 17 2026: "Reduce most of the step power-ups to 2-to-1 steps")
  }
  /** @param {Deck} d */
  function busyTrick(d) { return !!d.trickAt && performance.now() - d.trickAt < TRICK_MS; }
  /** 0..1 through a trick, or -1 @param {Parts} p */
  function trickAt(p) { var d = p.deck; return d && d.trickAt && performance.now() - d.trickAt < TRICK_MS ? (performance.now() - d.trickAt) / TRICK_MS : -1; }

  /** The controls (js/screens/hike.js puts them in the feet box): Trick, Coast and Push, each shown by CSS for its style.
   * @param {Parts} p @returns {HTMLElement[]} */
  function controls(p) {
    var h = U.h;
    var tr = h("button", { type: "button", class: "hike-deck hike-deck-trick no-swipe" }, "Trick");
    tr.addEventListener("pointerdown", function (e) { e.preventDefault(); trick(p); });
    var co = h("button", { type: "button", class: "hike-deck hike-deck-coast no-swipe" }, "Coast");
    co.addEventListener("pointerdown", function (e) { e.preventDefault(); coast(p, e.pointerId); });
    var pu = h("button", { type: "button", class: "hike-deck hike-deck-push no-swipe" }, h("span", { class: "hike-fill", "aria-hidden": "true" }), h("span", { class: "hike-lbl" }, "Pump"));
    pu.addEventListener("pointerdown", function (e) { e.preventDefault(); push(p, undefined, e.pointerId); }); // held: coasts (push())
    return [tr, co, pu];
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
    var pw = d.coast ? "Coast" : pushWord(d.look); // held past HOLD_MS: says Coast while you coast (owner, Dec 19 2026: "change action button to coast after .3 sec hold")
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

  return { kick: kick, arm: arm, push: push, coast: coast, trick: trick, trickAt: trickAt, controls: controls, paint: paint, style: style };
})();
