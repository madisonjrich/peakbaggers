// @ts-check
// CAMERA VIEW, THE NUMBERS (js/sight.js is the screen): which way the phone's camera points, and where the horizon and the peaks fall.
// Two sensors work together. The motion sensors follow every turn smoothly but don't know where north is; the compass knows north but
// is slow and often some degrees off. So the compass only sets the difference between the two, averaged over many readings.
// The compass gives magnetic north (WebKit's own code, WebCoreMotionManager.mm, read Dec 26 2026). True north here: 13.1 degrees less
// (World Magnetic Model 2025 for the High Peaks, 2027; 12.9 to 13.4 across the 46 and up to 2030).
var SightMath = (function () {
  "use strict";
  var RAD = Math.PI / 180, MAGNETIC = -13.1, ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  /** Where the camera points: yaw = degrees from true north (or from the sensors' own zero), pitch = degrees up, roll = degrees the phone leans to the left.
      top = direction of the phone's top edge; clear = the compass can be trusted to mean that edge. @typedef {{ yaw: number, pitch: number, roll: number, top: number, clear: boolean, flat: boolean }} Pose */

  /** @param {number} a degrees @returns {number} -180 to 180 */
  function half(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
  /** Angles packed as text (tools/build-skylines.py), in degrees. @param {string} s */
  function unpack(s) { var out = []; for (var i = 0; i < s.length; i += 2) out.push((ABC.indexOf(s[i]) * 64 + ABC.indexOf(s[i + 1])) / 100 - 20); return out; }

  /** From the browser's three angles (W3C Device Orientation) to where the back camera looks.
      @param {number} alpha @param {number} beta @param {number} gamma @param {boolean} wide is the page lying on its side? @returns {Pose} */
  function pose(alpha, beta, gamma, wide) {
    var ca = Math.cos(alpha * RAD), sa = Math.sin(alpha * RAD), cb = Math.cos(beta * RAD), sb = Math.sin(beta * RAD), cg = Math.cos(gamma * RAD), sg = Math.sin(gamma * RAD);
    var right = [ca * cg - sa * sb * sg, cg * sa + ca * sb * sg, -cb * sg], top = [-cb * sa, ca * cb, sb], look = [-(ca * sg + cg * sa * sb), -(sa * sg - ca * cg * sb), -cb * cg];
    var side = !wide ? right : top.map(function (v) { return right[2] > 0 ? -v : v; }); // the page's right-hand side; on its side, gravity says which edge is up
    var yaw = Math.atan2(look[0], look[1]), pitch = Math.asin(Math.max(-1, Math.min(1, look[2])));
    var level = [Math.cos(yaw), -Math.sin(yaw), 0], over = [-Math.sin(yaw) * Math.sin(pitch), -Math.cos(yaw) * Math.sin(pitch), Math.cos(pitch)];
    /** @param {number[]} a @param {number[]} b */ function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    var tilt = Math.hypot(top[0], top[1]);
    return { yaw: yaw / RAD, pitch: pitch / RAD, roll: Math.atan2(dot(side, over), dot(side, level)) / RAD, top: Math.atan2(top[0], top[1]) / RAD, clear: tilt > .35 && look[2] < 0, flat: tilt > .35 };
  }

  /** Keeps the difference between the motion sensors' zero and true north. Feed it every reading. */
  function north() {
    var off = 0, count = 0, before = 0, last = 0, wrong = 0, known = false;
    return {
      /** @param {Pose} p @param {number} compass magnetic degrees @param {number} error the compass's own estimate, below 0 = no reading @param {number} ms the time */
      feed: function (p, compass, error, ms) {
        var dt = Math.max(0, Math.min(.2, (ms - last) / 1000)), spin = dt ? Math.abs(half(p.yaw - before)) / dt : 0; before = p.yaw; last = ms;
        if (error < 0 || spin > 40) return; // the compass trails behind a quick turn
        // The compass means the phone's top edge. Held upright that edge points at the sky, so then the camera's own direction is used.
        // Tipped back past upright the reading may flip to the opposite direction: the side nearer to what is already known is taken.
        var d = half(compass + MAGNETIC - (p.flat ? p.top : p.yaw)), diff = half(d - off);
        if (!p.clear && known && Math.abs(diff) > 90) diff = half(diff + 180);
        if (p.clear && !known) { known = true; count = 0; }
        if (!count) { off = d; count = .05; return; }
        wrong = Math.abs(diff) > 25 ? wrong + dt : 0; if (wrong > 2) { off = half(off + diff); count = .05; wrong = 0; return; } // the compass has changed its mind (after a figure of eight, say)
        count = Math.min(20, count + dt); off = half(off + diff * Math.min(1, dt / count));
      },
      offset: function () { return off; }, ready: function () { return count > .3; }
    };
  }

  /** Direction, tilt (degrees) and distance (metres) from the eye to a spot. @param {{ lat: number, lon: number, alt: number }} e @param {readonly [number, number, number, ...unknown[]]} t latitude, longitude, metres */
  function toward(e, t) {
    var east = (t[1] - e.lon) * 111195 * Math.cos((t[0] + e.lat) / 2 * RAD), north_ = (t[0] - e.lat) * 111195, far = Math.hypot(east, north_);
    return { way: (Math.atan2(east, north_) / RAD + 360) % 360, up: Math.atan2(t[2] - e.alt - far * far / 14900000, far) / RAD, far: far }; // the last part: the Earth's curve
  }
  /** Where a direction falls, in pixels from the middle of the picture, before the phone's lean is added. null = behind you.
      @param {number} way @param {number} up @param {{ yaw: number, pitch: number }} p @param {number} f pixels: the lens @returns {[number, number] | null} */
  function spot(way, up, p, f) {
    var a = (way - p.yaw) * RAD, u = up * RAD, t = p.pitch * RAD, x = Math.cos(u) * Math.sin(a), ahead = Math.cos(u) * Math.cos(a), z = Math.sin(u);
    var deep = ahead * Math.cos(t) + z * Math.sin(t); if (deep < .15) return null;
    return [f * x / deep, -f * (z * Math.cos(t) - ahead * Math.sin(t)) / deep];
  }
  return { half: half, unpack: unpack, pose: pose, north: north, toward: toward, spot: spot, MAGNETIC: MAGNETIC };
})();
