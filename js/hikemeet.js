// @ts-check
// HIKING SIMULATOR: WHO YOU MEET ON THE TRAIL (owner, Dec 12 2026):
//  - Hikers coming down: one meets you about every 600 steps, give or take 180 (owner, Dec 16 2026: "hikers about
//    every 400 steps, but these can be slightly random", then "something every 150 steps is too much, spread it out"). They walk toward you at your pace, so each passes you once. As one reaches you, buttons pop up over the picture: Slap and Wave for the first one of a
//    hike, then one from a pool in turn and Wave (owner, Dec 13 and 16 2026; the lists and animations are in js/hikechat.js). A slap knocks them back a
//    step, and then you get told off (owner: "that is very bad trail etiquette"). Only while you're walking.
//  - Animals (js/hikeart.js, about one every 800 steps, give or take, never within about 120 steps of a hiker): every one asks (owner, Dec 16 2026). The bear's "Ask for a
//    ride" gallops you 250 steps over 7 seconds; "Feed it" gets a telling-off.
// Taps do nothing while a question is up: the step buttons grey out and the choices sit at the top, away from them. Who you've met is kept on screen only (a reload asks again).
var HikeMeet = (function () {
  "use strict";
  var h = U.h, ACT_S = 1.6, BEAR_STEPS = 250, BEAR_S = 7; // ACT_S = how long a slap lasts (js/hikechat.js has the rest); the bear ride (owner, Dec 12 2026: "needs to last longer"; numbers Claude's)
  var GAP = 1000 * 5280 / HikeSim.STEPS_PER_MILE, SPAN = 2 * GAP; // hikers about every 1,000 steps, give or take 200 (owner, Dec 17 2026: "Hiker: every 1,000 ... plus or minus"; was 600); SPAN = ft between their starts
  var NEAR = 40; // a passer stops this many feet ahead of you while you choose

  /** Where you'd meet hiker i (ft along the trail), or -1 if that stretch has nobody. @param {number} i */
  function meetAt(i) {
    var meet = (i + 0.5 + (HikeArt.noise(i + 0.15) - 0.5) * 0.4) * GAP; // ±200 steps, so two in a row are 600 to 1,400 apart
    return i < 0 || meet < 150 ? -1 : meet;
  }
  /** Where hiker i starts coming down (ft along the trail), or -1 if that stretch has nobody. @param {number} i */
  function passer(i) { var m = meetAt(i); return m < 0 ? -1 : 2 * m + NEAR; }

  // The hikers coming down, drawn facing you, a little smaller (further off the trail). meet = the one you're
  // slapping or waving at, t seconds in.
  /** @param {SceneView} v @param {number} step @param {number} end @param {{ kind: string, i: number, choice: string, t: number } | null} meet */
  function passers(v, step, end, meet) {
    var VIEW = 320;
    for (var i = Math.floor(2 * (v.ftNow - VIEW) / SPAN); i <= 2 * (v.ftNow + VIEW) / SPAN + 1; i++) {
      var start = passer(i), at = start - v.ftNow; // where it is now
      if (meet && meet.kind === "passer" && meet.i === i) at = stand(i, v.ftNow);
      if (start < 0 || at < 0 || at > end || Math.abs(at - v.ftNow) > VIEW || Math.abs(at - v.ftNow) < 4) continue;
      var p = v.xy(at), gr = (HikeSim.groundAt(v.r, (at + 10) / 5280) - HikeSim.groundAt(v.r, (at - 10) / 5280)) / 20 * 100;
      var w = HikeWorld.passer(i, at); if (w.gone) continue; // eaten by the T. rex, or up on the mule (js/hikeworld.js)
      var mine = meet && meet.kind === "passer" && meet.i === i ? meet : null, g = v.g;
      var c = mine ? HikeChat.find("passer", mine.choice) : undefined, o = c && c.them && mine ? HikeChat.them(c.them, mine.t) : {};
      if (!mine && at - v.ftNow < 70) { // Tuxedo: they bow as they pass; Crown: they wave first (js/hikepseudo.js)
        var gt = HikePseudo.greet();
        if (gt.bow || gt.wave) { o = gt.bow ? { bow: gt.bow } : { wave: true }; mine = { kind: "passer", i: i, choice: "", t: 0.25 + (performance.now() / 1000) % 1.6 }; }
        else if (HikeGear.look().pack === "carrier" && at - v.ftNow > -20) { HikeSecrets3.waved(); o = { wave: true }; mine = { kind: "passer", i: i, choice: "", t: 0.25 + (performance.now() / 1000) % 1.6 }; } // the baby waves and they wave back (hidden extra 45)
      }
      var five = mine && c && c.them === "five" ? HikeChat.fiveTo(g, v.xy(v.ftNow), p, mine.t) : undefined; // the high five: where the hands meet
      var up = HikeSecrets2.lift(i + 0.5) + HikeSecrets5.stomp(i); // the UFO takes them / Gravity off floats them; a fallen log they step over; stomping along to your song (hidden extras 12, 14, 3, 34)
      g.save(); g.translate(p[0], p[1]); HikeSecrets2.beam(g, up); g.translate(0, -up); if (up) g.rotate(HikeSecrets2.turn(i));
      g.scale(-0.9, 0.9); g.translate(o.dx || 0, -(o.lift || 0) - w.lift - HikeSecrets2.over(at) * v.px / 0.9);
      HikeSecrets5.mark(g, "passer", i, 0, -40, 30, at); // tap them 3 times and they drop a snack (hidden extra 38)
      if (mine && c && c.them === "knocked") { // knocked back after the hand lands (0.55 s), then straightens up
        var k = mine.t < 0.55 ? 0 : mine.t < 0.75 ? (mine.t - 0.55) / 0.2 : Math.max(0, 1 - (mine.t - 0.75) / 0.85);
        g.rotate(-0.45 * k);
        if (mine.t > 0.5 && mine.t < 1.1) star(g, 4, -50);
      }
      
      var arm = mine && o.wave && mine.t > 0.25 ? { kind: "wave", t: mine.t - 0.25 } : mine && o.arm ? { kind: o.arm, t: mine.t, to: o.arm === "five" ? five : undefined } : undefined;
      g.save(); if (w.size < 1) { g.translate(0, -44); g.scale(w.size, w.size); g.translate(0, 44); } // swallowed: shrinking into the jaws (they stay full size)
      if (o.bow) HikeHiker.bend(o.bow); // bowing: bends at the waist, legs stay put (owner, Dec 19 2026)
      HikeHiker.hiker(g, o.cheer || o.bow ? 0 : -gr, o.pose !== undefined ? o.pose : step + i, !!o.cheer, undefined, arm);
      g.restore();
      w.over(g, (at - v.ftNow) * v.px / 0.9); // golf club and ball, inner tube, the T. rex's jaws (reaching back to you)
      g.restore();
    }
  }
  // Dance party (owner, Dec 12 2026: "add the option for dance party"): both of you bounce with your arms up, feet
  // swapping four times a second, and music notes float up between you. Notes are black.
  /** how high a dancer is off the ground, t seconds in @param {number} t */
  function bounce(t) { return Math.abs(Math.sin(t * Math.PI * 2)) * 7; }
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y ground between the two dancers @param {number} t */
  function notes(g, x, y, t) {
    var cols = ["#000000"]; // black (owner, Dec 17 2026: coloured dots only where they mean something)
    g.save(); g.lineWidth = 1.6;
    for (var i = 0; i < 6; i++) {
      var f = ((t * 0.5 + i / 6) % 1), nx = x + Math.sin(f * 6 + i) * 22, ny = y - 30 - f * 90;
      g.globalAlpha = Math.min(1, (1 - f) * 2); g.fillStyle = g.strokeStyle = cols[0];
      g.beginPath(); g.ellipse(nx, ny, 3.4, 2.6, -0.4, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(nx + 3, ny - 1); g.lineTo(nx + 3, ny - 14); g.lineTo(nx + 8, ny - 11); g.stroke();
    }
    g.restore();
  }
  // A little burst where the slap lands.
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y */
  function star(g, x, y) {
    g.save(); g.strokeStyle = "#000"; g.lineWidth = 1.6; g.lineCap = "round"; g.beginPath();
    for (var a = 0; a < 8; a++) { var c = Math.cos(a * Math.PI / 4), s = Math.sin(a * Math.PI / 4); g.moveTo(x + c * 6, y + s * 6); g.lineTo(x + c * 12, y + s * 12); }
    g.stroke(); g.restore();
  }

  /** where hiker i stands while you meet (ft): never closer than NEAR, so the two of you don't overlap
   * @param {number} i @param {number} ftNow */
  function stand(i, ftNow) { return Math.max(passer(i) - ftNow, ftNow + NEAR); }
  /** feet along the trail at a step @param {Parts} p @param {number} step */
  function ftAt(p, step) { return HikeSim.at(p.r, step).mi * 5280; }

  // After each move: does anyone stop you? from / to = steps before and after.
  /** @param {Parts} p @param {number} from @param {number} to */
  function check(p, from, to) {
    // owner, Dec 17 2026: "not interactions with either when using a peak powerup": nobody stops you while one is
    // going (switches like Tiny mode and Moonwalk included); whoever you pass then just walks on by
    if (p.meet || HikePowers.using(p) || to <= from || to >= p.r.steps) return; // only while you're walking (owner, Dec 12 2026)
    /** @type {Record<string, boolean>} */ var met = p.met = p.met || {};
    var a = ftAt(p, from), b = ftAt(p, to);
    for (var i = Math.floor(2 * a / SPAN) - 1; i <= 2 * b / SPAN + 1; i++) {
      var start = passer(i), gap = start - 2 * b; // how far ahead they are now
      if (start < 0 || met["p" + i] || (start - NEAR) / 2 > b) continue;
      met["p" + i] = true;
      if (gap > 16 && (start - NEAR) / 2 > a) return ask(p, { kind: "passer", i: i }); // only if they're still in front of you
    }
    // sea creatures ask too, with their own choices (owner, Dec 19 2026; js/hikechat.js SEA); no shark rides
    HikeArt.critters(a, b + 45).forEach(function (x) {
      if (p.meet || met["a" + x.i] || x.at - b > 45 || (p.gone || []).indexOf(x.i) >= 0) return;
      met["a" + x.i] = true;
      // every animal asks (owner, Dec 16 2026: "Animals about every 300 steps"; js/hikeart.js spaces them)
      // Pack llama: it spits, so no animal stops you; Baby moose: moose are family and just bow (js/hikepseudo.js)
      if (HikePseudo.on("llama") || (x.kind === "moose" && HikePseudo.on("babymoose"))) return;
      if (x.at > b + 22) ask(p, { kind: x.kind, i: x.i });
    });
  }

  /** grey out the Left / Right / Hop / pedal buttons while a question is up @param {boolean} on */
  function pause(on) { var f = document.querySelector(".hike-feet"); if (f) f.classList.toggle("asking", on); }

  // The question over the picture: two buttons, nothing else moves.
  /** @param {Parts} p @param {{ kind: string, i: number }} m */
  function ask(p, m) {
    var pad = p.scene.parentElement;
    if (!pad) return;
    var opts = HikeChat.options(m.kind, m.i, m.kind === "passer" && !p.passed);
    if (m.kind === "passer") p.passed = true;
    p.meet = { kind: m.kind, i: m.i, choice: "", t0: 0 };
    HikeSecrets4.met(m.kind); // the animals you've met come to your 46th summit party (hidden extra 33)
    /** @param {Chat} c */
    function pick(c) {
      box.remove();
      if (!p.meet) return;
      p.meet.choice = c.id; p.meet.t0 = performance.now(); HikePseudo.heard(c.label); // the parrot repeats it
      (function frame() {
        if (!p.scene.isConnected || !p.meet) return;
        if (performance.now() - p.meet.t0 >= c.secs * 1000) {
          p.meet = undefined;
          if (c.id === "big" && m.kind === "bear") p.gone = (p.gone || []).concat(m.i); // it doesn't come back (owner, Dec 17 2026)
          if (c.id === "ride" && m.kind === "bear") { p.gone = (p.gone || []).concat(m.i); HikePowers.ride(p, "bear", "bear", BEAR_STEPS, BEAR_S); return; } // asked, "Sure.": off you go
          HikePowers.redraw(p); if (c.id === "slap") scold(); if (c.id === "apple" || (m.kind === "chipmunk" && c.id === "mix") || c.id === "crumbs") wild(m.kind); if (c.id === "feed") feed(); return;
        }
        HikePowers.redraw(p); requestAnimationFrame(frame);
      })();
    }
    // owner, Dec 12 2026: "Scold the user for selecting slap the other hiker, that is very bad trail etiquette"
    function scold() {
      var close = HikeSheet.pop("Really?", h("div", null,
        h("p", null, "You slapped a hiker coming down the trail. That is very bad trail etiquette. Uphill hikers have the right of way, and nobody has the right to slap."),
        h("button", { type: "button", class: "btn wide", onclick: function () { close(); } }, "Sorry")));
    }
    // Feeding a deer an apple (owner, Dec 17 2026: "a pop-up scolding them to not feed the wildlife"), and any animal
    // you feed (owner, Dec 17 2026: "Don't forget to scold the hiker for feeding any of the animals"): the chipmunk's
    // trail mix and the birds' crumbs too. Wording is Claude's.
    /** @param {string} kind */
    function wild(kind) {
      var end = kind === "chipmunk" ? "Even trail mix. Salty people snacks are bad for chipmunks, and fed ones get bold." :
        kind === "birds" ? "Even crumbs. Bread and crumbs are junk food for birds." : "Even an apple. Enjoy the deer from a distance.";
      var close = HikeSheet.pop("Don't feed the wildlife", h("div", null,
        h("p", null, "Wild animals that get fed by people stop finding their own food and start hanging around trails and roads. " + end),
        h("button", { type: "button", class: "btn wide", onclick: function () { close(); } }, "Sorry")));
    }
    // Feeding a bear: same idea (owner approved, Dec 13 2026), after the feeding plays (owner, Dec 17 2026)
    function feed() {
      var close = HikeSheet.pop("No!", h("div", null,
        h("p", null, "Never feed a bear. A bear that gets people food keeps coming back for more, and that usually ends badly for the bear. Keep your food in a bear canister."),
        h("button", { type: "button", class: "btn wide", onclick: function () { close(); } }, "Sorry")));
    }
    var box = h("div", { class: "hike-ask", role: "dialog", "aria-label": HikeChat.question(m.kind) }, h("p", null, HikeChat.question(m.kind)),
      h("div", null, opts.map(function (c) {
        var b = h("button", { type: "button", class: "hike-ask-btn no-swipe" }, c.label);
        b.addEventListener("click", function () { pause(false); pick(c); });
        return b;
      })));
    // owner, Dec 16 2026: rapid Left/Right taps landed on the choices the moment they popped up. "Just pause the
    // tapping buttons until the interaction choice is selected. Move the interaction option above": the choices sit
    // at the top of the picture, and the step buttons grey out and take no taps until one is picked.
    pause(true);
    pad.appendChild(box);
    HikePowers.redraw(p);
  }

  /** what the side view needs to know about a slap or wave in progress @param {Parts} p */
  function now(p) {
    var m = p.meet;
    return m && m.choice ? { kind: m.kind, i: m.i, choice: m.choice, t: (performance.now() - m.t0) / 1000 } : null;
  }

  // Demo (js/hikedemo.js, "Passing hiker" / "Bear"): the step just before the next one you'd meet, or -1.
  /** @param {Parts} p @param {"hiker" | "bear"} kind */
  function next(p, kind) {
    var a = ftAt(p, p.game.steps) + 40, end = p.r.miles * 5280, ft = -1;
    if (kind === "bear") { var b = HikeArt.bears(a + 40, end)[0]; if (b) ft = b.at - 36; }
    else for (var i = Math.floor(2 * a / SPAN); i < 2 * end / SPAN + 2 && ft < 0; i++) { var s = passer(i); if (s >= 0 && (s - NEAR) / 2 > a && (s - NEAR) / 2 < end - 50) ft = (s - NEAR) / 2; }
    return ft < 0 ? -1 : Math.ceil(ft / end * p.r.steps);
  }

  return { meetAt: meetAt, GAP: GAP, stand: stand, passers: passers, check: check, now: now, next: next, ACT_S: ACT_S, bounce: bounce, notes: notes };
})();
