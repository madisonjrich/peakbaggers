// @ts-check
// HIKING SIMULATOR WEATHER (owner, Dec 12 2026: "Thunderstorm and other weather is a great idea"). The trail is cut
// into 2,500 ft stretches; a bit under half of them get weather for about 1,700 ft, always the same weather at the
// same spot of a route (like the trees). Kinds: rain, thunderstorm (rain, dark sky, a lightning bolt now and then),
// wind (streaks, the hiker blown back, half steps, the sun hat blows off), fog (the trail ahead fades out), blazing
// sun. After rain or a storm a rainbow hangs in the sky for a while. Winter turns
// rain and storms into a blizzard (snowflakes; acts like wind). Thundersnow deleted (owner, Dec 17 2026). Mix, lengths and
// drawings are Claude's calls. Half the weather is absurd (js/hikedisaster.js: hurricane, sharknado, avalanche,
// earthquake; owner, Dec 12 2026; mudslide deleted Dec 17 2026). Lightning flashes are single and at least 3 seconds apart (no strobe).
/** what the sky is doing here: kind, k = how strong (0..1, ramps in and out), bow = rainbow strength (0..1)
 * into = feet since it started (labels show only near the start)
 * @typedef {{ kind: string, k: number, bow: number, into?: number }} Wx */
