// @ts-check
// HIKING SIMULATOR: THE NEW PEAK POWER-UPS' LOOKS (owner approved the list Dec 13 2026). Rides you hold (horse, mountain
// goat, pack mule, T. rex, lawn mower, golf cart, snowmobile, parade float, skateboard, snowboard), rides that carry you
// (zipline, bushwhack, super jump, cannon, hang glider, trampoline, hot air balloon, teleport, gravity off, eagle, time
// warp, dragon, UFO), and what the speed boosts look like (pogo stick, ninja flips, rocket shoes, tailwind,
// rollerblades, ice skates, speed walking). Drawn around (0, 0) = where your boots are on the trail. All drawings and
// heights are Claude's calls.
/** draws you: o.cheer = arms up, o.pose = which stride, o.me = changes to your look (sit, slide, ski...)
 * @typedef {(g: CanvasRenderingContext2D, o: { cheer?: boolean, pose?: number, me?: Partial<Me> }) => void} DrawMe */
var HikeRides = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", VERT = 3;
  var MOUNTS = ["horse", "goat", "mule", "trex", "golf", "snowmobile", "parade"], BOARDS = ["skate", "board"];
  var AIR = ["zip", "bushwhack", "jump", "cannon", "rocket", "glider", "tramp", "hotair", "teleport", "gravity", "eagle", "warp", "dragon", "ufo", "jetpack"];
  /** a ride drawn here (not the moose, bear, stranger, car or butt slide) @param {string} kind */
  function has(kind) { return kind === "mower" || MOUNTS.indexOf(kind) >= 0 || BOARDS.indexOf(kind) >= 0 || AIR.indexOf(kind) >= 0; }
  /** @param {CanvasRenderingContext2D} g @param {string} fill @param {number} [lw] */
  function paint(g, fill, lw) { g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = lw || 1.6; g.stroke(); }
  var FLY = ["glider", "jet", "hotair", "eagle", "dragon", "ufo", "jetpack"]; // steered up and down by dragging (js/hikepowers.js)
  /** does dragging steer this ride? @param {string} kind */
  function flies(kind) { return FLY.indexOf(kind) >= 0; }
  /** the finger's height now, -1 .. 1 */
  function glideNow() { return glide; }
  var glide = 0; // the hang glider's height from your finger, -1 (low) .. 1 (high) (js/hikepowers.js sets it)
  /** @param {number} v */
  function steer(v) { glide = Math.max(-1, Math.min(1, v)); }
  // Spins and flips (owner, Dec 18 2026: "The flying peak power-ups should spin around and flip based on your finger
  // circles when you're dragging up and down"): circle your finger and the flier turns with it, the same way round
  // (clockwise = a forward flip). Let go part way and it finishes the turn it's nearest to, so it always comes out
  // upright. js/hikepowers.js sets the angle; each drawing eases toward it.
  var turn = 0, turned = 0;
  /** where your finger's circling has turned the flier (radians, + clockwise) @param {number} a @param {boolean} [now] jump there (a new ride) */
  function spinTo(a, now) { turn = a; if (now) turned = a; }
  /** finger lifted: finish the nearest whole turn */
  function settle() { turn = Math.round(turn / (Math.PI * 2)) * Math.PI * 2; }
  /** the flier's turn for this drawing, easing toward the finger @returns {number} */
  function rollNow() { turned += (turn - turned) * 0.3; if (Math.abs(turn - turned) < 0.002) turned = turn; return turned; }
  /** Turn the drawing about a point h px above where it is now (the middle of the flier). It rises by up to r px while
   * it's turned (r = about its size), so the turning flier never swings down into the mountain (owner's rule: the
   * mountain is solid ground). @param {CanvasRenderingContext2D} g @param {number} h @param {number} r */
  function rollAt(g, h, r) { var a = rollNow(); if (a) { g.translate(0, -h - r * Math.abs(Math.sin(a / 2))); g.rotate(a); g.translate(0, h); } }
  var FUSE = 0.18; // the cannon's fuse: this much of the ride, before it fires
  // Rocket shoes (owner, Dec 17 2026: "shouldn't glide along the trail. Launch before you move forward, and stop moving
  // forward as soon as you land"): you only move while you're up, from lift-off (12% in) to touch-down (86%).
  var ROCKET_UP = 0.12, ROCKET_DOWN = 0.86;
  /** how far along a ride has moved you, f through it: the cannon nothing till it fires, rocket shoes only in the air
   * @param {string} kind @param {number} f */
  function fired(kind, f) {
    if (kind === "stranger") return Math.max(0, (f - RUN_IN) / (1 - RUN_IN)); // carried only once they've run in and picked you up
    if (kind === "cannon") return Math.max(0, (f - FUSE) / (1 - FUSE));
    if (kind === "rocket") return Math.max(0, Math.min(1, (f - ROCKET_UP) / (ROCKET_DOWN - ROCKET_UP)));
    return f;
  }
  // The Friendly stranger runs in from the right edge of the screen to pick you up (owner, Dec 20 2026: "have him run in
  // from the right side of the screen to pick you up"): the first RUN_IN of the 5 s ride (1 s, Claude's length).
  var RUN_IN = 0.2;
  /** 0..1 through the stranger's run in, or -1 (not running in) @param {string} kind @param {number} f */
  function runIn(kind, f) { return kind === "stranger" && f < RUN_IN ? f / RUN_IN : -1; }
  /** @param {number} f 0..1 @param {number} hgt */
  function arc(f, hgt) { return Math.sin(Math.PI * Math.max(0, Math.min(1, f))) * hgt; }
  // Every ride starts and ends on the ground (owner, Dec 17 2026: "Every peak power-up should start and end at the
  // ground. Time it out within the 5-second animation."): 0 at the start, up to 1 over the first 15% of the ride,
  // back to 0 over the last 15%, smoothly. Rides that stayed up (zipline, glider, balloon, gravity, eagle, dragon) use it.
  /** @param {number} f */
  function env(f) { var x = Math.max(0, Math.min(1, f / 0.15, (1 - f) / 0.15)); return x * x * (3 - 2 * x); }

  // The zipline (owner, Dec 17 2026: "Figure out where the zip line is going to end and anchor to that point. Continue
  // it all the way into the mountain, and just don't change the angle of the zip line during the animation. Start high
  // and slide down to where you're going to land."): one straight cable, fixed to the trail itself, from high above
  // where you start, through the point that puts your feet down exactly where the ride ends, and on down into the
  // mountain. You start up on it and slide down it. Returns how high your feet are above the trail (px).
  var HANG = 70, ZIP_UP = 80; // px from your feet up to the cable; how high above the start it begins (Claude's numbers)
  /** @param {CanvasRenderingContext2D} g @param {number} A ft along the trail where you start @param {number} B ft where you land
   * @param {[number, number]} you the trail under you now (px) @param {(ft: number) => [number, number]} xy trail ft to px */
  function cable(g, A, B, you, xy) {
    var a = xy(A), b = xy(B);
    if (b[0] - a[0] < 1) return 0;
    var up = Math.max(ZIP_UP, a[1] - b[1] + 40), t = [a[0], a[1] - HANG - up], l = [b[0], b[1] - HANG], k = (l[1] - t[1]) / (l[0] - t[0]);
    /** @param {number} x px @returns {number} the cable's height there */ function y(x) { return t[1] + (x - t[0]) * k; }
    /** @param {number} x px @returns {number} the trail's height there */ function ground(x) { return xy(A + (x - a[0]) / (b[0] - a[0]) * (B - A))[1]; }
    var x1 = l[0]; // on past the landing until it's well into the ground
    for (var i = 0; i < 100 && y(x1) < ground(x1) + 30; i++) x1 += 6;
    g.save(); g.strokeStyle = "#5b5f66"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(t[0] - 2000, y(t[0] - 2000)); g.lineTo(x1, y(x1)); g.stroke(); g.restore();
    return Math.max(0, you[1] - HANG - y(you[0]));
  }
  /** @param {CanvasRenderingContext2D} g @param {string} kind @param {number} frac 0..1 through a carried ride @param {number} ms @param {number} grade @param {number} pose @param {DrawMe} me @param {number[]} [at] where the cannon stands: px from you, and its angle */
  function draw(g, kind, frac, ms, grade, pose, me, at) {
    var tilt = -Math.atan(VERT * grade / 100), leg = Math.sin(ms / 60) * 5;
    g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK;
    if (kind === "mower") { g.rotate(tilt); pushMower(g, ms, me); }
    else if (MOUNTS.indexOf(kind) >= 0) { g.rotate(tilt); var seat = mount(g, kind, ms, leg); g.translate(seat[0], seat[1]); if (kind === "mule") HikeWorld.riders(g, ms); me(g, { pose: 0, me: { sit: true } }); }
    else if (BOARDS.indexOf(kind) >= 0) { // standing on a board, square to the trail
      // frac here = 0..1 through a Kickflip (js/hikedeck.js), else -1: you jump, the board flips over under you
      var tk = frac > 0 && frac < 1 ? frac : -1, jmp = tk >= 0 ? Math.sin(Math.PI * tk) * 30 : 0;
      g.rotate(tilt); g.save(); g.translate(0, -jmp * 0.8); if (tk >= 0) { g.translate(2, -5); g.scale(1, Math.cos(tk * Math.PI * 2)); g.translate(-2, 5); }
      g.beginPath(); g.moveTo(-14, -3); g.lineTo(18, -3); g.quadraticCurveTo(23, -3, 23, -7); g.lineTo(-17, -7); g.quadraticCurveTo(-18, -3, -14, -3); paint(g, kind === "board" ? "#3A9FD8" : "#8a5a2b", 1.4);
      if (kind === "skate") { g.fillStyle = INK; [-9, 14].forEach(function (x) { g.beginPath(); g.arc(x, -1, 2.4, 0, Math.PI * 2); g.fill(); }); }
      g.restore();
      g.translate(0, -5 - jmp); me(g, { pose: 0, me: { ski: true, kick: tk < 0 ? HikeDeck.kick() : -1 } }); // a push kicks the trail (js/hikedeck.js)
    } else air(g, kind, frac, ms, tilt, pose, me, at);
    g.restore();
  }

  // Animals and machines you sit on. Returns where you sit.
  /** @param {CanvasRenderingContext2D} g @param {string} kind @param {number} ms @param {number} leg @returns {[number, number]} */
  function mount(g, kind, ms, leg) {
    if (kind === "horse" || kind === "mule" || kind === "goat") {
      var col = kind === "horse" ? "#8a5a2b" : kind === "mule" ? "#9a8f86" : PAPER, s = kind === "goat" ? 0.75 : kind === "mule" ? 0.9 : 1.1;
      g.save(); g.scale(s, s); g.lineWidth = 3;
      g.beginPath(); g.moveTo(-16, -22); g.lineTo(-17 + leg, 0); g.moveTo(-10, -22); g.lineTo(-9 - leg, 0); g.moveTo(12, -22); g.lineTo(11 - leg, 0); g.moveTo(17, -22); g.lineTo(18 + leg, 0); g.stroke();
      g.beginPath(); g.ellipse(0, -27, 21, 9, 0, 0, Math.PI * 2); paint(g, col, 2);
      g.beginPath(); g.moveTo(15, -32); g.lineTo(24, -48); g.lineTo(34, -44); g.lineTo(33, -39); g.lineTo(25, -40); g.lineTo(21, -28); g.closePath(); paint(g, col, 2);
      if (kind === "goat") { g.beginPath(); g.moveTo(25, -48); g.quadraticCurveTo(20, -58, 14, -54); g.lineWidth = 2.4; g.stroke(); g.beginPath(); g.moveTo(32, -40); g.lineTo(32, -34); g.stroke(); } // horns, beard
      else { g.beginPath(); g.moveTo(24, -48); g.lineTo(23, kind === "mule" ? -58 : -53); g.lineTo(27, -47); g.lineWidth = 1.6; g.stroke(); } // ears
      if (kind === "mule") { g.beginPath(); g.roundRect(-14, -38, 10, 12, 2); paint(g, "#D21219"); g.beginPath(); g.roundRect(4, -38, 9, 12, 2); paint(g, "#3A9FD8"); } // packs
      g.strokeStyle = kind === "horse" ? "#3a2410" : INK; g.lineWidth = 3; g.beginPath(); g.moveTo(-20, -28); g.quadraticCurveTo(-28, -24 + leg * 0.4, -27, -14); g.stroke(); // tail
      g.restore();
      return [-2 * s, -33 * s];
    }
    if (kind === "trex") {
      g.save(); g.lineWidth = 3.4;
      g.beginPath(); g.moveTo(-6, -30); g.lineTo(-10 + leg, -12); g.lineTo(-6 + leg, 0); g.moveTo(6, -30); g.lineTo(4 - leg, -12); g.lineTo(9 - leg, 0); g.stroke();
      g.beginPath(); g.moveTo(-40, -36); g.quadraticCurveTo(-10, -52, 16, -46); g.lineTo(24, -62); g.lineTo(46, -62); g.lineTo(48, -52); g.lineTo(30, -50); g.quadraticCurveTo(20, -28, 4, -28); g.quadraticCurveTo(-20, -28, -40, -36); paint(g, "#047A3B", 2);
      g.beginPath(); g.moveTo(20, -40); g.lineTo(26, -36); g.lineWidth = 2; g.stroke(); // a tiny arm
      g.fillStyle = INK; g.beginPath(); g.arc(37, -58, 1.6, 0, Math.PI * 2); g.fill();
      g.restore(); return [-4, -46];
    }
    if (kind === "parade") { // a flat float with a skirt, flags and confetti falling (slowly; no flashing)
      g.beginPath(); g.rect(-34, -18, 68, 12); paint(g, "#F8BA0F", 2);
      g.fillStyle = INK; [-24, 24].forEach(function (x) { g.beginPath(); g.arc(x, -3, 4, 0, Math.PI * 2); g.fill(); });
      [[-30, "#D21219"], [30, "#3A9FD8"]].forEach(function (f) { var x = /** @type {number} */ (f[0]); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, -18); g.lineTo(x, -48); g.stroke(); g.beginPath(); g.moveTo(x, -48); g.lineTo(x + 12, -44); g.lineTo(x, -40); g.closePath(); paint(g, /** @type {string} */ (f[1]), 1); });
      var cols = ["#D21219", "#F8BA0F", "#047A3B", "#3A9FD8", "#8B4FB0"];
      for (var i = 0; i < 22; i++) { var t = (ms / 2600 + i / 22) % 1; g.fillStyle = cols[i % 5]; g.fillRect(-60 + ((i * 37) % 120) + Math.sin(t * 8 + i) * 6, -110 + t * 110, 3, 2); }
      return [-4, -18];
    }
    // the machines: golf cart, snowmobile
    if (kind === "golf") {
      g.beginPath(); g.moveTo(-24, -6); g.lineTo(24, -6); g.lineTo(26, -20); g.lineTo(-22, -20); g.closePath(); paint(g, PAPER, 2);
      g.lineWidth = 2; g.beginPath(); g.moveTo(-20, -20); g.lineTo(-20, -60); g.moveTo(18, -20); g.lineTo(20, -60); g.stroke();
      g.beginPath(); g.rect(-24, -64, 48, 5); paint(g, "#047A3B", 1.6); // the roof
      g.fillStyle = INK; [-14, 16].forEach(function (x) { g.beginPath(); g.arc(x, -5, 5, 0, Math.PI * 2); g.fill(); });
      return [-6, -20];
    }
    // snowmobile
    g.beginPath(); g.moveTo(-26, -6); g.lineTo(10, -6); g.lineTo(28, -12); g.lineTo(22, -22); g.lineTo(-20, -22); g.closePath(); paint(g, "#D21219", 2);
    g.lineWidth = 2.4; g.beginPath(); g.moveTo(-26, -2); g.lineTo(14, -2); g.moveTo(20, 0); g.lineTo(34, 0); g.quadraticCurveTo(38, 0, 38, -4); g.stroke(); // track and ski
    for (var k = 0; k < 6; k++) { var v = (ms / 350 + k / 6) % 1; g.globalAlpha = 1 - v; g.fillStyle = "#e4e9f1"; g.strokeStyle = "#a9b2c0"; g.lineWidth = 1; g.beginPath(); g.arc(-30 - v * 30, -4 - v * 16, 2 + k % 3, 0, Math.PI * 2); g.fill(); g.stroke(); }
    g.globalAlpha = 1; return [-8, -22];
  }

  // Rides that lift you off the trail or move you some other odd way. frac = how far through the ride.
  /** @param {CanvasRenderingContext2D} g @param {string} kind @param {number} f @param {number} ms @param {number} tilt @param {number} pose @param {DrawMe} me @param {number[]} [at] */
  function air(g, kind, f, ms, tilt, pose, me, at) {
    var i, y;
    // Everything that flies goes up and down the screen with a finger dragged up and down it, and still comes down on
    // time (owner, Dec 17 2026: "Up-down drag should move it up and down the screen"; env() is 0 at the start and end)
    if (FLY.indexOf(kind) >= 0 && kind !== "glider") g.translate(0, -env(f) * glide * 45);
    if (FLY.indexOf(kind) >= 0 && f > 0.85) settle(); // coming in to land: finish the turn, upright for touch-down
    if (kind === "zip") { // hanging under the trolley (the cable itself: cable() below, drawn by js/hikedraw.js)
      g.strokeStyle = "#5b5f66"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -HANG); g.lineTo(-3, -58); g.stroke();
      g.save(); g.translate(0, -HANG); g.beginPath(); g.arc(0, -4, 4, 0, Math.PI * 2); paint(g, "#F8BA0F", 1.2); g.restore();
      me(g, { cheer: true, pose: f < 0.97 ? 1 : 0 }); return;
    }
    // on the trail (not up in the air): square to the slope like the hiker (owner, Dec 16 2026)
    if (kind === "bushwhack" || kind === "warp" || kind === "teleport" || kind === "tramp") g.rotate(tilt);
    if (kind === "bushwhack") { // running through the trees: branches and leaves flying round you
      me(g, { pose: Math.floor(ms / 90) });
      for (i = 0; i < 24; i++) { var u = (ms / 500 + i / 24) % 1; // more debris (owner, Dec 17 2026) g.save(); g.globalAlpha = 1 - u; g.translate(10 - u * 70, -40 + Math.sin(i * 2.3) * 30 - u * 20); g.rotate(u * 6 + i);
        g.strokeStyle = i % 2 ? "#5b3a1c" : "#047A3B"; g.lineWidth = i % 2 ? 1.6 : 3; g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.stroke(); g.restore(); }
      return;
    }
    if (kind === "cannon") { // an old-school cannon on a big wooden wheel (owner, Dec 17 2026): the fuse fizzes, boom, and you fly
      // It stays locked where you lit it, and you don't move till it fires (owner, Dec 17 2026: "Keep the cannon locked in
      // place. Don't start moving forward until it is launched"): at = where it stands, from js/hikedraw.js.
      var fuse = FUSE, fly = Math.max(0, (f - fuse) / (1 - fuse)), spot = at || [-fly * 160, 0, tilt];
      /** @param {number} dx */ function onCannon(dx) { g.translate(spot[0], spot[1]); g.rotate(spot[2]); g.translate(dx, 0); }
      g.save(); onCannon(-6);
      g.save(); g.translate(0, -16); g.rotate(-0.55); g.beginPath(); g.moveTo(-16, -8); g.lineTo(30, -6); g.lineTo(30, 6); g.lineTo(-16, 8); g.quadraticCurveTo(-24, 0, -16, -8); paint(g, "#2a2a2a", 1.6);
      g.strokeStyle = "#5b5f66"; g.lineWidth = 2; g.beginPath(); g.moveTo(30, -7); g.lineTo(30, 7); g.stroke(); g.restore(); // barrel, rim
      g.beginPath(); g.arc(0, -12, 12, 0, Math.PI * 2); paint(g, "#8a5a2b", 2); // the big wooden wheel
      g.lineWidth = 1.4; g.beginPath(); for (i = 0; i < 8; i++) { var sp = i * Math.PI / 4; g.moveTo(0, -12); g.lineTo(Math.cos(sp) * 11, -12 + Math.sin(sp) * 11); } g.stroke();
      if (f < fuse) { // the fuse burning down, sparks
        var fl = 1 - f / fuse; g.strokeStyle = "#5b3a1c"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-14, -26); g.quadraticCurveTo(-22, -34, -20 - fl * 6, -36 - fl * 6); g.stroke();
        g.fillStyle = "#F8BA0F"; for (i = 0; i < 6; i++) { var sa = i + ms / 60; g.fillRect(-20 - fl * 6 + Math.cos(sa) * 4, -36 - fl * 6 + Math.sin(sa) * 4, 1.6, 1.6); }
      } else if (fly < 0.3) { g.fillStyle = "rgba(160, 160, 160, " + (0.7 * (1 - fly / 0.3)) + ")"; g.beginPath(); g.arc(30, -42, 10 + fly * 90, 0, Math.PI * 2); g.fill(); } // boom: one puff of smoke, no flash
      g.restore();
      if (f < fuse) { onCannon(6); g.translate(0, -36); g.rotate(-0.55); g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); paint(g, PAPER, 1.4); return; } // your head poking out of the barrel
      y = arc(fly, 190); g.translate(0, -y); g.rotate(-0.5 + fly); me(g, { cheer: true, pose: 1 }); return;
    }
    if (kind === "jetpack") { // the Jetpack Peak Power-up (owner, Dec 17 2026): up off the trail on two big flames, along, and down
      var e = f < 0.2 ? f / 0.2 : f > 0.8 ? (1 - f) / 0.2 : 1; y = 80 * e * e * (3 - 2 * e);
      g.translate(0, -y); rollAt(g, 25, 40); // spins and flips with your finger circling (owner, Dec 18 2026)
      var fl = (y > 2 ? 16 : 6) + Math.sin(ms / 40) * 3; // the flames, big while flying
      [-24, -19].forEach(function (dx) {
        g.fillStyle = "#F07F1A"; g.beginPath(); g.moveTo(dx - 3, -26); g.lineTo(dx, -26 + fl); g.lineTo(dx + 3, -26); g.closePath(); g.fill();
        g.fillStyle = "#F8BA0F"; g.beginPath(); g.moveTo(dx - 1.5, -26); g.lineTo(dx, -26 + fl * 0.6); g.lineTo(dx + 1.5, -26); g.closePath(); g.fill();
      });
      me(g, { pose: 1, me: { gear: HikeGear.look().gear.concat(["jetpack"]) } }); return;
    }
    if (kind === "jump") { y = arc(f, 130); g.translate(0, -y); me(g, { cheer: true, pose: 1 }); return; }
    if (kind === "rocket") { // Rocket shoes (owner, Dec 17 2026: "Shoes tied on. Launch. Straight up, spin", then "Get rid of the crash landing": you land on your feet)
      var up1 = f < 0.12 ? 0 : f < 0.55 ? (f - 0.12) / 0.43 : f < 0.72 ? 1 : f < 0.86 ? 1 - (f - 0.72) / 0.14 : 0;
      y = 110 * (f < 0.55 ? up1 * (2 - up1) : up1 * up1); g.rotate(tilt);
      g.translate(0, -y); if (f > 0.5 && f < 0.75) { g.translate(0, -30); g.rotate((f - 0.5) / 0.25 * Math.PI * 4); g.translate(0, 30); } // two spins at the top
      me(g, { pose: 1, cheer: f > 0.12 && f < 0.5, me: { shoes: "rocket", fire: f < 0.72 && f > 0.04 } }); return; // the shoes go on the feet (js/hikehiker.js)
    }
    if (kind === "glider") { // hanging under a triangle wing
      // Drag a finger up or down the picture to fly higher or lower (owner, Dec 17 2026: "bring the hang glider up and
      // down, but make sure it still lands back on time"): env() still brings you down to the trail as the time runs out.
      y = arc(Math.min(1, f * 1.6), 70) * (f > 0.6 ? 1 - (f - 0.6) / 0.4 : 1);
      g.translate(0, -env(f) * Math.max(8, Math.min(120, 60 + y * 0.6 + glide * 70))); // the wing is held over your head
      rollAt(g, 60, 60); // loops with your finger circling
      g.beginPath(); g.moveTo(-50, -62); g.lineTo(54, -66); g.lineTo(6, -82); g.closePath(); paint(g, "#D21219", 1.6);
      g.lineWidth = 1.2; g.beginPath(); g.moveTo(4, -70); g.lineTo(4, -48); g.moveTo(-6, -48); g.lineTo(14, -48); g.stroke();
      HikeSecrets2.formation(g); // the flock flying in a V with you (hidden extra 10)
      me(g, { cheer: true, pose: 1 }); return;
    }
    if (kind === "tramp") { // a trampoline that comes with you
      var b = Math.abs(Math.sin(f * Math.PI * 6)) * 70;
      g.save(); g.lineWidth = 2; g.beginPath(); g.moveTo(-22, 0); g.lineTo(-18, -10); g.moveTo(22, 0); g.lineTo(18, -10); g.stroke();
      g.beginPath(); g.moveTo(-22, -10); g.quadraticCurveTo(0, -10 + (b < 6 ? 5 : 0), 22, -10); g.lineWidth = 2.6; g.stroke(); g.restore();
      g.translate(0, -10 - b); me(g, { cheer: b > 20, pose: 0 }); return;
    }
    if (kind === "hotair") { // in a basket under a striped balloon
      y = 12 + 48 * env(f) + arc(f, 110); // basket on the ground at the start and end (its floor is 12 px under you)
      g.translate(0, -y); rollAt(g, 45, 70); // spins and flips with your finger circling (owner, Dec 18 2026)
      g.beginPath(); g.rect(-14, -4, 28, 16); paint(g, "#b98b4e", 1.6);
      g.lineWidth = 1; g.beginPath(); g.moveTo(-13, -4); g.lineTo(-24, -70); g.moveTo(13, -4); g.lineTo(24, -70); g.stroke();
      g.beginPath(); g.arc(0, -104, 42, 0, Math.PI * 2); g.save(); g.clip();
      ["#D21219", "#F8BA0F", "#047A3B", "#3A9FD8", "#8B4FB0", "#F07F1A"].forEach(function (c, j) { g.fillStyle = c; g.fillRect(-42 + j * 14, -150, 14, 92); }); g.restore();
      g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.arc(0, -104, 42, 0, Math.PI * 2); g.stroke();
      g.translate(0, 8); me(g, { cheer: true, pose: 0 }); return;
    }
    if (kind === "teleport") { // sparkle out, sparkle in further on (fades, no flashing)
      var a = f < 0.4 ? 1 - f / 0.4 : f > 0.6 ? (f - 0.6) / 0.4 : 0;
      g.save(); g.globalAlpha = a; me(g, { pose: 0 }); g.restore();
      g.fillStyle = "#8B4FB0"; for (i = 0; i < 12; i++) { var r = 14 + (1 - a) * 22, ang = i * Math.PI / 6 + ms / 300; g.globalAlpha = 1 - a * 0.7; g.fillRect(Math.cos(ang) * r - 1, -52 + Math.sin(ang) * r * 1.4 - 1, 2.4, 2.4); } // ring kept above the trail
      g.globalAlpha = 1; return;
    }
    if (kind === "gravity") { // floating slowly up and back down, kicking your legs with Left / Right (owner, Dec 17 2026)
      y = 80 * Math.sin(Math.PI * f) * Math.sin(Math.PI * f) + Math.sin(ms / 400) * 4 * Math.sin(Math.PI * f);
      g.rotate(tilt); g.translate(0, -y); me(g, { cheer: true, pose: pose }); return;
    }
    if (kind === "eagle") { // an eagle has your pack in its feet
      y = 40 * env(f) + arc(f, 120); g.translate(0, -y); rollAt(g, 40, 50); // spins and flips with your finger circling
      me(g, { cheer: false, pose: 1 });
      var flap = Math.sin(ms / 110) * 18;
      g.translate(-8, -72);
      g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, 10); g.lineTo(-6, 20); g.moveTo(4, 10); g.lineTo(2, 20); g.stroke(); // legs down to the pack
      g.beginPath(); g.ellipse(0, 4, 16, 7, -0.1, 0, Math.PI * 2); paint(g, "#5b3a1c", 1.4);
      g.beginPath(); g.arc(16, -1, 5, 0, Math.PI * 2); paint(g, PAPER, 1.4);
      g.fillStyle = "#F8BA0F"; g.beginPath(); g.moveTo(20, -2); g.lineTo(26, 0); g.lineTo(20, 2); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-30, -20 - flap, -54, -8 - flap); g.quadraticCurveTo(-28, -2, -6, 6); paint(g, "#5b3a1c", 1.4);
      g.beginPath(); g.moveTo(6, 0); g.quadraticCurveTo(24, -24 - flap, 44, -14 - flap); g.quadraticCurveTo(24, -4, 6, 6); paint(g, "#5b3a1c", 1.4);
      return;
    }
    if (kind === "warp") { // a blur of copies of you behind, and a clock spinning
      for (i = 5; i >= 1; i--) { g.save(); g.globalAlpha = 0.12 * (6 - i); g.translate(-i * 14, 0); me(g, { pose: Math.floor(ms / 60) + i }); g.restore(); }
      me(g, { pose: Math.floor(ms / 60) });
      g.translate(0, -100); g.beginPath(); g.arc(0, 0, 14, 0, Math.PI * 2); paint(g, PAPER, 1.6);
      g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(ms / 60) * 10, Math.sin(ms / 60) * 10); g.moveTo(0, 0); g.lineTo(Math.cos(ms / 700) * 6, Math.sin(ms / 700) * 6); g.stroke();
      return;
    }
    if (kind === "dragon") { // riding a green dragon, wings beating, flying along the slope (its tail stays out of the hill)
      y = 40 * env(f) + arc(f, 120); g.rotate(tilt); g.translate(0, -y); rollAt(g, 25, 60); // spins and flips with your finger circling
      var w = Math.sin(ms / 140) * 22;
      g.beginPath(); g.moveTo(-60, -10); g.quadraticCurveTo(-30, -30, 0, -24); g.quadraticCurveTo(26, -22, 36, -40); g.lineTo(52, -42); g.lineTo(50, -34); g.lineTo(38, -32); g.quadraticCurveTo(26, -6, 0, -8); g.quadraticCurveTo(-30, -6, -60, -10); paint(g, "#047A3B", 1.8);
      g.beginPath(); g.moveTo(-10, -22); g.quadraticCurveTo(-26, -60 - w, -50, -64 - w); g.quadraticCurveTo(-30, -40, -20, -20); paint(g, "#2f8f55", 1.4);
      g.fillStyle = "#F07F1A"; g.beginPath(); g.moveTo(52, -38); g.lineTo(70 + Math.sin(ms / 80) * 4, -42); g.lineTo(70 + Math.sin(ms / 90) * 4, -32); g.closePath(); g.fill(); // a little fire
      g.translate(-4, -24); me(g, { pose: 0, me: { sit: true } }); return;
    }
    // ufo: beamed up, carried, beamed down; then a little alien pops out of the dome and waves before the UFO flies
    // off (owner, Dec 17 2026: "UFO needs a little alien that pops out after it sets you back down and waves before
    // the UFO flies off"). Timing is Claude's: up by 0.25, down by 0.65, the alien 0.65 to 0.88, gone by 1.
    var up = f < 0.25 ? f / 0.25 : f > 0.45 ? Math.max(0, (0.65 - f) / 0.2) : 1;
    var pop = f < 0.65 ? 0 : f < 0.7 ? (f - 0.65) / 0.05 : f < 0.83 ? 1 : f < 0.88 ? (0.88 - f) / 0.05 : 0; // the alien, in and out
    var off = f < 0.88 ? 0 : (f - 0.88) / 0.12; // flying away, up and to the right
    g.save(); g.translate(off * off * 260, -150 - off * 120);
    if (f < 0.65) { g.fillStyle = "rgba(248, 186, 15, .25)"; g.beginPath(); g.moveTo(-10, 6); g.lineTo(10, 6); g.lineTo(34, 150 + 34 * Math.tan(tilt)); g.lineTo(-34, 150 - 34 * Math.tan(tilt)); g.closePath(); g.fill(); } // the beam stops on the trail, whatever the slope
    if (pop > 0) alien(g, pop, ms);
    g.beginPath(); g.ellipse(0, 0, 40, 9, 0, 0, Math.PI * 2); paint(g, "#9aa0a8", 1.8);
    g.beginPath(); g.ellipse(0, -6, 16, 12, 0, Math.PI, 0); paint(g, "#cfe6f5", 1.4);
    g.restore();
    g.translate(0, -up * 130); rollAt(g, 25, 30); g.rotate(Math.sin(ms / 300) * 0.3 * up); me(g, { cheer: up > 0, pose: 0 }); // you spin and flip in the beam with your finger
  }
  // The little green alien, up out of the UFO's dome (pop 0..1) and waving.
  /** @param {CanvasRenderingContext2D} g @param {number} pop @param {number} ms */
  function alien(g, pop, ms) {
    g.save(); g.translate(0, -10 - pop * 16); g.lineCap = "round";
    var wave = Math.sin(ms / 110) * 0.6;
    g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(5, 2); g.lineTo(13, -6); g.lineTo(13 + Math.sin(wave) * 6, -13); g.stroke(); // a waving arm
    g.beginPath(); g.moveTo(-4, -9); g.lineTo(-8, -17); g.moveTo(4, -9); g.lineTo(8, -17); g.stroke(); // antennae
    g.fillStyle = "#6cc04a"; [[-8, -17], [8, -17]].forEach(function (q) { g.beginPath(); g.arc(q[0], q[1], 2, 0, Math.PI * 2); g.fill(); });
    g.beginPath(); g.ellipse(0, -1, 8, 9, 0, 0, Math.PI * 2); paint(g, "#6cc04a", 1.4); // head
    g.fillStyle = INK; [[-3.5, -2], [3.5, -2]].forEach(function (q) { g.beginPath(); g.ellipse(q[0], q[1], 2.2, 3.2, 0, 0, Math.PI * 2); g.fill(); }); // big eyes
    g.restore();
  }

  // What the speed boosts and the size switches look like, drawn on top of the hiker-frame (before or after you).
  /** pogo stick bounce height for the hiker @param {string} look @param {number} ms */
  function lift(look, ms) { return look === "pogo" ? Math.abs(Math.sin(ms / 130)) * 22 : look === "blades" ? 5 : look === "skates" ? 5 : 0; } // skates and blades stand you on them, not in the trail (blades 7 -> 5 Dec 20 2026: wheels touch the trail)
  /** Ninja: one clean turn per Spin tap, starting and ending upright (owner, Dec 17 2026); sp = 0..1 through it, or -1
   * @param {string} look @param {number} ms @param {number} [sp] */
  function spin(look, ms, sp) { var turn = sp !== undefined && sp >= 0 ? sp * sp * (3 - 2 * sp) * Math.PI * 2 : -1;
    if (look === "blades" || look === "skates") return 0.14; // skating: leaning into it; the Trick's 360 is twirl() below
    return look === "ninja" ? Math.max(0, turn) : look === "speed" ? Math.sin(ms / 70) * 0.12 : 0; }
  /** Skates' Trick: a jumping 360 spin round you, like a skater (owner, Dec 18 2026: "Rollerblade trick should be a
   * 360 spin, not a flip"), drawn as the hiker's width going to nothing and back, facing back halfway. 1 = no spin.
   * @param {string} look @param {number | undefined} sp 0..1 through the trick, or -1 */
  function twirl(look, sp) {
    if ((look !== "blades" && look !== "skates") || sp === undefined || sp < 0) return 1;
    var c = Math.cos(sp * sp * (3 - 2 * sp) * Math.PI * 2);
    return Math.abs(c) < 0.06 ? (c < 0 ? -0.06 : 0.06) : c; // never quite zero wide
  }
  /** under your feet: pogo stick, rollerblades, ice skates, rocket flames; behind you: the tailwind
   * @param {CanvasRenderingContext2D} g @param {string} look @param {number} ms @param {number} up how high you are off the trail */
  function under(g, look, ms, up) {
    g.save(); g.lineCap = "round"; g.strokeStyle = INK;
    if (look === "pogo") { g.lineWidth = 2; g.beginPath(); g.moveTo(4, -26); g.lineTo(4, up); g.stroke(); g.beginPath(); g.moveTo(-4, -8); g.lineTo(12, -8); g.stroke(); g.lineWidth = 1.2; g.beginPath(); for (var i = 0; i < 4; i++) { g.moveTo(1, -4 + i * 2.4); g.lineTo(7, -3 + i * 2.4); } g.stroke(); }
    if (look === "tramp") { // the trampoline on the trail under you (up px down from your boots); its mat sags as you land
      g.save(); g.translate(0, up); g.lineWidth = 2; g.beginPath(); g.moveTo(-22, 0); g.lineTo(-18, -10); g.moveTo(22, 0); g.lineTo(18, -10); g.stroke();
      g.beginPath(); g.moveTo(-22, -10); g.quadraticCurveTo(0, -10 + (up < 6 ? 5 : 0), 22, -10); g.lineWidth = 2.6; g.stroke(); g.restore();
    }
    if (look === "tailwind") { g.strokeStyle = "#8a8d94"; g.lineWidth = 1.2; g.beginPath(); for (var j = 0; j < 7; j++) { var t = (ms / 400 + j / 7) % 1, x = -90 + t * 80, y = -60 + j * 9; g.moveTo(x, y); g.lineTo(x + 26, y); } g.stroke(); }
    g.restore();
  }

  // The unicycle, under you while you pedal it. a = the crank angle.
  /** @param {CanvasRenderingContext2D} g @param {number} a */
  function unicycle(g, a) {
    g.save(); g.strokeStyle = INK; g.lineWidth = 2;
    g.beginPath(); g.arc(4, -11, 11, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 1; g.beginPath(); for (var i = 0; i < 6; i++) { var s = a + i * Math.PI / 3; g.moveTo(4, -11); g.lineTo(4 + Math.cos(s) * 11, -11 + Math.sin(s) * 11); } g.stroke();
    g.lineWidth = 2; g.beginPath(); g.moveTo(4, -11); g.lineTo(1, -24); g.stroke();
    g.beginPath(); g.ellipse(1, -25, 6, 2, 0, 0, Math.PI * 2); paint(g, "#D21219", 1.2);
    g.restore();
  }

  // Shoes drawn on the hiker's own feet wherever the legs are (owner, Dec 17 2026: "Keep all the shoe items on the
  // feet"): rocket shoes with the laces tied on (flames out of the heels while going), rollerblades, ice skates.
  /** @param {CanvasRenderingContext2D} g @param {string} kind @param {number[][]} feet the boots, back and front @param {number} ms @param {boolean} fire */
  function shoes(g, kind, feet, ms, fire) {
    g.save(); g.lineCap = "round";
    feet.forEach(function (p) {
      if (kind === "rocket") {
        g.beginPath(); g.roundRect(p[0] - 5, p[1] - 4, 13, 6, 2); paint(g, "#D21219", 1.2);
        g.strokeStyle = PAPER; g.lineWidth = 1; g.beginPath(); g.moveTo(p[0] - 1, p[1] - 4); g.lineTo(p[0] + 3, p[1] - 1); g.moveTo(p[0] + 3, p[1] - 4); g.lineTo(p[0] - 1, p[1] - 1); g.stroke(); // laces
        g.fillStyle = "#5b5f66"; g.fillRect(p[0] - 7, p[1] - 3, 3, 4); // the rocket on the heel
        if (fire) { var l = 12 + Math.sin(ms / 40 + p[0]) * 3; g.fillStyle = "#F07F1A"; g.beginPath(); g.moveTo(p[0] - 7, p[1] + 1); g.lineTo(p[0] - 5.5, p[1] + l); g.lineTo(p[0] - 4, p[1] + 1); g.closePath(); g.fill(); }
      } else if (kind === "blades") {
        g.fillStyle = "#D21219"; g.fillRect(p[0] - 6, p[1] - 1, 14, 2.4); g.fillStyle = INK;
        [-4, 0, 4].forEach(function (d) { g.beginPath(); g.arc(p[0] + 1 + d, p[1] + 3, 1.8, 0, Math.PI * 2); g.fill(); });
      } else if (kind === "skates") {
        g.strokeStyle = "#5b5f66"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(p[0] - 6, p[1] + 3); g.lineTo(p[0] + 9, p[1] + 3); g.quadraticCurveTo(p[0] + 11, p[1] + 2, p[0] + 10, p[1]); g.stroke();
      }
    });
    g.restore();
  }
  // Lawn mower as a push mower (owner, Dec 17 2026): you walk behind it, hands on the handle; js/hikeworld.js cuts the grass.
  /** @param {CanvasRenderingContext2D} g @param {number} ms @param {DrawMe} me */
  function pushMower(g, ms, me) {
    g.beginPath(); g.moveTo(16, -4); g.lineTo(38, -4); g.lineTo(36, -12); g.lineTo(18, -12); g.closePath(); paint(g, "#047A3B", 1.6); // deck
    g.beginPath(); g.rect(24, -18, 8, 6); paint(g, "#5b5f66", 1.2); // engine
    g.fillStyle = INK; [19, 35].forEach(function (x) { g.beginPath(); g.arc(x, -3, 3, 0, Math.PI * 2); g.fill(); });
    g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(18, -12); g.lineTo(6, -34); g.lineTo(4, -36); g.stroke(); // handle up to your hands
    for (var j = 0; j < 5; j++) { var u = (ms / 380 + j / 5) % 1; g.fillStyle = "#047A3B"; g.globalAlpha = 1 - u; g.fillRect(14 - u * 22, -6 - u * 12 + Math.sin(j * 3) * 3, 2, 3.4); } // clippings out the back
    g.globalAlpha = 1;
    me(g, { pose: Math.floor(ms / 160) });
  }

  // Gummy worm rush (owner, Dec 17 2026: "colorful gummy worms flashing on the screen behind him", then "replace the
  // head with a big head that actually eats the gummy worms"): worms in the ADK colours fly in from ahead, wriggling,
  // and into the big head's open mouth (js/hikehiker.js). Each one moves smoothly (no strobing). In the hiker's frame.
  var MOUTH = [6, -54]; // about where the big head's mouth is when you run (px from your boots); the face looks out of the screen since Dec 20 2026
  /** @param {CanvasRenderingContext2D} g @param {number} ms @param {number} f 0..1 through the rush */
  function worms(g, ms, f) {
    var cols = ["#D21219", "#F8BA0F", "#047A3B", "#3A9FD8", "#F07F1A", "#8B4FB0"];
    g.save(); g.lineCap = "round"; g.lineWidth = 3.4;
    for (var i = 0; i < 10; i++) {
      var u = (ms / 700 + i / 10) % 1, sx = 140 + Math.sin(i * 2.1) * 30, sy = -90 - Math.sin(i * 1.7) * 50; // where it comes from
      var x = sx + (MOUTH[0] - sx) * u, y = sy + (MOUTH[1] - sy) * u - Math.sin(Math.PI * u) * 20, a = Math.sin(ms / 120 + i) * 0.8 + Math.atan2(MOUTH[1] - sy, MOUTH[0] - sx);
      g.globalAlpha = Math.min(1, (1 - u) * 6) * Math.min(1, f * 8, (1 - f) * 8); g.strokeStyle = cols[i % cols.length];
      var w = Math.sin(ms / 60 + i) * 3; // the wriggle
      g.beginPath(); g.moveTo(x - Math.cos(a) * 7, y - Math.sin(a) * 7); g.quadraticCurveTo(x - Math.sin(a) * w, y + Math.cos(a) * w, x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.stroke();
    }
    g.restore();
  }
  return { runIn: runIn, flies: flies, glideNow: glideNow, steer: steer, spinTo: spinTo, settle: settle, rollAt: rollAt, fired: fired, cable: cable, shoes: shoes, worms: worms, has: has, draw: draw, lift: lift, spin: spin, twirl: twirl, under: under, unicycle: unicycle };
})();
