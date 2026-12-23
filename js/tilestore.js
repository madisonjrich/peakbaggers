// @ts-check
// TILE STORE: keeps map squares ("tiles") on the phone so the map works with no signal.
// Only the USGS topo map (public domain, so keeping copies is allowed). Squares are saved per hike group, from far out
// down to the map's sharpest level, for the box around its trailhead and peaks.
var TileStore = (function () {
  "use strict";
  var DB = "pb-tiles", URL_BASE = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/";
  var FROM = 10, TO = 16, PAD_KM = 1.5, AT_ONCE = 4;
  /** @type {Promise<IDBDatabase> | null} */ var opened = null;

  function db() {
    return opened = opened || new Promise(function (yes, no) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("tiles"); r.result.createObjectStore("areas"); };
      r.onsuccess = function () { yes(r.result); };
      r.onerror = function () { opened = null; no(r.error); };
    });
  }
  /** @template T @param {"tiles" | "areas"} store @param {IDBTransactionMode} mode @param {(s: IDBObjectStore) => IDBRequest<T>} job @returns {Promise<T>} */
  function run(store, mode, job) {
    return db().then(function (d) {
      return new Promise(function (yes, no) {
        var t = d.transaction(store, mode), r = job(t.objectStore(store));
        t.oncomplete = function () { yes(r.result); };
        t.onerror = t.onabort = function () { no(t.error || new Error("This phone is out of space.")); };
      });
    });
  }

  /** The map square a spot falls in. @param {number} lat @param {number} lon @param {number} z @returns {[number, number]} */
  function square(lat, lon, z) {
    var n = Math.pow(2, z), r = lat * Math.PI / 180;
    return [Math.floor((lon + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)];
  }
  /** Every square for a hike group, as "z/row/column" (the order in the USGS address). @param {string} groupId @returns {string[]} */
  function squares(groupId) {
    var g = GROUPS.filter(function (x) { return x.id === groupId; })[0], start = GROUP_MILES[groupId] && GROUP_MILES[groupId][3];
    /** @type {{ lat: number, lon: number }[]} */
    var spots = g.peaks.map(U.peak).concat(/** @type {any} */ (TRAILHEAD_POINTS.filter(function (t) { return t.name === start; })));
    var las = spots.map(function (p) { return p.lat; }), los = spots.map(function (p) { return p.lon; });
    var pad = PAD_KM / 111.2, n = Math.max.apply(null, las) + pad, s = Math.min.apply(null, las) - pad, k = Math.cos(n * Math.PI / 180);
    var e = Math.max.apply(null, los) + pad / k, w = Math.min.apply(null, los) - pad / k;
    /** @type {string[]} */ var out = [];
    for (var z = FROM; z <= TO; z++) {
      var a = square(n, w, z), b = square(s, e, z);
      for (var x = a[0]; x <= b[0]; x++) for (var y = a[1]; y <= b[1]; y++) out.push(z + "/" + y + "/" + x);
    }
    return out;
  }

  /** Saves a group's map. onStep(share done, 0 to 1). Squares already on the phone aren't downloaded again.
   * @param {string} groupId @param {(share: number) => void} onStep @returns {Promise<void>} */
  function save(groupId, onStep) {
    var todo = squares(groupId), all = todo.length, done = 0, i = 0;
    /** @returns {Promise<void>} */
    function worker() {
      if (i >= all) return Promise.resolve();
      var k = todo[i++];
      return run("tiles", "readonly", function (s) { return s.getKey(k); }).then(function (had) {
        if (had !== undefined) return;
        return fetch(URL_BASE + k).then(function (r) {
          if (!r.ok) throw new Error("The map server didn't answer.");
          return r.arrayBuffer();
        }).then(function (b) { return run("tiles", "readwrite", function (s) { return s.put(b, k); }); }).then(function () {});
      }).then(function () { onStep(++done / all); return worker(); });
    }
    /** @type {Promise<void>[]} */ var ws = [];
    for (var n = 0; n < AT_ONCE; n++) ws.push(worker());
    return Promise.all(ws).then(function () { return run("areas", "readwrite", function (s) { return s.put({ at: Date.now() }, groupId); }); }).then(function () {});
  }
  /** Ids of the hike groups whose whole map is on this phone. @returns {Promise<string[]>} */
  function saved() { return run("areas", "readonly", function (s) { return s.getAllKeys(); }).then(function (k) { return k.map(String); }); }

  /** The topo map, from the phone's copy first and the internet second. */
  function layer() {
    var Kept = L.GridLayer.extend({
      /** @param {{ x: number, y: number, z: number }} c @param {(e: Error | null, el: HTMLElement) => void} done */
      createTile: function (c, done) {
        var img = document.createElement("img"), k = c.z + "/" + c.y + "/" + c.x, blob = "";
        img.alt = "";
        img.onload = function () { if (blob) URL.revokeObjectURL(blob); done(null, img); };
        img.onerror = function () { done(new Error("no tile"), img); };
        run("tiles", "readonly", function (s) { return s.get(k); }).catch(function () { return null; }).then(function (b) {
          img.src = b ? (blob = URL.createObjectURL(new Blob([b], { type: "image/jpeg" }))) : URL_BASE + k;
        });
        return img;
      }
    });
    return new Kept({ maxNativeZoom: TO, maxZoom: 17, attribution: "USGS" });
  }
  return { save: save, saved: saved, squares: squares, layer: layer };
})();
