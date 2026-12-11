// @ts-check
// HIKING SIMULATOR: YOUR HIKER (owner, Dec 11 2026: "add option to customize hiker, pick an avatar head and backpack.
// also come up with a fun cheat code menu and some upgrades and super powers"). Everything here is kept on this phone
// (localStorage), like the hike in progress. Claude's design, all of it open to change:
//  - Head: the classic stick head with a cap, or any crew member's picture (their head cut-out, else their profile
//    picture in a circle).
//  - Backpack: daypack and fanny pack from the start; bigger packs unlock with lifetime steps (real taps only).
//  - Super powers: unlock with lifetime steps or finished hikes; each can be used once per hike from a button in the
//    game. They're earned by tapping, so a hike that used them still counts for the badge.
//  - Cheat codes: typed on the hiker page. Some only change the look (still counts); HELICOPTER and MOOSEJUICE move
//    you without tapping, so a hike that used them doesn't save a finish (no badge, no bonus-list ticks).
var HikeGear = (function () {
  "use strict";
  var h = U.h, KEY = "pb-hiker", TOTAL = "pb-hike-total";

  /** @typedef {{ head: string, pack: string, codes: string[] }} Look */
  /** @typedef {{ id: string, name: string, need: number, what: string }} Unlock */
  /** @type {Unlock[]} backpacks; need = lifetime steps */
  var PACKS = [
    { id: "day", name: "Daypack", need: 0, what: "The classic." },
    { id: "fanny", name: "Fanny pack", need: 0, what: "Travelling light. Maybe too light." },
    { id: "big", name: "Overnight pack", need: 2000, what: "Room for a sleeping bag and three kinds of snacks." },
    { id: "bear", name: "Bear canister", need: 10000, what: "Strapped on top. The bears are not impressed." },
    { id: "guitar", name: "Lean-to guitar", need: 30000, what: "Someone has to play Wagon Wheel at the lean-to." }
  ];
  /** Super powers. need = lifetime steps; hikes = finished simulator hikes. mult = steps per tap while on; jump = steps at once.
   * @typedef {{ id: string, name: string, need: number, hikes: number, what: string, secs: number, mult: number, jump: number }} Power */
  /** @type {Power[]} */
  var POWERS = [
    { id: "wind", name: "Second wind", need: 5000, hikes: 0, what: "2 steps per tap for 20 seconds.", secs: 20, mult: 2, jump: 0 },
    { id: "magic", name: "Trail magic", need: 0, hikes: 1, what: "A stranger hands you a soda. Jump 100 steps ahead.", secs: 0, mult: 1, jump: 100 },
    { id: "sugar", name: "Stewart's sugar rush", need: 20000, hikes: 0, what: "3 steps per tap for 20 seconds.", secs: 20, mult: 3, jump: 0 }
  ];
  /** Cheat codes. cheat = it moves you without tapping, so the hike won't count. @type {{ code: string, what: string, cheat: boolean }[]} */
  var CODES = [
    { code: "HELICOPTER", what: "Each use flies you to the next summit.", cheat: true },
    { code: "MOOSEJUICE", what: "10 steps per tap.", cheat: true },
    { code: "BIGFOOT", what: "Your hiker is twice as tall.", cheat: false },
    { code: "BLACKFLIES", what: "A cloud of black flies follows you. Very realistic.", cheat: false },
    { code: "PARTYTIME", what: "A summit party every 500 steps.", cheat: false }
  ];

  /** @returns {Look} */
  function look() {
    try { var x = JSON.parse(localStorage.getItem(KEY) || "null"); if (x && typeof x === "object") return { head: String(x.head || "stick"), pack: String(x.pack || "day"), codes: Array.isArray(x.codes) ? x.codes.map(String) : [] }; } catch (e) { /* fall through */ }
    return { head: "stick", pack: "day", codes: [] };
  }
  /** @param {Look} l */
  function keep(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { /* private mode */ } headImg = null; headFor = ""; }
  function total() { return +(localStorage.getItem(TOTAL) || 0) || 0; }
  function addStep() { try { localStorage.setItem(TOTAL, String(total() + 1)); } catch (e) { /* private mode */ } }
  function finished() { return (Data.state.simhikes || []).filter(function (x) { return x.person === Data.state.me; }).length; }
  /** @param {{ need: number, hikes?: number }} u */
  function unlocked(u) { return total() >= u.need && finished() >= (u.hikes || 0); }
  /** @param {string} code */
  function on(code) { return look().codes.indexOf(code) >= 0; }
  /** steps one tap gives from cheat codes */
  function cheatMult() { return on("MOOSEJUICE") ? 10 : 1; }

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

  // The "Your hiker" page (#hike/gear): head, backpack, upgrades, super powers, cheat codes.
  /** @returns {View} */
  function view() {
    var l = look(), steps = total();
    var heads = h("div", { class: "gear-heads" });
    var packs = h("div", { class: "gear-list" });
    var codes = h("div", { class: "gear-codes" });
    function draw() {
      l = look();
      U.clear(heads);
      heads.appendChild(pick("Classic", l.head === "stick", function () { l.head = "stick"; keep(l); draw(); }, h("span", { class: "gear-stick", "aria-hidden": "true" })));
      App.hikers().forEach(function (p) {
        heads.appendChild(pick(p.trail || p.name, l.head === p.id, function () { l.head = p.id; keep(l); draw(); }, Faces.head(p)));
      });
      U.clear(packs);
      PACKS.forEach(function (k) {
        var ok = unlocked(k);
        packs.appendChild(h("button", { type: "button", class: "gear-row" + (l.pack === k.id ? " on" : ""), disabled: !ok, "aria-pressed": String(l.pack === k.id),
          onclick: function () { l.pack = k.id; keep(l); draw(); } },
          h("b", null, k.name), h("span", null, ok ? k.what : "Unlocks at " + n(k.need) + " steps (" + n(steps) + " so far)")));
      });
      U.clear(codes);
      l.codes.forEach(function (c) {
        var x = CODES.filter(function (k) { return k.code === c; })[0];
        if (!x) return;
        codes.appendChild(h("div", { class: "gear-row on" }, h("b", null, c), h("span", null, x.what + (x.cheat ? " Hikes with this on don't count." : "")),
          h("button", { type: "button", class: "gear-off", onclick: function () { l.codes = l.codes.filter(function (y) { return y !== c; }); keep(l); draw(); } }, "Turn off")));
      });
    }
    /** @param {string} label @param {boolean} chosen @param {() => void} fn @param {HTMLElement} pic */
    function pick(label, chosen, fn, pic) {
      return h("button", { type: "button", class: "gear-head" + (chosen ? " on" : ""), "aria-pressed": String(chosen), onclick: fn }, pic, h("span", null, label));
    }
    var box = h("input", { type: "text", class: "gear-code", placeholder: "Type a code", "aria-label": "Cheat code", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", enterkeyhint: "go" });
    var said = h("p", { class: "gear-said", role: "status" });
    function enter() {
      var c = box.value.trim().toUpperCase().replace(/\s+/g, "");
      if (!c) return;
      var x = CODES.filter(function (k) { return k.code === c; })[0];
      box.value = "";
      if (!x) { said.textContent = "Nothing happened. The mountains are silent."; return; }
      if (l.codes.indexOf(c) < 0) { l.codes.push(c); keep(l); }
      said.textContent = c + ": on.";
      draw();
    }
    box.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); enter(); } });
    var body = h("main", { class: "screen hike-pick hike-gear" },
      h("h2", { class: "gear-title" }, "Head"), heads,
      h("h2", { class: "gear-title" }, "Backpack"), packs,
      h("h2", { class: "gear-title" }, "Super powers"),
      h("div", { class: "gear-list" }, POWERS.map(function (k) {
        var ok = unlocked(k);
        return h("div", { class: "gear-row" + (ok ? "" : " locked") }, h("b", null, k.name),
          h("span", null, ok ? k.what + " Once per hike, from the button in the game." :
            k.hikes ? "Unlocks when you finish a hike." : "Unlocks at " + n(k.need) + " steps (" + n(steps) + " so far)"));
      })),
      h("h2", { class: "gear-title" }, "Cheat codes"),
      h("div", { class: "gear-enter" }, box, h("button", { type: "button", class: "gear-go", onclick: enter }, "Enter")), said, codes);
    draw();
    var top = App.top("Your hiker", "", true);
    top.appendChild(h("a", { class: "hike-x", href: "#hike/pick", "aria-label": "Back to the hike list" }, App.icon("close")));
    return { top: top, body: body };
  }
  /** @param {number} x */
  function n(x) { return Math.round(x).toLocaleString("en-US"); }

  return { view: view, look: look, head: head, total: total, addStep: addStep, unlocked: unlocked, on: on, cheatMult: cheatMult,
    POWERS: POWERS, CODES: CODES };
})();
