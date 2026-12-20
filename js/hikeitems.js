// @ts-check
// HIKING SIMULATOR: WHAT YOU CAN PICK (the lists only; js/hikegear.js keeps your choices, js/hikesheet.js draws the
// "Pick your hiker" panel). Owner's requests, Dec 11-12 2026. Step counts, peak counts, colours and the winter items
// are Claude's calls unless marked as the owner's. The owner sets the order, unlocks and taglines outside the app (the
// unlock list page, Dec 17 2026) and they are written in here.
/** What unlocks something: "steps" = lifetime simulator steps, "vpeaks" = different peaks summited in the simulator
 * ("virtual peaks"), "peaks" = real 46 peaks logged (owner, Dec 12 2026: "type in the steps, virtual peak, or real
 * peak criteria"). @typedef {"steps" | "vpeaks" | "peaks"} UnlockBy */
/** An accessory. cat = its category (one worn per category); winter = only offered Dec 21 to Mar 21, in place of
 * the summer one named by swap. draft = a new idea not yet approved: only seen with Developer mode on (js/hikedev.js)
 * until it's added to APPROVED below (owner, Dec 16 2026: "so I can tune them there before anything goes into the
 * real app"). todo = no drawing yet (waiting on the owner to say what it looks like).
 * @typedef {{ id: string, name: string, cat: string, by: UnlockBy, need: number, what: string, winter?: boolean, swap?: string, draft?: boolean, todo?: boolean }} Gear */
/** A Peak Power-up (called "cheat codes" until Dec 16 2026; owner: "Rename cheat codes to Peak Powers everywhere in the
 * simulator", then the same day "change name to peak power-ups"). The ids and the saved settings keep the old word "codes" so nothing saved is lost). kind: "switch" = an effect that stays on for secs (since Dec 17 2026; it used to stay on until tapped off); "boost" = mult steps a tap for secs; "ride" = carried
 * ride.steps in ride.secs; "hold" = carried rate steps a second while you hold the button (up to secs); "pedal" = a
 * Pedal button replaces the step buttons for secs, mult steps a pedal. Then secs of recharge (owner, Dec 12 2026:
 * "make them last 5 seconds, and recharge for 5 seconds"). look = what's drawn. cheat = the hike won't count for the
 * badge (only the Helicopter, owner). winter = winter months only.
 * @typedef {{ id: string, name: string, by: UnlockBy, need: number, kind: "switch" | "boost" | "ride" | "hold" | "pedal" | "deck", what: string, secs: number, mult: number, cheat: boolean, ride?: { kind: string, steps: number, secs: number }, rate?: number, look?: string, winter?: boolean, swap?: string, draft?: boolean, todo?: boolean }} Power */
