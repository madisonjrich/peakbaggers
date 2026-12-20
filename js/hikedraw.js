// @ts-check
// HIKING SIMULATOR DRAWING: the side view. Owner, Dec 11 2026: white background, one black line, a black stick
// hiker ("think Line Rider"), no text. Heights are drawn VERT times taller than they are (owner: "exaggerate the
// vertical scale"), like a vertical exaggeration on a profile sheet. Numbers come from js/hikesim.js.
/** @typedef {NonNullable<ReturnType<typeof HikeSim.route>>} HikeRoute */
/** What the side-view helpers share: the pen, the route, where the hiker is, feet -> screen. @typedef {{ g: CanvasRenderingContext2D, r: HikeRoute, ftNow: number, px: number, xy: (ft: number) => [number, number] }} SceneView */
/** An arm doing something (js/hikemeet.js): a wave or a slap, t seconds in; to = where the hand goes, in the canvas's own
 * pixels (the high five). @typedef {{ kind: string, t: number, to?: DOMPoint }} Act */
var HikeDraw = (function () {
  "use strict";
  var INK = "#000000", TICK = "#d4d4d4";
  var VIEW_FT = 320; // feet of trail across the side view
  var VERT = 3; // vertical exaggeration of the side view (the strip is squeezed to fit, so it has its own)

  /** Canvas sized for the screen's pixel density. @param {HTMLCanvasElement} c */
  function fit(c) {
    var r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    if (c.width !== Math.round(r.width * d) || c.height !== Math.round(r.height * d)) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
    var g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
    g.setTransform(d, 0, 0, d, 0, 0);
    return { g: g, w: r.width, h: r.height };
  }

  /** The side view. party = seconds since a summit was reached (the big summit party plays while it's under
   * HikeParty.S; owner, Dec 12 2026: the over-the-top party is now every summit's), or -1. mode: big = Bigfoot on
   * (giant feet, long strides, footprints), carry = being carried or driven ("moose", "stranger", "bear", "car",
   * "heli") and frac = how far through (the Helicopter), float = seconds into the balloon float (-1 = not floating),
   * popped = this hike's balloons are already popped, pose = taps so far (the legs swap every tap), hop = seconds into
   * a bunny hop (-1 = none), ms = a clock, meet = a slap or wave going on (js/hikemeet.js), gone = bears that gave you
   * a ride, pedal = the bike's crank angle (-1 = not biking), chase = the Angry bear is after you, ski = holding Ski,
   * finale = seconds into driving off at the end (-1 = not yet).
   * @typedef {{ big: boolean, carry: string, frac: number, float: number, popped: boolean, pose: number, hop: number, ms: number, meet?: { kind: string, i: number, choice: string, t: number } | null, gone?: number[], pedal?: number, chase?: boolean, ski?: boolean, scoot?: boolean, look?: string, uni?: boolean, finale?: number, tween?: number, spin?: number, wheelie?: boolean, pre?: string, glide?: boolean, fall?: number, span?: number[], mj?: boolean }} Mode */
  /** @param {HTMLCanvasElement} c @param {HikeRoute} r @param {number} step @param {number} [party] @param {Mode} [mode] */
  function scene(c, r, step, party, mode) {
    var t = party === undefined || party < 0 || party >= HikeParty.S ? -1 : party;
    var md = mode || { big: false, carry: "", frac: 0, float: -1, popped: false, pose: step, hop: -1, ms: 0 }, fl = md.float, cold = HikeGear.winter();
    var heli = md.carry === "heli", fin = md.finale !== undefined && md.finale >= 0 ? md.finale : -1;
    var s = fit(c), g = s.g, w = s.w, h = s.h, here = HikeSim.at(r, step), px = w / VIEW_FT, end = r.miles * 5280;
    if (!w || !h) return; // not on screen (yet)
    var ftNow = here.mi * 5280, hx = w * 0.42;
    // Keep the trail ahead and behind in the frame: the hiker sits lower on the way up, higher on the way down,
    // going by the average slope across the view (smooth, so the picture doesn't jump at a bend).
    var slope = (HikeSim.groundAt(r, (ftNow + VIEW_FT / 2) / 5280) - HikeSim.groundAt(r, (ftNow - VIEW_FT / 2) / 5280)) / VIEW_FT * VERT;
    var hy = h * (0.6 + 0.2 * Math.max(-1, Math.min(1, slope))); // the camera never moves for extra buttons over the bottom of the picture (owner, Dec 19 2026: "When the skateboard is turned on it shifts the whole mountain up. Make sure this doesn't happen for any of them")
    // The Helicopter climbs until almost the whole mountain shows (owner, Dec 12 2026): zoom out to fit the route,
    // and stretch the heights so the profile still reads at that size.
    var far = heli ? HikeHeli.far(md.frac) : 0, zFit = Math.min(0.34, 1.4 * w / (end * px)); // not quite the whole route (owner, Dec 17 2026: "zooms out a little too far")
    var relief = Math.max(1, Math.max.apply(null, r.peaks.map(function (p) { return p.ft; })) - HikeSim.groundAt(r, 0));
    var vk = 1 + far * (Math.max(1, Math.min(10, 0.45 * h / (relief * px * VERT * zFit))) - 1);
    /** @param {number} ft feet along the trail @returns {[number, number]} */
    function xy(ft) { return [hx + (ft - ftNow) * px, hy - (HikeSim.groundAt(r, ft / 5280) - here.ft) * px * VERT * vk]; }
    g.clearRect(0, 0, w, h); HikeSecrets5.clear(); // where tappable things are: found again as they're drawn (js/hikesecrets5.js)
    if (t >= 0) HikeParty.back(g, w, h, t);
    // weather (js/hikeweather.js), but none up in the helicopter (owner, Dec 12 2026)
    var wx = heli ? { kind: "", k: 0, bow: 0 } : HikeDisaster.limit(HikeWeather.at(ftNow, cold), md.ms || performance.now()), shk = HikeDisaster.shake(wx, md.ms);
    var z = fl >= 0 ? HikeBalloon.zoom(fl) : heli ? Math.exp(Math.log(zFit) * far) : 1; // the balloon float and the helicopter zoom out around the hiker
    g.save(); g.translate(shk[0], shk[1]); // an earthquake shakes everything
    g.save(); sky(g, w, xy, ftNow, hx, hy, px, z); if (md.carry === "warp") HikeSecrets.warpSky(g, w, h, md.frac); /* Time warp: day, night, day (hidden extra 13) */ HikeSecrets4.night(g, w, h); /* midnight to 5 am (hidden extra 29) */ HikeWeather.back(g, w, h, wx, md.ms); g.restore(); // only above the mountain (owner, round 7)
    g.save(); g.translate(hx, hy); g.scale(z, z); g.translate(-hx, -hy);
    /** @type {SceneView} */ var v = { g: g, r: r, ftNow: ftNow, px: px, xy: xy };
    var from = Math.max(-200, ftNow - VIEW_FT / z), to = Math.min(end + 200, ftNow + VIEW_FT / z), near = z > 0.15; // tiny things only up close
    var sea = HikeGear.wearing("snorkel");
    HikeWorld.frame(r, md.carry || md.look || "", ftNow); // what the world does about a running Peak Power-up (js/hikeworld.js)
    HikeSecrets2.frame(md.carry || "", md.frac, ftNow); // hidden extras batch 2: UFO, Gravity off, T. rex, Hang glider
    var worn = HikeItems.GEAR.filter(function (k) { return HikeGear.wearing(k.id); }).map(function (k) { return k.id; });
    HikeSecrets3.frame({ hop: md.hop, wet: HikeWeather.wet(wx), bow: wx.bow > 0, summit: t >= 0 || r.peaks.some(function (pk) { return Math.abs(pk.mi * 5280 - ftNow) < 150; }), // batch 3
      bear: HikeArt.bears(ftNow - 200, ftNow + 250).some(function (b) { return (md.gone || []).indexOf(b.i) < 0; }), ft: ftNow });
    var seaK = HikeSecrets3.sea(worn, step); // 3 of the 4 under-the-sea slots: the trail is sea floor for 50 steps (hidden extra 27)
    HikeArt.lakes(g, xy, px, from, to, r.spots);
    if (near) {
      dots(v, from, to); trees(v, from, to); HikeWorld.brush(v); HikeWorld.grass(v);
      HikeArt.rocks(g, xy, px, from, to, end);
      HikeSecrets2.logs(g, xy, px, from, to, end); // fallen logs across the trail (hidden extra 3)
      HikeArt.animals(g, xy, px, from, to, end, { gone: md.gone || [], sea: sea || seaK > 0, meet: md.meet, here: ftNow });
      HikeArt.signs(g, xy, px, from, to, end);
      HikeArt.places(g, xy, px, from, to, r.spots);
    }
    HikePseudo.ships(g, xy, from, to, r.spots, md.ms); // Pirate hat: the ocean (js/hikepseudo.js)
    if (cold && near) HikeWear.snow(g, xy, from, to, ftNow, px); // winter: snow on the ground, packed down behind you
    line(v, from, to, INK, 2 / z, Math.max(4, 0.8 / (px * z))); // 2 px on screen however far out
    if (heli) { // the start and end of the mountain never show (owner, Dec 17 2026): the line carries on off the screen, the way it was going
      [[from, from + 400], [to, to - 400]].forEach(function (e) {
        var a = xy(e[0]), b = xy(e[1]), dx = a[0] - b[0], dy = a[1] - b[1], n = Math.hypot(dx, dy) || 1, far2 = 4 * w / z;
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] + dx / n * far2, a[1] + Math.max(0, dy / n) * far2); g.strokeStyle = INK; g.lineWidth = 2 / z; g.stroke();
      });
    }
    HikeWorld.waves(v, from, to, md.ms); // Boat: the trail turns into waves
    if (cold && near && HikeGear.wearing("shoes")) HikeWear.prints(g, xy, ftNow, px); // snowshoe prints
    if (md.big) HikeExtras.prints(g, xy, ftNow, px); // Bigfoot's footprints
    if (near) { HikeMeet.passers(v, step, end, md.meet || null); HikeWorld.crowd(v); HikeWorld.ranger(v); } // Parade: the crowd
    if (near && !heli) { // hidden extras: crew on the trail (46), snowmen you built (30), dropped snacks (38)
      HikeSecrets4.crew(g, r, xy, ftNow, step, function () { scene(c, r, step, party, mode); });
      HikeSecrets4.idleFrame(r.id, ftNow, cold); HikeSecrets4.drawSnowmen(g, xy, r.id); HikeSecrets5.drawSnacks(g, xy, r.id);
      r.peaks.forEach(function (pk, j) { var sp = xy(pk.mi * 5280); HikeSecrets5.mark(g, "summit", j, sp[0], sp[1] - 18, 26); }); // double-tap the summit for a selfie (39)
    }
    if (near && !heli && fin < 0) HikePseudo.trail(g, xy, ftNow, hx, hy, md.ms, step, HikeWeather.wet(wx)); // bubbles, gold prints, bills, honks (js/hikepseudo.js)
    HikeArt.flags(g, xy, r.peaks, here.mi, t < 0 ? 1 : Math.min(1, t * 2));
    if (md.chase) HikeCar.chaser(g, xy(ftNow - 62), md.ms, xy(ftNow - 59)); // the Angry bear, right behind you
    // Your hiker as set up on the "Pick your hiker" panel (js/hikegear.js).
    HikeHiker.balloons(fl >= 0 ? (HikeBalloon.popped(fl) ? "air" : "up") : md.popped ? "drag" : "up");
    var you = HikeGear.me();
    /** @type {Me} */ var me = { head: HikeGear.head(function () { scene(c, r, step, party, mode); }), pack: HikeGear.look().pack, colour: HikeGear.packColour(),
      gear: worn, big: md.big, bunny: HikeGear.on("bunny") || md.pre === "bunny", // picked: the ears show already (owner, Dec 17 2026)
      bigfoot: md.big, wx: wx, flies: HikeGear.wearing("flies"), name: you ? you.trail || you.name : "You", from: HikeGear.checkFrom(),
      pedal: md.pedal !== undefined && md.pedal >= 0 ? md.pedal : undefined, sit: md.carry === "moose" || md.carry === "stranger" || md.carry === "bear" || md.carry === "car" || md.carry === "slide" };
    if (md.carry === "slide") me.slide = true;
    // Hidden extras (js/hikesecrets.js, owner Dec 20 2026): Bike downhill (the hat blows off, "Wheee", no hands in a
    // wheelie), Moonwalk spotlight glove and pose, the Shardblade hit by lightning, pinwheel arms in an earthquake
    var dh = HikeSecrets.downhill(md.pedal !== undefined && md.pedal >= 0 && !md.uni && !md.pre, here.grade, me.gear);
    me.gear = dh.gear; if (md.wheelie && dh.steep) me.noHands = true;
    var spot = HikeGear.on("moonwalk") && HikeSecrets.spotlight(); if (spot) { me.glove = true; if (md.mj) me.mj = true; }
    var bl = HikeSecrets.blade(me.gear.indexOf("blade") >= 0 && wx.kind === "storm" ? wx.k : 0); if (bl.glow) me.glow = true;
    var onDeck = me.pedal !== undefined || ["skate", "scooter", "board", "blades", "skates"].indexOf(md.look || md.carry) >= 0;
    if (wx.kind === "earthquake" && wx.k > 0 && onDeck) me.pin = (md.ms || 0) / 70;
    // The Friendly stranger running in along the trail from the right edge, facing you; you stand and wait, then ride
    // (owner, Dec 20 2026; js/hikerides.js runIn)
    var runK = HikeRides.runIn(md.carry, md.frac);
    if (runK >= 0) {
      me.sit = false;
      var eK = 1 - (1 - runK) * (1 - runK), ftR = ftNow + (w - hx + 40) / px * (1 - eK), pR = xy(ftR), qR = xy(ftR + 3);
      g.save(); g.translate(pR[0], pR[1]); g.rotate(Math.atan2(qR[1] - pR[1], qR[0] - pR[0])); g.scale(-1, 1);
      HikeHiker.hiker(g, 0, Math.floor((md.ms || 0) / 80)); g.restore(); // running legs
    }
    HikeSecrets3.under(g, w, h, seaK, xy, from, to, hx, hy); // under the sea: water, seaweed, bubbles (hidden extra 27)
    var petUp = HikeSecrets2.lift(7); // Gravity off / the UFO: the pets go up too (hidden extras 12, 14)
    if (near && !heli && fin < 0) { g.save(); g.translate(0, -petUp); HikeFun.follow(g, xy, ftNow, me.gear, md.pose); HikeNew.follow(g, xy, ftNow, me.gear); HikeIdeas2.follow(g, xy, ftNow, me.gear, md.pose); g.restore(); } // Little Loki, the llama, the baby moose walking behind; Rex the ghost
    if (md.ski) me.ski = true;
    if (md.tween !== undefined && md.tween >= 0) me.tween = md.tween; // Slow mode: the legs part way through a step
    if (md.look === "blades" || md.look === "skates") me.shoes = md.look; // on the feet, wherever the legs go (owner, Dec 17 2026)
    if (md.glide && (md.spin === undefined || md.spin < 0)) me.glide = true; // coasting on skates: both feet down
    if (md.look === "pogo") me.pogo = true; // feet together on the pegs, knees still (owner, Dec 17 2026)
    var lift = fl >= 0 ? HikeBalloon.rise(fl) : t >= 0 ? HikeParty.hop(t) : md.hop >= 0 && md.hop < 0.5 ? Math.sin(Math.PI * md.hop / 0.5) * 34 : 0; // a springy bunny hop (owner: "more spring")
    // Meeting someone (js/hikemeet.js, js/hikechat.js): what you do, t seconds in
    var mt = md.meet || null, chat = mt ? HikeChat.find(mt.kind, mt.choice) : undefined, yo = chat && chat.you && mt ? HikeChat.you(chat.you, mt.t) : {}, gr = here.grade;
    var act = mt && yo.arm ? { kind: yo.arm, t: mt.t, to: yo.arm === "five" && mt.kind === "passer" ? HikeChat.fiveTo(g, [hx, hy], xy(HikeMeet.stand(mt.i, ftNow)), mt.t) : undefined } : undefined;
    lift += yo.lift || 0;
    if ((md.look === "blades" || md.look === "skates") && md.spin !== undefined && md.spin >= 0) lift += Math.sin(Math.PI * md.spin) * 34; // a jumping 360 on skates
    if (md.carry === "zip" && md.span && fin < 0) lift += HikeRides.cable(g, md.span[0] * 5280, md.span[1] * 5280, [hx, hy], xy); // hanging from the cable
    // a fallen log (hidden extra 3): walking, you step up and over it; a Trick on it on a board, scooter or skates grinds
    // along the top in sparks instead of spinning
    var deckTrick = (["skate", "board", "scooter"].indexOf(md.carry) >= 0 && md.frac > 0 && md.frac < 1) || ((md.look === "blades" || md.look === "skates") && md.spin !== undefined && md.spin >= 0);
    var grind = deckTrick && HikeSecrets2.onLog(ftNow) >= 0;
    if (grind) { md = Object.assign({}, md, { frac: -1, spin: -1 }); if (!HikeCar.spec(md.carry)) lift += HikeSecrets2.LOG_R * 2 * px; } // a springy ride already rolls up onto the log (js/hikecar.js)
    else if (!md.carry && !md.look && me.pedal === undefined && fl < 0) lift += HikeSecrets2.over(ftNow) * px;
    if (fin >= 0) HikeCar.finale(g, fin, md.ms, [hx, hy], function (gg, sit, pose) { HikeHiker.hiker(gg, 0, pose, false, Object.assign({}, me, { sit: sit, drive: sit, wx: undefined, pedal: undefined, ski: false, shoes: undefined })); });
    else if (!heli) {
      HikeSecrets5.mark(g, "hiker", 0, hx, hy - lift - 34, 32); // poke your hiker (37)
      var pk5 = HikeSecrets5.hiker(); if (!act && pk5.wave >= 0) act = { kind: "wave", t: pk5.wave, to: undefined };
      g.save(); g.translate(hx, hy - lift); if (me.pin !== undefined) g.rotate(Math.sin((md.ms || 0) / 120) * 0.1); // wobbling in the earthquake, but staying on
      if (me.sit && md.carry !== "car") { // carried: the Moose friend, the Friendly stranger or a bear underneath, or a butt slide
        // square to the trail like the hiker (owner, Dec 12 2026: "align the moose so the moose is also perpendicular
        // with the profile"): the ride tips with the slope and you sit square on it
        g.rotate(-Math.atan(VERT * gr / 100)); gr = 0;
        var seat = HikeExtras.under(g, md.carry === "slide" && md.scoot ? "scoot" : md.carry, md.ms, function (gg) { HikeHiker.hiker(gg, 0, step); });
        g.translate(seat[0], seat[1]);
      }
      // Rides with wheels or a board are a springy physics model (js/hikecar.js air/place): they bump over rocks and logs,
      // jump off crests and land on their springs; drawn with no slope of their own after place() turns them
      var again = function () { scene(c, r, step, party, mode); }, springy = !!HikeCar.spec(md.carry);
      if (md.carry === "car") {
        var sq = HikeCar.place(g, xy, ftNow, px, again, "car");
        HikeCar.drive(g, md.ms, 0, function (gg) { HikeHiker.hiker(gg, 0, md.pose, false, Object.assign({}, me, { drive: true, shoes: undefined })); }, sq);
      }
      else if (HikeNewRides.has(md.carry)) HikeNewRides.draw(g, md.carry, md.ms, springy ? (HikeCar.place(g, xy, ftNow, px, again, md.carry), 0) : here.grade, md.frac, function (gg, o) { // scooter, dirt bike, ATV, boat, jet (js/hikenewrides.js)
        HikeHiker.hiker(gg, 0, o.pose === undefined ? md.pose : o.pose, !!o.cheer, Object.assign({}, me, { wx: undefined }, o.me || {}));
      });
      else if (HikeRides.has(md.carry)) { // the new rides (js/hikerides.js)
        // the cannon stays where you lit it, square to the trail there (owner, Dec 17 2026: "Keep the cannon locked in place")
        var rr = md.carry === "horse" ? HikeSecrets.rear() : 0; if (rr) { g.translate(-18, 0); g.rotate(-rr); g.translate(18, 0); } // the Horse rears up (hidden extra 7)
        var c0 = md.carry === "cannon" && md.span ? xy(md.span[0] * 5280) : null, c1 = c0 && md.span ? xy(md.span[0] * 5280 + 3) : null;
        var rg = springy ? (HikeCar.place(g, xy, ftNow, px, again, md.carry), 0) : here.grade;
        HikeRides.draw(g, md.carry, md.frac, md.ms, rg, md.pose, function (gg, o) {
          var pose = o.pose === undefined ? md.pose : o.pose, dr = HikeSecrets2.drift(); // Gravity off: hat, face and hand things float off (hidden extra 14)
          var loose = dr.k > 0 ? me.gear.filter(function (id) { return dr.cats.indexOf(catOf(id)) >= 0; }) : [];
          HikeHiker.hiker(gg, 0, pose, !!o.cheer, Object.assign({}, me, { wx: undefined, gear: me.gear.filter(function (id) { return loose.indexOf(id) < 0; }) }, o.me || {}));
          loose.forEach(function (id, j) { floatItem(gg, id, pose, !!o.cheer, dr.k, j); });
          HikeSecrets2.packOut(gg, dr.k);
        }, c0 && c1 ? [c0[0] - hx, c0[1] - hy + lift, Math.atan2(c1[1] - c0[1], c1[0] - c0[0])] : undefined);
      }
      else {
        var look = md.look || "", size = HikeGear.on("tiny") || md.pre === "tiny" || md.carry === "chip" ? 0.4 : HikeGear.on("giant") || md.pre === "giant" ? 2.4 : 1, moon = HikeGear.on("moonwalk") || md.pre === "moonwalk"; // picked: the look shows already (owner, Dec 17 2026)
        g.save();
        if (me.pedal !== undefined && !md.uni && !(md.fall !== undefined && md.fall >= 0)) { HikeCar.place(g, xy, ftNow, px, again, "bike", size); gr = 0; } // the Bike: springy too (js/hikecar.js)
        g.rotate(-Math.atan(VERT * gr / 100)); g.scale(size * HikePseudo.spin(t), size); // Tiny mode, Giant mode: shrunk or grown from the boots; Bigfoot: same body, long legs instead (js/hikehiker.js; owner, Dec 17 2026)
        var still = md.pre === "pogo" && look === "pogo", up0 = still ? 0 : HikeRides.lift(look, md.ms); // picked, not going: standing on the pogo stick, still
        g.translate(0, -up0 - HikeNewRides.lift(look, md.ms)); g.scale(HikeRides.twirl(look, md.spin), 1); /* skates' Trick: a 360 spin on the spot, skates and all */ HikeRides.under(g, look, md.ms, up0 + (look === "tramp" ? lift : 0)); // the trampoline stays on the trail as you bounce // pogo stick, skates, rocket flames, tailwind
        g.translate(0, -24); g.rotate(md.glide ? 0 : HikeRides.spin(look, md.ms, md.spin)); g.translate(0, 24); // coasting on skates: no lean, so both skates lie flat along the trail (owner, Dec 20 2026: "They need to both be flat against the ground even when it's not level"). Ninja flips round the hips; Speed walker's hips
        if (md.carry === "chip") { g.translate(0, -HikeSecrets2.chipSeat(g, 3 * px / size, md.ms)); me = Object.assign({}, me, { sit: true }); } // riding the chipmunk (hidden extra 16)
        if (!md.carry && !look && me.pedal === undefined && HikeSecrets3.napping(me.gear)) { HikeSecrets3.napBits(g); g.translate(4, -12); g.rotate(-Math.PI / 2); me = Object.assign({}, me, { sit: false }); } // Pillow nap in Slow mode (hidden extra 24)
        var munch = !md.carry && !look && me.pedal === undefined && !HikeSecrets3.napping(me.gear) && HikeSecrets4.snacking(cold); if (munch) me = Object.assign({}, me, { sit: true }); // a snack break after 60 s standing still (hidden extra 35)
        if (moon) g.scale(-1, 1); // Moonwalk: facing back, still going forward
        if (md.fall !== undefined && md.fall >= 0) { // off the unicycle: it rolls on ahead, you tip forward onto the trail and lie there a moment
          var fk = Math.min(1, md.fall / 0.45), fk2 = fk * fk;
          g.save(); g.translate(20 + md.fall * 34, 0); HikeRides.unicycle(g, md.fall * 9); g.restore();
          g.translate(14, 0); g.rotate(fk2 * 1.45); g.translate(-14, 0);
        }
        if (md.wheelie) { g.translate(-15, 0); g.rotate(-0.4); g.translate(15, 0); } // Bike: a wheelie, up on the back wheel (owner, Dec 17 2026)
        if (me.pedal !== undefined) { if (md.uni) HikeRides.unicycle(g, me.pedal); else HikeKit.bike(g, me.pedal, me.colour); }
        g.translate(yo.dx || 0, 0); if (yo.bow) HikeHiker.bend(yo.bow); // backing away; a bow bends at the waist (js/hikehiker.js)
        var running = md.carry === "run" || md.carry === "rush"; // Angry bear, Gummy worm rush: you run on your own (owner, Dec 17 2026)
        if (md.carry === "rush") me = Object.assign({}, me, { chomp: md.ms }); // the big head that eats them (js/hikehiker.js)
        var tk = HikeSecrets.tuck(!!md.glide, here.grade); if (tk && !yo.bow) HikeHiker.bend(0.75 * tk); // coasting downhill on skates: the speed skater's tuck (hidden extra 5)
        HikeHiker.hiker(g, 0, running ? Math.floor(md.ms / 80) : yo.pose !== undefined ? yo.pose : md.pose, t >= 0 || !!yo.cheer, me, act);
        if (md.carry === "rush") HikeRides.worms(g, md.ms, md.frac); // flying in to the mouth, over the head // arms up to celebrate (or dance)
        if (munch) HikeSecrets4.snack(g);
        HikeSecrets5.notes(g); HikeSecrets5.hikerOver(g, w, h); // singing (34); "Hey!" and the summit selfie (37, 39)
        HikeNewRides.over(g, look, md.ms, yo.pose !== undefined ? yo.pose : md.pose); // Say something's speech bubble, the Calf workout
        g.restore();
      }
      if (fl >= 0) HikeBalloon.bird(g, fl);
      g.restore();
      if (grind) { g.save(); g.translate(hx, hy - lift); HikeSecrets2.sparks(g); g.restore(); } // grinding the log (hidden extra 3)
      if (dh.wheee) { g.save(); g.font = "700 15px Roboto, sans-serif"; g.textAlign = "center"; g.lineWidth = 4; g.strokeStyle = "#ffffff"; g.strokeText("Wheee!", hx + 14, hy - lift - 82); g.fillStyle = INK; g.fillText("Wheee!", hx + 14, hy - lift - 82); g.restore(); }
      if (dh.fly) { var ft = dh.fly.t; g.save(); g.translate(hx - ft * 150, hy - lift - 58 - ft * 50 + ft * ft * 22); g.rotate(-ft * 7); HikeHiker.hats(g, [dh.fly.id], 0, 0, 11); g.restore(); } // the hat blowing away behind you
      if (bl.bolt) HikeSecrets.bolt(g, hx - 30, hy - lift - 82); // lightning hits the Shardblade's tip
      if (wx.kind === "sharknado" && wx.k > 0 && md.carry === "boat") HikeSecrets.shark(g, hx, hy - lift, md.ms || 0); // a shark jumps right over the Boat (hidden extra 32)
      if (!heli) HikePseudo.party(g, t, hx, hy); // trophy podium, SKÅL, bagpipes, the jetpack sputtering
      HikeLines.draw(g, hx, hy, w); // a line from the private sheet in a speech bubble (js/hikelines.js)
      HikeSecrets4.bigParty(g, w, h, t, [hx, hy]); // your 46th summit: confetti and the animals you've met (hidden extra 33)
      if (chat && mt) HikeChat.fx(g, chat, mt.t, [hx + (yo.dx || 0), hy], xy(mt.kind === "passer" ? HikeMeet.stand(mt.i, ftNow) : (HikeArt.spot(mt.i) || { at: ftNow + 30 }).at), mt.i); // notes, bubbles
    }
    g.restore(); // the zoom
    if (heli) { // you and the helicopter, drawn at a size you can still see however far out the view is
      g.save(); g.translate(hx, hy - Math.min(HikeHeli.lift(md.frac), hy - 100)); g.scale(Math.max(z, 0.5), Math.max(z, 0.5));
      g.translate(0, -62); g.rotate(HikeHeli.swing(md.frac, md.ms)); g.translate(0, 62); // swinging from your hands
      HikeHiker.hiker(g, here.grade, md.pose, HikeHeli.holding(md.frac), me);
      HikeHeli.draw(g, md.frac, md.ms);
      g.restore();
    }
    g.save(); if (!heli) sky(g, w, xy, ftNow, hx, hy, px, z);
    if (cold && !heli) HikeExtras.snowfall(g, w, h, md.ms + step * 40);
    HikeWeather.front(g, w, h, wx, md.ms, step, v);
    g.restore();
    g.restore(); // the shake
    if (spot && !heli) HikeSecrets.stage(g, w, h, hx, hy - lift); // the Moonwalk spotlight (hidden extra 17)
    if (!heli) { HikeSecrets4.owl(g, w, xy(ftNow + 110)); HikeSecrets5.drawCloud(g); } // late night owl and label (29); a tapped cloud raining (42)
    if (t >= 0) { HikeParty.front(g, w, h, t); HikeParty.banner(g, w, h, t); } // confetti, then the peak's name on top
  }

  // Clip to the sky: everything above the mountain's outline as drawn (owner, Dec 12 2026, round 7: "Weather should not
  // continue past the mountain profile"). z = the zoom round (hx, hy), so the outline matches the trail on screen.
  /** @param {CanvasRenderingContext2D} g @param {number} w @param {(ft: number) => [number, number]} xy @param {number} ftNow @param {number} hx @param {number} hy @param {number} px @param {number} z */
  function sky(g, w, xy, ftNow, hx, hy, px, z) {
    g.beginPath(); g.moveTo(-50, -2000);
    for (var x = -50; x <= w + 50; x += 4) { var y = xy(ftNow + (x - hx) / (z * px))[1]; g.lineTo(x, hy + (y - hy) * z); }
    g.lineTo(w + 50, -2000); g.closePath(); g.clip();
  }

  /** an accessory's category (head, hands...) @param {string} id */
  function catOf(id) { var k = HikeItems.GEAR.filter(function (x) { return x.id === id; })[0]; return k ? k.cat : ""; }
  // One worn item drifting off you, drawn on its own (the stick figure in invisible ink, like the previews)
  /** @param {CanvasRenderingContext2D} g @param {string} id @param {number} pose @param {boolean} cheer @param {number} k 0..1 how far @param {number} j which one */
  function floatItem(g, id, pose, cheer, k, j) {
    var t = performance.now() / 1000, was = HikeHiker.ink("rgba(0,0,0,0)");
    g.save(); g.translate((j % 2 ? 10 : -8) * k, -(14 + j * 8) * k + Math.sin(t * 2 + j) * 2 * k); g.rotate(Math.sin(t + j) * 0.25 * k);
    try { HikeHiker.hiker(g, 0, pose, cheer, { head: null, pack: "day", colour: "rgba(0,0,0,0)", gear: [id], name: "", from: "" }); }
    finally { HikeHiker.ink(was); g.restore(); }
  }

  // A few line-drawn spruces beside the trail (owner, Dec 11 2026: "a few sparse trees to pass"). Each 60 ft stretch
  // gets one about a third of the time, always at the same spot; none on the bare summits (top 300 ft of the route).
  /** @param {SceneView} v @param {number} a @param {number} b */
  function trees(v, a, b) {
    var g = v.g, top = Math.max.apply(null, v.r.peaks.map(function (p) { return p.ft; }));
    g.strokeStyle = INK; g.lineWidth = 1.5; g.lineCap = "round"; g.lineJoin = "round";
    for (var i = Math.floor(a / 60); i <= b / 60; i++) {
      var at = i * 60 + noise(i + 0.3) * 40;
      if (noise(i) > 0.35 || at < 0 || at > v.r.miles * 5280 || HikeSim.groundAt(v.r, at / 5280) > top - 300) continue;
      var p = v.xy(at), tall = (30 + noise(i + 0.7) * 30) * v.px, wide = tall * 0.28;
      if (HikePseudo.felled(g, p, tall, wide, at < v.ftNow - 10)) continue; // the Shardblade cut it in half (js/hikepseudo.js)
      if (HikeWorld.tree(g, p, tall, wide, i, at)) continue; // knocked over by the Bushwhack, set alight by the Dragon (js/hikeworld.js)
      var wob = HikeSecrets.wobble(at - v.ftNow, i); g.save(); if (wob) { g.translate(p[0], p[1]); g.rotate(wob); g.translate(-p[0], -p[1]); } // Giant footsteps shake it (hidden extra 15)
      g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0], p[1] - tall); // trunk
      for (var k = 0; k < 3; k++) { var y = p[1] - tall * (0.25 + k * 0.27), w = wide * (1 - k * 0.28); // three tiers of branches
        g.moveTo(p[0] - w, y + w * 0.6); g.lineTo(p[0], y - w * 0.35); g.lineTo(p[0] + w, y + w * 0.6); }
      g.stroke(); g.restore();
      HikeSecrets5.mark(g, "tree", i, p[0], p[1] - tall * 0.5, Math.max(14, tall * 0.4)); HikeSecrets5.cone(g, i, p, tall); // tap a tree: a pine cone drops (hidden extra 42)
    }
  }
  // Same made-up number every time for the same spot (trees don't move between taps).
  /** @param {number} n */
  function noise(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

  /** @param {SceneView} v @param {number} a @param {number} b @param {string} col @param {number} [wide] line width (2) @param {number} [every] ft between points (4) */
  function line(v, a, b, col, wide, every) {
    var g = v.g, xy = v.xy, d = every || 4;
    g.beginPath(); g.moveTo(xy(a)[0], xy(a)[1]);
    for (var f = a; f <= b; f += d) g.lineTo(xy(f)[0], xy(f)[1]);
    g.lineTo(xy(b)[0], xy(b)[1]); g.strokeStyle = col; g.lineWidth = wide || 2; g.lineJoin = "round"; g.stroke();
  }

  // Small marks under the trail every 25 ft (fixed to the ground, so they slide past as you walk).
  /** @param {SceneView} v @param {number} a @param {number} b */
  function dots(v, a, b) {
    v.g.fillStyle = TICK;
    for (var f = Math.ceil(a / 25) * 25; f <= b; f += 25) { if (f < 0) continue; var p = v.xy(f); v.g.fillRect(p[0] - 0.5, p[1] + 6, 1, 4); }
  }

  return { scene: scene, fit: fit, VERT: VERT };
})();
