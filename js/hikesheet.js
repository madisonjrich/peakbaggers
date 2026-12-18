// @ts-check
// HIKING SIMULATOR: "CUSTOMIZE" (renamed from "Pick your hiker", owner Dec 12 2026 round 7; owner, Dec 12 2026: "Make customize a 3/4 screen option with pull down at the
// top", "Change customize to pick your hiker", "the customize button moves to the bottom right of the game screen").
// A panel three quarters of the screen tall that slides up over the game or the hike list; pull it down by the bar at
// the top (or tap above it) to close. Backpack, pack colour, up to 3 accessories, up to 3 Peak Power-ups (owner), the
// suggestion boxes and the demo switches (demo only). Developer mode is its own on/off button on the game (js/hikedev.js).
// Your choices are kept by js/hikegear.js; the explanation of each Peak Power-up lives here, not in the game (owner).
var HikeSheet = (function () {
  "use strict";
  var h = U.h;
  /** done = called after it closes (to redraw); play = the demo shows, only when opened from a hike.
   * Customize's submenus (owner, Dec 16 2026: "Add submenus within the Customize option for accessories and peak
   * power-ups"): sub = "" (the main page), "gear" (Accessories), "powers" (Peak Power-ups) or "prizes" (Virtual Peak Prizes).
   * @typedef {{ done?: () => void, play?: (kind: string) => void, sub?: string }} SheetOpts */

  /** @param {SheetOpts} [opts] */
  function open(opts) {
    var o = opts || {}, host = document.getElementById("app") || document.body;
    var body = h("div", { class: "hike-sheet-body" });
    var grab = h("div", { class: "hike-sheet-grab no-swipe" }, h("span", { class: "hike-sheet-bar", "aria-hidden": "true" }), h("h2", null, "Customize"),
      h("button", { type: "button", class: "hike-sheet-x", "aria-label": "Close", onclick: function () { close(); } }, App.icon("close")));
    var panel = h("div", { class: "hike-sheet" }, grab, body);
    var veil = h("div", { class: "hike-veil no-swipe", role: "dialog", "aria-modal": "true", "aria-label": "Customize" }, panel);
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
    fill(body, { sub: "", play: show ? function (kind) { close(); setTimeout(function () { if (show) show(kind); }, 260); } : undefined });
    return close;
  }

  // Everything inside; redrawn whenever something is picked.
  /** @param {HTMLElement} body @param {SheetOpts} o */
  function fill(body, o) {
    var top = body.scrollTop;
    U.clear(body);
    // the main page (the two buttons) is only as tall as it needs, tucked at the bottom; a submenu opens it to 3/4
    // (owner, Dec 17 2026: "Keep the two customize options small until one is selected. Keep the screen tucked at the bottom")
    if (body.parentElement) body.parentElement.classList.toggle("short", !o.sub);
    // redraws wait a moment, so a box losing focus as the old rows go can't start a second redraw mid-way
    var l = HikeGear.look(), col = HikeGear.packColour(l), redo = function () { setTimeout(function () { if (body.isConnected) fill(body, o); }, 0); };
    var full = h("p", { class: "gear-said", "aria-live": "polite" });
    // Backpacks: compact tiles with pictures, only the ones unlocked (owner, Dec 12 2026: "Don't show the pack until
    // it is unlocked"); each shown in its own colour.
    /** @type {HTMLCanvasElement[]} */ var pics = [];
    var packs = h("div", { class: "gear-tiles" }, HikeItems.PACKS.filter(HikeGear.packOpen).map(function (k) {
      var pic = /** @type {HTMLCanvasElement} */ (h("canvas", { class: "gear-tile-pic", "aria-hidden": "true" }));
      pic.dataset.pack = k.id; pics.push(pic);
      var on = l.pack === k.id;
      return h("button", { type: "button", class: "gear-tile" + (on ? " on" : ""), "aria-pressed": String(on), title: k.what,
        onclick: function () { HikeGear.setPack(k.id); redo(); } }, pic, h("b", null, HikeLines.name(k.id) || k.name)); // a name from the private sheet, if any
    }));
    requestAnimationFrame(function () { pics.forEach(function (c) { var id = c.dataset.pack || "fanny"; HikeHiker.packPreview(c, id, HikeGear.packColour(l, id)); }); });
    var colours = h("div", { class: "gear-colours" }, HikeItems.COLOURS.filter(HikeGear.colourOpen).map(function (k) {
      var b = h("button", { type: "button", class: "gear-colour" + (col === k.hex ? " on" : ""), "aria-pressed": String(col === k.hex), "aria-label": k.name,
        onclick: function () { HikeGear.setColour(k.hex); redo(); } });
      b.style.background = k.hex;
      return b;
    }));
    // Accessories in categories, one worn from each (owner, Dec 12 2026): only the unlocked ones, tap to put on or take off.
    // Tiles with a little picture, like the packs, and the same title font (owner, Dec 17 2026: "Accessory section: look
    // like the backpack section with little previews, but only for the items that are unlocked", "Use the same title font").
    var offer = HikeGear.gearList(), gearPics = /** @type {HTMLCanvasElement[]} */ ([]);
    /** an accessory's tile: its picture and name, tap to put on or take off @param {Gear} k */
    function tile(k) {
      var worn = l.gear.indexOf(k.id) >= 0;
      var pic = /** @type {HTMLCanvasElement} */ (h("canvas", { class: "gear-tile-pic", "aria-hidden": "true" }));
      pic.dataset.gear = k.id; gearPics.push(pic);
      return h("button", { type: "button", class: "gear-tile" + (worn ? " on" : ""), "aria-pressed": String(worn), title: k.what,
        onclick: function () {
          HikeGear.toggle("gear", k.id); redo();
        } }, pic, h("b", null, k.name), k.draft ? h("small", { class: "gear-new" }, "New") : null);
    }
    // The weapons have their own section, Virtual Peak Prizes (owner, Dec 17 2026: "put them in their own section"),
    // so Accessories leaves them out.
    /** @param {Gear} k */ function prize(k) { return k.cat === "weapons"; }
    var cats = HikeItems.CATS.filter(function (c) { return c[0] !== "weapons"; }).map(function (c) {
      var mine = offer.filter(function (k) { return k.cat === c[0] && HikeGear.unlocked(k); });
      if (!mine.length) return null;
      return h("div", { class: "gear-cat" }, h("h3", { class: "gear-title" }, c[1]), h("div", { class: "gear-tiles" }, mine.map(tile)));
    });
    var prizes = offer.filter(prize), prizesOpen = prizes.filter(HikeGear.unlocked);
    prizes.sort(function (a, b) { return a.need - b.need; });
    prizesOpen.sort(function (a, b) { return a.need - b.need; });
    requestAnimationFrame(function () { gearPics.forEach(function (c) { HikePreview.show(c, c.dataset.gear || ""); }); });
    // Every unlock and what it takes, at the very bottom of Accessories (owner, Dec 16 2026: "Show the unlock lists at
    // the very bottom"): accessories, packs and colours. Peak Power-ups have none since Dec 17 2026 (each row says it).
    /** @typedef {{ name: string, kind: string, by: UnlockBy, need: number }} Unlock */
    var ORDER = { steps: 0, vpeaks: 1, peaks: 2 };
    var you = n(HikeGear.total()) + " steps · " + HikeGear.vpeaks() + " virtual peaks · " + HikeGear.peaks() + " real peaks";
    /** @param {Unlock[]} list */
    function unlocks(list) {
      list.sort(function (a, b) { return ORDER[a.by] - ORDER[b.by] || a.need - b.need; });
      return [h("h3", { class: "gear-title" }, "Unlocks", h("small", null, you)), h("ul", { class: "gear-unlocks" }, list.map(function (u) {
        var ok = HikeGear.all() || HikeGear.have(u) >= u.need;
        return h("li", { class: ok ? "got" : "" }, h("b", null, u.name, u.kind ? h("small", null, u.kind) : null), h("span", null, HikeGear.rule(u)));
      }))];
    }
    /** A Peak Power-up row: its name, what unlocks it, what it does. @param {Power} k */
    function row(k) {
      var ok = HikeGear.unlocked(k), picked = ok && l.pick.indexOf(k.id) >= 0;
      return h("button", { type: "button", class: "gear-row" + (ok ? "" : " locked") + (picked ? " on" : ""), disabled: !ok, "aria-pressed": String(picked),
        onclick: function () {
          HikeGear.toggle("pick", k.id); redo(); // a 4th pick drops the first one (owner, Dec 17 2026)
        } },
        h("b", null, k.name, h("small", { class: "gear-at" }, (k.winter ? "Winter · " : "") + HikeGear.rule(k))), h("span", null, k.what),
        ok ? null : h("em", null, n(HikeGear.have(k)) + " so far"));
    }
    /** the packs and colours still to unlock (not the free ones) @returns {Unlock[]} */
    function packUnlocks() {
      /** @type {Unlock[]} */ var pc = [];
      HikeItems.PACKS.forEach(function (k) { if (k.need) pc.push({ name: HikeLines.name(k.id) || k.name, kind: "Pack", by: k.by, need: k.need }); });
      HikeItems.COLOURS.forEach(function (k) { if (k.need) pc.push({ name: k.name, kind: "Pack colour", by: "steps", need: k.need }); });
      return pc;
    }
    /** a submenu's back button and title @param {string} title @param {string} [note] */
    function head(title, note) {
      return [h("button", { type: "button", class: "gear-back", onclick: function () { o.sub = ""; body.scrollTop = 0; redo(); } }, "‹ Customize"),
        h("h3", { class: "gear-title" }, title, note ? h("small", null, note) : null)];
    }
    /** a row on the main page that opens a submenu @param {string} sub @param {string} title @param {string} note */
    function menu(sub, title, note) {
      return h("button", { type: "button", class: "gear-menu", onclick: function () { o.sub = sub; body.scrollTop = 0; redo(); } },
        h("b", null, title), h("span", null, note), h("i", { "aria-hidden": "true" }, "›"));
    }
    var worn = l.gear.filter(function (id) { return offer.some(function (k) { return k.id === id && HikeGear.unlocked(k); }); }).length;
    var powers = HikeGear.powers();
    // "N of M unlocked" on each button (owner, Dec 17 2026). Accessories counts what's inside it: the accessories, the
    // packs and the pack colours (Claude's reading). Peak Power-ups: winter ones only count in winter, like the list.
    var notPrize = offer.filter(function (k) { return !prize(k); });
    var gearOpen = notPrize.filter(HikeGear.unlocked).length + HikeItems.PACKS.filter(HikeGear.packOpen).length + HikeItems.COLOURS.filter(HikeGear.colourOpen).length;
    var gearAll = notPrize.length + HikeItems.PACKS.length + HikeItems.COLOURS.length;
    var powersOpen = powers.filter(HikeGear.unlocked).length;
    if (o.sub === "gear") {
      // Backpack and pack colour live inside Accessories (owner, Dec 17 2026)
      body.append.apply(body, head("Accessories", worn + " worn · " + gearOpen + " of " + gearAll + " unlocked"));
      body.append(h("h3", { class: "gear-title" }, "Backpack"), packs, h("h3", { class: "gear-title" }, "Pack colour"), colours,
        h("div", { class: "gear-cats" }, cats.some(Boolean) ? cats : h("p", { class: "gear-none" }, "No accessories unlocked yet.")),
        suggest("accessory", "Suggest an accessory"));
      // packs and colours are mixed in with the accessories (owner, Dec 16 2026), so they're on this list too
      body.append.apply(body, unlocks(notPrize.map(function (k) {
        var c = HikeItems.CATS.filter(function (x) { return x[0] === k.cat; })[0];
        return /** @type {Unlock} */ ({ name: k.name, kind: (k.winter ? "Winter · " : "") + (c ? c[1] : ""), by: k.by, need: k.need });
      }).concat(packUnlocks())));
    } else if (o.sub === "prizes") {
      // one prize per virtual peak, the Shardblade first (owner, Dec 17 2026); worn on your back like an accessory
      body.append.apply(body, head("Virtual Peak Prizes", prizesOpen.length + " of " + prizes.length + " unlocked"));
      body.append(prizesOpen.length ? h("div", { class: "gear-tiles" }, prizesOpen.map(tile)) : h("p", { class: "gear-none" }, "Finish a virtual peak to win your first prize."));
      body.append.apply(body, unlocks(prizes.map(function (k) { return /** @type {Unlock} */ ({ name: k.name, kind: "", by: k.by, need: k.need }) /* no "Weapon" label (owner, Dec 18 2026) */; })));
    } else if (o.sub === "powers") {
      // no unlock list here: each row already says what unlocks it (owner, Dec 17 2026)
      body.append.apply(body, head("Peak Power-ups", "Select any three · " + HikeGear.picks().length + " of 3 picked"));
      body.append(h("div", { class: "gear-list" }, powers.map(row)), suggest("cheat", "Suggest a Peak Power-up"));
    } else {
      body.append(h("div", { class: "gear-menus pair" },
        menu("gear", "Accessories", gearOpen + " of " + gearAll + " unlocked"),
        menu("powers", "Peak Power-ups", powersOpen + " of " + powers.length + " unlocked"),
        menu("prizes", "Virtual Peak Prizes", prizesOpen.length + " of " + prizes.length + " unlocked")));
      var d = demoBox(redo, o);
      if (d) body.append(d);
    }
    body.insertBefore(full, body.firstChild);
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
      h("label", { class: "gear-flip" }, h("span", { class: "gear-flip-lbl" }, "Weather"), wx),
      h("label", null, "Peaks logged ", numIn, " of 46 (when not all unlocked)"),
      play ? h("div", { class: "gear-shows" }, HikeDemo.SHOWS.map(function (s) {
        return h("button", { type: "button", class: "gear-off", onclick: function () { if (play) play(s[0]); } }, s[1]);
      })) : h("p", null, "Start a hike to play the summit party, the drive home, a passing hiker or a bear."));
  }
  /** @param {number} x */
  function n(x) { return Math.round(x).toLocaleString("en-US"); }

  // The game's own pop-ups (scold, ribbing, finish, start over, bike): App.sheet in the game's white, black-and-white
  // look instead of the app's dark panel (review, Dec 13 2026; css/hike.css .hike-pop).
  /** @param {string} title @param {HTMLElement} content @returns {() => void} */
  function pop(title, content) { return App.sheet(title, content, "hike-pop"); }

  return { open: open, pop: pop };
})();
