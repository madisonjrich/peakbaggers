// @ts-check
// HIKING SIMULATOR: WHO YOU MEET ON THE TRAIL (owner, Dec 12 2026):
//  - Hikers coming down (about one in three 900 ft stretches sends one your way; they walk toward you at your pace, so
//    each one passes you once). As one reaches you a question pops up over the picture: "Slap or wave?" Either way
//    you do it (owner: "provide animation for both"): a wave gets a wave back; a slap knocks them back a step, and
//    then you get told off (owner: "that is very bad trail etiquette"). Only while you're walking (no cheat code going).
//  - Black bears (js/hikeart.js puts them by the trail): "Ask for a ride?" Yes = the bear gallops you 50 steps.
// Taps do nothing while a question is up. Who you've met is kept on screen only (a reload asks again).
var HikeMeet = (function () {
  "use strict";
  var h = U.h, ACT_S = 1.6, BEAR_STEPS = 50, BEAR_S = 2; // the slap or wave lasts ACT_S seconds; the bear ride (Claude's calls)
  var NEAR = 26; // a passer stops this many feet ahead of you while you choose

  /** Where hiker i starts coming down (ft along the trail), or -1 if that stretch has nobody. @param {number} i */
  function passer(i) {
    var start = i * 900 + HikeArt.noise(i + 0.15) * 500;
    return HikeArt.noise(i + 0.71) > 0.33 || start < 300 ? -1 : start;
  }

  // The hikers coming down, drawn facing you, a little smaller (further off the trail). meet = the one you're
  // slapping or waving at, t seconds in.
  /** @param {SceneView} v @param {number} step @param {number} end @param {{ i: number, choice: string, t: number } | null} meet */
  function passers(v, step, end, meet) {
    var VIEW = 320;
    for (var i = Math.floor(2 * (v.ftNow - VIEW) / 900); i <= 2 * (v.ftNow + VIEW) / 900 + 1; i++) {
      var start = passer(i), at = start - v.ftNow; // where it is now
      if (start < 0 || at < 0 || at > end || Math.abs(at - v.ftNow) > VIEW || Math.abs(at - v.ftNow) < 4) continue;
      var p = v.xy(at), gr = (HikeSim.groundAt(v.r, (at + 10) / 5280) - HikeSim.groundAt(v.r, (at - 10) / 5280)) / 20 * 100;
      var mine = meet && meet.i === i ? meet : null, g = v.g;
      g.save(); g.translate(p[0], p[1]); g.scale(-0.9, 0.9);
      if (mine && mine.choice === "slap") { // knocked back after the hand lands (0.55 s), then straightens up
        var k = mine.t < 0.55 ? 0 : mine.t < 0.75 ? (mine.t - 0.55) / 0.2 : Math.max(0, 1 - (mine.t - 0.75) / 0.85);
        g.rotate(-0.45 * k);
        if (mine.t > 0.5 && mine.t < 1.1) star(g, 4, -50);
      }
      HikeHiker.hiker(g, -gr, step + i, false, undefined, mine && mine.choice === "wave" && mine.t > 0.25 ? { kind: "wave", t: mine.t - 0.25 } : undefined);
      g.restore();
    }
  }
  // A little burst where the slap lands.
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y */
  function star(g, x, y) {
    g.save(); g.strokeStyle = "#000"; g.lineWidth = 1.6; g.lineCap = "round"; g.beginPath();
    for (var a = 0; a < 8; a++) { var c = Math.cos(a * Math.PI / 4), s = Math.sin(a * Math.PI / 4); g.moveTo(x + c * 6, y + s * 6); g.lineTo(x + c * 12, y + s * 12); }
    g.stroke(); g.restore();
  }

  /** feet along the trail at a step @param {Parts} p @param {number} step */
  function ftAt(p, step) { return HikeSim.at(p.r, step).mi * 5280; }

  // After each move: does anyone stop you? from / to = steps before and after.
  /** @param {Parts} p @param {number} from @param {number} to */
  function check(p, from, to) {
    if (p.meet || HikePowers.busy(p) || to <= from || to >= p.r.steps) return; // only while you're walking (owner, Dec 12 2026)
    /** @type {Record<string, boolean>} */ var met = p.met = p.met || {};
    var a = ftAt(p, from), b = ftAt(p, to);
    for (var i = Math.floor(2 * a / 900) - 1; i <= 2 * b / 900 + 1; i++) {
      var start = passer(i), gap = start - 2 * b; // how far ahead they are now
      if (start < 0 || met["p" + i] || (start - NEAR) / 2 > b) continue;
      met["p" + i] = true;
      if (gap > 16 && (start - NEAR) / 2 > a) return ask(p, { kind: "passer", i: i }); // only if they're still in front of you
    }
    if (HikeGear.wearing("snorkel")) return; // a shark won't give you a ride
    HikeArt.bears(a, b + 30).forEach(function (x) {
      if (p.meet || met["b" + x.i] || x.at - b > 30) return;
      met["b" + x.i] = true;
      if (x.at > b + 8) ask(p, { kind: "bear", i: x.i });
    });
  }

  // The question over the picture: two buttons, nothing else moves.
  /** @param {Parts} p @param {{ kind: "passer" | "bear", i: number }} m */
  function ask(p, m) {
    var pad = p.scene.parentElement;
    if (!pad) return;
    p.meet = { kind: m.kind, i: m.i, choice: "", t0: 0 };
    /** @param {string} choice */
    function pick(choice) {
      box.remove();
      if (!p.meet) return;
      if (m.kind === "bear") {
        p.meet = undefined;
        if (choice === "yes") { p.gone = (p.gone || []).concat(m.i); HikePowers.ride(p, "bear", "bear", BEAR_STEPS, BEAR_S); }
        return;
      }
      p.meet.choice = choice; p.meet.t0 = performance.now();
      (function frame() {
        if (!p.scene.isConnected || !p.meet) return;
        if (performance.now() - p.meet.t0 >= ACT_S * 1000) { p.meet = undefined; HikePowers.redraw(p); if (choice === "slap") scold(); return; }
        HikePowers.redraw(p); requestAnimationFrame(frame);
      })();
    }
    // owner, Dec 12 2026: "Scold the user for selecting slap the other hiker, that is very bad trail etiquette"
    function scold() {
      var close = App.sheet("Really?", h("div", null,
        h("p", null, "You slapped a hiker coming down the trail. That is very bad trail etiquette. Uphill hikers have the right of way, and nobody has the right to slap."),
        h("button", { type: "button", class: "btn wide", onclick: function () { close(); } }, "Sorry")));
    }
    /** @param {string} label @param {string} choice */
    function btn(label, choice) {
      var b = h("button", { type: "button", class: "hike-ask-btn no-swipe" }, label);
      b.addEventListener("click", function () { pick(choice); });
      return b;
    }
    var box = m.kind === "bear" ?
      h("div", { class: "hike-ask", role: "dialog", "aria-label": "A bear" }, h("p", null, "Ask for a ride?"), h("div", null, btn("Yes", "yes"), btn("No thanks", "no"))) :
      h("div", { class: "hike-ask", role: "dialog", "aria-label": "A hiker coming down" }, h("p", null, "Slap or wave?"), h("div", null, btn("Slap", "slap"), btn("Wave", "wave")));
    pad.appendChild(box);
    HikePowers.redraw(p);
  }

  /** what the side view needs to know about a slap or wave in progress @param {Parts} p */
  function now(p) {
    var m = p.meet;
    return m && m.kind === "passer" && m.choice ? { i: m.i, choice: m.choice, t: (performance.now() - m.t0) / 1000 } : null;
  }

  // Demo (js/hikedemo.js, "Passing hiker" / "Bear"): the step just before the next one you'd meet, or -1.
  /** @param {Parts} p @param {"hiker" | "bear"} kind */
  function next(p, kind) {
    var a = ftAt(p, p.game.steps) + 40, end = p.r.miles * 5280, ft = -1;
    if (kind === "bear") { var b = HikeArt.bears(a + 20, end)[0]; if (b) ft = b.at - 20; }
    else for (var i = Math.floor(2 * a / 900); i < 2 * end / 900 + 2 && ft < 0; i++) { var s = passer(i); if (s >= 0 && (s - NEAR) / 2 > a && (s - NEAR) / 2 < end - 50) ft = (s - NEAR) / 2; }
    return ft < 0 ? -1 : Math.ceil(ft / end * p.r.steps);
  }

  return { passers: passers, check: check, now: now, next: next, ACT_S: ACT_S };
})();
