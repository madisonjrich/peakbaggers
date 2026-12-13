// @ts-check
// HIKING SIMULATOR: WHAT YOU CAN PICK (the lists only; js/hikegear.js keeps your choices, js/hikesheet.js draws the
// "Pick your hiker" panel). Owner's requests, Dec 11-12 2026. Step counts, peak counts, colours and the winter items
// are Claude's calls unless marked as the owner's. The owner can reorder accessories and cheat codes and change what
// unlocks them in developer mode (js/hikedev.js); those changes live on the sheet (SimConfig tab) and win over the
// defaults here.
/** What unlocks something: "steps" = lifetime simulator steps, "vpeaks" = different peaks summited in the simulator
 * ("virtual peaks"), "peaks" = real 46 peaks logged (owner, Dec 12 2026: "type in the steps, virtual peak, or real
 * peak criteria"). @typedef {"steps" | "vpeaks" | "peaks"} UnlockBy */
/** An accessory. cat = its category (one worn per category); winter = only offered Dec 21 to Mar 21, in place of
 * the summer one named by swap. @typedef {{ id: string, name: string, cat: string, by: UnlockBy, need: number, what: string, winter?: boolean, swap?: string }} Gear */
/** A cheat code. kind: "switch" stays on until tapped off; "boost" = mult steps a tap for secs; "ride" = carried
 * ride.steps in ride.secs; "hold" = carried rate steps a second while you hold the button (up to secs); "pedal" = a
 * Pedal button replaces the step buttons for secs, mult steps a pedal. Then secs of recharge (owner, Dec 12 2026:
 * "make them last 5 seconds, and recharge for 5 seconds"). look = what's drawn. cheat = the hike won't count for the
 * badge (only the Helicopter, owner). winter = winter months only.
 * @typedef {{ id: string, name: string, by: UnlockBy, need: number, kind: "switch" | "boost" | "ride" | "hold" | "pedal", what: string, secs: number, mult: number, cheat: boolean, ride?: { kind: string, steps: number, secs: number }, rate?: number, look?: string, winter?: boolean }} Power */
