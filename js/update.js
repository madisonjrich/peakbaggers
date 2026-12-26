// @ts-check
// VERSION AND UPDATES. The number is the one after "pb-v" in sw.js: raise both together (tests/test-site-test.js checks they match).
// It shows in small print at the bottom of the Crew page, and on the test site's yellow tag too (owner, Dec 26 2026).
// It is the number of the code that is running, so an old copy still open on a phone shows its old number.
//
// The app opens from the copy on the phone, so a new version used to show only the second time it was opened. Now the app looks for
// one when it opens and when you come back to it, and starts over with it: right away if you only just got here, otherwise at the next
// change of screen. Never while a panel is open, while you type, or on a screen where you fill something in or play.
var PB_VERSION = 293;
var Update = (function () {
  "use strict";
  var SAFE = ["crew", "person", "trips", "planned", "tripdoc", "scoops", "map"], JUST = 12000;
  var ready = false, came = Date.now();
  function safe() {
    var name = (location.hash.replace(/^#/, "") || "crew").split("/")[0], a = document.activeElement;
    return SAFE.indexOf(name) >= 0 && !document.querySelector(".veil, .sight") && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  }
  function swap() { if (ready && !document.hidden && safe()) { ready = false; location.reload(); } }
  function start() {
    var sw = navigator.serviceWorker, had = !!sw.controller; // no copy in charge yet = the very first visit, nothing to swap
    sw.addEventListener("controllerchange", function () { if (!had) { had = true; return; } ready = true; if (Date.now() - came < JUST) swap(); });
    window.addEventListener("hashchange", function () { setTimeout(swap, 0); });
    sw.register("sw.js").then(function (reg) {
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) return;
        came = Date.now(); if (ready) return swap();
        reg.update().catch(function () { /* no signal: keep what we have */ });
      });
    }, function (e) { console.warn(e); });
  }
  return { start: start };
})();
