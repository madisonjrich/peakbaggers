// @ts-check
// BUSY BAR: a thin yellow bar that slides along the top of the screen while the app is sending something
// to the server (saving a trip, uploading a photo, picking an avatar, ...), so people can see that something is
// happening (owner, Dec 17 2026: "It just seems like nothing's happening").
// - Busy.start() returns a stop() function; the bar shows while at least one job is running.
// - Busy.wrap(promise) shows the bar until that promise settles, and hands the promise back.
// - The bar waits 150 ms before showing, so very quick jobs don't flash it.
// - It sits just under the phone's status bar (never in the blur area) and is not a button: taps go through it.
var Busy = (function () {
  "use strict";
  var running = 0, showTimer = 0;
  /** @type {HTMLElement | null} */ var bar = null;

  function el() {
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "busy-bar";
      bar.setAttribute("role", "progressbar");
      bar.setAttribute("aria-label", "Sending");
      bar.appendChild(document.createElement("span"));
      document.body.appendChild(bar);
    }
    return bar;
  }
  function update() {
    if (running > 0) {
      if (!showTimer && !(bar && bar.classList.contains("on"))) {
        showTimer = window.setTimeout(function () { showTimer = 0; if (running > 0) el().classList.add("on"); }, 150);
      }
    } else {
      if (showTimer) { clearTimeout(showTimer); showTimer = 0; }
      if (bar) bar.classList.remove("on");
    }
  }

  /** @returns {() => void} stop: call once when the job is done (extra calls do nothing) */
  function start() {
    running++; update();
    var stopped = false;
    return function () { if (stopped) return; stopped = true; running--; update(); };
  }

  /** @template T @param {Promise<T>} p @returns {Promise<T>} */
  function wrap(p) {
    var stop = start();
    p.then(stop, stop);
    return p;
  }

  return { start: start, wrap: wrap };
})();