var HikeItems = (function () {
  "use strict";
  var S = 5; // seconds on, and seconds to recharge (owner, Dec 12 2026)
  // Owner, Dec 12 2026 (round 7): "Lock backpacks and colors behind number of steps", each upgrade a few minutes of
  // tapping; about 10 unlocks by steps within the first hike and 46 by virtual peaks (one per peak). Draft list:
  // project files hiking-sim/round7-unlock-list.md (Claude's numbers, for the owner to change).
  /** Backpacks. The fanny pack is free; three come with virtual peaks. @type {{ id: string, name: string, by: UnlockBy, need: number, what: string }[]} */
  var PACKS = [
    { id: "fanny", name: "Fanny pack", by: "steps", need: 0, what: "Travelling light. Maybe too light." },
    { id: "day", name: "Daypack", by: "steps", need: 700, what: "Light, everything you need for a day hike." },
    { id: "ruck", name: "Canvas rucksack", by: "steps", need: 1800, what: "Round and a little lumpy. A classic." },
    { id: "big", name: "Overnight pack", by: "steps", need: 3300, what: "Tall, with a sleeping pad rolled underneath." },
    { id: "frame", name: "Frame pack", by: "steps", need: 5200, what: "An old-school external frame." },
    { id: "tower", name: "Extra tall pack", by: "vpeaks", need: 5, what: "Taller than you. It flops with every step." },
    { id: "sled", name: "Expedition sled", by: "vpeaks", need: 15, what: "Pulled behind you on a rope. For the winter 46." },
    { id: "balloon", name: "Balloon pack", by: "vpeaks", need: 25, what: "A pack with balloons tied on. What could go wrong?" } // js/hikeballoon.js
  ];
  /** Pack colours: the rainbow (owner, Dec 12 2026), red free, the rest by steps. Each pack keeps its own colour.
   * @type {{ name: string, hex: string, need: number }[]} */
  var COLOURS = [
    { name: "Red", hex: "#D21219", need: 0 }, { name: "Orange", hex: "#F07F1A", need: 300 }, { name: "Yellow", hex: "#F8BA0F", need: 1200 },
    { name: "Green", hex: "#047A3B", need: 2500 }, { name: "Blue", hex: "#3A9FD8", need: 4200 }, { name: "Indigo", hex: "#3F4AA8", need: 6500 }, { name: "Violet", hex: "#8B4FB0", need: 8000 }
  ];
  /** Accessory categories: one item worn from each (owner, Dec 12 2026: "group them in categories to turn them on or off"). */
  var CATS = [["head", "Head"], ["face", "Face"], ["hands", "Hands"], ["body", "Body"], ["feet", "Feet"], ["back", "On your back"]];
  /** Accessories, by virtual peaks. Winter ones (swap = the summer one they stand in for, Dec 21 to Mar 21; owner: "just
   * swapped in place of some of the summer accessories") take the summer one's place and unlock. @type {Gear[]} */
  var GEAR = [
    { id: "blade", name: "Shardblade", cat: "hands", by: "vpeaks", need: 1, what: "A comically large sword. Earned on your first simulator summit." },
    { id: "bandana", name: "Bandana", cat: "head", by: "vpeaks", need: 2, what: "Red, tied round your forehead." },
    { id: "shades", name: "Sunglasses", cat: "face", by: "vpeaks", need: 3, what: "Very cool. Very dark." },
    { id: "hat", name: "Sun hat", cat: "head", by: "vpeaks", need: 4, what: "A wide brim for the open summits. Not wind-proof." },
    { id: "lamp", name: "Headlamp", cat: "head", by: "vpeaks", need: 6, what: "For the alpine start. The beam reaches the edge of the screen." },
    { id: "gaiters", name: "Gaiters", cat: "feet", by: "vpeaks", need: 8, what: "Keeps the mud out of your boots. Mostly." },
    { id: "poncho", name: "Rain poncho", cat: "body", by: "vpeaks", need: 9, what: "Bright yellow. Covers you and your pack." },
    { id: "guitar", name: "Lean-to guitar", cat: "back", by: "vpeaks", need: 10, what: "Someone has to play at the lean-to." },
    { id: "snorkel", name: "Snorkel and fins", cat: "feet", by: "vpeaks", need: 12, what: "For the wet sections. While you wear them, the animals are sea creatures." },
    { id: "rock", name: "Big rock", cat: "hands", by: "vpeaks", need: 14, what: "Carried out in front of you instead of a pole. No reason." },
    { id: "cape", name: "Cape", cat: "body", by: "vpeaks", need: 17, what: "Red, flowing behind you. Heroic." },
    { id: "flops", name: "Flip-flops", cat: "feet", by: "vpeaks", need: 19, what: "Not recommended for the 46. Flip, flop." },
    { id: "check", name: "Million dollar check", cat: "hands", by: "vpeaks", need: 46, what: "One million dollars, held over your head. You can definitely use it in real life (maybe)." },
    { id: "goggles", name: "Goggles", cat: "face", by: "vpeaks", need: 3, winter: true, swap: "shades", what: "For the wind on the summits." },
    { id: "woolhat", name: "Wool hat", cat: "head", by: "vpeaks", need: 4, winter: true, swap: "hat", what: "Striped, with a pom-pom." },
    { id: "spikes", name: "Microspikes", cat: "feet", by: "vpeaks", need: 8, winter: true, swap: "gaiters", what: "Little spikes on your boots for the ice." },
    { id: "puffy", name: "Puffy jacket", cat: "body", by: "vpeaks", need: 9, winter: true, swap: "poncho", what: "Very puffy, sleeves too. Very warm." },
    { id: "shoes", name: "Snowshoes", cat: "feet", by: "vpeaks", need: 12, winter: true, swap: "snorkel", what: "Old-school woven snowshoes. They leave big prints." },
    { id: "suit", name: "Expedition suit", cat: "body", by: "vpeaks", need: 17, winter: true, swap: "cape", what: "A one-piece down suit with a fur hood. For Everest, or Marcy in February." },
    { id: "skis", name: "Skis", cat: "feet", by: "vpeaks", need: 19, winter: true, swap: "flops", what: "Hold the Ski button to glide. Downhill is fast. Uphill you slide backwards." }
  ];
  /** Cheat codes. Party time is gone: the big summit party is now what every summit gets (owner, Dec 12 2026).
   * Bigfoot and Big steps are one (owner). @type {Power[]} */
  var POWERS = [
    { id: "flies", name: "Black flies", by: "peaks", need: 1, kind: "switch", what: "A cloud of black flies follows your head. Very realistic.", secs: 0, mult: 1, cheat: false },
    { id: "bunny", name: "Bunny hop", by: "peaks", need: 2, kind: "switch", what: "Floppy bunny ears, and one Hop button: boing.", secs: 0, mult: 1, cheat: false },
    { id: "bigfoot", name: "Bigfoot", by: "peaks", need: 3, kind: "boost", what: "Big hairy feet and giant strides that leave footprints: every tap counts as 4 steps.", secs: S, mult: 4, cheat: false },
    { id: "wind", name: "Second wind", by: "peaks", need: 5, kind: "boost", what: "Every tap counts as 2 steps.", secs: S, mult: 2, cheat: false },
    { id: "angry", name: "Angry bear", by: "peaks", need: 8, kind: "boost", what: "An angry bear chases you. Every tap counts as 3 steps. Run.", secs: S, mult: 3, cheat: false, look: "bear" },
    { id: "magic", name: "Friendly stranger", by: "peaks", need: 10, kind: "ride", what: "A friendly stranger gives you a piggyback ride 100 steps up the trail.", secs: S, mult: 1, cheat: false, ride: { kind: "stranger", steps: 100, secs: 3 } },
    { id: "bike", name: "Bike", by: "peaks", need: 15, kind: "pedal", what: "Pedal it: every pedal is 3 steps. Faster than walking.", secs: S, mult: 3, cheat: false, look: "bike" },
    { id: "moosey", name: "Moose friend", by: "peaks", need: 20, kind: "hold", what: "Hold the button and a friendly moose gallops you up the trail.", secs: S, mult: 1, cheat: false, rate: 100, look: "moose" },
    { id: "sugar", name: "Gummy worm rush", by: "peaks", need: 23, kind: "boost", what: "A handful of gummy worms: every tap counts as 3 steps.", secs: S, mult: 3, cheat: false },
    { id: "car", name: "Car", by: "peaks", need: 30, kind: "hold", what: "Just hold the gas pedal.", secs: S, mult: 1, cheat: false, rate: 200, look: "car" },
    { id: "fever", name: "Summit fever", by: "peaks", need: 46, kind: "boost", what: "Only for 46ers. Every tap counts as 5 steps.", secs: S, mult: 5, cheat: false },
    { id: "trench", name: "Broken trail", by: "peaks", need: 3, kind: "boost", winter: true, what: "Someone broke trail ahead of you: every tap counts as 2 steps.", secs: S, mult: 2, cheat: false },
    { id: "cocoa", name: "Hot cocoa", by: "peaks", need: 10, kind: "boost", winter: true, what: "A thermos of hot cocoa: every tap counts as 3 steps.", secs: S, mult: 3, cheat: false },
    { id: "slide", name: "Butt slide", by: "peaks", need: 20, kind: "hold", winter: true, what: "Hold the button and sit down. On steep downhills you slide, fast. Anywhere else you scoot along on your bottom.", secs: S, mult: 1, cheat: false, look: "slide" },
    { id: "heli", name: "Helicopter", by: "peaks", need: 46, kind: "ride", what: "A helicopter flies you high over the mountain to the next summit. A hike that uses it doesn't count for the badge.", secs: S, mult: 1, cheat: true } // always last (owner)
  ];

  // The developer-mode changes saved on the sheet (Data.state.simconfig): a new order, and new unlock rules.
  /** @template {{ id: string, by: UnlockBy, need: number }} T @param {T[]} list @param {"gear" | "codes"} which @returns {T[]} */
  function tuned(list, which) {
    var cfg = Data.state.simconfig || null, order = cfg && cfg.order && cfg.order[which] || [], rules = cfg && cfg.rules || {};
    var out = list.map(function (k) {
      var r = rules[k.id];
      return r && (r.by === "steps" || r.by === "vpeaks" || r.by === "peaks") && r.need >= 0 ? Object.assign({}, k, { by: r.by, need: Math.round(r.need) }) : k;
    });
    var ids = list.map(function (k) { return k.id; });
    /** @param {{ id: string }} k */
    function at(k) { var i = order.indexOf(k.id); return i < 0 ? 1e6 + ids.indexOf(k.id) : i; }
    return out.sort(function (a, b) { return at(a) - at(b); });
  }
  /** the accessories, in order @returns {Gear[]} */
  function gear() { return tuned(GEAR, "gear"); }
  /** the cheat codes, in order (the Helicopter last unless developer mode moved it) @returns {Power[]} */
  function codes() { return tuned(POWERS, "codes"); }

  return { PACKS: PACKS, COLOURS: COLOURS, CATS: CATS, GEAR: GEAR, POWERS: POWERS, gear: gear, codes: codes, S: S };
})();
