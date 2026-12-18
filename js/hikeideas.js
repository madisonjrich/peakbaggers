// @ts-check
// HIKING SIMULATOR: 50 MORE ACCESSORY IDEAS (owner, Dec 18 2026: "Give me 50 more accessory ideas", then "Sketch them
// and give me a review app"). Drafts only (js/hikeitems.js marks them draft: true), so players don't see them until
// the owner picks. The ideas, names, shapes and colours are Claude's first sketches. This file: the list, and
// what's worn on the head, face, body and feet. js/hikeideas2.js: what's held, worn on the back, and the friends.
// Drawn in the hiker's frame ((0, 0) = the boots, neck [0, -46], hip [0, -24], facing right), with head and face
// things facing you, like the other hats (the crew's heads are front-facing photos, owner).
var HikeIdeas = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff", GOLD = "#F8BA0F";
  /** id, name, category, what it is */
  var LIST = [
    ["coonskin", "Coonskin cap", "head", "Fur, with a ringed tail down the back."],
    ["propeller", "Propeller beanie", "head", "Spins faster uphill."],
    ["cone", "Traffic cone hat", "head", "Orange and white. Road work ahead."],
    ["hardhat", "Hard hat", "head", "Yellow, with a little headlamp."],
    ["antlers", "Moose antlers", "head", "Big flat antlers. Watch the doorways."],
    ["chef", "Chef's hat", "head", "Tall and puffy. Trail mix à la carte."],
    ["gradcap", "Graduation cap", "head", "The tassel swings with every step."],
    ["googly", "Googly-eye glasses", "face", "The eyes spin round and round."],
    ["clownnose", "Clown nose", "face", "Red. Honk."],
    ["monocle", "Monocle", "face", "On a gold chain. Quite."],
    ["gum", "Bubble gum bubble", "face", "Grows, and grows, and pops."],
    ["rod", "Fishing rod with a trout", "hands", "A trout dangling off the end of the line."],
    ["smore", "S'more on a stick", "hands", "The marshmallow catches fire now and then."],
    ["canister", "Bear canister", "hands", "Held up high like a trophy."],
    ["compass", "Compass", "hands", "The needle spins near the summits."],
    ["butterfly", "Jellyfish net", "hands", "A jellyfish floats just out of reach."],
    ["lantern", "Camp lantern", "hands", "Old school, glowing."],
    ["pan", "Frying pan with pancakes", "hands", "The pancake flips as you walk."],
    ["syrup", "Maple syrup jug", "hands", "A little brown jug of the good stuff."],
    ["foamfinger", "Foam finger", "hands", "Number one."],
    ["kite", "Kite on a string", "hands", "Flying high behind you."],
    ["walkie", "Walkie-talkie", "hands", "Breaker breaker."],
    ["flannel", "Flannel shirt", "body", "Red and black check."],
    ["hivis", "Hi-vis vest", "body", "Safety yellow, reflective stripes."],
    ["lifejacket", "Life jacket", "body", "Orange, buckled up."],
    ["hawaiian", "Hawaiian shirt", "body", "Flowers on teal. Summit vacation."],
    ["moosesweater", "Ugly moose sweater", "body", "Green, with a moose on it."],
    ["trashbag", "Trash bag poncho", "body", "The rain gear you forgot."],
    ["ghillie", "Ghillie suit", "body", "You look like a bush."],
    ["bearsuit", "Inflatable bear costume", "body", "Big, round and brown."],
    ["slippers", "Bunny slippers", "feet", "Fluffy, with ears."],
    ["waders", "Fishing waders", "feet", "Rubber, all the way up to the hips."],
    ["spurs", "Cowboy boots with spurs", "feet", "Jingle jangle."],
    ["lightup", "Light-up sneakers", "feet", "They flash with every step."],
    ["paddle", "Kayak paddle", "back", "Across your back, both blades."],
    ["pizza", "Tower of pizza boxes", "back", "Stacked on your pack, wobbling."],
    ["percolator", "Coffee percolator", "back", "Hanging off your pack, steaming."],
    ["porcupine", "Porcupine friend", "friends", "Waddles along behind you."],
    ["loon", "Loon friend", "friends", "Calls at every lake."],
    ["raccoon", "Raccoon in your pack", "friends", "Eating your snacks."],
    ["grayjay", "Gray jay on your hand", "friends", "The camp robber. Wants your sandwich."],
    ["frog", "Frog on your head", "friends", "Just sitting there."]
  ].map(function (x) { return { id: "x-" + x[0], name: x[1], cat: x[2], what: x[3] }; });

  /** @param {string[]} wear @param {string} id (without the "x-") */
  function has(wear, id) { return wear.indexOf("x-" + id) >= 0; }
  /** @param {CanvasRenderingContext2D} g @param {string} fill @param {number} [lw] */
  function paint(g, fill, lw) { g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = lw || 1.2; g.stroke(); }
  function now() { return performance.now() / 1000; }

  // ---- head and face (front-facing, centred on the head) ----
  /** @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number} hx @param {number} hy @param {number} rad @param {number} top */
  function head(g, wear, hx, hy, rad, top) {
    var t = now(), r = rad, i;
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    var ey = hy - r * 0.2, my = hy + r * 0.42, ex = r * 0.38; // eyes (both), mouth
    if (has(wear, "googly")) [-1, 1].forEach(function (s) { // the pupils roll right round the rim, each eye its own way
      // (owner, Dec 18 2026: "Make sure the eyes actually spin around")
      var cx = hx + s * ex * 1.15, a = t * 7 * s + (s > 0 ? 1.3 : 0);
      g.beginPath(); g.arc(cx, ey, r * 0.42, 0, Math.PI * 2); paint(g, PAPER, 1);
      g.fillStyle = INK; g.beginPath(); g.arc(cx + Math.cos(a) * r * 0.22, ey + Math.sin(a) * r * 0.22, r * 0.17, 0, Math.PI * 2); g.fill();
    });
    if (has(wear, "clownnose")) { g.beginPath(); g.arc(hx, hy + r * 0.08, r * 0.24, 0, Math.PI * 2); paint(g, "#D21219", 1); g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.arc(hx - r * 0.07, hy, r * 0.07, 0, Math.PI * 2); g.fill(); }
    if (has(wear, "monocle")) {
      g.beginPath(); g.arc(hx + ex, ey, r * 0.3, 0, Math.PI * 2); g.fillStyle = "rgba(207,230,245,.5)"; g.fill(); g.strokeStyle = GOLD; g.lineWidth = 1.4; g.stroke();
      g.lineWidth = 0.7; g.beginPath(); g.moveTo(hx + ex + r * 0.2, ey + r * 0.22); g.quadraticCurveTo(hx + r * 0.9, hy + r * 1.2, hx + r * 0.4, hy + r * 1.6); g.stroke();
    }
    if (has(wear, "gum")) { var gb = ((t * 0.4) % 1); var gr = r * (0.15 + gb * 0.75); if (gb < 0.93) { g.beginPath(); g.arc(hx, my + gr * 0.4, gr, 0, Math.PI * 2); paint(g, "#f7a8c8", 0.9); g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.arc(hx - gr * 0.35, my, gr * 0.22, 0, Math.PI * 2); g.fill(); } }
    if (has(wear, "coonskin")) { // a shaggy fur dome and a fluffy ringed tail hanging down behind (owner, Dec 18 2026:
      // "Needs to be furrier"): ragged fur edges and fur strokes all over
      /** a fuzzy blob: an ellipse with a ragged, tufted edge @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {string} c @param {number} seed */
      var fuzz = function (cx, cy, rx, ry, c, seed) {
        g.beginPath(); for (var j = 0; j <= 28; j++) { var a = j / 28 * Math.PI * 2, f = j % 2 ? 1.22 + Math.sin(seed + j * 2.3) * 0.08 : 0.92; g.lineTo(cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f); } g.closePath(); paint(g, c, 0.7);
      };
      g.save(); g.translate(hx - r * 0.75, top + r * 0.45); g.rotate(0.25 + Math.sin(t * 3) * 0.08);
      for (i = 4; i >= 0; i--) fuzz(-1, 3 + i * 4, 3.4, 2.8, i % 2 ? "#3b2a1a" : "#a9865d", i);
      g.restore();
      g.beginPath(); var n = 30;
      for (i = 0; i <= n; i++) { var a = Math.PI + i / n * Math.PI, f = i % 2 ? 1.18 : 1; g.lineTo(hx + Math.cos(a) * (r + 1.2) * f, top + r * 0.75 + Math.sin(a) * (r + 1.2) * f); }
      for (i = 0; i <= 12; i++) g.lineTo(hx + r + 1.2 - i / 12 * (2 * r + 2.4), top + r * 0.75 + (i % 2 ? 1.6 : 0)); // shaggy bottom edge
      g.closePath(); paint(g, "#8a6a45", 0.9);
      g.strokeStyle = "#5b4630"; g.lineWidth = 0.6; g.beginPath();
      for (i = 0; i < 22; i++) { var fx = hx + (HikeArt.noise(i * 1.7) - 0.5) * 1.7 * r, fy = top + r * (0.05 + HikeArt.noise(i * 3.1) * 0.6); g.moveTo(fx, fy); g.lineTo(fx + (HikeArt.noise(i * 5.3) - 0.5) * 2, fy - 1.8); }
      g.stroke();
      g.strokeStyle = "#c9a97d"; g.lineWidth = 0.5; g.beginPath();
      for (i = 0; i < 12; i++) { var lx = hx + (HikeArt.noise(i * 2.9 + 7) - 0.5) * 1.6 * r, ly = top + r * (0.1 + HikeArt.noise(i * 4.7 + 3) * 0.55); g.moveTo(lx, ly); g.lineTo(lx + 0.8, ly - 1.6); }
      g.stroke();
    }
    if (has(wear, "propeller")) {
      var q = [["#D21219", Math.PI, Math.PI * 1.5], ["#3A9FD8", Math.PI * 1.5, Math.PI * 2]];
      q.forEach(function (c) { g.beginPath(); g.moveTo(hx, top + r * 0.75); g.arc(hx, top + r * 0.75, r + 1, /** @type {number} */ (c[1]), /** @type {number} */ (c[2])); g.closePath(); paint(g, /** @type {string} */ (c[0]), 1); });
      g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(hx, top - r * 0.25); g.lineTo(hx, top - r * 0.75); g.stroke();
      // two twisted blades on a hub, turning round the post (owner, Dec 18 2026: "Make the propeller look more like a
      // propeller and make it actually spin"): each blade's length is foreshortened as it turns, the far one drawn first
      var pa = t * 9, py = top - r * 0.8, L = r * 1.5;
      [0, Math.PI].map(function (o) { return pa + o; }).sort(function (a, b) { return Math.sin(a) - Math.sin(b); }).forEach(function (a, n) {
        var c = Math.cos(a), d = Math.sin(a), tip = hx + c * L, w = 1.2 + Math.abs(d) * 1.6;
        g.beginPath(); g.moveTo(hx, py - 0.6); g.quadraticCurveTo(hx + c * L * 0.55, py - w - 0.4 + d * 0.8, tip, py + d * 0.8); g.quadraticCurveTo(hx + c * L * 0.55, py + w * 0.6 + d * 0.8, hx, py + 0.6); g.closePath();
        paint(g, n ? GOLD : "#d9a50c", 0.8);
      });
      g.beginPath(); g.arc(hx, py, 1.3, 0, Math.PI * 2); paint(g, "#D21219", 0.6);
    }
    if (has(wear, "cone")) {
      g.beginPath(); g.moveTo(hx - r - 1, top + r * 0.5); g.lineTo(hx - 1.5, top - r * 1.9); g.lineTo(hx + 1.5, top - r * 1.9); g.lineTo(hx + r + 1, top + r * 0.5); g.closePath(); paint(g, "#F07F1A");
      g.fillStyle = PAPER; g.beginPath(); g.moveTo(hx - r * 0.62, top - r * 0.2); g.lineTo(hx - r * 0.42, top - r * 0.75); g.lineTo(hx + r * 0.42, top - r * 0.75); g.lineTo(hx + r * 0.62, top - r * 0.2); g.closePath(); g.fill();
      g.beginPath(); g.roundRect(hx - r - 3, top + r * 0.4, 2 * r + 6, 3, 1); paint(g, "#F07F1A", 1);
    }
    if (has(wear, "hardhat")) {
      g.beginPath(); g.arc(hx, top + r * 0.7, r + 1.5, Math.PI, 0); g.closePath(); paint(g, GOLD);
      g.beginPath(); g.roundRect(hx - r - 4, top + r * 0.6, 2 * r + 8, 2.6, 1.3); paint(g, GOLD, 1);
      g.strokeStyle = INK; g.lineWidth = 0.8; g.beginPath(); g.moveTo(hx, top - 1); g.lineTo(hx, top + r * 0.6); g.stroke();
      g.beginPath(); g.arc(hx, top + r * 0.15, 2.2, 0, Math.PI * 2); paint(g, PAPER, 0.8);
    }
    if (has(wear, "antlers")) [-1, 1].forEach(function (s) { // moose antlers, no headband (owner, Dec 18 2026: "Delete the
      // headband part. Just make this moose antlers and make them look more like moose antlers"): a short beam out of each
      // side of the head, then the wide flat palm that scoops up and out, with a row of points along its top edge
      g.save(); g.translate(hx + s * r * 0.8, top + r * 0.55); g.scale(s * 0.8, 0.8);
      g.beginPath(); g.moveTo(0, 1.5); g.lineTo(5, -0.5); g.lineTo(5, -3); g.lineTo(0, -1.5); g.closePath(); paint(g, "#8a6a45", 0.9); // the beam
      g.beginPath(); g.moveTo(4, 0); g.quadraticCurveTo(13, 2, 20, -6); // underside of the palm, out to the far tip
      var tips = [[21, -12], [20, -16], [17.5, -18.5], [14, -19.5], [10.5, -18.5], [7.5, -16]];
      tips.forEach(function (p, j) { var nx = j + 1 < tips.length ? tips[j + 1] : [5.5, -11]; g.lineTo(p[0], p[1]); g.lineTo((p[0] + nx[0]) / 2 - 0.6, (p[1] + nx[1]) / 2 + 3); });
      g.lineTo(5.5, -11); g.lineTo(6.5, -13.5); g.lineTo(4, -7); // the brow tine pointing forward
      g.quadraticCurveTo(4, -4, 4, -2.5); g.closePath(); paint(g, "#cdb48a", 1);
      g.strokeStyle = "rgba(107,79,42,.6)"; g.lineWidth = 0.6; g.beginPath(); g.moveTo(7, -4); g.quadraticCurveTo(12, -7, 15, -11); g.stroke(); // the palm's dish
      g.restore();
    });
    if (has(wear, "chef")) {
      g.beginPath(); g.roundRect(hx - r * 0.85, top - r * 0.6, r * 1.7, r * 1.25, 1.5); paint(g, PAPER);
      g.beginPath(); [-0.6, 0, 0.6].forEach(function (s, k) { g.moveTo(hx + s * r + r * 0.55, top - r * (k === 1 ? 1.25 : 0.95)); g.arc(hx + s * r, top - r * (k === 1 ? 1.25 : 0.95), r * 0.55, 0, Math.PI * 2); }); paint(g, PAPER);
      g.fillStyle = PAPER; g.fillRect(hx - r * 0.8, top - r * 0.9, r * 1.6, r * 0.6);
    }
    if (has(wear, "gradcap")) {
      g.beginPath(); g.arc(hx, top + r * 0.7, r + 0.8, Math.PI, 0); g.closePath(); paint(g, "#1d1d1d");
      g.beginPath(); g.moveTo(hx - r - 6, top - 1); g.lineTo(hx, top - 4.5); g.lineTo(hx + r + 6, top - 1); g.lineTo(hx, top + 2.5); g.closePath(); paint(g, "#1d1d1d");
      var sw = Math.sin(t * 6) * 2; g.strokeStyle = GOLD; g.lineWidth = 1; g.beginPath(); g.moveTo(hx, top - 1); g.lineTo(hx + r + 2, top + 0.5); g.lineTo(hx + r + 2 + sw, top + 8); g.stroke();
      g.fillStyle = GOLD; g.fillRect(hx + r + 0.8 + sw, top + 7, 2.4, 3.5);
    }
    HikeIdeas3.head(g, wear, hx, r, top); // King Neptune's crown (js/hikeideas3.js)
    if (has(wear, "frog")) { // a green frog sitting on top of your head, blinking
      var fy = top - 1.5, blink = (t % 3) < 0.15;
      g.save(); g.translate(hx, fy); g.scale(1.4, 1.4); g.translate(-hx, -fy);
      g.beginPath(); g.ellipse(hx, fy, 6.5, 4, 0, Math.PI, 0); g.lineTo(hx + 6.5, fy + 0.5); g.lineTo(hx - 6.5, fy + 0.5); g.closePath(); paint(g, "#3d9a4a", 1);
      [-1, 1].forEach(function (s) { g.beginPath(); g.arc(hx + s * 3, fy - 3.5, 2.2, 0, Math.PI * 2); paint(g, "#3d9a4a", 0.9); g.fillStyle = PAPER; g.beginPath(); g.arc(hx + s * 3, fy - 3.6, 1.5, 0, Math.PI * 2); g.fill(); g.fillStyle = INK; if (blink) g.fillRect(hx + s * 3 - 1.2, fy - 3.7, 2.4, 0.6); else { g.beginPath(); g.arc(hx + s * 3, fy - 3.6, 0.9, 0, Math.PI * 2); g.fill(); } });
      g.strokeStyle = "#1d1d1d"; g.lineWidth = 0.6; g.beginPath(); g.arc(hx, fy - 1, 2.2, 0.3, Math.PI - 0.3); g.stroke();
      g.restore();
    }
    g.restore();
  }

  // ---- body ----
  /** a block over the body line, wider than the plain shirt @param {CanvasRenderingContext2D} g @param {number[]} hip @param {number[]} neck @param {number} w @param {string} fill */
  function block(g, hip, neck, w, fill) { g.beginPath(); g.roundRect(neck[0] - w / 2, neck[1] + 1, w, hip[1] - neck[1] + 3, 3); paint(g, fill); }
  /** @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number[]} hip @param {number[]} neck @param {number} step */
  function body(g, wear, hip, neck, step) {
    var x = neck[0], y = neck[1], h = hip[1] - neck[1], t = now(), i;
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    HikeIdeas3.body(g, wear, hip, neck); // the sponge shirt, utility belt, invisible boat (js/hikeideas3.js)
    if (has(wear, "flannel")) { block(g, hip, neck, 13, "#b3241e"); g.strokeStyle = "rgba(0,0,0,.55)"; g.lineWidth = 1; g.beginPath(); for (i = 0; i < 4; i++) { g.moveTo(x - 6.5, y + 4 + i * 5); g.lineTo(x + 6.5, y + 4 + i * 5); } g.moveTo(x - 2, y + 1); g.lineTo(x - 2, y + h + 4); g.moveTo(x + 3, y + 1); g.lineTo(x + 3, y + h + 4); g.stroke(); }
    if (has(wear, "hivis")) { block(g, hip, neck, 13, "#d4f01a"); g.fillStyle = "#c9ccd1"; g.fillRect(x - 6.5, y + 9, 13, 2.2); g.fillRect(x - 6.5, y + 16, 13, 2.2); g.strokeStyle = INK; g.lineWidth = 0.6; g.strokeRect(x - 6.5, y + 9, 13, 2.2); g.strokeRect(x - 6.5, y + 16, 13, 2.2); }
    if (has(wear, "lifejacket")) { g.beginPath(); g.roundRect(x - 8, y + 1, 16, h - 2, 4); paint(g, "#F07F1A"); g.fillStyle = "#1d1d1d"; [7, 13].forEach(function (d) { g.fillRect(x - 8, y + d, 16, 1.6); }); g.beginPath(); g.roundRect(x - 1.8, y + 6.4, 3.6, 2.8, 0.6); paint(g, "#c9ccd1", 0.5); g.beginPath(); g.roundRect(x - 1.8, y + 12.4, 3.6, 2.8, 0.6); paint(g, "#c9ccd1", 0.5); }
    if (has(wear, "hawaiian")) { block(g, hip, neck, 13, "#1aa39a"); [[-3, 5], [3, 10], [-2, 15], [3, 19]].forEach(function (p) { for (var k = 0; k < 5; k++) { var a = k / 5 * Math.PI * 2; g.fillStyle = k % 2 ? "#f7a8c8" : PAPER; g.beginPath(); g.arc(x + p[0] + Math.cos(a) * 1.4, y + p[1] + Math.sin(a) * 1.4, 1.1, 0, Math.PI * 2); g.fill(); } g.fillStyle = GOLD; g.beginPath(); g.arc(x + p[0], y + p[1], 0.8, 0, Math.PI * 2); g.fill(); }); }
    if (has(wear, "moosesweater")) { block(g, hip, neck, 14, "#047A3B"); g.strokeStyle = PAPER; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 7, y + 4); for (i = 0; i < 7; i++) g.lineTo(x - 7 + (i + 1) * 2, y + (i % 2 ? 4 : 6)); g.stroke();
      g.fillStyle = "#6b4f2a"; g.beginPath(); g.ellipse(x, y + 13, 2.6, 3.4, 0, 0, Math.PI * 2); g.fill(); g.fillRect(x - 5.5, y + 8, 3.5, 1.6); g.fillRect(x + 2, y + 8, 3.5, 1.6); g.fillRect(x - 5.5, y + 6.5, 1.2, 2); g.fillRect(x + 4.3, y + 6.5, 1.2, 2); }
    if (has(wear, "trashbag")) { g.beginPath(); g.moveTo(x - 5, y + 1); g.lineTo(x + 5, y + 1); g.lineTo(x + 11, y + h + 6); g.lineTo(x - 11, y + h + 6); g.closePath(); paint(g, "#1d1d1d"); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 2, y + 4); g.lineTo(x + 6, y + h + 3); g.moveTo(x - 4, y + 8); g.lineTo(x - 6, y + h); g.stroke(); }
    if (has(wear, "ghillie")) { // shaggy green strands all over, swaying
      for (i = 0; i < 46; i++) { var gx = x + Math.sin(i * 7.3) * 11, gy = y - 12 + (i * 11.7) % (h + 30); var sway = Math.sin(t * 3 + i) * 1.5;
        g.strokeStyle = ["#4f6b2a", "#7d8a3a", "#3b5220", "#a39a5a"][i % 4]; g.lineWidth = 2.2; g.beginPath(); g.moveTo(gx, gy); g.quadraticCurveTo(gx + sway, gy + 4, gx + sway * 2 - 1, gy + 8); g.stroke(); }
    }
    if (has(wear, "bearsuit")) { // a big round inflatable bear around you, your face in its tummy window
      g.beginPath(); g.ellipse(x, y + h * 0.55, 15, h * 0.85 + 4, 0, 0, Math.PI * 2); paint(g, "#8a5a2b", 1.4);
      g.beginPath(); g.ellipse(x, y + h * 0.65, 8, h * 0.45, 0, 0, Math.PI * 2); paint(g, "#d8b68a", 1);
      g.beginPath(); g.arc(x, y - 10, 11, 0, Math.PI * 2); paint(g, "#8a5a2b", 1.4);
      [-1, 1].forEach(function (s) { g.beginPath(); g.arc(x + s * 8, y - 19, 3.6, 0, Math.PI * 2); paint(g, "#8a5a2b", 1.2); });
      g.beginPath(); g.ellipse(x, y - 7, 4.5, 3.2, 0, 0, Math.PI * 2); paint(g, "#d8b68a", 0.9); g.fillStyle = INK; g.beginPath(); g.arc(x, y - 8.5, 1.3, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x - 3.8, y - 13, 1.1, 0, Math.PI * 2); g.arc(x + 3.8, y - 13, 1.1, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }

  // ---- feet ----
  /** @param {CanvasRenderingContext2D} g @param {number[][]} pts the two boots @param {string[]} wear @param {number} step
   * @param {number[][][]} [legs] each leg's [knee, boot] @param {number[]} [hip] */
  function feet(g, pts, wear, step, legs, hip) {
    var t = now();
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    pts.forEach(function (f, k) {
      var x = f[0], y = f[1];
      if (has(wear, "slippers")) { g.beginPath(); g.ellipse(x + 3, y - 2.5, 7, 3.4, 0, 0, Math.PI * 2); paint(g, PAPER, 1);
        [0, 1].forEach(function (e) { g.beginPath(); g.ellipse(x + 6 + e * 2.5, y - 8, 1.4, 4, 0.3 + e * 0.2, 0, Math.PI * 2); paint(g, PAPER, 0.8); g.fillStyle = "#f7a8c8"; g.beginPath(); g.ellipse(x + 6 + e * 2.5, y - 8, 0.6, 2.6, 0.3 + e * 0.2, 0, Math.PI * 2); g.fill(); });
        g.fillStyle = INK; g.beginPath(); g.arc(x + 8.5, y - 3, 0.7, 0, Math.PI * 2); g.fill(); g.fillStyle = "#f7a8c8"; g.beginPath(); g.arc(x + 10, y - 2, 0.8, 0, Math.PI * 2); g.fill(); }
      if (has(wear, "waders")) { // rubber waders up to the hips (owner, Dec 18 2026: "These need to be all the way up to the
        // hips"): each leg covered from the hip, past the knee, down into the boot, and a belt round the waist
        if (legs && hip) { var kn = legs[k][0];
          g.strokeStyle = INK; g.lineWidth = 7.4; g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(kn[0], kn[1]); g.lineTo(x, y - 3); g.stroke();
          g.strokeStyle = "#5f6b3a"; g.lineWidth = 5.4; g.stroke();
          if (k === 1) { g.beginPath(); g.roundRect(hip[0] - 5, hip[1] - 2.5, 10, 3, 1); paint(g, "#1d1d1d", 0.6); }
        }
        g.beginPath(); g.moveTo(x - 4, y - 7); g.lineTo(x + 2, y - 7); g.lineTo(x + 3, y - 3); g.lineTo(x + 9, y - 2.5); g.lineTo(x + 9, y + 1); g.lineTo(x - 4.5, y + 1); g.closePath(); paint(g, "#5f6b3a", 1); g.fillStyle = "#1d1d1d"; g.fillRect(x - 4.5, y - 0.6, 13.5, 1.6); }
      if (has(wear, "spurs")) { g.beginPath(); g.moveTo(x - 3, y - 11); g.lineTo(x + 2, y - 11); g.lineTo(x + 3, y - 3.5); g.quadraticCurveTo(x + 9, y - 3.5, x + 11, y - 0.5); g.lineTo(x + 11, y + 0.5); g.lineTo(x - 1, y + 0.5); g.lineTo(x - 2, y + 1.5); g.lineTo(x - 4.5, y + 1.5); g.closePath(); paint(g, "#8a5a2b", 1);
        g.strokeStyle = "#a9b2c0"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x - 4, y - 2.5); g.lineTo(x - 7, y - 2.5); g.stroke(); var a0 = t * 6 + k; g.beginPath(); for (var s = 0; s < 6; s++) { var a = a0 + s * Math.PI / 3; g.moveTo(x - 8, y - 2.5); g.lineTo(x - 8 + Math.cos(a) * 2.2, y - 2.5 + Math.sin(a) * 2.2); } g.stroke(); }
      if (has(wear, "lightup")) { g.beginPath(); g.moveTo(x - 4, y - 6); g.lineTo(x + 2, y - 6); g.quadraticCurveTo(x + 10, y - 4, x + 10, y + 1); g.lineTo(x - 4, y + 1); g.closePath(); paint(g, PAPER, 1);
        var on = ((step + k) % 2 === 0) || (t * 4 % 1 < 0.5); g.fillStyle = on ? ["#D21219", "#3A9FD8", "#047A3B"][(step + k) % 3] : "#e0e0e0"; g.fillRect(x - 3.5, y - 1.2, 13, 1.8); }
    });
    g.restore();
  }

  return { LIST: LIST, has: has, paint: paint, now: now, head: head, body: body, feet: feet };
})();
