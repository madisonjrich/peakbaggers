// @ts-check
// HIKING SIMULATOR: THE VIRTUAL PEAK WEAPONS (owner, Dec 17 2026: "The virtual peak completion rewards should be
// weapons. Come up with 46 variations, mostly different types of swords, historical swords. Hatchet, axe things that
// you would see on Forged in Fire", then "All the virtual peak weapons should be oversized like the Shard Blade, but
// the Shard Blade should be the biggest"). One per virtual peak, smallest and plainest first; the Shardblade (drawn
// in js/hikekit.js) is the biggest and, since Dec 17 2026, the FIRST one unlocked (owner); these are peaks 2 to 45. The list, order, taglines and shapes are Claude's first draft.
// Each is strapped across the back like the Shardblade, behind the pack, in the hiker's own frame (js/hikehiker.js).
// Sizes: every one is at most about 155 px end to end; the Shardblade is about 170, so it stays the biggest (all 15% bigger on the hiker since Dec 18 2026).
// Shapes are built from a few numbers, so a weapon is changed by editing its line:
//   t: "sword" (grip down, blade up) or "haft" (a wooden handle with a head on top: axes, hammer, polearms)
//   L blade length, W blade width, bend [where it starts 0..1, total turn in radians; + curves back like a sabre,
//   - curves forward like a kukri], belly = wider in the middle (or near the tip, see wide), wave = wavy edges
//   (number of waves), tip "point" | "flat" | "round" | "clip", guard "cross" | "disc" | "cup" | "basket" | "bow" |
//   "small" | "none", grip = grip length, gold = brass fittings, head = axe/hammer/polearm head shape.
/** @typedef {{ id: string, name: string, what: string, t: "sword" | "haft", L: number, W?: number, bend?: number[], belly?: number, wide?: boolean, wave?: number, tip?: string, guard?: string, grip?: number, gold?: boolean, head?: string, fuller?: boolean }} Weapon */
var HikeWeapons = (function () {
  "use strict";
  var INK = "#000000", STEEL = "#dfe4ea", DARK = "#3a3d44", WOOD = "#8a5a2b", BRASS = "#c9a227", FULLER = "#8fa3b8";
  /** In order: virtual peak 1 first, 1 to 44. The 45th is the Blades of Chaos (drawn in js/hikenew.js), the 46th the
   * Shardblade (js/hikekit.js); neither is listed here.
   * @type {Weapon[]} */
  var LIST = [
    { id: "w-hatchet", name: "Hatchet", what: "Every lean-to needs one. Yours is just much too big.", t: "haft", L: 62, head: "hatchet" },
    { id: "w-seax", name: "Seax", what: "The big single-edged knife of the Saxons and Vikings.", t: "sword", L: 56, W: 9, tip: "clip", guard: "none", grip: 14 },
    { id: "w-kukri", name: "Kukri", what: "The forward-bent blade from Nepal. Good for kindling.", t: "sword", L: 54, W: 9, bend: [0.35, -0.7], belly: 0.5, wide: true, guard: "small", grip: 14 },
    { id: "w-machete", name: "Machete", what: "For the herd paths nobody has cleared since 1990.", t: "sword", L: 70, W: 9, belly: 0.25, wide: true, tip: "round", guard: "none", grip: 15 },
    { id: "w-bowie", name: "Bowie knife", what: "The clip-point frontier knife, at four times the size.", t: "sword", L: 58, W: 11, tip: "clip", guard: "cross", grip: 15, gold: true },
    { id: "w-tomahawk", name: "Tomahawk", what: "Light, fast, and balanced for throwing. Please don't.", t: "haft", L: 66, head: "tomahawk" },
    { id: "w-gladius", name: "Gladius", what: "The short Roman sword. Made for stabbing, not for blowdown.", t: "sword", L: 62, W: 11, guard: "small", grip: 16, fuller: true },
    { id: "w-xiphos", name: "Xiphos", what: "The leaf-shaped Greek short sword.", t: "sword", L: 64, W: 9, belly: 0.45, guard: "cross", grip: 15 },
    { id: "w-kopis", name: "Kopis", what: "A Greek chopper that curves forward and gets heavier at the tip.", t: "sword", L: 66, W: 9, bend: [0.2, -0.55], belly: 0.45, wide: true, guard: "small", grip: 15 },
    { id: "w-khopesh", name: "Khopesh", what: "The sickle sword of ancient Egypt.", t: "sword", L: 70, W: 8, bend: [0.4, 1.9], guard: "none", grip: 16, gold: true },
    { id: "w-falcata", name: "Falcata", what: "The Iberian blade that bent forward and scared the Romans.", t: "sword", L: 68, W: 10, bend: [0.15, -0.5], belly: 0.4, wide: true, guard: "bow", grip: 15 },
    { id: "w-spatha", name: "Spatha", what: "The long Roman cavalry sword.", t: "sword", L: 78, W: 9, guard: "small", grip: 16, fuller: true },
    { id: "w-francisca", name: "Francisca", what: "The throwing axe of the Franks.", t: "haft", L: 70, head: "francisca" },
    { id: "w-cutlass", name: "Cutlass", what: "Short, curved and heavy. Standard issue for pirates.", t: "sword", L: 72, W: 11, bend: [0, 0.35], guard: "cup", grip: 15, gold: true },
    { id: "w-wakizashi", name: "Wakizashi", what: "The katana's shorter partner.", t: "sword", L: 70, W: 8, bend: [0, 0.22], guard: "disc", grip: 18 },
    { id: "w-messer", name: "Messer", what: "German for knife. A very, very big knife.", t: "sword", L: 76, W: 11, bend: [0.5, 0.2], tip: "clip", guard: "cross", grip: 18 },
    { id: "w-falchion", name: "Falchion", what: "A cleaver of a sword, wide near the tip.", t: "sword", L: 74, W: 10, belly: 0.5, wide: true, tip: "clip", guard: "cross", grip: 17 },
    { id: "w-bearded", name: "Bearded axe", what: "The Viking axe with the long lower edge.", t: "haft", L: 80, head: "bearded" },
    { id: "w-scimitar", name: "Scimitar", what: "The classic curved sword of the desert.", t: "sword", L: 78, W: 10, bend: [0, 0.6], belly: 0.3, wide: true, guard: "cross", grip: 16, gold: true },
    { id: "w-shamshir", name: "Shamshir", what: "Persian, slim and deeply curved.", t: "sword", L: 82, W: 8, bend: [0, 0.8], guard: "cross", grip: 17, gold: true },
    { id: "w-kilij", name: "Kilij", what: "The Ottoman sabre with the wide, flared tip.", t: "sword", L: 82, W: 9, bend: [0.3, 0.6], belly: 0.5, wide: true, guard: "cross", grip: 17, gold: true },
    { id: "w-tulwar", name: "Tulwar", what: "The Indian sabre with the disc pommel.", t: "sword", L: 82, W: 9, bend: [0, 0.45], guard: "bow", grip: 16, gold: true },
    { id: "w-yatagan", name: "Yatagan", what: "Ottoman, curving forward, with big ears on the pommel.", t: "sword", L: 80, W: 8, bend: [0.1, -0.4], guard: "none", grip: 18 },
    { id: "w-dao", name: "Dao", what: "The Chinese sabre, one of the four great weapons.", t: "sword", L: 84, W: 10, bend: [0.4, 0.35], belly: 0.3, wide: true, guard: "disc", grip: 17 },
    { id: "w-jian", name: "Jian", what: "The straight, double-edged Chinese sword. The gentleman of weapons.", t: "sword", L: 88, W: 8, guard: "cross", grip: 17, gold: true, fuller: true },
    { id: "w-kris", name: "Kris", what: "The wavy blade from Java.", t: "sword", L: 80, W: 9, wave: 6, guard: "small", grip: 15, gold: true },
    { id: "w-shotel", name: "Shotel", what: "The Ethiopian sickle, made to hook around a shield.", t: "sword", L: 90, W: 7, bend: [0.15, 2.4], guard: "none", grip: 16 },
    { id: "w-sabre", name: "Cavalry sabre", what: "Brass knuckle bow and a long curve. Charge!", t: "sword", L: 92, W: 8, bend: [0, 0.4], guard: "bow", grip: 18, gold: true, fuller: true },
    { id: "w-rapier", name: "Rapier", what: "Long, thin and fancy. En garde.", t: "sword", L: 100, W: 5, guard: "cup", grip: 16, gold: true },
    // Estoc dropped to make room for the Blades of Chaos at 45 (owner, Dec 17 2026: "Blades of Chaos can be moved to a
    // virtual peak weapon"; which one went and the slot are Claude's picks)
    { id: "w-broadsword", name: "Basket-hilt broadsword", what: "Scottish, with a cage around your hand.", t: "sword", L: 92, W: 10, guard: "basket", grip: 16, fuller: true },
    { id: "w-ulfberht", name: "Viking sword", what: "Pattern-welded, like the famous Ulfberht swords.", t: "sword", L: 94, W: 11, guard: "cross", grip: 16, fuller: true },
    { id: "w-katana", name: "Katana", what: "The samurai sword. Every Forged in Fire contestant's dream.", t: "sword", L: 98, W: 8, bend: [0, 0.3], guard: "disc", grip: 26 },
    { id: "w-longsword", name: "Longsword", what: "The knight's sword, held with two hands.", t: "sword", L: 100, W: 10, guard: "cross", grip: 24, fuller: true },
    { id: "w-battleaxe", name: "Double battle axe", what: "Two blades, twice the trail work.", t: "haft", L: 96, head: "double" },
    { id: "w-dane", name: "Dane axe", what: "The huge two-handed axe of the late Viking age.", t: "haft", L: 112, head: "dane" },
    { id: "w-hammer", name: "War hammer", what: "A hammer on one side, a spike on the other, for knights in armour.", t: "haft", L: 108, head: "hammer" },
    { id: "w-halberd", name: "Halberd", what: "An axe, a spike and a hook on one long pole.", t: "haft", L: 104, head: "halberd" },
    { id: "w-flamberge", name: "Flamberge", what: "A two-hander with a wavy, flame-shaped blade.", t: "sword", L: 108, W: 10, wave: 9, guard: "cross", grip: 28 },
    { id: "w-nodachi", name: "Nodachi", what: "The giant field katana. Too long to draw from the hip.", t: "sword", L: 112, W: 9, bend: [0, 0.3], guard: "disc", grip: 30 },
    { id: "w-claymore", name: "Claymore", what: "The great Highland two-hander, with the down-swept guard.", t: "sword", L: 110, W: 11, guard: "cross", grip: 28, fuller: true },
    { id: "w-dadao", name: "Dadao", what: "The Chinese big knife, a broad blade with a long two-hand grip.", t: "sword", L: 100, W: 13, bend: [0.2, 0.25], belly: 0.4, wide: true, tip: "clip", guard: "disc", grip: 30 },
    { id: "w-execution", name: "Executioner's sword", what: "Broad, heavy, and no point at all.", t: "sword", L: 104, W: 15, tip: "round", guard: "cross", grip: 28, fuller: true },
    { id: "w-guandao", name: "Guandao", what: "A huge curved blade on a long pole, named after General Guan Yu.", t: "haft", L: 100, head: "guandao" },
    { id: "w-zwei", name: "Zweihänder", what: "The German great sword, as tall as a person. Until now, the biggest.", t: "sword", L: 118, W: 12, guard: "cross", grip: 30, fuller: true }
  ];

  /** a point along a bent centre line: [x, y, angle] at n+1 samples @param {Weapon} k @param {number} n */
  function spine(k, n) {
    var b = k.bend || [0, 0], x = 0, y = 0, out = [], ds = k.L / n;
    for (var i = 0; i <= n; i++) {
      var t = i / n, a = t <= b[0] ? 0 : b[1] * (t - b[0]) / (1 - b[0]);
      out.push([x, y, a]);
      x += Math.sin(a) * ds; y -= Math.cos(a) * ds;
    }
    return out;
  }
  /** half the blade's width at t (0 = hilt, 1 = tip) @param {Weapon} k @param {number} t */
  function half(k, t) {
    var W = k.W || 8, belly = k.belly || 0, tip = k.tip || "point";
    var w = W * (1 + belly * (k.wide ? Math.sin(Math.PI * Math.min(1, t * 1.25) / 2) * t : Math.sin(Math.PI * t))) / 2;
    var T = tip === "flat" || tip === "round" ? 0.08 : 0.16;
    if (t > 1 - T) {
      var u = (t - (1 - T)) / T;
      w *= tip === "round" ? Math.sqrt(Math.max(0, 1 - u * u)) : tip === "flat" ? 1 : 1 - u;
    }
    if (k.wave) w *= 1 + 0.25 * Math.sin(t * Math.PI * 2 * k.wave) * (t < 0.9 ? 1 : 0);
    return w;
  }
  /** a blade along its spine, steel with a black edge @param {CanvasRenderingContext2D} g @param {Weapon} k */
  function blade(g, k) {
    var s = spine(k, 40), clip = k.tip === "clip", /** @type {number[][]} */ L = [], /** @type {number[][]} */ R = [];
    s.forEach(function (p, i) {
      var t = i / 40, w = half(k, t), nx = Math.cos(p[2]), ny = Math.sin(p[2]);
      var wl = clip && t > 0.8 ? w * Math.max(0, 1 - (t - 0.8) / 0.2 * 1.6) : w; // the clipped back near the tip
      L.push([p[0] - nx * wl, p[1] - ny * wl]); R.push([p[0] + nx * w, p[1] + ny * w]);
    });
    g.fillStyle = STEEL; g.strokeStyle = INK; g.lineWidth = 1.6; g.lineJoin = "round";
    g.beginPath(); g.moveTo(L[0][0], L[0][1]);
    L.forEach(function (p) { g.lineTo(p[0], p[1]); });
    for (var i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
    g.closePath(); g.fill(); g.stroke();
    if (k.fuller) { // the groove down the middle
      g.strokeStyle = FULLER; g.lineWidth = 1; g.beginPath();
      s.slice(2, 30).forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke();
    }
  }
  /** guard, grip and pommel, below the blade @param {CanvasRenderingContext2D} g @param {Weapon} k */
  function hilt(g, k) {
    var G = k.grip || 16, W = k.W || 8, fit = k.gold ? BRASS : DARK, guard = k.guard || "cross";
    g.strokeStyle = INK; g.lineWidth = 1.4;
    g.fillStyle = DARK; g.beginPath(); g.rect(-2.2, 0, 4.4, G); g.fill(); g.stroke(); // the grip
    g.strokeStyle = "#6a6f78"; g.lineWidth = 0.8; g.beginPath(); // the wrap
    for (var y = 3; y < G - 1; y += 3) { g.moveTo(-2, y); g.lineTo(2, y + 1.5); }
    g.stroke(); g.strokeStyle = INK; g.lineWidth = 1.4; g.fillStyle = fit;
    if (guard === "cross") { var c = Math.max(12, W + 8); g.beginPath(); g.rect(-c / 2, -2, c, 4); g.fill(); g.stroke(); }
    else if (guard === "small") { g.beginPath(); g.rect(-W / 2 - 2, -2, W + 4, 4); g.fill(); g.stroke(); }
    else if (guard === "disc") { g.beginPath(); g.ellipse(0, -0.5, W / 2 + 4, 2.5, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
    else if (guard === "bow") { // a small cross and a knuckle bow down to the pommel
      g.beginPath(); g.rect(-W / 2 - 3, -2, W + 6, 4); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(W / 2 + 2, 0); g.quadraticCurveTo(W / 2 + 8, G / 2, 2, G + 1); g.stroke();
    } else if (guard === "cup") { // a bowl over the hand, with a quillon
      g.beginPath(); g.moveTo(-9, -1); g.quadraticCurveTo(0, 9, 9, -1); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.rect(-12, -2.5, 24, 3); g.fill(); g.stroke();
    } else if (guard === "basket") { // a wire cage round the grip
      g.fillStyle = "rgba(201,162,39,0.25)"; g.beginPath(); g.ellipse(0, G / 2, 9, G / 2 + 3, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.lineWidth = 0.9; g.beginPath(); g.moveTo(-8, G / 2); g.lineTo(8, G / 2); g.moveTo(-6, 2); g.lineTo(6, G - 2); g.moveTo(6, 2); g.lineTo(-6, G - 2); g.stroke();
      g.lineWidth = 1.4; g.fillStyle = BRASS;
    }
    g.fillStyle = fit; g.beginPath(); g.arc(0, G + 2.5, 3, 0, Math.PI * 2); g.fill(); g.stroke(); // the pommel
  }
  /** an axe, hammer or polearm head on top of a haft of length L @param {CanvasRenderingContext2D} g @param {Weapon} k */
  function haft(g, k) {
    var L = k.L, top = -L * 0.8, h = k.head;
    g.strokeStyle = INK; g.lineWidth = 1.4; g.fillStyle = WOOD; g.lineJoin = "round";
    g.beginPath(); g.rect(-2.2, top - 6, 4.4, L * 0.8 + 6 + L * 0.2); g.fill(); g.stroke(); // the handle, bottom at +L*0.2
    g.fillStyle = STEEL;
    /** @param {number[][]} pts */
    function shape(pts) { g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], top + p[1]); else g.moveTo(p[0], top + p[1]); }); g.closePath(); g.fill(); g.stroke(); }
    if (h === "hatchet") shape([[-4, -4], [2, -5], [18, -12], [21, 0], [18, 10], [2, 4], [-4, 4]]);
    else if (h === "tomahawk") { shape([[-9, -2], [2, -3], [16, -9], [18, 0], [16, 8], [2, 3], [-9, 2]]); }
    else if (h === "francisca") shape([[-4, -3], [3, -4], [20, -16], [23, -4], [14, 10], [3, 4], [-4, 3]]);
    else if (h === "bearded") shape([[-4, -4], [3, -5], [22, -12], [24, 2], [20, 22], [12, 10], [3, 4], [-4, 4]]);
    else if (h === "double") shape([[-3, -4], [-20, -18], [-24, 0], [-20, 18], [-3, 4], [3, 4], [20, 18], [24, 0], [20, -18], [3, -4]]);
    else if (h === "dane") { shape([[-4, -4], [3, -6], [24, -22], [30, -2], [24, 20], [10, 8], [3, 4], [-4, 4]]); }
    else if (h === "hammer") {
      g.fillStyle = DARK; shape([[-3, -6], [3, -6], [3, -22], [0, -30], [-3, -22]]); // the top spike
      g.fillStyle = STEEL; shape([[-4, -6], [14, -8], [14, 8], [-4, 6], [-20, 1], [-20, -1]]); // hammer face and back spike
    } else if (h === "halberd") {
      shape([[-2, -6], [0, -34], [2, -6]]); // the top spike
      shape([[2, -6], [18, -14], [22, 0], [18, 14], [2, 6]]); // the axe blade
      shape([[-2, -3], [-14, -8], [-10, 0], [-2, 3]]); // the back hook
    } else if (h === "guandao") { // a big curved blade on the end of the pole
      g.save(); g.translate(0, top - 6); blade(g, { id: "", name: "", what: "", t: "sword", L: 46, W: 14, bend: [0, 0.7], belly: 0.5, wide: true }); g.restore();
      g.fillStyle = BRASS; g.beginPath(); g.rect(-5, top - 7, 10, 5); g.fill(); g.stroke(); // the collar
    }
  }
  /** one weapon at the origin, grip at 0 and pointing up (-y), at size s @param {CanvasRenderingContext2D} g @param {Weapon} k */
  function shapeOf(g, k) {
    if (k.t === "haft") haft(g, k);
    else { blade(g, k); hilt(g, k); }
  }
  // 15% bigger on the hiker, grip still at the shoulder (owner, Dec 18 2026: "Virtual peak weapons, 15% bigger")
  var BIG = 1.15;
  /** the worn weapon, if any, strapped across the back like the Shardblade (js/hikekit.js)
   * @param {CanvasRenderingContext2D} g @param {number[]} neck @param {string[]} gear */
  function back(g, neck, gear) {
    var k = LIST.filter(function (x) { return gear.indexOf(x.id) >= 0; })[0];
    if (!k) return;
    var low = k.t === "haft" ? k.L * 0.2 : (k.grip || 16) + 5; // the end of the grip stops at the hip (the Shardblade's hilt height)
    // leaned back over the shoulder, flipped along its length so the edge faces forward (owner, Dec 18 2026: "Make sure all of
    // the weapons are facing forward", then "still be leaned back ... the front of the weapon should be towards the front")
    g.save(); g.translate(neck[0] - 7, neck[1] + 8); g.rotate(-0.62); g.scale(BIG, BIG); if (k.t !== "haft") g.scale(-1, 1); g.translate(0, Math.min(0, 18 - low)); // axes and pole arms already had their bit forward
    shapeOf(g, k);
    g.restore();
  }
  return { LIST: LIST, back: back, shapeOf: shapeOf };
})();
