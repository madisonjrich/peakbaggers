// @ts-check
// HIKING SIMULATOR: WHAT YOU CAN CUSTOMIZE (the lists only; js/hikegear.js keeps your choices and draws the Customize
// page). Owner's requests, Dec 11-12 2026. Step counts, peak counts, colours and the winter items are Claude's calls
// unless marked as the owner's.
/** Cheat codes (called super powers until owner, Dec 12 2026). peaks = real 46 peaks logged to unlock. kind "switch":
 * stays on until turned off; "button": does its thing, then can be used again 30 seconds after it ends. Only one
 * on at a time. mult = steps per tap for secs; ride = you're carried (drawn by js/hikeextras.js) this many steps in
 * secs seconds; cheat = the hike won't count for the badge (only the Helicopter, owner). winter = winter months only.
 * @typedef {{ id: string, name: string, peaks: number, kind: "button" | "switch", what: string, secs: number, mult: number, cheat: boolean, ride?: { kind: string, steps: number, secs: number }, winter?: boolean }} Power */
var HikeItems = (function () {
  "use strict";
  /** Backpacks: need = lifetime simulator steps to unlock. The fanny pack is free; the daypack comes next (owner, Dec 12 2026).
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
  /** Pack colours: the rainbow (owner, Dec 12 2026: "Use rainbow colors for pack color options"). Red, yellow, green
   * and blue are the ADK logo's own. The pack stays the first colour until another is picked.
   * @type {{ name: string, hex: string }[]} */
  var COLOURS = [
    { name: "Red", hex: "#D21219" }, { name: "Orange", hex: "#F07F1A" }, { name: "Yellow", hex: "#F8BA0F" },
    { name: "Green", hex: "#047A3B" }, { name: "Blue", hex: "#3A9FD8" }, { name: "Indigo", hex: "#3F4AA8" }, { name: "Violet", hex: "#8B4FB0" }
  ];
  /** Accessories: need = lifetime simulator steps; summit = needs a summit reached in the simulator instead (owner);
   * winter = only offered Dec 21 to Mar 21 (owner, Dec 12 2026: "During winter months ... winter accessories").
   * @type {{ id: string, name: string, need: number, what: string, summit?: boolean, winter?: boolean }[]} */
  var GEAR = [
    { id: "hat", name: "Sun hat", need: 1000, what: "A wide brim for the open summits." },
    { id: "bandana", name: "Bandana", need: 2500, what: "Red, around the neck." },
    { id: "bear", name: "Bear canister", need: 5000, what: "Strapped on top of the pack. The bears are not impressed." },
    { id: "lamp", name: "Headlamp", need: 10000, what: "For the alpine start." },
    { id: "guitar", name: "Lean-to guitar", need: 15000, what: "Someone has to play at the lean-to." },
    { id: "rock", name: "Big rock", need: 20000, what: "Carried out in front of you instead of a pole. No reason." },
    { id: "flag", name: "Summit flag", need: 0, summit: true, what: "A little flag flying off the pack." },
    { id: "spikes", name: "Microspikes", need: 1000, winter: true, what: "Little spikes on your boots for the ice." },
    { id: "shoes", name: "Snowshoes", need: 2500, winter: true, what: "Big flat frames on your feet for the deep snow." },
    { id: "puffy", name: "Puffy jacket", need: 5000, winter: true, what: "Very puffy. Very warm." },
    { id: "goggles", name: "Goggles", need: 8000, winter: true, what: "For the wind on the summits." }
  ];
  /** Owner, Dec 12 2026 (round 4): no "for 1 minute" in the texts (the ring on the button shows the time); only the
   * gummy worm rush (Stewart's sugar rush removed); Friendly stranger 100 steps, Moose friend 500 steps and faster.
   * @type {Power[]} */
  var POWERS = [
    { id: "flies", name: "Black flies", peaks: 1, kind: "switch", what: "A cloud of black flies follows your head. Very realistic.", secs: 0, mult: 1, cheat: false },
    { id: "bunny", name: "Bunny hop", peaks: 2, kind: "switch", what: "Floppy bunny ears, and one Hop button: boing.", secs: 0, mult: 1, cheat: false },
    { id: "bigfoot", name: "Bigfoot", peaks: 3, kind: "switch", what: "Big hairy Bigfoot feet that leave footprints.", secs: 0, mult: 1, cheat: false },
    { id: "wind", name: "Second wind", peaks: 5, kind: "button", what: "Every tap counts as 2 steps.", secs: 60, mult: 2, cheat: false },
    { id: "big", name: "Big steps", peaks: 8, kind: "button", what: "Giant strides: every tap counts as 4 steps.", secs: 60, mult: 4, cheat: false },
    { id: "magic", name: "Friendly stranger", peaks: 10, kind: "button", what: "A friendly stranger gives you a piggyback ride 100 steps up the trail.", secs: 0, mult: 1, cheat: false, ride: { kind: "stranger", steps: 100, secs: 3 } },
    { id: "party", name: "Party time", peaks: 15, kind: "switch", what: "Summit parties go completely over the top: strobe lights, a disco ball, fireworks.", secs: 0, mult: 1, cheat: false },
    { id: "moosey", name: "Moose friend", peaks: 20, kind: "button", what: "A friendly moose gallops you 500 steps up the trail.", secs: 0, mult: 1, cheat: false, ride: { kind: "moose", steps: 500, secs: 3.5 } },
    { id: "sugar", name: "Gummy worm rush", peaks: 23, kind: "button", what: "A handful of gummy worms: every tap counts as 3 steps.", secs: 60, mult: 3, cheat: false },
    { id: "fever", name: "Summit fever", peaks: 46, kind: "button", what: "Only for 46ers. Every tap counts as 5 steps.", secs: 60, mult: 5, cheat: false },
    { id: "trench", name: "Broken trail", peaks: 3, kind: "button", winter: true, what: "Someone broke trail ahead of you: every tap counts as 2 steps.", secs: 60, mult: 2, cheat: false },
    { id: "cocoa", name: "Hot cocoa", peaks: 10, kind: "button", winter: true, what: "A thermos of hot cocoa: every tap counts as 3 steps.", secs: 60, mult: 3, cheat: false },
    { id: "slide", name: "Butt slide", peaks: 20, kind: "button", winter: true, what: "Sit down and slide: every tap counts as 6 steps. Works best going down.", secs: 60, mult: 6, cheat: false },
    { id: "heli", name: "Helicopter", peaks: 46, kind: "button", what: "A helicopter flies you high over the mountain to the next summit. A hike that uses it doesn't count for the badge.", secs: 0, mult: 1, cheat: true } // always last (owner)
  ];
  return { PACKS: PACKS, COLOURS: COLOURS, GEAR: GEAR, POWERS: POWERS };
})();
