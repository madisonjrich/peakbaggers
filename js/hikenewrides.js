// @ts-check
// HIKING SIMULATOR: THE NEW PEAK POWER-UPS (owner's list, Dec 16 2026), drawn. Drafts in js/hikeitems.js until the owner
// puts them in the game. Rides you hold, each faster than the last (owner: "Rides that ramp up in speed, each with a
// funny quirk"): scooter (rings its bell), dirt bike (a cloud of smoke), ATV (a ranger's light flashing behind you,
// slowly), boat (a powerboat; js/hikeworld.js turns the trail into waves), jet plane (taxi, a 1 s hop into the air, land). Say something: a speech bubble. Calf workout:
// calf raises in place and calves like bowling balls (owner's line). Drawn around (0, 0) = your boots on the trail.
// Shapes, colours and the lines the hiker says are Claude's.
var HikeNewRides = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", VERT = 3;
  var KINDS = ["scooter", "dirtbike", "atv", "boat", "jet"];
  /** a ride drawn here @param {string} kind */
  function has(kind) { return KINDS.indexOf(kind) >= 0; }
  /** @param {CanvasRenderingContext2D} g @param {string} fill @param {number} [lw] */
  function paint(g, fill, lw) { g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = lw || 1.6; g.stroke(); }
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y @param {number} r @param {number} ms */
  function wheel(g, x, y, r, ms) {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); paint(g, "#2a2a2a", 1.2);
    g.strokeStyle = "#9aa0a8"; g.lineWidth = 0.8; var a = ms / 80; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); g.lineTo(x - Math.cos(a) * r * 0.7, y - Math.sin(a) * r * 0.7); g.stroke();
  }

  /** @param {CanvasRenderingContext2D} g @param {string} kind @param {number} ms @param {number} grade @param {number} frac 0..1 through its 5 s @param {DrawMe} me */
  function draw(g, kind, ms, grade, frac, me) {
    g.save(); g.rotate(-Math.atan(VERT * grade / 100)); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK;
    var jig = Math.sin(ms / 45) * 0.8;
    if (kind === "scooter") { // standing on a kick scooter, a little bell ringing now and then
      // frac = 0..1 through a Trick (js/hikedeck.js), else -1: you jump and the scooter spins round under you (a tailwhip)
      var tk = frac > 0 && frac < 1 ? frac : -1, jmp = tk >= 0 ? Math.sin(Math.PI * tk) * 28 : 0;
      g.translate(0, -jmp); g.save(); if (tk >= 0) { g.translate(0, 4); g.scale(Math.cos(tk * Math.PI * 2), 1); g.translate(0, -4); }
      g.beginPath(); g.rect(-12, -6, 24, 3); paint(g, "#3A9FD8", 1.2);
      wheel(g, -10, -2.5, 2.5, ms); wheel(g, 12, -2.5, 2.5, ms);
      g.lineWidth = 2; g.beginPath(); g.moveTo(12, -5); g.lineTo(16, -38); g.moveTo(12, -38); g.lineTo(20, -38); g.stroke();
      g.restore();
      if (Math.floor(ms / 700) % 3 === 0) { g.lineWidth = 1; g.beginPath(); g.arc(22, -42, 4, -0.8, 0.8); g.arc(22, -42, 7, -0.8, 0.8); g.stroke(); } // ring ring
      g.translate(0, -6); me(g, { pose: 0, me: { ski: true } });
    } else if (kind === "dirtbike") { // a dirt bike, smoke puffing out behind
      for (var i = 0; i < 4; i++) { var f = (ms / 600 + i / 4) % 1; g.globalAlpha = (1 - f) * 0.5; g.beginPath(); g.arc(-22 - f * 30, -10 - f * 12, 3 + f * 8, 0, Math.PI * 2); g.fillStyle = "#9aa0a8"; g.fill(); }
      g.globalAlpha = 1;
      wheel(g, -14, -7, 7, ms); wheel(g, 15, -7, 7, ms);
      g.beginPath(); g.moveTo(-14, -7); g.lineTo(-4, -18 + jig); g.lineTo(10, -18 + jig); g.lineTo(15, -7); g.lineWidth = 2; g.stroke();
      g.beginPath(); g.moveTo(-8, -21 + jig); g.lineTo(8, -21 + jig); g.lineTo(12, -16 + jig); g.lineTo(-6, -15 + jig); g.closePath(); paint(g, "#F07F1A", 1.2);
      g.lineWidth = 2; g.beginPath(); g.moveTo(10, -18); g.lineTo(14, -30); g.stroke();
      g.translate(-3, -22 + jig); me(g, { pose: 0, me: { sit: true } });
    } else if (kind === "atv") { // four big tyres, and a park ranger running in to yell at you
      g.beginPath(); g.roundRect(-18, -20 + jig, 36, 9, 3); paint(g, "#047A3B", 1.4);
      wheel(g, -13, -7, 7.5, ms); wheel(g, 13, -7, 7.5, ms);
      g.lineWidth = 2; g.beginPath(); g.moveTo(10, -20); g.lineTo(13, -30); g.moveTo(9, -30); g.lineTo(17, -30); g.stroke();
      ranger(g, frac); // the coloured light dots are gone (owner, Dec 17 2026); a ranger comes in and yells instead
      g.translate(-3, -21 + jig); me(g, { pose: 0, me: { sit: true } });
    } else if (kind === "boat") { // a powerboat, bow up, motor at the back throwing a wake (owner, Dec 17 2026: "Powerboat")
      g.rotate(-0.06 + Math.sin(ms / 180) * 0.03);
      for (var d = 0; d < 9; d++) { var q = (ms / 450 + d / 9) % 1; g.globalAlpha = 1 - q; g.fillStyle = d % 2 ? PAPER : "#9fd3f0"; g.strokeStyle = "#3A9FD8"; g.lineWidth = 0.8;
        g.beginPath(); g.arc(-34 - q * 40, -6 - Math.sin(q * Math.PI) * 16 - (d % 3) * 3, 2 + q * 3, 0, Math.PI * 2); g.fill(); g.stroke(); } // the wake
      g.globalAlpha = 1;
      g.beginPath(); g.moveTo(-28, -16); g.lineTo(26, -16); g.quadraticCurveTo(34, -14, 36, -22); g.lineTo(30, -4); g.lineTo(-24, -2); g.closePath(); paint(g, PAPER, 1.6); // hull
      g.beginPath(); g.moveTo(-26, -9); g.lineTo(31, -11); g.strokeStyle = "#D21219"; g.lineWidth = 3; g.stroke(); // stripe
      g.beginPath(); g.moveTo(8, -16); g.lineTo(14, -26); g.lineTo(18, -16); g.closePath(); g.fillStyle = "rgba(159, 211, 240, .8)"; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(); // windshield
      g.beginPath(); g.roundRect(-36, -22, 9, 12, 2); paint(g, "#2a2a2a", 1.2); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-32, -10); g.lineTo(-32, 0); g.stroke(); // outboard motor
      g.translate(-6, -16); me(g, { pose: 0, me: { sit: true } });
    } else { // the jet: you sit on top of it, flames out the back. Owner, Dec 17 2026: "Launch so you're not just on the
      // ground. Super fast, about 1 second launch to land": taxi up the trail, a 1 s hop into the air, land and roll
      var air = frac > 0.4 && frac < 0.6 ? (frac - 0.4) / 0.2 : -1;
      if (air >= 0) { g.translate(0, -Math.sin(Math.PI * air) * 110); g.rotate(-Math.cos(Math.PI * air) * 0.35); }
      else g.rotate(Math.sin(ms / 120) * 0.03);
      if (air < 0) { g.fillStyle = INK; [-22, 14].forEach(function (x) { g.beginPath(); g.arc(x, -4, 3.5, 0, Math.PI * 2); g.fill(); }); g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-22, -8); g.lineTo(-22, -4); g.moveTo(14, -8); g.lineTo(14, -4); g.stroke(); } // wheels down on the trail
      g.beginPath(); g.moveTo(-36, -14); g.lineTo(26, -16); g.quadraticCurveTo(38, -12, 26, -8); g.lineTo(-34, -8); g.closePath(); paint(g, "#c9ccd1", 1.4);
      g.beginPath(); g.moveTo(-4, -12); g.lineTo(-16, 2); g.lineTo(-8, 2); g.lineTo(6, -10); g.closePath(); paint(g, "#9aa0a8", 1.2); // wing
      g.beginPath(); g.moveTo(-34, -14); g.lineTo(-38, -26); g.lineTo(-30, -26); g.lineTo(-26, -14); g.closePath(); paint(g, "#D21219", 1.2); // tail
      g.fillStyle = "#3A9FD8"; g.beginPath(); g.ellipse(22, -14, 4, 2, 0, 0, Math.PI * 2); g.fill(); // cockpit window
      var fl = 10 + Math.sin(ms / 35) * 4; g.fillStyle = "#F07F1A"; g.beginPath(); g.moveTo(-34, -13); g.lineTo(-34 - fl, -11); g.lineTo(-34, -9); g.closePath(); g.fill();
      g.translate(-4, -16); me(g, { pose: 0, me: { sit: true } });
    }
    g.restore();
  }

  // Say something (owner: "Say things to other hikers"): one line for each use. Claude's lines.
  var LINES = ["Only two more miles!", "Is this the summit?", "Great day for it!", "Have you seen my sandal?", "I'm not lost. I'm exploring.",
    "Is there a Stewart's up here?", "This is a false summit, isn't it?", "Nice poles.", "On your left!", "Were those black flies always this big?"];
  // A park ranger (green shirt, flat hat) runs in from the right, stops, and yells (owner, Dec 17 2026: "Have a ranger
  // come in and yell at you for using the ATV"). In the ride's frame, so the ranger stays beside you. Words are Claude's.
  /** @param {CanvasRenderingContext2D} g @param {number} f 0..1 through the ride */
  function ranger(g, f) {
    var x = 70 + Math.max(0, 1 - f / 0.25) * 140, run = f < 0.25, leg = run ? Math.sin(f * 60) * 6 : 0;
    g.save(); g.translate(x, 0); g.strokeStyle = INK; g.lineWidth = 3; g.lineCap = "round";
    g.beginPath(); g.moveTo(0, -24); g.lineTo(-3 + leg, 0); g.moveTo(0, -24); g.lineTo(3 - leg, 0); g.stroke(); // legs
    g.strokeStyle = "#047A3B"; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -24); g.lineTo(0, -44); g.stroke(); // green shirt
    g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, -40); g.lineTo(run ? -8 : -12, run ? -30 : -50); g.stroke(); // an arm, pointing when stopped
    g.beginPath(); g.arc(0, -51, 6, 0, Math.PI * 2); g.fillStyle = PAPER; g.fill(); g.lineWidth = 1.6; g.stroke();
    g.fillStyle = "#8a6a3a"; g.fillRect(-9, -58, 18, 2.4); g.beginPath(); g.moveTo(-4, -58); g.lineTo(-2, -63); g.lineTo(2, -63); g.lineTo(4, -58); g.closePath(); g.fill(); // flat hat
    g.restore();
    if (!run) HikeChat.bubble(g, x + 10, -86, ["Off the trail!", "No ATVs up here!", "That's a ticket!"][Math.floor(f * 3) % 3]);
  }
  /** how high the calf raises lift you @param {string} look @param {number} ms */
  function lift(look, ms) { return look === "calves" ? Math.abs(Math.sin(ms / 220)) * 4 : 0; }
  /** Drawn over you, in the hiker's frame: the speech bubble, or the calves (on the shins, js/hikehiker.js leg poses) and the owner's line.
   * @param {CanvasRenderingContext2D} g @param {string} look @param {number} ms @param {number} pose which stride the legs are in */
  function over(g, look, ms, pose) {
    if (look !== "say" && look !== "calves") return;
    g.save(); g.lineCap = "round"; g.lineJoin = "round";
    if (look === "calves") { (pose % 2 ? [[13.5, -14], [-8.5, -6]] : [[10.5, -6], [-1, -12.5]]).forEach(function (c) { g.beginPath(); g.ellipse(c[0], c[1], 3.4, 4.6, 0.3, 0, Math.PI * 2); g.fillStyle = "#e9b48a"; g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); }); }
    var text = look === "calves" ? "Now my calves will look like bowling balls." : LINES[Math.floor(Date.now() / 5000) % LINES.length];
    g.font = "500 9px Roboto, sans-serif";
    var w = Math.min(200, g.measureText(text).width + 12), x = 10, y = -96;
    g.beginPath(); g.roundRect(x, y, w, 18, 8); g.moveTo(x + 10, y + 18); g.lineTo(x + 6, y + 26); g.lineTo(x + 18, y + 18);
    g.fillStyle = PAPER; g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke();
    g.fillStyle = INK; g.textBaseline = "middle"; g.fillText(text, x + 6, y + 9.5, w - 12);
    g.restore();
  }

  return { has: has, draw: draw, lift: lift, over: over };
})();
