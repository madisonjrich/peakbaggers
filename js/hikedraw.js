// @ts-check
// HIKING SIMULATOR DRAWING: the side view. Owner, Dec 11 2026: white background, one black line, a black stick
// hiker ("think Line Rider"), no text. Heights are drawn VERT times taller than they are (owner: "exaggerate the
// vertical scale"), like a vertical exaggeration on a profile sheet. Numbers come from js/hikesim.js.
/** @typedef {NonNullable<ReturnType<typeof HikeSim.route>>} HikeRoute */
/** What the side-view helpers share: the pen, the route, where the hiker is, feet -> screen. @typedef {{ g: CanvasRenderingContext2D, r: HikeRoute, ftNow: number, px: number, xy: (ft: number) => [number, number] }} SceneView */
/** An arm doing something (js/hikemeet.js): a wave or a slap, t seconds in. @typedef {{ kind: string, t: number }} Act */
var HikeDraw = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", TICK = "#d4d4d4";
  var VIEW_FT = 320; // feet of trail across the side view
  var VERT = 3; // vertical exaggeration of the side view (the strip is squeezed to fit, so it has its own)
  var packStep = 0; // the step being drawn, for the pack that flops (set by hiker())
  /** @type {"up" | "air" | "drag"} */ var balloonState = "up"; // the balloon pack's balloons (js/hikeballoon.js), set by scene()

  /** Canvas sized for the screen's pixel density. @param {HTMLCanvasElement} c */
  function fit(c) {
    var r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    if (c.width !== Math.round(r.width * d) || c.height !== Math.round(r.height * d)) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
    var g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
    g.setTransform(d, 0, 0, d, 0, 0);
    return { g: g, w: r.width, h: r.height };
  }

  /** The side view. party = seconds since a summit was reached (the celebration plays while it's under
   * HikeArt.PARTY_S, or HikeParty.S with Party time on), or -1. mode: big = Big steps on (long strides), carry = being
   * carried ("moose", "stranger", "heli"; js/hikeextras.js) and frac = how far through, float = seconds into the balloon
   * float (-1 = not floating), popped = this hike's balloons are already popped, pose = taps so far (the legs swap
   * every tap, however many steps a tap counts for), hop = seconds into a bunny hop (-1 = none), ms = a clock,
   * meet = a slap or wave going on (js/hikemeet.js), gone = bears that gave you a ride.
   * @typedef {{ big: boolean, carry: string, frac: number, float: number, popped: boolean, pose: number, hop: number, ms: number, meet?: { i: number, choice: string, t: number } | null, gone?: number[] }} Mode */
  /** @param {HTMLCanvasElement} c @param {HikeRoute} r @param {number} step @param {number} [party] @param {Mode} [mode] */
  function scene(c, r, step, party, mode) {
    var wild = HikeGear.on("party"), PS = wild ? HikeParty.S : HikeArt.PARTY_S; // Party time: the over-the-top summit party
    var t = party === undefined || party < 0 || party >= PS ? -1 : party;
    var s = fit(c), g = s.g, w = s.w, h = s.h, here = HikeSim.at(r, step), px = w / VIEW_FT;
    var ftNow = here.mi * 5280, hx = w * 0.42;
    // Keep the trail ahead and behind in the frame: the hiker sits lower on the way up, higher on the way down,
    // going by the average slope across the view (smooth, so the picture doesn't jump at a bend).
    var slope = (HikeSim.groundAt(r, (ftNow + VIEW_FT / 2) / 5280) - HikeSim.groundAt(r, (ftNow - VIEW_FT / 2) / 5280)) / VIEW_FT * VERT;
    var hy = h * (0.6 + 0.2 * Math.max(-1, Math.min(1, slope)));
    /** @param {number} ft feet along the trail @returns {[number, number]} */
    function xy(ft) { return [hx + (ft - ftNow) * px, hy - (HikeSim.groundAt(r, ft / 5280) - here.ft) * px * VERT]; }
    g.clearRect(0, 0, w, h);
    if (wild && t >= 0) HikeParty.back(g, w, h, t);
    var wx = HikeWeather.at(ftNow, HikeGear.winter()), shk = HikeDisaster.shake(wx, mode ? mode.ms : 0); // weather (js/hikeweather.js)
    g.save(); g.translate(shk[0], shk[1]); // an earthquake shakes everything
    HikeWeather.back(g, w, h, wx, mode ? mode.ms : 0);
    var md = mode || { big: false, carry: "", frac: 0, float: -1, popped: false, pose: step, hop: -1, ms: 0 }, fl = md.float, cold = HikeGear.winter();
    var heli = md.carry === "heli";
    var z = fl >= 0 ? HikeBalloon.zoom(fl) : heli ? HikeHeli.zoom(md.frac) : 1; // the balloon float and the helicopter zoom the whole view out around the hiker
    g.save(); g.translate(hx, hy); g.scale(z, z); g.translate(-hx, -hy);
    /** @type {SceneView} */ var v = { g: g, r: r, ftNow: ftNow, px: px, xy: xy };
    // the trail: one black line; a faint tick every 25 ft under it so each step shows as movement on the flat
    var from = ftNow - VIEW_FT / z, to = ftNow + VIEW_FT / z;
    var end = r.miles * 5280;
    HikeArt.lakes(g, xy, px, from, to, r.spots);
    dots(v, from, to);
    trees(v, from, to);
    HikeArt.rocks(g, xy, px, from, to, end);
    HikeArt.animals(g, xy, px, from, to, end, md.gone);
    HikeArt.signs(g, xy, px, from, to, end);
    HikeArt.places(g, xy, px, from, to, r.spots);
    if (cold) line(v, from, to, "#e3e5e9", 9); // winter: snow lying on the trail
    line(v, from, to, INK);
    if (HikeGear.on("bigfoot")) HikeExtras.prints(g, xy, ftNow, px);
    HikeMeet.passers(v, step, end, md.meet || null);
    HikeArt.flags(g, xy, r.peaks, here.mi, t < 0 ? 1 : Math.min(1, t * 2));
    // Your hiker as set up on the "Your hiker" page (js/hikegear.js): head, backpack, accessories, Bigfoot, Black flies.
    var bunny = HikeGear.on("bunny");
    balloonState = fl >= 0 ? (HikeBalloon.popped(fl) ? "air" : "up") : md.popped ? "drag" : "up";
    var me = { head: HikeGear.head(function () { scene(c, r, step, party, mode); }), pack: HikeGear.look().pack, colour: HikeGear.packColour(),
      gear: HikeGear.GEAR.filter(function (k) { return HikeGear.wearing(k.id); }).map(function (k) { return k.id; }), big: md.big, bunny: bunny,
      bigfoot: HikeGear.on("bigfoot"), wx: wx };
    var lift = fl >= 0 ? HikeBalloon.rise(fl) : heli ? HikeHeli.lift(md.frac) : t >= 0 ? (wild ? HikeParty.hop(t) : HikeArt.hop(t)) :
      md.hop >= 0 && md.hop < 0.5 ? Math.sin(Math.PI * md.hop / 0.5) * 34 : 0; // a springy bunny hop (owner: "more spring")
    var sitting = md.carry === "moose" || md.carry === "stranger" || md.carry === "bear";
    /** @type {Me} */ var mine = Object.assign({}, me, { sit: sitting });
    g.save(); g.translate(hx, hy - lift);
    if (sitting) { // carried: the Moose friend, the Friendly stranger or a bear underneath
      g.save(); g.rotate(Math.atan(VERT * here.grade / 100) * 0.35);
      var seat = HikeExtras.under(g, md.carry, md.ms, function (gg) { hiker(gg, here.grade, step); });
      g.restore(); g.translate(seat[0], seat[1]);
    }
    if (heli) { g.translate(0, -62); g.rotate(HikeHeli.swing(md.frac, md.ms)); g.translate(0, 62); } // swinging from your hands
    var act = md.meet ? { kind: md.meet.choice, t: md.meet.t } : undefined; // slapping or waving at a passing hiker
    hiker(g, here.grade, md.pose, t >= 0 || (heli && HikeHeli.holding(md.frac)), mine, act); // arms up to celebrate, or holding the helicopter's rope
    if (heli) HikeHeli.draw(g, md.frac, md.ms);
    if (HikeGear.on("flies")) flies(g, step);
    if (fl >= 0) HikeBalloon.bird(g, fl);
    g.restore();
    g.restore(); // the zoom
    if (cold) HikeExtras.snowfall(g, w, h, md.ms + step * 40);
    HikeWeather.front(g, w, h, wx, md.ms, step, v);
    g.restore(); // the shake
    if (t >= 0) { if (wild) HikeParty.front(g, w, h, t); else HikeArt.confetti(g, w, h, t); }
  }

  // A few line-drawn spruces beside the trail (owner, Dec 11 2026: "a few sparse trees to pass"). Each 60 ft stretch
  // gets one about a third of the time, always at the same spot; none on the bare summits (top 300 ft of the route).
  /** @param {SceneView} v @param {number} a @param {number} b */
  function trees(v, a, b) {
    var g = v.g, top = Math.max.apply(null, v.r.peaks.map(function (p) { return p.ft; }));
    g.strokeStyle = INK; g.lineWidth = 1.5; g.lineCap = "round"; g.lineJoin = "round";
    for (var i = Math.floor(a / 60); i <= b / 60; i++) {
      var at = i * 60 + noise(i + 0.3) * 40;
      if (noise(i) > 0.35 || at < 0 || at > v.r.miles * 5280 || HikeSim.groundAt(v.r, at / 5280) > top - 300) continue;
      var p = v.xy(at), tall = (30 + noise(i + 0.7) * 30) * v.px, wide = tall * 0.28;
      g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0], p[1] - tall); // trunk
      for (var k = 0; k < 3; k++) { var y = p[1] - tall * (0.25 + k * 0.27), w = wide * (1 - k * 0.28); // three tiers of branches
        g.moveTo(p[0] - w, y + w * 0.6); g.lineTo(p[0], y - w * 0.35); g.lineTo(p[0] + w, y + w * 0.6); }
      g.stroke();
    }
  }
  // Same made-up number every time for the same spot (trees don't move between taps).
  /** @param {number} n */
  function noise(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

  /** @param {SceneView} v @param {number} a @param {number} b @param {string} col @param {number} [wide] line width (2) */
  function line(v, a, b, col, wide) {
    var g = v.g, xy = v.xy;
    g.beginPath(); g.moveTo(xy(a)[0], xy(a)[1]);
    for (var f = a; f <= b; f += 4) g.lineTo(xy(f)[0], xy(f)[1]);
    g.lineTo(xy(b)[0], xy(b)[1]); g.strokeStyle = col; g.lineWidth = wide || 2; g.lineJoin = "round"; g.stroke();
  }

  // Small marks under the trail every 25 ft (fixed to the ground, so they slide past as you walk).
  /** @param {SceneView} v @param {number} a @param {number} b */
  function dots(v, a, b) {
    v.g.fillStyle = TICK;
    for (var f = Math.ceil(a / 25) * 25; f <= b; f += 25) { if (f < 0) continue; var p = v.xy(f); v.g.fillRect(p[0] - 0.5, p[1] + 6, 1, 4); }
  }

  // The hiker from the side, facing right (the way the trail goes): pack, two legs that swap each step, a pole.
  // The body stands perpendicular to the trail as drawn (owner, Dec 12 2026: "Hiker body should be perpendicular to
  // trail slope"), so it tips back a little going up and forward going down. Drawn around (0, 0) = the boots on the trail.
  /** Your own hiker's head, pack and accessories. big = long strides (Big steps), bunny = feet together and floppy ears
   * (Bunny hop), bigfoot = Bigfoot feet, sit = sitting on someone's back (legs still).
   * wx = the weather (umbrella, sunglasses, leaning into the wind).
   * @typedef {{ head: { img: HTMLImageElement, round: boolean } | null, pack: string, colour: string, gear: string[], big?: boolean, bunny?: boolean, bigfoot?: boolean, sit?: boolean, wx?: Wx }} Me */
  /** @param {CanvasRenderingContext2D} g @param {number} grade @param {number} step @param {boolean} [cheer] arms up (summit party) @param {Me} [me] @param {Act} [act] a wave or a slap */
  function hiker(g, grade, step, cheer, me, act) {
    if (cheer) grade = 0; // stands up straight to celebrate
    var lean = 0, stride = step % 2 ? 1 : -1;
    var wx = me && me.wx && !cheer ? me.wx : null;
    g.save(); g.rotate(-Math.atan(VERT * grade / 100) + (wx ? HikeWeather.lean(wx) : 0)); // square to the trail as drawn, leaning into any wind
    g.strokeStyle = INK; g.lineWidth = 3.2; g.lineCap = "round"; g.lineJoin = "round";
    var hip = [0, -24], neck = [lean * 22, -46], sx = me && me.big ? 1.8 : 1; // Big steps: strides stretched out
    /** @param {number} x a leg point's x, stretched for Big steps */ function X(x) { return x * sx; }
    // legs: a long stride with bent knees (owner: "move the legs a little more"), and a high knee lift (owner, Dec 11
    // 2026: "lift his knees more"). Two poses swap each step: front knee up high, then the back leg coming through.
    // Sitting (carried): thighs forward, shins hanging, still. Bunny hop: feet together (owner: "don't move the hiker's
    // feet back and forth").
    var legs = me && me.sit ? [[[9, -23], [10, -12]], [[6, -22], [6, -12]]] : me && me.bunny ? [[[4, -12], [6, 0]], [[-1, -12], [1, 0]]] :
      stride > 0 ? [[[X(12), -20], [X(15), -8]], [[X(-4), -11], [X(-13), -1]]] : [[[X(7), -12], [X(14), 0]], [[X(3), -16], [X(-5), -9]]];
    g.beginPath();
    legs.forEach(function (lg) { g.moveTo(hip[0], hip[1]); g.lineTo(lg[0][0], lg[0][1]); g.lineTo(lg[1][0], lg[1][1]); });
    g.stroke();
    if (me) HikeExtras.feet(g, legs.map(function (lg) { return lg[1]; }), me.gear, !!me.bigfoot); // Bigfoot feet, snowshoes, microspikes
    packStep = step; pack(g, neck, me ? me.pack : "day", me ? me.gear : [], me ? me.colour : PAPER); g.lineWidth = 3.2;
    g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(neck[0], neck[1]); g.stroke(); // body
    if (me && me.gear.indexOf("puffy") >= 0) HikeExtras.puffy(g, hip, neck);
    var rock = !!me && me.gear.indexOf("rock") >= 0 && !cheer; // Big rock: held out in front instead of the pole
    if (act) arm(g, neck, act); // waving or slapping, with the free arm
    else if (wx && HikeWeather.wet(wx) && wx.k > 0) { /* the arm holds the umbrella (drawn with the head) */ }
    else { g.beginPath(); g.moveTo(neck[0] + 1, neck[1] + 5); g.lineTo(neck[0] + 4 - stride * 6, neck[1] + 16); if (!cheer && !rock) g.stroke(); } // arm, swinging against the front leg
    g.lineWidth = 1.4;
    if (cheer) { // both arms up, pole held high
      g.lineWidth = 3.2; g.beginPath(); g.moveTo(neck[0] - 12, neck[1] - 16); g.lineTo(neck[0], neck[1] + 3); g.lineTo(neck[0] + 14, neck[1] - 16); g.stroke();
      g.lineWidth = 1.4; g.beginPath(); g.moveTo(neck[0] + 14, neck[1] - 16); g.lineTo(neck[0] + 22, neck[1] - 34); g.stroke();
    } else if (rock) { // owner, Dec 12 2026: "big rock accessory that you hold out in front, instead of the walking stick"
      g.lineWidth = 3.2; g.beginPath(); g.moveTo(neck[0] + 1, neck[1] + 5); g.lineTo(neck[0] + 14, neck[1] + 10); g.stroke(); // both arms straight out
      var rx = neck[0] + 22, ry = neck[1] + 10 + (stride > 0 ? 1 : -1); // bobs a little with each step
      g.fillStyle = "#C9CCD1"; g.lineWidth = 1.8; g.beginPath();
      g.moveTo(rx - 9, ry + 6); g.lineTo(rx - 10, ry - 2); g.lineTo(rx - 4, ry - 9); g.lineTo(rx + 5, ry - 8); g.lineTo(rx + 10, ry - 1); g.lineTo(rx + 8, ry + 7); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(rx - 3, ry - 3); g.lineTo(rx + 2, ry + 1); g.stroke(); // a crack
      g.lineWidth = 1.4;
    } else { g.beginPath(); g.moveTo(neck[0] + 4 - stride * 6, neck[1] + 14); g.lineTo(neck[0] + 9 - stride * 10, 1); g.stroke(); } // pole
    var wear = me ? me.gear.filter(function (x) { return !(x === "hat" && wx && HikeWeather.hatOff(wx)); }) : [], hx = neck[0] + 3, hy, top, rad; // the wind takes the sun hat
    if (me && me.head) { // a crew member's picture for a head (owner, Dec 11 2026), a bit bigger than the stick head
      var S = 22, y0 = neck[1] - 7 - S / 2 - 2;
      hy = neck[1] - 9; rad = S / 2;
      g.save();
      if (me.head.round) { g.beginPath(); g.arc(hx, hy, rad, 0, Math.PI * 2); g.clip(); }
      var im = me.head.img, k = Math.max(S / im.naturalWidth, S / im.naturalHeight); // cover the square, keep the shape
      g.drawImage(im, hx - im.naturalWidth * k / 2, y0 + S / 2 - im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k);
      g.restore();
      if (me.head.round) { g.lineWidth = 1.4; g.beginPath(); g.arc(hx, hy, rad, 0, Math.PI * 2); g.stroke(); }
    } else {
      hy = neck[1] - 7; rad = 6;
      g.fillStyle = INK; g.beginPath(); g.arc(hx, hy, rad, 0, Math.PI * 2); g.fill(); // head
      if (wear.indexOf("hat") < 0) { g.beginPath(); g.moveTo(hx, hy - 4); g.lineTo(hx + 10, hy - 2); g.lineTo(hx, hy + 1); g.fill(); } // cap brim
    }
    top = hy - rad;
    if (wear.indexOf("bandana") >= 0) { // red, knotted at the neck
      g.fillStyle = "#D21219"; g.strokeStyle = INK; g.lineWidth = 1;
      g.beginPath(); g.moveTo(neck[0] - 4, neck[1] + 1); g.lineTo(neck[0] + 6, neck[1] + 1); g.lineTo(neck[0] + 1, neck[1] + 8); g.closePath(); g.fill(); g.stroke();
    }
    if (wear.indexOf("lamp") >= 0) { // a yellow beam ahead, and the lamp on the forehead
      // owner, Dec 12 2026: "should have a yellow light beam": solid ADK yellow, fading out toward its far end
      var beam = g.createLinearGradient(hx + rad, 0, hx + rad + 60, 0);
      beam.addColorStop(0, "rgba(248, 186, 15, .9)"); beam.addColorStop(1, "rgba(248, 186, 15, .15)");
      g.fillStyle = beam;
      g.beginPath(); g.moveTo(hx + rad - 1, hy - rad * 0.4); g.lineTo(hx + rad + 60, hy - rad - 14); g.lineTo(hx + rad + 60, hy + 10); g.closePath(); g.fill();
      g.fillStyle = "#F8BA0F"; g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.arc(hx + rad - 1, hy - rad * 0.4, 2.2, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    if (wear.indexOf("hat") >= 0) { // wide-brimmed sun hat
      g.fillStyle = INK; g.beginPath(); g.roundRect(hx - 6, top - 6, 12, 8, 3); g.fill();
      g.beginPath(); g.ellipse(hx, top + 2, 12, 2, 0, 0, Math.PI * 2); g.fill();
    }
    if (wear.indexOf("goggles") >= 0) HikeExtras.goggles(g, hx, hy, rad);
    if (wx) HikeWeather.gear(g, wx, neck, hx, hy);
    if (me && me.bunny) HikeExtras.ears(g, hx, top - (wear.indexOf("hat") >= 0 ? 5 : 0), step); // on top of any hat
    g.restore();
  }

  // The free arm waving (hand up, rocking side to side) or slapping (wound back, then swung out to head height).
  /** @param {CanvasRenderingContext2D} g @param {number[]} neck @param {Act} act */
  function arm(g, neck, act) {
    var t = act.t, sx = neck[0] + 1, sy = neck[1] + 5, hand;
    if (act.kind === "wave") hand = [sx + 10 + Math.sin(t * 16) * 7, sy - 30];
    else hand = t < 0.4 ? [sx - 12 * Math.min(1, t / 0.25), sy + 4] : t < 0.55 ? [sx - 12 + 40 * (t - 0.4) / 0.15, sy + 4 - 12 * (t - 0.4) / 0.15] : [sx + 26, sy - 8];
    g.lineWidth = 3.2; g.beginPath(); g.moveTo(sx, sy); g.lineTo((sx + hand[0]) / 2 + (act.kind === "wave" ? 5 : 0), (sy + hand[1]) / 2 + 2); g.lineTo(hand[0], hand[1]); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(hand[0], hand[1], 2.6, 0, Math.PI * 2); g.fill(); // the hand
  }

  // Backpacks (js/hikegear.js, owner Dec 11 2026: "5 backpack options (different styling and colors)"), filled in the
  // colour picked with the same black outline, plus the accessories that ride on the pack. Other hikers: plain white.
  /** @param {CanvasRenderingContext2D} g @param {number[]} neck @param {string} kind @param {string[]} wear @param {string} col fill */
  function pack(g, neck, kind, wear, col) {
    var x = neck[0], y = neck[1], top = y, tilted = false;
    g.strokeStyle = INK; g.lineWidth = 2;
    /** @param {number} a @param {number} b @param {number} w @param {number} ht @param {number} r @param {string} [f] */
    function box(a, b, w, ht, r, f) { g.fillStyle = f || col; g.beginPath(); g.roundRect(a, b, w, ht, r); g.fill(); g.stroke(); }
    /** @param {number} a @param {number} b @param {number} c @param {number} d */
    function ln(a, b, c, d) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    if (wear.indexOf("guitar") >= 0) HikeExtras.guitar(g, x - 19, y + 15); // slung across the back, behind the pack (owner, Dec 12 2026: "make it bigger")
    if (kind === "balloon") { // a small pack with balloons tied on (js/hikeballoon.js)
      box(x - 14, y + 1, 10, 16, 3); top = y + 1;
      HikeBalloon.balloons(g, x, y, balloonState); g.strokeStyle = INK; g.lineWidth = 2;
    } else if (kind === "tower") { // owner, Dec 12 2026: "an extra tall pack that flops": a tall stack that sways each step
      box(x - 17, y + 2, 12, 18, 3);
      g.save(); tilted = true;
      g.translate(x - 11, y + 2); g.rotate(packStep % 2 ? 0.3 : -0.12); g.translate(-(x - 11), -(y + 2)); // everything on top flops with it
      box(x - 16, y - 40, 10, 43, 3); top = y - 40;
      ln(x - 16, y - 26, x - 6, y - 26); ln(x - 16, y - 12, x - 6, y - 12); // stuff sacks stacked up
    } else if (kind === "sled") { HikeExtras.sled(g, col); top = y + 2; } // nothing on the back: a sled on a rope behind
    else if (kind === "fanny") top = y + 2; // drawn last, in front of the guitar
    else if (kind === "big") {
      box(x - 17, y - 4, 13, 24, 3); top = y - 4;
      ln(x - 17, y + 8, x - 4, y + 8); // lid strap
      box(x - 18, y + 20, 15, 5, 2.5, PAPER); // sleeping pad roll
    } else if (kind === "frame") {
      ln(x - 4, y - 8, x - 4, y + 27); ln(x - 4, y - 8, x - 10, y - 8); ln(x - 4, y + 27, x - 9, y + 27); // the frame
      box(x - 17, y - 1, 12, 20, 2); top = y - 8;
      ln(x - 17, y + 9, x - 5, y + 9); // pocket seam
    } else if (kind === "ruck") {
      box(x - 17, y + 1, 13, 19, 6); top = y + 1;
      g.fillStyle = col; g.beginPath(); g.moveTo(x - 17, y + 6); g.quadraticCurveTo(x - 10.5, y + 13, x - 4, y + 6); g.stroke(); // flap
      box(x - 12, y + 10, 3, 3, 0.5, PAPER); // buckle
    } else { box(x - 14, y + 1, 10, 18, 3); top = y + 1; ln(x - 14, y + 7, x - 4, y + 7); } // daypack
    if (wear.indexOf("bear") >= 0) { box(x - 16, top - 9, 11, 9, 2, PAPER); ln(x - 16, top - 5, x - 5, top - 5); top -= 9; }
    if (kind === "fanny") box(x - 9, y + 17, 8, 6, 2);
    if (wear.indexOf("flag") >= 0) { // a little yellow flag on a stick off the pack
      g.lineWidth = 1.4; ln(x - 14, top, x - 14, top - 22);
      g.fillStyle = "#F8BA0F"; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 14, top - 22); g.lineTo(x - 26, top - 18); g.lineTo(x - 14, top - 14); g.closePath(); g.fill(); g.stroke();
    }
    if (tilted) g.restore();
  }

  // Black flies: a small cloud of flies buzzing around the hiker's head; they move every step.
  /** @param {CanvasRenderingContext2D} g @param {number} step */
  function flies(g, step) {
    g.fillStyle = INK;
    for (var i = 0; i < 14; i++) {
      var a = noise(i * 3.1 + step * 0.37) * Math.PI * 2, d = 10 + noise(i + step * 0.11) * 18;
      g.fillRect(4 + Math.cos(a) * d, -56 + Math.sin(a) * d * 0.8, 1.6, 1.6);
    }
  }

  // One pack on its own, drawn big, for the pack list on the "Your hiker" page (owner, Dec 12 2026: "Show preview of
  // packs in the menu"), in the colour picked. A short line stands in for the hiker's back so the frame and the fanny
  // pack sit where they ride.
  /** @param {HTMLCanvasElement} c @param {string} kind @param {string} col */
  function packPreview(c, kind, col) {
    var s = fit(c), g = s.g;
    g.clearRect(0, 0, s.w, s.h);
    var k = s.h / 40; // packs run from 9 above the neck to 27 below
    if (kind === "balloon") { k = s.h / 96; g.save(); g.translate(s.w / 2 + 12 * k, s.h - 22 * k); balloonState = "up"; }
    else if (kind === "tower") { k = s.h / 68; g.save(); g.translate(s.w / 2 + 9 * k, s.h - 25 * k); packStep = 1; }
    else if (kind === "sled") { k = s.w / 90; g.save(); g.translate(s.w - 4 * k, s.h / 2 + 16 * k); } // wider: the sled sits behind
    else g.save(), g.translate(s.w / 2 + 9 * k, s.h / 2 - 9 * k);
    g.scale(k, k);
    g.strokeStyle = INK; g.lineWidth = 3.2; g.lineCap = "round"; g.lineJoin = "round";
    if (kind === "sled") { g.beginPath(); g.moveTo(0, -24); g.lineTo(0, -40); g.stroke(); pack(g, [0, -46], kind, [], col); } // the hiker's middle, belt, rope, sled
    else { g.beginPath(); g.moveTo(0, -2); g.lineTo(0, 26); g.stroke(); pack(g, [0, 0], kind, [], col); } // the back
    g.restore();
  }

  return { scene: scene, packPreview: packPreview, hiker: hiker, VERT: VERT };
})();
