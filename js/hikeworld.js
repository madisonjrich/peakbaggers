// @ts-check
// HIKING SIMULATOR: THE WORLD REACTS TO A PEAK POWER-UP (owner's notes in her Excel sheet, Dec 17 2026; lesson L3,
// "the world reacts"):
//  - Dragon: "Light the trees on fire when you pass." Trees under you and just ahead (its breath) burn, smoke, and stay charred.
//  - Bushwhack shortcut: "Knock over all the trees you pass, more debris." A thicket you crash through, plus any trail
//    tree you pass, tips over and stays down.
//  - Golf cart: "Passing hikers hit a golf ball." A hiker coming down swings a club as you near, and the ball flies off.
//  - Pack mule: "Hikers and animals you pass hop on top and ride with you." They hop up and stack on the mule's back.
//  - Parade float: "Hikers run in from the right and stand and wave as you pass."
//  - T. rex: "Eat hikers when you pass them." Lifted up to the jaws, a chomp, gone (cartoon, nothing gory). Whether they
//    come back is a question for the owner; for now they're gone for the rest of that hike.
//  - Boat: "Slope turns into blue waves; inner tubes on animals and hikers you pass."
// What got hit is kept for the hike you're on, on this screen only (a reload puts everything back).
// Shapes, colours, reach and timings are Claude's.
var HikeWorld = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff";
  /** @type {Record<string, { kind: string, t: number }>} */ var hits = {};
  /** @type {unknown} */ var route = null;
  var kind = "", here = 0, was = "", boatEnd = -1e9;
  /** @type {{ at: number, t: number, end?: number, last?: number } | null} */ var parade = null;
  /** ATV: the ranger's spot on the trail (ft), when the ATV started, when you ran him over @type {{ at: number, t: number, hitT?: number } | null} */ var rngr = null; var LEAVE_S = 2.2;
  /** @type {{ at: number, t: number } | null} */ var thicket = null;
  /** @type {{ what: string, i: number }[]} */ var stack = [];
  /** @type {{ at: number, to: number } | null} */ var mow = null;
  // which Peak Power-up hits what, and how near (ft along the trail: + = ahead of you)
  /** @type {Record<string, Record<string, [number, number]>>} */
  var REACH = {
    tree: { dragon: [-20, 90], bushwhack: [-6, 8] },
    passer: { golf: [0, 75], mule: [-4, 26], trex: [-4, 40], boat: [-10, 40] },
    animal: { mule: [-4, 20], boat: [-10, 40] }
  };
  function now() { return performance.now() / 1000; }
  var EAT_S = 1.8; // the T. rex stops this long to pick up and swallow a hiker (Claude's timing)

  /** Each frame, from the scene: what's running (md.carry or a look) and where you are.
   * @param {unknown} r the route @param {string} carry @param {number} ftNow */
  function frame(r, carry, ftNow) {
    if (r !== route) { route = r; hits = {}; parade = null; rngr = null; thicket = null; stack = []; mow = null; }
    if (carry === "mower" && was !== "mower") mow = { at: ftNow, to: ftNow + 30 };
    if (carry === "mower" && mow) mow.to = Math.max(mow.to, ftNow + 30); // the mower is about 30 ft ahead of your boots as drawn
    if (carry === "parade" && was !== "parade") parade = { at: ftNow, t: now() };
    if (carry === "atv" && was !== "atv") rngr = { at: ftNow + 150, t: now() }; // he'll stand 150 ft up the trail (Claude's number)
    if (rngr && !rngr.hitT && ftNow + 14 >= rngr.at) rngr.hitT = now(); // the ATV's front reaches him
    if (was === "parade" && carry !== "parade" && parade) parade.end = now(); // over: they run off to the left
    if (carry === "bushwhack" && was !== "bushwhack") thicket = { at: ftNow, t: now() };
    if (carry === "mule" && was !== "mule") stack = [];
    if (was === "boat" && carry !== "boat") boatEnd = now();
    was = kind = carry; here = ftNow;
  }
  /** Has this thing been hit (now or before)? Marks it if what's running reaches it.
   * @param {string} what @param {number} i @param {number} at ft along the trail */
  function hit(what, i, at) {
    var key = what + ":" + i, r = REACH[what][kind];
    if (!hits[key] && r && at - here >= r[0] && at - here <= r[1]) {
      hits[key] = { kind: kind, t: now() };
      if (kind === "mule") stack.push({ what: what, i: i });
    }
    return hits[key] || null;
  }

  /** @param {CanvasRenderingContext2D} g @param {number} tall @param {number} wide @param {string} col @param {number} tiers */
  function spruce(g, tall, wide, col, tiers) {
    g.strokeStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -tall);
    for (var k = 0; k < tiers; k++) { var y = -tall * (0.25 + k * 0.27), w = wide * (1 - k * 0.28); g.moveTo(-w, y + w * 0.6); g.lineTo(0, y - w * 0.35); g.lineTo(w, y + w * 0.6); }
    g.stroke();
  }
  // Knocked over: a short stump stays, the rest falls forward (the way you're going) and lies there.
  /** @param {CanvasRenderingContext2D} g @param {[number, number]} p @param {number} tall @param {number} wide @param {number} t seconds since it was hit */
  function fallen(g, p, tall, wide, t) {
    var f = Math.min(1, t / 0.5), a = 1.35 * f * f + (f >= 1 ? Math.sin(Math.min(1, (t - 0.5) / 0.3) * Math.PI) * 0.06 : 0), stump = Math.min(6, tall * 0.12);
    g.save(); g.translate(p[0], p[1]); g.strokeStyle = INK; g.lineWidth = 1.5; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -stump); g.moveTo(-2, -stump); g.lineTo(1, -stump - 2); g.lineTo(2, -stump); g.stroke();
    g.translate(0, -stump); g.rotate(a); spruce(g, tall - stump, wide, INK, 3);
    g.restore();
  }
  // On fire for 3 s (flames flicker, no flashing), smoke for a while, then a charred trunk that stays.
  /** @param {CanvasRenderingContext2D} g @param {[number, number]} p @param {number} tall @param {number} wide @param {number} t @param {number} seed */
  function burnt(g, p, tall, wide, t, seed) {
    g.save(); g.translate(p[0], p[1]); g.lineWidth = 1.5; g.lineCap = "round"; g.lineJoin = "round";
    spruce(g, tall, wide, t < 1.5 ? INK : "#3b3b3b", t < 2.5 ? 3 : 2);
    if (t < 3) {
      var grow = Math.min(1, t / 0.4) * (t > 2.4 ? (3 - t) / 0.6 : 1);
      for (var k = 0; k < 7; k++) {
        var y = -tall * (0.15 + 0.12 * k), x = Math.sin(k * 2.1 + seed) * wide * 0.5, s = (5 + (k % 3) * 2) * grow * (0.85 + 0.15 * Math.sin(t * 9 + k));
        g.beginPath(); g.moveTo(x - s * 0.55, y); g.quadraticCurveTo(x - s * 0.5, y - s * 1.2, x, y - s * 2); g.quadraticCurveTo(x + s * 0.5, y - s * 1.2, x + s * 0.55, y); g.closePath();
        g.fillStyle = ["#F07F1A", "#F8BA0F", "#D21219"][k % 3]; g.fill();
      }
    }
    if (t > 1.5 && t < 9) { // smoke drifting up and back
      for (var j = 0; j < 5; j++) { var u = ((t - 1.5) * 0.35 + j / 5) % 1; g.globalAlpha = (1 - u) * 0.4 * Math.min(1, (9 - t) / 2);
        g.fillStyle = "#8a8f96"; g.beginPath(); g.arc(-u * 16 + Math.sin(j + seed) * 4, -tall - u * 50, 3 + u * 9, 0, Math.PI * 2); g.fill(); }
    }
    g.restore();
  }
  /** A tree beside the trail (js/hikedraw.js trees()): draws it if a power-up got it. True = drawn here.
   * @param {CanvasRenderingContext2D} g @param {[number, number]} p @param {number} tall @param {number} wide @param {number} i @param {number} at */
  function tree(g, p, tall, wide, i, at) {
    var h = hit("tree", i, at);
    if (!h) return false;
    if (h.kind === "bushwhack") fallen(g, p, tall, wide, now() - h.t); else burnt(g, p, tall, wide, now() - h.t, i);
    return true;
  }
  // Bushwhack: the thicket you crash straight through, a tree every 13 ft over the 50 steps (~130 ft); each one goes
  // over as you reach it. They stay down for the rest of the hike.
  /** @param {SceneView} v */
  function brush(v) {
    if (!thicket) return;
    for (var k = 0; k < 10; k++) {
      var at = thicket.at + 14 + k * 13, p = v.xy(at), tall = (26 + HikeArt.noise(k + 3.1) * 18) * v.px, h = hit("tree", 9000 + k, at);
      if (Math.abs(at - v.ftNow) > 600) continue;
      if (h) fallen(v.g, p, tall, tall * 0.28, now() - h.t);
      else { v.g.save(); v.g.translate(p[0], p[1]); v.g.lineWidth = 1.5; v.g.lineCap = "round"; spruce(v.g, tall, tall * 0.28, INK, 3); v.g.restore(); }
    }
  }

  /** A hiker coming down (js/hikemeet.js), drawn in their own frame (facing you): what a power-up did to them.
   * Returns "gone" (eaten, or up on the mule), or "" to draw them as usual; draws the extras (club, tube) itself after.
   * size = how big they still are (1; less while the T. rex swallows them).
   * @param {number} i @param {number} at @returns {{ gone: boolean, lift: number, size: number, over: (g: CanvasRenderingContext2D, d?: number) => void }} */
  function passer(i, at) {
    var h = hit("passer", i, at), none = { gone: false, lift: 0, size: 1, over: function () {} };
    if (!h) return none;
    var t = now() - h.t;
    if (h.kind === "trex") { // you stop; the jaws pick them up, chomp twice and they're swallowed (shrink into the mouth)
      if (t > EAT_S) return { gone: true, lift: 0, size: 1, over: none.over };
      var up0 = Math.min(1, t / 0.5), sw = Math.max(0, Math.min(1, (t - 0.9) / (EAT_S - 0.9)));
      return { gone: false, lift: up0 * up0 * (3 - 2 * up0) * 48, size: 1 - sw, over: function (g, d) {
        var gap = t < 0.4 ? 22 : 3 + Math.abs(Math.cos((t - 0.4) * Math.PI * 2.4)) * 16; // open wide, then chomp, chomp
        if (d) { g.save(); g.strokeStyle = "#047A3B"; g.lineCap = "round"; g.lineWidth = 9; g.beginPath(); g.moveTo(16, -44); g.quadraticCurveTo(d * 0.5, -70, d - 40, -56); g.stroke(); g.restore(); } // its neck, stretched out from you
        chomp(g, 0, -44, gap);
      } };
    }
    if (h.kind === "mule") return t > 0.45 ? { gone: true, lift: 0, size: 1, over: none.over } : { gone: false, lift: Math.sin(Math.min(1, t / 0.45) * Math.PI) * 30, size: 1, over: none.over };
    if (h.kind === "boat") return { gone: false, lift: 0, size: 1, over: function (g) { tube(g, -21, 12) } };
    return { gone: false, lift: 0, size: 1, over: function (g) { golf(g, t); } };
  }
  /** An animal (js/hikeart.js), in its own frame: true = it's up on the mule now (don't draw it by the trail).
   * Draws its inner tube after (call over()). @param {number} i @param {number} at @param {number} k its scale */
  function animal(i, at, k) {
    var h = hit("animal", i, at);
    return { gone: !!h && h.kind === "mule", over: function (/** @type {CanvasRenderingContext2D} */ g) { if (h && h.kind === "boat") tube(g, -12 * k, 13 * k); } };
  }
  // A red-and-white inner tube round the middle
  /** @param {CanvasRenderingContext2D} g @param {number} y @param {number} r */
  function tube(g, y, r) {
    g.save(); g.lineWidth = 4.5; g.lineCap = "butt";
    for (var s = 0; s < 6; s++) { g.strokeStyle = s % 2 ? PAPER : "#D21219"; g.beginPath(); g.ellipse(0, y, r, r * 0.35, 0, s * Math.PI / 3, (s + 1) * Math.PI / 3); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = 0.8; g.beginPath(); g.ellipse(0, y, r + 2.3, r * 0.35 + 2.3, 0, 0, Math.PI * 2); g.stroke();
    g.restore();
  }
  // A golf swing (club back, through, follow-through) and the ball flying off up the trail behind them. In the
  // passer's frame, which is flipped to face you, so +x is toward you.
  /** @param {CanvasRenderingContext2D} g @param {number} t */
  function golf(g, t) {
    if (t > 3) return;
    var a = t < 0.5 ? -2.4 * (t / 0.5) : t < 0.7 ? -2.4 + 4.4 * ((t - 0.5) / 0.2) : 2;
    g.save(); g.translate(0, -36); g.rotate(a); g.strokeStyle = "#5b5f66"; g.lineWidth = 1.6; g.lineCap = "round";
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 34); g.stroke(); g.fillStyle = INK; g.fillRect(-1, 32, 6, 3); g.restore();
    var b = Math.max(0, t - 0.62), bx = 6 + b * 160, by = -2 - (b * 220 - b * b * 90);
    if (t >= 0.62 && by < 0) { g.beginPath(); g.arc(bx, by, 2, 0, Math.PI * 2); g.fillStyle = PAPER; g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); }
    else if (t < 0.62) { g.beginPath(); g.arc(6, -2, 2, 0, Math.PI * 2); g.fillStyle = PAPER; g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); }
  }
  // The T. rex's jaws round the hiker it picked up (owner, Dec 17 2026: "Just stop, pick them up, and swallow them"):
  // a green upper and lower jaw with big teeth, gap px apart, round (x, y). Cartoon, nothing gory.
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y @param {number} gap */
  function chomp(g, x, y, gap) {
    g.save(); g.strokeStyle = INK; g.lineWidth = 1.4;
    [-1, 1].forEach(function (s) {
      var e = y + s * gap; // the jaw's edge
      g.beginPath(); g.moveTo(x - 20, e); g.lineTo(x + 20, e); g.lineTo(x + 18, e + s * 12); g.quadraticCurveTo(x, e + s * 16, x - 20, e + s * 10); g.closePath(); g.fillStyle = "#047A3B"; g.fill(); g.stroke();
      g.fillStyle = PAPER;
      for (var k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * 7 - 3, e); g.lineTo(x + k * 7, e - s * 7); g.lineTo(x + k * 7 + 3, e); g.closePath(); g.fill(); g.stroke(); }
    });
    g.restore();
  }
  /** a T. rex is eating someone right now: you stand still meanwhile (js/hikepowers.js) */
  function eating() {
    for (var key in hits) { var x = hits[key]; if (x.kind === "trex" && key.indexOf("passer:") === 0 && now() - x.t < EAT_S) return true; }
    return false;
  }

  /** Who's riding on the mule with you, stacked on its back behind you. In the mule's frame at your seat.
   * @param {CanvasRenderingContext2D} g @param {number} ms */
  function riders(g, ms) {
    var y = 0;
    stack.forEach(function (s, n) {
      g.save(); g.translate(-15 - (n % 2) * 3, y + Math.sin(ms / 140 + n) * 1.2);
      if (s.what === "animal") {
        var sp = HikeArt.spot(s.i), kinds = ["deer", "chipmunk", "birds", "moose", "bear"], z = sp ? kinds.indexOf(sp.kind) : 0;
        g.strokeStyle = INK; g.lineWidth = 1.6; g.lineCap = "round"; g.lineJoin = "round"; HikeArt.zoo[Math.max(0, z)](g, 1.1); y -= z === 3 || z === 4 ? 34 : 22;
      } else { g.scale(0.85, 0.85); HikeHiker.hiker(g, 0, 0, n % 2 === 1, { head: null, pack: "", colour: "", gear: [], sit: true }); y -= 40; }
      g.restore();
    });
  }

  /** Parade: a row of hikers runs in from the right and marches ahead of your float, waving, the whole way (so the
   * float never drives through them: owner, Dec 17 2026, "Parade float animation is broken"); when it's over they run
   * off to the left (owner, Dec 17 2026: "make sure the hikers exit off to the left of the screen after they're done").
   * @param {SceneView} v */
  function crowd(v) {
    if (!parade) return;
    var t = now() - parade.t, te = parade.end ? now() - parade.end : -1;
    if (te > LEAVE_S) { parade = null; return; } // all gone
    if (te < 0) parade.last = v.ftNow; // they march with you; when it ends they're left where you stopped
    var base = parade.last || v.ftNow;
    for (var k = 0; k < 5; k++) {
      var out = te < 0 ? 0 : Math.max(0, Math.min(1, (te - k * 0.12) / 1.4));
      var in1 = Math.max(0, Math.min(1, (t - k * 0.18) / 0.9)), g = v.g;
      var at = base + 58 + k * 30 + (1 - in1) * (1 - in1) * 240 - out * out * 520; // along the trail (the profile is solid ground)
      if (Math.abs(at - v.ftNow) > 600) continue;
      var p = v.xy(at), q = v.xy(at + 4), ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
      g.save(); g.translate(p[0], p[1]); g.rotate(ang); g.scale(out > 0 || in1 < 1 ? -0.85 : 0.85, 0.85); // facing the way they go
      HikeHiker.hiker(g, 0, Math.floor(t * 6) + k, false, undefined, out > 0 || in1 < 1 ? undefined : { kind: "wave", t: 0.3 + ((t + k * 0.3) % 1.2) });
      g.restore();
    }
  }

  /** ATV (owner, Dec 17 2026: "run over the park ranger and make sure the park ranger actually follows the trail when
   * they come on screen"): he runs down the trail from the right, stops and yells, and the ATV runs him over: flat on
   * the trail with stars, then he's left behind. @param {SceneView} v */
  function ranger(v) {
    if (!rngr) return;
    var t = now() - rngr.t, in1 = Math.min(1, t / 1.1), at = rngr.at + (1 - in1) * 140; // running in along the trail
    if (Math.abs(at - v.ftNow) > 360) { if (rngr.hitT) rngr = null; return; }
    var p = v.xy(at), q = v.xy(at + 4), ang = Math.atan2(q[1] - p[1], q[0] - p[0]), g = v.g, run = in1 < 1, flat = !!rngr.hitT;
    var leg = run ? Math.sin(t * 30) * 6 : 0;
    g.save(); g.translate(p[0], p[1]); g.rotate(ang); g.strokeStyle = INK; g.lineCap = "round";
    if (flat) { g.translate(0, -2); g.rotate(Math.PI / 2); g.scale(1, 0.55); } // run over: flat on his back on the trail
    g.lineWidth = 3; g.beginPath(); g.moveTo(0, -24); g.lineTo(-3 + leg, 0); g.moveTo(0, -24); g.lineTo(3 - leg, 0); g.stroke(); // legs
    g.strokeStyle = "#047A3B"; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -24); g.lineTo(0, -44); g.stroke(); // green shirt
    g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, -40); g.lineTo(run || flat ? -8 : -12, run || flat ? -30 : -50); g.stroke(); // an arm, pointing when stopped
    g.beginPath(); g.arc(0, -51, 6, 0, Math.PI * 2); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 1.6; g.stroke();
    g.fillStyle = "#8a6a3a"; g.fillRect(-9, -58, 18, 2.4); g.beginPath(); g.moveTo(-4, -58); g.lineTo(-2, -63); g.lineTo(2, -63); g.lineTo(4, -58); g.closePath(); g.fill(); // flat hat
    g.restore();
    if (flat) { // stars over him
      g.save(); g.strokeStyle = INK; g.lineWidth = 1.4; var st = now() * 3;
      for (var i = 0; i < 3; i++) { var a = st + i * 2.1, sx = p[0] + Math.cos(a) * 14, sy = p[1] - 14 + Math.sin(a) * 4; g.beginPath(); g.moveTo(sx - 3, sy); g.lineTo(sx + 3, sy); g.moveTo(sx, sy - 3); g.lineTo(sx, sy + 3); g.stroke(); }
      g.restore();
    } else if (!run) HikeChat.bubble(g, p[0] + 10, p[1] - 86, ["Off the trail!", "No ATVs up here!", "That's a ticket!"][Math.floor(t * 1.2) % 3]);
  }

  /** Boat: the trail line turns into blue waves while you're on it, fading back to trail over half a second after.
   * @param {SceneView} v @param {number} a @param {number} b @param {number} ms */
  function waves(v, a, b, ms) {
    var f = kind === "boat" ? 1 : Math.max(0, 1 - (now() - boatEnd) / 0.5);
    if (f <= 0) return;
    var g = v.g; g.save(); g.globalAlpha = f;
    var x, p, y;
    g.beginPath(); // a band of water along the trail, wavy on top
    for (x = a; x <= b; x += 4) { p = v.xy(x); y = p[1] - 2 + Math.sin(x / 9 - ms / 200) * 2.5; if (x === a) g.moveTo(p[0], y); else g.lineTo(p[0], y); }
    for (x = b; x >= a; x -= 4) { p = v.xy(x); g.lineTo(p[0], p[1] + 16); }
    g.closePath(); g.fillStyle = "rgba(58, 159, 216, .35)"; g.fill();
    g.beginPath();
    for (x = a; x <= b; x += 4) { p = v.xy(x); y = p[1] - 2 + Math.sin(x / 9 - ms / 200) * 2.5; if (x === a) g.moveTo(p[0], y); else g.lineTo(p[0], y); }
    g.strokeStyle = "#3A9FD8"; g.lineWidth = 3; g.lineJoin = "round"; g.stroke();
    g.fillStyle = PAPER; // white caps
    for (x = Math.ceil(a / 30) * 30; x <= b; x += 30) { p = v.xy(x + ((ms / 40) % 30)); g.beginPath(); g.arc(p[0], p[1] - 4, 1.6, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }

  // Lawn mower (owner, Dec 17 2026: "Tall grass in front gets chopped"): tall grass along the trail ahead of the mower,
  // cut short behind it; the cut stretch stays for the hike.
  /** @param {SceneView} v */
  function grass(v) {
    if (!mow) return;
    var g = v.g; g.save(); g.strokeStyle = "#047A3B"; g.lineWidth = 1.2; g.lineCap = "round"; g.beginPath();
    for (var at = Math.ceil(Math.max(mow.at - 20, v.ftNow - 340) / 3) * 3; at <= Math.min(mow.at + 260, v.ftNow + 340); at += 3) {
      var p = v.xy(at), tall = at > mow.to ? 9 + HikeArt.noise(at) * 5 : 2.5, lean = HikeArt.noise(at + 0.5) * 4 - 2;
      g.moveTo(p[0], p[1]); g.lineTo(p[0] + lean, p[1] - tall); g.moveTo(p[0] + 1.2, p[1]); g.lineTo(p[0] + 1.2 - lean, p[1] - tall * 0.8);
    }
    g.stroke(); g.restore();
  }

  /** the parade crowd is still running off (the game keeps redrawing till they're gone) */
  function leaving() { return !!parade && !!parade.end && now() - parade.end <= LEAVE_S; }
  return { eating: eating, ranger: ranger, leaving: leaving, grass: grass, frame: frame, tree: tree, brush: brush, passer: passer, animal: animal, riders: riders, crowd: crowd, waves: waves, tube: tube };
})();
