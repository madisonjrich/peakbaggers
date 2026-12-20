// @ts-check
// HIKING SIMULATOR: HIDDEN EXTRAS, BATCH 3: accessory combos (owner, Dec 20 2026; numbers are the Hidden extras review
// page's; batches 1 and 2 are js/hikesecrets.js and js/hikesecrets2.js). 23 Baby loves Bunny hop, 24 Pillow nap,
// 25 Loki shakes off, 26 Rainbow match, 27 Under the sea, 43 Rex puffs up, 44 Hector and Edna play, 45 The baby waves.
// Times, sizes and spacings are Claude's.
var HikeSecrets3 = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff";
  function now() { return performance.now(); }

  // What's going on this frame (js/hikedraw.js tells it before anything is drawn).
  var st = { hop: -1, wet: false, bow: false, summit: false, bear: false, ft: 0 };
  /** @param {{ hop: number, wet: boolean, bow: boolean, summit: boolean, bear: boolean, ft: number }} s */
  function frame(s) {
    if (st.wet && !s.wet) dryAt = now(); // the rain just stopped (25)
    if (s.hop >= 0 && s.hop < 0.1 && hopAt < now() - 300) hopAt = now(); // a Bunny hop just started (23)
    st = s;
  }

  // ---- 23 Baby loves Bunny hop: the baby in the carrier bounces a beat behind you, and laughs ----
  var hopAt = -1e9;
  /** how far the baby bounces up (px) */
  function babyUp() { var t = (now() - hopAt - 80) / 500; return t < 0 || t > 1 ? 0 : Math.sin(t * Math.PI) * 6; }
  /** laughing for a second after each hop */
  function laughing() { return now() - hopAt < 1300; }
  // ---- 45 The baby waves at every hiker you pass (they wave back: js/hikemeet.js) ----
  var waveAt = -1e9;
  function waved() { waveAt = now(); }
  /** the baby's arm swing right now (-1..1), or -9 when not waving */
  function babyWave() { return now() - waveAt < 400 ? Math.sin(now() / 110) : -9; }
  /** the baby's "ha ha" beside its head @param {CanvasRenderingContext2D} g @param {number} x @param {number} y */
  function laugh(g, x, y) {
    if (!laughing()) return;
    g.save(); g.font = "700 8px Roboto, sans-serif"; g.fillStyle = INK; g.textAlign = "center";
    g.fillText("ha ha", x - 4 + Math.sin(now() / 90) * 1.5, y - 10); g.restore();
  }

  // ---- 24 Pillow nap: the Pillow pack on, Slow mode on, and no step for 5 s: you lie down on a pillow and nap ----
  var stepAt = now(), NAP_MS = 5000, napOn = false;
  function stepped() { stepAt = now(); napOn = false; }
  /** ms since your last step */
  function idle() { return now() - stepAt; }
  /** napping now? Once asleep you stay asleep (Slow mode may run out) until your next step @param {string[]} gear */
  function napping(gear) {
    if (idle() < NAP_MS || gear.indexOf("pillows") < 0) { napOn = false; return false; }
    if (HikeGear.on("sloth")) napOn = true;
    return napOn;
  }
  /** the game should redraw (the z's float up) */
  function asleep() { return napOn || (HikeGear.on("sloth") && HikeGear.wearing("pillows") && idle() > NAP_MS - 300); }
  /** the pillow under your head and the z's (you lie with your feet at 0, 0, head to the left) @param {CanvasRenderingContext2D} g */
  function napBits(g) {
    g.save(); g.strokeStyle = INK; g.fillStyle = PAPER; g.lineWidth = 1.4;
    g.beginPath(); g.ellipse(-58, -4, 13, 5, 0, 0, Math.PI * 2); g.fill(); g.stroke(); // the pillow
    g.font = "700 12px Roboto, sans-serif"; g.fillStyle = INK; g.textAlign = "center";
    var t = now() / 1000;
    for (var i = 0; i < 3; i++) { var f = (t / 2 + i / 3) % 1; g.globalAlpha = 1 - f; g.font = "700 " + (9 + i * 2) + "px Roboto, sans-serif"; g.fillText("z", -52 + f * 16, -22 - f * 26); }
    g.restore();
  }

  // ---- 25 Loki shakes off: both Little Lokis shake the water off when the rain stops ----
  var dryAt = -1e9, SHAKE_MS = 1600;
  /** how hard he's shaking (0 = not), for a wiggle angle */
  function shakeOff() { var t = (now() - dryAt) / SHAKE_MS; return t < 0 || t > 1 ? 0 : Math.sin(t * Math.PI); }
  /** water flying off him (cat at 0, 0) @param {CanvasRenderingContext2D} g */
  function drops(g) {
    var k = shakeOff(); if (!k) return;
    g.save(); g.fillStyle = "#3A9FD8"; g.globalAlpha = k;
    for (var i = 0; i < 10; i++) { var a = i * 0.63 + now() / 200, d = 10 + ((now() / 7 + i * 13) % 12); g.beginPath(); g.arc(Math.cos(a) * d, -9 + Math.sin(a) * d * 0.6, 1, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }

  // ---- 26 Rainbow match: the Rainbow suit under a rainbow: its colours run along and shimmer ----
  /** how far the suit's colours have moved on (0 unless there's a rainbow) */
  function shimmer() { return st.bow ? Math.floor(now() / 110) : 0; }

  // ---- 27 Under the sea: any 3 of the 4 under-the-sea slots (crown; a patty, spatula or conch; the belt, boatmobile or
  // sponge shirt; snorkel and fins) and the trail turns into sea floor for 50 steps ----
  var SLOTS = [["x-crown"], ["x-patty", "x-spatula", "x-conch"], ["x-belt", "x-boatmobile", "x-spongeshirt"], ["snorkel"]], SEA_STEPS = 50;
  var seaFrom = -1, had = false;
  /** how many of the 4 slots you're filling @param {string[]} gear */
  function slots(gear) { return SLOTS.filter(function (s) { return s.some(function (id) { return gear.indexOf(id) >= 0; }); }).length; }
  /** 0..1 how far under the sea the trail is now (it eases in and out over its 50 steps) @param {string[]} gear @param {number} step */
  function sea(gear, step) {
    var on = slots(gear) >= 3;
    if (on && !had) seaFrom = step; // put the third one on: the sea comes (again)
    had = on;
    if (!on || seaFrom < 0) return 0;
    var d = step - seaFrom; if (d < 0 || d > SEA_STEPS) return 0;
    return Math.min(1, d / 4 + 0.25, (SEA_STEPS - d) / 4);
  }
  /** water over everything above the sea floor, seaweed, bubbles @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {number} k 0..1 @param {(ft: number) => [number, number]} xy @param {number} a @param {number} b @param {number} hx @param {number} hy */
  function under(g, w, h, k, xy, a, b, hx, hy) {
    if (k <= 0) return;
    var t = now() / 1000;
    g.save(); g.globalAlpha = 0.35 * k; g.fillStyle = "#3A9FD8"; g.fillRect(0, 0, w, h); g.restore();
    g.save(); g.globalAlpha = k; g.lineCap = "round";
    for (var f = Math.floor(a / 40) * 40; f <= b; f += 40) { // seaweed every so often along the floor
      var n = Math.sin(f * 0.731) * 0.5 + 0.5; if (n > 0.5) continue;
      var p = xy(f), tall = 18 + n * 40;
      g.strokeStyle = "#047A3B"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(p[0], p[1]);
      for (var j = 1; j <= 6; j++) g.lineTo(p[0] + Math.sin(t * 1.6 + j * 0.9 + f) * 3 * j / 6, p[1] - tall * j / 6);
      g.stroke();
    }
    g.strokeStyle = PAPER; g.lineWidth = 1;
    for (var i = 0; i < 6; i++) { var q = (t * 0.5 + i / 6) % 1; g.beginPath(); g.arc(hx + 8 + Math.sin(t * 3 + i) * 3, hy - 70 - q * 140, 1.5 + i % 3, 0, Math.PI * 2); g.stroke(); } // bubbles from you
    g.restore();
  }

  // ---- 43 Rex puffs up: at a summit his beard puffs out and he goes dark; through trees he fades out and back ----
  /** @param {number} n */
  function tnoise(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); } // the same as js/hikedraw.js trees()
  /** is a tree within 10 ft of ft? @param {number} ft */
  function treeAt(ft) {
    for (var i = Math.floor(ft / 60) - 1; i <= ft / 60 + 1; i++) { var at = i * 60 + tnoise(i + 0.3) * 40; if (tnoise(i) <= 0.35 && Math.abs(at - ft) < 10) return true; }
    return false;
  }
  /** Rex at ft: how see-through, puffed (0..1) @param {number} ft */
  function rex(ft) { return { alpha: st.summit ? 0.8 : treeAt(ft) ? 0.18 : 0.65, puff: st.summit ? 1 : 0 }; } // no trees on the bare summits anyway

  // ---- 44 Hector and Edna play: now and then they chase each other round your feet; a bear near and they arch and hiss ----
  var CHASE_EVERY = 16000, CHASE_MS = 3200;
  /** where cat i is while chasing (ft behind you, and facing back?), or null when not @param {number} i */
  function chase(i) {
    var t = now() % CHASE_EVERY; if (t > CHASE_MS) return null;
    var a = t / 520 + i * 0.9;
    return { back: 6 + Math.sin(a) * 12, flip: Math.cos(a) > 0 };
  }
  function hiss() { return st.bear; }
  /** "hss" by a cat's head (cat at 0, 0, facing right) @param {CanvasRenderingContext2D} g */
  function hissWords(g) {
    g.save(); g.scale(1, 1); g.font = "700 7px Roboto, sans-serif"; g.fillStyle = INK; g.fillText("hss", 15, -18 + Math.sin(now() / 60)); g.restore();
  }

  return { frame: frame, babyUp: babyUp, laugh: laugh, waved: waved, babyWave: babyWave, stepped: stepped, idle: idle, napping: napping, asleep: asleep, napBits: napBits,
    shakeOff: shakeOff, drops: drops, shimmer: shimmer, sea: sea, under: under, rex: rex, chase: chase, hiss: hiss, hissWords: hissWords };
})();
