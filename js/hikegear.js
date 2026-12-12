// @ts-check
// HIKING SIMULATOR: CUSTOMIZE (#hike/gear; called "Your hiker" until owner, Dec 12 2026: 'Instead of your hiker say
// "customize"'). Your hiker's head, backpack and its colour, accessories and cheat codes, kept on this phone
// (localStorage). The lists themselves are in js/hikeitems.js. Owner's requests, Dec 11-12 2026:
//  - Hiker: the classic stick hiker with a cap, or any crew member's picture as the head.
//  - Backpacks unlock with lifetime simulator steps (the fanny pack is free); the colour is picked on its own and
//    stays the same when you change packs.
//  - Accessories unlock with simulator steps (the Summit flag with your first simulator summit).
//  - Cheat codes unlock with real 46 peaks logged; you choose here which ones show as buttons in the game.
//  - Winter (Dec 21 to Mar 21, the 46er club's winter dates) adds winter accessories and cheat codes, and the game
//    turns wintry (js/hikedraw.js).
//  - Two suggestion boxes send ideas to the owner's sheet (Suggestions tab, apps-script/Suggestions.gs).
//  - DEMO mode only: everything unlocked to try out (owner: "Let me try all options in the demo mode"), with switches
//    to see the locks and to try winter. Ignored once the app runs on the real sheet.
var HikeGear = (function () {
  "use strict";
  var h = U.h, KEY = "pb-hiker", TOTAL = "pb-hike-total", FAKE = "pb-hiker-peaks", TOPS = "pb-hike-summits";
  var ALL = "pb-hiker-all", COLD = "pb-hiker-winter"; // demo switches: unlock everything (default on), winter
  var PACKS = HikeItems.PACKS, COLOURS = HikeItems.COLOURS, GEAR = HikeItems.GEAR, POWERS = HikeItems.POWERS;

  /** colour = the pack colour picked ("" = the first one); on = switch cheat codes turned on; pick = cheat codes chosen
   * here (only those show in the game). @typedef {{ head: string, pack: string, colour: string, gear: string[], on: string[], pick: string[] }} Look */
  /** @returns {Look} */
  function look() {
    /** @param {unknown} a */ function list(a) { return Array.isArray(a) ? a.map(String) : []; }
    try {
      var x = JSON.parse(localStorage.getItem(KEY) || "null");
      if (x && typeof x === "object") {
        var pk = String(x.pack || "fanny"), co = String(x.colour || "");
        return { head: String(x.head || "stick"), pack: PACKS.some(function (k) { return k.id === pk && packOpen(k); }) ? pk : "fanny", // a locked pack falls back to the free one
          colour: COLOURS.some(function (k) { return k.hex === co; }) ? co : "", gear: list(x.gear), on: list(x.on), pick: list(x.pick) };
      }
    } catch (e) { /* fall through */ }
    return { head: "stick", pack: "fanny", colour: "", gear: [], on: [], pick: [] };
  }
  /** @param {Look} l */
  function keep(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { /* private mode */ } headImg = null; headFor = ""; }
  /** @param {string} k */
  function num(k) { return +(localStorage.getItem(k) || 0) || 0; }
  /** @param {string} k @param {string | null} v */
  function put(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  function total() { return num(TOTAL); }
  function addStep() { put(TOTAL, String(total() + 1)); }
  /** summits reached in the simulator on this phone (not by Helicopter) */
  function summits() { return num(TOPS); }
  function addSummit() { put(TOPS, String(summits() + 1)); }
  /** DEMO only: everything unlocked (on unless switched off) */
  function all() { return !!Data.demo && localStorage.getItem(ALL) !== "0"; }
  /** Winter: Dec 21 to Mar 21 inclusive, as the 46er club counts it (CLAUDE.md "Winter 46"). DEMO can switch it on. */
  function winter() {
    if (Data.demo && localStorage.getItem(COLD)) return localStorage.getItem(COLD) === "1"; // the demo switch, when set
    var d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate();
    return md >= 1221 || md <= 321;
  }
  /** @param {{ need: number }} k */
  function packOpen(k) { return all() || total() >= k.need; }
  /** an accessory is unlocked @param {{ need: number, summit?: boolean, winter?: boolean }} k */
  function has(k) { return (!k.winter || winter()) && (all() || (k.summit ? summits() > 0 : total() >= k.need)); }
  /** The demo override (a number 0-46), or null to use the log. Only in DEMO mode. */
  function fake() {
    if (!Data.demo) return null;
    var v = localStorage.getItem(FAKE);
    return v === null || v === "" || isNaN(+v) ? null : Math.max(0, Math.min(46, Math.round(+v)));
  }
  function logged() { return Data.state.me ? Rules.personStats(Data.state, Data.state.me).count : 0; }
  /** Real 46 peaks the signed-in hiker has logged, or the demo override. */
  function peaks() { var f = fake(); return f !== null ? f : logged(); }
  /** @param {string} id */
  function power(id) { return POWERS.filter(function (k) { return k.id === id; })[0]; }
  /** the cheat codes offered right now (winter ones only in winter) */
  function powers() { return POWERS.filter(function (k) { return !k.winter || winter(); }); }
  /** the accessories offered right now */
  function gearList() { return GEAR.filter(function (k) { return !k.winter || winter(); }); }
  /** @param {Power} k */
  function unlocked(k) { return (!k.winter || winter()) && (all() || peaks() >= k.peaks); }
  /** unlocked AND chosen on the Customize page, so it shows in the game @param {Power} k */
  function ready(k) { return unlocked(k) && look().pick.indexOf(k.id) >= 0; }
  /** a switch cheat code is on when it was turned on AND is ready @param {string} id */
  function on(id) { var k = power(id); return !!k && k.kind === "switch" && ready(k) && look().on.indexOf(id) >= 0; }
  /** an accessory is worn when picked AND unlocked @param {string} id */
  function wearing(id) { var k = GEAR.filter(function (x) { return x.id === id; })[0]; return !!k && has(k) && look().gear.indexOf(id) >= 0; }
  /** Turn a switch cheat code on (every other switch goes off: only one at a time, owner) or off. @param {string} id @param {boolean} want */
  function setOn(id, want) { var l = look(); l.on = want ? [id] : []; keep(l); }
  /** steps one tap gives from switch cheat codes */
  function tapMult() { return on("moose") ? 10 : 1; }
  /** Your pack's colour: the one picked, else the first (it doesn't change when you change packs, owner). @param {Look} [l] */
  function packColour(l) { return (l || look()).colour || COLOURS[0].hex; }

  // The head picture for the canvas, loaded once per choice. null while loading or for the stick head.
  /** @type {HTMLImageElement | null} */ var headImg = null;
  var headFor = "", round = false;
  /** @param {() => void} [ready] called once the picture has loaded, to redraw */
  function head(ready) {
    var l = look();
    if (l.head === "stick") return null;
    if (headFor === l.head) return headImg && headImg.complete && headImg.naturalWidth ? { img: headImg, round: round } : null;
    headFor = l.head; headImg = null;
    var p = Data.state.people.filter(function (x) { return x.id === l.head; })[0];
    if (!p) return null;
    var cut = Photos.find(p.id, "head"), prof = Photos.find(p.id, "profile");
    var demo = /^img\/crew-demo\/[a-z0-9-]+\.jpg$/.test(p.pic || "") ? p.pic || "" : "";
    var want = l.head;
    /** @param {string} u @param {boolean} r */
    function use(u, r) {
      if (headFor !== want) return;
      var img = new Image(); img.onload = function () { if (headFor === want) { headImg = img; round = r; if (ready) ready(); } }; img.src = u;
    }
    if (cut) Photos.url(cut).then(function (u) { use(u, false); }).catch(function () {});
    else if (prof) Photos.url(prof).then(function (u) { use(u, true); }).catch(function () {});
    else if (demo) use(demo, true);
    return null;
  }

  // The Customize page (#hike/gear).
  /** @returns {View} */
  function view() {
    var l = look();
    var heads = h("div", { class: "gear-heads" }), packs = h("div", { class: "gear-list" }), colours = h("div", { class: "gear-colours" });
    var gear = h("div", { class: "gear-list" }), powersBox = h("div", { class: "gear-list" });
    /** @param {string} label @param {boolean} chosen @param {() => void} fn @param {HTMLElement} pic */
    function pick(label, chosen, fn, pic) {
      return h("button", { type: "button", class: "gear-head" + (chosen ? " on" : ""), "aria-pressed": String(chosen), onclick: fn }, pic, h("span", null, label));
    }
    /** @param {number} need @param {number} steps */
    function stepLock(need, steps) { return "Unlocks at " + n(need) + " steps in the simulator (" + n(steps) + " so far)."; }
    function draw() {
      l = look();
      var steps = total(), have = peaks();
      U.clear(heads);
      heads.appendChild(pick("Classic", l.head === "stick", function () { l.head = "stick"; keep(l); draw(); }, h("span", { class: "gear-stick", "aria-hidden": "true" })));
      App.hikers().forEach(function (p) {
        heads.appendChild(pick(p.trail || p.name, l.head === p.id, function () { l.head = p.id; keep(l); draw(); }, Faces.head(p)));
      });
      U.clear(packs);
      var col = packColour(l);
      /** @type {HTMLCanvasElement[]} */ var pics = [];
      PACKS.forEach(function (k) {
        var pic = /** @type {HTMLCanvasElement} */ (h("canvas", { class: "gear-pack-pic", width: "60", height: "72", "aria-hidden": "true" }));
        pic.dataset.pack = k.id; pics.push(pic);
        var open = packOpen(k);
        packs.appendChild(h("button", { type: "button", class: "gear-row gear-pack" + (l.pack === k.id ? " on" : ""), "aria-pressed": String(l.pack === k.id), disabled: !open,
          onclick: function () { l.pack = k.id; keep(l); draw(); } }, pic, h("b", null, k.name), h("span", null, open ? k.what : stepLock(k.need, steps))));
      });
      // drawn once the rows are on the page (the canvas needs its size); every pack shows in the colour picked
      requestAnimationFrame(function () { pics.forEach(function (c) { HikeDraw.packPreview(c, c.dataset.pack || "fanny", col); }); });
      U.clear(colours);
      COLOURS.forEach(function (k) {
        var b = h("button", { type: "button", class: "gear-colour" + (col === k.hex ? " on" : ""), "aria-pressed": String(col === k.hex), "aria-label": k.name,
          onclick: function () { l.colour = k.hex; keep(l); draw(); } });
        b.style.background = k.hex;
        colours.appendChild(b);
      });
      U.clear(gear);
      gearList().forEach(function (k) {
        var ok = has(k), worn = ok && l.gear.indexOf(k.id) >= 0;
        gear.appendChild(h("button", { type: "button", class: "gear-row" + (worn ? " on" : ""), disabled: !ok, "aria-pressed": String(worn),
          onclick: function () { l.gear = worn ? l.gear.filter(function (x) { return x !== k.id; }) : l.gear.concat([k.id]); keep(l); draw(); } },
          h("b", null, k.name + (worn ? " (wearing)" : ""), k.winter ? h("small", { class: "gear-at" }, "Winter") : null),
          h("span", null, ok ? k.what : k.summit ? "Unlocks when you reach a summit in the simulator." : stepLock(k.need, steps))));
      });
      U.clear(powersBox);
      powers().forEach(function (k) {
        var ok = unlocked(k), at = k.peaks >= 46 ? "all 46 logged" : k.peaks + (k.peaks === 1 ? " real peak logged" : " real peaks logged");
        var picked = ok && l.pick.indexOf(k.id) >= 0;
        powersBox.appendChild(h("button", { type: "button", class: "gear-row gear-power" + (ok ? "" : " locked") + (picked ? " on" : ""), disabled: !ok, "aria-pressed": String(picked),
          onclick: function () { l.pick = picked ? l.pick.filter(function (x) { return x !== k.id; }) : l.pick.concat([k.id]); keep(l); draw(); } },
          h("b", null, k.name, h("small", { class: "gear-at" }, (k.winter ? "Winter · " : "") + at)), h("span", null, k.what),
          ok ? null : h("em", null, "Unlocks at " + at + " (" + have + " so far).")));
      });
    }
    var body = h("main", { class: "screen hike-pick hike-gear" },
      h("h2", { class: "gear-title" }, "Choose your hiker"), heads,
      h("h2", { class: "gear-title" }, "Backpack"), packs,
      h("h2", { class: "gear-title" }, "Pack colour"), colours,
      h("h2", { class: "gear-title" }, "Accessories"), gear, suggest("accessory", "Suggest an accessory"),
      h("h2", { class: "gear-title" }, "Cheat codes"), powersBox, suggest("cheat", "Suggest a cheat code"),
      demoBox());
    // A suggestion box (owner, Dec 12 2026: "Add accessory and super power suggestion boxes that come to me"): goes to
    // the Suggestions tab on the owner's sheet. The text is the person's own: sent as data, shown nowhere in the app.
    /** @param {"accessory" | "cheat"} kind @param {string} label */
    function suggest(kind, label) {
      var box = h("input", { type: "text", class: "gear-suggest-in", maxlength: "500", "aria-label": label, placeholder: label });
      var said = h("p", { class: "gear-said", "aria-live": "polite" });
      var send = h("button", { type: "button", class: "gear-go", onclick: function () {
        var text = box.value.trim();
        if (!text) { box.focus(); return; }
        Data.send("saveSuggestion", { suggestion: { id: U.newId(), kind: kind, text: text } });
        box.value = ""; said.textContent = "Sent. Thanks!";
      } }, "Send");
      return h("div", { class: "gear-suggest" }, h("div", { class: "gear-enter" }, box, send), said);
    }
    // DEMO only: everything unlocked to try out, a switch to see the locks (with a pretend number of peaks logged),
    // and a switch to try winter.
    function demoBox() {
      if (!Data.demo) return null;
      /** @param {string} key @param {string} label @param {boolean} defaultOn */
      function flip(key, label, defaultOn) {
        var cb = h("input", { type: "checkbox" }); cb.checked = defaultOn ? localStorage.getItem(key) !== "0" : localStorage.getItem(key) === "1";
        cb.addEventListener("change", function () { put(key, cb.checked ? "1" : "0"); draw(); });
        return h("label", { class: "gear-flip" }, cb, " " + label);
      }
      var f = fake();
      var numIn = h("input", { type: "number", class: "gear-fake", min: "0", max: "46", inputmode: "numeric", "aria-label": "Peaks logged, demo only",
        value: f === null ? "" : String(f), placeholder: String(logged()) });
      numIn.addEventListener("input", function () { put(FAKE, numIn.value === "" ? null : numIn.value); draw(); });
      return h("div", { class: "gear-demo" }, h("p", { class: "gear-demo-h" }, "Demo only"),
        flip(ALL, "Unlock everything", true), flip(COLD, "Winter", false),
        h("label", null, "Peaks logged ", numIn, " of 46 (when not all unlocked)"));
    }
    draw();
    var top = App.top("Customize", "", true);
    top.appendChild(h("a", { class: "hike-x", href: "#hike/pick", "aria-label": "Back to the hike list" }, App.icon("close")));
    return { top: top, body: body };
  }
  /** @param {number} x */
  function n(x) { return Math.round(x).toLocaleString("en-US"); }

  return { view: view, look: look, head: head, total: total, addStep: addStep, addSummit: addSummit, peaks: peaks, power: power, powers: powers,
    unlocked: unlocked, ready: ready, on: on, setOn: setOn, wearing: wearing, tapMult: tapMult, packColour: packColour, winter: winter, GEAR: GEAR };
})();
