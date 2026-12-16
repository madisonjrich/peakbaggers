// Trail tips, shown on the Crew page mixed in with the fun facts (owner, Dec 10 2026). The first 12 come from the
// crew's own trip doc (names and trip details left out); the rest were pasted in by the owner on Dec 11 2026.
// Each tip says who gave it with a letter, never a name (this repo is public): by "A" or "B" is shown as
// "Tip from " + the trail name of the crew member whose Roster `tips` cell holds that letter on the private sheet
// (an old "Y" counts as "A"). by "" (the owner's bonus tips) shows TIPS_LABEL. With nobody marked for a letter,
// those tips show TIPS_LABEL too. kind "reminder" reads "Reminder from" instead of "Tip from" (owner, Dec 16 2026).
var TIPS_LABEL = "Trail tip";
var WS = "ADK Winter School";
var WS_SRC = "https://www.winterschool.org/_files/ugd/954d1e_de6867afcac94d7b8b1068583dc47f98.pdf";
var WS_NAME = "ADK Winter Mountaineering School handbook (2016)";
// A tip with a `section` comes from a published source, not the crew: the section's name is the label and its `src`
// shows under the tip as "Source: <srcName>", like a fun fact (owner, Dec 16 2026: "ADK Winter School").
/** @type {(string | { by?: string, kind?: "reminder", section?: string, src?: string, srcName?: string, text: string })[]} */
var TIPS = [
  { by: "A", text: "Line your pack with a large garbage bag, and put your sleeping bag in its own. Keeping your sleeping gear dry is the top priority." },
  { by: "A", text: "Bring camp shoes for after the hike, like Crocs or slides rather than flip-flops, so you can wear socks with them. They can double as shower and water shoes." },
  { by: "A", text: "Keep a dry set of clothes just for sleeping in the lean-to. Bugs don't go away at night, so pack long sleeves." },
  { by: "A", text: "Carry two water bottles, about 1 liter each." },
  { by: "A", text: "Everything smelly, food and toiletries, has to fit in the bear can at night. Don't pack more snacks than you can eat in a day." },
  { by: "A", text: "Pack a ziploc of toilet paper, not a whole roll." },
  { by: "A", text: "If you bring wet wipes, you have to pack them out. They can't be buried or thrown in the outhouse." },
  { by: "A", text: "Skip spicy backpacker meals: spicy isn't always great on the trail." },
  { by: "A", text: "Sticky drink mixes are hard to clean up if they spill." },
  { by: "A", text: "Nights can get cold, even in summer. Bring a warm hat and gloves." },
  { by: "A", text: "No pillow? Stuff your clothes into a stuff sack." },
  { by: "A", text: "Shop local: Gear for Adventure carries most of what REI does." },
  { by: "A", text: "Dispose of toothpaste properly: don't spit toothpaste right next to a lean-to or shelter. Disperse (spray) it out over a wide area, well away from camp and water sources." },
  { by: "A", text: "Beware of the \"slinky effect\": when faster hikers surge ahead and stop to wait, they get a break, but the moment the last hiker catches up, the group starts moving again. Make sure everyone gets to rest together." },
  { by: "A", text: "Let the slowest hiker set the group pace: keep a steady, unified rhythm based on the slowest person in the group so everyone gets proper breaks. In winter especially, overexerting the back of the pack leads to dangerous overheating and sweat." },
  { by: "A", text: "Dispose of dishwater properly: avoid dumping dishwater near the lean-to. Rinse your dish and drink the remaining water (\"camp soup\") if you're brave enough. Otherwise, dig a sump hole well away from sleeping areas and water sources." },
  { by: "A", text: "Be bold, start cold: when you leave the car in winter, don't overdress. You're going to heat up fast when you start moving." },
  { by: "B", text: "Manage winter layers early (\"be selfish and picky\"): speak up and stop to shed layers the moment you start feeling too warm. Sweating in winter chills you rapidly once you stop moving, so stay ahead of temperature changes." },
  { by: "B", text: "Consider trail runners over boots: they're a lightweight, breathable alternative to heavy hiking boots, reduce foot fatigue, and dry out much faster." },
  { by: "B", text: "Carry a warm drink in winter: keep a hot drink in an insulated bottle (like a Hydro Flask) to sip on breaks and help keep your core warm." },
  { by: "B", text: "Keep electronics warm: store your phone and spare batteries in an inside pocket close to your body heat so the cold doesn't drain them fast." },
  { by: "", text: "Eat and drink before you feel hungry or thirsty: sip water regularly and snack on simple carbs every hour. By the time you feel bonked or parched, you're already behind." },
  { by: "", text: "Treat hot spots immediately: the second you feel rubbing on your foot, stop and put on moleskin or Leukotape. Stopping a blister before it forms takes two minutes; a popped one can ruin a trip." },
  { by: "", text: "Shorten your stride on steep terrain: take smaller, quicker steps uphill to save your quads, and keep your knees slightly bent with a shorter stride downhill to protect your joints and avoid slipping." },
  { by: "", text: "Pack for the stops, not just the climb: keep a puffy jacket or wind shell at the top of your pack so you can put it on within 30 seconds of reaching a windy summit or stopping for lunch." },
  { by: "", text: "Keep a dedicated dry sleep layer: in cold or wet weather, seal one pair of wool socks and a base layer in a dry bag or Ziploc. Never hike in them, so you always have warm, dry clothes at camp." },
  // Owner, Dec 16 2026 (Sparky = letter A).
  { by: "A", text: "Check the status of water crossings before you start the hike." },
  { by: "A", text: "Always let people know where you'll be and when they can expect to hear from you." },
  { by: "A", text: "Download the offline AllTrails map on everybody's phone in case you get separated." },
  { by: "A", kind: "reminder", text: "Make sure to note the start and end time of your hike and take a photo at the summit." },
  // ADK Winter School (owner, Dec 16 2026): put in Claude's own words, close to the ADK Winter Mountaineering School
  // Student Handbook (Version 5, Nov 2016, copyright the school), read Dec 16 2026. Paraphrased, not copied, because
  // this repo is public; each tip links the handbook.
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Leave the cotton at home. It takes far too long to dry in winter; synthetics and wool dry faster and save body heat." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Spray zippers with a light coat of silicone before a winter trip so they don't ice up, and add a pull loop or tag to each one so you can grab it with mittens on." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Line your stuff sacks with plastic trash bags, even under a pack cover. Winter rain is usually followed by a freeze, and almost anything that got wet freezes." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "A winter daypack needs at least 2,500 cubic inches (about 41 liters) and a way to strap on snowshoes, so you can carry the layers you take off." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Before you take the tags off new rain gear, check that the jacket and pants fit easily over all your warm layers." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Rain pants with full-length side zips can go on and off without taking off your snowshoes or crampons." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Wear thin liner gloves almost all the time: they keep your skin off cold metal like stove parts and pots. Bring two pairs, since they rip and melt easily." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Keep your mittens on a leash or cord. The best mittens do you no good if they blow away in the wind." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "For a puffy jacket or sleeping bag, thickness is what keeps you warm, not the fill-power number. Thick is good, thin is not." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Carry a pencil and paper (index cards work well) in a zip-lock bag. Pen ink won't flow in the cold." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Keep paper maps in a zip-lock bag, or they may not survive the first day." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Wear a plastic whistle around your neck, for signaling and for being found." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Skip the hydration bladder in winter: even insulated tubes freeze when it's very cold. Use wide-mouth bottles in insulated holders, or put a bottle in a spare wool sock and pack it upside down." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Keep one water bottle where you can reach it without taking off your pack, so you keep drinking even when the group doesn't stop." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Drink on a schedule, not by thirst: aim for about 4 liters a day in winter. Dehydration is probably the most common cause of poor performance in the mountains." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Lunch starts when you leave and lasts all day: fill your pockets with snacks cut into bite-size pieces, since big frozen blocks are hard to eat." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Put trail food in the freezer at home first. Some foods, like bagels, freeze too hard to eat." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Think of food as a wood stove: sugar is kindling (quick and hot), complex carbs are split wood, fats are big logs. If you're tired and cold, start with the kindling." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Water filters freeze and stop working in winter. Boil stream water or bring treatment tablets." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Carry waterproof matches as well as a lighter, and warm the lighter in your hand before you use it." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Bring a headlamp and spare batteries. The handbook asks for lithium batteries, or a battery pack you keep warm under your jacket." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Carry a small square of closed-cell foam to sit on at breaks. Several together can keep an injured person off the snow." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Test plastic cups and spoons before a winter trip: put them in the freezer, then into boiling water. If it cracks, leave it home." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Microspikes and other traction devices don't replace full crampons, but they're very useful on fairly flat trails, and even in the parking lot." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Keep crampon points covered when they're on your pack, so they don't face the person hiking behind you." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Don't stuff too many socks into your boots: a tight fit cuts circulation and makes your feet colder." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "If you use toilet paper away from an outhouse, pack it out. Otherwise it's waiting for spring hikers when the snow melts." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Start training a couple of months ahead, not the week before. Five days of hard running right before a trip does almost nothing for fitness and may cause an injury." },
  { section: WS, src: WS_SRC, srcName: WS_NAME, text: "Before a big winter trip, take all your winter gear out on a shakedown hike so you know it all works and fits together." }
];