var HikeWeather = (function () {
  "use strict";
  var INK = "#000000", ZONE = 2500, START = 300, LEN = 850, RAMP = 150; // LEN was 1,700 ft (owner, Dec 19 2026: "Weather should not last as long"; half is Claude's pick)
  var KINDS = ["rain", "storm", "wind", "fog", "sun"];
  /** @param {number} n */
  function noise(n) { return HikeArt.noise(n + 0.613); }
  /** smooth 0..1 @param {number} x */
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  /** The weather at ft feet along the trail. @param {number} ft @param {boolean} cold winter @returns {Wx} */
  function at(ft, cold) {
    var z = Math.floor(ft / ZONE), into = ft - z * ZONE - START, out = /** @type {Wx} */ ({ kind: "", k: 0, bow: 0 });
    var forced = HikeDemo.wx(); // the demo's weather picker (owner, Dec 12 2026: "turn on each weather event for the demo")
    if (forced === "none") return out;
    if (forced === "rainbow") { out.bow = 1; return out; }
    if (forced === "thundersnow") forced = "blizzard"; if (forced === "mudslide") forced = "none"; // Thundersnow deleted (owner, Dec 17 2026); a saved old pick shows a blizzard
    if (forced) { out.kind = forced; out.k = 1; return out; }
    if (z < 1 || noise(z) > 0.5) return out; // never right at the trailhead
    var odd = HikeDisaster.KINDS, kind = noise(z + 0.53) < 0.5 ? odd[(z * 3) % odd.length] : KINDS[Math.floor(noise(z + 0.3) * KINDS.length)]; // half of it absurd
    if (cold && (kind === "rain" || kind === "storm")) kind = "blizzard"; else if (cold && kind === "sun") kind = "wind"; // storms were thundersnow, deleted (owner, Dec 17 2026)
    if (into >= 0 && into <= LEN) { out.kind = kind; out.k = ease(Math.min(into, LEN - into) / RAMP); out.into = into; }
    else if (!cold && (kind === "rain" || kind === "storm") && into > LEN && into < LEN + 700) out.bow = ease((into - LEN) / 150) * (1 - ease((into - LEN - 500) / 200)); // the rainbow after
    return out;
  }
  /** how strong a weather word on screen is: shown for the first 10 steps, then gone (owner, Dec 19 2026: "weather labels
   * should only show at the beginning", "First 10 steps for the label is fine"); the demo's picked weather keeps it @param {Wx} wx */
  function label(wx) { var ft = 5280 / HikeSim.STEPS_PER_MILE; return wx.into === undefined ? 1 : wx.into < 10 * ft ? 1 : wx.into < 12 * ft ? 1 - (wx.into - 10 * ft) / (2 * ft) : 0; }
  /** @param {Wx} wx */
  function wet(wx) { return wx.kind === "rain" || wx.kind === "storm" || wx.kind === "hurricane"; }
  /** @param {Wx} wx */
  function windy(wx) { return wx.kind === "wind" || wx.kind === "hurricane" || wx.kind === "blizzard"; }

  // Behind everything: the dark storm sky, the sun, the rainbow.
  /** @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {Wx} wx @param {number} ms */
  function back(g, w, h, wx, ms) {
    if (wx.bow > 0) { // a full ROYGBIV rainbow arching over the hills (owner, Dec 17 2026: "Rainbow is only one purple line. It
      // needs to be a full ROYGBIV rainbow"): sized by the shorter side so a wide screen doesn't push it off the top,
      // its feet down behind the hills; band width grows with it
      var cols = ["#D21219", "#F07F1A", "#F8BA0F", "#047A3B", "#3A9FD8", "#3F4AA8", "#8B4FB0"];
      var r = Math.min(w * 0.46, h * 0.62), bw = Math.max(5, r / 30), cx = w * 0.6, cy = h * 0.8;
      g.save(); g.globalAlpha = 0.6 * wx.bow; g.lineWidth = bw + 0.8;
      cols.forEach(function (c, i) { g.strokeStyle = c; g.beginPath(); g.arc(cx, cy, r - i * bw, Math.PI, Math.PI * 2); g.stroke(); });
      g.restore();
    }
    if (!wx.k) return;
    HikeDisaster.back(g, w, h, wx, ms);
    if (wx.kind === "storm" || wx.kind === "hurricane") { g.save(); g.globalAlpha = 0.22 * wx.k; g.fillStyle = "#3b3d42"; g.fillRect(0, 0, w, h); g.restore(); }
    if (wx.kind === "sun") { // a big blazing sun, its rays turning slowly
      var x = w * 0.82, y = h * 0.16, r = 18;
      g.save(); g.globalAlpha = wx.k; g.fillStyle = "#F8BA0F"; g.strokeStyle = INK; g.lineWidth = 1.6;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
      g.lineCap = "round"; g.lineWidth = 2; g.beginPath();
      for (var a = 0; a < 12; a++) { var t = a * Math.PI / 6 + ms / 3000, l = a % 2 ? 9 : 14; g.moveTo(x + Math.cos(t) * (r + 5), y + Math.sin(t) * (r + 5)); g.lineTo(x + Math.cos(t) * (r + 5 + l), y + Math.sin(t) * (r + 5 + l)); }
      g.stroke(); g.restore();
    }
  }

  // In front of everything: rain, snow, wind streaks, fog, a lightning bolt.
  /** @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {Wx} wx @param {number} ms @param {number} seed changes every step, so the rain moves as you walk too @param {SceneView} v the side view */
  function front(g, w, h, wx, ms, seed, v) {
    if (!wx.k) return;
    HikeDisaster.front(g, w, h, wx, ms, v);
    var k = wx.k, i, x, y;
    g.save();
    if (wx.kind === "rain" || wx.kind === "storm") { // slanted rain
      g.strokeStyle = "#7d8088"; g.lineWidth = 1.2; g.beginPath();
      for (i = 0; i < Math.round((wx.kind === "storm" ? 110 : 70) * k); i++) {
        x = (noise(i) * w + ms / 9 * (0.6 + noise(i + 1) * 0.4) + seed * 3) % (w + 40) - 20;
        y = (noise(i + 2) * h + ms / 2.2 * (0.7 + noise(i + 3) * 0.5)) % (h + 30) - 15;
        g.moveTo(x, y); g.lineTo(x - 4, y + 13);
      }
      g.stroke();
    }
    if (wx.kind === "blizzard") { // snowflakes blowing sideways: little six-armed stars, turning (owner, Dec 17 2026:
      // "turn the little dots into more snowflake shapes")
      g.strokeStyle = "#8f939b"; g.lineWidth = 1; g.lineCap = "round"; g.beginPath();
      for (i = 0; i < Math.round(110 * k); i++) {
        x = w - (noise(i) * w + ms / 3 * (0.6 + noise(i + 1))) % w; y = (noise(i + 2) * h + ms / 14 * (0.5 + noise(i + 3)) + Math.sin(ms / 400 + i) * 6) % h;
        var fr = 2.2 + noise(i + 4) * 2.6, spin = ms / 700 + i;
        for (var arm = 0; arm < 3; arm++) { var a = spin + arm * Math.PI / 3, dx = Math.cos(a) * fr, dy = Math.sin(a) * fr; g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy); }
      }
      g.stroke();
    }
    if (windy(wx)) { // streaks of wind blowing at you
      g.strokeStyle = "#b4b7bd"; g.lineWidth = 1.4; g.lineCap = "round"; g.beginPath();
      for (i = 0; i < Math.round(14 * k); i++) {
        x = w - (noise(i + 7) * w * 1.5 + ms / 1.6 * (0.7 + noise(i + 8) * 0.6)) % (w * 1.5) + w * 0.25; y = noise(i + 9) * h * 0.85;
        var len = 30 + noise(i + 10) * 40;
        g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y - 4, x + len, y);
      }
      g.stroke();
    }
    if (wx.kind === "fog") { // the trail fades out ahead and behind; you stay clear in the middle
      var fog = g.createRadialGradient(w * 0.42, h * 0.55, 30, w * 0.42, h * 0.55, w * 0.62);
      fog.addColorStop(0, "rgba(255,255,255,0)"); fog.addColorStop(1, "rgba(255,255,255," + (0.95 * k).toFixed(3) + ")");
      g.fillStyle = fog; g.fillRect(0, 0, w, h);
    }
    if (wx.kind === "storm" && k > 0.8) { // a bolt every 4 seconds or so, 0.2 s long
      var n = Math.floor(ms / 4200), t = ms - n * 4200;
      if (t < 200) {
        g.fillStyle = "rgba(255,255,255," + (0.6 * (1 - t / 200)).toFixed(3) + ")"; g.fillRect(0, 0, w, h);
        x = w * (0.2 + noise(n) * 0.7); y = 0; g.strokeStyle = INK; g.fillStyle = "#F8BA0F"; g.lineWidth = 1.6; g.lineJoin = "round";
        g.beginPath(); g.moveTo(x, y); g.lineTo(x - 12, h * 0.18); g.lineTo(x + 2, h * 0.18); g.lineTo(x - 14, h * 0.42); g.lineTo(x + 8, h * 0.14); g.lineTo(x - 5, h * 0.14); g.lineTo(x + 10, 0); g.closePath(); g.fill(); g.stroke();
      }
    }
    g.restore();
  }

  // On the hiker (hiker's frame, neck = [x, y]): only the hurricane's inside-out umbrella now (owner, Dec 17 2026).
  /** @param {CanvasRenderingContext2D} g @param {Wx} wx @param {number[]} neck @param {number} hx head centre x @param {number} hy head centre y */
  function gear(g, wx, neck, hx, hy) {
    if (!wx.k) return;
    g.save(); g.strokeStyle = INK; g.lineCap = "round"; g.lineJoin = "round";
    if (wx.kind === "hurricane") { // no umbrella in rain or a thunderstorm any more (owner, Dec 17 2026: "No umbrella during the rainstorm"); the hurricane keeps its inside-out one
      var x = neck[0] + 8, top = hy - 22;
      g.lineWidth = 3.2; g.beginPath(); g.moveTo(neck[0] + 1, neck[1] + 5); g.lineTo(x, neck[1] - 2); g.stroke(); // arm
      g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, neck[1] - 2); g.lineTo(x, top); g.stroke(); // handle
      var flip = wx.kind === "hurricane" ? -1 : 1; // a hurricane blows it inside out
      g.fillStyle = "#D21219"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 13, top + 3 - (flip < 0 ? 10 : 0)); g.quadraticCurveTo(x, top - 12 * flip, x + 13, top + 3 - (flip < 0 ? 10 : 0));
      g.quadraticCurveTo(x + 6.5, top - flip, x, top + 3); g.quadraticCurveTo(x - 6.5, top - flip, x - 13, top + 3 - (flip < 0 ? 10 : 0)); g.closePath(); g.fill(); g.stroke();
    } // no sunglasses in the sun (owner, Dec 17 2026: "it looks like an eye patch" on photo heads that face the screen)
    g.restore();
  }
  /** how far the hiker leans into the wind (radians) @param {Wx} wx */
  // owner, Dec 17 2026: wind "should ... show the hiker being blown back slightly": wind tips you back a little (a
  // hurricane still bends you forward into it, as before)
  function lean(wx) { return windy(wx) ? (wx.kind === "hurricane" ? 0.45 : -0.12) * wx.k : 0; }
  /** wind slowing you: each step counts as half (owner, Dec 17 2026: "wind should make each step count as a half step";
   * "Blizzard acts the same as wind") @param {Wx} wx */
  function drag(wx) { return (wx.kind === "wind" || wx.kind === "blizzard") && wx.k > 0.3 ? 0.5 : 1; }
  /** the sun hat blows away in the wind @param {Wx} wx */
  function hatOff(wx) { return windy(wx) && wx.k > 0.5; }

  return { drag: drag, at: at, back: back, front: front, gear: gear, lean: lean, hatOff: hatOff, wet: wet, windy: windy, label: label };
})();
