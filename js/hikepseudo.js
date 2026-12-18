// @ts-check
// HIKING SIMULATOR: WHAT THE VIRTUAL PEAK ACCESSORIES DO (owner, Dec 16 2026: "The virtual peak accessories should
// have a pseudo power-up. Step accessories should not have an additional function." Then: "pseudo power-ups don't
// get their own button. They just have an effect on the game other than wearing a static item."). Always on while
// worn; none of them add steps. The list was Claude's draft; the owner said "Go ahead with the pseudo-powers".
// The hooks live where the thing happens (trees, weather, meetings, the summit party); the drawing is here.
//   Shardblade: trees you've walked past were cut in half (js/hikedraw.js trees()); turned off Dec 18 2026 (owner).
//   Kilt: bagpipe notes at every summit.            Viking helmet: birds scatter as you come; "SKÅL!" at summits.
//   Boombox: notes all the time; every hiker offers Dance party (js/hikechat.js).
//   Parrot: repeats your last choice in a bubble (js/hikemeet.js tells it).
//   Paper map: every 1,000 steps you stop for 2 seconds to check it (js/screens/hike.js step()).
//   Canoe: rain bounces off it.                     Tutu: every summit party is a pirouette.
//   Jetpack: sputters at every summit, nothing happens.   Pirate hat: lakes are the ocean, with a ship.
//   Clown shoes: a honk every 50 steps.             Pack llama: animals don't stop you (it spits) (js/hikemeet.js).
//   Wizard hat: animals are frogs (js/hikeart.js, js/hikechat.js).   Disco ball: slow coloured spots, no flashing.
//   Tuxedo: passing hikers bow to you.  Crown: passing hikers wave first (js/hikemeet.js passers()).
//   Bubble machine: bubbles behind you.  Golden boots: gold footprints.  (Unicorn horn deleted, owner Dec 17 2026)
//   (js/hikeweather.js).  Trophy: a podium and a speech at every summit.  Baby moose: moose bow as you pass and don't
//   stop you.  (Superhero suit deleted, owner Dec 17 2026.)  Million dollar check: bills drift behind.
// Timings, sizes and words are Claude's calls.
var HikePseudo = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", GOLD = "#F8BA0F";
  var said = { text: "", at: 0 }, stop = { until: 0, last: -1 };
  var CUT = false; // the Shardblade cutting trees in half: off (owner, Dec 18 2026)
  /** @param {string} id */
  function on(id) { return typeof HikeGear !== "undefined" && HikeGear.wearing(id); }
  function now() { return performance.now(); }

  /** the parrot heard you pick something @param {string} text */
  function heard(text) { said = { text: text + "!", at: now() }; }

  /** Paper map: true while you've stopped to check it (taps do nothing). Every 1,000 steps on this hike.
   * @param {number} steps where you are */
  function mapStop(steps) {
    if (!on("map")) return false;
    var n = Math.floor(steps / 1000);
    if (stop.last < 0 || n < stop.last) stop.last = n; // a new hike, or back down on skis
    if (n > stop.last) { stop.last = n; stop.until = now() + 2000; }
    return now() < stop.until;
  }

  /** a tree you've walked past, cut in half by the Shardblade: draw it felled instead (true) or leave it (false)
   * @param {CanvasRenderingContext2D} g @param {[number, number]} p its base @param {number} tall @param {number} wide @param {boolean} behind */
  function felled(g, p, tall, wide, behind) {
    // Turned off (owner, Dec 18 2026: "Blade doesn't cut trees anymore", then "I meant turn off the Shardblade tree
    // cutting"). Kept here so it can come back: set CUT to true.
    if (!CUT || !behind || !on("blade")) return false;
    var cut = tall * 0.3;
    g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0], p[1] - cut); // the stump
    g.save(); g.translate(p[0], p[1] - cut); g.rotate(-1.25); // the top half, fallen over backwards
    g.moveTo(0, 0); g.lineTo(0, -(tall - cut));
    for (var k = 0; k < 3; k++) { var y = -(tall - cut) * (0.15 + k * 0.3), w = wide * (1 - k * 0.28); g.moveTo(-w, y + w * 0.6); g.lineTo(0, y - w * 0.35); g.lineTo(w, y + w * 0.6); }
    g.restore();
    g.stroke();
    return true;
  }

  /** Pirate hat: each pond is the ocean, with waves and a little ship on it.
   * @param {CanvasRenderingContext2D} g @param {(ft: number) => [number, number]} xy @param {number} a @param {number} b @param {{ kind: string, mi: number }[]} spots @param {number} ms */
  function ships(g, xy, a, b, spots, ms) {
    if (!on("pirate")) return;
    spots.forEach(function (s) {
      var at = s.mi * 5280;
      if (s.kind !== "pond" || at < a - 200 || at > b + 200) return;
      var p = xy(at), rock = Math.sin(ms / 500) * 0.08;
      g.save(); g.translate(p[0], p[1] - 18); g.strokeStyle = "#3A9FD8"; g.lineWidth = 1.4; g.lineCap = "round";
      g.beginPath(); for (var i = -3; i <= 3; i++) { var x = i * 16 + (ms / 60) % 16; g.moveTo(x - 6, 8); g.quadraticCurveTo(x, 4, x + 6, 8); } g.stroke(); // waves
      g.rotate(rock); g.beginPath(); g.moveTo(-14, 0); g.lineTo(14, 0); g.lineTo(10, 7); g.lineTo(-10, 7); g.closePath(); g.fillStyle = "#8a5a2b"; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(); // hull
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -26); g.stroke();
      g.beginPath(); g.moveTo(1, -24); g.quadraticCurveTo(12, -14, 1, -4); g.closePath(); g.fillStyle = PAPER; g.fill(); g.stroke(); // sail
      g.fillStyle = INK; g.fillRect(0, -32, 8, 5); g.fillStyle = PAPER; g.beginPath(); g.arc(4, -29.5, 1.2, 0, Math.PI * 2); g.fill(); // the skull flag
      g.restore();
    });
  }

  /** Behind or round you on the trail: bubbles, gold prints, dollar bills, disco spots, honks, rain off the canoe,
   * and the parrot's and the map's bubbles. hx, hy = your boots on screen.
   * @param {CanvasRenderingContext2D} g @param {(ft: number) => [number, number]} xy @param {number} ftNow @param {number} hx @param {number} hy @param {number} ms @param {number} step @param {boolean} wet raining */
  function trail(g, xy, ftNow, hx, hy, ms, step, wet) {
    var i, t = ms / 1000;
    g.save(); g.lineCap = "round"; g.lineJoin = "round";
    if (on("disco")) for (i = 0; i < 46; i++) { // the mirror ball's spots of light: small, all sweeping the same way
      // together as the ball turns, spread above and around you (no flashing). Pale gold with a soft edge so they
      // show on the white sky as well as the mountain.
      var span = 520, sx = hx - span / 2 + ((HikeArt.noise(i) * span + t * 28) % span), sy = hy - 150 + HikeArt.noise(i + 0.5) * 190;
      var edge = Math.min(1, Math.min(sx - (hx - span / 2), hx + span / 2 - sx) / 40); // fade in and out at the ends
      g.globalAlpha = 0.75 * edge; g.fillStyle = "#F8BA0F"; g.beginPath(); g.arc(sx, sy, 2.6, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 0.9 * edge; g.fillStyle = "#fff8d8"; g.beginPath(); g.arc(sx, sy, 1.3, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    if (on("gold")) for (i = 1; i <= 8; i++) { // gold footprints left on the trail behind you
      var f = Math.floor(ftNow / 6) * 6 - i * 6, p = xy(f);
      g.fillStyle = GOLD; g.globalAlpha = 1 - i / 9; g.beginPath(); g.ellipse(p[0], p[1] - 1.5, 3, 1.4, 0, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    if (on("bubbles")) for (i = 0; i < 8; i++) { // bubbles floating up behind you
      var u = (t * 0.35 + i / 8) % 1, bx = hx - 18 - u * 70 + Math.sin(t * 2 + i) * 6, by = hy - 40 - u * 70;
      g.globalAlpha = 1 - u; g.strokeStyle = "#7fb7d9"; g.lineWidth = 1; g.beginPath(); g.arc(bx, by, 3 + (i % 3) * 1.5, 0, Math.PI * 2); g.stroke();
    }
    g.globalAlpha = 1;
    if (on("check")) for (i = 0; i < 5; i++) { // dollar bills drifting out behind you
      var v = (t * 0.3 + i / 5) % 1, cx = hx - 14 - v * 80, cy = hy - 50 + v * 30 + Math.sin(t * 3 + i) * 5;
      g.save(); g.globalAlpha = 1 - v; g.translate(cx, cy); g.rotate(Math.sin(t * 2 + i) * 0.6); g.fillStyle = "#8fc79a"; g.fillRect(-5, -2.5, 10, 5); g.strokeStyle = "#047A3B"; g.lineWidth = 0.6; g.strokeRect(-5, -2.5, 10, 5);
      g.fillStyle = "#047A3B"; g.font = "700 4px Roboto, sans-serif"; g.textAlign = "center"; g.fillText("$", 0, 1.5); g.restore();
    }
    if (on("canoe") && wet) for (i = 0; i < 6; i++) { // rain bouncing off the canoe over your head
      var w = (t * 2 + i / 6) % 1, sx = hx - 22 + i * 9;
      g.strokeStyle = "#3A9FD8"; g.lineWidth = 1; g.globalAlpha = 1 - w; g.beginPath(); g.moveTo(sx, hy - 74 - w * 10); g.lineTo(sx + (i % 2 ? 4 : -4) * w, hy - 78 - w * 14); g.stroke();
    }
    g.globalAlpha = 1;
    if (on("clown") && step % 50 < 4 && step > 0) text(g, hx + 34, hy - 26, "HONK", 11);
    if (on("parrot") && said.text && now() - said.at < 2500 && now() - said.at > 400) HikeChat.bubble(g, hx - 16, hy - 98, said.text); // a moment after you, over your shoulder
    if (on("map") && now() < stop.until) HikeChat.bubble(g, hx + 10, hy - 98, "We're here. Probably.");
    g.restore();
  }
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y @param {string} s @param {number} size */
  function text(g, x, y, s, size) { g.save(); g.font = "700 " + size + "px Roboto, sans-serif"; g.fillStyle = INK; g.textAlign = "center"; g.fillText(s, x, y); g.restore(); }

  /** Tutu: the summit party is a pirouette (you turn round once a second); a 1 = facing you, -1 = the other way @param {number} t */
  function spin(t) { return on("tutu") && t >= 0 ? Math.cos(t * Math.PI * 2) : 1; }

  /** Extras at the summit party, t seconds in. hx, hy = your boots on screen.
   * @param {CanvasRenderingContext2D} g @param {number} t @param {number} hx @param {number} hy */
  function party(g, t, hx, hy) {
    if (t < 0) return;
    var i;
    g.save(); g.lineCap = "round";
    if (on("trophy")) { // a podium under you and a speech
      g.fillStyle = GOLD; g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.rect(hx - 14, hy - 2, 28, 10); g.fill(); g.stroke();
      text(g, hx, hy + 6, "1", 8);
      if (t > 0.8 && t < 3.6) HikeChat.bubble(g, hx + 30, hy - 112, "I'd like to thank my legs.");
    }
    if (on("viking") && t < 2) HikeChat.bubble(g, hx - 10, hy - 110, "SKÅL!");
    if (on("kilt")) for (i = 0; i < 6; i++) { // bagpipe notes
      var f = (t * 0.6 + i / 6) % 1;
      g.globalAlpha = 1 - f; g.fillStyle = INK; g.beginPath(); g.ellipse(hx - 20 - f * 40 + Math.sin(i * 2 + t) * 6, hy - 60 - f * 50, 2.4, 1.8, -0.4, 0, Math.PI * 2); g.fill();
      g.fillRect(hx - 18 - f * 40 + Math.sin(i * 2 + t) * 6, hy - 71 - f * 50, 1, 10);
    }
    g.globalAlpha = 1;
    if (on("jetpack")) { // sputters: a few puffs, then nothing
      for (i = 0; i < 4; i++) { var q = (t * 1.2 + i / 4) % 1; g.globalAlpha = (1 - q) * 0.6; g.fillStyle = "#9aa0a8"; g.beginPath(); g.arc(hx - 16 - q * 10, hy - 20 + q * 16, 3 + q * 5, 0, Math.PI * 2); g.fill(); }
      g.globalAlpha = 1;
      if (t > 1.5 && t < 3.5) text(g, hx - 26, hy - 4, "pfft.", 10);
    }
    g.restore();
  }

  /** what a passing hiker does as you come near: bow (Tuxedo) or wave first (Crown) @returns {{ bow?: number, wave?: boolean }} */
  function greet() { return on("tux") ? { bow: 0.6 } : on("crown") ? { wave: true } : {}; }

  /** Wizard hat: an animal is drawn as a frog instead @param {CanvasRenderingContext2D} g @param {number} k */
  function frog(g, k) {
    g.beginPath(); g.ellipse(0, -5 * k, 6 * k, 4 * k, 0, 0, Math.PI * 2); g.fillStyle = "#3a9a4a"; g.fill(); g.stroke();
    [-3, 3].forEach(function (x) { g.beginPath(); g.arc(x * k, -9 * k, 1.8 * k, 0, Math.PI * 2); g.fillStyle = PAPER; g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(x * k, -9 * k, 0.7 * k, 0, Math.PI * 2); g.fill(); });
    g.beginPath(); g.moveTo(-6 * k, -2 * k); g.lineTo(-8 * k, 0); g.moveTo(6 * k, -2 * k); g.lineTo(8 * k, 0); g.stroke();
  }

  return { on: on, heard: heard, mapStop: mapStop, felled: felled, ships: ships, trail: trail, spin: spin, party: party, greet: greet, frog: frog };
})();
