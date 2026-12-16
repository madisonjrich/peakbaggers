// @ts-check
// DOUBLE TAP TO ZOOM IN on the map (owner, Dec 16 2026). Leaflet has this built in, but on an iPhone it counts on
// the phone sending a "double click", which iPhones don't reliably do for a finger. So the map's own double-click
// zoom is turned off (js/screens/map.js) and this file watches for two quick taps on the same spot instead:
// two taps within 300 ms and 30 px of each other zoom in one step, centred on where you tapped.
// A mouse double click (laptop) still zooms in too. Taps on a peak, a trailhead, a button or a line are left alone,
// so they still open what they always opened.
var MapTap = (function () {
  "use strict";
  var GAP_MS = 300, NEAR_PX = 30, STILL_PX = 10;

  /** Things on the map that do something when tapped: a double tap there isn't a zoom. @param {EventTarget | null} el */
  function onSomething(el) {
    return el instanceof Element && !!el.closest(".leaflet-marker-icon, .leaflet-control, .leaflet-interactive, .leaflet-popup, button, a");
  }

  /** @param {any} map Leaflet map @param {HTMLElement} holder the map's box */
  function bind(map, holder) {
    var lastAt = 0, lastX = 0, lastY = 0, downX = 0, downY = 0, fingers = 0, zoomedAt = 0;
    /** @param {number} x @param {number} y */
    function zoomAt(x, y) {
      var box = holder.getBoundingClientRect();
      map.setZoomAround(L.point(x - box.left, y - box.top), map.getZoom() + 1);
      zoomedAt = Date.now();
    }
    holder.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      fingers++; downX = e.clientX; downY = e.clientY;
    });
    /** @type {("pointerup" | "pointercancel")[]} */ var ends = ["pointerup", "pointercancel"];
    ends.forEach(function (k) {
      holder.addEventListener(k, function (e) {
        if (e.pointerType === "mouse") return;
        var two = fingers > 1;
        fingers = Math.max(0, fingers - 1);
        // Not a tap: a pinch, a drag, a cancelled touch, or a tap on a peak or button.
        if (k === "pointercancel" || two || Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY) > STILL_PX || onSomething(e.target)) { lastAt = 0; return; }
        var now = Date.now();
        if (now - lastAt <= GAP_MS && Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY) <= NEAR_PX) {
          lastAt = 0; zoomAt(e.clientX, e.clientY);
        } else { lastAt = now; lastX = e.clientX; lastY = e.clientY; }
      });
    });
    // Mouse double click (and a phone that does send one): zoom, unless a double tap just did.
    holder.addEventListener("dblclick", function (e) {
      if (Date.now() - zoomedAt < 600 || onSomething(e.target)) return;
      zoomAt(e.clientX, e.clientY);
    });
  }

  return { bind: bind };
})();
