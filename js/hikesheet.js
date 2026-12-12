// @ts-check
// HIKING SIMULATOR: "PICK YOUR HIKER" (owner, Dec 12 2026: "Make customize a 3/4 screen option with pull down at the
// top", "Change customize to pick your hiker", "the customize button moves to the bottom right of the game screen").
// A panel three quarters of the screen tall that slides up over the game or the hike list; pull it down by the bar at
// the top (or tap above it) to close. Backpack, pack colour, up to 3 accessories, up to 3 cheat codes (owner), the
// suggestion boxes, the demo switches (demo only) and developer mode (the owner, or demo; js/hikedev.js).
// Your choices are kept by js/hikegear.js; the explanation of each cheat code lives here, not in the game (owner).
var HikeSheet = (function () {
  "use strict";
  var h = U.h;
  /** done = called after it closes (to redraw); play = the demo shows, only when opened from a hike
   * @typedef {{ done?: () => void, play?: (kind: string) => void }} SheetOpts */

  /** @param {SheetOpts} [opts] */
  function open(opts) {
    var o = opts || {}, host = document.getElementById("app") || document.body;
    var body = h("div", { class: "hike-sheet-body" });
    var grab = h("div", { class: "hike-sheet-grab no-swipe" }, h("span", { class: "hike-sheet-bar", "aria-hidden": "true" }), h("h2", null, "Pick your hiker"),
      h("button", { type: "button", class: "hike-sheet-x", "aria-label": "Close", onclick: function () { close(); } }, App.icon("close")));
    var panel = h("div", { class: "hike-sheet" }, grab, body);
    var veil = h("div", { class: "hike-veil no-swipe", role: "dialog", "aria-modal": "true", "aria-label": "Pick your hiker" }, panel);
    veil.addEventListener("click", function (e) { if (e.target === veil) close(); });
    host.appendChild(veil);
    requestAnimationFrame(function () { veil.classList.add("in"); });
    var shut = false;
    function close() {
      if (shut) return; shut = true;
      veil.classList.remove("in"); panel.style.transform = "";
      setTimeout(function () { veil.remove(); if (o.done) o.done(); }, 220);
    }
    // Pull down to close: drag the top bar; let go more than 90 px down and it closes, else it springs back.
    var y0 = -1;
    grab.addEventListener("pointerdown", function (e) { if (/** @type {HTMLElement} */ (e.target).closest("button")) return; y0 = e.clientY; grab.setPointerCapture(e.pointerId); panel.style.transition = "none"; });
    grab.addEventListener("pointermove", function (e) { if (y0 >= 0) panel.style.transform = "translateY(" + Math.max(0, e.clientY - y0) + "px)"; });
    /** @param {PointerEvent} e */
    function release(e) { if (y0 < 0) return; var dy = e.clientY - y0; y0 = -1; panel.style.transition = ""; if (dy > 90) close(); else panel.style.transform = ""; }
    grab.addEventListener("pointerup", release); grab.addEventListener("pointercancel", release);
    var show = o.play;
    fill(body, { play: show ? function (kind) { close(); setTimeout(function () { if (show) show(kind); }, 260); } : undefined });
    return close;
  }

  // Everything inside; redrawn whenever something is picked.
  /** @param {HTMLElement} body @param {SheetOpts} o */
  function fill(body, o) {
    var top = body.scrollTop;
    U.clear(body);
    // redraws wait a moment, so a box losing focus as the old rows go can't start a second redraw mid-way
    var l = HikeGear.look(), col = HikeGear.packColour(l), redo = function () { setTimeout(function () { if (body.isConnected) fill(body, o); }, 0); };
    var full = h("p", { class: "gear-said", "aria-live": "polite" });
    // Backpacks: a compact grid of tiles, each with its picture (owner, Dec 12 2026: "Condense the backpack options").
    /** @type {HTMLCanvasElement[]} */ var pics = [];
    var packs = h("div", { class: "gear-tiles" }, HikeItems.PACKS.map(function (k) {
      var pic = /** @type {HTMLCanvasElement} */ (h("canvas", { class: "gear-tile-pic", "aria-hidden": "true" }));
      pic.dataset.pack = k.id; pics.push(pic);
      var ok = HikeGear.packOpen(k), on = l.pack === k.id;
      return h("button", { type: "button", class: "gear-tile" + (on ? " on" : ""), "aria-pressed": String(on), disabled: !ok, title: k.what,
        onclick: function () { HikeGear.setPack(k.id); redo(); } }, pic, h("b", null, k.name), ok ? null : h("small", null, n(k.need) + " steps"));
    }));
    requestAnimationFrame(function () { pics.forEach(function (c) { HikeHiker.packPreview(c, c.dataset.pack || "fanny", col); }); });
    var colours = h("div", { class: "gear-colours" }, HikeItems.COLOURS.map(function (k) {
      var b = h("button", { type: "button", class: "gear-colour" + (col === k.hex ? " on" : ""), "aria-pressed": String(col === k.hex), "aria-label": k.name,
        onclick: function () { HikeGear.setColour(k.hex); redo(); } });
      b.style.background = k.hex;
      return b;
    }));
    /** A row for an accessory or cheat code: its name, what unlocks it (owner: "Show how many virtual steps are needed
     * for each"), what it does. @param {Gear | Power} k @param {"gear" | "pick"} which */
    function row(k, which) {
      var ok = HikeGear.unlocked(k), picked = ok && l[which].indexOf(k.id) >= 0;
      return h("button", { type: "button", class: "gear-row" + (ok ? "" : " locked") + (picked ? " on" : ""), disabled: !ok, "aria-pressed": String(picked),
        onclick: function () {
          if (!HikeGear.toggle(which, k.id)) { full.textContent = "You can pick 3 at a time. Drop one first."; return; }
          redo();
        } },
        h("b", null, k.name, h("small", { class: "gear-at" }, (k.winter ? "Winter · " : "") + HikeGear.rule(k))), h("span", null, k.what),
        ok ? null : h("em", null, n(HikeGear.have(k)) + " so far"));
    }
    var gear = h("div", { class: "gear-list" }, HikeGear.gearList().map(function (k) { return row(k, "gear"); }));
    var codes = h("div", { class: "gear-list" }, HikeGear.powers().map(function (k) { return row(k, "pick"); }));
    body.append(
      h("h3", { class: "gear-title" }, "Backpack"), packs,
      h("h3", { class: "gear-title" }, "Pack colour"), colours,
      h("h3", { class: "gear-title" }, "Accessories", h("small", null, l.gear.length + " of 3")), gear, suggest("accessory", "Suggest an accessory"),
      h("h3", { class: "gear-title" }, "Cheat codes", h("small", null, l.pick.length + " of 3")), codes, suggest("cheat", "Suggest a cheat code"));
    body.insertBefore(full, body.firstChild);
    var d = demoBox(redo, o);
    if (d) body.append(d);
    if (Data.demo || Data.state.canDev) body.append(HikeDev.box(redo));
    body.scrollTop = top;
  }

  // A suggestion box (owner, Dec 12 2026): goes to the Suggestions tab on the owner's sheet. The text is the person's
  // own: sent as data, shown nowhere in the app.
  /** @param {"accessory" | "cheat"} kind @param {string} label */
  function suggest(kind, label) {
    var box = /** @type {HTMLInputElement} */ (h("input", { type: "text", class: "gear-suggest-in", maxlength: "500", "aria-label": label, placeholder: label }));
    var said = h("p", { class: "gear-said", "aria-live": "polite" });
    var send = h("button", { type: "button", class: "gear-go", onclick: function () {
      var text = box.value.trim();
      if (!text) { box.focus(); return; }
      Data.send("saveSuggestion", { suggestion: { id: U.newId(), kind: kind, text: text } });
      box.value = ""; said.textContent = "Sent. Thanks!";
    } }, "Send");
    return h("div", { class: "gear-suggest" }, h("div", { class: "gear-enter" }, box, send), said);
  }

  // DEMO only: unlock everything, see the locks with a pretend number of peaks, winter, any weather, animals
  // everywhere, and the shows (owner, Dec 12 2026: "a way to see all features in demo").
  /** @param {() => void} redo @param {SheetOpts} o */
  function demoBox(redo, o) {
    if (!Data.demo) return null;
    var K = HikeGear.keys;
    /** @param {boolean} checked @param {string} label @param {(v: boolean) => void} fn */
    function flip(checked, label, fn) {
      var cb = /** @type {HTMLInputElement} */ (h("input", { type: "checkbox" })); cb.checked = checked;
      cb.addEventListener("change", function () { fn(cb.checked); redo(); });
      return h("label", { class: "gear-flip" }, cb, " " + label);
    }
    var f = HikeGear.fake();
    var numIn = /** @type {HTMLInputElement} */ (h("input", { type: "number", class: "gear-fake", min: "0", max: "46", inputmode: "numeric", "aria-label": "Peaks logged, demo only",
      value: f === null ? "" : String(f), placeholder: String(HikeGear.logged()) }));
    numIn.addEventListener("change", function () { HikeGear.put(K.FAKE, numIn.value === "" ? null : numIn.value); redo(); });
    var wx = /** @type {HTMLSelectElement} */ (h("select", { class: "gear-select", "aria-label": "Weather, demo only" },
      HikeDemo.KINDS.map(function (k) { return h("option", { value: k[0] }, k[1]); })));
    wx.value = HikeDemo.wx();
    wx.addEventListener("change", function () { HikeDemo.setWx(wx.value); });
    var play = o.play;
    return h("div", { class: "gear-demo" }, h("p", { class: "gear-demo-h" }, "Demo only"),
      flip(localStorage.getItem(K.ALL) !== "0", "Unlock everything", function (v) { HikeGear.put(K.ALL, v ? "1" : "0"); }),
      flip(localStorage.getItem(K.COLD) === "1", "Winter", function (v) { HikeGear.put(K.COLD, v ? "1" : "0"); }),
      flip(HikeDemo.zoo(), "Animals everywhere", function (v) { HikeDemo.setZoo(v); }),
      h("label", { class: "gear-flip" }, "Weather ", wx),
      h("label", null, "Peaks logged ", numIn, " of 46 (when not all unlocked)"),
      play ? h("div", { class: "gear-shows" }, HikeDemo.SHOWS.map(function (s) {
        return h("button", { type: "button", class: "gear-off", onclick: function () { if (play) play(s[0]); } }, s[1]);
      })) : h("p", null, "Start a hike to play the summit party, the drive home, a passing hiker or a bear."));
  }
  /** @param {number} x */
  function n(x) { return Math.round(x).toLocaleString("en-US"); }

  return { open: open };
})();
