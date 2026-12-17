// @ts-check
// HIKING SIMULATOR: A LIGHT TAP YOU FEEL (owner, Dec 17 2026: "Is there a way to add haptic feedback?", then "Yeah,
// let's test adding a light tap"). iPhone browsers (Chrome too, it runs on Safari's engine) have no vibration API,
// so this uses the known unofficial trick: flipping a hidden iOS switch (<input type="checkbox" switch>) gives the
// phone's own light "tick" (Safari 17.4+, only from a real tap, only with System Haptics on). Apple could stop it in
// any update. Android has navigator.vibrate. Anywhere else nothing happens.
var HikeHaptic = (function () {
  "use strict";
  /** @type {HTMLLabelElement | null} */ var label = null;
  function make() {
    var box = document.createElement("input");
    box.type = "checkbox"; box.setAttribute("switch", ""); box.id = "hike-haptic"; box.tabIndex = -1; box.setAttribute("aria-hidden", "true");
    var l = document.createElement("label");
    l.htmlFor = box.id; l.setAttribute("aria-hidden", "true");
    l.style.cssText = box.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;";
    document.body.append(box, l);
    return l;
  }
  /** one light tap (call it from inside a tap handler) */
  function tap() {
    try {
      if (typeof navigator.vibrate === "function") { navigator.vibrate(8); return; }
      if (!label || !label.isConnected) label = make();
      label.click();
    } catch (e) { /* no haptics here */ }
  }
  return { tap: tap };
})();
