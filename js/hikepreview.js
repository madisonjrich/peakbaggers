// @ts-check
// HIKING SIMULATOR: LITTLE PICTURES OF THE ACCESSORIES for the Accessories list (owner, Dec 17 2026: "Accessory
// section: look like the backpack section with little previews, but only for the items that are unlocked").
// Each picture is the stick hiker drawn twice off screen, once with the item and once without; the picture is cropped
// to where they differ (the item itself), with a little of the hiker around it, so a hat shows the head and a hat,
// and a big sword shows the whole sword. Friends (Loki, the llama...) walk behind as they do on the trail.
var HikePreview = (function () {
  "use strict";
  var SIZE = 420, FOOT = 330, PAD = 10; // the off-screen canvas, where the boots stand, the margin round the item (px)
  /** @type {Object<string, HTMLCanvasElement>} */ var made = {}; // drawn once per item, then reused

  /** the hiker, wearing only gear, standing on a flat trail @param {string[]} gear */
  function draw(gear) {
    var c = document.createElement("canvas"); c.width = SIZE; c.height = SIZE;
    var g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
    /** @param {number} ft @returns {[number, number]} */
    function xy(ft) { return [SIZE / 2 + (ft - 1000) * 1.6, FOOT]; }
    g.save(); g.lineCap = "round"; g.lineJoin = "round";
    HikeFun.follow(g, xy, 1000, gear, 1); HikeNew.follow(g, xy, 1000, gear);
    g.translate(SIZE / 2, FOOT);
    HikeHiker.hiker(g, 0, 1, false, { head: null, pack: "day", colour: "#ffffff", gear: gear, name: "You", from: "" });
    g.restore();
    return c;
  }
  /** where two drawings differ: [x0, y0, x1, y1], or null @param {HTMLCanvasElement} a @param {HTMLCanvasElement} b */
  function diff(a, b) {
    var A = /** @type {CanvasRenderingContext2D} */ (a.getContext("2d")).getImageData(0, 0, SIZE, SIZE).data;
    var B = /** @type {CanvasRenderingContext2D} */ (b.getContext("2d")).getImageData(0, 0, SIZE, SIZE).data;
    var x0 = SIZE, y0 = SIZE, x1 = -1, y1 = -1;
    for (var y = 0; y < SIZE; y += 2) for (var x = 0; x < SIZE; x += 2) {
      var i = (y * SIZE + x) * 4;
      if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) + Math.abs(A[i + 3] - B[i + 3]) > 40) {
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    return x1 < 0 ? null : [x0, y0, x1, y1];
  }
  /** the item's picture, cropped, drawn into a tile's canvas @param {HTMLCanvasElement} c @param {string} id @param {number} [tries] */
  function show(c, id, tries) {
    var pic = made[id], box;
    if (!pic) {
      pic = draw([id]);
      var d = diff(pic, draw([]));
      // nothing drawn yet: a picture (the beaver, the shark) may still be loading, so try again a few times
      if (!d && (tries || 0) < 6) setTimeout(function () { if (c.isConnected) show(c, id, (tries || 0) + 1); }, 300);
      else made[id] = pic;
      pic.dataset.box = JSON.stringify(d || [SIZE / 2 - 40, FOOT - 90, SIZE / 2 + 40, FOOT]);
    }
    box = /** @type {number[]} */ (JSON.parse(pic.dataset.box || "[]"));
    var s = HikeDraw.fit(c), g = s.g;
    var w = Math.max(48, box[2] - box[0] + PAD * 2), h = Math.max(48, box[3] - box[1] + PAD * 2), cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
    var k = Math.min(s.w / w, s.h / h);
    g.clearRect(0, 0, s.w, s.h);
    g.drawImage(pic, cx - s.w / k / 2, cy - s.h / k / 2, s.w / k, s.h / k, 0, 0, s.w, s.h);
  }
  return { show: show };
})();
