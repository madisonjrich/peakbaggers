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
//  - Some powers and codes are locked behind real 46 peaks climbed (owner, Dec 11 2026), counted from the log for the
//    signed-in hiker. In DEMO mode only, the hiker page has a box to pretend a number instead (owner: "let me override
//    the log for the demo"); it is kept on the phone and ignored once the app runs on the real sheet.
var HikeGear = (function () {
  "use strict";
  var h = U.h, KEY = "pb-hiker", TOTAL = "pb-hike-total", FAKE = "pb-hiker-peaks";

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
  /** Super powers. need = lifetime steps; hikes = finished simulator hikes; peaks = real 46 peaks climbed.
   * mult = steps per tap while on; jump = steps at once.
   * @typedef {{ id: string, name: string, need: number, hikes: number, peaks: number, what: string, secs: number, mult: number, jump: number }} Power */
  /** @type {Power[]} */
  var POWERS = [
    { id: "wind", name: "Second wind", need: 5000, hikes: 0, peaks: 0, what: "2 steps per tap for 20 seconds.", secs: 20, mult: 2, jump: 0 },
    { id: "magic", name: "Trail magic", need: 0, hikes: 1, peaks: 0, what: "A stranger hands you a soda. Jump 100 steps ahead.", secs: 0, mult: 1, jump: 100 },
    { id: "sugar", name: "Stewart's sugar rush", need: 0, hikes: 0, peaks: 23, what: "3 steps per tap for 20 seconds.", secs: 20, mult: 3, jump: 0 },
    { id: "fever", name: "Summit fever", need: 0, hikes: 0, peaks: 46, what: "Only for 46ers. 5 steps per tap for 30 seconds.", secs: 30, mult: 5, jump: 0 }
  ];
  /** Cheat codes. cheat = it moves you without tapping, so the hike won't count; peaks = real 46 peaks climbed to use it.
   * @type {{ code: string, what: string, cheat: boolean, peaks: number }[]} */
  var CODES = [
    { code: "HELICOPTER", what: "Each use flies you to the next summit.", cheat: true, peaks: 46 },
    { code: "MOOSEJUICE", what: "10 steps per tap.", cheat: true, peaks: 30 },
    { code: "BIGFOOT", what: "Your hiker is twice as tall.", cheat: false, peaks: 0 },
    { code: "BLACKFLIES", what: "A cloud of black flies follows you. Very realistic.", cheat: false, peaks: 0 },
    { code: "PARTYTIME", what: "A summit party every 500 steps.", cheat: false, peaks: 10 }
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
  /** The demo override (a number 0-46), or null to use the log. Only in DEMO mode. */
  function fake() {
    if (!Data.demo) return null;
    var v = localStorage.getItem(FAKE);
    return v === null || v === "" || isNaN(+v) ? null : Math.max(0, Math.min(46, Math.round(+v)));
  }
  /** Real 46 peaks the signed-in hiker has climbed (from the log), or the demo override. */
  function peaks() {
    var f = fake();
    if (f !== null) return f;
    return Data.state.me ? Rules.personStats(Data.state, Data.state.me).count : 0;
  }
  /** @param {{ need: number, hikes?: number, peaks?: number }} u */
  function unlocked(u) { return total() >= u.need && finished() >= (u.hikes || 0) && peaks() >= (u.peaks || 0); }
  /** @param {string} code */
  function codeOf(code) { return CODES.filter(function (k) { return k.code === code; })[0]; }
  /** a code is on when it was typed in AND the hiker still has the peaks for it */
  /** @param {string} code */
  function on(code) { var x = codeOf(code); return look().codes.indexOf(code) >= 0 && !!x && peaks() >= x.peaks; }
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
    var powers = h("div", { class: "gear-list" });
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
        var ok = peaks() >= x.peaks;
        codes.appendChild(h("div", { class: "gear-row" + (ok ? " on" : " locked") }, h("b", null, c),
          h("span", null, ok ? x.what + (x.cheat ? " Hikes with this on don't count." : "") : "Locked until " + needPeaks(x.peaks)),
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
      said.textContent = peaks() >= x.peaks ? c + ": on." : c + ": locked until " + needPeaks(x.peaks);
      draw();
    }
    box.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); enter(); } });
    var body = h("main", { class: "screen hike-pick hike-gear" },
      h("h2", { class: "gear-title" }, "Head"), heads,
      h("h2", { class: "gear-title" }, "Backpack"), packs,
      h("h2", { class: "gear-title" }, "Super powers"), powers,
      h("h2", { class: "gear-title" }, "Cheat codes"),
      h("div", { class: "gear-enter" }, box, h("button", { type: "button", class: "gear-go", onclick: enter }, "Enter")), said, codes,
      demoBox());
    function drawPowers() {
      U.clear(powers);
      POWERS.forEach(function (k) {
        var ok = unlocked(k);
        powers.appendChild(h("div", { class: "gear-row" + (ok ? "" : " locked") }, h("b", null, k.name),
          h("span", null, ok ? k.what + " Once per hike, from the button in the game." :
            k.peaks ? "Unlocks when " + needPeaks(k.peaks) :
            k.hikes ? "Unlocks when you finish a hike." : "Unlocks at " + n(k.need) + " steps (" + n(steps) + " so far)")));
      });
    }
    // DEMO only: pretend a number of the 46 climbed, to show the locks (owner, Dec 11 2026).
    function demoBox() {
      if (!Data.demo) return null;
      var f = fake();
      var num = h("input", { type: "number", class: "gear-fake", min: "0", max: "46", inputmode: "numeric", "aria-label": "Peaks climbed, demo only",
        value: f === null ? "" : String(f), placeholder: String(Data.state.me ? Rules.personStats(Data.state, Data.state.me).count : 0) });
      num.addEventListener("input", function () {
        try { if (num.value === "") localStorage.removeItem(FAKE); else localStorage.setItem(FAKE, num.value); } catch (e) { /* private mode */ }
        draw(); drawPowers();
      });
      return h("div", { class: "gear-demo" }, h("label", null, "Demo only: peaks climbed ", num, " of 46"),
        h("p", null, "Empty = use the log."));
    }
    draw(); drawPowers();
    var top = App.top("Your hiker", "", true);
    top.appendChild(h("a", { class: "hike-x", href: "#hike/pick", "aria-label": "Back to the hike list" }, App.icon("close")));
    return { top: top, body: body };
  }
  /** "Unlocks when you've climbed 23 of the real 46" / "... when you finish the real 46" @param {number} k */
  function needPeaks(k) { return (k >= 46 ? "you finish the real 46" : "you've climbed " + k + " of the real 46") + " (" + peaks() + " so far)."; }
  /** @param {number} x */
  function n(x) { return Math.round(x).toLocaleString("en-US"); }

  return { view: view, look: look, head: head, total: total, addStep: addStep, unlocked: unlocked, on: on, cheatMult: cheatMult, peaks: peaks,
    POWERS: POWERS, CODES: CODES };
})();
