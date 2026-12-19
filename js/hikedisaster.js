// @ts-check
// HIKING SIMULATOR: ABSURD WEATHER (owner, Dec 12 2026: "Add some absurd weather too like hurricane, sharknado,
// avalanche, earthquake, mudslide"). js/hikeweather.js picks where they happen; this file draws them. Looks only,
// except the avalanche, which you have to dig out of. All drawings are Claude's calls.
//  - hurricane: a dark funnel, sideways rain, gale streaks, the umbrella blown inside out, a cow tumbling past.
//  - sharknado: a grey funnel on the horizon with sharks circling in it, and a shark flying past.
//  - avalanche: once per stretch, a wall of snow buries you and you dig your way out (taps say Dig).
//  - earthquake: the picture shakes (a few px, no flashing), the ground cracks, rocks bounce.
//  (mudslide deleted, owner Dec 17 2026: "Delete mudslide")
var HikeDisaster = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", GREY = "#8a8d94";
  /** @param {number} n */
  function noise(n) { return HikeArt.noise(n + 0.271); }
  var KINDS = ["hurricane", "sharknado", "avalanche", "earthquake"]; // mudslide deleted (owner, Dec 17 2026)

  // An earthquake lasts 3 seconds, then that stretch of trail is calm (owner, Dec 17 2026: "earthquake should only last
  // 3 seconds"); the last 0.4 s it dies down. Reset once you're out of it, so the next one plays in full.
  var QUAKE_MS = 3000, quakeAt = 0;
  /** the weather, with any earthquake cut to its 3 seconds @param {Wx} wx @param {number} ms performance.now() @returns {Wx} */
  function limit(wx, ms) {
    if (wx.kind !== "earthquake" || wx.k <= 0) { quakeAt = 0; return wx; }
    if (!quakeAt) quakeAt = ms;
    var left = (QUAKE_MS - (ms - quakeAt)) / 400;
    return left >= 1 ? wx : Object.assign({}, wx, { k: wx.k * Math.max(0, left) });
  }
  /** start the next earthquake afresh (the developer test button) */
  function again() { quakeAt = 0; }
  /** How much the picture shakes (earthquake), as [dx, dy] px. @param {Wx} wx @param {number} ms @returns {[number, number]} */
  function shake(wx, ms) { return wx.kind === "earthquake" ? [Math.sin(ms / 23) * 3.5 * wx.k, Math.cos(ms / 31) * 2.5 * wx.k] : [0, 0]; }

  // Behind the trail: the hurricane's dark funnel (owner, Dec 17 2026: "Hurricane needs a funnel shape"), on the
  // left so it doesn't sit on the sharknado's spot: a dark cloud on top, a spinning cone of swirls narrowing to the
  // ground, dust kicked up at its foot. Look is Claude's call.
  /** @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {number} k @param {number} ms */
  function funnel(g, w, h, k, ms) {
    var cx = w * 0.22 + Math.sin(ms / 2300) * w * 0.06, base = h * 0.82, top = h * 0.06, j, f, q;
    /** the funnel's middle and half-width at height f (0 ground, 1 sky) @param {number} f */
    function ring(f) { return { x: cx + Math.sin(ms / 260 + f * 5) * 9 * f, y: base - (base - top) * f, r: 4 + Math.pow(f, 1.8) * Math.min(90, w * 0.16) }; }
    g.save(); g.globalAlpha = k;
    g.fillStyle = "rgba(90,93,100,0.35)"; g.beginPath(); // the cone, filled faintly
    for (j = 0; j <= 20; j++) { q = ring(j / 20); g.lineTo(q.x - q.r, q.y); }
    for (j = 20; j >= 0; j--) { q = ring(j / 20); g.lineTo(q.x + q.r, q.y); }
    g.closePath(); g.fill();
    g.strokeStyle = "#5a5d64"; g.lineWidth = 1.6; g.lineCap = "round";
    for (j = 0; j < 22; j++) { // swirl marks going round
      f = j / 22; q = ring(f); var a = ms / 180 + j * 1.3, s = Math.sin(a);
      g.beginPath(); g.ellipse(q.x, q.y, q.r, 2 + q.r * 0.14, 0, s > 0 ? 0.1 : Math.PI + 0.1, (s > 0 ? 0.1 : Math.PI + 0.1) + 2.2); g.stroke();
    }
    g.fillStyle = "#4a4d54"; g.beginPath(); // the cloud it hangs from
    for (j = 0; j < 7; j++) g.arc(cx - 100 + j * 33 + Math.sin(ms / 900 + j) * 4, top + 14 + (j % 2 ? 5 : -3), 22, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(110,90,60,0.45)"; // dust at its foot
    for (j = 0; j < 9; j++) { var da = ms / 150 + j * 0.7; g.beginPath(); g.arc(cx + Math.cos(da) * (10 + j * 3), base - 4 - Math.abs(Math.sin(da)) * 8, 3 + (j % 3), 0, Math.PI * 2); g.fill(); }
    g.restore();
  }

  // Behind the trail: the shark tornado; the hurricane's funnel.
  /** @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {Wx} wx @param {number} ms */
  function back(g, w, h, wx, ms) {
    if (wx.kind === "hurricane" && wx.k) funnel(g, w, h, wx.k, ms);
    if (wx.kind !== "sharknado" || !wx.k) return;
    var cx = w * 0.72 + Math.sin(ms / 2600) * w * 0.12, base = h * 0.8, top = 0, j;
    g.save(); g.globalAlpha = wx.k; g.strokeStyle = GREY; g.lineWidth = 1.5;
    /** the funnel's middle and half-width at height f (0 ground, 1 sky) @param {number} f */
    function ring(f) { return { x: cx + Math.sin(ms / 300 + f * 6) * 10 * f, y: base - (base - top) * f, r: 6 + f * f * 80 }; }
    for (j = 0; j <= 16; j++) { var q = ring(j / 16); g.beginPath(); g.ellipse(q.x, q.y, q.r, 3 + q.r * 0.12, 0, 0, Math.PI * 2); g.stroke(); }
    for (j = 0; j < 6; j++) { // sharks going round inside it
      var f = 0.25 + noise(j) * 0.65, a = ms / 520 + j * 1.05, p = ring(f), sx = p.x + Math.cos(a) * p.r * 0.85;
      shark(g, sx, p.y + Math.sin(a) * 4, 0.8 + f * 0.6, Math.sin(a) > 0 ? 1 : -1, Math.sin(a) * 0.4);
    }
    g.restore();
  }

  // In front of everything (and over the hiker): rain, cows, sharks, snow, cracks, mud. v = the side view, for the
  // trail and where you are.
  /** @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {Wx} wx @param {number} ms @param {SceneView} v */
  function front(g, w, h, wx, ms, v) {
    if (av && (wx.kind !== "avalanche" || !wx.k)) { g.save(); avalanche(g, w, h, 1, ms, v.xy(v.ftNow)); g.restore(); } // still digging out past the stretch
    if (!wx.k || KINDS.indexOf(wx.kind) < 0) return;
    var k = wx.k, me = v.xy(v.ftNow), i, x, y, t;
    g.save(); g.lineCap = "round"; g.lineJoin = "round";
    if (wx.kind === "hurricane") {
      g.strokeStyle = "#7d8088"; g.lineWidth = 1.3; g.beginPath(); // rain blowing nearly sideways
      for (i = 0; i < Math.round(150 * k); i++) {
        x = w - (noise(i) * w + ms / 1.4 * (0.7 + noise(i + 1) * 0.5)) % (w + 60) + 30; y = (noise(i + 2) * h + ms / 5 * (0.7 + noise(i + 3) * 0.5)) % (h + 20) - 10;
        g.moveTo(x, y); g.lineTo(x - 18, y + 6);
      }
      g.stroke();
      t = (ms % 5200) / 5200; // a cow tumbling past, right to left
      if (t < 0.6) { g.globalAlpha = k; cow(g, w + 40 - t / 0.6 * (w + 80), h * 0.3 + Math.sin(t * 9) * 20, ms / 160); g.globalAlpha = 1; }
    }
    if (wx.kind === "sharknado") { // now and then one flies right past you
      t = (ms % 4600) / 4600;
      if (t < 0.45) { g.globalAlpha = k; var fx = w + 30 - t / 0.45 * (w + 60); shark(g, fx, me[1] - 80 + Math.pow((fx - me[0]) / w, 2) * 120, 2, -1, Math.sin(ms / 90) * 0.15); g.globalAlpha = 1; }
    }
    if (wx.kind === "avalanche") avalanche(g, w, h, k, ms, me);
    // labelled like the earthquake, top middle (owner, Dec 17 2026: "Label Avalanche and Sharknado. On screen"); the
    // avalanche label taken off again (owner, Dec 18 2026: "Avalanche doesn't need to be labeled.")
    if (wx.kind === "sharknado") {
      g.save(); g.globalAlpha = Math.min(1, HikeWeather.label(wx) * 2); g.font = "700 15px Roboto, system-ui, sans-serif"; g.textAlign = "center"; g.fillStyle = INK;
      g.fillText("Sharknado", w / 2, 26); g.restore();
    }
    if (wx.kind === "earthquake") { // a crack opening in the ground at your feet, rocks hopping
      g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(me[0] - 34, me[1] + 2);
      for (i = 1; i <= 8; i++) g.lineTo(me[0] - 34 + i * 10, me[1] + 2 + (i % 2 ? 6 : 1) * k + Math.sin(ms / 50 + i) * 1.5);
      g.stroke();
      // the word, so it's clear what's going on (owner, Dec 17 2026: "it is not obvious what's happening, so put a
      // little text that says earthquake"); shaking with the picture, top middle
      g.save(); g.globalAlpha = HikeWeather.label(wx); g.font = "700 15px Roboto, system-ui, sans-serif"; g.textAlign = "center"; g.fillStyle = INK; // only at the start (owner, Dec 19 2026)
      g.fillText("Earthquake", w / 2 + Math.sin(ms / 40) * 2, 26); g.restore();
      g.fillStyle = PAPER; g.lineWidth = 1.4;
      for (i = 0; i < 4; i++) {
        var rx = me[0] - 70 + i * 48, hop = Math.abs(Math.sin(ms / 140 + i * 1.7)) * 14 * k, ry = v.xy(v.ftNow + (rx - me[0]) / v.px)[1] - hop;
        g.beginPath(); g.moveTo(rx - 6, ry); g.lineTo(rx - 4, ry - 5); g.lineTo(rx + 3, ry - 6); g.lineTo(rx + 6, ry); g.closePath(); g.fill(); g.stroke();
      }
    }
    g.restore();
  }

  // Avalanches (owner, Dec 12 2026: "when the avalanche comes and you get stuck, you have to break out of the snow, and
  // then don't do another avalanche right away"): one per avalanche stretch of trail (at least 2,000 ft apart), only
  // while you walk. A wall of snow rolls over you and buries you; the step buttons say Dig, and DIG taps get you out.
  // Those taps count toward unlocks but don't move you. DIG and the timings are Claude's calls.
  var DIG = 15, WALL_S = 1.4, OUT_S = 0.7;
  /** @type {{ t0: number, dug: number, out: number } | null} */ var av = null;
  function reset() { av = null; }
  /** buried (or the wall is coming): taps dig instead of walking */
  function stuck() { return !!av && !av.out; }
  /** one tap on Dig; true once the wall has gone over you (a real dig) */
  function dig() {
    if (!av || av.out || performance.now() - av.t0 < WALL_S * 1000) return false;
    av.dug += 1;
    if (av.dug >= DIG) av.out = performance.now(); // you're out
    return true;
  }
  /** after a step: does an avalanche start here? @param {Parts} p */
  function maybe(p) {
    if (av || p.meet || HikePowers.busy(p)) return;
    var ft = HikeSim.at(p.r, p.game.steps).mi * 5280, wx = HikeWeather.at(ft, HikeGear.winter());
    if (wx.kind !== "avalanche" || wx.k < 0.6 || (p.game.avalAt !== undefined && Math.abs(ft - p.game.avalAt) < 2000)) return;
    p.game.avalAt = ft;
    var me = av = { t0: performance.now(), dug: 0, out: 0 };
    (function frame() { // keep the picture moving until you're out and the snow has settled
      if (!p.scene.isConnected || av !== me) return;
      if (me.out && performance.now() - me.out > OUT_S * 1000) { av = null; HikePowers.redraw(p); return; }
      HikePowers.redraw(p); requestAnimationFrame(frame);
    })();
  }

  // The avalanche: the wall rolls in from the right and over you, then a pile of snow with an arm waving out of the
  // top, smaller with each dig, then a puff of snow as you burst out.
  /** @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {number} k @param {number} ms @param {[number, number]} me */
  function avalanche(g, w, h, k, ms, me) {
    if (!av) return;
    var s = (performance.now() - av.t0) / 1000, i;
    g.fillStyle = PAPER; g.strokeStyle = "#9da0a7"; g.lineWidth = 1.5;
    if (s < WALL_S + 0.8) { // a wall of snow: filled in behind a billowing front edge that leans back up the slope
      var front = w + 60 - s / WALL_S * (w + 160 - (w - me[0]));
      g.beginPath(); g.moveTo(front, me[1] + 14); g.lineTo(front + 240, -20); g.lineTo(front + w * 3, -20); g.lineTo(front + w * 3, h); g.lineTo(front, h); g.closePath(); g.fill();
      for (i = 0; i < 16; i++) {
        var f = i / 15, x = front + f * 240 + Math.sin(ms / 90 + i) * 5, y = me[1] + 10 - f * (me[1] + 30), r = 16 + noise(i) * 16;
        g.beginPath(); g.arc(x, y, r, Math.PI * 0.5, Math.PI * 1.5); g.fill(); g.stroke();
      }
      g.globalAlpha = Math.max(0, 1 - Math.max(0, s - WALL_S) / 0.8); // the wall thins out once it has buried you
    }
    g.globalAlpha = 1;
    if (s < WALL_S * 0.85) return;
    if (av.out) { // bursting out: chunks of snow flying off
      var o = (performance.now() - av.out) / 1000 / OUT_S;
      for (i = 0; i < 10; i++) {
        var a = -Math.PI * (0.1 + 0.8 * i / 9), d = 20 + o * 70;
        g.globalAlpha = Math.max(0, 1 - o); g.beginPath(); g.arc(me[0] + Math.cos(a) * d, me[1] - 30 + Math.sin(a) * d + o * o * 40, 4 + noise(i) * 4, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      g.globalAlpha = 1; return;
    }
    var left = 1 - av.dug / DIG, tall = 24 + 50 * left; // the pile, smaller with every dig
    g.beginPath(); g.ellipse(me[0], me[1] + 2, 24 + 12 * left, tall, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(me[0] + 6, me[1] - tall + 6); g.lineTo(me[0] + 10 + Math.sin(ms / 70) * 5, me[1] - tall - 12); g.stroke(); // waving for help
    for (i = 0; i < Math.min(av.dug, 8); i++) { // snow thrown off by digging
      var q = ((ms / 300 + i / 8) % 1);
      g.fillStyle = PAPER; g.strokeStyle = "#9da0a7"; g.lineWidth = 1.2;
      g.beginPath(); g.arc(me[0] + (i % 2 ? 1 : -1) * (20 + q * 30), me[1] - tall + q * tall, 3, 0, Math.PI * 2); g.fill(); g.stroke();
    }
  }

  // A shark from the side. s = size, dir = 1 facing right / -1 left, tilt = radians.
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y @param {number} s @param {number} dir @param {number} tilt */
  function shark(g, x, y, s, dir, tilt) {
    g.save(); g.translate(x, y); g.rotate(tilt); g.scale(dir * s, s);
    g.fillStyle = "#6b6e75"; g.strokeStyle = INK; g.lineWidth = 1 / s;
    g.beginPath(); g.moveTo(12, 0); g.quadraticCurveTo(4, -6, -8, -2); g.lineTo(-14, -7); g.lineTo(-12, 0); g.lineTo(-14, 6); g.lineTo(-8, 2);
    g.quadraticCurveTo(4, 5, 12, 0); g.closePath(); g.fill(); g.stroke(); // body and tail
    g.beginPath(); g.moveTo(0, -4); g.lineTo(-3, -11); g.lineTo(-5, -3); g.closePath(); g.fill(); g.stroke(); // fin
    g.fillStyle = PAPER; g.beginPath(); g.arc(8, -1.5, 0.9, 0, Math.PI * 2); g.fill(); // eye
    g.restore();
  }
  // A cow, tumbling. a = how far it has turned.
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y @param {number} a */
  function cow(g, x, y, a) {
    g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = INK; g.fillStyle = PAPER; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-10, 5); g.lineTo(-10, 12); g.moveTo(-5, 5); g.lineTo(-5, 12); g.moveTo(5, 5); g.lineTo(5, 12); g.moveTo(10, 5); g.lineTo(10, 12); g.stroke(); // legs
    g.beginPath(); g.roundRect(-13, -6, 26, 12, 4); g.fill(); g.stroke(); // body
    g.fillStyle = INK; g.beginPath(); g.ellipse(-4, -1, 4, 3, 0.3, 0, Math.PI * 2); g.ellipse(6, 2, 3, 2.2, 0, 0, Math.PI * 2); g.fill(); // spots
    g.fillStyle = PAPER; g.beginPath(); g.roundRect(12, -10, 9, 8, 3); g.fill(); g.stroke(); // head
    g.beginPath(); g.moveTo(13, -10); g.lineTo(11, -14); g.moveTo(19, -10); g.lineTo(21, -14); g.stroke(); // horns
    g.restore();
  }

  return { limit: limit, again: again, KINDS: KINDS, shake: shake, back: back, front: front, reset: reset, stuck: stuck, dig: dig, maybe: maybe };
})();
