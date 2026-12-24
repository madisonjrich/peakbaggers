// @ts-check
// TRACKER: records a hike from GPS and keeps it on this phone. One hike at a time.
// - In the iPhone app the phone's own recorder (ios-app/, HikeRecorder.swift) does the recording, so it carries on with
//   the screen locked. This file just reads what it saved.
// - On the web page the page itself records. iPhones stop that when the screen locks, so the screen is kept on.
// - Every point is saved the moment it arrives. If the app closes or crashes, the hike is still there and picks up again.
// - Points stay on the phone. Nothing here sends them anywhere: they show where people were, so they never go in the
//   public repo or the shared sheet.
var Tracker = (function () {
  "use strict";
  var DB = "pb-tracks";
  /** @type {TrackHike | null} */ var hike = null;
  /** @type {(TrackPoint | null)[]} */ var points = [];
  var sum = TrackMath.begin(), problem = "";
  /** @type {(() => void)[]} */ var listeners = [];
  /** @type {Promise<IDBDatabase> | null} */ var opened = null;

  function changed() { listeners.slice().forEach(function (f) { f(); }); }
  /** Calls f after every change. Returns a function that stops it. @param {() => void} f */
  function onChange(f) { listeners.push(f); return function () { listeners = listeners.filter(function (x) { return x !== f; }); }; }

  // ---------- Saving on the phone (IndexedDB, the browser's own database) ----------
  function db() {
    return opened = opened || new Promise(function (yes, no) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("hikes", { keyPath: "id" }); r.result.createObjectStore("points", { keyPath: ["hike", "n"] }); };
      r.onsuccess = function () { yes(r.result); };
      r.onerror = function () { opened = null; no(r.error); };
    });
  }
  /** Runs one job on the database and waits until it is safely written. @template T
   * @param {IDBTransactionMode} mode @param {(hikes: IDBObjectStore, pts: IDBObjectStore) => IDBRequest<T>} job @returns {Promise<T>} */
  function run(mode, job) {
    return db().then(function (d) {
      return new Promise(function (yes, no) {
        var t = d.transaction(["hikes", "points"], mode), r = job(t.objectStore("hikes"), t.objectStore("points"));
        t.oncomplete = function () { yes(r.result); };
        t.onerror = t.onabort = function () { no(t.error); };
      });
    });
  }
  /** @param {Id} id */
  function range(id) { return IDBKeyRange.bound([id, 0], [id, Infinity]); }
  /** @returns {Promise<void>} */
  function saveHike() { var h = hike; return h ? run("readwrite", function (hs) { return hs.put(h); }).then(function () {}) : Promise.resolve(); }
  /** @param {(TrackPoint | null)[]} pts @param {number} from */
  function savePoints(pts, from) {
    var h = hike;
    if (!h || !pts.length) return;
    var id = h.id;
    run("readwrite", function (_, ps) { var r = ps.put({ hike: id, n: from, p: pts }); return r; })
      .catch(function () { problem = "This phone is out of space. The hike isn't being saved."; changed(); });
  }
  /** @param {Id} id @returns {Promise<(TrackPoint | null)[]>} */
  function pointsOf(id) {
    return run("readonly", function (_, ps) { return ps.getAll(range(id)); }).then(function (rows) {
      /** @type {(TrackPoint | null)[]} */ var out = [];
      rows.forEach(function (r) { out = out.concat(r.p); });
      return out;
    });
  }
  /** Finished hikes on this phone, newest first. @returns {Promise<TrackHike[]>} */
  function list() {
    return run("readonly", function (hs) { return hs.getAll(); }).then(function (all) {
      return all.filter(function (h) { return h.state === "done" && h.me === Data.state.me; }).sort(function (a, b) { return b.start - a.start; });
    });
  }
  /** @param {Id} id */
  function remove(id) { return run("readwrite", function (hs, ps) { ps.delete(range(id)); return hs.delete(id); }); }

  // ---------- Points coming in ----------
  /** @param {(TrackPoint | null)[]} pts */
  function take(pts) {
    if (!hike || !pts.length) return;
    problem = "";
    savePoints(pts, points.length);
    pts.forEach(function (p) { points.push(p); if (p) TrackMath.add(sum, p, PEAKS); else TrackMath.breakLine(sum); });
    changed();
  }
  /** @param {string} why */
  function trouble(why) { problem = why; changed(); }
  /** @type {TrackSource | null} */ var src = null;
  function source() { return src = src || (TrackSources.native() || TrackSources.web()); }

  // ---------- What the Record screen calls ----------
  function start() {
    if (hike) return Promise.resolve();
    hike = { id: U.newId(), me: Data.state.me, start: Date.now(), end: 0, state: "on" };
    points = []; sum = TrackMath.begin(); problem = "";
    changed();
    var id = hike.id;
    return saveHike().then(function () { return source().start(id, take, trouble); }).catch(function (e) { hike = null; changed(); throw e; });
  }
  function pause() {
    if (!hike || hike.state !== "on") return Promise.resolve();
    hike.state = "paused";
    if (!source().native) take([null]); // the iPhone recorder writes its own pause mark
    changed();
    return Promise.all([source().pause(), saveHike()]);
  }
  function resume() {
    if (!hike || hike.state === "done") return Promise.resolve();
    hike.state = "on"; changed();
    return Promise.all([source().start(hike.id, take, trouble), saveHike()]);
  }
  /** Ends the hike. keep = false throws it away. @param {boolean} keep @returns {Promise<TrackHike | null>} */
  function finish(keep) {
    var h = hike;
    if (!h) return Promise.resolve(null);
    var done = h;
    return source().stop().then(function () { // the recorder hands over its last points before it stops
      return keep ? source().battery(done.id).catch(function () { return []; }) : []; // only a measurement, never stops a save
    }).then(function (lines) {
      var use = TrackMath.battery(lines);
      if (use) done.battery = use;
      done.state = "done"; done.end = Date.now();
      return keep ? saveHike() : remove(done.id);
    }).then(function () { hike = null; points = []; sum = TrackMath.begin(); changed(); return keep ? done : null; });
  }
  /** After the app was closed or crashed: is a hike still going? Picks it up again. */
  function wake() {
    return run("readonly", function (hs) { return hs.getAll(); }).then(function (all) {
      var h = all.filter(function (x) { return x.state !== "done"; })[0];
      if (!h || hike) return;
      return pointsOf(h.id).then(function (pts) {
        hike = h; points = pts; sum = TrackMath.sum(pts, PEAKS); changed();
        if (h.state !== "on") return;
        if (!source().native) take([null]); // nothing was recorded while the page was closed: leave a gap, don't draw a straight line
        return source().start(h.id, take, trouble);
      });
    }).catch(function () { /* no database (private window): recording can't start there either */ });
  }

  return { start: start, pause: pause, resume: resume, finish: finish, wake: wake, list: list, remove: remove, pointsOf: pointsOf, onChange: onChange,
    get hike() { return hike; }, get sum() { return sum; }, get problem() { return problem; }, get count() { return points.length; },
    /** true in the iPhone app: records with the screen locked */ get locked() { return source().native; } };
})();
