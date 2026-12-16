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
    var k = 2.2, bob = Math.abs(Math.sin(ms / 70)) * 3;
    g.save(); g.translate(at[0], at[1]); if (ahead) g.rotate(Math.atan2(ahead[1] - at[1], ahead[0] - at[0])); g.translate(0, -bob); // square to the slope (owner, Dec 16 2026)
    HikeArt.bear(g, k, Math.sin(ms / 45) * 2.5);
    g.strokeStyle = PAPER; g.lineWidth = 1.6; g.lineCap = "round";
    g.beginPath(); g.moveTo(13 * k, -15.5 * k); g.lineTo(16 * k, -14 * k); g.stroke(); // angry brow
    g.strokeStyle = INK; g.fillStyle = PAPER; g.lineWidth = 1.2;
    for (var i = 0; i < 2; i++) { var d = (ms / 8 + i * 25) % 50; g.beginPath(); g.arc(20 * k + d * 0.4, -16 * k - d * 0.5, 2 + d * 0.05, 0, Math.PI * 2); g.fill(); g.stroke(); } // steam
    g.restore();
  }

  return { S: S, drive: drive, finale: finale, chaser: chaser };
})();
