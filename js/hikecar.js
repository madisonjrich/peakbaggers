// @ts-check
// HIKING SIMULATOR: THE CAR AND THE ANGRY BEAR (owner, Dec 12 2026):
//   "New cheat code, car that lets you just hold the gas pedal": drive() draws you in a little red convertible.
//   "Add animation for back to car, hopping in the car and speeding away": finale() plays at the end of the hike.
//   "Cheat code angry bear that chases you and makes you go faster": chaser() draws the bear right behind you.
// Drawn in the hiker's own frame ((0, 0) = the boots on the ground) unless it says otherwise. Shapes are Claude's.
var HikeCar = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", RED = "#D21219", VERT = 3, S = 4.2; // S: seconds the finale lasts
  /** smooth 0..1 @param {number} x */
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  // The car body, wheels and steering wheel, in front of whoever sits in it. spin = wheel angle.
  /** @param {CanvasRenderingContext2D} g @param {number} spin @param {number} [down] the body sinks this far on its springs (the wheels don't) */
  function body(g, spin, down) {
    g.save(); g.translate(0, down || 0);
    g.strokeStyle = INK; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 2; g.fillStyle = RED;
    g.beginPath(); g.moveTo(-38, -8); g.lineTo(-38, -23); g.lineTo(-14, -23); g.lineTo(-12, -19); g.lineTo(18, -19); // trunk, seat back, door
    g.lineTo(26, -21); g.lineTo(40, -17); g.quadraticCurveTo(44, -15, 43, -8); g.closePath(); g.fill(); g.stroke(); // hood
    g.beginPath(); g.moveTo(18, -19); g.lineTo(14, -31); g.stroke(); // windshield
    g.lineWidth = 1.5; g.beginPath(); g.moveTo(10, -19); g.lineTo(5, -27); g.stroke(); // steering column
    g.beginPath(); g.ellipse(5, -27, 1.5, 4.5, 0.5, 0, Math.PI * 2); g.stroke(); // steering wheel
    g.fillStyle = "#F8BA0F"; g.beginPath(); g.arc(41, -13, 2, 0, Math.PI * 2); g.fill(); // headlight
    g.restore();
    [-24, 26].forEach(function (x) { // wheels with spokes, turning
      g.fillStyle = INK; g.beginPath(); g.arc(x, -7, 7, 0, Math.PI * 2); g.fill();
      g.strokeStyle = PAPER; g.lineWidth = 1.2; g.beginPath();
      for (var i = 0; i < 3; i++) { var a = spin + i * Math.PI / 3; g.moveTo(x + Math.cos(a) * 5, -7 + Math.sin(a) * 5); g.lineTo(x - Math.cos(a) * 5, -7 - Math.sin(a) * 5); }
      g.stroke(); g.strokeStyle = INK;
    });
  }
  /** Speed lines and puffs of exhaust behind the car. @param {CanvasRenderingContext2D} g @param {number} ms @param {number} k 0..1 how fast */
  function speed(g, ms, k) {
    if (k <= 0) return;
    g.save(); g.strokeStyle = INK; g.lineWidth = 1.4; g.globalAlpha = Math.min(1, k * 1.5); g.beginPath();
    for (var i = 0; i < 4; i++) { var x = -46 - ((ms / 6 + i * 23) % 60) * k, y = -10 - i * 6; g.moveTo(x, y); g.lineTo(x - 18 * k, y); }
    g.stroke();
    g.fillStyle = PAPER; g.lineWidth = 1.2;
    for (var j = 0; j < 3; j++) { var d = (ms / 4 + j * 30) % 90; g.beginPath(); g.arc(-42 - d, -5 - d * 0.12, 2 + d * 0.06, 0, Math.PI * 2); g.fill(); g.stroke(); }
    g.restore();
  }

  // Driving (the Car Peak Power-up): you sit in the car, which tips with the slope. hiker draws you sitting.
  /** @param {CanvasRenderingContext2D} g @param {number} ms @param {number} grade @param {(g: CanvasRenderingContext2D) => void} hiker
   * @param {number} [sq] how far the body (and you) sink on the springs, px (the bouncing car below) */
  function drive(g, ms, grade, hiker, sq) {
    g.save(); g.rotate(-Math.atan(VERT * grade / 100));
    g.scale(1.35, 1.35); // a car a bit bigger than you
    speed(g, ms, 1);
    var down = (sq || 0) / 1.35;
    g.save(); g.translate(-4, -8 + down); g.scale(1 / 1.35, 1 / 1.35); hiker(g); g.restore();
    body(g, ms / 40, down);
    g.restore();
  }

  // Bumps and jumps (owner, Dec 20 2026: "Car should bump over rocks and launch off slope changes"; then, after
  // research on Line Rider and dirt bike games, "Yes" to a real two-wheel car). Like those games, the car is a few points
  // moved by gravity each frame (Verlet: a point keeps the speed it had last frame) and tied together: two wheels, two
  // body points over them, a stiff frame and a SPRING (with damping) from each body point down to its wheel, the
  // suspension. A wheel that sinks into the trail, or into a rock on it, is pushed back up on top. Jumps, bumps, bounces
  // and landings all come out of that; nothing is scripted. The car is only ever where your steps put it: each frame its
  // points slide along with you, so the steps (100 in 4 s) are the same as before. Everything is in px, measured up
  // from the trailhead's height. All numbers are Claude's.
  var G = 350, KICK = 150, SUB = 1 / 120, SPRING = 0.05, DAMP = 0.992, RIGHT = 0.3;
  // KICK: the most upward speed the trail can give a wheel (px a second), so a rock's steep face can't fling it;
  // SPRING: how stiff (share fixed per pass); RIGHT: past this tilt (radians off the trail) it rights itself, so it never
  // ends up stuck on its roof
  // Each ride with wheels (or a board) that uses this, in its own drawing's px, before any Tiny / Giant scaling
  // (owner, Dec 20 2026: "Actually build for the other riding items first"): rear / front = the wheels' middles across,
  // cy = their height (negative = up), r = their radius, ride = how high the body sits over them on its springs.
  // The unicycle (one wheel, it falls over on its own), the boat, the jet and animals with legs are left out.
  /** @typedef {{ rear: number, front: number, cy: number, r: number, ride: number }} Spec */
  /** @type {Record<string, Spec>} */
  var SPECS = {
    car: { rear: -32.4, front: 35.1, cy: -9.45, r: 9.45, ride: 18 }, // the car is drawn 1.35 times bigger
    dirtbike: { rear: -14, front: 15, cy: -7, r: 7, ride: 14 },
    atv: { rear: -13, front: 13, cy: -7, r: 7.5, ride: 14 },
    bike: { rear: -15, front: 18, cy: -7, r: 7, ride: 14 },
    scooter: { rear: -10, front: 12, cy: -2.5, r: 2.5, ride: 8 },
    skate: { rear: -9, front: 14, cy: -1, r: 2.4, ride: 6 },
    board: { rear: -12, front: 18, cy: -3, r: 3, ride: 6 } // the snowboard: two ends of the board instead of wheels
  };
  /** the springy model for this ride, scaled (Tiny, Giant), or null @param {string} kind @param {number} [k] */
  function spec(kind, k) {
    var o = SPECS[kind]; if (!o) return null; k = k || 1;
    return { rear: o.rear * k, front: o.front * k, cy: o.cy * k, r: o.r * k, ride: o.ride * k };
  }
  /** @typedef {{ x: number, y: number, ox: number, oy: number }} Pt */
  /** @type {{ t: number, ft: number, pts: Pt[], acc: number, home: number, v: number, kind: string }} */
  var st = { t: -1e9, ft: 0, pts: [], acc: 0, home: 0, v: 0, kind: "" };
  var queued = false, flyingNow = false, lastAir = { x: 0, y: 0, turn: 0, sq: 0 };
  /** @param {number} x @param {number} y @returns {Pt} */
  function pt(x, y) { return { x: x, y: y, ox: x, oy: y }; }
  // sticks: [a, b, rest, stiffness 0..1]: the wheels a fixed distance apart, the body the same, braced corner to corner
  /** @type {[number, number, number, number][]} */
  var STICKS = [];
  /** @param {(ft: number) => [number, number]} xy @param {number} ft @param {number} px @param {() => void} redraw
   * @param {string} [kind] which ride (SPECS), the Car if left out @param {number} [k] its size (Tiny 0.4, Giant 2.4)
   * @returns {{ x: number, y: number, turn: number, sq: number }} where the middle of the wheels' hubs is from your boots on
   * screen (px, y down), the ride's turn (radians, canvas way round) and how far the body sinks on its springs (px) */
  function air(xy, ft, px, redraw, kind, k) {
    var S = spec(kind || "car", k) || SPECS.car, REAR = S.rear, FRONT = S.front, WHEEL = S.r, RIDE = S.ride;
    var now = performance.now(), zero = xy(0)[1], id = (kind || "car") + ":" + (k || 1);
    /** trail height at f (px up from the trailhead), rocks and fallen logs included @param {number} f */
    function ground(f) { return zero - xy(f)[1] + Math.max(HikeArt.rockUnder(f, px), HikeSecrets2.over(f) * px); }
    /** how high a round wheel at x px rests (its bottom, px): it meets a rock's face early and rolls up it @param {number} x */
    function under(x) {
      var top = -1e9;
      for (var i = -3; i <= 3; i++) { var d = WHEEL * i / 3; top = Math.max(top, ground((x + d) / px) + Math.sqrt(WHEEL * WHEEL - d * d) - WHEEL); }
      return top;
    }
    var home = ft * px, dt0 = Math.min(0.05, Math.max(0, (now - st.t) / 1000));
    if (now - st.t <= 1500 && dt0 > 0) { // steps come in whole ones (about 3 px): glide the ride along smoothly instead, or each one would kick it
      st.v += ((ft - st.ft) * px / dt0 - st.v) * Math.min(1, dt0 * 3); // px a second, smoothed
      st.home += st.v * dt0; st.home += (home - st.home) * Math.min(1, dt0 * 3);
    }
    if (now - st.t > 1500 || Math.abs(ft - st.ft) > 80 || st.pts.length < 4 || st.kind !== id) { // a new ride (or a jump in steps): sit it on the trail
      var r0 = under(home + REAR) + WHEEL, f0 = under(home + FRONT) + WHEEL;
      st.pts = [pt(home + REAR, r0), pt(home + FRONT, f0), pt(home + REAR, r0 + RIDE), pt(home + FRONT, f0 + RIDE)];
      var L = FRONT - REAR, D = Math.hypot(L, RIDE);
      STICKS = [[0, 1, L, 1], [2, 3, L, 1], [0, 3, D, 0.5], [1, 2, D, 0.5], [0, 2, RIDE, SPRING], [1, 3, RIDE, SPRING]];
      st.acc = 0; st.t = now; st.home = home; st.v = 0; st.kind = id;
    }
    home = st.home;
    var P = st.pts, dt = Math.min(0.05, (now - st.t) / 1000), n = Math.floor((st.acc + dt) / SUB);
    st.acc = st.acc + dt - n * SUB; st.t = now; st.ft = ft;
    var shift = (home + (REAR + FRONT) / 2 - (P[0].x + P[1].x) / 2) / Math.max(1, n); // slide along with your steps
    for (var s = 0; s < n; s++) {
      P.forEach(function (q) { q.x += shift; q.ox += shift; // carried along, so no sideways speed of its own
        var vx = (q.x - q.ox) * DAMP, vy = (q.y - q.oy) * DAMP; q.ox = q.x; q.oy = q.y; q.x += vx; q.y += vy - G * SUB * SUB; });
      for (var it = 0; it < 4; it++) {
        STICKS.forEach(function (c) {
          var a = P[c[0]], b = P[c[1]], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = (d - c[2]) / d * 0.5 * c[3];
          a.x += dx * m; a.y += dy * m; b.x -= dx * m; b.y -= dy * m;
        });
        [0, 1].forEach(function (i) { var q = P[i], top = under(q.x) + WHEEL; if (q.y < top) { q.y = top; q.oy = Math.max(q.oy, q.y - KICK * SUB); } }); // wheels sit on the trail (pushed up, they keep that speed, up to KICK: that's what throws them off a crest)
        [2, 3].forEach(function (i) { var q = P[i], top = ground(q.x / px) + 2; if (q.y < top) q.y = top; }); // the body never goes through it either
      }
      var ang = Math.atan2(P[1].y - P[0].y, P[1].x - P[0].x), trail = Math.atan2(xy(home / px - 10)[1] - xy(home / px + 10)[1], 20 * px), off = ang - trail;
      if (Math.abs(off) > RIGHT) { var fix = (Math.abs(off) - RIGHT) * Math.sign(off) * 0.15, cx = (P[0].x + P[1].x) / 2, cy = (P[0].y + P[1].y) / 2;
        P.forEach(function (q) { var x = q.x - cx, y = q.y - cy, c = Math.cos(-fix), sn = Math.sin(-fix); q.x = cx + x * c - y * sn; q.y = cy + x * sn + y * c; }); }
    }
    var mx = (P[0].x + P[1].x) / 2, my = (P[0].y + P[1].y) / 2, turn = -Math.atan2(P[1].y - P[0].y, P[1].x - P[0].x);
    var sq = RIDE - (Math.hypot(P[2].x - P[0].x, P[2].y - P[0].y) + Math.hypot(P[3].x - P[1].x, P[3].y - P[1].y)) / 2;
    var moving = P.some(function (q) { return Math.abs(q.y - q.oy) > 0.02; });
    if (moving && !queued) { queued = true; requestAnimationFrame(function () { queued = false; redraw(); }); } // keep bouncing and falling after the button is let go
    flyingNow = [0, 1].every(function (i) { return P[i].y - WHEEL - under(P[i].x) > 1; });
    lastAir = { x: mx - home, y: -(my - (zero - xy(ft)[1])), turn: turn, sq: sq };
    return lastAir;
  }
  /** Move g from your boots to where the ride is (air()), turned with it; draw the ride after this with no slope of its
   * own. Returns how far its body sinks on the springs. @param {CanvasRenderingContext2D} g
   * @param {(ft: number) => [number, number]} xy @param {number} ft @param {number} px @param {() => void} redraw @param {string} kind @param {number} [k] */
  function place(g, xy, ft, px, redraw, kind, k) {
    var S = spec(kind, k); if (!S) return 0;
    var a = air(xy, ft, px, redraw, kind, k);
    g.translate(a.x, a.y); g.rotate(a.turn); g.translate(-(S.rear + S.front) / 2, -S.cy);
    return a.sq;
  }
  /** is the ride in the air? (both wheels off the trail, as last drawn) */
  function flying() { return flyingNow; }
  /** the last air() answer (for tests) */
  function lastPlace() { return lastAir; }

  // The end of the hike, t seconds in: walk to the car parked at the trailhead, hop in, and speed off out of the
  // picture. at = the trailhead on screen. hiker(g, sit, pose) draws you.
  /** @param {CanvasRenderingContext2D} g @param {number} t @param {number} ms @param {[number, number]} at @param {(g: CanvasRenderingContext2D, sit: boolean, pose: number) => void} hiker */
  function finale(g, t, ms, at, hiker) {
    var park = 90, walk = ease(t / 1.2) * (park - 14), hop = t >= 1.2 && t < 1.8 ? (t - 1.2) / 0.6 : -1;
    var go = Math.max(0, t - 2.3), carX = park + 30 * go * go * go + 40 * go * go; // speeds up, faster and faster
    g.save(); g.translate(at[0], at[1]);
    g.save(); g.translate(carX, 0); g.scale(1.35, 1.35);
    if (t >= 1.8) { speed(g, ms, Math.min(1, go * 1.5)); g.save(); g.translate(-4, -8); g.scale(1 / 1.35, 1 / 1.35); hiker(g, true, 0); g.restore(); }
    body(g, go * go * 6);
    g.restore();
    if (t < 1.8) { // walking over, then the hop: up over the door and down into the seat
      var x = hop < 0 ? walk : walk + (park - 5 - walk) * hop, y = hop < 0 ? 0 : -11 * hop - Math.sin(Math.PI * hop) * 30;
      g.save(); g.translate(x, y); hiker(g, false, hop < 0 ? Math.floor(t * 6) : 0); g.restore();
    }
    g.restore();
  }

  // The Angry bear, galloping right behind you with an angry brow and puffs of steam (at = where it runs, on screen).
  /** @param {CanvasRenderingContext2D} g @param {[number, number]} at @param {number} ms @param {[number, number]} [ahead] a point a little further on, for the slope */
  function chaser(g, at, ms, ahead) {
    var bob = Math.abs(Math.sin(ms / 70)) * 2;
    g.save(); g.translate(at[0], at[1]); if (ahead) g.rotate(Math.atan2(ahead[1] - at[1], ahead[0] - at[0])); g.translate(0, -bob); // square to the slope (owner, Dec 16 2026)
    standing(g, ms); // up on its back legs, claws out, teeth showing (owner, Dec 17 2026)
    g.strokeStyle = INK; g.fillStyle = PAPER; g.lineWidth = 1.2;
    for (var i = 0; i < 2; i++) { var d = (ms / 8 + i * 25) % 50; g.beginPath(); g.arc(14 + d * 0.4, -84 - d * 0.5, 2 + d * 0.05, 0, Math.PI * 2); g.fill(); g.stroke(); } // steam
    g.restore();
  }

  // The Angry bear standing up on its back legs (owner, Dec 17 2026: "Make the bear stand up and get angry, and have
  // claws and sharp teeth"), facing you (right), arms up. Boots-level frame, about 80 px tall.
  /** @param {CanvasRenderingContext2D} g @param {number} ms */
  function standing(g, ms) {
    var fur = "#3b2a1a", step = Math.sin(ms / 70) * 5, wave = Math.sin(ms / 110) * 0.25;
    g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK;
    g.fillStyle = fur; g.lineWidth = 9; g.strokeStyle = fur;
    g.beginPath(); g.moveTo(-6, -30); g.lineTo(-8 + step, 0); g.moveTo(6, -30); g.lineTo(8 - step, 0); g.stroke(); // back legs
    g.beginPath(); g.ellipse(0, -42, 15, 22, 0.08, 0, Math.PI * 2); g.fill(); // body
    [[-8, -56, -1], [10, -56, 1]].forEach(function (a) { // arms up, claws out
      g.save(); g.translate(a[0], a[1]); g.rotate(-0.9 * a[2] + wave * a[2] - 0.5); g.strokeStyle = fur; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -20); g.stroke();
      g.strokeStyle = PAPER; g.lineWidth = 1.6; [-3, 0, 3].forEach(function (c) { g.beginPath(); g.moveTo(c, -22); g.lineTo(c * 1.4 + 2, -30); g.stroke(); }); g.restore();
    });
    g.fillStyle = fur; g.beginPath(); g.arc(4, -70, 11, 0, Math.PI * 2); g.fill(); // head
    g.beginPath(); g.arc(-4, -79, 4, 0, Math.PI * 2); g.arc(10, -80, 4, 0, Math.PI * 2); g.fill(); // ears
    g.beginPath(); g.ellipse(13, -67, 6, 4.5, 0, 0, Math.PI * 2); g.fill(); // snout
    g.fillStyle = "#D21219"; g.beginPath(); g.ellipse(15, -63, 4.5, 3, 0, 0, Math.PI * 2); g.fill(); // open mouth
    g.fillStyle = PAPER; [11.5, 14.5, 17.5].forEach(function (x) { g.beginPath(); g.moveTo(x - 1.2, -66); g.lineTo(x, -63.5); g.lineTo(x + 1.2, -66); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x - 1.2, -60); g.lineTo(x, -62.4); g.lineTo(x + 1.2, -60); g.closePath(); g.fill(); }); // sharp teeth
    g.strokeStyle = PAPER; g.lineWidth = 1.6; g.beginPath(); g.moveTo(5, -75); g.lineTo(10, -72); g.stroke(); // angry brow
    g.fillStyle = PAPER; g.beginPath(); g.arc(8, -71, 1.4, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  return { S: S, drive: drive, air: air, place: place, spec: spec, flying: flying, lastPlace: lastPlace, finale: finale, chaser: chaser };
})();
