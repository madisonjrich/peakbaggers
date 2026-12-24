// @ts-check
// TRACK SOURCES: the two places GPS points can come from (js/tracker.js uses one of them).
// native() = the iPhone app's recorder, null on the web page. web() = the page's own GPS, which needs the screen on.
var TrackSources = (function () {
  "use strict";

  /** @returns {TrackSource | null} */
  function native() {
    var cap = window.Capacitor, plug = cap && cap.isNativePlatform() ? cap.Plugins.HikeRecorder : null;
    if (!plug) return null;
    var rec = plug, id = "", next = 0, listening = false;
    /** @type {(pts: (TrackPoint | null)[]) => void} */ var give = function () {};
    /** @type {(why: string) => void} */ var fail = function () {};
    /** One read at a time, so no point is handed over twice. @type {Promise<void>} */ var reading = Promise.resolve();
    function read() {
      return reading = reading.then(function () { return rec.read({ id: id, from: next }); }).then(function (r) {
        next = r.next;
        give(r.points.map(function (p) { return p.length ? /** @type {TrackPoint} */ (p) : null; }));
      }).catch(function () { fail("Can't read the recording. It's still running."); });
    }
    function listen() {
      if (listening) return;
      listening = true;
      rec.addListener("points", function () { if (!document.hidden) read(); }); // screen off: leave the page asleep, saves battery
      rec.addListener("problem", function (e) { fail(e.why || "GPS stopped."); });
      document.addEventListener("visibilitychange", function () { if (!document.hidden && id) read(); });
    }
    return {
      native: true,
      start: function (hikeId, onPoints, onError) {
        give = onPoints; fail = onError;
        if (hikeId !== id) { id = hikeId; next = Tracker.count; } // after a restart, only the points this page doesn't have yet
        listen();
        return rec.start({ id: id }).then(read);
      },
      pause: function () { return rec.pause().then(read); },
      stop: function () { return rec.stop().then(read).then(function () { id = ""; next = 0; }); },
      battery: function (hikeId) { return rec.battery({ id: hikeId }).then(function (r) { return r.lines; }); }
    };
  }

  /** @returns {TrackSource} */
  function web() {
    /** @type {number | null} */ var watch = null;
    /** @type {{ release(): Promise<void> } | null} */ var lock = null;
    /** Keeps the screen on, where the browser can. The phone drops it whenever the page is hidden, so ask again. */
    function stayOn() {
      if (watch === null || document.hidden || !("wakeLock" in navigator)) return;
      navigator.wakeLock.request("screen").then(function (l) { lock = l; }, function () { /* low battery: the phone says no */ });
    }
    document.addEventListener("visibilitychange", stayOn);
    function off() {
      if (watch !== null) navigator.geolocation.clearWatch(watch);
      watch = null;
      if (lock) lock.release();
      lock = null;
      return Promise.resolve();
    }
    return {
      native: false,
      start: function (_, onPoints, onError) {
        if (!navigator.geolocation) return Promise.reject(new Error("This phone has no GPS the app can use."));
        off();
        watch = navigator.geolocation.watchPosition(function (g) {
          var c = g.coords;
          onPoints([[g.timestamp, c.latitude, c.longitude, c.altitude, c.accuracy, c.altitudeAccuracy]]);
        }, function (e) {
          onError(e.code === 1 ? "Location is turned off for Peak Baggers. Turn it on in your phone's Settings." : "Looking for GPS");
        }, { enableHighAccuracy: true, maximumAge: 0, timeout: 60000 });
        stayOn();
        return Promise.resolve();
      },
      pause: off, stop: off,
      battery: function () { return Promise.resolve([]); } // web pages on iPhones can't see the battery
    };
  }
  return { native: native, web: web };
})();
