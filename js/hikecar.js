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
  /** @param {CanvasRenderingContext2D} g @param {number} spin */
  function body(g, spin) {
    g.strokeStyle = INK; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 2; g.fillStyle = RED;
    g.beginPath(); g.moveTo(-38, -8); g.lineTo(-38, -23); g.lineTo(-14, -23); g.lineTo(-12, -19); g.lineTo(18, -19); // trunk, seat back, door
    g.lineTo(26, -21); g.lineTo(40, -17); g.quadraticCurveTo(44, -15, 43, -8); g.closePath(); g.fill(); g.stroke(); // hood
    g.beginPath(); g.moveTo(18, -19); g.lineTo(14, -31); g.stroke(); // windshield
    g.lineWidth = 1.5; g.beginPath(); g.moveTo(10, -19); g.lineTo(5, -27); g.stroke(); // steering column
    g.beginPath(); g.ellipse(5, -27, 1.5, 4.5, 0.5, 0, Math.PI * 2); g.stroke(); // steering wheel
    g.fillStyle = "#F8BA0F"; g.beginPath(); g.arc(41, -13, 2, 0, Math.PI * 2); g.fill(); // headlight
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
  /** @param {CanvasRenderingContext2D} g @param {number} ms @param {number} grade @param {(g: CanvasRenderingContext2D) => void} hiker */
  function drive(g, ms, grade, hiker) {
    g.save(); g.rotate(-Math.atan(VERT * grade / 100));
    g.scale(1.35, 1.35); // a car a bit bigger than you
    speed(g, ms, 1);
    g.save(); g.translate(-4, -8); g.scale(1 / 1.35, 1 / 1.35); hiker(g); g.restore();
    body(g, ms / 40);
    g.restore();
  }

  // Bumps and jumps (owner, Dec 20 2026: "Car should bump over rocks and launch off slope changes"). air() is called
  // each frame the car is drawn and keeps its own state: h = how high the car is off the trail (px), vz = how fast it
  // is going up (px a second). On the trail it rides the slope; where the trail drops away faster than ONSET (a crest)
  // it leaves the ground with a KICK and falls with gravity G until it lands. Each wheel rides up over a rock, so the
  // car rocks over it, and the front wheel hitting one at speed gives a little hop. All numbers are Claude's.
  var G = 700, ONSET = 140, KICK = 170, HOP = 90, BACK = -32, FRONT = 35, WHEEL = 9; // BACK/FRONT = the wheels, px from you; WHEEL = their radius
  var st = { t: -1, ft: 0, h: 0, vz: 0, gv: 0, v: 0, rock: false, down: 0 }, last = { y: 0, tilt: 0 }, queued = false;
  /** @param {(ft: number) => [number, number]} xy @param {number} ft @param {number} px @param {() => void} redraw
   * @returns {{ y: number, tilt: number }} lift (px) and extra nose-down turn (radians) */
  function air(xy, ft, px, redraw) {
    var now = performance.now(), dt = (now - st.t) / 1000;
    /** how high the trail is at f (px, up) @param {number} f */
    function A(f) { return -xy(f)[1]; }
    if (st.t >= 0 && dt < 0.008 && dt >= 0) return last; // drawn twice in one frame
    if (st.t < 0 || dt > 0.3) { st = { t: now, ft: ft, h: 0, vz: 0, gv: 0, v: 0, rock: false, down: 0 }; dt = 0; }
    var slope = (A(ft + 6) - A(ft - 6)) / 12, bend = ((A(ft) - A(ft - 14)) - (A(ft + 14) - A(ft))) / 196; // px up a foot; how sharply the trail tips over here
    if (dt > 0) {
      st.v += ((ft - st.ft) / dt - st.v) * Math.min(1, dt * 3); // ft a second, smoothed (steps come in whole ones)
      var gv = slope * st.v, dA = A(ft) - A(st.ft);
      if (st.h <= 0) { // on the trail
        st.vz = gv; st.down += dt;
        if (st.v * st.v * bend > ONSET && st.v > 20 && st.down > 0.4) { st.vz = Math.max(gv, 0) + KICK; st.h = 0.5; } // over a crest: off it goes
      } else {
        st.h += st.vz * dt - dA; st.vz -= G * dt;
        if (st.h <= 0) { st.h = 0; st.vz = gv; st.down = 0; } // landed
      }
      st.gv = gv;
    }
    st.t = now; st.ft = ft;
    /** a wheel's height on whatever rock is under it (round, so it meets a rock's face before its middle does) @param {number} x */
    function wheel(x) { var f = ft + x / px, r = WHEEL / px; return Math.max(HikeArt.rockUnder(f - r * 0.7, px), HikeArt.rockUnder(f, px), HikeArt.rockUnder(f + r * 0.7, px)); }
    var hb = wheel(BACK), hf = wheel(FRONT);
    if (hf > 0 && !st.rock && st.h <= 0 && st.v > 20 && st.down > 0.4) { st.vz = st.gv + HOP; st.h = 0.5; } // the front wheel hits a rock
    st.rock = hf > 0;
    var rocky = (hb + hf) / 2, y = Math.max(st.h, rocky);
    var tilt = st.h > rocky ? Math.max(-0.35, Math.min(0.3, -(st.vz - st.gv) / 900)) : -Math.atan2(hf - hb, FRONT - BACK);
    if (st.h > 0 && !queued) { queued = true; requestAnimationFrame(function () { queued = false; redraw(); }); } // keep falling after the button is let go
    last = { y: y, tilt: tilt };
    return last;
  }
  /** is the car in the air? */
  function flying() { return st.h > 0; }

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

  return { S: S, drive: drive, air: air, flying: flying, finale: finale, chaser: chaser };
})();
