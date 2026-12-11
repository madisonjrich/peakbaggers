// @ts-check
// SWIPE BACK (owner, Dec 9 2026: "use left swipe instead of back buttons"). On any screen that has a way back,
// swipe right from anywhere on the page, the way iOS 26's own apps do (Apple added a full-content back swipe,
// interactiveContentPopGestureRecognizer, alongside the older edge-only one). On an open card the same swipe
// closes the card. Sliders, text boxes and the map keep their own dragging. The page follows the
// finger; let go past a third of the way (or with a quick flick) to go back, otherwise it slides home again.
// Round 17 (owner, Dec 9 2026): cards have no x any more; swipe DOWN on a card (from its top, when it isn't scrolled)
// to close it, like iPhone sheets. The card follows the finger; past 120 px or a quick flick it closes.
// Home-screen web apps don't get this gesture from iOS, so the app does it itself. The Back button is still in the
// page for screen readers and keyboards, just not drawn.
(function () {
  "use strict";
  /** A touch in progress: where it began, and what it turned out to be (sideways = swipe back, down = close a card).
   * @typedef {{ x: number, y: number, time: number, sideways: boolean | null, down: boolean, top: boolean, card: boolean }} Touch */
  /** @type {Touch | null} */ var start = null;
  /** @type {HTMLElement[]} */ var moving = [];
  var dx = 0;

  // With a card open, the swipe closes the card (owner, Dec 9 2026); otherwise it goes back a page.
  function openCard() { var v = document.querySelectorAll(".veil"); return v.length ? v[v.length - 1] : null; }
  /** @returns {HTMLElement | null} */
  function backBtn() { var c = openCard(); return c ? c.querySelector(".sheet .close") : document.querySelector(".top .back"); }
  /** @returns {HTMLElement[]} */
  function parts() {
    var c = openCard();
    var sheet = c && /** @type {HTMLElement | null} */ (c.querySelector(".sheet"));
    return c ? (sheet ? [sheet] : []) : Array.prototype.slice.call(document.querySelectorAll("#app > .top, #app > main"));
  }
  /** @param {number} x @param {boolean} slow @param {boolean} down */
  function place(x, slow, down) {
    moving.forEach(function (el) { el.style.transition = slow ? "transform .2s ease-out" : "none";
      el.style.transform = x ? (down ? "translateY(" : "translateX(") + x + "px)" : ""; });
  }

  document.addEventListener("touchstart", function (e) {
    start = null;
    if (e.touches.length !== 1 || !backBtn()) return;
    var t = e.touches[0], el = /** @type {Element | null} */ (e.target);
    if (el && el.closest && el.closest("input, textarea, select, .leaflet-container, .no-swipe")) return;
    var card = openCard(), sheet = card && card.querySelector(".sheet");
    start = { x: t.clientX, y: t.clientY, time: Date.now(), sideways: null, down: false, top: !sheet || sheet.scrollTop <= 0, card: !!card };
    dx = 0; moving = parts();
  }, { passive: true });

  document.addEventListener("touchmove", function (e) {
    if (!start) return;
    var t = e.touches[0], mx = t.clientX - start.x, my = t.clientY - start.y;
    // Decide once, after 10 px: a rightward, mostly sideways move is a swipe back; anything else is a scroll or a tap.
    if (start.sideways === null && Math.abs(mx) + Math.abs(my) > 10) {
      start.sideways = mx > 0 && Math.abs(mx) > Math.abs(my) * 1.3;
      start.down = !start.sideways && start.card && start.top && my > 0 && Math.abs(my) > Math.abs(mx) * 1.3;
    }
    if (!start.sideways && !start.down) { if (start.sideways === false) start = null; return; }
    if (e.cancelable) e.preventDefault(); // don't scroll the page while swiping
    dx = Math.max(0, start.down ? my : mx); place(dx, false, start.down);
  }, { passive: false });

  document.addEventListener("touchend", function () {
    if (!start) return;
    var down = start.down, fast = dx > 40 && dx / Math.max(1, Date.now() - start.time) > 0.5, far = down ? dx > 120 : dx > window.innerWidth / 3;
    var btn = backBtn();
    start = null;
    if ((fast || far) && btn) { place(down ? window.innerHeight : window.innerWidth, true, down); setTimeout(function () { if (btn) btn.click(); }, 180); }
    else place(0, true, down);
  });
  document.addEventListener("touchcancel", function () { if (start) { var d = start.down; start = null; place(0, true, d); } });
})();