var HikeItems = (function () {
  "use strict";
  // EVERY Peak Power-up is 7 s on, 7 s recharge now (owner, Dec 20 2026: "7 on, 7 off for all of them."): S, RIDE_S,
  // FLY_S and DECK_S are all 7. The history below is kept for the record.
  var S = 7, WAIT = 7, RIDE_S = 4; // action ones 10 s on (owner, Dec 17 2026: "Extend action items like bunny hop to 10 seconds"; recharge left at 7, Claude's reading); rides RIDE_S on and RIDE_S to recharge, see below seconds on, and seconds to recharge (owner, Dec 17 2026: "Let's try 7 seconds on, 7 seconds off"; before that 5 on, 10 off:
  // "Maybe we'll just make the recharge longer, like a 10-second recharge"). Every Peak Power-up, rides, switches and the
  // Helicopter too (owner, Dec 17 2026: "All peak power-ups last 5 seconds and then take 5 seconds to recharge.")
  // The unlock list as the owner approved it (Dec 13 2026, on the unlock list page): packs and colours early in the
  // first hike, half the accessories within the first hike (owner: "it's unlikely anyone will go past the first virtual
  // peak"), the rest one every two virtual peaks, and one Peak Power-up per real peak logged. Dec 16 2026, owner:
  // "About every 200 steps is the right rate for unlocking things", then "Mix the backpack and color unlocks in with
  // the other accessories, and up that to every 250 steps": everything unlocked by steps is one every 250 steps
  // (250 to 16,000), accessories in the approved order with a pack or colour every fifth or so (winter items match
  // their summer item). Dec 17 2026: every 800 steps instead (see the weapons note below); Dec 18 2026: every 1,000 steps (owner: "Change unlock to every 1,000 feet", read as steps). Only plain Left/Right steps count toward them (js/screens/hike.js step()).
  /** Backpacks. The fanny pack is free. @type {{ id: string, name: string, by: UnlockBy, need: number, what: string }[]} */
  var PACKS = [
    { id: "fanny", name: "Fanny pack", by: "steps", need: 0, what: "Travelling light. Maybe too light." },
    { id: "day", name: "Daypack", by: "steps", need: 4000, what: "Light, everything you need for a day hike." },
    { id: "ruck", name: "Canvas rucksack", by: "steps", need: 13000, what: "Round and a little lumpy. A classic." },
    { id: "big", name: "Overnight pack", by: "steps", need: 19000, what: "Tall, with a sleeping pad rolled underneath." },
    { id: "frame", name: "Frame pack", by: "steps", need: 26000, what: "An old-school external frame." },
    { id: "tower", name: "Extra tall pack", by: "steps", need: 31000, what: "Taller than you. It flops with every step." },
    { id: "sled", name: "Expedition sled", by: "steps", need: 37000, what: "Pulled behind you on a rope. For the winter 46." },
    { id: "balloon", name: "Balloon pack", by: "steps", need: 41000, what: "A pack with balloons tied on. What could go wrong?" }, // js/hikeballoon.js
    // owner, Dec 18 2026: "Add baby carrier backpack with [a crew member] inside". The crew member's name stays on the private
    // sheet (SimLines row kind "name", text "carrier: <name>"); the baby's face is that crew member's photo
    // (HikeGear.babyHead). Unlock: right after the under-the-sea things, before the pack colours (Claude's pick).
    { id: "carrier", name: "Baby carrier", by: "steps", need: 111000, what: "A little one riding along on your back, watching the trail." }
  ];
  /** Pack colours: the rainbow (owner, Dec 12 2026), red, black and white free, the rest by steps, at the end of the
   * unlock list (owner, Dec 17 2026: "Make the color unlock options farther down on the list. They're not that exciting"). Each pack keeps its own colour.
   * @type {{ name: string, hex: string, need: number }[]} */
  var COLOURS = [
    { name: "Red", hex: "#D21219", need: 0 }, { name: "Orange", hex: "#F07F1A", need: 112000 }, { name: "Yellow", hex: "#F8BA0F", need: 113000 },
    { name: "Green", hex: "#047A3B", need: 114000 }, { name: "Blue", hex: "#3A9FD8", need: 115000 }, { name: "Indigo", hex: "#3F4AA8", need: 116000 }, { name: "Violet", hex: "#8B4FB0", need: 117000 },
    // Black, white and 20 more (owner, Dec 17 2026: "They had a black option and a white option for the pack color. Add
    // 20 more color options also"; the 20 and their shades are Claude's picks)
    { name: "Black", hex: "#1d1d1d", need: 0 }, { name: "White", hex: "#ffffff", need: 0 }, // free, like Red (Claude's reading of "they had")
    { name: "Grey", hex: "#8a8d94", need: 118000 }, { name: "Brown", hex: "#8a4b16", need: 119000 }, { name: "Tan", hex: "#d2b48c", need: 120000 },
    { name: "Khaki", hex: "#a39a5c", need: 121000 }, { name: "Olive", hex: "#6b6b1f", need: 122000 }, { name: "Lime", hex: "#8cc63f", need: 123000 },
    { name: "Mint", hex: "#8EE0A8", need: 124000 }, { name: "Teal", hex: "#0f8a8a", need: 125000 }, { name: "Turquoise", hex: "#30c5c0", need: 126000 },
    { name: "Sky", hex: "#9ad0f0", need: 127000 }, { name: "Navy", hex: "#1c2b5a", need: 128000 }, { name: "Lavender", hex: "#b9a6e0", need: 129000 },
    { name: "Plum", hex: "#5e2750", need: 130000 }, { name: "Pink", hex: "#f4a7c0", need: 131000 }, { name: "Hot pink", hex: "#e0287d", need: 132000 },
    { name: "Maroon", hex: "#6e1423", need: 133000 }, { name: "Coral", hex: "#f2735a", need: 134000 }, { name: "Peach", hex: "#f7c59f", need: 135000 },
    { name: "Gold", hex: "#c9a227", need: 136000 }, { name: "Silver", hex: "#c4c8cf", need: 137000 }
  ];
  /** Accessory categories: one item worn from each (owner, Dec 12 2026: "group them in categories to turn them on or off"). */
  var CATS = [["head", "Head"], ["face", "Face"], ["hands", "Hands"], ["body", "Body"], ["feet", "Feet"], ["back", "On your back"], ["friends", "Friends"], ["weapons", "Weapons"]];
  /** Accessories. Winter ones (swap = the summer one they stand in for, Dec 21 to Mar 21; owner: "just swapped in place
   * of some of the summer accessories") take the summer one's place and unlock. Drawings: js/hikewear.js, js/hikefun.js.
   * @type {Gear[]} */
  var GEAR = [
    { id: "bandana", name: "Bandana", cat: "head", by: "steps", need: 3000, what: "Red, tied round your forehead." },
    // Sunglasses deleted (owner, Dec 17 2026: "Delete sunglasses.")
    { id: "hat", name: "Sun hat", cat: "head", by: "steps", need: 8000, what: "A wide brim for the open summits. Not wind-proof." },
    { id: "lamp", name: "Headlamp", cat: "head", by: "steps", need: 9000, what: "For the alpine start. The beam reaches the edge of the screen." },
    { id: "gaiters", name: "Gaiters", cat: "feet", by: "steps", need: 10000, what: "Keeps the mud out of your boots. Mostly." },
    { id: "poncho", name: "Rain poncho", cat: "body", by: "steps", need: 11000, what: "Bright yellow. Covers you and your pack." },
    { id: "guitar", name: "Lean-to guitar", cat: "back", by: "steps", need: 12000, what: "Someone has to play at the lean-to." },
    // Black flies: moved from the Peak Power-ups to a face accessory (owner, Dec 17 2026, in the ratings sheet). Unlock
    // step is Claude's pick (now on the 1,000-step list with the rest); asked.
    { id: "flies", name: "Black flies", cat: "face", by: "steps", need: 38000, what: "A cloud of black flies follows your head. Very realistic." },
    { id: "bugnet", name: "Bug net", cat: "face", by: "steps", need: 14000, what: "For black fly season. You look like a beekeeper." },
    { id: "snorkel", name: "Snorkel and fins", cat: "feet", by: "steps", need: 15000, what: "For the wet sections. While you wear them, the animals are sea creatures." },
    { id: "beaver", name: "Beaver", cat: "friends", by: "steps", need: 1000, what: "From the notebook on the Dix trip. Waddles along behind you." }, // owner, Dec 15 2026; unlock = Claude's call
    { id: "partyshark", name: "Shark in a party hat", cat: "friends", by: "steps", need: 6000, what: "Also from the notebook. Swims along behind you, on dry land." }, // owner, Dec 15 2026; unlock = Claude's call
    { id: "loki", name: "Little Loki", cat: "friends", by: "steps", need: 2000, what: "A little grey and white cat that follows you up the trail." },
    // owner, Dec 18 2026: "another pet is Little Loki but with a little mini cat plastic bag poncho (to keep the ticks
    // off him)". In the game; its unlock is Claude's pick: right after the last accessory, before the pack colours.
    { id: "lokiponcho", name: "Little Loki in a garbage bag (for the ticks)", cat: "friends", by: "steps", need: 20500, what: "Little Loki in a plastic bag poncho, to keep the ticks off." },
    { id: "rock", name: "Big rock", cat: "hands", by: "steps", need: 16000, what: "Carried out in front of you instead of a pole. No reason." },
    { id: "cape", name: "Cape", cat: "body", by: "steps", need: 17000, what: "Red, flowing behind you. Heroic." },
    { id: "flops", name: "Flip-flops", cat: "feet", by: "steps", need: 18000, what: "Not recommended for the 46. Flip, flop." },
    { id: "chipmunk", name: "Chipmunk on your shoulder", cat: "friends", by: "steps", need: 20000, what: "It came for the trail mix and stayed." },
    { id: "cowboy", name: "Cowboy hat", cat: "head", by: "steps", need: 21000, what: "Yeehaw, but in the Adirondacks." },
    { id: "cone", name: "Stewart's ice cream cone", cat: "hands", by: "steps", need: 22000, what: "Two scoops. It doesn't melt. It's a simulator." },
    { id: "blade", name: "Shardblade", cat: "weapons", by: "vpeaks", need: 1, what: "A comically large sword, the biggest of them all. Earned on your first virtual peak." },
    { id: "kilt", name: "Kilt", cat: "body", by: "steps", need: 42000, what: "Green tartan. Swishes." },
    { id: "viking", name: "Viking helmet", cat: "head", by: "steps", need: 43000, what: "Two horns. Very historically wrong." },
    { id: "boombox", name: "Boombox", cat: "hands", by: "steps", need: 44000, what: "Carried on your shoulder. Please don't do this on a real trail." },
    { id: "parrot", name: "Parrot on your shoulder", cat: "friends", by: "steps", need: 45000, what: "Red, green and loud." },
    { id: "map", name: "Paper map", cat: "hands", by: "steps", need: 46000, what: "Held open in front of you. Never folds back the same way." },
    { id: "canoe", name: "Canoe carried over your head", cat: "head", by: "steps", need: 47000, what: "For the next carry. There is no next carry." },
    { id: "tutu", name: "Tutu", cat: "body", by: "steps", need: 48000, what: "Pink and bouncy." },
    // Jetpack: now a Peak Power-up (owner, Dec 17 2026: "Move Jetpack to Peak Power Up.")
    { id: "pirate", name: "Pirate hat", cat: "head", by: "steps", need: 49000, what: "Arr." },
    { id: "clown", name: "Clown shoes", cat: "feet", by: "steps", need: 50000, what: "Very long. Very red." },
    { id: "llama", name: "Pack llama", cat: "friends", by: "steps", need: 51000, what: "A llama walks behind you, carrying your stuff." },
    { id: "wizard", name: "Wizard hat", cat: "head", by: "steps", need: 52000, what: "Tall, blue, with stars." },
    { id: "disco", name: "Disco ball", cat: "hands", by: "steps", need: 53000, what: "Floats over your head, spinning, lights going round." },
    { id: "tux", name: "Tuxedo", cat: "body", by: "steps", need: 54000, what: "Black tie on the summit." },
    { id: "bubbles", name: "Bubble machine", cat: "back", by: "steps", need: 55000, what: "Bubbles float out behind you." },
    { id: "gold", name: "Golden boots", cat: "feet", by: "steps", need: 56000, what: "Shiny." },
    { id: "trophy", name: "Trophy", cat: "hands", by: "steps", need: 57000, what: "Held over your head. For what? Who cares." },
    { id: "babymoose", name: "Baby moose friend", cat: "friends", by: "steps", need: 58000, what: "A baby moose trots along behind you." },
    { id: "crown", name: "Crown", cat: "head", by: "steps", need: 59000, what: "Gold. You're the king of the mountain." },
    { id: "check", name: "Million dollar check", cat: "hands", by: "steps", need: 60000, what: "One million dollars, held over your head. You can definitely use it in real life (maybe)." },
    { id: "goggles", name: "Goggles", cat: "face", by: "steps", need: 38000, winter: true, swap: "flies", /* in place of the black flies since Sunglasses went (Claude's call) */ what: "For the wind on the summits." },
    { id: "woolhat", name: "Wool hat", cat: "head", by: "steps", need: 8000, winter: true, swap: "hat", what: "Striped, with a pom-pom." },
    { id: "spikes", name: "Microspikes", cat: "feet", by: "steps", need: 10000, winter: true, swap: "gaiters", what: "Little spikes on your boots for the ice." },
    { id: "puffy", name: "Puffy jacket", cat: "body", by: "steps", need: 11000, winter: true, swap: "poncho", what: "Very puffy, sleeves too. Very warm." },
    { id: "clava", name: "Balaclava", cat: "face", by: "steps", need: 14000, winter: true, swap: "bugnet", what: "Only your eyes show." },
    { id: "shoes", name: "Snowshoes", cat: "feet", by: "steps", need: 15000, winter: true, swap: "snorkel", what: "Old-school woven snowshoes. They leave big prints." },
    { id: "suit", name: "Expedition suit", cat: "body", by: "steps", need: 17000, winter: true, swap: "cape", what: "A one-piece down suit with a fur hood. For Everest, or Marcy in February." },
    { id: "skis", name: "Skis", cat: "feet", by: "steps", need: 18000, winter: true, swap: "flops", what: "Hold the Ski button to glide. Downhill is fast. Uphill you slide backwards." }
  ];
  // Virtual peak rewards are all weapons now, one per virtual peak (js/hikeweapons.js; order changed below)
  // (owner, Dec 17 2026: "The virtual peak completion rewards should be weapons", "Everything else moves to a step
  // count, and change the unlocks to every 800 steps", "the Shard Blade should be the biggest"). Every step unlock is
  // now 800 steps apart, in the old order, with the old virtual peak accessories after the rest in their old order
  // (Claude's pick), and Little Loki, Hector and Edna and Rex in the first 10 (owner, Dec 17 2026: "Little Loki,
  // Hector, Edna, and Rex should be somewhere in the first 10 unlocks"; slots 2, 5 and 8 are Claude's pick).
  // Dec 17 2026 (owner: "make sure Shard Blade is the first one unlocked"): the Shardblade is virtual peak 1, the other
  // weapons 2 to 45, the Blades of Chaos 46. They live in their own Customize section, Virtual peak prizes (owner).
  HikeWeapons.LIST.forEach(function (w, i) { GEAR.push({ id: w.id, name: w.name, cat: "weapons", by: "vpeaks", need: i + 2, what: w.what }); });
  // Blades of Chaos: was a step accessory (new idea, Dec 16 2026); owner, Dec 17 2026: "Blades of Chaos can be moved to a
  // virtual peak weapon". The last virtual peak, 46 (Claude's pick, after the Shardblade moved to 1). Still held in both hands.
  GEAR.push({ id: "chaos", name: "Blades of Chaos", cat: "weapons", by: "vpeaks", need: 46, what: "Two flaming blades on chains. Very good at clearing blowdown." });
  // 50 MORE IDEAS, Dec 18 2026 (owner: "Give me 50 more accessory ideas", "Sketch them and give me a review app"), drawn
  // in js/hikeideas.js and js/hikeideas2.js. Owner's review (Dec 18 2026): 8 deleted, 8 redrawn, "My idea review is
  // complete. That was a lot of really good ideas": the 42 left are in the game (Claude's reading), one every 1,000
  // steps in list order right after Little Loki in a poncho, before the pack colours (the colours stay last).
  HikeIdeas.LIST.forEach(function (k, i) { GEAR.push({ id: k.id, name: k.name, cat: k.cat, by: "steps", need: 62000 + i * 1000, what: k.what }); });
  // Under the sea (owner, Dec 18 2026: "More ideas: A Krabby Patty, ..."; drawn in js/hikeideas3.js): in the game, one every
  // 1,000 steps right after the 42 ideas, before the pack colours (Claude's placing).
  HikeIdeas3.LIST.forEach(function (k, i) { GEAR.push({ id: k.id, name: k.name, cat: k.cat, by: "steps", need: 104000 + i * 1000, what: k.what }); });
  // The very last unlock (owner, Dec 18 2026: "Add an accessory for 1 billion steps. That's the Krabby Patty secret
  // formula"): in the game, not a draft. Held up in a glass bottle (drawn in js/hikeideas2.js). Tagline is Claude's.
  GEAR.push({ id: "x-formula", name: "Krabby Patty secret formula", cat: "hands", by: "steps", need: 1000000000, what: "The secret formula, sealed in its bottle. Guard it with your life." });
  // NEW IDEAS, Dec 16 2026 (owner's list): drafts, seen only in developer mode until the owner puts each one in the
  // game. Names are the owner's; taglines, categories and unlocks are Claude's first drafts (the owner edits them in
  // developer mode). Head and face things are drawn facing you, because most avatars are front-facing photos (owner).
  // todo: the owner hasn't said yet what it looks like, so nothing is drawn.
  /** @param {string} id @param {string} name @param {string} cat @param {number} need @param {string} what @param {boolean} [todo] @returns {Gear} */
  function idea(id, name, cat, need, what, todo) { return { id: id, name: name, cat: cat, by: "steps", need: need, what: what, draft: true, todo: !!todo }; }
  GEAR.push(
    idea("yogamat", "Yoga mat", "back", 23000, "Rolled up on your pack. Downward dog at every summit, whether the crew likes it or not."),
    idea("sabres", "Sabres hat", "head", 24000, "Blue and gold. This is the year. It's always the year."),
    // Mr. Sizzle's hat deleted (owner, Dec 17 2026: "Delete the Mr. Sizzles head." "Hat")
    idea("rockband", "Rock Band guitar", "hands", 25000, "Five coloured buttons, no strings. Expert mode on the switchbacks."),
    idea("fitsource", "Fit Source shirt", "body", 27000, "The gym shirt, on a mountain. The mountain is the gym now. It says Fit Source on it."),
    idea("pillows", "Pillow pack", "hands", 28000, "Three pillows, carried in both arms. Sleep is part of the plan."),
    // Slicked-back hair deleted (owner, Dec 17 2026: "Delete slipped-back hair.")
    idea("fedora", "Cool fedora and dice", "head", 29000, "Fedora with a flap hanging down the back, and two dice in your pocket."),
    idea("complex", "Really complicated shirt", "body", 30000, "Normal shape, complicated pattern: lots of different coloured lines in a maze."),
    idea("sleeve", "Safe hand sleeve", "hands", 32000, "For modesty. A long sleeve that covers the left hand."),
    idea("pikachu", "1998 Pikachu Illustrator card", "hands", 33000, "Held up high in its case. Worth more than every car at the trailhead."),
    idea("tommy", "Tommy gun", "hands", 34000, "Called out directly as leftover mob-movie gear."),
    idea("bucatini", "Bucatini noodle", "hands", 35000, "One very long noodle, trailing behind you. It's hollow. Nobody knows why."),
    idea("sevens", "Sevens latte", "hands", 36000, "A latte, with 7S on the side."),
    idea("tugger", "TC Tugger's", "body", 39000, "A shirt with a knob on the belly, for pulling it off your belly."),
    idea("rainbow", "Rainbow suit", "body", 40000, "Each arm, each leg, the body and your pack a different colour, all changing with every step. Can be seen from Vermont."),
    idea("rex", "Rex (ghost)", "friends", 7000, "The ghost of a bearded dragon."),
    idea("hectoredna", "Hector and Edna", "friends", 5000, "One black cat, one black cat with white on the chest. The black cat is bigger.")
  );
  // Unlock order (owner, Dec 17 2026: "alternate 1 powerup with no strength gain 2 power up with step advantage 3 powerup
  // with a short burst / animation / ride ahead", then "Spread each type evenly"): 5 no-gain (Moonwalk, Calf workout,
  // Tiny, Slow, Gravity off), 11 step boosts (Bunny hop, Bigfoot, Giant, Scooter, Pogo, Bike, Skateboard, Rollerblades,
  // Speed walker, Ninja, Unicycle; Summit fever deleted by the owner Dec 17 2026) and 29 rides / holds are each spaced evenly, then numbered one per real peak from 1 to 44 (owner, Dec 17 2026: "one real peak, then two real peaks, then three"),
  // keeping the old order inside each type; Helicopter stays at 46, winter ones share their summer one's peak.
  /** Peak Power-ups, one per real peak logged. kind and numbers per the approved list; look = what's drawn (js/hikerides.js).
   * Winter ones (swap) take their summer one's place Dec 21 to Mar 21. @type {Power[]} */
  var POWERS = [
    { id: "bunny", name: "Bunny hop", by: "peaks", need: 2, kind: "switch", what: "Floppy bunny ears, and one Hop button: every hop is 2 steps.", secs: S, mult: 2, cheat: false },
    { id: "bigfoot", name: "Bigfoot", by: "peaks", need: 7, kind: "boost", what: "Big hairy feet and giant strides that leave footprints: every tap counts as 2 steps.", secs: S, mult: 2, cheat: false },
    { id: "moonwalk", name: "Moonwalk", by: "peaks", need: 5, kind: "switch", what: "You walk backwards and still go forwards.", secs: S, mult: 1, cheat: false },
    { id: "tiny", name: "Tiny mode", by: "peaks", need: 21, kind: "switch", what: "You're very small. Every tap is a quarter of a step.", secs: S, mult: 0.25, cheat: false },
    { id: "angry", name: "Angry bear", by: "peaks", need: 1, kind: "ride", what: "An angry bear stands up behind you, claws out. No tapping: you just run.", secs: S, mult: 1, cheat: false, ride: { kind: "run", steps: 100, secs: S } }, // no tapping, just running (owner, Dec 17 2026)
    { id: "giant", name: "Giant mode", by: "peaks", need: 11, kind: "switch", what: "You're very big. The trees come up to your knees, and every step is 2 steps.", secs: S, mult: 2, /* was 10: far ahead of the rest (owner, Dec 19 2026: "We need them all to be about the same") */ cheat: false },
    { id: "magic", name: "Friendly stranger", by: "peaks", need: 3, kind: "ride", what: "A friendly stranger gives you a piggyback ride 100 steps up the trail.", secs: S, mult: 1, cheat: false, ride: { kind: "stranger", steps: 500, secs: S } },
    { id: "sloth", name: "Slow mode", by: "peaks", need: 31, kind: "switch", what: "Very slow legs. Every tap is half a step.", secs: S, mult: 0.5, cheat: false },
    { id: "pogo", name: "Pogo stick", by: "peaks", need: 18, kind: "boost", what: "Boing, boing: every tap counts as 2 steps.", secs: S, mult: 2, cheat: false, look: "pogo" },
    { id: "bike", name: "Bike", by: "peaks", need: 22, kind: "pedal", what: "Pedal Left and Right: the faster you pedal the faster you go, always a bit faster than walking. Stop pedalling and you coast with the slope (backwards uphill). Hold Wheelie to pop one.", secs: S, mult: 2, cheat: false, look: "bike" },
    { id: "zip", name: "Zipline", by: "peaks", need: 4, kind: "ride", what: "A cable appears. You zip 100 steps along it.", secs: S, mult: 1, cheat: false, ride: { kind: "zip", steps: 150, secs: S } },
    { id: "skate", name: "Skateboard", by: "peaks", need: 26, kind: "deck", what: "Hop on: Push to pick up speed, let go to roll on (faster downhill, back down if it's steep uphill), and Kickflip.", secs: S, mult: 2, cheat: false, rate: 60, look: "skate" },
    { id: "bushwhack", name: "Bushwhack", by: "peaks", need: 6, kind: "ride", what: "Straight through the trees: 100 steps in a crash of branches.", secs: S, mult: 1, cheat: false, ride: { kind: "bushwhack", steps: 200, secs: S } },
    { id: "blades", name: "Rollerblades", by: "peaks", need: 30, kind: "deck", what: "Lace up: skate Left and Right to pick up speed, let go to roll on, and a jumping 360 Trick.", secs: S, mult: 2, cheat: false, look: "blades" },
    { id: "moosey", name: "Moose friend", by: "peaks", need: 9, kind: "hold", what: "Hold the button and a friendly moose gallops you up the trail.", secs: S, mult: 1, cheat: false, rate: 100, look: "moose" },
    { id: "jump", name: "Super jump", by: "peaks", need: 10, kind: "ride", what: "One huge leap, 100 steps along.", secs: S, mult: 1, cheat: false, ride: { kind: "jump", steps: 150, secs: S } },
    // Speed walker deleted (owner, Dec 17 2026: "Delete Speedwalker."); the powers after it moved down one peak
    { id: "sugar", name: "Gummy worm rush", by: "peaks", need: 12, kind: "ride", what: "Eat a handful of gummy worms and run ahead on your own, gummy worms bursting behind you.", secs: S, mult: 1, cheat: false, ride: { kind: "rush", steps: 100, secs: S } }, // owner, Dec 17 2026
    { id: "ninja", name: "Spin", by: "peaks", need: 37, kind: "boost", what: "One Spin button: every tap is one clean flip and 2 steps.", secs: S, mult: 2, cheat: false, look: "ninja" },
    { id: "cannon", name: "Cannon", by: "peaks", need: 15, kind: "ride", what: "Light the fuse: boom, and you fly 100 steps up the trail.", secs: S, mult: 1, cheat: false, ride: { kind: "cannon", steps: 300, secs: S } },
    { id: "glider", name: "Hang glider", by: "peaks", need: 16, kind: "ride", what: "Glide 100 steps along.", secs: S, mult: 1, cheat: false, ride: { kind: "glider", steps: 250, secs: S } },
    { id: "horse", name: "Horse", by: "peaks", need: 17, kind: "hold", what: "Hold the button to gallop.", secs: S, mult: 1, cheat: false, rate: 120, look: "horse" },
    { id: "tramp", name: "Trampoline", by: "peaks", need: 19, kind: "boost", what: "Tap Bounce: every bounce on the trampoline is 2 steps.", secs: S, mult: 2, cheat: false, look: "tramp" }, // an action button now, like the Pogo stick (owner, Dec 17 2026: "Make trampoline an action button, not an animation")
    { id: "hotair", name: "Hot air balloon", by: "peaks", need: 20, kind: "ride", what: "Float 100 steps along in a basket.", secs: S, mult: 1, cheat: false, ride: { kind: "hotair", steps: 300, secs: S } },
    { id: "car", name: "Car", by: "peaks", need: 23, kind: "hold", what: "Just hold the gas pedal.", secs: S, mult: 1, cheat: false, rate: 200, look: "car" },
    { id: "uni", name: "Unicycle", by: "peaks", need: 42, kind: "pedal", what: "Pedal it: the faster you pedal the faster you go, a bit faster than walking. Wobbly. No coasting.", secs: S, mult: 2, cheat: false, look: "uni" },
    { id: "rocket", name: "Rocket shoes", by: "peaks", need: 25, kind: "ride", what: "Rocket shoes, laces tied: Launch sends you straight up, a spin, and a crash landing 100 steps on.", secs: S, mult: 5, cheat: false, ride: { kind: "rocket", steps: 100, secs: S } },
    { id: "goat", name: "Mountain goat", by: "peaks", need: 27, kind: "hold", what: "Hold the button. Very fast uphill, slow everywhere else.", secs: S, mult: 1, cheat: false, rate: 40, look: "goat" },
    { id: "teleport", name: "Teleport", by: "peaks", need: 28, kind: "ride", what: "Blink 100 steps ahead.", secs: S, mult: 1, cheat: false, ride: { kind: "teleport", steps: 200, secs: S } },
    { id: "gravity", name: "Gravity off", by: "peaks", need: 39, kind: "ride", what: "Float slowly up and back down. Left and Right just kick your legs. Only 10 steps forward.", secs: S, mult: 1, cheat: false, ride: { kind: "gravity", steps: 10, secs: S } },
    { id: "mule", name: "Pack mule", by: "peaks", need: 29, kind: "hold", what: "Hold the button and a mule carries you.", secs: S, mult: 1, cheat: false, rate: 90, look: "mule" },
    { id: "trex", name: "T. rex", by: "peaks", need: 32, kind: "hold", what: "Hold the button and ride a T. rex.", secs: S, mult: 1, cheat: false, rate: 150, look: "trex" },
    { id: "mower", name: "Lawn mower", by: "peaks", need: 33, kind: "hold", what: "Hold the button and push the mower. The tall grass ahead gets cut.", secs: S, mult: 1, cheat: false, rate: 60, look: "mower" },
    { id: "golf", name: "Golf cart", by: "peaks", need: 34, kind: "hold", what: "Hold the button to drive.", secs: S, mult: 1, cheat: false, rate: 120, look: "golf" },
    { id: "parade", name: "Parade float", by: "peaks", need: 36, kind: "hold", what: "Hold the button. Slow, with confetti.", secs: S, mult: 1, cheat: false, rate: 50, look: "parade" },
    { id: "eagle", name: "Eagle", by: "peaks", need: 38, kind: "ride", what: "An eagle grabs your pack and carries you 100 steps.", secs: S, mult: 1, cheat: false, ride: { kind: "eagle", steps: 300, secs: S } },
    { id: "warp", name: "Time warp", by: "peaks", need: 40, kind: "ride", what: "100 steps go by in a blur.", secs: S, mult: 1, cheat: false, ride: { kind: "warp", steps: 500, secs: S } },
    { id: "dragon", name: "Dragon", by: "peaks", need: 41, kind: "ride", what: "A dragon flies you 100 steps.", secs: S, mult: 1, cheat: false, ride: { kind: "dragon", steps: 400, secs: S } },
    { id: "ufo", name: "UFO", by: "peaks", need: 43, kind: "ride", what: "Beamed up and set down 100 steps ahead.", secs: S, mult: 1, cheat: false, ride: { kind: "ufo", steps: 300, secs: S } },
    { id: "board", name: "Snowboard", by: "peaks", need: 26, kind: "deck", winter: true, swap: "skate", what: "Strap in: Push to pick up speed, let go to glide on (faster downhill, back down if it's steep uphill), and Kickflip.", secs: S, mult: 2, cheat: false, rate: 60, look: "board" },
    { id: "skates", name: "Ice skates", by: "peaks", need: 30, kind: "deck", winter: true, swap: "blades", what: "Lace up: skate Left and Right to pick up speed, let go to roll on, and a jumping 360 Trick.", secs: S, mult: 2, cheat: false, look: "skates" },
    { id: "slide", name: "Butt slide", by: "peaks", need: 16, kind: "hold", winter: true, swap: "glider", what: "Hold the button and sit down. On steep downhills you slide, fast. Anywhere else you scoot along on your bottom.", secs: S, mult: 1, cheat: false, look: "slide" },
    { id: "sled2", name: "Snowmobile", by: "peaks", need: 34, kind: "hold", winter: true, swap: "golf", what: "Hold the button to drive.", secs: S, mult: 1, cheat: false, rate: 180, look: "snowmobile" },
    // Tent: was a Looks accessory (new idea, Dec 16 2026); owner, Dec 17 2026: "Move tent to a peak power-up." Peak 44
    // (the first free one; a no-gain power like Tiny and Slow) is Claude's pick.
    { id: "tent", name: "Tent", by: "peaks", need: 44, kind: "switch", what: "You are a tent. You sit in the middle of the trail. Tents don't hike: your taps do nothing.", secs: S, mult: 0, cheat: false },
    // Jetpack: was an accessory that did nothing; owner, Dec 17 2026: "Move Jetpack to Peak Power Up." Peak 45 (the last
    // free one) and what it does are Claude's picks: a ride you steer like the other fliers.
    { id: "jetpack", name: "Jetpack", by: "peaks", need: 45, kind: "ride", what: "Strap it on: it lifts you off the trail and flies you 100 steps. Drag up and down to steer.", secs: S, mult: 1, cheat: false, ride: { kind: "jetpack", steps: 200, secs: S } },
    { id: "heli", name: "Helicopter", by: "peaks", need: 46, kind: "ride", what: "A helicopter flies you high over the mountain, 100 steps closer to the next summit. A hike that uses it doesn't count for the badge.", secs: S, mult: 1, cheat: true } // always last (owner)
  ];
  // Calf workout deleted (owner, Dec 17 2026: "Delete calf workout."); it shared peak 15 with the Cannon, so nothing moved.
  // NEW PEAK POWER-UPS, Dec 16 2026 (owner's list): drafts like the new accessories above. The rides go faster as you
  // log more real peaks (owner: "Rides that ramp up in speed, each with a funny quirk"); the Bike, Skateboard,
  // Teleport and Zipline she listed are already in the game, so they're left as they are. Rates and unlocks are
  // Claude's first drafts. Calf workout: the step buttons do calf raises, so a tap moves you nowhere (mult 0).
  /** @param {any} k @returns {Power} */
  function newPower(k) { return Object.assign({ by: "peaks", secs: S, mult: 1, cheat: false, draft: true }, k); }
  POWERS.splice(POWERS.length - 1, 0,
    newPower({ id: "scooter", name: "Scooter", need: 14, kind: "deck", mult: 2, rate: 80, look: "scooter", what: "Hop on: Push to pick up speed, let go to roll on (it rolls the farthest), and a Trick that spins the scooter round under you." }),
    newPower({ id: "dirtbike", name: "Dirt bike", need: 8, kind: "hold", rate: 110, look: "dirtbike", what: "Hold the button. Very loud. Every chipmunk in the High Peaks hates you now." }),
    newPower({ id: "atv", name: "ATV", need: 13, kind: "hold", rate: 140, look: "atv", what: "Hold the button. Not allowed on any of these trails. A ranger is on the way." }),
    newPower({ id: "boat", name: "Boat", need: 24, kind: "hold", rate: 170, look: "boat", what: "Hold the button: a powerboat, and the trail turns into waves. Hikers and animals you pass get inner tubes." }),
    newPower({ id: "jet", name: "Jet plane", need: 35, kind: "ride", ride: { kind: "jet", steps: 100, secs: S }, what: "Launch: straight up off the trail, a barrel roll with the afterburner on, and down to land 100 steps on." }),
  );
  // Approved by the owner on the unlock list page (Dec 16 2026, ticked OK): out of drafts and into the game for everyone.
  // Mr. Sizzle's hat is approved too but waits for its drawing (owner sent a picture to copy), so it stays a draft.
  // Dec 17 2026 (owner, on the drafts still in developer mode: "put them all on the game"): rainbow suit, yoga mat,
  // Sabres hat, Rock Band guitar, really complicated shirt, Tommy gun, TC Tugger's.
  var APPROVED = ["rainbow", "yogamat", "sabres", "rockband", "complex", "tommy", "tugger", "rex", "hectoredna", "fitsource", "pillows", "fedora", "sleeve", "pikachu", "bucatini", "sevens", "scooter", "dirtbike", "atv", "boat", "jet"];
  /** @param {{ id: string, draft?: boolean }} k */
  function approve(k) { if (APPROVED.indexOf(k.id) >= 0) k.draft = false; }
  GEAR.forEach(approve); POWERS.forEach(approve);
  // Rides you just watch (Angry bear, Friendly stranger, Zipline, Jet plane, the Helicopter...) go back to 5 s on and 5 s
  // recharge; the ones you work with a button (Bunny hop, holds, bikes, boards...) keep 7 and 7 (owner, Dec 17 2026: "Go
  // back to 5 seconds on, 5 seconds off for the animations like Angry Bear, but keep 7 on, 7 off for action items like
  // Bunny Hop"). Holds (Car, Horse...) count as action items: you hold the button (Claude's reading).
  // Dec 20 2026 balance (owner: "Adjust up and down as needed. For example, dirt bike feels too slow, so make it go
  // faster, but for less time. Same with the jet plane"): every ride and hold, fliers too, is the same 100 steps in
  // RIDE_S = 4 s instead of 7 (25 steps a second; the owner walks about 10.6 taps a second). Gravity off keeps 7: it
  // floats and gives only 10 steps. Every recharge stays WAIT = 7. 4 s is Claude's number.
  POWERS.forEach(function (k) {
    if ((k.kind === "ride" || k.kind === "hold") && k.id !== "gravity") { k.secs = RIDE_S; if (k.ride) k.ride.secs = RIDE_S; }
  });
  // Flying rides last FLY_S instead (owner, Dec 18 2026: "Flying items last 10 seconds"); same 100 steps, so they go
  // slower. Their recharge stays RIDE_S, and the Helicopter counts as flying (both Claude's reading).
  var FLY_S = RIDE_S, FLYING = ["glider", "jet", "hotair", "eagle", "dragon", "ufo", "jetpack"];
  POWERS.forEach(function (k) { if (k.ride && FLYING.indexOf(k.ride.kind) >= 0) k.secs = k.ride.secs = FLY_S; });
  /** seconds to recharge after power-up id @param {string | undefined} id */
  function waitOf(id) { return WAIT; } // every recharge is 7 s (owner, Dec 20 2026: "7 off for all of them")

  // The order, unlocks and taglines are the ones in this file. Since Dec 17 2026 the owner sets them outside the app
  // (the unlock list page) and they're written in here; developer mode is only an on/off switch (js/hikedev.js), so
  // any order or unlocks once saved on the sheet's SimConfig tab are no longer used.
  /** the accessories, in order @returns {Gear[]} */
  function gear() { return GEAR.slice(); }
  /** the Peak Power-ups, in order (the Helicopter last) @returns {Power[]} */
  function codes() { return POWERS.slice(); }

  // New ideas (draft) stay out of the game until they're approved (APPROVED above). With Developer mode on, the owner
  // (or anyone in the demo) gets them too, on that phone only, to try them.
  /** is it in the game (or being tried)? @param {{ id: string, draft?: boolean }} k */
  function offered(k) { return !k.draft || HikeDev.on(); }

  // UNLOCK ORDER PAST 32,000 STEPS (owner, Dec 18 2026: "The farthest someone has gotten is around 32,000 steps. So
  // shuffle these in to all of the other unlock options and spread out the color unlocks in the group after 32,000
  // steps. The only exception is Loki in a garbage bag. Move that to around 20,000. Also keeps a complicated shirt around
  // where it is."). Everything up to 32,000 stays where it was, so nobody loses anything they've unlocked; Little Loki in
  // a poncho slots in at 20,500 (between two unlocks, so nothing shifts). From 33,000, one every 1,000 steps in this
  // order: the older items keep their order, the Dec 18 ideas are spread evenly between them, and a pack colour comes
  // every fourth unlock (the even spread is Claude's). "colour:" = a pack colour, "pack:" = a backpack. The secret
  // formula stays at 1,000,000,000.
  var LATER = [
    "x-coonskin", "pikachu", "colour:Orange", "x-propeller", "x-cone", "tommy", "colour:Yellow", "x-hardhat",
    "x-antlers", "bucatini", "colour:Green", "x-chef", "x-gradcap", "sevens", "colour:Blue", "x-googly", "pack:sled",
    "x-clownnose", "colour:Indigo", "x-monocle", "flies", "x-gum", "colour:Violet", "x-rod", "tugger", "x-smore",
    "colour:Grey", "x-canister", "rainbow", "x-compass", "colour:Brown", "x-butterfly", "pack:balloon", "x-lantern",
    "colour:Tan", "kilt", "x-pan", "x-syrup", "colour:Khaki", "viking", "x-foamfinger", "x-kite", "colour:Olive",
    "boombox", "x-walkie", "x-flannel", "colour:Lime", "parrot", "x-hivis", "x-lifejacket", "colour:Mint", "map",
    "x-hawaiian", "canoe", "colour:Teal", "x-moosesweater", "x-trashbag", "tutu", "colour:Turquoise", "x-ghillie",
    "x-bearsuit", "pirate", "colour:Sky", "x-slippers", "x-waders", "clown", "colour:Navy", "x-spurs", "llama",
    "x-lightup", "colour:Lavender", "x-paddle", "wizard", "x-pizza", "colour:Plum", "x-percolator", "disco",
    "x-porcupine", "colour:Pink", "x-loon", "tux", "x-raccoon", "colour:Hot pink", "x-grayjay", "bubbles", "x-frog",
    "colour:Maroon", "gold", "x-patty", "x-spatula", "colour:Coral", "trophy", "x-conch", "x-crown", "colour:Peach",
    "babymoose", "x-belt", "x-boatmobile", "colour:Gold", "crown", "colour:Silver",
    "check"
  ];
  // Sponge Robert Shirt early on (owner, Dec 18 2026: "sponge Robert shirt should be early on"): 4,500, between the
  // Daypack and Hector and Edna, so nothing else shifts (the spot is Claude's pick).
  GEAR.filter(function (k) { return k.id === "x-spongeshirt"; })[0].need = 4500;
  // Baby carrier early too (owner, Dec 18 2026: "Move baby carrier with [a crew member] to around 12,000 steps"): 12,500,
  // between the Lean-to guitar and the Canvas rucksack, so nothing else shifts (the half step is Claude's pick).
  PACKS.filter(function (k) { return k.id === "carrier"; })[0].need = 12500;
  LATER.forEach(function (id, i) {
    var need = 33000 + i * 1000;
    var hit = id.indexOf("colour:") === 0 ? COLOURS.filter(function (k) { return k.name === id.slice(7); })[0]
      : id.indexOf("pack:") === 0 ? PACKS.filter(function (k) { return k.id === id.slice(5); })[0]
      : GEAR.filter(function (k) { return k.id === id; })[0];
    if (hit) hit.need = need;
  });
  // Boards, scooter and skates last DECK_S = 7 s (owner, Dec 20 2026: "we can limit the powerup duration to 7 seconds",
  // with pushes made stronger in js/hikedeck.js)
  // Dec 20 2026 balance: decks were far ahead of everything (about 266 steps a ride at the owner's 10.6 taps a second,
  // vs 74 walking and 100 to 150 for the rest), so they keep their speed but last 5 s (Claude's number).
  var DECK_S = 5;
  POWERS.forEach(function (k) { if (k.kind === "deck") k.secs = DECK_S; });
  return { DECK_S: DECK_S, WAIT: WAIT, RIDE_S: RIDE_S, FLY_S: FLY_S, waitOf: waitOf, PACKS: PACKS, COLOURS: COLOURS, CATS: CATS, GEAR: GEAR, POWERS: POWERS, gear: gear, codes: codes, S: S, offered: offered };
})();
