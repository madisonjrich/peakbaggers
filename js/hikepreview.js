// @ts-check
// HIKING SIMULATOR: LITTLE PICTURES OF THE ACCESSORIES for the Accessories list (owner, Dec 17 2026: "Accessory
// section: look like the backpack section with little previews, but only for the items that are unlocked").
// Just the item, not the hiker wearing it (owner, Dec 17 2026: "The previews should show just the item, not the item
// being worn"). The stick hiker is drawn twice off screen, once with the item and once without, and only the pixels
// that differ are kept (the item itself), cropped to fit. The stick figure's own lines are drawn in invisible ink
// (HikeHiker.ink) and the backpack is see-through, so nothing of the hiker shows or cuts across the item.
// Weapons are drawn on their own, at the spot they hang on the back (js/hikekit.js blade, js/hikeweapons.js back).
var HikePreview = (function () {
  "use strict";
  var SIZE = 420, FOOT = 330, PAD = 6; // the off-screen canvas, where the boots stand, the margin round the item (px)
  /** @type {Object<string, HTMLCanvasElement>} */ var made = {}; // drawn once per item, then reused

  var GHOST = "rgba(0,0,0,0)"; // the hiker's own lines in the previews: invisible, so nothing of the stick figure shows or covers the item
  /** the hiker, wearing only gear, standing on a flat trail, in GHOST ink @param {string[]} gear */
  function draw(gear) {
    var c = document.createElement("canvas"); c.width = SIZE; c.height = SIZE;
    var g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
    /** @param {number} ft @returns {[number, number]} */
    function xy(ft) { return [SIZE / 2 + (ft - 1000) * 1.6, FOOT]; }
    g.save(); g.lineCap = "round"; g.lineJoin = "round";
    HikeFun.follow(g, xy, 1000, gear, 1); HikeNew.follow(g, xy, 1000, gear); HikeIdeas2.follow(g, xy, 1000, gear, 1);
    g.translate(SIZE / 2, FOOT);
    var was = HikeHiker.ink(GHOST);
    try { HikeHiker.hiker(g, 0, 1, false, { head: null, pack: "day", colour: GHOST, gear: gear, name: "You", from: "" }); }
    finally { HikeHiker.ink(was); }
    g.restore();
    return c;
  }
  /** a weapon on its own, where it sits on the hiker's back, or null for anything else @param {string} id */
  function weapon(id) {
    var w = id === "blade" || HikeWeapons.LIST.some(function (k) { return k.id === id; });
    if (!w) return null;
    var c = document.createElement("canvas"); c.width = SIZE; c.height = SIZE;
    var g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
    g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.translate(SIZE / 2, FOOT);
    if (id === "blade") HikeKit.blade(g, [0, -46]); else HikeWeapons.back(g, [0, -46], [id]); // the hiker's neck (js/hikehiker.js)
    g.restore();
    return c;
  }
  /** Keep only what the item added: clear every pixel of a that matches b (the backpack). @param {HTMLCanvasElement} a @param {HTMLCanvasElement} b */
  function only(a, b) {
    var ga = /** @type {CanvasRenderingContext2D} */ (a.getContext("2d")), ia = ga.getImageData(0, 0, SIZE, SIZE), A = ia.data;
    var B = /** @type {CanvasRenderingContext2D} */ (b.getContext("2d")).getImageData(0, 0, SIZE, SIZE).data;
    for (var i = 0; i < A.length; i += 4)
      if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) + Math.abs(A[i + 3] - B[i + 3]) <= 40) A[i + 3] = 0;
    ga.putImageData(ia, 0, 0);
  }
  /** the box round what's drawn: [x0, y0, x1, y1], or null @param {HTMLCanvasElement} a */
  function bounds(a) {
    var A = /** @type {CanvasRenderingContext2D} */ (a.getContext("2d")).getImageData(0, 0, SIZE, SIZE).data;
    var x0 = SIZE, y0 = SIZE, x1 = -1, y1 = -1;
    for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) {
      if (A[(y * SIZE + x) * 4 + 3] > 30) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    return x1 < 0 ? null : [x0, y0, x1, y1];
  }
  /** the item's picture, cropped, drawn into a tile's canvas @param {HTMLCanvasElement} c @param {string} id @param {number} [tries] */
  function show(c, id, tries) {
    var pic = made[id], box;
    if (!pic) {
      pic = weapon(id) || draw([id]);
      if (!weapon(id)) only(pic, draw([]));
      var d = bounds(pic);
      // nothing drawn yet: a picture (the beaver, the shark) may still be loading, so try again a few times
      if (!d && (tries || 0) < 6) setTimeout(function () { if (c.isConnected) show(c, id, (tries || 0) + 1); }, 300);
      else made[id] = pic;
      pic.dataset.box = JSON.stringify(d || [SIZE / 2 - 40, FOOT - 90, SIZE / 2 + 40, FOOT]);
    }
    box = /** @type {number[]} */ (JSON.parse(pic.dataset.box || "[]"));
    var s = HikeDraw.fit(c), g = s.g;
    var w = Math.max(24, box[2] - box[0] + PAD * 2), h = Math.max(24, box[3] - box[1] + PAD * 2), cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
    var k = Math.min(s.w / w, s.h / h);
    g.clearRect(0, 0, s.w, s.h);
    g.drawImage(pic, cx - s.w / k / 2, cy - s.h / k / 2, s.w / k, s.h / k, 0, 0, s.w, s.h);
  }
  return { show: show };
})();
