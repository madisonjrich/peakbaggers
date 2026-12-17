// @ts-check
// HIKING SIMULATOR: DEVELOPER MODE, one on/off button on the game screen, bottom left across from Customize (owner,
// Dec 17 2026: "just an on/off button, not a menu. It should unlock everything, put test buttons on the game screen
// (every peak power-up, weather, interactions), and get rid of the sorting. I'll do all of that outside of the app.").
// On = on this phone only: every accessory, pack, colour and Peak Power-up is open (the new ideas still marked as
// drafts in js/hikeitems.js too, so they can be tried), every Peak Power-up gets a button on the game screen, and rows
// of weather and interaction buttons sit under them (js/screens/hike.js testRows).
// Only the sheet's owner (Roster role "owner"; the server sends canDev) sees the button, or anyone in the demo.
// The order, unlocks, taglines and which new ideas are in the game are now set outside the app (the owner's unlock list
// page) and written into js/hikeitems.js. The private people settings (who signs the million dollar check, whose bike
// pedal is broken, who can't use sunglasses, bird and rock experts) still come from the sheet's SimConfig tab.
var HikeDev = (function () {
  "use strict";
  var KEY = "pb-dev-on";

  /** who sees the Developer mode button: the sheet's owner, or anyone in the demo */
  function allowed() { return Data.demo || !!Data.state.canDev; }
  /** is developer mode on (this phone)? */
  function on() {
    if (!allowed()) return false;
    try {
      var v = localStorage.getItem(KEY);
      // first time: on if either of the two old switches was on (Dec 16 2026 menu)
      if (v === null) return localStorage.getItem("pb-dev-unlock") === "1" || localStorage.getItem("pb-dev-tools") === "1";
      return v === "1";
    } catch (e) { return false; }
  }
  /** @param {boolean} v */
  function set(v) { try { localStorage.setItem(KEY, v ? "1" : "0"); } catch (e) { /* private mode */ } }

  /** the button itself @param {() => void} changed redraws the game */
  function button(changed) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "hike-dev-btn no-swipe";
    b.addEventListener("click", function () { set(!on()); paint(); changed(); });
    function paint() {
      var v = on();
      b.textContent = "Developer mode: " + (v ? "on" : "off");
      b.setAttribute("aria-pressed", String(v));
      b.classList.toggle("on", v);
    }
    paint();
    return b;
  }

  return { allowed: allowed, on: on, button: button, unlockAll: on, tools: on };
})();
