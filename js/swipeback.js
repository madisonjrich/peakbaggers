// SWIPE BACK (owner, Dec 9 2026: "use left swipe instead of back buttons"). On any screen that has a way back,
// put a finger on the left edge of the screen and swipe right, like going back in iPhone apps. On an open card the
// same swipe closes the card. The page follows the
// finger; let go past a third of the way (or with a quick flick) to go back, otherwise it slides home again.
// Home-screen web apps don't get this gesture from iOS, so the app does it itself. The Back button is still in the
// page for screen readers and keyboards, just not drawn.
(function () {
  "use strict";
  var EDGE = 44, start = null, moving = [], dx = 0;

  // With a card open, the swipe closes the card (owner, Dec 9 2026); otherwise it goes back a page.
  function openCard() { var v = document.querySelectorAll(".veil"); return v.length ? v[v.length - 1] : null; }
  function backBtn() { var c = openCard(); return c ? c.querySelector(".sheet .close") : document.querySelector(".top .back"); }
  function parts() {
    var c = openCard();
    return c ? [c.querySelector(".sheet")].filter(Boolean) : Array.prototype.slice.call(document.querySelectorAll("#app > .top, #app > main"));
  }
  function place(x, slow) {
    moving.forEach(function (el) { el.style.transition = slow ? "transform .2s ease-out" : "none"; el.style.transform = x ? "translateX(" + x + "px)" : ""; });
  }

  document.addEventListener("touchstart", function (e) {
    start = null;
    if (e.touches.length !== 1 || !backBtn()) return;
    var t = e.touches[0];
    if (t.clientX > EDGE) return;
    start = { x: t.clientX, y: t.clientY, time: Date.now(), sideways: null }; dx = 0; moving = parts();
  }, { passive: true });

  document.addEventListener("touchmove", function (e) {
    if (!start) return;
    var t = e.touches[0], mx = t.clientX - start.x, my = t.clientY - start.y;
    if (start.sideways === null && Math.abs(mx) + Math.abs(my) > 8) start.sideways = Math.abs(mx) > Math.abs(my);
    if (!start.sideways) { if (start.sideways === false) start = null; return; }
    if (e.cancelable) e.preventDefault(); // don't scroll the page while swiping back
    dx = Math.max(0, mx); place(dx);
  }, { passive: false });

  document.addEventListener("touchend", function () {
    if (!start) return;
    var fast = dx > 40 && dx / Math.max(1, Date.now() - start.time) > 0.5, far = dx > window.innerWidth / 3;
    var btn = backBtn();
    start = null;
    if ((fast || far) && btn) { place(window.innerWidth, true); setTimeout(function () { btn.click(); }, 180); }
    else place(0, true);
  });
  document.addEventListener("touchcancel", function () { if (start) { start = null; place(0, true); } });
})();
