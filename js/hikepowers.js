// @ts-check
// HIKING SIMULATOR: CHEAT CODES IN THE GAME (owner, Dec 12 2026). The buttons under the step buttons, one per cheat code
// chosen on the Customize page (js/hikegear.js, list in js/hikeitems.js), and what they do:
//  - Only one on at a time (owner): turning one on turns the others off.
//  - Switches (Black flies, Bunny hop, Bigfoot, Party time) stay on until tapped off.
//  - Buttons (speed boosts, rides, Helicopter) can be used again 30 seconds after they end. The time shows as a line
//    round the button (owner, Dec 12 2026): a white line running out while a boost runs, then the black line loading.
//  - Rides: the Moose friend, the Friendly stranger's piggyback, the Helicopter (js/hikeextras.js draws them).
//  - The explanation of the one just turned on shows under the buttons (owner).
// The game (js/screens/hike.js) hands over its draw / move / save / finish with bind().
var HikePowers = (function () {
  "use strict";
  var h = U.h, WAIT_MS = 30000;
  /** @typedef {{ draw: (p: Parts) => void, move: (p: Parts, k: number) => void, save: (g: Game) => void, finish: (g: Game, r: NonNullable<ReturnType<typeof HikeSim.route>>) => void }} Ctl */
  /** @type {Ctl | null} */ var ctl = null;
  /** @param {Ctl} c */
  function bind(c) { ctl = c; }
  /** @returns {Ctl} */
  function C() { if (!ctl) throw new Error("HikePowers not bound"); return ctl; }

  /** seconds (rounded up) until t, or 0 @param {number | undefined} t */
  function left(t) { return t ? Math.max(0, Math.ceil((t - Date.now()) / 1000)) : 0; }
  /** a speed boost is running @param {Game} game */
  function live(game) { return !!(game.boostEnd && game.boostEnd > Date.now()); }

  // The buttons, the Hop button and the explanation. Cheap to call often: it only rebuilds when something changed.
  /** @param {Parts} p */
  function buttons(p) {
    var game = p.game, bunny = HikeGear.on("bunny");
    if (p.feet) {
      var next = game.foot === "L" ? "R" : game.foot === "R" ? "L" : "";
      p.feet.querySelectorAll("[data-foot]").forEach(function (b) { b.classList.toggle("next", !!next && b.getAttribute("data-foot") === next); });
      p.feet.classList.toggle("hopping", bunny); // Bunny hop: one Hop button instead of the two feet (owner)
    }
    if (!p.powers) return;
    var box = p.powers, run = live(game), wait = game.wait || {};
    var mine = HikeGear.powers().filter(function (k) { return HikeGear.ready(k); }); // unlocked and chosen on Customize
    /** @param {Power} k */
    function isOn(k) { return k.kind === "switch" ? HikeGear.on(k.id) : (run && game.boostId === k.id) || (!!p.carry && p.carry.id === k.id); }
    var said = mine.filter(function (k) { return k.id === p.said && isOn(k); })[0];
    /** "run" = a speed boost or ride going, "rest" = waiting to be usable again, "" = ready @param {Power} k */
    function phase(k) { return run && game.boostId === k.id ? "run" : !isOn(k) && left(wait[k.id]) > 0 ? "rest" : ""; }
    var want = mine.map(function (k) { return k.id + (isOn(k) ? "+" : "") + phase(k); }).join(",") + (p.carry || p.float ? ",busy" : "") + "|" + (said ? said.id : "");
    if (box.dataset.want === want) return; // nothing changed: leave the buttons alone (no seconds shown, so they never change size)
    box.dataset.want = want;
    if (p.what) p.what.textContent = said ? said.what : "";
    U.clear(box);
    if (mine.length) box.appendChild(h("p", { class: "hike-powers-h" }, "Cheat codes"));
    mine.forEach(function (k) {
      var on = isOn(k), ph = phase(k);
      var b = h("button", { type: "button", class: "hike-power" + (on ? " on" : "") + (k.cheat ? " cheat" : ""), "aria-pressed": k.kind === "switch" ? String(on) : null,
        disabled: ph === "rest" || !!p.carry || !!p.float || (on && k.kind === "button"),
        onclick: function () { p.said = k.id; use(p, k); } }, k.name);
      box.appendChild(b);
      // The time shows as a line running round the button (owner, Dec 12 2026: "Instead of countdown ... just load the
      // black line around the button"): while a boost runs, a white line runs out; while resting, the black line loads.
      var drawn = ph === "run" ? ring(b, k.secs * 1000, (game.boostEnd || 0) - Date.now(), true) :
        ph === "rest" ? ring(b, WAIT_MS, (wait[k.id] || 0) - Date.now(), false) : true;
      if (!drawn) box.dataset.want = ""; // not on screen yet: try again on the next tick
    });
  }
  // A line round the button's edge that fills (or empties) over total ms, with ms left to go. Plain CSS animation,
  // so it moves smoothly without redrawing the buttons.
  /** @param {HTMLElement} b @param {number} total @param {number} ms @param {boolean} drain @returns {boolean} drawn */
  function ring(b, total, ms, drain) {
    var r = b.getBoundingClientRect(), w = r.width, ht = r.height, NS = "http://www.w3.org/2000/svg";
    if (!w || !ht) return false;
    var svg = document.createElementNS(NS, "svg"), rect = /** @type {SVGRectElement} */ (document.createElementNS(NS, "rect"));
    svg.setAttribute("class", "hike-ring" + (drain ? " drain" : "")); svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("viewBox", "0 0 " + w + " " + ht);
    rect.setAttribute("x", "1"); rect.setAttribute("y", "1"); rect.setAttribute("width", String(w - 2)); rect.setAttribute("height", String(ht - 2));
    rect.setAttribute("rx", String((ht - 2) / 2)); rect.setAttribute("pathLength", "100");
    rect.style.animationDuration = total + "ms";
    rect.style.animationDelay = -Math.max(0, Math.min(total, total - ms)) + "ms";
    svg.appendChild(rect); b.appendChild(svg);
    return true;
  }

  // Tapping a cheat code: everything else goes off first (one at a time).
  /** @param {Parts} p @param {Power} k */
  function use(p, k) {
    var game = p.game, c = C();
    if (k.kind === "switch") {
      var was = HikeGear.on(k.id);
      stopBoost(game);
      HikeGear.setOn(k.id, !was);
      c.save(game); c.draw(p);
      return;
    }
    HikeGear.setOn("", false); stopBoost(game);
    if (k.id === "heli") heli(p);
    else if (k.ride) carry(p, k.ride.kind, k.id, k.ride.steps, k.ride.secs);
    else { // a speed boost: k.mult steps a tap for k.secs, then 30 seconds' rest
      game.boost = k.mult; game.boostId = k.id; game.boostEnd = Date.now() + k.secs * 1000;
      rest(game, k.id, game.boostEnd);
    }
    c.save(game); c.draw(p);
  }
  /** end a running speed boost now (its rest starts now) @param {Game} game */
  function stopBoost(game) {
    if (!live(game) || !game.boostId) return;
    game.boostEnd = Date.now(); rest(game, game.boostId, game.boostEnd);
  }
  /** @param {Game} game @param {string} id @param {number} from when it ended (ms) */
  function rest(game, id, from) { game.wait = Object.assign({}, game.wait || {}); game.wait[id] = from + WAIT_MS; }

  // Carried along n steps in secs seconds: the Moose friend, the Friendly stranger, a bear (js/hikemeet.js), the
  // Helicopter (js/hikeheli.js says when in its flight the steps go by). Taps do nothing meanwhile.
  /** @param {Parts} p @param {string} kind @param {string} id @param {number} n @param {number} secs */
  function carry(p, kind, id, n, secs) {
    var t0 = performance.now(), from = p.game.steps, c = C();
    p.carry = { kind: kind, id: id, frac: 0 };
    (function frame() {
      if (!p.scene.isConnected) { p.carry = undefined; return; }
      var f = Math.min(1, (performance.now() - t0) / (secs * 1000)), go = kind === "heli" ? HikeHeli.go(f) : f;
      p.carry = { kind: kind, id: id, frac: f };
      var want = Math.min(p.r.steps, from + Math.round(n * go));
      if (want > p.game.steps) c.move(p, want - p.game.steps); else c.draw(p);
      if (f < 1) { requestAnimationFrame(frame); return; }
      p.carry = undefined; rest(p.game, id, Date.now()); c.save(p.game); c.draw(p);
      if (p.game.steps >= p.r.steps) c.finish(p.game, p.r);
    })();
  }
  // Helicopter: straight to the next summit (or the car after the last one). The only cheat code that stops the hike
  // counting for the badge (owner).
  /** @param {Parts} p */
  function heli(p) {
    /** @param {{ mi: number }} x */
    function at(x) { return Math.ceil(p.r.steps * x.mi / p.r.miles - 1e-9); }
    var next = p.r.peaks.map(at).filter(function (k) { return k > p.game.steps; }).sort(function (a, b) { return a - b; })[0];
    p.game.cheat = true;
    carry(p, "heli", "heli", (next || p.r.steps) - p.game.steps, HikeHeli.S);
  }
  // Balloon pack (js/hikeballoon.js): float up, zoom out, a bird pops the balloons, back down. No steps change.
  /** @param {Parts} p */
  function floatAway(p) {
    var c = C();
    p.game.popped = true; c.save(p.game);
    p.float = performance.now();
    (function frame() {
      if (!p.scene.isConnected) return;
      if (performance.now() - (p.float || 0) >= HikeBalloon.FLOAT_S * 1000) { p.float = 0; c.draw(p); return; }
      c.draw(p); requestAnimationFrame(frame);
    })();
  }
  // One bunny hop: plays for half a second.
  /** @param {Parts} p */
  function hop(p) {
    var c = C();
    p.hop = performance.now();
    (function frame() {
      if (!p.scene.isConnected) return;
      c.draw(p);
      if (performance.now() - (p.hop || 0) < 520) requestAnimationFrame(frame); else { p.hop = 0; c.draw(p); }
    })();
  }

  /** redraw the picture (js/hikemeet.js) @param {Parts} p */
  function redraw(p) { C().draw(p); }

  return { bind: bind, buttons: buttons, floatAway: floatAway, hop: hop, live: live, ride: carry, redraw: redraw };
})();
