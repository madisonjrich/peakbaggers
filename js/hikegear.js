// @ts-check
// HIKING SIMULATOR: YOUR HIKER (owner, Dec 11 2026: "add option to customize hiker, pick an avatar head and backpack.
// also come up with a fun cheat code menu and some upgrades and super powers"; reworked the same night: "Don't say head
// just say choose your hiker", "Give 5 backpack options (different styling and colors)", "Super powers should unlock with
// actual real peaks logged", "Accessories should unlock from step count within the simulator", "Get rid of the cheat
// codes, move them into superpowers, explain what each super power does"). Kept on this phone (localStorage).
//  - Hiker: the classic stick hiker with a cap, or any crew member's picture as the head.
//  - Backpack: 5 styles, all free, each drawn as a small preview. Colour picked on its own (owner, Dec 12 2026: "Show
//    preview of packs in the menu, and allow colors to be changed independently"); 7 colours from the ADK logo set.
//  - Accessories: unlock with lifetime steps tapped in the simulator; wear as many as you like.
//  - Super powers: unlock with real 46 peaks logged (the signed-in hiker's count from the log). "button" powers show
//    as buttons during a hike; "switch" powers are turned on here and stay on. Moose juice and Helicopter move you
//    without tapping, so a hike that used them doesn't save a finish (no badge, no bonus-list ticks).
//  - DEMO mode only: a box at the bottom pretends a number of peaks logged (owner: "let me override the log for the
//    demo"); ignored once the app runs on the real sheet.
var HikeGear = (function () {
  "use strict";
  var h = U.h, KEY = "pb-hiker", TOTAL = "pb-hike-total", FAKE = "pb-hiker-peaks", TOPS = "pb-hike-summits";

  /** colour = the pack colour picked ("" = the pack's own starting colour). pick = super powers chosen on this page: only those show as buttons in the game (owner, Dec 12 2026: "you should have
   * to select from the menu before it shows up in game"). @typedef {{ head: string, pack: string, colour: string, gear: string[], on: string[], pick: string[] }} Look */
  /** Backpacks: style = how hikedraw.js draws it; colour = its starting colour until one is picked.
   * need = lifetime simulator steps to unlock. @type {{ id: string, name: string, need: number, colour: string, what: string }[]} */
  var PACKS = [ // only the daypack to start; the rest unlock with simulator steps (owner, Dec 12 2026; step counts = Claude's calls)
    { id: "day", name: "Daypack", need: 0, colour: "#D21219", what: "Light, everything you need for a day hike." },
    { id: "fanny", name: "Fanny pack", need: 500, colour: "#F8BA0F", what: "Travelling light. Maybe too light." },
    { id: "ruck", name: "Canvas rucksack", need: 2000, colour: "#8a4b16", what: "Round and a little lumpy. A classic." },
    { id: "big", name: "Overnight pack", need: 4000, colour: "#047A3B", what: "Tall, with a sleeping pad rolled underneath." },
    { id: "frame", name: "Frame pack", need: 7500, colour: "#3A9FD8", what: "An old-school external frame." },
    { id: "tower", name: "Extra tall pack", need: 12500, colour: "#F8BA0F", what: "Taller than you. It flops with every step." },
    { id: "sled", name: "Expedition sled", need: 17500, colour: "#3A9FD8", what: "Pulled behind you on a rope. For the winter 46." },
    { id: "balloon", name: "Balloon pack", need: 25000, colour: "#D21219", what: "A pack with balloons tied on. What could go wrong?" } // js/hikeballoon.js
  ];
  /** Pack colours: the ADK 46-R logo set plus the app's light green and ghost grey (CLAUDE.md "Colours").
   * @type {{ name: string, hex: string }[]} */
  var COLOURS = [
    { name: "Red", hex: "#D21219" }, { name: "Green", hex: "#047A3B" }, { name: "Blue", hex: "#3A9FD8" },
    { name: "Brown", hex: "#8a4b16" }, { name: "Yellow", hex: "#F8BA0F" }, { name: "Light green", hex: "#8EE0A8" },
    { name: "Grey", hex: "#C9CCD1" }
  ];
  /** Accessories: need = lifetime steps tapped in the simulator; summit = needs a summit reached in the simulator instead
   * (owner, Dec 12 2026: "Summit flag should only unlock when a peak is summited").
   * @type {{ id: string, name: string, need: number, what: string, summit?: boolean }[]} */
  var GEAR = [
    { id: "hat", name: "Sun hat", need: 1000, what: "A wide brim for the open summits." },
    { id: "bandana", name: "Bandana", need: 2500, what: "Red, around the neck." },
    { id: "bear", name: "Bear canister", need: 5000, what: "Strapped on top of the pack. The bears are not impressed." },
    { id: "lamp", name: "Headlamp", need: 10000, what: "For the alpine start." },
    { id: "guitar", name: "Lean-to guitar", need: 15000, what: "Someone has to play at the lean-to." },
    { id: "rock", name: "Big rock", need: 20000, what: "Carried out in front of you instead of a pole. No reason." }, // owner, Dec 12 2026
    { id: "flag", name: "Summit flag", need: 0, summit: true, what: "A little flag flying off the pack." }
  ];
  /** Super powers. peaks = real 46 peaks logged to unlock. kind "button": used during a hike from a button (once per
   * hike unless many); "switch": turned on here and stays on. mult = steps per tap for secs; jump = steps at once;
   * cheat = moves you without tapping, so the hike won't count. ride = you're carried (kind: what draws it, js/hikeextras.js)
   * this many steps in secs seconds. Owner, Dec 12 2026 (later): all timed boosts last 1 minute; Trail magic became the
   * Friendly stranger's piggyback ride; Moose juice renamed Stewart's sugar rush (its id stays "moose"); Bigfoot = big feet.
   * Owner, Dec 12 2026: added Bunny hop, Big steps, Moose friend; the sugar rush comes from gummy worms. Their peak counts
   * are Claude's calls.
   * @typedef {{ id: string, name: string, peaks: number, kind: "button" | "switch", what: string, secs: number, mult: number, jump: number, cheat: boolean, many?: boolean, ride?: { kind: string, steps: number, secs: number } }} Power */
  /** @type {Power[]} */
  var POWERS = [
    { id: "bigfoot", name: "Bigfoot", peaks: 1, kind: "switch", what: "Giant feet on your hiker. Just for looks.", secs: 0, mult: 1, jump: 0, cheat: false },
    { id: "bunny", name: "Bunny hop", peaks: 2, kind: "switch", what: "Floppy bunny ears, and you hop: tap the same step button as often as you like.", secs: 0, mult: 1, jump: 0, cheat: false },
    { id: "flies", name: "Black flies", peaks: 3, kind: "switch", what: "A cloud of black flies follows your head. Very realistic. Just for looks.", secs: 0, mult: 1, jump: 0, cheat: false },
    { id: "wind", name: "Second wind", peaks: 5, kind: "button", what: "Every tap counts as 2 steps for 1 minute. Once per hike.", secs: 60, mult: 2, jump: 0, cheat: false },
    { id: "big", name: "Big steps", peaks: 8, kind: "button", what: "Giant strides: every tap counts as 4 steps for 1 minute. Once per hike.", secs: 60, mult: 4, jump: 0, cheat: false },
    { id: "magic", name: "Friendly stranger", peaks: 10, kind: "button", what: "A friendly stranger gives you a piggyback ride 1,000 steps up the trail. Once per hike.", secs: 0, mult: 1, jump: 0, cheat: false, ride: { kind: "stranger", steps: 1000, secs: 5 } },
    { id: "party", name: "Party time", peaks: 15, kind: "switch", what: "Summit parties go completely over the top: strobe lights, a disco ball, fireworks.", secs: 0, mult: 1, jump: 0, cheat: false },
    { id: "moosey", name: "Moose friend", peaks: 20, kind: "button", what: "A friendly moose carries you for 100 steps. Once per hike.", secs: 0, mult: 1, jump: 0, cheat: false, ride: { kind: "moose", steps: 100, secs: 8 }},
    { id: "sugar", name: "Gummy worm sugar rush", peaks: 23, kind: "button", what: "A handful of gummy worms: every tap counts as 3 steps for 1 minute. Once per hike.", secs: 60, mult: 3, jump: 0, cheat: false },
    { id: "moose", name: "Stewart's sugar rush", peaks: 30, kind: "switch", what: "Every tap counts as 10 steps. Hikes with it on don't count for the badge.", secs: 0, mult: 10, jump: 0, cheat: true },
    { id: "heli", name: "Helicopter", peaks: 40, kind: "button", what: "A helicopter flies you to the next summit, as often as you like. A hike that uses it doesn't count for the badge.", secs: 0, mult: 1, jump: 0, cheat: true, many: true },
    { id: "fever", name: "Summit fever", peaks: 46, kind: "button", what: "Only for 46ers. Every tap counts as 5 steps for 1 minute. Once per hike.", secs: 60, mult: 5, jump: 0, cheat: false }
  ];

  /** @returns {Look} */
  function look() {
    /** @param {unknown} a */ function list(a) { return Array.isArray(a) ? a.map(String) : []; }
    try {
      var x = JSON.parse(localStorage.getItem(KEY) || "null");
      if (x && typeof x === "object") {
        var pk = String(x.pack || "day"), co = String(x.colour || "");
        return { head: String(x.head || "stick"), pack: PACKS.some(function (k) { return k.id === pk && total() >= k.need; }) ? pk : "day", // a locked pack falls back to the daypack
          colour: COLOURS.some(function (k) { return k.hex === co; }) ? co : "", gear: list(x.gear), on: list(x.on), pick: list(x.pick) };
      }
    } catch (e) { /* fall through */ }
    return { head: "stick", pack: "day", colour: "", gear: [], on: [], pick: [] };
  }
  /** @param {Look} l */
  function keep(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { /* private mode */ } headImg = null; headFor = ""; }
  function total() { return +(localStorage.getItem(TOTAL) || 0) || 0; }
  /** summits reached in the simulator on this phone (not by Helicopter or Moose juice) */
  function summits() { return +(localStorage.getItem(TOPS) || 0) || 0; }
  function addSummit() { try { localStorage.setItem(TOPS, String(summits() + 1)); } catch (e) { /* private mode */ } }
  /** an accessory is unlocked @param {{ need: number, summit?: boolean }} k */
  function has(k) { return k.summit ? summits() > 0 : total() >= k.need; }
  function addStep() { try { localStorage.setItem(TOTAL, String(total() + 1)); } catch (e) { /* private mode */ } }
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
  /** @param {Power} k */
  function unlocked(k) { return peaks() >= k.peaks; }
  /** a switch power is on when it was turned on AND is still unlocked @param {string} id */
  function on(id) { var k = power(id); return !!k && k.kind === "switch" && ready(k) && look().on.indexOf(id) >= 0; }
  /** unlocked AND chosen on the Your hiker page, so it shows in the game @param {Power} k */
  function ready(k) { return unlocked(k) && look().pick.indexOf(k.id) >= 0; }
  /** an accessory is worn when picked AND unlocked @param {string} id */
  function wearing(id) { var k = GEAR.filter(function (x) { return x.id === id; })[0]; return !!k && has(k) && look().gear.indexOf(id) >= 0; }
  /** turn a switch power on or off (from its button in the game) @param {string} id */
  function toggle(id) { var l = look(); l.on = l.on.indexOf(id) >= 0 ? l.on.filter(function (x) { return x !== id; }) : l.on.concat([id]); keep(l); }
  /** steps one tap gives from switch powers */
  function tapMult() { return on("moose") ? 10 : 1; }
  /** Your pack's colour: the one picked, else the pack's own. @param {Look} [l] */
  function packColour(l) {
    var x = l || look(), k = PACKS.filter(function (p) { return p.id === x.pack; })[0];
    return x.colour || (k ? k.colour : "#D21219");
  }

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

  // The "Your hiker" page (#hike/gear).
  /** @returns {View} */
  function view() {
    var l = look();
    var heads = h("div", { class: "gear-heads" }), packs = h("div", { class: "gear-list" }), colours = h("div", { class: "gear-colours" });
    var gear = h("div", { class: "gear-list" }), powers = h("div", { class: "gear-list" });
    /** @param {string} label @param {boolean} chosen @param {() => void} fn @param {HTMLElement} pic */
    function pick(label, chosen, fn, pic) {
      return h("button", { type: "button", class: "gear-head" + (chosen ? " on" : ""), "aria-pressed": String(chosen), onclick: fn }, pic, h("span", null, label));
    }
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
        var open = steps >= k.need;
        packs.appendChild(h("button", { type: "button", class: "gear-row gear-pack" + (l.pack === k.id ? " on" : ""), "aria-pressed": String(l.pack === k.id), disabled: !open,
          onclick: function () { l.pack = k.id; keep(l); draw(); } }, pic, h("b", null, k.name),
          h("span", null, open ? k.what : "Unlocks at " + n(k.need) + " steps in the simulator (" + n(steps) + " so far).")));
      });
      // drawn once the rows are on the page (the canvas needs its size); every pack shows in the colour picked
      requestAnimationFrame(function () { pics.forEach(function (c) { HikeDraw.packPreview(c, c.dataset.pack || "day", col); }); });
      U.clear(colours);
      COLOURS.forEach(function (k) {
        var b = h("button", { type: "button", class: "gear-colour" + (col === k.hex ? " on" : ""), "aria-pressed": String(col === k.hex), "aria-label": k.name,
          onclick: function () { l.colour = k.hex; keep(l); draw(); } });
        b.style.background = k.hex;
        colours.appendChild(b);
      });
      U.clear(gear);
      GEAR.forEach(function (k) {
        var ok = has(k), worn = ok && l.gear.indexOf(k.id) >= 0;
        gear.appendChild(h("button", { type: "button", class: "gear-row" + (worn ? " on" : ""), disabled: !ok, "aria-pressed": String(worn),
          onclick: function () { l.gear = worn ? l.gear.filter(function (x) { return x !== k.id; }) : l.gear.concat([k.id]); keep(l); draw(); } },
          h("b", null, k.name + (worn ? " (wearing)" : "")),
          h("span", null, ok ? k.what : k.summit ? "Unlocks when you reach a summit in the simulator." : "Unlocks at " + n(k.need) + " steps in the simulator (" + n(steps) + " so far).")));
      });
      U.clear(powers);
      POWERS.forEach(function (k) {
        var ok = have >= k.peaks, at = k.peaks >= 46 ? "all 46" : k.peaks + (k.peaks === 1 ? " real peak" : " real peaks");
        var picked = ok && l.pick.indexOf(k.id) >= 0;
        powers.appendChild(h("button", { type: "button", class: "gear-row gear-power" + (ok ? "" : " locked") + (picked ? " on" : ""), disabled: !ok, "aria-pressed": String(picked),
          onclick: function () { l.pick = picked ? l.pick.filter(function (x) { return x !== k.id; }) : l.pick.concat([k.id]); keep(l); draw(); } },
          h("b", null, k.name, h("small", { class: "gear-at" }, at)), h("span", null, k.what),
          ok ? null : h("em", null, "Unlocks at " + at + " logged (" + have + " so far).")));
      });
    }
    var body = h("main", { class: "screen hike-pick hike-gear" },
      h("h2", { class: "gear-title" }, "Choose your hiker"), heads,
      h("h2", { class: "gear-title" }, "Backpack"), packs,
      h("h2", { class: "gear-title" }, "Pack colour"), colours,
      h("h2", { class: "gear-title" }, "Accessories"), gear,
      h("h2", { class: "gear-title" }, "Super powers"), powers,
      demoBox());
    // DEMO only: pretend a number of the 46 logged, to show the locks (owner, Dec 11 2026).
    function demoBox() {
      if (!Data.demo) return null;
      var f = fake();
      var num = h("input", { type: "number", class: "gear-fake", min: "0", max: "46", inputmode: "numeric", "aria-label": "Peaks logged, demo only",
        value: f === null ? "" : String(f), placeholder: String(logged()) });
      num.addEventListener("input", function () {
        try { if (num.value === "") localStorage.removeItem(FAKE); else localStorage.setItem(FAKE, num.value); } catch (e) { /* private mode */ }
        draw();
      });
      return h("div", { class: "gear-demo" }, h("label", null, "Demo only: peaks logged ", num, " of 46"), h("p", null, "Empty = use the log."));
    }
    draw();
    var top = App.top("Your hiker", "", true);
    top.appendChild(h("a", { class: "hike-x", href: "#hike/pick", "aria-label": "Back to the hike list" }, App.icon("close")));
    return { top: top, body: body };
  }
  /** @param {number} x */
  function n(x) { return Math.round(x).toLocaleString("en-US"); }

  return { view: view, look: look, head: head, total: total, addStep: addStep, addSummit: addSummit, peaks: peaks, power: power, unlocked: unlocked, ready: ready,
    on: on, toggle: toggle, wearing: wearing, tapMult: tapMult, packColour: packColour, COLOURS: COLOURS, POWERS: POWERS, PACKS: PACKS, GEAR: GEAR };
})();
