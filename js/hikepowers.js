// @ts-check
// HIKING SIMULATOR: PEAK POWER-UPS IN THE GAME (owner, Dec 12 2026). The buttons under the step buttons, one per Peak Power-up
// picked on the "Pick your hiker" panel (up to 3; js/hikegear.js, list in js/hikeitems.js), and what they do:
//  - Only one on at a time (owner): turning one on turns the others off.
//  - Every one lasts 7 seconds, then recharges for 7 seconds (HikeItems.S, HikeItems.WAIT; 7 and 7 since Dec 17 2026; rides 5 and 5, HikeItems.RIDE_S) (owner, Dec 12 2026; since Dec 17 2026 the switches, the
//    rides and the Helicopter too: "All peak power-ups last 5 seconds and then take 5 seconds to recharge."). The button is its own loading bar
//    (owner: "Turn the button into a loading bar"): black running out while it's on, grey filling up while it recharges.
//  - Boosts: more steps a tap (Bigfoot, Second wind, Angry bear, gummy worms...). Rides: the Friendly stranger's
//    piggyback, the Helicopter. Hold (Moose friend, Car): you move only while you hold the button down. Pedal (Bike):
//    a Pedal button takes the place of the step buttons.
//  - Skis (an accessory, winter): a Ski button you hold down to glide; uphill you slide backwards (owner).
//  - Step limit (owner, Dec 17 2026; was 50 for all, then "Rethink the 50-step limit"): a ride carries you 100 steps
//    over its whole 7 s (the Helicopter too); a hold one goes at most 20 steps a second, so holding for the whole 7 s
//    gets the 100. Tapping ones (boosts, switches, pedals, boards) have no limit and run their whole 7 s. Recharge 7 s.
//    Every ride starts and ends on the ground (js/hikerides.js env).
//  - Pick, then go (owner, Dec 17 2026: "small buttons should only select that Power Up, but to start it, there should
//    be a button above ... like pedal for the bike or hop for the bunny. Or, for Friendly Stranger, a Get a Ride
//    button"): a small button only selects; the big "go" button above Left / Right starts the selected one, with its
//    own word (ACT below; Claude's words except Pedal, Hop and Get a ride). Hold ones: hold the go button.
// The game (js/screens/hike.js) hands over its draw / move / tap / save / finish with bind().
var HikePowers = (function () {
  "use strict";
  var h = U.h, WIND_BACK = 15, SLIDE_GRADE = 10, CAP = 100, PEDAL_MS = 300, WHEELIE_TURNS = 4, WHEELIE_RATE = 5, FALL_MS = 1400; // FALL_MS = falling off the unicycle (Claude's timing)
  // owner, Dec 17 2026: "Rethink the 50-step limit. I'm just trying to make these not too overpowered. But stuff like
  // giant mode, it should still last 5 seconds. Maybe we'll just make the recharge longer, like a 10-second recharge."
  // Tapping ones (Giant, Bigfoot, Bunny hop, boards...) have no step limit and run their whole 7 s; rides and
  // hold-the-button ones (no tapping) go CAP = 100 steps over their 7 s (100 = Claude's pick); recharge is 7 s. // PEDAL_MS = a half turn of the cranks
  // The go button's word for each Peak Power-up (owner's, Dec 17 2026: Pedal, Hop, Get a ride, Light the fuse, Hit the
  // gas, Take off, Gallop, Mow, Launch, Jump, Spin, Boing, Push, Eat gummy worms; the rest Claude's).
  /** @type {Record<string, string>} */
  var ACT = { bunny: "Hop", bigfoot: "Stomp", moonwalk: "Moonwalk",
    tiny: "Shrink", tent: "Pitch the tent", jetpack: "Blast off", angry: "Run!", giant: "Grow", magic: "Get a ride",
    sloth: "Slow down", pogo: "Boing", tramp: "Bounce", bike: "Pedal", zip: "Zip", skate: "Hop on", bushwhack: "Bushwhack", blades: "Lace up",
    moosey: "Gallop", jump: "Jump", speed: "Speed walk", sugar: "Eat gummy worms", ninja: "Spin", cannon: "Light the fuse", glider: "Take off",
    horse: "Gallop", hotair: "Fire the burner", car: "Hit the gas", uni: "Pedal", rocket: "Launch",
    goat: "Climb", teleport: "Teleport", gravity: "Float", mule: "Giddy up", trex: "Stomp along", mower: "Mow",
    golf: "Drive", parade: "Ride", eagle: "Fly", warp: "Warp", dragon: "Fly", ufo: "Beam me up",
    board: "Strap in", skates: "Lace up", slide: "Sit down", sled2: "Hit the throttle",
    scooter: "Hop on", dirtbike: "Rev it", atv: "Hit the throttle", boat: "Full throttle", jet: "Launch",
    calves: "Calf raises", heli: "Call the helicopter" };
  /** @param {Power} k */
  var HOPS = ["bunny", "pogo", "tramp", "ninja"]; // one action button you tap for each hop, boing, bounce or spin (Spin, was Ninja: owner, Dec 17 2026: "just have one action button that is called Spin")
  /** @param {Power} k */
  function act(k) { return ACT[k.id] || (k.kind === "hold" ? "Hold to go" : "Go"); }
  /** the selected Peak Power-up, if any (none to start with: you walk until you pick one) @param {Parts} p @param {Power[]} mine */
  function selected(p, mine) {
    var id = p.game.sel;
    return mine.filter(function (k) { return k.id === id; })[0];
  }
  /** first = the first hop, boing, spin or stride when the action button starts one of those
   * @typedef {{ draw: (p: Parts) => void, move: (p: Parts, k: number) => void, tap: (p: Parts, k: number) => void, save: (g: Game) => void, finish: (p: Parts) => void, first: (p: Parts, id: string) => void }} Ctl */
  /** @type {Ctl | null} */ var ctl = null;
  /** @param {Ctl} c */
  function bind(c) { ctl = c; }
  /** @returns {Ctl} */
  function C() { if (!ctl) throw new Error("HikePowers not bound"); return ctl; }

  /** a speed boost is running @param {Game} game */
  function live(game) { return !!(game.boostEnd && game.boostEnd > Date.now()); }
  /** You're doing something other than walking: a boost, a ride, holding, pedalling or skiing (owner, Dec 12 2026:
   * "Only interact with the other hiker or animals when you are walking"). @param {Parts} p */
  function busy(p) { return live(p.game) || !!p.carry || !!p.pedal || !!p.ski || !!p.float || !!p.deck; }
  /** Any Peak Power-up going, switches (Tiny mode, Moonwalk, Bunny hop...) included: no hiker or animal stops you then
   * (owner, Dec 17 2026). @param {Parts} p */
  function using(p) { return busy(p) || HikeItems.POWERS.some(function (k) { return k.kind === "switch" && HikeGear.on(k.id); }); }
  /** Held in place: under an avalanche (you dig your way out) or a hiker or bear is asking you something. No Peak Power-up
   * or Ski starts then (review, Dec 13 2026: the car, moose, bike, hop and skis used to carry you off still buried,
   * and a ride could leave the question hanging). @param {Parts} p */
  function held(p) { return HikeDisaster.stuck() || !!p.meet; }

  /** Is k going right now? @param {Parts} p @param {Power} k */
  function onNow(p, k) {
    var game = p.game;
    return k.kind === "switch" ? HikeGear.on(k.id) : (live(game) && game.boostId === k.id) || (!!p.carry && p.carry.id === k.id) || (!!p.pedal && p.pedal.id === k.id) || (!!p.deck && p.deck.id === k.id && p.deck.end > 0);
  }
  // Which buttons sit where Left / Right are (owner, Dec 17 2026: "When a peak power ... that has a specific action
  // button (hop) is selected within the game screen, replace the left right step button with that action button ...
  // Keep the main action button on the same space as the left right buttons. If a peak power has more than one action
  // button option stack them above."):
  //  walk   = Left and Right (nothing selected; or a walking one is going: Tiny, Giant, Bigfoot, Ninja's two Spins,
  //           Speed walker, Gravity off's kicks)
  //  single = the selected one's action button in their place (ready: black; recharging: its loading bar; going: Hop,
  //           Boing, or held for a hold one; a ride shows its bar)
  //  pedal  = the two pedals, Wheelie stacked above (Bike)
  //  deck   = Pump / Push or Left and Right, with Coast and Trick stacked above (boards, skates, scooter)
  // Tap the selected one again to put it away and walk (Claude's call).
  // Ones you walk with keep Left / Right as their action buttons (owner, Dec 17 2026: "moonwalk uses the left right
  // buttons so when it is selected ... load the graphic (turn the hiker around) but the action buttons do not change"):
  // Moonwalk, Tiny, Giant, Slow mode, Bigfoot, Ninja, Speed walker. Bunny hop and the pogo stick have their own Hop / Boing.
  /** @param {Power} k */
  function walkType(k) { return (k.kind === "switch" || k.kind === "boost") && HOPS.indexOf(k.id) < 0; }
  /** @param {Parts} p @param {Power | undefined} sel @param {string} ph */
  function feetStyle(p, sel, ph) {
    if (!sel || walkType(sel)) return "walk";
    if (ph === "rest") return "single";
    if (sel.kind === "deck") return "deck";
    if (sel.kind === "pedal") return "pedal"; // Bike / Unicycle: the pedals (and Wheelie) show as soon as it's picked; the first pedal starts it
    if (ph !== "run") return "single";
    if (sel.kind === "hold" || sel.kind === "ride") return p.carry && p.carry.kind === "gravity" ? "walk" : "single";
    if (HOPS.indexOf(sel.id) >= 0) return "single";
    return "walk";
  }

  // The step buttons' state, and the Peak Power-up buttons. Cheap to call often: it only rebuilds when something changed.
  /** @param {Parts} p */
  function buttons(p) {
    endSwitch(p);
    var game = p.game, wait = game.wait || {}, now = Date.now();
    var mine = HikeGear.powers().filter(function (k) { return HikeGear.ready(k); }); // unlocked and picked
    /** @param {Power} k */
    function isOn(k) { return onNow(p, k); }
    /** "run" = going, "rest" = recharging, "" = ready @param {Power} k */
    function phase(k) { return isOn(k) ? "run" : (wait[k.id] || 0) > now ? "rest" : ""; }
    var sel = /** @type {Power | undefined} */ (selected(p, mine));
    // Run out: it's put away, Left / Right come back, and it recharges on its small button; tap it again to pick it
    // (owner, Dec 17 2026: "once the action button is depleted, just bring up the left, right, walk buttons again, and
    // show the reload on the small peak power up button ... and it has to be reselected").
    if (sel && phase(sel) === "rest") { game.sel = undefined; sel = undefined; C().save(game); }
    var ph0 = sel ? phase(sel) : "", style = feetStyle(p, sel, ph0);
    // boards and skates: picking one puts you on it (owner's note: "Turn on with the small button"); its 5 s start with
    // your first push, coast or trick. Picking something else takes you off again if you hadn't started.
    if (p.deck && !p.deck.end && (!sel || sel.id !== p.deck.id)) p.deck = undefined;
    if (sel && style === "deck" && !p.deck && ph0 === "") HikeDeck.arm(p, sel);
    HikeDeck.paint(p); // on a board or skates: their own buttons (js/hikedeck.js)
    if (p.feet) {
      var next = game.foot === "L" ? "R" : game.foot === "R" ? "L" : "";
      var dig = HikeDisaster.stuck(); // under an avalanche the step buttons dig (js/hikedisaster.js)
      var sel0 = selected(p, HikeGear.powers().filter(function (k) { return HikeGear.ready(k); }));
      p.feet.querySelectorAll("[data-foot]").forEach(function (b) {
        b.classList.toggle("next", !dig && !!next && b.getAttribute("data-foot") === next);
        var say = dig ? "Dig" : p.deck && p.deck.held === b.getAttribute("data-foot") ? "Coast" : b.getAttribute("data-foot") === "L" ? "Left" : "Right"; // skates held: Coast (owner, Dec 20 2026). Ninja: two Spin buttons (owner, Dec 17 2026)
        var lbl = b.querySelector(".hike-lbl") || b;
        if (lbl.textContent !== say) lbl.textContent = say;
      });
      p.feet.classList.toggle("hopping", false); // Hop and Boing are the action button now
      p.feet.classList.toggle("act-single", style === "single");
      p.feet.classList.toggle("pedalling", style === "pedal" || (!!p.pedal && style === "walk")); // Bike: Left and Right pedals
      var nextPedal = p.pedal ? (p.pedal.side === "L" ? "R" : "L") : style === "pedal" && ph0 === "" ? "both" : ""; // picked and charged: both black
      p.feet.querySelectorAll("[data-pedal]").forEach(function (b) { b.classList.toggle("next", nextPedal === "both" || b.getAttribute("data-pedal") === nextPedal); });
      p.feet.classList.toggle("skis", HikeGear.wearing("skis") && style === "walk" && !p.pedal);
      // a walking one picked: Left and Right go black when it's charged and waiting (owner, Dec 17 2026). The loading
      // bar stays on the small Peak Power-up button only (owner, Dec 17 2026: "keep the loading bar within just the peak
      // power selection button").
      p.feet.classList.toggle("pw-ready", !!sel && walkType(sel) && ph0 === "");
      // a walking one going (Moonwalk, Tiny, Giant...): its draining bar sits behind Left and Right, which are its
      // buttons (owner, Dec 17 2026: "Items like Moonwalk that use the left-right buttons still need to have a
      // depletion bar. Either layer it behind the left-right buttons or replace the small button with it.")
      // Skates (Left / Right are strides) get it the same way; the pedals of the Bike and Unicycle too (owner, Dec 19 2026:
      // "Check that all of the peak power-ups have a discharge bar right now. The bike doesn't show that it is being used up")
      var skating = !!sel && sel.kind === "deck" && !!p.deck && !!p.deck.end && HikeDeck.style(p.deck.look) === "skate";
      var ws = sel && ph0 === "run" && ((walkType(sel) && style === "walk") || skating || (!!p.carry && p.carry.kind === "gravity")) ? sel : undefined, walkRun = !!ws; // Gravity off: Left / Right kick your legs, so its bar is there
      var ps = sel && ph0 === "run" && sel.kind === "pedal" && !!p.pedal ? sel : undefined;
      p.feet.classList.toggle("pd-run", !!ps);
      p.feet.querySelectorAll(".hike-pedal").forEach(function (b) {
        var f0 = b.querySelector(".hike-fill");
        if (!ps) { if (f0) f0.remove(); return; }
        var tag = ps.id + endOf(p, ps);
        if (f0 && f0.getAttribute("data-for") === tag) return;
        if (f0) f0.remove();
        if (!b.querySelector(".hike-lbl")) { var t = b.textContent || ""; b.textContent = ""; b.appendChild(h("span", { class: "hike-lbl" }, t)); }
        var nf = h("span", { class: "hike-fill", "aria-hidden": "true", "data-for": tag });
        b.insertBefore(nf, b.firstChild); paintBar(p, ps, nf, "run", now);
      });
      p.feet.classList.toggle("pw-run", walkRun);
      p.feet.classList.toggle("slow", HikeGear.on("sloth")); // Slow mode: the feet fade from one to the other (css/hike.css)
      p.feet.querySelectorAll(".hike-foot").forEach(function (b) {
        var f0 = b.querySelector(".hike-fill");
        if (!ws) { if (f0) f0.remove(); return; }
        var tag = ws.id + endOf(p, ws);
        if (f0 && f0.getAttribute("data-for") === tag) return; // already draining for this run
        if (f0) f0.remove();
        var nf = h("span", { class: "hike-fill", "aria-hidden": "true", "data-for": tag });
        b.insertBefore(nf, b.firstChild); paintBar(p, ws, nf, "run", now);
      });
      // Extra buttons (Trick / Coast, Wheelie) sit in one row over the bottom of the picture, where Customize and
      // Developer mode are (hidden meanwhile), so the picture never changes size (owner, Dec 17 2026: "When you add
      // more buttons, like for rollerblade, don't squish the hiker flat").
      var dirt = !!sel && sel.id === "dirtbike"; // its Jump button shows as soon as it's picked, awake while riding (hidden extra 6)
      p.feet.classList.toggle("dirt", dirt);
      var jb = /** @type {HTMLButtonElement | null} */ (p.feet.querySelector(".hike-jump")); if (jb) jb.disabled = !(p.carry && p.carry.kind === "dirtbike");
      p.feet.classList.toggle("extras", !!p.deck || dirt || (style === "pedal" && !!sel && (sel.look || "bike") === "bike"));
    }
    if (!p.powers) return;
    var box = p.powers, blocked = !!p.carry || !!p.float || !!p.pedal || (!!p.deck && !!p.deck.end) || held(p);
    var want = mine.map(function (k) { return k.id + (isOn(k) ? "+" : "") + phase(k); }).join(",") + (p.carry || p.float || p.pedal ? ",busy" : "") + (held(p) ? ",held" : "") +
      (p.deck ? ",deck" + (p.deck.end ? "on" : "") : "") + ",sel=" + (sel ? sel.id : "") + ",st=" + style + (p.pedal && p.pedal.turn >= WHEELIE_TURNS ? ",wh" : "");
    if (box.dataset.want === want) return; // nothing changed: leave the buttons alone (the bars move by CSS)
    box.dataset.want = want;
    var x = box.scrollLeft; // the test row (Developer mode) keeps its place as the buttons are rebuilt
    box.classList.toggle("all", HikeDev.tools());
    U.clear(box);
    mine.forEach(function (k) { // small buttons: tap to select, tap again to put it away (owner, Dec 17 2026); selected = black
      var on = isOn(k), ph = phase(k), isSel = !!sel && sel.id === k.id;
      // the small button shows only the recharge, in black (the run's bar is on the action button; owner, Dec 17 2026)
      var fill = h("span", { class: "hike-fill", "aria-hidden": "true" });
      var b = h("button", { type: "button", class: "hike-power no-swipe" + (on ? " on" : "") + (ph ? " " + ph : "") + (isSel ? " sel" : ""),
        "aria-pressed": String(isSel) }, fill, h("span", { class: "hike-lbl" }, k.name));
      if (ph === "rest") paintBar(p, k, fill, ph, now);
      b.addEventListener("click", function () {
        // tapped while it's going: it stops now, wherever you are, and its recharge starts (owner, Dec 19 2026: "I need to
        // be able to turn the scooter off", then "make sure you can turn on and off every peak power up")
        if (isOn(k)) { if (k.kind === "switch") stopSwitch(p.game); halt(p); p.game.sel = k.id; }
        // picked a different one: whatever else is going stops at once and recharges (owner, Dec 20 2026: "when you have
        // three peak powers on screen, if you select a different one, it turns the others off right away")
        else if (mine.some(function (o) { return o.id !== k.id && isOn(o); })) {
          if (mine.some(function (o) { return o.kind === "switch" && isOn(o); })) stopSwitch(p.game);
          halt(p);
        }
        p.game.sel = p.game.sel === k.id ? undefined : k.id; C().save(p.game); C().draw(p);
      });
      box.appendChild(b);
    });
    box.scrollLeft = x;
    // The action button: where Left / Right are (single), or stacked above the pedals as Wheelie; its own 5 s bars.
    var go = p.go;
    if (!go) return;
    // Bike: Wheelie stacked above the pedals from the moment it's picked (owner, Dec 17 2026: "Bike, pedal, and wheelie
    // should both appear. If you're going to wheelie, though, you have to pedal first, so don't make that button on
    // until you pedal a little bit"): it wakes up after WHEELIE_TURNS pedals (Claude's number).
    var wheel = style === "pedal" && (sel ? sel.look || "bike" : "") === "bike", wheelOk = wheel && !!p.pedal && p.pedal.turn >= WHEELIE_TURNS;
    go.hidden = !sel || !(style === "single" || wheel);
    if (go.hidden || !sel) return;
    var hold0 = sel.kind === "hold", hop = HOPS.indexOf(sel.id) >= 0 && ph0 === "run";
    U.clear(go);
    var gofill = h("span", { class: "hike-fill", "aria-hidden": "true" }); // its loading bar too (owner, Dec 17 2026: "Let's try putting the loading bar back on the action button")
    go.append(gofill, h("span", { class: "hike-lbl" }, wheel ? "Wheelie" : act(sel)));
    if (!wheel) paintBar(p, sel, gofill, ph0, now); // keeps its word while going (owner, Dec 17 2026: "Keep it as run")
    go.className = "hike-go no-swipe" + (wheel ? (wheelOk ? " ready" : "") : ph0 ? " " + ph0 : " ready") + (hold0 || wheel ? " hold" : "") + (wheel ? " extra" : "");
    go.dataset.id = sel.id;
    /** @type {HTMLButtonElement} */ (go).disabled = wheel ? !wheelOk : !hop && (ph0 === "rest" || (ph0 === "run" && !hold0) || (blocked && !isOn(sel)));
  }
  /** A Left / Right tap with a walking one picked and charged: it starts, and the tap is its first step (js/screens/hike.js).
   * @param {Parts} p */
  function walkStart(p) {
    var sel = selected(p, HikeGear.powers().filter(function (k) { return HikeGear.ready(k); }));
    if (!sel || !walkType(sel) || onNow(p, sel) || held(p) || busy(p) || ((p.game.wait || {})[sel.id] || 0) > Date.now()) return;
    use(p, sel);
  }
  /** a button's loading bar for its phase @param {Parts} p @param {Power} k @param {HTMLElement} fill @param {string} ph @param {number} now */
  function paintBar(p, k, fill, ph, now) {
    var wait = p.game.wait || {};
    if (ph === "run") bar(fill, k.kind === "ride" ? (k.ride ? k.ride.secs : HikeHeli.S) * 1000 : k.secs * 1000, endOf(p, k) - now, true);
    if (ph === "rest") bar(fill, HikeItems.waitOf(k.id) * 1000, (wait[k.id] || 0) - now, false);
  }
  /** what the go button does when pressed (hold ones) or tapped (the rest) @param {Parts} p @param {boolean} down pointerdown
   * @param {number} [pid] the finger holding it (another finger tapping Jump doesn't let go) */
  function goPress(p, down, pid) {
    if (p.pedal && p.pedal.look === "bike") { // the go button is Wheelie while you bike: hold it (owner, Dec 17 2026)
      var pd = p.pedal;
      if (down && !pd.wheelie) { pd.wheelie = true; HikeSecrets.wheelie(pd); var c = C(); // 5 in one ride: the animals cheer (js/hikesecrets.js)
        window.addEventListener("pointerup", function () { pd.wheelie = false; c.draw(p); }, { once: true });
        (function frame() { if (!p.scene.isConnected || !pd.wheelie || p.pedal !== pd) return; c.draw(p); requestAnimationFrame(frame); })(); }
      return;
    }
    var id = p.go && p.go.dataset.id, k = HikeGear.powers().filter(function (x) { return x.id === id; })[0];
    if (!k || (k.kind === "hold") !== down) return;
    if (down) { press(p, k, pid); return; }
    if (onNow(p, k)) { if (HOPS.indexOf(k.id) >= 0) C().first(p, k.id); return; } // going: the button is Hop / Boing
    use(p, k);
    if (onNow(p, k) && HOPS.concat(["ninja", "speed"]).indexOf(k.id) >= 0) C().first(p, k.id); // the first hop, boing, spin or stride comes with it
  }
  /** when k's run ends (ms) @param {Parts} p @param {Power} k */
  function endOf(p, k) { return k.kind === "switch" ? p.game.swEnd || 0 : p.deck && p.deck.id === k.id ? p.deck.end : p.carry && p.carry.id === k.id ? p.carry.end : p.pedal ? p.pedal.end : p.game.boostEnd || 0; }
  // A switch's 5 seconds are up (checked 4 times a second by the game, and on opening it): it goes off.
  /** @param {Parts} p */
  function endSwitch(p) {
    var g = p.game;
    if (!g.swId) { if (HikeGear.look().on.length) HikeGear.setOn("", false); return; } // left on from before Dec 17 2026: off
    if ((g.swEnd || 0) > Date.now()) return;
    if (HikeGear.on(g.swId)) { HikeGear.setOn("", false); if (ctl) { C().draw(p); } }
    g.swId = undefined; g.swEnd = undefined; if (ctl) C().save(g);
  }
  /** a switch ends early (another Peak Power-up was started): its recharge starts now @param {Game} game */
  function stopSwitch(game) {
    if (!game.swId) return;
    var now = Date.now();
    if ((game.swEnd || 0) > now) rest(game, game.swId, now);
    HikeGear.setOn("", false); game.swId = undefined; game.swEnd = undefined;
  }
  // The loading bar: a CSS animation over total ms with ms still to go (drain = running out, else filling up).
  /** @param {HTMLElement} fill @param {number} total @param {number} ms @param {boolean} drain */
  function bar(fill, total, ms, drain) {
    fill.classList.add(drain ? "drain" : "load");
    fill.style.animationDuration = total + "ms";
    fill.style.animationDelay = -Math.max(0, Math.min(total, total - ms)) + "ms";
  }

  // Tapping a Peak Power-up: everything else goes off first (one at a time).
  /** @param {Parts} p @param {Power} k */
  function use(p, k) {
    var game = p.game, c = C();
    if (held(p)) return; // buried or being asked
    if ((game.wait && (game.wait[k.id] || 0) > Date.now())) return; // still recharging
    if (p.deck && !p.deck.end) p.deck = undefined; // got on a board but didn't go: off again
    if (k.kind === "deck") { HikeDeck.arm(p, k); return; } // boards, skates, the scooter (js/hikedeck.js)
    if (k.kind === "switch") { // on for 5 seconds, then off and recharging (owner, Dec 17 2026)
      if (HikeGear.on(k.id)) return;
      stopBoost(game); stopSwitch(game);
      HikeGear.setOn(k.id, true); begin(game, k.id);
      game.swId = k.id; game.swEnd = Date.now() + k.secs * 1000;
      rest(game, k.id, game.swEnd);
      c.save(game); c.draw(p);
      return;
    }
    if (k.id === "bike" && HikeGear.bikeBroken()) { // owner, Dec 12 2026 (who it is is set in developer mode, not here)
      var close = HikeSheet.pop("Bike", h("div", null, h("p", null, "Sorry, you have to talk to your landlord and then get the pedal fixed first."),
        h("button", { type: "button", class: "btn wide", onclick: function () { close(); } }, "OK")));
      return;
    }
    stopSwitch(game); stopBoost(game); begin(game, k.id);
    if (k.id === "heli") heli(p);
    else if (k.ride) carry(p, k.ride.kind, k.id, Math.min(CAP, k.ride.steps), k.ride.secs); // 100 steps, the whole 5 s ride
    else if (k.kind === "pedal") pedal(p, k);
    else { // a speed boost: k.mult steps a tap for k.secs, then the recharge
      game.boost = k.mult; game.boostId = k.id; game.boostEnd = Date.now() + k.secs * 1000;
      rest(game, k.id, game.boostEnd);
      var t = setInterval(function () { if (!live(game)) { clearInterval(t); c.draw(p); } }, 250); // the Angry bear goes when it ends
    }
    c.save(game); c.draw(p);
  }
  /** end a running speed boost now (its recharge starts now) @param {Game} game */
  function stopBoost(game) {
    if (!live(game) || !game.boostId) return;
    game.boostEnd = Date.now(); rest(game, game.boostId, game.boostEnd);
  }
  /** @param {Game} game @param {string} id @param {number} from when it ended (ms) */
  function rest(game, id, from) { game.wait = Object.assign({}, game.wait || {}); game.wait[id] = from + HikeItems.waitOf(id) * 1000; }
  // The step limit for rides and holds (CAP above). puId / puFrom = the Peak Power-up last started and the step it started on.
  /** @param {Game} game @param {string} id */
  function begin(game, id) { game.puId = id; game.puFrom = game.steps; }
  /** is the last-started Peak Power-up still going? @param {Parts} p */
  function active(p) {
    var g = p.game, id = g.puId;
    if (!id) return false;
    return (live(g) && g.boostId === id) || (!!p.carry && p.carry.id === id) || (!!p.pedal && p.pedal.id === id) || (g.swId === id && HikeGear.on(id)) || (!!p.deck && p.deck.id === id && p.deck.end > 0);
  }
  /** steps it can still move you (Infinity when none is going) @param {Parts} p */
  function room(p) { return active(p) && capped(p.game.puId) ? Math.max(0, CAP - (p.game.steps - (p.game.puFrom || 0))) : Infinity; }
  /** only rides and holds have a step limit; tapping ones just run their 5 s @param {string | undefined} id */
  function capped(id) { var k = HikeItems.POWERS.filter(function (x) { return x.id === id; })[0]; return !!k && (k.kind === "ride" || k.kind === "hold"); }
  /** after a tap: used up its steps? Then it ends now and its recharge starts. @param {Parts} p */
  function capCheck(p) {
    if (!active(p) || room(p) > 0) return;
    halt(p); stopSwitch(p.game);
    C().draw(p);
  }

  // End whatever Peak Power-up is moving you, now (js/screens/hike.js: you reached a summit). Its recharge starts now.
  /** @param {Parts} p */
  function halt(p) {
    var now = Date.now();
    stopBoost(p.game);
    if (p.carry) { rest(p.game, p.carry.id, now); p.carry = undefined; }
    if (p.pedal) { rest(p.game, p.pedal.id || "bike", now); p.pedal = undefined; }
    if (p.ski) p.ski = false;
    if (p.deck) { if (p.deck.end) rest(p.game, p.deck.id, now); p.deck = undefined; }
    p.holding = false;
    C().save(p.game);
  }
  // Carried along n steps in secs seconds: the Friendly stranger, a bear (js/hikemeet.js), the Helicopter
  // (js/hikeheli.js says when in its flight the steps go by). Taps do nothing meanwhile.
  /** @param {Parts} p @param {string} kind @param {string} id @param {number} n @param {number} secs */
  function carry(p, kind, id, n, secs) {
    var t0 = performance.now(), from = p.game.steps, c = C();
    var to = Math.min(p.r.steps, from + n); // where it lands (the zipline's cable is anchored there)
    var unsteer = HikeRides.flies(kind) ? steerBy(p.scene) : function () { /* nothing to undo */ }; // fliers: drag up and down
    p.carry = { kind: kind, id: id, frac: 0, end: Date.now() + secs * 1000, from: from, to: to };
    var end = p.carry.end, blown = 0, last = t0, flying = HikeRides.flies(kind) || kind === "heli";
    (function frame() {
      if (!p.carry || p.carry.end !== end) { unsteer(); c.draw(p); return; } // stopped at a summit (halt)
      if (!p.scene.isConnected) { // left the screen mid-ride: you still get the whole ride, then the recharge (review, Dec 13 2026)
        var rest0 = Math.min(p.r.steps, from + n) - p.game.steps;
        if (rest0 > 0) c.move(p, rest0); // still carried, so no pop-ups; the finish waits for the game to open again
        unsteer(); p.carry = undefined; rest(p.game, id, Date.now()); c.save(p.game); return;
      }
      var f = Math.min(1, (performance.now() - t0) / (secs * 1000)), go = kind === "heli" ? HikeHeli.go(f) : HikeRides.fired(kind, f); // the cannon: nowhere till it fires; rocket shoes: only while up
      p.carry = { kind: kind, id: id, frac: f, end: end, from: from, to: to };
      // Flying in the wind (wind, blizzard, hurricane): blown backwards, WIND_BACK steps a second at full strength, so a
      // whole flight in a full gale ends up behind where it started (owner, Dec 19 2026: "flight items during windstorms
      // should be blown backwards"; the rate is Claude's)
      var tn = performance.now();
      if (flying) { var wx = HikeWeather.at(HikeSim.at(p.r, p.game.steps).mi * 5280, HikeGear.winter()); if (HikeWeather.windy(wx)) blown += WIND_BACK * wx.k * (tn - last) / 1000; }
      last = tn;
      var want = Math.max(0, Math.min(p.r.steps, from + Math.round(n * go - blown)));
      if (want > p.game.steps || (blown && want < p.game.steps)) c.move(p, want - p.game.steps); else c.draw(p); // only the wind takes you back
      if (f < 1) { requestAnimationFrame(frame); return; }
      unsteer(); p.carry = undefined; rest(p.game, id, Date.now()); c.save(p.game); c.draw(p);
      if (id === "zip") HikeLines.zip(function () { if (p.scene.isConnected) c.draw(p); }); // landed: lines from the private sheet
      if (p.game.steps >= p.r.steps) c.finish(p);
    })();
  }
  // Fliers (hang glider, jet, balloon, eagle, dragon, UFO): drag a finger up or down the picture to fly higher or lower (owner, Dec 17 2026). Returns the
  // clean-up. 150 px of drag = the whole range (Claude's number).
  /** @param {HTMLElement} el @returns {() => void} */
  // Circling the finger spins and flips the flier (owner, Dec 18 2026): every bit of finger movement (8 px or more) has
  // a direction; the turn is how far that direction has swung round, added up. A straight drag up or down doesn't
  // swing at all, and a sharp U-turn (over about 70 degrees at once) is a change of mind, not a circle, so it's skipped.
  function steerBy(el) {
    var y0 = 0, v0 = 0, v = 0, down = false, lx = 0, ly = 0, dir = NaN, turn = 0;
    HikeRides.steer(0); HikeRides.spinTo(0, true);
    /** @param {PointerEvent} e */ function dn(e) { down = true; y0 = e.clientY; v0 = v; lx = e.clientX; ly = e.clientY; dir = NaN; }
    /** @param {PointerEvent} e */ function mv(e) {
      if (!down) return;
      v = Math.max(-1, Math.min(1, v0 + (y0 - e.clientY) / 150)); HikeRides.steer(v);
      var dx = e.clientX - lx, dy = e.clientY - ly;
      if (dx * dx + dy * dy < 64) return;
      var a = Math.atan2(dy, dx);
      if (!isNaN(dir)) { var d = a - dir; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; if (Math.abs(d) < 1.2) { turn += d; HikeRides.spinTo(turn); } }
      dir = a; lx = e.clientX; ly = e.clientY;
    }
    function up() { if (down) { HikeRides.settle(); turn = Math.round(turn / (Math.PI * 2)) * Math.PI * 2; } down = false; }
    el.addEventListener("pointerdown", dn); window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
    var was = el.style.touchAction; el.style.touchAction = "none";
    return function () { el.removeEventListener("pointerdown", dn); window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); el.style.touchAction = was; HikeRides.steer(0); HikeRides.spinTo(0, true); };
  }
  // Helicopter: straight to the next summit (or the car after the last one). The only Peak Power-up that stops the hike
  // counting for the badge (owner).
  /** @param {Parts} p */
  function heli(p) {
    /** @param {{ mi: number }} x */
    function at(x) { return Math.ceil(p.r.steps * x.mi / p.r.miles - 1e-9); }
    var next = p.r.peaks.map(at).filter(function (k) { return k > p.game.steps; }).sort(function (a, b) { return a - b; })[0];
    p.game.cheat = true;
    carry(p, "heli", "heli", Math.min(CAP, (next || p.r.steps) - p.game.steps), HikeHeli.S); // CAP steps at most (owner, Dec 17 2026)
  }

  // Hold to ride (owner, Dec 12 2026: "Change moose friend to hold to ride", Car: "just hold the gas pedal"): the
  // moose or car is yours for k.secs from the first press; you move k.rate steps a second while the button is held.
  /** @param {Parts} p @param {Power} k @param {number} [pid] */
  function press(p, k, pid) {
    var c = C(), kind = k.look || "moose", again = !!p.carry;
    if (!p.carry) { // first press: it starts
      if ((p.game.wait && (p.game.wait[k.id] || 0) > Date.now()) || p.float || p.pedal || held(p)) return;
      stopSwitch(p.game); stopBoost(p.game); begin(p.game, k.id);
      if (k.id === "car") HikeLines.car(function () { c.draw(p); }); // every third Car ride, a line (private sheet only)
      p.carry = { kind: kind, id: k.id, frac: 0, end: Date.now() + k.secs * 1000 };
      var end = p.carry.end;
      (function tick() { // the window closes after k.secs, held or not
        if (!p.carry || p.carry.end !== end) return; // stopped at a summit (halt) or something else took over
        if (!p.scene.isConnected) { p.carry = undefined; rest(p.game, k.id, end); C().save(p.game); return; } // left: the recharge still runs
        if (Date.now() < end) { p.carry.frac = 1 - (end - Date.now()) / (k.secs * 1000); setTimeout(tick, 100); return; } // how far through its 5 s
        p.carry = undefined; p.holding = false; rest(p.game, k.id, end); c.save(p.game); c.draw(p);
        if (p.game.steps >= p.r.steps) c.finish(p);
      })();
    }
    if (!p.carry || p.carry.id !== k.id) return;
    if (again) HikeSecrets.pressed(kind); // let go and pressed again quickly: the Horse rears up (js/hikesecrets.js)
    glide(p, function () { return rateOf(p, k); }, function () { return !!p.carry && p.carry.id === k.id; }, function () { // its steps are used up
      p.carry = undefined; p.holding = false; rest(p.game, k.id, Date.now()); c.save(p.game); c.draw(p);
    }, pid);
  }
  // Steps a second for a hold Peak Power-up. Most go at a fixed rate; a few go by the slope here (Claude's numbers):
  // Mountain goat 180 uphill (over 5%) and 40 elsewhere; Skateboard slower uphill; Snowboard faster downhill.
  /** @param {Parts} p @param {Power} k */
  function rateOf(p, k) { return HikeWorld.eating() ? 0 : Math.min(CAP / k.secs, rawRate(p, k)); } // the T. rex stops to eat (owner, Dec 17 2026) // CAP steps spread over the whole 5 s (owner, Dec 17 2026)
  /** @param {Parts} p @param {Power} k */
  function rawRate(p, k) {
    var gr = HikeSim.at(p.r, p.game.steps).grade, base = k.rate || 100;
    if (k.look === "slide") return slideRate(p);
    if (k.look === "goat") return gr > 5 ? 180 : 40;
    if (k.look === "skate") return Math.max(15, Math.min(120, base - gr * 3));
    if (k.look === "board") return Math.max(15, Math.min(180, base - gr * 6));
    return base;
  }
  // Butt slide (owner, Dec 12 2026: "It needs to work on the downhill", "similar to ski but only on steep parts, if
  // it's not that steep you have to sit and scoot"): on a steep downhill you slide, faster the steeper; anywhere else
  // you scoot along on your bottom, slowly. Claude's numbers: steep = 10% grade down or more; slide 30 + 6 a % of
  // grade (up to 150 steps a second); scoot 3 steps a second.
  /** @param {Parts} p */
  function slideRate(p) { var gr = HikeSim.at(p.r, p.game.steps).grade; return gr <= -SLIDE_GRADE ? Math.min(150, 30 - gr * 6) : 3; }
  /** sliding (true) or scooting (false) right now @param {Parts} p */
  function sliding(p) { return HikeSim.at(p.r, p.game.steps).grade <= -SLIDE_GRADE;
  }
  /** fn() once finger pid lifts (any finger when pid is undefined) @param {number | undefined} pid @param {() => void} fn */
  function lift(pid, fn) {
    /** @param {PointerEvent} e */
    function up(e) {
      if (pid !== undefined && e.pointerId !== pid) return;
      window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); fn();
    }
    window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  }
  // Moving while a button is held: rate() steps a second (negative = backwards) until it's let go or ok() fails.
  /** @param {Parts} p @param {() => number} rate @param {() => boolean} ok @param {() => void} [spent] a hold Peak Power-up: its steps are used up
   * @param {number} [pid] only this finger (pointerId) lifting lets go; other taps (a Trick) don't */
  function glide(p, rate, ok, spent, pid) {
    var c = C(), last = performance.now(), owed = 0;
    p.holding = true;
    lift(pid, function () { p.holding = false; HikeSecrets.released(); });
    (function frame() {
      if (!p.scene.isConnected || !p.holding || !ok()) { p.holding = false; c.draw(p); return; }
      var now = performance.now();
      owed += rate() * (now - last) / 1000; last = now;
      var k = owed > 0 ? Math.floor(owed) : Math.ceil(owed);
      if (spent && k > 0) { var left = room(p); if (k >= left) { if (left > 0) c.move(p, left); p.holding = false; spent(); return; } }
      if (k) { owed -= k; c.move(p, k); } else c.draw(p);
      if (p.game.steps >= p.r.steps) { p.holding = false; return; }
      requestAnimationFrame(frame);
    })();
  }
  // Skis (owner, Dec 12 2026: "a ski button you hold down to ski, if your going uphill holding the ski button makes
  // you go backwards"): steps a second from the slope here; fast downhill, slow on the flat, backwards uphill.
  /** @param {Parts} p */
  function ski(p) {
    if (p.carry || p.float || p.pedal || held(p)) return;
    p.ski = true;
    glide(p, function () { return Math.max(-30, Math.min(120, 10 - HikeSim.at(p.r, p.game.steps).grade * 6)); }, function () { return !!p.ski; });
    window.addEventListener("pointerup", function () { p.ski = false; }, { once: true });
  }
  // Bike (owner, Dec 12 2026: "a bike that you have to pedal but is faster than walking"): for k.secs a Pedal button
  // replaces the step buttons; each pedal is a step plus speed that carries over (see Bike ROLLING below).
  /** @param {Parts} p @param {Power} k */
  function pedal(p, k) {
    var c = C(), end = Date.now() + k.secs * 1000;
    begin(p.game, k.id);
    p.pedal = { end: end, turn: 0, mult: k.mult, look: k.look || "bike", id: k.id, from: p.game.steps };
    (function tick() {
      if (!p.pedal || p.pedal.end !== end) { c.draw(p); return; } // stopped at a summit (halt)
      if (!p.scene.isConnected) { p.pedal = undefined; rest(p.game, k.id, end); c.save(p.game); return; } // left: the recharge still runs
      if (Date.now() < end) { coast(p); setTimeout(tick, 100); return; }
      p.pedal = undefined; rest(p.game, k.id, end); c.save(p.game); c.draw(p);
      if (k.look === "uni") { // owner, Dec 17 2026: "Fall off the unicycle at the end of the power-up"
        var t0 = p.fallAt = performance.now();
        (function frame() { if (!p.scene.isConnected || p.fallAt !== t0) return; if (performance.now() - t0 > FALL_MS) { p.fallAt = undefined; c.draw(p); return; } c.draw(p); requestAnimationFrame(frame); })();
      }
    })();
  }
  // Bike and Unicycle ROLLING (owner, Dec 19 2026: "there should be some physics to the pedaling where you can just
  // pedal as fast as you want but it shouldn't be any slower than walking as fast as you want. It should be slightly
  // faster. The more you pedal, you kind of increase and coast a little bit"), checked every 0.1 s:
  //  - every pedal is half a step at once and adds PEDAL_V steps/s of speed that carries over (up to the boards' top
  //    speed); friction and drag slow it. If that ever leaves you behind where walking would have got you (one step a
  //    tap since you got on, e.g. in the first second while speed builds), the pedal tops you up to it: never slower.
  //  - while you're pedalling (a pedal in the last 0.5 s) the hill doesn't slow you, it only helps downhill: walking
  //    isn't slowed by hills either, so the bike stays ahead of walking: tested about 20% ahead at the owner's measured 10.6 taps a second, 26% at 4 (Dec 20 2026, owner: "Yes tone down" from ~50%).
  //  - stop pedalling and the bike coasts with the slope like the boards (real gravity, js/hikedeck.js ROLLING): rolls on,
  //    faster downhill, stops and rolls back uphill (owner, Dec 17 2026: "coast back or forward by the slope when not
  //    pedalling"). The unicycle can't coast: it stops quickly.
  //  - holding a wheelie keeps you rolling forward at WHEELIE_RATE at least (owner, Dec 17 2026).
  // PEDAL_V, BIKE and UNI_STOP are Claude's numbers.
  var PEDAL_V = 1.3, BIKE = { fr: 0.1, drag: 1.5 }, UNI_STOP = { fr: 3, drag: 2 };
  /** @param {Parts} p */
  function coast(p) {
    var pd = p.pedal;
    if (!pd) return;
    if (held(p)) { pd.v = 0; pd.owed = 0; return; } // stopped to talk, or under an avalanche
    var pedalling = performance.now() - (pd.at || 0) < 500;
    var a = -HikeDeck.G * HikeSim.at(p.r, p.game.steps).grade / 100, v = pd.v || 0;
    if (pd.look !== "bike") v = HikeDeck.speedAfter(v, 0, pedalling ? BIKE : UNI_STOP, 0.1);
    else v = HikeDeck.speedAfter(v, pedalling ? Math.max(0, a) : a, BIKE, 0.1);
    if (pd.wheelie) v = Math.max(v, WHEELIE_RATE);
    if (p.game.steps <= 0 && v < 0) v = 0;
    pd.v = v;
    pd.owed = (pd.owed || 0) + v * 0.1;
    var k = pd.owed > 0 ? Math.floor(pd.owed) : Math.ceil(pd.owed);
    if (!k) { C().draw(p); return; }
    pd.owed -= k; if (k > 0) k = Math.min(k, room(p));
    if (k) C().move(p, k);
    capCheck(p);
  }
  /** one push on a pedal; the same pedal twice in a row does nothing (like the feet) @param {Parts} p @param {"L" | "R"} side */
  function pedalOnce(p, side) {
    if (!p.pedal) { // picked and charged: the first pedal starts it (owner, Dec 17 2026)
      var sel = selected(p, HikeGear.powers().filter(function (k) { return HikeGear.ready(k); }));
      if (!sel || sel.kind !== "pedal" || held(p) || busy(p) || ((p.game.wait || {})[sel.id] || 0) > Date.now()) return;
      use(p, sel);
    }
    if (!p.pedal || held(p) || p.pedal.side === side) return;
    p.pedal.side = side;
    p.pedal.turn += 1;
    var now = performance.now(), len = p.pedal.len = fit(p.pedal.at || 0, now, PEDAL_MS); // a half turn fits before your next pedal
    var t0 = p.pedal.at = now, c = C(); // the legs go round with the cranks, smoothly (owner, Dec 17 2026: "Legs pedal")
    (function frame() { if (!p.scene.isConnected || !p.pedal) return; c.draw(p); if (performance.now() - t0 < len) requestAnimationFrame(frame); })();
    p.pedal.v = Math.min(20, (p.pedal.v || 0) + PEDAL_V); // speed that carries over (see Bike ROLLING)
    var behind = p.pedal.turn - (p.game.steps - (p.pedal.from || 0)); // walking would be this many steps further on
    c.tap(p, Math.max(0.5, behind)); // half a step at once, or catch up with walking
  }

  // Balloon pack (js/hikeballoon.js): float up, zoom out, a bird pops the balloons, back down. No steps change.
  /** @param {Parts} p */
  function floatAway(p) {
    var c = C();
    p.game.popped = true; c.save(p.game);
    p.float = performance.now();
    (function frame() {
      if (!p.scene.isConnected) return;
      if (performance.now() - (p.float || 0) >= HikeBalloon.FLOAT_S * 1000) { p.float = 0; c.draw(p); return; }
      c.draw(p); requestAnimationFrame(frame);
    })();
  }
  // Tap animations keep up with fast tapping (owner, Dec 20 2026: "Are the other animations updated for the tap speed?";
  // her measured rate is about 10.6 taps a second, ~95 ms apart): each one plays its full length when you tap slowly,
  // and shrinks to 0.9 of the time since your last tap (at least MIN_MS) when you tap fast, so every tap gets a whole one.
  var MIN_MS = 75;
  /** how long this tap's animation lasts @param {number} last the previous tap's time (0 = none) @param {number} now @param {number} full its normal length (ms) */
  function fit(last, now, full) { return last ? Math.max(MIN_MS, Math.min(full, (now - last) * 0.9)) : full; }
  // One bunny hop: plays for half a second, shorter when you hop fast (fit).
  /** @param {Parts} p */
  function hop(p) {
    var c = C(), now = performance.now(), len = p.hopLen = fit(p.hopAt || 0, now, 520);
    var t0 = p.hop = p.hopAt = now;
    (function frame() {
      if (!p.scene.isConnected || p.hop !== t0) return;
      c.draw(p);
      if (performance.now() - t0 < len) requestAnimationFrame(frame); else { p.hop = 0; c.draw(p); }
    })();
  }

  /** what the side view draws for the Peak Power-ups going on @param {Parts} p */
  function mode(p) {
    var game = p.game, run = live(game);
    var d = p.deck, dst = d ? HikeDeck.style(d.look) : "";
    // picked but not going yet: its look shows already (owner, Dec 17 2026: "When a peak power is selected, startup the
    // graphic/skin/items (bunny ears). Wait until the action button is selected to trigger the animation")
    var pre = !busy(p) && !HikeGear.look().on.length && game.sel && HikeGear.powers().some(function (k) { return k.id === game.sel && HikeGear.ready(k); }) &&
      !(game.sel === "uni" && (p.fallAt || ((game.wait || {}).uni || 0) > Date.now())) ? game.sel : ""; // you fell off: no unicycle under you till it's charged again
    return { pre: pre, deckCarry: d && dst !== "skate" ? d.look : "", trick: HikeDeck.trickAt(p), glide: !!d && dst === "skate" && !!d.end && (!!d.held || performance.now() - (d.at || 0) > 350), deckLook: d && dst === "skate" ? d.look : "", big: run && game.boostId === "bigfoot", chase: !!p.carry && p.carry.kind === "run", pedal: p.pedal ? (p.pedal.turn - 1 + (p.pedal.at ? Math.min(1, (performance.now() - p.pedal.at) / (p.pedal.len || PEDAL_MS)) : 1)) * Math.PI : -1, wheelie: !!p.pedal && !!p.pedal.wheelie, ski: !!p.ski, scoot: !!p.carry && p.carry.kind === "slide" && !sliding(p),
      look: run && game.boostId ? (HikeItems.POWERS.filter(function (k) { return k.id === game.boostId; })[0] || { look: "" }).look || "" : "", uni: !!p.pedal && p.pedal.look === "uni" };
  }

  /** redraw the picture (js/hikemeet.js) @param {Parts} p */
  function redraw(p) { C().draw(p); }

  // what js/hikedeck.js needs from here
  var kit = { stopOthers: function (/** @type {Game} */ g) { stopSwitch(g); stopBoost(g); }, begin: begin, rest: rest, glide: glide, lift: lift, move: function (/** @type {Parts} */ p, /** @type {number} */ k) { C().move(p, k); },
    tap: function (/** @type {Parts} */ p, /** @type {number} */ k) { C().tap(p, k); }, save: function (/** @type {Parts} */ p) { C().save(p.game); } };

  return { fit: fit, bar: bar, walkStart: walkStart, kit: kit, bind: bind, goPress: goPress, room: room, capCheck: capCheck, halt: halt, held: held, buttons: buttons, floatAway: floatAway, hop: hop, live: live, busy: busy, using: using, ride: carry, redraw: redraw, ski: ski, pedalOnce: pedalOnce, mode: mode };
})();
