// @ts-check
// HIKING SIMULATOR: THE HIKER (moved out of js/hikedraw.js, Dec 12 2026, to keep files small). The stick hiker from the
// side, facing right (the way the trail goes), its backpacks, and the pack previews for the "Pick your hiker" panel.
// Accessories and rides drawn on it live in js/hikeextras.js, js/hikekit.js and js/hikeweather.js.
/** Your own hiker's head, pack and accessories. big = long strides (Big steps), bunny = feet together and floppy ears
 * (Bunny hop), bigfoot = Bigfoot feet, sit = sitting on someone's back (legs still), slide = a butt slide (sitting, legs out).
 * wx = the weather (umbrella, sunglasses, leaning into the wind); pedal = the bike's crank angle (on the Bike);
 * flies = Black flies round the head; name / from = the names on the million dollar check.
 * @typedef {{ head: { img: HTMLImageElement, round: boolean } | null, pack: string, colour: string, gear: string[], big?: boolean, bunny?: boolean, bigfoot?: boolean, sit?: boolean, slide?: boolean, wx?: Wx, pedal?: number, flies?: boolean, name?: string, from?: string, ski?: boolean, kick?: number, glide?: boolean, pogo?: boolean, tween?: number, shoes?: string, fire?: boolean, drive?: boolean, chomp?: number, noHands?: boolean, glove?: boolean, glow?: boolean, mj?: boolean, pin?: number }} Me */
