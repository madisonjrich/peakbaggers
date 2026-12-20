// @ts-check
// HIKING SIMULATOR: HIDDEN EXTRAS (owner, Dec 20 2026: "add more hidden things for people to discover in the game";
// reviewed on the Hidden extras review page, rounds 1 and 2; numbers below are that page's). Little things that only
// happen with a certain Peak Power-up, accessory, weather or place. Nothing here is saved: it all lives on screen.
// Batch 1: 1 Bike downhill, 2 Wheelie fans, 5 Speed skater tuck, 7 Horse rears up, 13 Day, night, day (Time warp),
// 15 Giant footsteps, 17 Moonwalk spotlight, 21 Charged blade, 31 Earthquake balance, 32 Shark jump.
// Numbers (grades, times, sizes) are Claude's.
var HikeSecrets = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff";
  function now() { return performance.now(); }

  // ---- 2 Wheelie fans: 5 wheelies in one Bike ride and the animals already on screen cheer (hop) ----
  var FANS = 5, CHEER_MS = 2600;
  /** @type {object | null} */ var ride = null;
  var wheelies = 0, cheerAt = -1e9;
  /** a wheelie just started on this ride (the Bike's pedal state object) @param {object} pd */
  function wheelie(pd) { if (ride !== pd) { ride = pd; wheelies = 0; } wheelies++; if (wheelies === FANS) cheerAt = now(); }
  /** how far animal i hops up right now (0 = still), in ft-ish units the caller scales @param {number} i */
  function cheer(i) { var t = now() - cheerAt; return t < 0 || t > CHEER_MS ? 0 : Math.abs(Math.sin(t / 130 + i * 1.7)) * 14; }

  // ---- 1 Bike downhill: past a steep grade the hat you're wearing blows off (once a ride) and you yell "Wheee";
  // hold a wheelie on the way down for "No hands" ----
  var STEEP = -12; // % grade
  var down = { on: false, at: 0, hat: "", flyAt: -1e9 };
  /** @param {string} id */
  function isHead(id) { var k = HikeItems.GEAR.filter(function (x) { return x.id === id; })[0]; return !!k && k.cat === "head"; }
  /** Called every frame. bike = on the Bike now; grade = % here; gear = what you're wearing.
   * @param {boolean} bike @param {number} grade @param {string[]} gear
   * @returns {{ gear: string[], wheee: boolean, steep: boolean, fly: { id: string, t: number } | null }} */
  function downhill(bike, grade, gear) {
    if (!bike) { down.on = false; down.hat = ""; return { gear: gear, wheee: false, steep: false, fly: null }; }
    var steep = grade <= STEEP;
    if (steep && !down.on) {
      down.on = true; down.at = now();
      var h = down.hat ? "" : gear.filter(isHead)[0];
      if (h) { down.hat = h; down.flyAt = now(); }
    }
    if (!steep) down.on = false;
    var t = (now() - down.flyAt) / 1000;
    return { gear: down.hat ? gear.filter(function (x) { return x !== down.hat; }) : gear, wheee: down.on && now() - down.at < 2400, steep: steep,
      fly: down.hat && t < 1.8 ? { id: down.hat, t: t } : null };
  }

  // ---- 5 Speed skater tuck: coast downhill on skates for 3 s and you crouch low ----
  var tuckFrom = 0;
  /** how far into the tuck (0 = upright, 1 = all the way down) @param {boolean} glide @param {number} grade */
  function tuck(glide, grade) {
    if (!glide || grade > -4) { tuckFrom = 0; return 0; }
    if (!tuckFrom) tuckFrom = now();
    return Math.max(0, Math.min(1, (now() - tuckFrom - 3000) / 300));
  }

  // ---- 7 Horse rears up: let go of the Horse button and press it again quickly ----
  var upAt = -1e9, rearAt = -1e9, REAR_MS = 900;
  function released() { upAt = now(); }
  /** a hold button pressed again; kind = its look @param {string} kind */
  function pressed(kind) { if (kind === "horse" && now() - upAt < 600) rearAt = now(); }
  /** how far the horse is reared up (radians, 0 = on all fours) */
  function rear() { var t = (now() - rearAt) / REAR_MS; return t < 0 || t > 1 ? 0 : Math.sin(t * Math.PI) * 0.6; }

  // ---- 13 Day, night, day: during Time warp the sky goes day to night and back ----
  /** behind everything, inside the sky clip @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {number} frac 0..1 through the ride */
  function warpSky(g, w, h, frac) {
    var n = (1 - Math.cos(frac * Math.PI * 4)) / 2; // two nights in the blur
    g.save(); g.globalAlpha = 0.7 * n; g.fillStyle = "#26335c"; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
    var k = (frac * 2) % 1, sx = w * (0.1 + 0.8 * k), sy = h * 0.35 - Math.sin(k * Math.PI) * h * 0.22;
    g.fillStyle = n > 0.5 ? "#f4f1d0" : "#F8BA0F"; g.beginPath(); g.arc(sx, sy, 10, 0, Math.PI * 2); g.fill();
    if (n > 0.4) { g.fillStyle = PAPER; g.globalAlpha = n; for (var i = 0; i < 24; i++) g.fillRect((i * 97.3) % w, (i * 41.7) % (h * 0.5), 1.6, 1.6); }
    g.restore();
  }

  // ---- 15 Giant footsteps: each step shakes the trees and animals already there, most when close ----
  var stompAt = -1e9;
  function stomp() { stompAt = now(); }
  /** a tree or animal dist ft away: how hard it shakes now (0..1) @param {number} dist */
  function shake(dist) { if (!HikeGear.on("giant")) return 0; var t = (now() - stompAt) / 450; return t < 0 || t > 1 ? 0 : (1 - t) / (1 + Math.abs(dist) / 35); }
  /** a tree's tip-over angle @param {number} dist @param {number} i */
  function wobble(dist, i) { var k = shake(dist); return k ? Math.sin(now() / 45 + i) * 0.3 * k : 0; }

  // ---- 17 Moonwalk spotlight: after 20 Moonwalk steps a spotlight and one sparkly glove; hold Left or Right then ----
  var MOON_STEPS = 20, moonSteps = 0;
  /** a Moonwalk step; true once the spotlight is on */
  function moonStep() { moonSteps++; return moonSteps >= MOON_STEPS; }
  function spotlight() { if (!HikeGear.on("moonwalk")) moonSteps = 0; return moonSteps >= MOON_STEPS; }
  /** the dark stage with a cone of light on you, over everything @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {number} hx @param {number} hy */
  function stage(g, w, h, hx, hy) {
    g.save(); g.fillStyle = "rgba(0, 0, 0, .8)"; g.beginPath(); g.rect(0, 0, w, h);
    g.moveTo(hx - 8, -10); g.lineTo(hx + 8, -10); g.lineTo(hx + 42, hy + 8); g.lineTo(hx - 42, hy + 8); g.closePath();
    g.fill("evenodd"); g.restore();
    for (var i = 0; i < 4; i++) { var a = now() / 250 + i * 1.6; star(g, hx + Math.cos(a) * 16, hy - 52 + Math.sin(a) * 12, 3); }
  }
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y @param {number} r */
  function star(g, x, y, r) {
    g.fillStyle = "#fff7c2"; g.beginPath();
    for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, R = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); }
    g.closePath(); g.fill();
  }

  // ---- 21 Charged blade: the Shardblade out in a storm; lightning hits it once and it glows ----
  var hitAt = -1e9, stormOn = false, glowTill = 0;
  /** every frame; storm = how strong the storm is here (0 = none) @param {number} storm @returns {{ bolt: boolean, glow: boolean }} */
  function blade(storm) {
    var t = now();
    if (storm > 0.5 && !stormOn) { stormOn = true; hitAt = t + 1500; }
    if (storm <= 0) stormOn = false;
    if (t >= hitAt && t < hitAt + 260) glowTill = t + 60000;
    if (!stormOn && glowTill > t + 10000) glowTill = t + 10000; // fades 10 s after the storm
    return { bolt: t >= hitAt && t < hitAt + 260, glow: t >= hitAt && t < glowTill };
  }
  /** the bolt from the sky to the blade's tip @param {CanvasRenderingContext2D} g @param {number} x @param {number} y */
  function bolt(g, x, y) {
    g.save(); g.strokeStyle = "#F8BA0F"; g.lineWidth = 3; g.lineJoin = "round"; g.beginPath(); g.moveTo(x + 30, -10);
    for (var i = 1; i <= 5; i++) g.lineTo(x + 30 - i * 6 + (i % 2 ? 10 : -6), -10 + (y + 10) * i / 5);
    g.lineTo(x, y); g.stroke(); g.restore();
  }

  // ---- 32 Shark jump: a Sharknado while you're in the Boat; a shark arcs right over you every few seconds ----
  /** @param {CanvasRenderingContext2D} g @param {number} hx @param {number} hy @param {number} ms */
  function shark(g, hx, hy, ms) {
    var k = (ms % 4200) / 1500; if (k > 1) return;
    var x = hx - 110 + k * 220, y = hy - 20 - Math.sin(k * Math.PI) * 85, a = -0.9 + k * 1.8;
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "#7d8a96"; g.strokeStyle = INK; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(-20, 0); g.quadraticCurveTo(0, -11, 20, 0); g.quadraticCurveTo(0, 9, -20, 0); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-2, -7); g.lineTo(2, -17); g.lineTo(7, -6); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-19, 0); g.lineTo(-28, -8); g.lineTo(-26, 7); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = INK; g.fillRect(11, -3, 2, 2); g.restore();
  }

  return { wheelie: wheelie, cheer: cheer, downhill: downhill, tuck: tuck, released: released, pressed: pressed, rear: rear,
    warpSky: warpSky, stomp: stomp, shake: shake, wobble: wobble, moonStep: moonStep, spotlight: spotlight, stage: stage,
    blade: blade, bolt: bolt, shark: shark };
})();
