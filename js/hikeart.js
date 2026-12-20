// @ts-check
// HIKING SIMULATOR SCENERY (owner, Dec 11 2026): sparse rocks, a few animals, flags on the summits you've reached
// (the summit party itself is js/hikeparty.js). Black line drawings only,
// to match the Line Rider look. js/hikedraw.js calls these; each thing sits at the same spot every time.
var HikeArt = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", FAR = "#a8a8a8"; // FAR: grey for things in the background
  /** feet along the trail -> screen point @typedef {(ft: number) => [number, number]} XY */

  // Same made-up number every time for the same spot.
  /** @param {number} n */
  function noise(n) { var x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }
  /** @param {CanvasRenderingContext2D} g @param {number} w */
  function pen(g, w) { g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; }

  // Rocks: about one in five 80 ft stretches has a small boulder sitting on the trail's edge.
  /** @param {CanvasRenderingContext2D} g @param {XY} xy @param {number} px @param {number} a @param {number} b @param {number} end */
  function rocks(g, xy, px, a, b, end) {
    pen(g, 1.5);
    for (var i = Math.floor(a / 80); i <= b / 80; i++) {
      var at = i * 80 + noise(i + 0.11) * 50;
      if (noise(i + 0.5) > 0.2 || at < 0 || at > end) continue;
      var p = xy(at), q = xy(at + 4), s = (7 + noise(i + 0.9) * 9) * px;
      g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); // sits flat on the slope (owner, Dec 12 2026: "Rocks should tilt based on slope")
      g.beginPath(); g.moveTo(-s, 0); g.lineTo(-s * 0.8, -s * 0.6); g.lineTo(-s * 0.1, -s * 0.9);
      g.lineTo(s * 0.7, -s * 0.55); g.lineTo(s, 0); g.fillStyle = PAPER; g.fill(); g.stroke(); g.restore();
    }
  }

  // How high the rock under the trail is at ft (px; 0 = no rock there), from the same outline rocks() draws: the Car
  // bumps over it (js/hikecar.js).
  var ROCK = [[-1, 0], [-0.8, 0.6], [-0.1, 0.9], [0.7, 0.55], [1, 0]];
  /** @param {number} ft @param {number} px */
  function rockUnder(ft, px) {
    for (var i = Math.floor(ft / 80) - 1; i <= ft / 80 + 1; i++) {
      if (noise(i + 0.5) > 0.2) continue;
      var at = i * 80 + noise(i + 0.11) * 50, s = 7 + noise(i + 0.9) * 9, d = (ft - at) / s;
      if (d <= -1 || d >= 1) continue;
      for (var j = 1; j < ROCK.length; j++) if (d <= ROCK[j][0]) { var a = ROCK[j - 1], b = ROCK[j], f = (d - a[0]) / (b[0] - a[0]); return (a[1] + (b[1] - a[1]) * f) * s * px; }
    }
    return 0;
  }

  /** is a rock between a and b ft from ft? (the Dirt bike's big jump, js/hikesecrets2.js) @param {number} ft @param {number} a @param {number} b */
  function rockNear(ft, a, b) {
    for (var i = Math.floor((ft + a) / 80) - 1; i <= (ft + b) / 80; i++) { var at = i * 80 + noise(i + 0.11) * 50; if (noise(i + 0.5) <= 0.2 && at - ft >= a && at - ft <= b) return true; }
    return false;
  }

  // Trail signs (owner, Dec 11 2026): a post with an arrow-shaped board every so often (about one in three 1,200 ft
  // stretches) and always at the trailhead. No words on them (the game has no extra text): two lines stand for the writing.
  /** @param {CanvasRenderingContext2D} g @param {XY} xy @param {number} px @param {number} a @param {number} b @param {number} end */
  function signs(g, xy, px, a, b, end) {
    pen(g, 1.6);
    for (var i = Math.floor(a / 1200); i <= b / 1200; i++) {
      var at = i === 0 ? 55 : i * 1200 + noise(i + 0.47) * 700;
      if ((i > 0 && noise(i + 0.83) > 0.33) || at < 0 || at > end) continue;
      var p = xy(at), k = px * 1.2, x = p[0], y = p[1];
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 26 * k); g.stroke(); // post
      g.beginPath(); g.moveTo(x - 9 * k, y - 24 * k); g.lineTo(x + 8 * k, y - 24 * k); g.lineTo(x + 12 * k, y - 20.5 * k); // arrow-shaped board
      g.lineTo(x + 8 * k, y - 17 * k); g.lineTo(x - 9 * k, y - 17 * k); g.closePath(); g.fillStyle = PAPER; g.fill(); g.stroke();
      g.lineWidth = 1; g.beginPath(); g.moveTo(x - 6 * k, y - 21.8 * k); g.lineTo(x + 6 * k, y - 21.8 * k); g.moveTo(x - 6 * k, y - 19.2 * k); g.lineTo(x + 3 * k, y - 19.2 * k); g.stroke();
      g.lineWidth = 1.6;
    }
  }

  // Known places along the route (owner, Dec 11 2026: "Add leantos and other known points"): data/simpoints.js puts
  // DEC lean-tos and USGS-named falls, ponds, passes, rocks and lesser summits where the crew's track passes them.
  // Each gets a trail sign with its real name (the only words in the picture, like a real trail sign), plus a
  // drawing for lean-tos, falls and big rocks (lakes: see lakes() below).
  /** @param {CanvasRenderingContext2D} g @param {XY} xy @param {number} px @param {number} a @param {number} b @param {{ mi: number, kind: string, name: string }[]} spots */
  function places(g, xy, px, a, b, spots) {
    var k = px * 1.5;
    spots.forEach(function (s) {
      var at = s.mi * 5280;
      if (at < a - 80 || at > b + 80) return;
      var p = xy(at);
      /** ground height (screen y, from this spot) x px to the right @param {number} x */
      function gy(x) { return xy(at + x / px)[1] - p[1]; }
      g.save(); g.translate(p[0], p[1]); pen(g, 1.6);
      if (s.kind === "leanto") leanto(g, k, gy); else if (s.kind === "falls") falls(g, k, gy); else if (s.kind === "rock") boulder(g, k, gy);
      g.restore();
      // the sign stands just before the place, its board clear of the drawing
      g.font = "500 " + Math.round(11 * px * 1.2) + "px Roboto, system-ui, sans-serif";
      var half = (g.measureText(s.name).width + 12 * px) / 2, q = xy(at - (half + (s.kind === "gap" || s.kind === "summit" ? 0 : s.kind === "pond" ? LAKE * k : 22 * k)) / px);
      named(g, q[0], q[1], px * 1.2, s.name);
    });
  }
  // A sign post with the place's name on a board.
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y @param {number} k @param {string} text */
  function named(g, x, y, k, text) {
    pen(g, 1.6);
    g.font = "500 " + Math.round(11 * k) + "px Roboto, system-ui, sans-serif";
    var w = g.measureText(text).width + 10 * k, top = y - 46 * k, hgt = 16 * k;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x, top + hgt); g.stroke(); // post
    g.beginPath(); g.rect(x - w / 2, top, w, hgt); g.fillStyle = PAPER; g.fill(); g.stroke(); // board
    g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, x, top + hgt / 2 + 0.5);
  }
  /** ground height x px to the right of a place @typedef {(x: number) => number} GY */
  // Lean-to from the side, sitting on the slope: open front (tall side) toward the way ahead, roof sloping down to
  // the back, log walls.
  /** @param {CanvasRenderingContext2D} g @param {number} k @param {GY} gy */
  function leanto(g, k, gy) {
    var L = -18 * k, R = 18 * k, yl = gy(L), yr = gy(R), base = Math.min(yl, yr); // walls stand on the slope
    g.beginPath(); g.moveTo(L, base - 13 * k); g.lineTo(L, yl); g.lineTo(R, yr); g.lineTo(R, base - 26 * k); g.closePath();
    g.fillStyle = PAPER; g.fill(); g.stroke(); // side wall
    g.save(); g.clip(); g.lineWidth = 1; g.beginPath();
    for (var y = 4; y < 24; y += 4) { g.moveTo(L, base - y * k); g.lineTo(R, base - y * k); } // logs
    g.stroke(); g.restore(); g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(L - 4 * k, base - 11 * k); g.lineTo(R + 4 * k, base - 28 * k); g.stroke(); // roof, sticking out a little
  }
  // Falls: a ledge beside the trail with water dropping off it, a splash at the bottom.
  /** @param {CanvasRenderingContext2D} g @param {number} k @param {GY} gy */
  function falls(g, k, gy) {
    var y0 = Math.min(gy(-8 * k), gy(14 * k));
    g.beginPath(); g.moveTo(-10 * k, y0 - 40 * k); g.lineTo(10 * k, y0 - 40 * k); g.lineTo(14 * k, y0 - 32 * k); g.stroke(); // ledge
    g.lineWidth = 1.2; g.beginPath();
    [-6, -1, 4].forEach(function (x) { g.moveTo(x * k, y0 - 39 * k); g.quadraticCurveTo((x + 3) * k, y0 - 20 * k, x * k, y0 - 3 * k); });
    g.moveTo(-10 * k, y0 - 2 * k); g.quadraticCurveTo(-6 * k, y0 - 7 * k, -2 * k, y0 - 2 * k); g.moveTo(2 * k, y0 - 2 * k); g.quadraticCurveTo(6 * k, y0 - 7 * k, 10 * k, y0 - 2 * k);
    g.stroke();
  }
  // Lakes in the background (owner, Dec 11 2026: "Add the lakes in the background", "Only at the lake points"): at each
  // lake or pond the track passes (the USGS-named ones in data/simpoints.js), the water is drawn BEHIND the trail in grey,
  // like looking across it: a band of water from the trail back to the far shore, ripples on it, low hills beyond.
  // Its width on screen and the hills' shape are a drawing, not the lake's real size or shore (Claude's call).
  var LAKE = 70; // half the lake's width on screen, in place units (k)
  /** Call before the trail line so the trail, trees and hiker sit in front.
   * @param {CanvasRenderingContext2D} g @param {XY} xy @param {number} px @param {number} a @param {number} b @param {{ mi: number, kind: string, name: string }[]} spots */
  function lakes(g, xy, px, a, b, spots) {
    var k = px * 1.5, half = LAKE * k / px;
    spots.forEach(function (s, n) {
      var at = s.mi * 5280;
      if (s.kind !== "pond" || at < a - half || at > b + half) return;
      var p = xy(at), L = -LAKE * k, R = LAKE * k, y0 = p[1], far = y0 - 16 * k;
      g.save(); g.translate(p[0], 0); g.strokeStyle = FAR; g.lineCap = "round"; g.lineJoin = "round";
      g.lineWidth = 1.4; g.beginPath(); g.moveTo(L, far); g.lineTo(R, far); g.stroke(); // far shore
      g.lineWidth = 1.2; g.beginPath(); // ripples between the trail and the far shore
      for (var i = 0; i < 9; i++) {
        var x = L + (0.08 + 0.84 * noise(n * 31 + i)) * (R - L), y = far + (3 + (i % 3) * 4) * k, len = (6 + noise(n * 31 + i + 0.5) * 10) * k;
        if (x - len / 2 < L || x + len / 2 > R) continue;
        g.moveTo(x - len / 2, y); g.lineTo(x + len / 2, y);
      }
      g.stroke();
      g.lineWidth = 1.4; g.beginPath(); g.moveTo(L - 8 * k, far + 2 * k); // low hills beyond, rising from both shores
      g.bezierCurveTo(L + 10 * k, far - 18 * k, -24 * k, far - 26 * k, -2 * k, far - 14 * k);
      g.bezierCurveTo(14 * k, far - 30 * k, R - 16 * k, far - 22 * k, R + 8 * k, far + 2 * k);
      g.stroke(); g.restore();
    });
  }
  // A big named rock (Slant Rock), sitting on the slope.
  /** @param {CanvasRenderingContext2D} g @param {number} k @param {GY} gy */
  function boulder(g, k, gy) {
    var yl = gy(-18 * k), yr = gy(18 * k);
    g.beginPath(); g.moveTo(-18 * k, yl); g.lineTo(-14 * k, Math.min(yl, yr) - 14 * k); g.lineTo(4 * k, Math.min(yl, yr) - 30 * k); g.lineTo(16 * k, Math.min(yl, yr) - 20 * k);
    g.lineTo(18 * k, yr); g.closePath(); g.fillStyle = PAPER; g.fill(); g.stroke();
  }

  // Animals: a deer, a chipmunk, two birds overhead, a moose or a black bear (owner, Dec 11 2026: "Moose and bear").
  // Wearing the snorkel and fins (owner, Dec 12 2026): they're sea creatures instead (js/hikesea.js).
  // owner, Dec 16 2026: "Animals about every 300 steps ... but these can be slightly random", then "something every
  // 150 steps is too much, spread it out a bit more": one animal in every 500-step stretch, somewhere along it, so two
  // in a row are about 170 to 830 steps apart (500 = Claude's pick).
  // Demo / developer "Animals everywhere" (js/hikedemo.js): three times as many.
  // owner, Dec 17 2026: "The animals are way too often" (1,500 tried), then every 800 steps, then "Hiker: every 1,000,
  // an animal every 1,000, plus or minus for both, and about 500 steps between each, plus or minus". So they take
  // turns: animal i stands between passing hikers i and i+1 (js/hikemeet.js, about 1,000 steps apart), somewhere in
  // the middle 20% of that stretch: about 500 steps from each hiker (at least ~240), animals about 1,000 apart.
  // "Animals everywhere" (demo / developer test, js/hikedemo.js): three in each stretch, at about 1/4, 1/2 and 3/4.
  /** how many animals in each stretch between two hikers */
  function per() { return HikeDemo.zoo() ? 3 : 1; }
  /** Where animal i stands (ft) and which it is, or null. @param {number} i @returns {{ i: number, at: number, kind: string } | null} */
  function spot(i) {
    var n = per(), j = Math.floor(i / n), a = HikeMeet.meetAt(j), b = HikeMeet.meetAt(j + 1);
    if (i < 0 || a < 0 || b < 0) return null;
    var f = n === 1 ? 0.5 + (noise(i + 0.23) - 0.5) * 0.2 : (i - j * n + 1) / (n + 1) + (noise(i + 0.23) - 0.5) * 0.1;
    return { i: i, at: a + (b - a) * f, kind: ["deer", "chipmunk", "birds", "moose", "bear"][Math.floor(noise(i + 0.37) * 5)] };
  }
  /** the animal numbers that can stand between a and b ft @param {number} a @param {number} b */
  function range(a, b) { var G = HikeMeet.GAP, n = per(); return [(Math.floor(a / G) - 2) * n, (Math.ceil(b / G) + 1) * n]; }
  /** gone = bears that gave you a ride (they don't stay by the trail); sea = sea creatures instead; meet = the animal
   * you're doing something with (js/hikechat.js moves it), t seconds in.
   * @param {CanvasRenderingContext2D} g @param {XY} xy @param {number} px @param {number} a @param {number} b @param {number} end @param {{ gone: number[], sea: boolean, meet?: { kind: string, i: number, choice: string, t: number } | null, here?: number }} opts */
  function animals(g, xy, px, a, b, end, opts) {
    for (var r = range(a, b), i = Math.max(0, r[0]); i <= r[1]; i++) {
      var s = spot(i);
      if (!s || s.at < 0 || s.at > end) continue;
      var p = xy(s.at), kind = HikeChat.KINDS.indexOf(s.kind), k = px * 1.5, m = opts.meet && opts.meet.i === i && opts.meet.kind === s.kind ? opts.meet : null;
      if (kind === 4 && opts.gone.indexOf(i) >= 0) continue;
      var wd = HikeWorld.animal(i, s.at, px * 1.5); if (wd.gone) continue; // up on the pack mule (js/hikeworld.js)
      var c = m ? HikeChat.find(m.kind, m.choice) : undefined, d = c && c.them ? HikeChat.critter(c.them, m ? m.t : 0) : [0, 0];
      if (c && c.them === "climb" && m && m.t >= 1) continue; // it's on your head now (js/hikechat.js draws it there)
      // square to the trail as drawn, like the hiker (owner, Dec 16 2026: "Make sure all the animals are perpendicular
      // to the slope"); the birds fly overhead, so they stay level
      var q = xy(s.at + 3), dist = s.at - (opts.here === undefined ? 1e9 : opts.here);
      if (kind === 1 && HikeSecrets2.gone(i)) continue; // it gave you a ride and went off (hidden extra 16)
      if (HikeSecrets4.rare(i)) { g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(xy(s.at + 3)[1] - p[1], xy(s.at + 3)[0] - p[0])); pen(g, 1.6); HikeSecrets4.rareAnimal(g, k, i); g.restore(); continue; } // a cougar or a lynx slips past (hidden extra 41)
      var bolt = kind === 0 ? HikeSecrets5.bolt(i) : 0; if (bolt < 0) continue; // poked: the deer bolted (hidden extra 42)
      if (kind === 2 && HikeSecrets2.joins(dist)) continue; // flying in a V with your Hang glider now (hidden extra 10)
      var up = HikeSecrets2.lift(i) + HikeSecrets5.stomp(i); // the UFO takes them / Gravity off floats them; stomping along to your song (hidden extras 12, 14, 34)
      g.save(); g.translate(p[0], p[1]); HikeSecrets2.beam(g, up); g.translate(bolt * k, -up); if (up) g.rotate(HikeSecrets2.turn(i)); if (bolt) g.scale(-1, 1);
      HikeSecrets5.mark(g, s.kind, i, 0, -6 * k, 9 * k); // poke it (hidden extra 42) if (kind !== 2) g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); g.translate(d[0], d[1]);
      if (c && (c.them === "leave" || c.them === "dash" || (c.them === "grab" && m && m.t > 0.8))) g.scale(-1, 1); // turns and goes
      if (c && c.them === "face" && m && m.t > 0.3) g.scale(-1, 1); // turns round to face you (the deer's staring contest)
      var jump = kind === 2 ? 0 : HikeSecrets.cheer(i) + HikeSecrets.shake(s.at - (opts.here === undefined ? 1e9 : opts.here)) * 8; if (jump) g.translate(0, -jump * k); // cheering 5 wheelies; Giant footsteps (hidden extras 2, 15)
      pen(g, 1.6);
      // virtual peak accessories (js/hikepseudo.js): birds scatter from the Viking helmet, moose bow to the baby moose's
      // friend, and the Wizard hat turns everything but the birds into frogs
      var near = opts.here === undefined ? 1e9 : s.at - opts.here;
      if (kind === 2 && HikePseudo.on("viking") && near < 120) { var up = Math.max(0, 120 - near); g.translate(up * 0.6, -up * 0.9); }
      if (kind === 3 && HikePseudo.on("babymoose") && Math.abs(near) < 60) { g.translate(10 * k, 0); g.rotate(0.3 * (1 - Math.abs(near) / 60)); g.translate(-10 * k, 0); }
      if (opts.sea) HikeSea.draw(g, k, kind, i); else if (kind !== 2 && HikePseudo.on("wizard")) HikePseudo.frog(g, k); else if (kind === 0 && HikeSecrets2.hiding(dist)) { g.save(); g.translate(-9 * k, 0); g.scale(1, 0.75); deer(g, k); g.restore(); HikeSecrets2.hideTree(g, k); } // ducked behind a tree from the T. rex (hidden extra 8)
      else [deer, chipmunk, birds, moose, bear][kind](g, k);
      if (kind === 1 && HikeSecrets5.acorn(i)) HikeSecrets5.drawAcorn(g, k); // poked: it dropped an acorn
      if (c && c.them === "grab" && m && m.t > 0.8) { g.lineWidth = 1.2; g.strokeRect(2 * k, -7 * k, 4 * k, 5 * k); } // the trail mix bag
      if (kind !== 2) wd.over(g); // Boat: an inner tube
      g.restore();
    }
  }
  // The animals between a and b ft (js/hikemeet.js asks about them): same spots as animals() draws them.
  /** @param {number} a @param {number} b @returns {{ i: number, at: number, kind: string }[]} */
  function critters(a, b) {
    var out = [];
    for (var r = range(a, b), i = Math.max(0, r[0]); i <= r[1]; i++) { var s = spot(i); if (s && s.at >= a && s.at <= b && !HikeSecrets4.rare(i)) out.push(s); } // a rare cougar or lynx never stops to meet you
    return out;
  }
  /** just the bears @param {number} a @param {number} b */
  function bears(a, b) { return critters(a, b).filter(function (s) { return s.kind === "bear"; }); }
  /** @param {CanvasRenderingContext2D} g @param {number} k scale (px per ft-ish) */
  function deer(g, k) {
    g.beginPath();
    g.ellipse(0, -14 * k, 9 * k, 4 * k, 0, 0, Math.PI * 2); // body
    g.moveTo(-6 * k, -11 * k); g.lineTo(-7 * k, 0); g.moveTo(-3 * k, -11 * k); g.lineTo(-2 * k, 0); // back legs
    g.moveTo(4 * k, -11 * k); g.lineTo(4 * k, 0); g.moveTo(7 * k, -11 * k); g.lineTo(8 * k, 0); // front legs
    g.moveTo(8 * k, -16 * k); g.lineTo(11 * k, -23 * k); // neck
    g.moveTo(11 * k, -23 * k); g.lineTo(15 * k, -21 * k); // head
    g.moveTo(10 * k, -24 * k); g.lineTo(9 * k, -27 * k); g.moveTo(11.5 * k, -24 * k); g.lineTo(12 * k, -27 * k); // ears
    g.moveTo(-9 * k, -15 * k); g.lineTo(-11 * k, -17 * k); // tail
    g.stroke();
  }
  // Moose: tall shoulder hump, long face, palmed antlers, a dewlap under the chin.
  /** @param {CanvasRenderingContext2D} g @param {number} k */
  function moose(g, k) {
    g.beginPath();
    g.moveTo(-12 * k, -17 * k); g.quadraticCurveTo(-4 * k, -21 * k, 4 * k, -26 * k); g.quadraticCurveTo(9 * k, -22 * k, 10 * k, -17 * k); // back and hump
    g.quadraticCurveTo(0, -13 * k, -12 * k, -14 * k); g.closePath(); // belly
    g.moveTo(-10 * k, -15 * k); g.lineTo(-11 * k, 0); g.moveTo(-6 * k, -14 * k); g.lineTo(-5 * k, 0); // back legs
    g.moveTo(5 * k, -16 * k); g.lineTo(5 * k, 0); g.moveTo(9 * k, -17 * k); g.lineTo(10 * k, 0); // front legs
    g.moveTo(8 * k, -22 * k); g.lineTo(14 * k, -22 * k); g.lineTo(19 * k, -18 * k); g.lineTo(17 * k, -16 * k); g.lineTo(12 * k, -18 * k); // head and long nose
    g.moveTo(12 * k, -18 * k); g.lineTo(12 * k, -14 * k); // dewlap
    g.moveTo(11 * k, -23 * k); g.lineTo(8 * k, -27 * k); g.lineTo(3 * k, -28 * k); g.lineTo(4 * k, -31 * k); g.lineTo(7 * k, -30 * k); // palmed antler, back
    g.lineTo(9 * k, -33 * k); g.lineTo(11 * k, -30 * k); g.lineTo(11 * k, -23 * k);
    g.moveTo(13 * k, -23 * k); g.lineTo(16 * k, -28 * k); g.lineTo(21 * k, -29 * k); g.lineTo(20 * k, -32 * k); g.lineTo(17 * k, -31 * k); // palmed antler, front
    g.lineTo(15 * k, -34 * k); g.lineTo(13 * k, -30 * k); g.lineTo(13 * k, -23 * k);
    g.stroke();
  }
  // Black bear (redrawn Dec 12 2026, owner: "The bear looks like a pig"): a long, heavy black body with a hump over
  // the shoulders, the head held low, a long grey muzzle, round ears on top, thick legs with big paws. sw = how far
  // the legs swing (0 standing; js/hikeextras.js makes them gallop for a ride).
  /** @param {CanvasRenderingContext2D} g @param {number} k @param {number} [sw] */
  function bear(g, k, sw) {
    var s = sw || 0;
    g.save(); g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = "round"; g.lineJoin = "round";
    g.lineWidth = 3.2 * k; g.beginPath(); // legs: thick, front pair and back pair swinging against each other
    g.moveTo(-10 * k, -7 * k); g.lineTo(-11 * k + s * k, -0.8 * k); g.moveTo(-6.5 * k, -7 * k); g.lineTo(-6 * k - s * k, -0.8 * k);
    g.moveTo(6 * k, -7 * k); g.lineTo(6 * k - s * k, -0.8 * k); g.moveTo(9.5 * k, -7 * k); g.lineTo(10 * k + s * k, -0.8 * k);
    g.stroke();
    g.beginPath(); // body: rump, back, shoulder hump, neck sloping down to the head
    g.moveTo(-13 * k, -6 * k); g.quadraticCurveTo(-15 * k, -15 * k, -6 * k, -15.5 * k); g.quadraticCurveTo(2 * k, -16 * k, 5 * k, -17.5 * k);
    g.quadraticCurveTo(9 * k, -17 * k, 11 * k, -13.5 * k); g.lineTo(14 * k, -13 * k); // forehead
    g.quadraticCurveTo(17 * k, -12.5 * k, 20 * k, -10.5 * k); g.lineTo(19.5 * k, -8.8 * k); // long snout to the nose
    g.quadraticCurveTo(15 * k, -8 * k, 11 * k, -7.5 * k); g.quadraticCurveTo(10 * k, -5 * k, 7 * k, -5.5 * k); // jaw and chest
    g.quadraticCurveTo(-3 * k, -4 * k, -13 * k, -6 * k); g.closePath(); g.fill(); // belly
    g.beginPath(); g.arc(10.6 * k, -15.4 * k, 1.9 * k, 0, Math.PI * 2); g.fill(); // round ear on top
    g.fillStyle = "#9a9a9a"; g.beginPath(); g.moveTo(15.5 * k, -12.4 * k); g.quadraticCurveTo(18 * k, -11.5 * k, 20 * k, -10.5 * k);
    g.lineTo(19.5 * k, -8.8 * k); g.quadraticCurveTo(17 * k, -8.4 * k, 15 * k, -8.6 * k); g.closePath(); g.fill(); // grey muzzle
    g.fillStyle = INK; g.beginPath(); g.arc(19.8 * k, -10 * k, 0.9 * k, 0, Math.PI * 2); g.fill(); // nose
    g.fillStyle = PAPER; g.beginPath(); g.arc(13.6 * k, -12.4 * k, 0.6 * k, 0, Math.PI * 2); g.fill(); // eye
    g.fillStyle = INK; g.beginPath(); // paws
    [[-11 + s, 0], [-6 - s, 0], [6 - s, 0], [10 + s, 0]].forEach(function (q) { g.ellipse((q[0] + 0.8) * k, -0.9 * k, 2 * k, 1 * k, 0, 0, Math.PI * 2); });
    g.fill(); g.restore();
  }
  /** @param {CanvasRenderingContext2D} g @param {number} k */
  function chipmunk(g, k) {
    g.beginPath(); g.ellipse(0, -2.5 * k, 3.5 * k, 2.2 * k, 0, 0, Math.PI * 2); g.fill(); // body
    g.beginPath(); g.arc(3.8 * k, -4 * k, 1.6 * k, 0, Math.PI * 2); g.fill(); // head
    g.beginPath(); g.moveTo(-3.2 * k, -3 * k); g.quadraticCurveTo(-7 * k, -5 * k, -5 * k, -9 * k); g.stroke(); // tail up
  }
  /** @param {CanvasRenderingContext2D} g @param {number} k */
  function birds(g, k) {
    [[0, -70], [9, -76]].forEach(function (b) {
      var x = b[0] * k, y = b[1] * k;
      g.beginPath(); g.moveTo(x - 4 * k, y - 2 * k); g.quadraticCurveTo(x - 2 * k, y - 3 * k, x, y); g.quadraticCurveTo(x + 2 * k, y - 3 * k, x + 4 * k, y - 2 * k); g.stroke();
    });
  }

  // A small flag on every summit already reached. rise 0..1 = how far up the newest one is (it goes up in the party).
  /** @param {CanvasRenderingContext2D} g @param {XY} xy @param {{ mi: number }[]} peaks @param {number} mi @param {number} rise */
  function flags(g, xy, peaks, mi, rise) {
    pen(g, 1.5);
    var got = peaks.filter(function (p) { return p.mi <= mi + 1e-9; });
    got.forEach(function (p, i) {
      var q = xy(p.mi * 5280), tall = 34 * (i === got.length - 1 ? rise : 1);
      if (tall <= 1) return;
      g.beginPath(); g.moveTo(q[0] + 12, q[1]); g.lineTo(q[0] + 12, q[1] - tall); g.stroke();
      g.beginPath(); g.moveTo(q[0] + 12, q[1] - tall); g.lineTo(q[0] + 26, q[1] - tall + 5); g.lineTo(q[0] + 12, q[1] - tall + 10); g.closePath(); g.fill();
    });
  }

  return { places: places, lakes: lakes, signs: signs, noise: noise, zoo: [deer, chipmunk, birds, moose, bear], bear: bear, bears: bears, critters: critters, spot: spot, rocks: rocks, rockNear: rockNear, rockUnder: rockUnder, animals: animals, flags: flags };
})();