var HikeHiker = (function () {
  "use strict";
  var CHOMP_R = 20, PAPER_W = "#ffffff", HAT_TAN = "#d2b48c"; // the Gummy worm rush head: radius (px), eye white
  // INK: the stick hiker's own lines. The accessory previews draw the hiker in another ink for a moment so they can
  // wipe the hiker out and keep just the item (js/hikepreview.js, ink()). Items' own outlines use OUTLINE, never INK.
  var OUTLINE = "#000000";
  var INK = OUTLINE, PAPER = "#ffffff", SUIT = "#F07F1A", VERT = 3; // VERT: the side view's vertical exaggeration (js/hikedraw.js)
  var packStep = 0; // the step being drawn, for the pack that flops (set by hiker())
  /** @type {"up" | "air" | "drag"} */ var balloonState = "up"; // the balloon pack's balloons (js/hikeballoon.js)
  /** set by the side view each frame @param {"up" | "air" | "drag"} st */
  function balloons(st) { balloonState = st; }
  /** Same made-up number every time for the same spot. @param {number} n */
  function noise(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

  // The hiker from the side, facing right (the way the trail goes): pack, two legs that swap each step, a pole.
  // The body stands perpendicular to the trail as drawn (owner, Dec 12 2026: "Hiker body should be perpendicular to
  // trail slope"), so it tips back a little going up and forward going down. Drawn around (0, 0) = the boots on the trail.
  /** @param {CanvasRenderingContext2D} g @param {number} grade @param {number} step @param {boolean} [cheer] arms up (summit party) @param {Me} [me] @param {Act} [act] a wave or a slap */
  function hiker(g, grade, step, cheer, me, act) {
    if (cheer) grade = 0; // stands up straight to celebrate
    if (me && HikeGear.on("tent")) { bendNext = 0; g.save(); g.rotate(-Math.atan(VERT * grade / 100)); HikeNew.tent(g); g.restore(); return; } // you are a tent (the Tent Peak Power-up, owner Dec 17 2026: "Move tent to a peak power-up.")
    var lean = 0, stride = step % 2 ? 1 : -1;
    var wx = me && me.wx && !cheer ? me.wx : null;
    g.save(); g.rotate(-Math.atan(VERT * grade / 100) + (wx ? HikeWeather.lean(wx) : 0)); // square to the trail as drawn, leaning into any wind
    // Sitting on a ride (owner, Dec 17 2026: "make sure you're actually sitting on the thing ... it looks like you're
    // poking the thing and floating above it"): (0, 0) is the seat, so the hips go there (not the boots), the shins
    // hang below it, and there's no pole (both hands hold on). A butt slide already puts you down on the snow.
    var seated = !!me && !!me.sit && !me.slide;
    if (seated) g.translate(0, 24);
    // Bigfoot (owner, Dec 17 2026: "keep the body the same size, but the legs longer and taller"): the legs are LEGK
    // times as long from the hips down, so everything above the hips rides up that much (the boots stay on the trail).
    var LEGK = 2, tall = !!me && !!me.bigfoot && !me.sit && !me.slide && !me.drive && me.pedal === undefined;
    if (tall) g.translate(0, -24 * (LEGK - 1));
    g.strokeStyle = INK; g.lineWidth = 3.2; g.lineCap = "round"; g.lineJoin = "round";
    var hip = [0, -24], neck = [lean * 22, -46], sx = me && me.big ? 1.8 : 1; // Big steps: strides stretched out
    /** @param {number} x a leg point's x, stretched for Big steps */ function X(x) { return x * sx; }
    // legs: a long stride with bent knees (owner: "move the legs a little more"), and a high knee lift (owner, Dec 11
    // 2026: "lift his knees more"). Two poses swap each step: front knee up high, then the back leg coming through.
    // Sitting (carried): thighs forward, shins hanging, still. Bunny hop: feet together (owner: "don't move the hiker's
    // feet back and forth").
    var gear = me ? me.gear : [], check = gear.indexOf("check") >= 0 && !act, bike = !!me && me.pedal !== undefined;
    var legs = me && me.pogo ? [[[3, -12], [4, 0]], [[1, -12], [2, 0]]] : me && me.slide ? [[[11, -24], [22, -22]], [[10, -23], [21, -20]]] :
      me && me.drive ? [[[10, -27], [18, -26]], [[8, -26], [16, -25]]] : // in the car: legs forward under the dash, all inside the car (owner, Dec 17 2026: "make sure on the car that the feet don't hang out the bottom")
      me && me.sit ? [[[9, -23], [10, -12]], [[6, -22], [6, -12]]] : me && me.pedal !== undefined ? HikeKit.pedalLegs(me.pedal) : me && me.bunny ? [[[4, -12], [6, 0]], [[-1, -12], [1, 0]]] : me && me.ski && me.kick !== undefined && me.kick >= 0 ? HikeKit.kickLegs(me.kick) :
      me && me.glide ? [[[9, -12], [9, 0]], [[1, -12], [-6, 0]]] : // coasting on skates: both skates on the ground, knees bent (owner, Dec 20 2026: "Make sure both roller blades are on the ground with you coast") me && me.ski ? [[[7, -12], [4, 0]], [[2, -12], [-2, 0]]] :
      stride > 0 ? [[[X(12), -20], [X(15), -8]], [[X(-4), -11], [X(-13), -1]]] : [[[X(7), -12], [X(14), 0]], [[X(3), -16], [X(-5), -9]]];
    // Slow mode: part way between the last stride and this one (owner, Dec 17 2026)
    if (me && me.tween !== undefined && me.tween < 1 && !me.sit && !me.slide && !me.bunny && !me.ski && !me.pogo && !bike) {
      var e = me.tween * me.tween * (3 - 2 * me.tween), was = stride > 0 ? [[[X(7), -12], [X(14), 0]], [[X(3), -16], [X(-5), -9]]] : [[[X(12), -20], [X(15), -8]], [[X(-4), -11], [X(-13), -1]]];
      legs = legs.map(function (lg, i) { return lg.map(function (pt, j) { return [was[i][j][0] + (pt[0] - was[i][j][0]) * e, was[i][j][1] + (pt[1] - was[i][j][1]) * e]; }); });
    }
    if (tall) legs = legs.map(function (lg) { return lg.map(function (pt) { return [pt[0], -24 + (pt[1] + 24) * LEGK]; }); }); // Bigfoot's long legs
    // sleeves (owner, Dec 12 2026, round 7: "Puffy jacket on the sleeves also"): the expedition suit covers arms, legs
    // and body in orange; the puffy jacket puts fat blue sleeves on the arms
    var suit = gear.indexOf("suit") >= 0, sleeve = suit ? SUIT : HikeNew.sleeve(gear, step) || HikeFun.sleeve(gear) || (gear.indexOf("puffy") >= 0 ? "#3A9FD8" : "");
    var trousers = suit ? SUIT : HikeNew.legs(gear, step) || HikeFun.legs(gear); // the suit, the superhero suit or the tuxedo cover the legs and body too
    if (!suit && HikeNew.rain(gear, step, 0)) legs.forEach(function (lg, i) { // rainbow suit: each leg its own colour
      g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(lg[0][0], lg[0][1]); g.lineTo(lg[1][0], lg[1][1]); HikeWear.limb(g, HikeNew.rain(gear, step, i));
    });
    else {
      g.beginPath();
      legs.forEach(function (lg) { g.moveTo(hip[0], hip[1]); g.lineTo(lg[0][0], lg[0][1]); g.lineTo(lg[1][0], lg[1][1]); });
      var cap = g.lineCap; if (me && gear.indexOf("tux") >= 0) g.lineCap = "butt"; // tuxedo trousers end square, inside the dress shoes (owner, Dec 17 2026: "eliminate the round foot nubs. Shouldn't extend past the shoes")
      HikeWear.limb(g, trousers); g.lineCap = cap;
    }
    if (gear.indexOf("gaiters") >= 0) HikeWear.gaiters(g, legs);
    if (me) HikeExtras.feet(g, legs.map(function (lg) { return lg[1]; }), !!me.bigfoot); // Bigfoot feet
    if (me) HikeWear.feet(g, legs.map(function (lg) { return lg[1]; }), gear, step); // snowshoes, microspikes, flip-flops
    if (me) HikeFun.feet(g, legs.map(function (lg) { return lg[1]; }), gear); // clown shoes, golden boots, tuxedo dress shoes
    if (me) HikeIdeas.feet(g, legs.map(function (lg) { return lg[1]; }), gear, step, legs, hip); // the Dec 18 2026 ideas (js/hikeideas.js)
    if (me && me.shoes) HikeRides.shoes(g, me.shoes, legs.map(function (lg) { return lg[1]; }), performance.now(), !!me.fire); // skates, rocket shoes: on the feet
    if (me && !me.sit && !bike) HikeKit.feet(g, legs.map(function (lg) { return lg[1]; }), gear); // fins, skis
    var bent = !!bendNext; if (bent) { g.save(); g.translate(hip[0], hip[1]); g.rotate(bendNext); g.translate(-hip[0], -hip[1]); } bendNext = 0; // a bow: from the waist up
    if (gear.indexOf("blade") >= 0) { if (me && me.glow) { g.save(); g.shadowColor = "#66ffff"; g.shadowBlur = 16; } HikeKit.blade(g, neck); if (me && me.glow) g.restore(); } // hit by lightning: it glows (js/hikesecrets.js) // the Shardblade, on the back behind the pack
    HikeWeapons.back(g, neck, gear); // the other virtual peak weapons, the same way
    if (gear.indexOf("cape") >= 0) HikeWear.cape(g, hip, neck, step); // behind the pack
    packStep = step; if (!(me && gear.indexOf("llama") >= 0)) pack(g, neck, me ? me.pack : "day", me ? me.gear : [], me ? HikeNew.rain(gear, step, 5) || me.colour : PAPER); // the rainbow suit changes the pack colour too g.lineWidth = 3.2; // with the Pack llama your pack rides on the llama (js/hikefun.js)
    g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(neck[0], neck[1]); HikeWear.limb(g, trousers); // body
    HikeFun.back(g, gear, neck, step); // jetpack, bubble machine (on the pack)
    HikeNew.back(g, gear, neck, step); // yoga mat, pillows
    HikeIdeas2.back(g, gear, neck, step); // the Dec 18 2026 ideas: paddle, pizza boxes, percolator, pool noodles, raccoon
    HikeFun.body(g, gear, hip, neck, step); // kilt, tutu, tuxedo
    HikeIdeas.body(g, gear, hip, neck, step); // the Dec 18 2026 ideas: flannel, hi-vis, life jacket...
    HikeNew.body(g, gear, hip, neck, step); // Fit Source shirt, really complicated shirt, TC Tugger's, dice in the fedora pocket
    HikeFun.shoulder(g, gear, neck, step); // the chipmunk or the parrot
    if (me && me.gear.indexOf("puffy") >= 0) HikeExtras.puffy(g, hip, neck);
    if (gear.indexOf("poncho") >= 0) HikeWear.poncho(g, hip, neck);
    var rock = !!me && me.gear.indexOf("rock") >= 0 && !cheer && !check && !bike; // Big rock: held out in front instead of the pole
    var hand = me && !cheer && !check && !bike && !act ? HikeFun.held(gear) || HikeNew.held(gear) || HikeIdeas2.held(gear) : ""; // poles, cone, boombox, map, disco ball, trophy (js/hikefun.js)
    if (check) { HikeKit.checkArms(g, neck, sleeve, INK); cheer = true; } // both hands holding up the million dollar check
    var canoe = !!me && gear.indexOf("canoe") >= 0 && !cheer && !check && !bike && !act && !seated; // both hands up holding the canoe (owner, Dec 17 2026)
    if (canoe) { g.beginPath(); g.moveTo(neck[0] - 9, neck[1] - 22); g.lineTo(neck[0] - 7, neck[1] - 6); g.lineTo(neck[0] + 1, neck[1] + 5); g.lineTo(neck[0] + 9, neck[1] - 6); g.lineTo(neck[0] + 13, neck[1] - 23); HikeWear.limb(g, sleeve); }
    else if (me && me.pin !== undefined) { // an earthquake on a board or bike: both arms pinwheel (hidden extra 31)
      [0, Math.PI].forEach(function (o) { var a = (me && me.pin || 0) + o; g.beginPath(); g.moveTo(neck[0] + 1, neck[1] + 5); g.lineTo(neck[0] + 1 + Math.cos(a) * 15, neck[1] + 5 + Math.sin(a) * 15); HikeWear.limb(g, sleeve); });
    }
    else if (me && me.mj) { // the Moonwalk spotlight pose (hidden extra 17): one hand to the belt, the other straight up, gloved
      g.beginPath(); g.moveTo(neck[0] + 1, neck[1] + 5); g.lineTo(neck[0] + 6, neck[1] + 13); g.lineTo(neck[0] + 4, neck[1] + 21); HikeWear.limb(g, sleeve);
      g.beginPath(); g.moveTo(neck[0] + 1, neck[1] + 5); g.lineTo(neck[0] + 5, neck[1] - 8); g.lineTo(neck[0] + 6, neck[1] - 22); HikeWear.limb(g, sleeve);
      glove(g, neck[0] + 6, neck[1] - 22);
    }
    else if (bike && me && me.noHands) { // Bike downhill in a wheelie: no hands, both arms up (hidden extra 1)
      g.beginPath(); g.moveTo(neck[0] - 10, neck[1] - 18); g.lineTo(neck[0] + 1, neck[1] + 4); g.lineTo(neck[0] + 13, neck[1] - 18); HikeWear.limb(g, sleeve);
    }
    else if (bike) { g.beginPath(); g.moveTo(neck[0] + 1, neck[1] + 5); g.lineTo(neck[0] + 8, neck[1] + 11); g.lineTo(neck[0] + 13, neck[1] + 17); HikeWear.limb(g, sleeve); } // hands on the handlebars
    else if (act) arm(g, neck, act, sleeve); // waving or slapping, with the free arm
    else if (wx && wx.kind === "hurricane" && wx.k > 0) { /* the arm holds the inside-out umbrella (drawn with the head) */ }
    else { g.beginPath(); g.moveTo(neck[0] + 1, neck[1] + 5); g.lineTo(neck[0] + 4 - stride * 6, neck[1] + 16); if (!cheer && !rock && !hand) HikeWear.limb(g, sleeve); if (me && me.glove && !cheer && !rock && !hand) glove(g, neck[0] + 4 - stride * 6, neck[1] + 16); } // arm, swinging against the front leg; the Moonwalk spotlight's glove
    g.lineWidth = 1.4;
    if (bike || check || canoe || (me && me.slide) || seated || (me && me.pogo) || bent || (me && (me.mj || me.pin !== undefined))) { /* no pole (bowing: it would go into the trail) */ }
    else if (cheer) { // both arms up, pole held high
      var other = suit ? sleeve : HikeNew.rain(gear, step, 4) || sleeve; // rainbow suit: the other arm its own colour
      g.lineWidth = 3.2; g.beginPath(); g.moveTo(neck[0] - 12, neck[1] - 16); g.lineTo(neck[0], neck[1] + 3); HikeWear.limb(g, other);
      g.beginPath(); g.moveTo(neck[0], neck[1] + 3); g.lineTo(neck[0] + 14, neck[1] - 16); HikeWear.limb(g, sleeve);
      g.lineWidth = 1.4; g.beginPath(); g.moveTo(neck[0] + 14, neck[1] - 16); g.lineTo(neck[0] + 22, neck[1] - 34); g.stroke();
    } else if (hand) { (HikeIdeas2.mine(hand) ? HikeIdeas2.hands : HikeNew.mine(hand) ? HikeNew.hands : HikeFun.hands)(g, hand, neck, stride, function (gg) { gg.save(); gg.strokeStyle = INK; HikeWear.limb(gg, sleeve); gg.restore(); }); // instead of the arm and the pole (the arm in the hiker's own ink: hidden in the previews)
    } else if (rock) { // owner, Dec 12 2026: "big rock accessory that you hold out in front, instead of the walking stick"
      g.lineWidth = 3.2; g.beginPath(); g.moveTo(neck[0] + 1, neck[1] + 5); g.lineTo(neck[0] + 14, neck[1] + 10); HikeWear.limb(g, sleeve); // both arms straight out
      var rx = neck[0] + 22, ry = neck[1] + 10 + (stride > 0 ? 1 : -1); // bobs a little with each step
      g.fillStyle = "#C9CCD1"; g.lineWidth = 1.8; g.beginPath();
      g.moveTo(rx - 9, ry + 6); g.lineTo(rx - 10, ry - 2); g.lineTo(rx - 4, ry - 9); g.lineTo(rx + 5, ry - 8); g.lineTo(rx + 10, ry - 1); g.lineTo(rx + 8, ry + 7); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(rx - 3, ry - 3); g.lineTo(rx + 2, ry + 1); g.stroke(); // a crack
      g.lineWidth = 1.4;
    } else { g.beginPath(); g.moveTo(neck[0] + 4 - stride * 6, neck[1] + 14); g.lineTo(neck[0] + 9 - stride * 10, 1); g.stroke(); } // pole
    if (me) HikeFun.tuxFront(g, me.gear, neck); // over the arms
    var wear = me ? me.gear.filter(function (x) { return !(x === "hat" && wx && HikeWeather.hatOff(wx)); }) : [], hx = neck[0] + 3, hy, top, rad; // the wind takes the sun hat
    if (me && me.chomp !== undefined) { // Gummy worm rush: a big head that eats the worms (owner, Dec 17 2026: "replace
      // the head with a big head that actually eats the gummy worms"); the mouth opens and shuts on the worms coming in
      rad = CHOMP_R; hy = neck[1] - rad + 4;
      // A cartoon face looking out of the screen (owner, Dec 20 2026: "Make the eat gummy worm head less Pac-Man-y, just
      // a cartoon head"; photo heads face the screen, owner Dec 17 2026): big eyes watching the worms come in from the
      // right, eyebrows, and a round mouth in the middle that opens and shuts on them.
      var cx = hx, cy = neck[1] - CHOMP_R + 4, cr = CHOMP_R; // same as hy, rad (typed for the closures below)
      var open = Math.abs(Math.sin(me.chomp / 110)); // 0 shut .. 1 wide
      g.save(); g.lineWidth = 2; g.strokeStyle = INK;
      [-1, 1].forEach(function (sd) { g.beginPath(); g.arc(cx + sd * cr, cy + 1, 4, 0, Math.PI * 2); g.fillStyle = PAPER_W; g.fill(); g.stroke(); }); // ears
      g.beginPath(); g.arc(cx, cy, cr, 0, Math.PI * 2); g.fillStyle = PAPER_W; g.fill(); g.stroke(); // the head
      g.beginPath(); [-5, 0, 5].forEach(function (d) { g.moveTo(cx + d, cy - cr + 1); g.lineTo(cx + d + 2, cy - cr - 5); }); g.stroke(); // a tuft of hair
      [-1, 1].forEach(function (sd) {
        var ex = cx + sd * 7, ey = cy - 5;
        g.beginPath(); g.ellipse(ex, ey, 4.2, 5.4, 0, 0, Math.PI * 2); g.fillStyle = PAPER_W; g.fill(); g.lineWidth = 1.4; g.stroke(); // eye
        g.beginPath(); g.arc(ex + 1.6, ey - 1, 2.1, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); // pupil, looking at the worms
        g.lineWidth = 1.6; g.beginPath(); g.moveTo(ex - 4, ey - 8 - sd * 0.5); g.lineTo(ex + 4, ey - 9 + sd * 0.5); g.stroke(); // eyebrow
      });
      var mw = 7 + open * 2, mh = 1.5 + open * 6, my = cy + 8;
      g.beginPath(); g.ellipse(cx, my, mw, mh, 0, 0, Math.PI * 2); g.fillStyle = "#7a1010"; g.fill(); g.lineWidth = 1.6; g.stroke(); // mouth
      if (open > 0.3) {
        g.save(); g.beginPath(); g.ellipse(cx, my, mw, mh, 0, 0, Math.PI * 2); g.clip();
        g.fillStyle = PAPER_W; g.fillRect(cx - mw, my - mh, mw * 2, 2.2); // top teeth
        g.fillStyle = "#e06a7a"; g.beginPath(); g.ellipse(cx, my + mh * 0.7, mw * 0.6, mh * 0.5, 0, 0, Math.PI * 2); g.fill(); // tongue
        g.restore();
      }
      g.restore();
    } else if (me && me.head) { // a crew member's picture for a head (owner, Dec 11 2026), a bit bigger than the stick head
      var S = 22, y0 = neck[1] - 7 - S / 2 - 2;
      hy = neck[1] - 9; rad = S / 2;
      g.save();
      if (me.head.round) { g.beginPath(); g.arc(hx, hy, rad, 0, Math.PI * 2); g.clip(); }
      var im = me.head.img, k = Math.max(S / im.naturalWidth, S / im.naturalHeight); // cover the square, keep the shape
      g.drawImage(im, hx - im.naturalWidth * k / 2, y0 + S / 2 - im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k);
      g.restore();
      if (me.head.round) { g.lineWidth = 1.4; g.beginPath(); g.arc(hx, hy, rad, 0, Math.PI * 2); g.stroke(); }
    } else {
      hy = neck[1] - 7; rad = 6;
      g.fillStyle = INK; g.beginPath(); g.arc(hx, hy, rad, 0, Math.PI * 2); g.fill(); // head
      if (!wear.some(function (x) { return ["hat", "woolhat", "cowboy", "viking", "pirate", "wizard", "crown", "clava", "bugnet"].indexOf(x) >= 0; }) && !suit) { g.beginPath(); g.moveTo(hx, hy - 4); g.lineTo(hx + 10, hy - 2); g.lineTo(hx, hy + 1); g.fill(); } // cap brim
    }
    top = hy - rad;
    if (wear.indexOf("bandana") >= 0) { // red, tied round the forehead (owner, Dec 12 2026), the knot's ends behind
      g.save(); g.fillStyle = "#D21219"; g.beginPath(); g.arc(hx, hy, rad + 0.6, 0, Math.PI * 2); g.clip();
      g.fillRect(hx - rad - 1, hy - rad * 0.62, rad * 2 + 2, Math.max(3.4, rad * 0.5)); g.restore();
      g.fillStyle = "#D21219"; g.strokeStyle = OUTLINE; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(hx - rad + 1, hy - rad * 0.45); g.lineTo(hx - rad - 7, hy - rad * 0.2); g.lineTo(hx - rad - 5, hy - rad * 0.55 + 4); g.closePath(); g.fill(); g.stroke();
    }
    if (wear.indexOf("lamp") >= 0) { // a yellow beam ahead, and the lamp on the forehead
      // owner, Dec 12 2026: "should have a yellow light beam": solid ADK yellow, fading out toward its far end
      // and (owner, Dec 12 2026) "should go to edge of screen": long enough to leave the picture at any size
      var L = 700, beam = g.createLinearGradient(hx + rad, 0, hx + rad + L, 0);
      beam.addColorStop(0, "rgba(248, 186, 15, .85)"); beam.addColorStop(1, "rgba(248, 186, 15, .3)");
      g.fillStyle = beam;
      g.beginPath(); g.moveTo(hx + rad - 1, hy - rad * 0.4); g.lineTo(hx + rad + L, hy - rad - L * 0.22); g.lineTo(hx + rad + L, hy + L * 0.16); g.closePath(); g.fill();
      g.fillStyle = "#F8BA0F"; g.strokeStyle = OUTLINE; g.lineWidth = 1; g.beginPath(); g.arc(hx + rad - 1, hy - rad * 0.4, 2.2, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    if (wear.indexOf("hat") >= 0) sunHat(g, hx, top);
    if (suit) HikeWear.hood(g, hx, hy, rad);
    HikeFun.face(g, wear, hx, hy, rad); // bug net, balaclava (fake mustache deleted, owner Dec 17 2026)
    HikeFun.head(g, wear, hx, hy, rad, top); // cowboy hat, viking helmet, pirate hat, wizard hat, crown, canoe
    HikeIdeas.head(g, wear, hx, hy, rad, top); // the Dec 18 2026 ideas (hats, face things, the frog)
    HikeNew.head(g, wear, hx, hy, rad, top); // facing you: slicked-back hair, Sabres hat, fedora (wig and bug-net tent deleted, owner Dec 17 2026)
    if (wear.indexOf("woolhat") >= 0) HikeWear.woolhat(g, hx, top, rad);
    if (wear.indexOf("shades") >= 0 && !(wx && HikeWeather.wet(wx))) HikeWear.shades(g, hx, hy, rad);
    if (wear.indexOf("goggles") >= 0) HikeExtras.goggles(g, hx, hy, rad);
    if (wear.indexOf("snorkel") >= 0) HikeKit.snorkel(g, hx, hy, rad);
    else if (!me && HikeGear.wearing("snorkel")) HikeKit.snorkel(g, hx, hy, rad); // the hikers you pass are snorkelling too (owner, Dec 17 2026)
    if (wx) HikeWeather.gear(g, wx, neck, hx, hy);
    if (me && me.bunny) HikeExtras.ears(g, hx, top - (wear.indexOf("hat") >= 0 || wear.indexOf("woolhat") >= 0 ? 5 : 0), step); // on top of any hat
    if (me && me.flies) flies(g, step, hx, hy); // round the head, so they tip with it on a slope (owner, Dec 12 2026)
    if (check) HikeKit.check(g, neck, "You", me && me.from || "Sparky"); // in front of everything (owner); always "Pay to the order of You", signed by Sparky (owner, Dec 17 2026)
    if (bent) g.restore();
    g.restore();
  }
  // A bow: everything above the hips tips forward, the legs stay standing (owner, Dec 19 2026: "Bow deeply interaction
  // should bend at the waist"). Set just before a hiker() call; that call uses it up. a = radians, forward is +.
  var bendNext = 0;
  /** one sparkly white glove (the Moonwalk spotlight, hidden extra 17) @param {CanvasRenderingContext2D} g @param {number} x @param {number} y */
  function glove(g, x, y) { g.save(); g.fillStyle = "#ffffff"; g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, 3.6, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore(); }
  function sunHat(/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ hx, /** @type {number} */ top) { // wide-brimmed sun hat: the brim well past the head (owner, Dec 17 2026: "Sun hat looks too small. Needs a bigger brim")
    g.fillStyle = HAT_TAN; g.strokeStyle = OUTLINE; g.lineWidth = 1.4; // tan, outlined (owner, Dec 17 2026: "Make the sun hat tan.")
    g.beginPath(); g.ellipse(hx, top + 2, 21, 3, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(hx - 8, top - 8, 16, 10, 4); g.fill(); g.stroke();
    g.fillStyle = "#6b4f2a"; g.fillRect(hx - 8, top - 1, 16, 2.5); // a darker band
  }
  /** Just the hats in wear, on a head at (hx, hy) of radius rad (the Bike downhill's hat flying off, hidden extra 1)
   * @param {CanvasRenderingContext2D} g @param {string[]} wear @param {number} hx @param {number} hy @param {number} rad */
  function hats(g, wear, hx, hy, rad) {
    var top = hy - rad;
    if (wear.indexOf("hat") >= 0) sunHat(g, hx, top);
    HikeFun.head(g, wear, hx, hy, rad, top); HikeIdeas.head(g, wear, hx, hy, rad, top); HikeNew.head(g, wear, hx, hy, rad, top);
    if (wear.indexOf("woolhat") >= 0) HikeWear.woolhat(g, hx, top, rad);
  }
  /** @param {number} a */
  function bend(a) { bendNext = a; }

  // The free arm waving (hand up, rocking side to side), saluting, reaching out, or slapping (wound back, then swung out to head height).
  /** @param {CanvasRenderingContext2D} g @param {number[]} neck @param {Act} act @param {string} sleeve */
  function arm(g, neck, act, sleeve) {
    var t = act.t, sx = neck[0] + 1, sy = neck[1] + 5, hand;
    if (act.kind === "wave") hand = [sx + 10 + Math.sin(t * 16) * 7, sy - 30];
    else if (act.kind === "salute") hand = [sx + 9, sy - 17]; // fingers to the brow
    else if (act.kind === "reach") hand = [sx + 20, sy - 3]; // straight out in front (high five, fist bump, handing over)
    // dance moves (js/hikechat.js groove()): the disco point (up high, then down across), the robot (stiff, three
    // jerky stops), the sprinkler (straight out, clicking upward and back)
    else if (act.kind === "five") { // the high five: hand up, then swung to where the hands meet (act.to), held, then down
      var up = [sx + 6, sy - 24], hit = up;
      if (act.to) { var q = g.getTransform().inverse().transformPoint(act.to); hit = [q.x, q.y]; }
      var H = HikeChat.FIVE_HIT, e = t < 0.5 ? t / 0.5 : 1, f = t < 0.5 ? 0 : t < H ? (t - 0.5) / (H - 0.5) : t < H + 0.6 ? 1 : Math.max(0, 1 - (t - H - 0.6) / 0.4);
      hand = [sx + 4 + (up[0] - sx - 4) * e + (hit[0] - up[0]) * f, sy + 14 + (up[1] - sy - 14) * e + (hit[1] - up[1]) * f];
    }
    else if (act.kind === "disco") hand = Math.floor(t * 4) % 2 ? [sx + 16, sy - 30] : [sx - 9, sy + 15];
    else if (act.kind === "robot") hand = [[sx + 13, sy + 1], [sx + 13, sy - 13], [sx + 3, sy - 15]][Math.floor(t * 3) % 3];
    else if (act.kind === "sprinkler") { var sa = -0.1 - (Math.floor(t * 8) % 6) * 0.16; hand = [sx + Math.cos(sa) * 21, sy + Math.sin(sa) * 21]; }
    else hand = t < 0.4 ? [sx - 12 * Math.min(1, t / 0.25), sy + 4] : t < 0.55 ? [sx - 12 + 40 * (t - 0.4) / 0.15, sy + 4 - 12 * (t - 0.4) / 0.15] : [sx + 26, sy - 8];
    g.lineWidth = 3.2; g.beginPath(); g.moveTo(sx, sy); g.lineTo((sx + hand[0]) / 2 + (act.kind === "wave" ? 5 : 0), (sy + hand[1]) / 2 + 2); g.lineTo(hand[0], hand[1]); HikeWear.limb(g, sleeve);
    g.fillStyle = INK; g.beginPath(); g.arc(hand[0], hand[1], 2.6, 0, Math.PI * 2); g.fill(); // the hand
  }

  // Backpacks (js/hikegear.js, owner Dec 11 2026: "5 backpack options (different styling and colors)"), filled in the
  // colour picked with the same black outline, plus the accessories that ride on the pack. Other hikers: plain white.
  /** @param {CanvasRenderingContext2D} g @param {number[]} neck @param {string} kind @param {string[]} wear @param {string} col fill */
  function pack(g, neck, kind, wear, col) {
    var x = neck[0], y = neck[1], tilted = false;
    g.strokeStyle = INK; g.lineWidth = 2; // the pack itself is part of the hiker: invisible in the previews
    /** @param {number} a @param {number} b @param {number} w @param {number} ht @param {number} r @param {string} [f] */
    function box(a, b, w, ht, r, f) { g.fillStyle = f || col; g.beginPath(); g.roundRect(a, b, w, ht, r); g.fill(); g.stroke(); }
    /** @param {number} a @param {number} b @param {number} c @param {number} d */
    function ln(a, b, c, d) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    if (wear.indexOf("guitar") >= 0) HikeExtras.guitar(g, x - 19, y + 15); // slung across the back, behind the pack (owner, Dec 12 2026: "make it bigger")
    if (kind === "balloon") { // a small pack with balloons tied on (js/hikeballoon.js)
      box(x - 14, y + 1, 10, 16, 3);
      HikeBalloon.balloons(g, x, y, balloonState); g.strokeStyle = OUTLINE; g.lineWidth = 2;
    } else if (kind === "tower") { // owner, Dec 12 2026: "an extra tall pack that flops": a tall stack that sways each step
      box(x - 17, y + 2, 12, 18, 3);
      g.save(); tilted = true;
      g.translate(x - 11, y + 2); g.rotate(packStep % 2 ? 0.3 : -0.12); g.translate(-(x - 11), -(y + 2)); // everything on top flops with it
      box(x - 16, y - 40, 10, 43, 3);
      ln(x - 16, y - 26, x - 6, y - 26); ln(x - 16, y - 12, x - 6, y - 12); // stuff sacks stacked up
    } else if (kind === "carrier") { // a baby carrier: a frame pack with a fabric seat and the baby looking out
      // over your shoulder (owner, Dec 18 2026; sun shade removed, owner Dec 18 2026: "Delete the sun cover on the baby carrier"). The baby's face is a crew member's photo (HikeGear.babyHead) or drawn.
      var by = y - 6 - HikeSecrets3.babyUp(), bx = x - 11, wv = HikeSecrets3.babyWave(); // bouncing with your Bunny hops; waving at hikers (hidden extras 23, 45)
      ln(x - 4, y - 2, x - 4, y + 27); ln(x - 4, y + 27, x - 10, y + 27); // the frame (top cut down with the shade gone) and kickstand
      g.strokeStyle = INK; g.lineWidth = 2;
      g.beginPath(); g.moveTo(bx - 3, by + 6); if (wv > -2) g.lineTo(bx - 9 + wv * 2.5, by - 3); else g.lineTo(bx - 4, by + 14); g.moveTo(bx + 3, by + 6); g.lineTo(bx + 4, by + 12); g.stroke(); // little arms on the rim (the outer one up, waving)
      var bh = typeof HikeGear !== "undefined" ? HikeGear.babyHead() : null, br = 5.5;
      if (bh) { var im = bh.img, sq = br * 2.4, kk = Math.max(sq / im.naturalWidth, sq / im.naturalHeight);
        g.save(); if (bh.round) { g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.clip(); }
        g.drawImage(im, bx - im.naturalWidth * kk / 2, by - im.naturalHeight * kk / 2, im.naturalWidth * kk, im.naturalHeight * kk); g.restore();
      } else { // a drawn baby: round face, two dot eyes, a smile, one curl of hair
        g.fillStyle = "#f3d2b4"; g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill(); g.lineWidth = 1.2; g.stroke();
        g.fillStyle = INK; g.beginPath(); g.arc(bx - 2, by - 0.5, 0.7, 0, Math.PI * 2); g.arc(bx + 2, by - 0.5, 0.7, 0, Math.PI * 2); g.fill();
        g.lineWidth = 0.8; g.beginPath(); g.arc(bx, by + 1.2, 1.8, 0.2, Math.PI - 0.2); g.stroke();
        g.beginPath(); g.arc(bx + 0.5, by - br - 0.5, 1.3, Math.PI * 0.2, Math.PI * 1.6); g.stroke();
        g.lineWidth = 2;
      }
      HikeSecrets3.laugh(g, bx, by); // "ha ha" after a Bunny hop
      box(x - 18, y + 4, 14, 17, 4); // the seat, in the pack's colour
      ln(x - 18, y + 9, x - 4, y + 9); // the rim
      [-1, 1].forEach(function (s) { g.lineWidth = 2; g.beginPath(); g.moveTo(x - 11 + s * 3, y + 20); g.lineTo(x - 11 + s * 4 + (packStep % 2 ? s : -s), y + 27); g.stroke(); }); // little legs kicking
    } else if (kind === "sled") { HikeExtras.sled(g, col); } // nothing on the back: a sled on a rope behind
    else if (kind === "fanny") { /* drawn last, in front of the guitar */ }
    else if (kind === "big") {
      box(x - 17, y - 4, 13, 24, 3);
      ln(x - 17, y + 8, x - 4, y + 8); // lid strap
      box(x - 18, y + 20, 15, 5, 2.5, PAPER); // sleeping pad roll
    } else if (kind === "frame") {
      ln(x - 4, y - 8, x - 4, y + 27); ln(x - 4, y - 8, x - 10, y - 8); ln(x - 4, y + 27, x - 9, y + 27); // the frame
      box(x - 17, y - 1, 12, 20, 2);
      ln(x - 17, y + 9, x - 5, y + 9); // pocket seam
    } else if (kind === "ruck") {
      box(x - 17, y + 1, 13, 19, 6);
      g.fillStyle = col; g.beginPath(); g.moveTo(x - 17, y + 6); g.quadraticCurveTo(x - 10.5, y + 13, x - 4, y + 6); g.stroke(); // flap
      box(x - 12, y + 10, 3, 3, 0.5, PAPER); // buckle
    } else { box(x - 14, y + 1, 10, 18, 3); ln(x - 14, y + 7, x - 4, y + 7); } // daypack
    if (kind === "fanny") box(x - 9, y + 17, 8, 6, 2);
    if (tilted) g.restore();
  }

  // Black flies: a small cloud of flies buzzing around the hiker's head; they move every step.
  /** @param {CanvasRenderingContext2D} g @param {number} step @param {number} hx @param {number} hy the head's middle */
  function flies(g, step, hx, hy) {
    g.fillStyle = OUTLINE;
    for (var i = 0; i < 14; i++) {
      var a = noise(i * 3.1 + step * 0.37) * Math.PI * 2, d = 10 + noise(i + step * 0.11) * 18;
      g.fillRect(hx + 1 + Math.cos(a) * d, hy - 3 + Math.sin(a) * d * 0.8, 1.6, 1.6);
    }
  }

  // One pack on its own, drawn big, for the pack list on the "Your hiker" page (owner, Dec 12 2026: "Show preview of
  // packs in the menu"), in the colour picked. A short line stands in for the hiker's back so the frame and the fanny
  // pack sit where they ride.
  /** @param {HTMLCanvasElement} c @param {string} kind @param {string} col */
  function packPreview(c, kind, col) {
    var s = HikeDraw.fit(c), g = s.g;
    g.clearRect(0, 0, s.w, s.h);
    var k = s.h / 40; // packs run from 9 above the neck to 27 below
    if (kind === "balloon") { k = s.h / 122; g.save(); g.translate(s.w / 2 + 12 * k, s.h - 22 * k); balloonState = "up"; }
    else if (kind === "tower") { k = s.h / 68; g.save(); g.translate(s.w / 2 + 9 * k, s.h - 25 * k); packStep = 1; }
    else if (kind === "carrier") { k = s.h / 58; g.save(); g.translate(s.w / 2 + 11 * k, 29 * k); } // taller: the baby on top
    else if (kind === "sled") { k = s.w / 90; g.save(); g.translate(s.w - 4 * k, s.h / 2 + 16 * k); } // wider: the sled sits behind
    else g.save(), g.translate(s.w / 2 + 9 * k, s.h / 2 - 9 * k);
    g.scale(k, k);
    g.strokeStyle = INK; g.lineWidth = 3.2; g.lineCap = "round"; g.lineJoin = "round";
    if (kind === "sled") { g.beginPath(); g.moveTo(0, -24); g.lineTo(0, -40); g.stroke(); pack(g, [0, -46], kind, [], col); } // the hiker's middle, belt, rope, sled
    else { g.beginPath(); g.moveTo(0, -2); g.lineTo(0, 26); g.stroke(); pack(g, [0, 0], kind, [], col); } // the back
    g.restore();
  }

  /** Set the hiker's line colour (the previews only), giving back the old one. @param {string} c @returns {string} */
  function ink(c) { var was = INK; INK = c; return was; }
  return { bend: bend, hats: hats, hiker: hiker, pack: pack, packPreview: packPreview, balloons: balloons, ink: ink };
})();
