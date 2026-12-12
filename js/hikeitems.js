// @ts-check
// HIKING SIMULATOR: WHAT YOU CAN PICK (the lists only; js/hikegear.js keeps your choices, js/hikesheet.js draws the
// "Pick your hiker" panel). Owner's requests, Dec 11-12 2026. Step counts, peak counts, colours and the winter items
// are Claude's calls unless marked as the owner's. The owner can reorder accessories and cheat codes and change what
// unlocks them in developer mode (js/hikedev.js); those changes live on the sheet (SimConfig tab) and win over the
// defaults here.
/** What unlocks something: "steps" = lifetime simulator steps, "vpeaks" = different peaks summited in the simulator
 * ("virtual peaks"), "peaks" = real 46 peaks logged (owner, Dec 12 2026: "type in the steps, virtual peak, or real
 * peak criteria"). @typedef {"steps" | "vpeaks" | "peaks"} UnlockBy */
/** An accessory. winter = only offered Dec 21 to Mar 21.
 * @typedef {{ id: string, name: string, by: UnlockBy, need: number, what: string, winter?: boolean }} Gear */
/** A cheat code. kind: "switch" stays on until tapped off; "boost" = mult steps a tap for secs; "ride" = carried
 * ride.steps in ride.secs; "hold" = carried rate steps a second while you hold the button (up to secs); "pedal" = a
 * Pedal button replaces the step buttons for secs, mult steps a pedal. Then secs of recharge (owner, Dec 12 2026:
 * "make them last 5 seconds, and recharge for 5 seconds"). look = what's drawn. cheat = the hike won't count for the
 * badge (only the Helicopter, owner). winter = winter months only.
 * @typedef {{ id: string, name: string, by: UnlockBy, need: number, kind: "switch" | "boost" | "ride" | "hold" | "pedal", what: string, secs: number, mult: number, cheat: boolean, ride?: { kind: string, steps: number, secs: number }, rate?: number, look?: string, winter?: boolean }} Power */
var HikeItems = (function () {
  "use strict";
  var S = 5; // seconds on, and seconds to recharge (owner, Dec 12 2026)
  /** Backpacks: need = lifetime simulator steps to unlock. The fanny pack is free; the daypack comes next (owner).
   * @type {{ id: string, name: string, need: number, what: string }[]} */
  var PACKS = [
    { id: "fanny", name: "Fanny pack", need: 0, what: "Travelling light. Maybe too light." },
    { id: "day", name: "Daypack", need: 500, what: "Light, everything you need for a day hike." },
    { id: "ruck", name: "Canvas rucksack", need: 2000, what: "Round and a little lumpy. A classic." },
    { id: "big", name: "Overnight pack", need: 4000, what: "Tall, with a sleeping pad rolled underneath." },
    { id: "frame", name: "Frame pack", need: 7500, what: "An old-school external frame." },
    { id: "tower", name: "Extra tall pack", need: 12500, what: "Taller than you. It flops with every step." },
    { id: "sled", name: "Expedition sled", need: 17500, what: "Pulled behind you on a rope. For the winter 46." },
    { id: "balloon", name: "Balloon pack", need: 25000, what: "A pack with balloons tied on. What could go wrong?" } // js/hikeballoon.js
  ];
  /** Pack colours: the rainbow (owner, Dec 12 2026). The pack stays the first colour until another is picked.
   * @type {{ name: string, hex: string }[]} */
  var COLOURS = [
    { name: "Red", hex: "#D21219" }, { name: "Orange", hex: "#F07F1A" }, { name: "Yellow", hex: "#F8BA0F" },
    { name: "Green", hex: "#047A3B" }, { name: "Blue", hex: "#3A9FD8" }, { name: "Indigo", hex: "#3F4AA8" }, { name: "Violet", hex: "#8B4FB0" }
  ];
  /** Accessories (owner, Dec 12 2026: bandana first; bear canister gone; Shardblade replaces the summit flag; snorkel
   * and fins; skis for winter; the million dollar check for all 46 virtual peaks). @type {Gear[]} */
  var GEAR = [
    { id: "bandana", name: "Bandana", by: "steps", need: 1000, what: "Red, tied round your forehead." },
    { id: "hat", name: "Sun hat", by: "steps", need: 2500, what: "A wide brim for the open summits. Not wind-proof." },
    { id: "snorkel", name: "Snorkel and fins", by: "steps", need: 7500, what: "For the wet sections. While you wear them, the animals are sea creatures." },
    { id: "lamp", name: "Headlamp", by: "steps", need: 10000, what: "For the alpine start. The beam reaches the edge of the screen." },
    { id: "guitar", name: "Lean-to guitar", by: "steps", need: 15000, what: "Someone has to play at the lean-to." },
    { id: "rock", name: "Big rock", by: "steps", need: 20000, what: "Carried out in front of you instead of a pole. No reason." },
    { id: "blade", name: "Shardblade", by: "vpeaks", need: 1, what: "A comically large sword. Earned on your first simulator summit." },
    { id: "check", name: "Million dollar check", by: "vpeaks", need: 46, what: "One million dollars, held over your head. You can definitely use it in real life (maybe)." },
    { id: "spikes", name: "Microspikes", by: "steps", need: 1000, winter: true, what: "Little spikes on your boots for the ice." },
    { id: "shoes", name: "Snowshoes", by: "steps", need: 2500, winter: true, what: "Big flat frames on your feet for the deep snow." },
    { id: "skis", name: "Skis", by: "steps", need: 4000, winter: true, what: "Hold the Ski button to glide. Downhill is fast. Uphill you slide backwards." },
    { id: "puffy", name: "Puffy jacket", by: "steps", need: 5000, winter: true, what: "Very puffy. Very warm." },
    { id: "goggles", name: "Goggles", by: "steps", need: 8000, winter: true, what: "For the wind on the summits." }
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
    { id: "slide", name: "Butt slide", by: "peaks", need: 20, kind: "boost", winter: true, what: "Sit down and slide: every tap counts as 6 steps. Works best going down.", secs: S, mult: 6, cheat: false },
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

  return { PACKS: PACKS, COLOURS: COLOURS, GEAR: GEAR, POWERS: POWERS, gear: gear, codes: codes, S: S };
})();
