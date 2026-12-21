// @ts-check
// HIKING SIMULATOR: YOUR HIKER'S SETUP, kept on this phone (localStorage): backpack and its colour, accessories,
// Peak Power-ups. The lists are in js/hikeitems.js; the "Pick your hiker" panel is js/hikesheet.js. Owner's requests,
// Dec 11-12 2026:
//  - Your hiker's head is the signed-in hiker's own avatar (no picking someone else any more), or the stick head.
//  - Backpacks and colours unlock with lifetime simulator steps (fanny pack and red free); each pack keeps its own
//    colour. Steps toward unlocks are plain Left/Right steps only, never power-ups (owner, Dec 16 2026).
//  - Accessories and Peak Power-ups unlock by simulator steps, virtual peaks (different peaks summited in the simulator)
//    or real 46 peaks logged, as js/hikeitems.js (or developer mode) says. One accessory per category, 3 Peak Power-ups.
//  - Winter (Dec 21 to Mar 21, the 46er club's winter dates) adds winter accessories and Peak Power-ups.
//  - DEMO mode only: everything unlocked to try out, with switches to see the locks and to try winter.
//  - Kept per person (review, Dec 13 2026): the setup, lifetime steps, virtual peaks and the hike in progress are saved
//    under the signed-in hiker's id, so someone else signing in on the same phone starts fresh (mine()).
var HikeGear = (function () {
  "use strict";
  var KEY = "pb-hiker", TOTAL = "pb-hike-total", FAKE = "pb-hiker-peaks", TOPS = "pb-hike-tops", MAX = 3;
  var ALL = "pb-hiker-all", COLD = "pb-hiker-winter"; // demo switches: unlock everything (default on), winter
  var PACKS = HikeItems.PACKS, COLOURS = HikeItems.COLOURS;

  /** colours = each pack's own colour (owner, Dec 12 2026: "Pack color should only change the selected pack"; missing =
   * red); gear = accessories worn (one per category); on = switch Peak Power-ups turned on; pick = Peak Power-ups chosen
   * (only those show in the game). @typedef {{ pack: string, colours: Record<string, string>, gear: string[], on: string[], pick: string[] }} Look */
  /** The signed-in hiker's own copy of a key (review, Dec 13 2026). Before Dec 13 the keys had no id: the first hiker
   * to open the simulator on this phone takes over what was there. No one signed in: the plain key. @param {string} k */
  function mine(k) {
    var me = Data.state && Data.state.me;
    if (!me) return k;
    var at = k + "." + me;
    try { var old = localStorage.getItem(k); if (old !== null && localStorage.getItem(at) === null) { localStorage.setItem(at, old); localStorage.removeItem(k); } } catch (e) { /* private mode */ }
    return at;
  }
  /** @returns {Look} */
  function look() {
    /** @param {unknown} a */ function list(a) { return Array.isArray(a) ? a.map(String) : []; }
    try {
      var x = JSON.parse(localStorage.getItem(mine(KEY)) || "null");
      if (x && typeof x === "object") {
        var pk = String(x.pack || "fanny");
        /** @type {Record<string, string>} */ var cols = {};
        var had = x.colours && typeof x.colours === "object" ? x.colours : {};
        if (x.colour && !x.colours) had = { [pk]: x.colour }; // the old one colour for every pack: kept for the pack it was on
        Object.keys(had).forEach(function (id) { var hex = String(had[id]); if (COLOURS.some(function (k) { return k.hex === hex; })) cols[id] = hex; });
        return { pack: PACKS.some(function (k) { return k.id === pk && packOpen(k); }) ? pk : "fanny", // a locked pack falls back to the free one
          colours: cols, gear: list(x.gear).slice(0, 12), on: list(x.on), pick: list(x.pick).slice(0, MAX) };
      }
    } catch (e) { /* fall through */ }
    return { pack: "fanny", colours: {}, gear: [], on: [], pick: [] };
  }
  /** @param {Look} l */
  function keep(l) { try { localStorage.setItem(mine(KEY), JSON.stringify(l)); } catch (e) { /* private mode */ } }
  /** @param {string} k */
  function num(k) { return +(localStorage.getItem(k) || 0) || 0; }
  /** @param {string} k @param {string | null} v */
  function put(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  function total() { return num(mine(TOTAL)); }
  function addStep() { put(mine(TOTAL), String(total() + 1)); }
  /** peaks reached in the simulator on this phone (not by Helicopter) @returns {string[]} */
  function tops() { try { var a = JSON.parse(localStorage.getItem(mine(TOPS)) || "[]"); return Array.isArray(a) ? a.map(String) : []; } catch (e) { return []; } }
  /** @param {string} peakId */
  function addSummit(peakId) { var t = tops(); if (t.indexOf(peakId) < 0) put(mine(TOPS), JSON.stringify(t.concat([peakId]))); }
  /** Virtual peaks: different peaks summited in the simulator, on this phone or on finished hikes on the sheet. */
  function vpeaks() {
    /** @type {Record<string, boolean>} */ var got = {};
    tops().forEach(function (p) { got[p] = true; });
    (Data.state.simhikes || []).forEach(function (s) {
      if (s.person !== Data.state.me) return;
      var g = GROUPS.filter(function (x) { return x.id === s.route; })[0];
      if (g) g.peaks.forEach(function (p) { got[p] = true; });
    });
    return Object.keys(got).length;
  }
  /** DEMO only: everything unlocked (on unless switched off) */
  function all() { return (!!Data.demo && localStorage.getItem(ALL) !== "0") || HikeDev.unlockAll(); } // the demo switch, or Developer mode's
  /** Winter: Dec 21 to Mar 21 inclusive, as the 46er club counts it (CLAUDE.md "Winter 46"). DEMO can switch it on. */
  // Winter is OFF altogether for now, snow and winter weather too (owner, Dec 21 2026: "just get rid of the winter for
  // now until I have all the winter accessories done"). Set WINTER back to true to bring it back; the demo switch still
  // turns it on for testing.
  var WINTER = false;
  function winter() {
    if (Data.demo && localStorage.getItem(COLD)) return localStorage.getItem(COLD) === "1";
    if (!WINTER) return false;
    var d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate();
    return md >= 1221 || md <= 321;
  }
  // Winter accessories and Peak Power-ups are OFF for now (owner, Dec 17 2026: "Turn off the winter options for now
  // until I complete that list"): the summer ones stay all year. Winter snow and weather still come in winter. Set
  // WINTER_ITEMS back to true to bring them back.
  var WINTER_ITEMS = false;
  /** winter items stand in for their summer ones right now */
  function swaps() { return WINTER_ITEMS && winter(); }
  /** a pack you may use @param {{ by: UnlockBy, need: number }} k */
  function packOpen(k) { return all() || have(k) >= k.need; }
  /** a pack colour you may use @param {{ need: number }} c */
  function colourOpen(c) { return all() || total() >= c.need; }
  /** The demo override (a number 0-46), or null to use the log. Only in DEMO mode. */
  function fake() {
    if (!Data.demo) return null;
    var v = localStorage.getItem(FAKE);
    return v === null || v === "" || isNaN(+v) ? null : Math.max(0, Math.min(46, Math.round(+v)));
  }
  function logged() { return Data.state.me ? Rules.personStats(Data.state, Data.state.me).count : 0; }
  /** Real 46 peaks the signed-in hiker has logged, or the demo override. */
  function peaks() { var f = fake(); return f !== null ? f : logged(); }
  /** how far along you are toward what unlocks k @param {{ by: UnlockBy }} k */
  function have(k) { return k.by === "steps" ? total() : k.by === "vpeaks" ? vpeaks() : peaks(); }
  /** an accessory or Peak Power-up you may use @param {{ by: UnlockBy, need: number, winter?: boolean }} k */
  function unlocked(k) { return (!k.winter || swaps()) && (all() || have(k) >= k.need); }
  /** "1,000 steps", "1 virtual peak", "3 real peaks", "all 46 real peaks" @param {{ by: UnlockBy, need: number }} k */
  function rule(k) {
    if (k.by === "steps") return n(k.need) + " steps";
    var what = k.by === "vpeaks" ? "virtual peak" : "real peak";
    return k.need >= 46 ? "all 46 " + what + "s" : k.need + " " + what + (k.need === 1 ? "" : "s");
  }
  /** The Peak Power-ups offered right now. In winter a winter one stands in the place of its summer one (swap), with the
   * summer one's unlock, like the accessories. */
  function powers() {
    var cold = swaps();
    return HikeItems.codes().filter(function (k) { return !k.winter && HikeItems.offered(k); }).map(function (k) {
      var w = cold ? HikeItems.POWERS.filter(function (x) { return x.swap === k.id; })[0] : undefined;
      return w ? Object.assign({}, w, { by: k.by, need: k.need }) : k;
    }).map(function (k, i) { return { k: k, i: i }; }).sort(function (a, b) { // 1 real peak, then 2, then 3... (owner, Dec 17 2026: "Make sure the peak power-ups show in the right order")
      var o = { steps: 0, vpeaks: 1, peaks: 2 };
      return o[a.k.by] - o[b.k.by] || a.k.need - b.k.need || a.i - b.i;
    }).map(function (x) { return x.k; });
  }
  /** The accessories offered right now. In winter a winter one stands in the place of its summer one, with the summer
   * one's unlock (as developer mode may have changed it). */
  function gearList() {
    var list = HikeItems.gear(), cold = swaps();
    return list.filter(function (k) { return !k.winter && HikeItems.offered(k); }).map(function (k) {
      var w = cold ? HikeItems.GEAR.filter(function (x) { return x.swap === k.id; })[0] : undefined;
      return w ? Object.assign({}, w, { by: k.by, need: k.need }) : k;
    }).map(function (k) { // a display name from the owner's private sheet, if there is one (SimLines kind "name"; owner, Dec 17 2026)
      var nm = HikeLines.name(k.id);
      return nm ? Object.assign({}, k, { name: nm }) : k;
    });
  }
  // What's open right now, as "kind:name" (owner, Dec 13 2026: "add a little note on screen when new accessory is
  // unlocked"). Packs and colours count too. Nothing when "Unlock everything" is on (demo).
  function opened() {
    if (all()) return [];
    return PACKS.filter(packOpen).map(function (k) { return "Backpack:" + (HikeLines.name(k.id) || k.name); })
      .concat(COLOURS.filter(colourOpen).map(function (c) { return "Pack colour:" + c.name; }))
      .concat(gearList().filter(unlocked).map(function (k) { return "Accessory:" + k.name; }));
  }
  /** Run fn (a step or a summit), then say what it newly unlocked: ["Accessory: Bandana"]. @param {() => void} fn @returns {string[]} */
  function news(fn) {
    var before = opened();
    fn();
    return opened().filter(function (x) { return before.indexOf(x) < 0; }).map(function (x) { return x.replace(":", ": "); });
  }
  /** @param {string} id */
  function power(id) { return HikeItems.POWERS.filter(function (k) { return k.id === id; })[0]; }
  /** The picked Peak Power-ups that are on offer and unlocked right now. A winter code picked in winter, or one that
   * developer mode has since locked, doesn't count against the 3 (review, Dec 13 2026: after Mar 21 those used to fill
   * the slots out of sight, so nothing new could be picked). */
  function picks() { var offer = powers(); return look().pick.filter(function (id) { return offer.some(function (k) { return k.id === id && unlocked(k); }); }); }
  /** unlocked AND chosen, so it shows in the game @param {Power} k */
  function ready(k) { return unlocked(k) && (look().pick.indexOf(k.id) >= 0 || HikeDev.tools()); } // Developer mode's test buttons: every one
  /** a switch Peak Power-up is on when it was turned on AND is ready @param {string} id */
  function on(id) { var k = power(id); return !!k && k.kind === "switch" && ready(k) && look().on.indexOf(id) >= 0; }
  /** an accessory is worn when picked AND unlocked @param {string} id */
  function wearing(id) { var k = gearList().filter(function (x) { return x.id === id; })[0]; return !!k && unlocked(k) && look().gear.indexOf(id) >= 0; }
  /** Turn a switch Peak Power-up on (every other one goes off: only one at a time, owner) or off. @param {string} id @param {boolean} want */
  function setOn(id, want) { var l = look(); l.on = want ? [id] : []; keep(l); }
  /** Pick or drop an accessory ("gear": one per category, a new one replaces the old) or Peak Power-up ("pick": up to 3,
   * owner; false when full). @param {"gear" | "pick"} which @param {string} id @returns {boolean} */
  function toggle(which, id) {
    var l = look(), list = l[which];
    if (list.indexOf(id) >= 0) l[which] = list.filter(function (x) { return x !== id; });
    else if (which === "gear") {
      var cat = catOf(id);
      l.gear = list.filter(function (x) { return catOf(x) !== cat; }).concat([id]);
    } else if (picks().length >= MAX) l[which] = picks().slice(1).concat([id]); // full: the new one goes in and the first one picked drops out (owner, Dec 17 2026)
    else l[which] = picks().concat([id]); // hidden ones (winter codes out of season, locked ones) are let go
    keep(l); return true;
  }
  /** @param {string} id */
  function catOf(id) { var k = HikeItems.GEAR.filter(function (x) { return x.id === id; })[0]; return k ? k.cat : ""; }
  /** @param {string} pack */
  function setPack(pack) { var l = look(); l.pack = pack; keep(l); }
  /** @param {string} hex */
  function setColour(hex) { var l = look(); l.colours[l.pack] = hex; keep(l); }
  /** The worn pack's colour: the one picked for it, else red. @param {Look} [l] @param {string} [pack] another pack's */
  function packColour(l, pack) { var x = l || look(); return x.colours[pack || x.pack] || COLOURS[0].hex; }
  /** the signed-in hiker @returns {Person | undefined} */
  function me() { return Data.state.people.filter(function (p) { return p.id === Data.state.me; })[0]; }
  /** whose name goes on the million dollar check as the payer (developer mode; owner Dec 12 2026) */
  function checkFrom() {
    var id = Data.state.simconfig && Data.state.simconfig.checkFrom, p = Data.state.people.filter(function (x) { return x.id === id; })[0];
    return p ? p.name : "Sparky"; // was "The Management" (owner, Dec 17 2026: "Replace the management with Sparky")
  }
  /** this hiker's bike pedal is broken (developer mode; owner Dec 12 2026) */
  /** the signed-in hiker can't use sunglasses (owner, Dec 16 2026; who it is is set in developer mode, on the private sheet) */
  function noShades() { var c = Data.state.simconfig; return !!c && !!c.noShades && c.noShades.indexOf(Data.state.me) >= 0; }
  function bikeBroken() { var c = Data.state.simconfig; return !!c && !!c.bikeBroken && c.bikeBroken.indexOf(Data.state.me) >= 0; }

  // The head picture for the canvas: the signed-in hiker's own (owner, Dec 12 2026: "the avatar is based on who is
  // signed in"), loaded once. null while loading, or for the stick head.
  /** @type {HTMLImageElement | null} */ var headImg = null;
  var headFor = "", round = false;
  /** @param {() => void} [ready] called once the picture has loaded, to redraw */
  function head(ready) {
    var p = me();
    if (!p) return null;
    if (headFor === p.id) return headImg && headImg.complete && headImg.naturalWidth ? { img: headImg, round: round } : null;
    headFor = p.id; headImg = null;
    var cut = Photos.find(p.id, "head"), prof = Photos.find(p.id, "profile");
    var demo = /^img\/crew-demo\/[a-z0-9-]+\.jpg$/.test(p.pic || "") ? p.pic || "" : "";
    var want = p.id;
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
  // The baby in the baby carrier pack (owner, Dec 18 2026: "Add baby carrier backpack with [a crew member] inside"). Who it is
  // comes from the private sheet, never this public code: the crew member whose first name is in the carrier's
  // SimLines name row ("carrier: ..."; any word of their name or trail name). Their head cut-out (or profile photo) is the baby's face; null until it has
  // loaded, or if there's no row or no photo (a drawn baby face then).
  /** @type {HTMLImageElement | null} */ var babyImg = null;
  var babyFor = "", babyRound = false, babyRetry = 0;
  function babyHead() {
    var nm = " " + HikeLines.name("carrier").toLowerCase().replace(/[^a-z0-9]+/g, " ") + " ";
    if (nm.trim() === "") return null;
    // any word of a crew member's name or trail name (3+ letters, not "baby" or "carrier") written in the row
    /** @param {Person} x */
    function named(x) {
      return (String(x.name || "") + " " + String(x.trail || "")).toLowerCase().split(/[^a-z0-9]+/).some(function (w) {
        return w.length > 2 && ["baby", "carrier", "with", "the"].indexOf(w) < 0 && nm.indexOf(" " + w + " ") >= 0;
      });
    }
    var p = Data.state.people.filter(named)[0];
    if (!p) return null;
    if (babyFor === p.id && (babyImg || performance.now() < babyRetry)) return babyImg && babyImg.complete && babyImg.naturalWidth ? { img: babyImg, round: babyRound } : null;
    babyFor = p.id; babyImg = null; babyRetry = performance.now() + 15000; // try again in 15 s if it didn't load (no signal)
    var cut = Photos.find(p.id, "head"), prof = Photos.find(p.id, "profile"), want = p.id;
    /** @param {string} u @param {boolean} r */
    function use(u, r) { var img = new Image(); img.onload = function () { if (babyFor === want) { babyImg = img; babyRound = r; } }; img.src = u; }
    if (cut) Photos.url(cut).then(function (u) { use(u, false); }).catch(function () {});
    else if (prof) Photos.url(prof).then(function (u) { use(u, true); }).catch(function () {});
    else if (/^img\/crew-demo\/[a-z0-9-]+\.jpg$/.test(p.pic || "")) use(p.pic || "", true); // demo mode's made-up crew
    return null;
  }
  /** @param {number} x */
  function n(x) { return Math.round(x).toLocaleString("en-US"); }

  return { news: news, look: look, mine: mine, picks: picks, head: head, babyHead: babyHead, total: total, addStep: addStep, addSummit: addSummit, vpeaks: vpeaks, peaks: peaks, fake: fake, logged: logged,
    power: power, powers: powers, gearList: gearList, unlocked: unlocked, ready: ready, on: on, setOn: setOn, wearing: wearing, toggle: toggle,
    setPack: setPack, setColour: setColour, packOpen: packOpen, colourOpen: colourOpen, packColour: packColour, winter: winter, all: all, rule: rule, have: have,
    me: me, checkFrom: checkFrom, bikeBroken: bikeBroken, noShades: noShades, put: put, MAX: MAX, keys: { ALL: ALL, COLD: COLD, FAKE: FAKE } };
})();
