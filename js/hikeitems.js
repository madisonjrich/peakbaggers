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
  var S = 5, WAIT = 10; // seconds on, and seconds to recharge (owner, Dec 12 2026; recharge 10 s since Dec 17 2026:
  // "Maybe we'll just make the recharge longer, like a 10-second recharge"). Every Peak Power-up, rides, switches and the
  // Helicopter too (owner, Dec 17 2026: "All peak power-ups last 5 seconds and then take 5 seconds to recharge.")
  // The unlock list as the owner approved it (Dec 13 2026, on the unlock list page): packs and colours early in the
  // first hike, half the accessories within the first hike (owner: "it's unlikely anyone will go past the first virtual
  // peak"), the rest one every two virtual peaks, and one Peak Power-up per real peak logged. Dec 16 2026, owner:
  // "About every 200 steps is the right rate for unlocking things", then "Mix the backpack and color unlocks in with
  // the other accessories, and up that to every 250 steps": everything unlocked by steps is one every 250 steps
  // (250 to 16,000), accessories in the approved order with a pack or colour every fifth or so (winter items match
  // their summer item). Only plain Left/Right steps count toward them (js/screens/hike.js step()).
  /** Backpacks. The fanny pack is free. @type {{ id: string, name: string, by: UnlockBy, need: number, what: string }[]} */
  var PACKS = [
    { id: "fanny", name: "Fanny pack", by: "steps", need: 0, what: "Travelling light. Maybe too light." },
    { id: "day", name: "Daypack", by: "steps", need: 750, what: "Light, everything you need for a day hike." },
    { id: "ruck", name: "Canvas rucksack", by: "steps", need: 3250, what: "Round and a little lumpy. A classic." },
    { id: "big", name: "Overnight pack", by: "steps", need: 5750, what: "Tall, with a sleeping pad rolled underneath." },
    { id: "frame", name: "Frame pack", by: "steps", need: 8250, what: "An old-school external frame." },
    { id: "tower", name: "Extra tall pack", by: "steps", need: 10750, what: "Taller than you. It flops with every step." },
    { id: "sled", name: "Expedition sled", by: "steps", need: 13250, what: "Pulled behind you on a rope. For the winter 46." },
    { id: "balloon", name: "Balloon pack", by: "steps", need: 15750, what: "A pack with balloons tied on. What could go wrong?" } // js/hikeballoon.js
  ];
  /** Pack colours: the rainbow (owner, Dec 12 2026), red free, the rest by steps. Each pack keeps its own colour.
   * @type {{ name: string, hex: string, need: number }[]} */
  var COLOURS = [
    { name: "Red", hex: "#D21219", need: 0 }, { name: "Orange", hex: "#F07F1A", need: 2000 }, { name: "Yellow", hex: "#F8BA0F", need: 4500 },
    { name: "Green", hex: "#047A3B", need: 7000 }, { name: "Blue", hex: "#3A9FD8", need: 9500 }, { name: "Indigo", hex: "#3F4AA8", need: 12000 }, { name: "Violet", hex: "#8B4FB0", need: 14500 }
  ];
  /** Accessory categories: one item worn from each (owner, Dec 12 2026: "group them in categories to turn them on or off"). */
  var CATS = [["head", "Head"], ["face", "Face"], ["hands", "Hands"], ["body", "Body"], ["feet", "Feet"], ["back", "On your back"], ["friends", "Friends"], ["looks", "Looks"]];
  /** Accessories. Winter ones (swap = the summer one they stand in for, Dec 21 to Mar 21; owner: "just swapped in place
   * of some of the summer accessories") take the summer one's place and unlock. Drawings: js/hikewear.js, js/hikefun.js.
   * @type {Gear[]} */
  var GEAR = [
    { id: "bandana", name: "Bandana", cat: "head", by: "steps", need: 500, what: "Red, tied round your forehead." },
    { id: "shades", name: "Sunglasses", cat: "face", by: "steps", need: 1000, what: "Very cool. Very dark." },
    { id: "hat", name: "Sun hat", cat: "head", by: "steps", need: 1500, what: "A wide brim for the open summits. Not wind-proof." },
    { id: "lamp", name: "Headlamp", cat: "head", by: "steps", need: 1750, what: "For the alpine start. The beam reaches the edge of the screen." },
    { id: "poles", name: "Trekking poles", cat: "hands", by: "steps", need: 2250, what: "A pair. Click, click, click." },
    { id: "gaiters", name: "Gaiters", cat: "feet", by: "steps", need: 2500, what: "Keeps the mud out of your boots. Mostly." },
    { id: "poncho", name: "Rain poncho", cat: "body", by: "steps", need: 2750, what: "Bright yellow. Covers you and your pack." },
    { id: "guitar", name: "Lean-to guitar", cat: "back", by: "steps", need: 3000, what: "Someone has to play at the lean-to." },
    // Black flies: moved from the Peak Power-ups to a face accessory (owner, Dec 17 2026, in the ratings sheet). Unlock
    // step is Claude's pick (the first free 250-step slot); asked.
    { id: "flies", name: "Black flies", cat: "face", by: "steps", need: 13500, what: "A cloud of black flies follows your head. Very realistic." },
    { id: "bugnet", name: "Bug net", cat: "face", by: "steps", need: 3500, what: "For black fly season. You look like a beekeeper." },
    { id: "snorkel", name: "Snorkel and fins", cat: "feet", by: "steps", need: 3750, what: "For the wet sections. While you wear them, the animals are sea creatures." },
    { id: "beaver", name: "Beaver", cat: "friends", by: "steps", need: 250, what: "From the notebook on the Dix trip. Waddles along behind you." }, // owner, Dec 15 2026; unlock = Claude's call
    { id: "partyshark", name: "Shark in a party hat", cat: "friends", by: "steps", need: 1250, what: "Also from the notebook. Swims along behind you, on dry land." }, // owner, Dec 15 2026; unlock = Claude's call
    { id: "loki", name: "Little Loki", cat: "friends", by: "steps", need: 4000, what: "A little cat that follows you up the trail." },
    { id: "rock", name: "Big rock", cat: "hands", by: "steps", need: 4250, what: "Carried out in front of you instead of a pole. No reason." },
    { id: "chair", name: "Camp chair", cat: "back", by: "steps", need: 4750, what: "Folded on your pack, for the summit." },
    { id: "cape", name: "Cape", cat: "body", by: "steps", need: 5000, what: "Red, flowing behind you. Heroic." },
    { id: "stache", name: "Fake mustache", cat: "face", by: "steps", need: 5250, what: "Nobody will recognise you." },
    { id: "flops", name: "Flip-flops", cat: "feet", by: "steps", need: 5500, what: "Not recommended for the 46. Flip, flop." },
    { id: "chipmunk", name: "Chipmunk on your shoulder", cat: "friends", by: "steps", need: 6000, what: "It came for the trail mix and stayed." },
    { id: "cowboy", name: "Cowboy hat", cat: "head", by: "steps", need: 6250, what: "Yeehaw, but in the Adirondacks." },
    { id: "cone", name: "Stewart's ice cream cone", cat: "hands", by: "steps", need: 6500, what: "Two scoops. It doesn't melt. It's a simulator." },
    { id: "hammock", name: "Hammock", cat: "back", by: "steps", need: 6750, what: "Rolled up on your pack. It swings a little." },
    { id: "blade", name: "Shardblade", cat: "hands", by: "vpeaks", need: 1, what: "A comically large sword. Earned on your first simulator summit." },
    { id: "kilt", name: "Kilt", cat: "body", by: "vpeaks", need: 3, what: "Green tartan. Swishes." },
    { id: "viking", name: "Viking helmet", cat: "head", by: "vpeaks", need: 5, what: "Two horns. Very historically wrong." },
    { id: "boombox", name: "Boombox", cat: "hands", by: "vpeaks", need: 7, what: "Carried on your shoulder. Please don't do this on a real trail." },
    { id: "parrot", name: "Parrot on your shoulder", cat: "friends", by: "vpeaks", need: 9, what: "Red, green and loud." },
    { id: "map", name: "Giant paper map", cat: "hands", by: "vpeaks", need: 11, what: "Held open in front of you. Never folds back the same way." },
    { id: "canoe", name: "Canoe carried over your head", cat: "head", by: "vpeaks", need: 13, what: "For the next carry. There is no next carry." },
    { id: "tutu", name: "Tutu", cat: "body", by: "vpeaks", need: 15, what: "Pink and bouncy." },
    { id: "jetpack", name: "Jetpack (looks only)", cat: "back", by: "vpeaks", need: 17, what: "Little flames. Doesn't do anything. Sorry." },
    { id: "pirate", name: "Pirate hat", cat: "head", by: "vpeaks", need: 19, what: "Arr." },
    { id: "clown", name: "Clown shoes", cat: "feet", by: "vpeaks", need: 21, what: "Very long. Very red." },
    { id: "llama", name: "Pack llama", cat: "friends", by: "vpeaks", need: 24, what: "A llama walks behind you, carrying your stuff." },
    { id: "wizard", name: "Wizard hat", cat: "head", by: "vpeaks", need: 26, what: "Tall, blue, with stars." },
    { id: "disco", name: "Disco ball on a stick", cat: "hands", by: "vpeaks", need: 28, what: "Held up high. Sparkles slowly." },
    { id: "tux", name: "Tuxedo", cat: "body", by: "vpeaks", need: 30, what: "Black tie on the summit." },
    { id: "bubbles", name: "Bubble machine", cat: "back", by: "vpeaks", need: 32, what: "Bubbles float out behind you." },
    { id: "gold", name: "Golden boots", cat: "feet", by: "vpeaks", need: 34, what: "Shiny." },
    { id: "unicorn", name: "Unicorn horn", cat: "head", by: "vpeaks", need: 36, what: "Rainbow striped." },
    { id: "trophy", name: "Trophy", cat: "hands", by: "vpeaks", need: 38, what: "Held over your head. For what? Who cares." },
    { id: "babymoose", name: "Baby moose friend", cat: "friends", by: "vpeaks", need: 40, what: "A baby moose trots along behind you." },
    { id: "crown", name: "Crown", cat: "head", by: "vpeaks", need: 42, what: "Gold. You're the king of the mountain." },
    { id: "hero", name: "Superhero suit", cat: "body", by: "vpeaks", need: 44, what: "Blue with a big H on the chest." },
    { id: "check", name: "Million dollar check", cat: "hands", by: "vpeaks", need: 46, what: "One million dollars, held over your head. You can definitely use it in real life (maybe)." },
    { id: "goggles", name: "Goggles", cat: "face", by: "steps", need: 1000, winter: true, swap: "shades", what: "For the wind on the summits." },
    { id: "woolhat", name: "Wool hat", cat: "head", by: "steps", need: 1500, winter: true, swap: "hat", what: "Striped, with a pom-pom." },
    { id: "spikes", name: "Microspikes", cat: "feet", by: "steps", need: 2500, winter: true, swap: "gaiters", what: "Little spikes on your boots for the ice." },
    { id: "puffy", name: "Puffy jacket", cat: "body", by: "steps", need: 2750, winter: true, swap: "poncho", what: "Very puffy, sleeves too. Very warm." },
    { id: "clava", name: "Balaclava", cat: "face", by: "steps", need: 3500, winter: true, swap: "bugnet", what: "Only your eyes show." },
    { id: "shoes", name: "Snowshoes", cat: "feet", by: "steps", need: 3750, winter: true, swap: "snorkel", what: "Old-school woven snowshoes. They leave big prints." },
    { id: "suit", name: "Expedition suit", cat: "body", by: "steps", need: 5000, winter: true, swap: "cape", what: "A one-piece down suit with a fur hood. For Everest, or Marcy in February." },
    { id: "skis", name: "Skis", cat: "feet", by: "steps", need: 5500, winter: true, swap: "flops", what: "Hold the Ski button to glide. Downhill is fast. Uphill you slide backwards." }
  ];
  // NEW IDEAS, Dec 16 2026 (owner's list): drafts, seen only in developer mode until the owner puts each one in the
  // game. Names are the owner's; taglines, categories and unlocks are Claude's first drafts (the owner edits them in
  // developer mode). Head and face things are drawn facing you, because most avatars are front-facing photos (owner).
  // todo: the owner hasn't said yet what it looks like, so nothing is drawn.
  /** @param {string} id @param {string} name @param {string} cat @param {number} need @param {string} what @param {boolean} [todo] @returns {Gear} */
  function idea(id, name, cat, need, what, todo) { return { id: id, name: name, cat: cat, by: "steps", need: need, what: what, draft: true, todo: !!todo }; }
  GEAR.push(
    idea("yogamat", "Yoga mat", "back", 7250, "Rolled up on your pack. Downward dog at every summit, whether the crew likes it or not."),
    idea("sabres", "Sabres hat", "head", 7500, "Blue and gold. This is the year. It's always the year."),
    idea("sizzle", "Mr. Sizzle's hat", "head", 7750, "Only Mr. Sizzle knows where it's been.", true),
    idea("rockband", "Rock Band guitar", "hands", 8000, "Five coloured buttons, no strings. Expert mode on the switchbacks."),
    idea("fitsource", "Fit Source shirt", "body", 8500, "The gym shirt, on a mountain. The mountain is the gym now. It says Fit Source on it."),
    idea("sandals", "Minimalist sandals", "feet", 8750, "Other hikers tell you how jealous they are when you pass them. But they also fall off."),
    idea("pillows", "Pack big enough for pillows", "back", 9000, "Three pillows on top. Sleep is part of the plan."),
    idea("got", "Game of Thrones item", "hands", 9250, "Winter is coming. Not before Dec 21, though.", true),
    idea("slick", "Slicked-back hair", "head", 9750, "A whole tub of gel. Not one hair moves on the summit of Marcy."),
    idea("mafiawig", "Black slicked-back-hair wigs", "head", 10000, "Black slicked-back-hair wig. Not one hair moves."),
    idea("fedora", "Cool fedora and dice", "head", 10250, "Fedora with a flap hanging down the back, and two dice in your pocket."),
    idea("complex", "Really complicated shirt", "body", 10500, "Normal shape, complicated pattern: lots of different coloured lines in a maze."),
    idea("sleeve", "Safe hand sleeve", "hands", 11000, "For modesty. A long sleeve that covers the left hand."),
    idea("chaos", "Blades of Chaos", "hands", 11250, "Two flaming blades on chains. Very good at clearing blowdown."),
    idea("pikachu", "1998 Pikachu Illustrator card", "hands", 11500, "Held up high in its case. Worth more than every car at the trailhead."),
    idea("tommy", "Tommy gun", "hands", 11750, "Called out directly as leftover mob-movie gear."),
    idea("bucatini", "Bucatini", "hands", 12250, "One very long noodle on a fork. It's hollow. Nobody knows why."),
    idea("meatballs", "Fake meatballs", "hands", 12500, "Pitched in bulk (1,000 for $200). Made of plastic."),
    idea("sevens", "Sevens food", "hands", 12750, "A latte, with 7s on the side."),
    idea("bugtent", "Princess bug-net tent", "head", 13000, "Pink netting and a little crown. The black flies bow."),
    idea("tugger", "TC Tugger's", "body", 14250, "A shirt with a knob on the belly, for pulling it off your belly."),
    idea("rainbow", "Rainbow", "looks", 14750, "Arms, legs and body in every colour. Can be seen from Vermont."),
    idea("tent", "Tent", "looks", 15250, "You are a tent. You sit in the middle of the trail. Tents don't hike: your taps do nothing."),
    idea("rex", "Rex (ghost)", "friends", 15500, "The ghost of a bearded dragon."),
    idea("hectoredna", "Hector and Edna", "friends", 16000, "One black cat, one black cat with white on the chest. The black cat is bigger.")
  );
  // Unlock order (owner, Dec 17 2026: "alternate 1 powerup with no strength gain 2 power up with step advantage 3 powerup
  // with a short burst / animation / ride ahead", then "Spread each type evenly"): 5 no-gain (Moonwalk, Calf workout,
  // Tiny, Slow, Gravity off), 12 step boosts (Bunny hop, Bigfoot, Giant, Scooter, Pogo, Bike, Skateboard, Rollerblades,
  // Speed walker, Ninja, Unicycle, Summit fever) and 29 rides / holds are each spaced evenly over real peaks 2 to 45,
  // keeping the old order inside each type; Helicopter stays at 46, winter ones share their summer one's peak.
  /** Peak Power-ups, one per real peak logged. kind and numbers per the approved list; look = what's drawn (js/hikerides.js).
   * Winter ones (swap) take their summer one's place Dec 21 to Mar 21. @type {Power[]} */
  var POWERS = [
    { id: "bunny", name: "Bunny hop", by: "peaks", need: 3, kind: "switch", what: "Floppy bunny ears, and one Hop button: every hop is 2 steps.", secs: S, mult: 2, cheat: false },
    { id: "bigfoot", name: "Bigfoot", by: "peaks", need: 8, kind: "boost", what: "Big hairy feet and giant strides that leave footprints: every tap counts as 4 steps.", secs: S, mult: 4, cheat: false },
    { id: "moonwalk", name: "Moonwalk", by: "peaks", need: 6, kind: "switch", what: "You walk backwards and still go forwards.", secs: S, mult: 1, cheat: false },
    { id: "tiny", name: "Tiny mode", by: "peaks", need: 23, kind: "switch", what: "You're very small. Every tap is a quarter of a step.", secs: S, mult: 0.25, cheat: false },
    { id: "angry", name: "Angry bear", by: "peaks", need: 2, kind: "ride", what: "An angry bear stands up behind you, claws out. No tapping: you just run.", secs: S, mult: 1, cheat: false, ride: { kind: "run", steps: 100, secs: S } }, // no tapping, just running (owner, Dec 17 2026)
    { id: "giant", name: "Giant mode", by: "peaks", need: 11, kind: "switch", what: "You're very big. The trees come up to your knees, and every step is 10 steps.", secs: S, mult: 10, cheat: false },
    { id: "magic", name: "Friendly stranger", by: "peaks", need: 4, kind: "ride", what: "A friendly stranger gives you a piggyback ride 100 steps up the trail.", secs: S, mult: 1, cheat: false, ride: { kind: "stranger", steps: 500, secs: S } },
    { id: "sloth", name: "Slow mode", by: "peaks", need: 31, kind: "switch", what: "Very slow legs. Every tap is half a step.", secs: S, mult: 0.5, cheat: false },
    { id: "pogo", name: "Pogo stick", by: "peaks", need: 18, kind: "boost", what: "Boing, boing: every tap counts as 3 steps.", secs: S, mult: 3, cheat: false, look: "pogo" },
    { id: "bike", name: "Bike", by: "peaks", need: 21, kind: "pedal", what: "Pedal Left and Right, 3 steps a pedal. Stop pedalling and you coast with the slope (backwards uphill). Hold Wheelie to pop one.", secs: S, mult: 3, cheat: false, look: "bike" },
    { id: "zip", name: "Zipline", by: "peaks", need: 5, kind: "ride", what: "A cable appears. You zip 100 steps along it.", secs: S, mult: 1, cheat: false, ride: { kind: "zip", steps: 150, secs: S } },
    { id: "skate", name: "Skateboard", by: "peaks", need: 26, kind: "deck", what: "Hop on: Pump, Coast with the slope (backwards uphill), and Kickflip.", secs: S, mult: 5, cheat: false, rate: 60, look: "skate" },
    { id: "bushwhack", name: "Bushwhack shortcut", by: "peaks", need: 7, kind: "ride", what: "Straight through the trees: 100 steps in a crash of branches.", secs: S, mult: 1, cheat: false, ride: { kind: "bushwhack", steps: 200, secs: S } },
    { id: "blades", name: "Rollerblades", by: "peaks", need: 29, kind: "deck", what: "Lace up: skate Left and Right, Coast with the slope, and a jumping 360 Trick.", secs: S, mult: 4, cheat: false, look: "blades" },
    { id: "moosey", name: "Moose friend", by: "peaks", need: 10, kind: "hold", what: "Hold the button and a friendly moose gallops you up the trail.", secs: S, mult: 1, cheat: false, rate: 100, look: "moose" },
    { id: "jump", name: "Super jump", by: "peaks", need: 12, kind: "ride", what: "One huge leap, 100 steps along.", secs: S, mult: 1, cheat: false, ride: { kind: "jump", steps: 150, secs: S } },
    { id: "speed", name: "Speed walker", by: "peaks", need: 33, kind: "boost", what: "Tap Left or Right once and your feet go on their own, 4 steps a stride.", secs: S, mult: 4, cheat: false, look: "speed" },
    { id: "sugar", name: "Gummy worm rush", by: "peaks", need: 13, kind: "ride", what: "Eat a handful of gummy worms and run ahead on your own, gummy worms bursting behind you.", secs: S, mult: 1, cheat: false, ride: { kind: "rush", steps: 100, secs: S } }, // owner, Dec 17 2026
    { id: "ninja", name: "Ninja", by: "peaks", need: 36, kind: "boost", what: "Two Spin buttons: every tap is one clean flip and 4 steps.", secs: S, mult: 4, cheat: false, look: "ninja" },
    { id: "cannon", name: "Cannon", by: "peaks", need: 16, kind: "ride", what: "Light the fuse: boom, and you fly 100 steps up the trail.", secs: S, mult: 1, cheat: false, ride: { kind: "cannon", steps: 300, secs: S } },
    { id: "glider", name: "Hang glider", by: "peaks", need: 17, kind: "ride", what: "Glide 100 steps along.", secs: S, mult: 1, cheat: false, ride: { kind: "glider", steps: 250, secs: S } },
    { id: "horse", name: "Horse", by: "peaks", need: 19, kind: "hold", what: "Hold the button to gallop.", secs: S, mult: 1, cheat: false, rate: 120, look: "horse" },
    { id: "tramp", name: "Trampoline", by: "peaks", need: 20, kind: "ride", what: "Bounce 100 steps along on a trampoline.", secs: S, mult: 1, cheat: false, ride: { kind: "tramp", steps: 200, secs: S } },
    { id: "hotair", name: "Hot air balloon", by: "peaks", need: 22, kind: "ride", what: "Float 100 steps along in a basket.", secs: S, mult: 1, cheat: false, ride: { kind: "hotair", steps: 300, secs: S } },
    { id: "car", name: "Car", by: "peaks", need: 24, kind: "hold", what: "Just hold the gas pedal.", secs: S, mult: 1, cheat: false, rate: 200, look: "car" },
    { id: "uni", name: "Unicycle", by: "peaks", need: 39, kind: "pedal", what: "Pedal it: every pedal is 2 steps. Wobbly.", secs: S, mult: 2, cheat: false, look: "uni" },
    { id: "rocket", name: "Rocket shoes", by: "peaks", need: 27, kind: "ride", what: "Rocket shoes, laces tied: Launch sends you straight up, a spin, and a crash landing 100 steps on.", secs: S, mult: 5, cheat: false, ride: { kind: "rocket", steps: 100, secs: S } },
    { id: "goat", name: "Mountain goat", by: "peaks", need: 28, kind: "hold", what: "Hold the button. Very fast uphill, slow everywhere else.", secs: S, mult: 1, cheat: false, rate: 40, look: "goat" },
    { id: "teleport", name: "Teleport", by: "peaks", need: 30, kind: "ride", what: "Blink 100 steps ahead.", secs: S, mult: 1, cheat: false, ride: { kind: "teleport", steps: 200, secs: S } },
    { id: "gravity", name: "Gravity off", by: "peaks", need: 41, kind: "ride", what: "Float slowly up and back down. Left and Right just kick your legs. Only 10 steps forward.", secs: S, mult: 1, cheat: false, ride: { kind: "gravity", steps: 10, secs: S } },
    { id: "mule", name: "Pack mule", by: "peaks", need: 31, kind: "hold", what: "Hold the button and a mule carries you.", secs: S, mult: 1, cheat: false, rate: 90, look: "mule" },
    { id: "trex", name: "T. rex", by: "peaks", need: 32, kind: "hold", what: "Hold the button and ride a T. rex.", secs: S, mult: 1, cheat: false, rate: 150, look: "trex" },
    { id: "mower", name: "Lawn mower", by: "peaks", need: 34, kind: "hold", what: "Hold the button and push the mower. The tall grass ahead gets cut.", secs: S, mult: 1, cheat: false, rate: 60, look: "mower" },
    { id: "golf", name: "Golf cart", by: "peaks", need: 35, kind: "hold", what: "Hold the button to drive.", secs: S, mult: 1, cheat: false, rate: 120, look: "golf" },
    { id: "parade", name: "Parade float", by: "peaks", need: 38, kind: "hold", what: "Hold the button. Slow, with confetti.", secs: S, mult: 1, cheat: false, rate: 50, look: "parade" },
    { id: "eagle", name: "Eagle", by: "peaks", need: 40, kind: "ride", what: "An eagle grabs your pack and carries you 100 steps.", secs: S, mult: 1, cheat: false, ride: { kind: "eagle", steps: 300, secs: S } },
    { id: "warp", name: "Time warp", by: "peaks", need: 42, kind: "ride", what: "100 steps go by in a blur.", secs: S, mult: 1, cheat: false, ride: { kind: "warp", steps: 500, secs: S } },
    { id: "dragon", name: "Dragon", by: "peaks", need: 43, kind: "ride", what: "A dragon flies you 100 steps.", secs: S, mult: 1, cheat: false, ride: { kind: "dragon", steps: 400, secs: S } },
    { id: "ufo", name: "UFO", by: "peaks", need: 45, kind: "ride", what: "Beamed up and set down 100 steps ahead.", secs: S, mult: 1, cheat: false, ride: { kind: "ufo", steps: 300, secs: S } },
    { id: "fever", name: "Summit fever", by: "peaks", need: 44, kind: "boost", what: "Every tap counts as 5 steps.", secs: S, mult: 5, cheat: false },
    { id: "board", name: "Snowboard", by: "peaks", need: 26, kind: "deck", winter: true, swap: "skate", what: "Strap in: Pump, Coast with the slope (backwards uphill), and Kickflip.", secs: S, mult: 5, cheat: false, rate: 60, look: "board" },
    { id: "skates", name: "Ice skates", by: "peaks", need: 29, kind: "deck", winter: true, swap: "blades", what: "Lace up: skate Left and Right, Coast with the slope, and a jumping 360 Trick.", secs: S, mult: 4, cheat: false, look: "skates" },
    { id: "slide", name: "Butt slide", by: "peaks", need: 17, kind: "hold", winter: true, swap: "glider", what: "Hold the button and sit down. On steep downhills you slide, fast. Anywhere else you scoot along on your bottom.", secs: S, mult: 1, cheat: false, look: "slide" },
    { id: "sled2", name: "Snowmobile", by: "peaks", need: 35, kind: "hold", winter: true, swap: "golf", what: "Hold the button to drive.", secs: S, mult: 1, cheat: false, rate: 180, look: "snowmobile" },
    { id: "heli", name: "Helicopter", by: "peaks", need: 46, kind: "ride", what: "A helicopter flies you high over the mountain, 100 steps closer to the next summit. A hike that uses it doesn't count for the badge.", secs: S, mult: 1, cheat: true } // always last (owner)
  ];
  // NEW PEAK POWER-UPS, Dec 16 2026 (owner's list): drafts like the new accessories above. The rides go faster as you
  // log more real peaks (owner: "Rides that ramp up in speed, each with a funny quirk"); the Bike, Skateboard,
  // Teleport and Zipline she listed are already in the game, so they're left as they are. Rates and unlocks are
  // Claude's first drafts. Calf workout: the step buttons do calf raises, so a tap moves you nowhere (mult 0).
  /** @param {any} k @returns {Power} */
  function newPower(k) { return Object.assign({ by: "peaks", secs: S, mult: 1, cheat: false, draft: true }, k); }
  POWERS.splice(POWERS.length - 1, 0,
    newPower({ id: "scooter", name: "Scooter", need: 14, kind: "deck", mult: 5, rate: 80, look: "scooter", what: "Hop on: Push, and a Trick that spins the scooter round under you." }),
    newPower({ id: "dirtbike", name: "Dirt bike", need: 9, kind: "hold", rate: 110, look: "dirtbike", what: "Hold the button. Very loud. Every chipmunk in the High Peaks hates you now." }),
    newPower({ id: "atv", name: "ATV", need: 15, kind: "hold", rate: 140, look: "atv", what: "Hold the button. Not allowed on any of these trails. A ranger is on the way." }),
    newPower({ id: "boat", name: "Boat", need: 25, kind: "hold", rate: 170, look: "boat", what: "Hold the button: a powerboat, and the trail turns into waves. Hikers and animals you pass get inner tubes." }),
    newPower({ id: "jet", name: "Jet plane", need: 37, kind: "ride", ride: { kind: "jet", steps: 100, secs: S }, what: "Taxi up the trail, a one-second hop into the air, and land 100 steps on." }),
    newPower({ id: "calves", name: "Calf workout", need: 16, kind: "boost", mult: 0, look: "calves", what: "Calf raises on the trail: your taps go nowhere. \"Now my calves will look like bowling balls.\"" })
  );
  // Approved by the owner on the unlock list page (Dec 16 2026, ticked OK): out of drafts and into the game for everyone.
  // Mr. Sizzle's hat is approved too but waits for its drawing (owner sent a picture to copy), so it stays a draft.
  var APPROVED = ["fitsource", "sandals", "pillows", "mafiawig", "fedora", "sleeve", "pikachu", "bucatini", "sevens", "scooter", "dirtbike", "atv", "boat", "jet"];
  /** @param {{ id: string, draft?: boolean }} k */
  function approve(k) { if (APPROVED.indexOf(k.id) >= 0) k.draft = false; }
  GEAR.forEach(approve); POWERS.forEach(approve);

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

  return { WAIT: WAIT, PACKS: PACKS, COLOURS: COLOURS, CATS: CATS, GEAR: GEAR, POWERS: POWERS, gear: gear, codes: codes, S: S, offered: offered };
})();
