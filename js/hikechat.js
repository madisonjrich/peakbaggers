// @ts-check
// HIKING SIMULATOR: WHAT YOU CAN DO WHEN YOU MEET SOMEONE (owner approved the lists Dec 13 2026, on the unlock list
// page). A hiker coming down: two choices, Slap for the first hiker of a hike, then the next from the pool in turn,
// and always Wave (owner, Dec 16 2026). Animals (now and then) and every bear ask too, each with its own choices. Everything here is for
// fun and doesn't move you, except the bear ride (js/hikemeet.js). Slap and feeding a bear get a telling-off pop-up.
// Animations, timings and the words in the speech bubbles are Claude's calls.
/** what happens: label = the button, secs = how long it plays, you / them = the animations, say = a speech bubble
 * (who: "you" or "them"; at = from when, seconds), fx = an extra effect
 * @typedef {{ id: string, label: string, secs: number, you?: string, them?: string, say?: { who: string, text: string, at: number }[], fx?: string }} Chat */
var HikeChat = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff";
  /** @type {Chat} */ var SLAP = { id: "slap", label: "Slap", secs: 1.6, you: "slap", them: "knocked" };
  /** @type {Chat[]} */ var HIKER = [
    { id: "wave", label: "Wave", secs: 1.6, you: "wave", them: "wave" },
    { id: "dance", label: "Dance party", secs: 4, you: "dance", them: "dance", fx: "notes" },
    { id: "five", label: "High five", secs: 2.4, you: "five", them: "five", say: [{ who: "you", text: "Up high!", at: 0.1 }, { who: "them", text: "Yeah!", at: 1.0 }], fx: "clap" },
    { id: "fist", label: "Fist bump", secs: 2, you: "reach", them: "reach", fx: "confetti" },
    { id: "shake", label: "Secret handshake", secs: 2.6, you: "dance", them: "dance", fx: "spin" },
    { id: "bow", label: "Bow deeply", secs: 2.2, you: "bow", them: "bowlow" },
    { id: "salute", label: "Salute", secs: 2, you: "salute", them: "salute" },
    { id: "hug", label: "Hug", secs: 2.2, you: "reach", them: "reach", fx: "hearts" },
    // owner, Dec 18 2026: "Add another output called "make it" but just make it a blurry sensor or a black bar sensor":
    // the other hiker steps in close, then a black "CENSORED" bar covers you both. "Make it" read as "Make out"
    // (dictation); the black bar (not a blur) is Claude's pick of the two.
    { id: "makeout", label: "Make out", secs: 2.8, you: "reach", them: "close", fx: "censor" },
    { id: "rps", label: "Rock paper scissors", secs: 2.6, you: "pump", them: "pump", fx: "rps" },
    { id: "arm", label: "Arm wrestle", secs: 2.4, you: "reach", them: "cheer", say: [{ who: "you", text: "You lose. Again.", at: 1.2 }] },
    { id: "far", label: "How much farther?", secs: 2.4, say: [{ who: "them", text: "Just 10 more minutes!", at: 0.3 }, { who: "you", text: "(It isn't.)", at: 1.5 }] },
    { id: "mix", label: "Share trail mix", secs: 2.2, you: "reach", them: "reach", say: [{ who: "you", text: "They took all the M&Ms.", at: 0.9 }] },
    { id: "hats", label: "Trade hats", secs: 2, you: "reach", them: "reach", say: [{ who: "them", text: "Nice hat.", at: 0.8 }], fx: "hat" },
    { id: "selfie", label: "Take a selfie", secs: 3.4, you: "reach", say: [{ who: "you", text: "Say cheese!", at: 0.2 }], fx: "photo" },
    { id: "duet", label: "Sing a duet", secs: 3, you: "sway", them: "sway", fx: "notes" },
    { id: "joke", label: "Tell a bad joke", secs: 3.6, say: [{ who: "you", text: "Why did the hiker bring a ladder?", at: 0.1 }, { who: "you", text: "To take it to the next level.", at: 1.3 }, { who: "them", text: "Ugh.", at: 2.4 }, { who: "them", text: "(chirp, chirp)", at: 3 }] },
    { id: "race", label: "Race them", secs: 2.4, you: "run", them: "race", say: [{ who: "you", text: "Never mind.", at: 1.7 }] },
    { id: "gaiters", label: "Compliment their gaiters", secs: 2, say: [{ who: "you", text: "Nice gaiters!", at: 0.1 }], fx: "blush" },
    { id: "tree", label: "Pretend to be a tree", secs: 2.6, you: "tree", say: [{ who: "them", text: "...?", at: 0.8 }] }
  ];
  /** @type {Record<string, Chat[]>} */ var ANIMALS = {
    deer: [
      { id: "apple", label: "Feed an apple", secs: 2.4, you: "reach", them: "near", say: [{ who: "them", text: "Crunch.", at: 0.8 }], fx: "apple" }, // then a scolding (owner, Dec 17 2026)
      { id: "stare", label: "Staring contest", secs: 2.6, them: "face", say: [{ who: "you", text: "You blinked first.", at: 1.6 }] }, // the deer turns round to face you (owner, Dec 18 2026: "Make sure the deer turns around")
      // Race deleted (owner, Dec 17 2026: "Eliminate the race option for the deer interaction.")
      { id: "tiptoe", label: "Tiptoe past", secs: 2.4, you: "tiptoe" }],
    chipmunk: [
      { id: "mix", label: "Share trail mix", secs: 2.4, you: "reach", them: "grab", say: [{ who: "you", text: "It took the whole bag.", at: 1.2 }] },
      { id: "pet", label: "Pet it", secs: 2.4, you: "reach", them: "climb", say: [{ who: "you", text: "It's on your hat now.", at: 1.2 }], fx: "munk" },
      { id: "chase", label: "Chase it", secs: 2.6, you: "run", them: "circle" }],
    birds: [
      { id: "whistle", label: "Whistle back", secs: 2.6, fx: "notes" },
      { id: "flap", label: "Flap your arms", secs: 2.2, you: "flap" },
      { id: "crumbs", label: "Feed crumbs", secs: 2.6, you: "reach", fx: "flock" }],
    moose: [
      { id: "bow", label: "Bow", secs: 2.2, you: "bow", say: [{ who: "them", text: "Bonk.", at: 1 }] },
      { id: "antlers", label: "Antler impression", secs: 2.4, you: "cheer", say: [{ who: "them", text: "Not impressed.", at: 1 }] },
      { id: "back", label: "Back away slowly", secs: 2.4, you: "back", say: [{ who: "you", text: "Good call.", at: 1.4 }] },
      { id: "photo", label: "Take a photo", secs: 2.2, you: "run", them: "charge", say: [{ who: "you", text: "Too close!", at: 0.4 }] }],
    bear: [
      { id: "ride", label: "Ask for a ride", secs: 2.2, say: [{ who: "you", text: "Can I get a ride?", at: 0.1 }, { who: "them", text: "Sure.", at: 1.1 }] }, // you ask, it answers, then the ride (owner, Dec 17 2026: "make sure you actually ask for the ride. And the bear says, \"Sure.\"")
      { id: "big", label: "Make yourself big", secs: 2.4, you: "cheer", them: "leave" },
      { id: "back", label: "Back away slowly", secs: 2.4, you: "back", say: [{ who: "you", text: "Good call.", at: 1.4 }] },
      { id: "feed", label: "Feed it", secs: 2.6, you: "reach", them: "near", say: [{ who: "them", text: "Chomp.", at: 0.9 }], fx: "sandwich" }] // the feeding plays, then the telling-off (owner, Dec 17 2026: "should still have an animation for feeding it before you scold")
  };
  var KINDS = ["deer", "chipmunk", "birds", "moose", "bear"];
  // Wearing the snorkel, the animals are sea creatures (js/hikesea.js: deer = fish, chipmunk = crab, birds = jellyfish,
  // moose = octopus, bear = shark), and they ask too, with their own choices (owner, Dec 19 2026: "Add interactions with
  // the sea creatures"). Keyed by the land animal they stand in for. Choices and words are Claude's; none moves you.
  /** @type {Record<string, string>} */ var SEA_NAME = { deer: "school of fish", chipmunk: "crab", birds: "jellyfish", moose: "octopus", bear: "shark" };
  /** @type {Record<string, Chat[]>} */ var SEA = {
    deer: [
      { id: "s-follow", label: "Follow the school", secs: 2.4, you: "run", say: [{ who: "you", text: "Left! No, right!", at: 0.6 }] },
      { id: "s-face", label: "Make a fish face", secs: 2.2, you: "pump", say: [{ who: "them", text: "Blub.", at: 1 }] },
      { id: "s-feed", label: "Share your snack", secs: 2.4, you: "reach", say: [{ who: "you", text: "They ate the wrapper too.", at: 1.2 }] }],
    chipmunk: [
      { id: "s-side", label: "Walk sideways with it", secs: 2.4, you: "tiptoe", say: [{ who: "you", text: "Sideways is faster anyway.", at: 1 }] },
      { id: "s-pinch", label: "Pinch fight", secs: 2.2, you: "reach", say: [{ who: "you", text: "Ow. It won.", at: 1.1 }], fx: "blush" },
      { id: "s-crabdance", label: "Crab dance", secs: 3, you: "dance", fx: "notes" }],
    birds: [
      { id: "s-five", label: "High five it", secs: 2.2, you: "reach", say: [{ who: "you", text: "OUCH.", at: 0.9 }], fx: "blush" },
      { id: "s-around", label: "Swim around it", secs: 2.4, you: "back", say: [{ who: "you", text: "Good call.", at: 1.4 }] },
      { id: "s-glow", label: "Admire the glow", secs: 2.4, you: "sway", say: [{ who: "you", text: "Pretty. Still not touching it.", at: 0.8 }] }],
    moose: [
      { id: "s-shake", label: "Shake all its hands", secs: 2.8, you: "reach", say: [{ who: "you", text: "Eight handshakes later...", at: 1.2 }], fx: "confetti" },
      { id: "s-thumb", label: "Thumb war", secs: 2.6, you: "pump", say: [{ who: "you", text: "It has eight thumbs. You lose.", at: 1.2 }] },
      { id: "s-hide", label: "Play hide and seek", secs: 2.6, you: "tree", say: [{ who: "them", text: "(It's a rock now.)", at: 1 }] }],
    bear: [
      { id: "s-away", label: "Swim away fast", secs: 2.2, you: "run", say: [{ who: "you", text: "Nope. Nope. Nope.", at: 0.3 }] },
      { id: "s-still", label: "Stay very still", secs: 2.6, you: "tree", say: [{ who: "them", text: "...", at: 1 }, { who: "you", text: "It got bored.", at: 1.8 }] },
      { id: "s-smile", label: "Smile back", secs: 2.4, you: "cheer", say: [{ who: "you", text: "That's a lot of teeth.", at: 1 }] }]
  };
  /** the sea creature's choices instead, while the snorkel is on @param {string} kind */
  function sea(kind) { return typeof HikeGear !== "undefined" && HikeGear.wearing("snorkel") ? SEA[kind] : undefined; }
  /** @param {number} n */
  function noise(n) { return HikeArt.noise(n + 0.417); }

  // Owner, Dec 16 2026: "Passing a hiker should present two options. The first option cycles through. The second
  // option is always wave. The first time you see a hiker the first option is slap." So: the first hiker on each hike
  // offers Slap and Wave; after that, the next one from the pool in turn (kept on this phone, so it carries on from
  // hike to hike) and Wave. "First time" read as the first hiker of each hike (Claude's reading).
  var TURN = "pb-sim-chat-turn", MET = "pb-sim-met-hiker";
  // Slap only for the very first hiker you ever meet on this phone, then it's one of the pool in turn (owner, Dec 19
  // 2026: "it should just be the first time someone ever comes across a hiker, not every time that you open the app or
  // start a new hike or resume your hike", "Shuffle the slap interaction")
  function firstEver() {
    try { if (localStorage.getItem(MET)) return false; localStorage.setItem(MET, "1"); return true; } catch (e) { return false; }
  }
  /** the next pool choice in turn (never Wave, which is always there) @returns {Chat} */
  function nextUp() {
    var pool = HIKER.slice(1).concat([SLAP]), n = 0;
    try { n = (Number(localStorage.getItem(TURN)) || 0) % pool.length; localStorage.setItem(TURN, String(n + 1)); } catch (e) { /* private mode */ }
    return pool[n];
  }
  /** The choices to show. Passing hiker: Slap (first of the hike) or the next one in turn, then Wave. An animal:
   * three (the bear always offers the ride). @param {string} kind "passer" or an animal @param {number} i
   * @param {boolean} [first] the first hiker you meet on this hike @returns {Chat[]} */
  function options(kind, i, first) {
    if (kind === "passer") return [first && firstEver() ? SLAP : HikePseudo.on("boombox") ? HIKER[1] : nextUp(), HIKER[0]]; // Boombox: always Dance party (js/hikepseudo.js)
    var wet = sea(kind);
    if (wet) return shuffled(wet, i).slice(0, 3);
    var all = ANIMALS[kind] || [];
    if (kind === "bear") return [all[0]].concat(shuffled(all.slice(1), i).slice(0, 2));
    return shuffled(all, i).slice(0, 3);
  }
  /** @template T @param {T[]} list @param {number} i @returns {T[]} */
  function shuffled(list, i) { return list.map(function (x, j) { return { x: x, k: noise(i * 7.3 + j * 1.9) }; }).sort(function (a, b) { return a.k - b.k; }).map(function (o) { return o.x; }); }
  /** @param {string} kind @param {string} id @returns {Chat | undefined} */
  function find(kind, id) { return (kind === "passer" ? [SLAP].concat(HIKER) : sea(kind) || ANIMALS[kind] || []).filter(function (c) { return c.id === id; })[0]; }
  /** the line over the choices @param {string} kind */
  function question(kind) {
    if (kind === "passer") return "A hiker coming down!";
    if (sea(kind)) return "A " + SEA_NAME[kind] + "!";
    if (kind !== "birds" && HikePseudo.on("wizard")) return "A frog! (It was a " + kind + ".)"; // Wizard hat (js/hikepseudo.js)
    return "A " + (kind === "birds" ? "flock of birds" : kind) + "!";
  }

  // How you move. t = seconds in. Returns changes to how you're drawn.
  /** @param {string} anim @param {number} t @returns {{ arm?: string, cheer?: boolean, bow?: number, lift?: number, pose?: number, dx?: number }} */
  function you(anim, t) {
    switch (anim) {
      case "wave": case "slap": case "salute": return { arm: anim };
      case "reach": return { arm: "reach" };
      case "dance": return groove(t, 0);
      case "five": return { arm: "five", pose: 0 };
      case "cheer": case "tree": return { cheer: true };
      case "pump": return { arm: t % 0.6 < 0.3 ? "reach" : "salute" };
      case "sway": return { bow: Math.sin(t * 4) * 0.15 };
      case "bow": return { bow: 0.7 * Math.sin(Math.PI * Math.min(1, t / 1.6)) };
      case "run": return { pose: Math.floor(t * 10) };
      case "tiptoe": return { pose: Math.floor(t * 2), lift: Math.abs(Math.sin(t * Math.PI * 2)) * 4 };
      case "flap": return { cheer: Math.floor(t * 6) % 2 === 0, lift: Math.sin(Math.PI * Math.min(1, t / 1.6)) * 22 };
      case "back": return { pose: Math.floor(t * 2), dx: -t * 6 };
      default: return {};
    }
  }
  // Dance moves (owner, Dec 17 2026: "Dance party needs better dance moves"): a little routine, one move a second, both
  // dancers in step: the disco point (Saturday Night Fever, hips swinging), raise the roof, the robot (stiff and
  // jerky, no bounce), the sprinkler. The moves and their order are Claude's picks.
  /** @param {number} t seconds in @param {number} off the other dancer's feet are a step apart
   * @returns {{ arm?: string, cheer?: boolean, bow?: number, lift?: number, pose?: number }} */
  function groove(t, off) {
    var move = Math.floor(t) % 4;
    if (move === 0) return { arm: "disco", bow: Math.sin(t * Math.PI * 4) * 0.14, lift: bounce(t) * 0.4, pose: Math.floor(t * 4) + off };
    if (move === 1) return { cheer: true, lift: bounce(t * 1.5) * 1.4, pose: Math.floor(t * 6) + off };
    if (move === 2) return { arm: "robot", bow: (Math.floor(t * 3) % 2) * 0.08, pose: Math.floor(t * 3) + off };
    return { arm: "sprinkler", lift: bounce(t * 2) * 0.3, pose: Math.floor(t * 8) + off };
  }
  // A real high five (owner, Dec 17 2026: "Fix the high five animation so they're actually high-fiving"): the hiker
  // coming down steps in close, both raise a hand, swing, and the hands meet halfway (js/hikehiker.js arm(), FIVE_HIT s
  // in), with a little burst where they slap.
  var FIVE_HIT = 0.8;
  /** how far (px, their own frame) the other hiker has stepped toward you @param {number} t */
  function fiveStep(t) { return Math.min(1, t / 0.5) * 22; }
  /** where the two hands meet, in the scene: halfway between the two necks, a little above them. me, at = your boots
   * and theirs on the trail. @param {number[]} me @param {number[]} at @param {number} t @returns {[number, number]} */
  function fivePoint(me, at, t) {
    var ax = at[0] - fiveStep(t) * 0.9; // they're drawn at 0.9 size, facing you
    return [(me[0] + 1 + ax - 0.9) / 2, (me[1] - 41 + at[1] - 41 * 0.9) / 2 - 20];
  }
  /** the same point in the canvas's own pixels, so an arm drawn in any frame can reach it @param {CanvasRenderingContext2D} g @param {number[]} me @param {number[]} at @param {number} t */
  function fiveTo(g, me, at, t) { var q = fivePoint(me, at, t); return g.getTransform().transformPoint(new DOMPoint(q[0], q[1])); }
  /** a dancer's bounce @param {number} t */
  function bounce(t) { return Math.abs(Math.sin(t * Math.PI * 2)) * 7; }
  // How the hiker coming down moves (drawn facing you, mirrored, so +dx is toward you).
  /** @param {string} anim @param {number} t @returns {{ cheer?: boolean, bow?: number, lift?: number, pose?: number, dx?: number, wave?: boolean, arm?: string }} */
  function them(anim, t) {
    switch (anim) {
      case "wave": return { wave: true };
      case "dance": return groove(t, 1);
      case "five": return { arm: "five", pose: 1, dx: fiveStep(t) }; // steps in close so the hands can meet
      case "close": return { arm: "reach", pose: 1, dx: fiveStep(t) * 1.2 }; // steps right up to you (Make out)
      case "cheer": return { cheer: true };
      case "reach": case "salute": return { arm: anim };
      case "pump": return { arm: t % 0.6 < 0.3 ? "reach" : "salute" };
      case "sway": return { bow: -Math.sin(t * 4) * 0.15 };
      case "bowlow": return { bow: 0.95 * Math.sin(Math.PI * Math.min(1, t / 1.6)) };
      case "race": return { pose: Math.floor(t * 10), dx: -t * t * 40 };
      default: return {};
    }
  }
  // How an animal moves for its choice: [dx, dy] in screen px (+x = ahead, toward you it's -x).
  /** @param {string} anim @param {number} t @returns {[number, number]} */
  function critter(anim, t) {
    switch (anim) {
      case "near": return [-Math.min(1, t / 1.2) * 10, 0];
      case "dash": return [t < 1.2 ? t * 70 : 84, 0];
      case "grab": return [t < 0.8 ? -t * 20 : -16 + (t - 0.8) * 90, 0];
      case "climb": return [-Math.min(1, t) * 40, -Math.sin(Math.PI * Math.min(1, t)) * 30]; // hops at you, then sits on your hat (fx "hat-munk")
      case "circle": return [Math.cos(t * 5) * 30 - 20, Math.sin(t * 5) * 8 - 4];
      case "charge": return [-Math.min(1, t / 0.6) * 40, 0];
      case "leave": return [t * t * 140, 0]; // off the edge of the screen (owner, Dec 17 2026: the bear leaves off-screen)
      default: return [0, 0];
    }
  }

  // Effects and speech bubbles, drawn over the picture. me / at = where you and they stand (screen).
  /** @param {CanvasRenderingContext2D} g @param {Chat} c @param {number} t @param {number[]} me @param {number[]} at @param {number} i */
  function fx(g, c, t, me, at, i) {
    var mid = [(me[0] + at[0]) / 2, Math.min(me[1], at[1])], j;
    g.save(); g.lineCap = "round"; g.lineJoin = "round";
    if (c.fx === "munk" && t >= 1) { g.save(); g.translate(me[0] + 3, me[1] - 66); g.strokeStyle = g.fillStyle = INK; g.lineWidth = 1.6; HikeArt.zoo[1](g, 1.7); g.restore(); } // the chipmunk on your head
    if (c.fx === "hat" && t > 0.5 && t < 1.5) [[me, at], [at, me]].forEach(function (ab, n) { // two hats fly over each other
      var q = (t - 0.5), x = ab[0][0] + (ab[1][0] - ab[0][0]) * q, y = ab[0][1] - 70 - Math.sin(Math.PI * q) * (n ? 20 : 34);
      g.fillStyle = n ? "#6b6b6b" : "#c9a46a"; g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, 8, 2.2, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillRect(x - 4.5, y - 6, 9, 5);
    });
    if (c.fx === "notes") HikeMeet.notes(g, mid[0], mid[1], t);
    if (c.fx === "apple" && t < 0.9) { // a red apple held out, then the bite (owner, Dec 17 2026)
      var ax = me[0] + 14 + Math.min(1, t / 0.5) * (at[0] - me[0] - 30), ay = me[1] - 30;
      g.fillStyle = "#D21219"; g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.arc(ax, ay, 5, 0, Math.PI * 2); g.fill(); g.stroke();
      g.strokeStyle = "#5b3a1c"; g.beginPath(); g.moveTo(ax, ay - 5); g.lineTo(ax + 1, ay - 8); g.stroke();
      g.fillStyle = "#047A3B"; g.beginPath(); g.ellipse(ax + 3, ay - 7, 2.4, 1.2, -0.4, 0, Math.PI * 2); g.fill();
    }
    if (c.fx === "sandwich" && t < 0.95) { // a sandwich held out to the bear, then gone in one bite (owner, Dec 17 2026)
      var sx = me[0] + 14 + Math.min(1, t / 0.55) * (at[0] + 26 - me[0] - 14), sy = me[1] - 34; // to its nose
      g.strokeStyle = INK; g.lineWidth = 1.1;
      g.fillStyle = "#d9a85b"; g.beginPath(); g.roundRect(sx - 8, sy - 6, 16, 4, 2); g.fill(); g.stroke(); // bread
      g.fillStyle = "#047A3B"; g.fillRect(sx - 8, sy - 2, 16, 2); // lettuce
      g.fillStyle = "#D21219"; g.fillRect(sx - 7, sy, 14, 1.5); // tomato
      g.fillStyle = "#d9a85b"; g.beginPath(); g.roundRect(sx - 8, sy + 1.5, 16, 4, 2); g.fill(); g.stroke();
    }
    if (c.fx === "sandwich" && t >= 0.95 && t < 1.6) for (j = 0; j < 6; j++) { // crumbs falling
      g.fillStyle = "#d9a85b"; g.fillRect(at[0] + 20 + j * 3, me[1] - 30 + (t - 0.95) * 40 * (1 + (j % 3) * 0.3), 2, 2);
    }
    // Coloured dots only where they mean something (owner, Dec 17 2026: "Use the colored dots to indicate action in the
    // animations very selectively. Remove it from most of the interactions"): kept for the summit party and the parade;
    // the fist bump gets a small black burst where the fists meet instead of confetti, and the music notes are black.
    if (c.fx === "confetti" && t > 0.7 && t < 1.2) star(g, mid[0], mid[1] - 34);
    if (c.fx === "clap" && t > FIVE_HIT && t < FIVE_HIT + 0.5) { var hit = fivePoint(me, at, t); star(g, hit[0], hit[1]); } // where the hands meet
    if (c.fx === "censor" && t > 0.45) { // a black bar over the two of you, heads to hips, from just after they step in
      var cx = (me[0] + at[0] - fiveStep(t) * 1.2 * 0.9) / 2, cy = Math.min(me[1], at[1]) - 44;
      g.fillStyle = INK; g.fillRect(cx - 34, cy - 18, 68, 30);
      g.fillStyle = PAPER; g.font = "bold 10px Roboto, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("CENSORED", cx, cy - 3);
    }
    if (c.fx === "hearts") for (j = 0; j < 3; j++) { var f = (t / 1.6 + j / 3) % 1; g.globalAlpha = 1 - f; heart(g, mid[0] - 8 + j * 8, mid[1] - 60 - f * 30); }
    if (c.fx === "blush") { g.fillStyle = "rgba(240, 120, 150, .6)"; g.beginPath(); g.arc(at[0] - 4, at[1] - 48, 3, 0, Math.PI * 2); g.fill(); }
    if (c.fx === "photo" && t > 0.9) { // one soft flash (it fades; no strobe), then the selfie Polaroid, big and kept on
      // screen till the end (owner, Dec 17 2026: "Show the selfie Polaroid when you take a Polaroid with hiker interaction")
      g.globalAlpha = Math.max(0, 1 - (t - 0.9) / 0.4) * 0.7; g.fillStyle = PAPER; g.fillRect(-2000, -2000, 6000, 6000); g.globalAlpha = 1;
      var drop = Math.min(1, (t - 0.9) / 0.35), py = Math.max(44, mid[1] - 110) - (1 - drop) * 20;
      g.save(); g.translate(mid[0], py); g.rotate(-0.08); g.globalAlpha = drop;
      g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.rect(-30, -30, 60, 70); g.fill(); g.stroke(); // the white frame, wide at the bottom
      g.fillStyle = "#cfe6f5"; g.fillRect(-25, -25, 50, 48); // sky
      g.fillStyle = "#b9d9a5"; g.fillRect(-25, 13, 50, 10); // a bit of green hill
      g.strokeStyle = INK; g.lineWidth = 1.2;
      [[-10, 4], [10, 2]].forEach(function (f) { // the two of you, heads together, smiling
        g.fillStyle = PAPER; g.beginPath(); g.arc(f[0], f[1], 7, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = INK; g.beginPath(); g.arc(f[0] - 2.4, f[1] - 1.5, 0.9, 0, Math.PI * 2); g.arc(f[0] + 2.4, f[1] - 1.5, 0.9, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(f[0], f[1] + 1, 3, 0.2, Math.PI - 0.2); g.stroke();
        g.beginPath(); g.moveTo(f[0], f[1] + 7); g.lineTo(f[0], 23); g.stroke();
      });
      g.restore();
    }
    if (c.fx === "rps") { var signs = ["Rock", "Paper", "Scissors"], k = Math.min(2, Math.floor(t / 0.6)); bubble(g, mid[0], mid[1] - 70, t < 1.8 ? signs[k] + "..." : ["You win!", "They win.", "A tie."][Math.floor(noise(i + 3.3) * 3)]); }
    if (c.fx === "flock") for (j = 0; j < 9; j++) { var q = Math.min(1, t / 1.2), bx = me[0] + (noise(i + j) - 0.5) * 60, by = me[1] - 20 - noise(i + j + 9) * 60; g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); var x0 = bx + (1 - q) * 160, y0 = by - (1 - q) * 120; g.moveTo(x0 - 5, y0 - 3); g.lineTo(x0, y0); g.lineTo(x0 + 5, y0 - 3); g.stroke(); }
    (c.say || []).forEach(function (s, n) {
      var next = (c.say || [])[n + 1];
      if (t >= s.at && (!next || t < next.at)) bubble(g, s.who === "you" ? Math.min(me[0], at[0] - 20) - 26 : Math.max(at[0], me[0] + 20) + 26, (s.who === "you" ? me[1] : at[1]) - 78, s.text); // one at a time; yours to the left, theirs to the right
    });
    g.restore();
  }
  /** a speech bubble with words in it @param {CanvasRenderingContext2D} g @param {number} x @param {number} y @param {string} text */
  function bubble(g, x, y, text) {
    g.save(); g.font = "500 13px Roboto, system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    var w = Math.min(220, g.measureText(text).width + 16);
    g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.roundRect(x - w / 2, y - 12, w, 24, 10); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x - 4, y + 12); g.lineTo(x, y + 19); g.lineTo(x + 4, y + 12); g.fill(); g.stroke();
    g.fillStyle = INK; g.fillText(text, x, y, 210); g.restore();
  }
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y */
  function star(g, x, y) {
    g.save(); g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath();
    for (var a = 0; a < 8; a++) { var c = Math.cos(a * Math.PI / 4), s = Math.sin(a * Math.PI / 4); g.moveTo(x + c * 6, y + s * 6); g.lineTo(x + c * 12, y + s * 12); }
    g.stroke(); g.restore();
  }
  /** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y */
  function heart(g, x, y) {
    g.fillStyle = "#D21219"; g.beginPath(); g.moveTo(x, y + 4); g.bezierCurveTo(x - 6, y - 1, x - 3, y - 6, x, y - 2); g.bezierCurveTo(x + 3, y - 6, x + 6, y - 1, x, y + 4); g.fill();
  }

  return { FIVE_HIT: FIVE_HIT, fiveTo: fiveTo, bubble: bubble, options: options, find: find, question: question, you: you, them: them, critter: critter, fx: fx, bounce: bounce, KINDS: KINDS };
})();
