// @ts-check
// FIELD GUIDE for the "What is this?" screen (js/screens/nature.js): droppings and rocks. Works with no signal.
// Every size and description comes from the source named on its line (read as search extracts on Dec 26 2026, not whole pages).
// Not a full list: animals and rocks are left out when no good source was found (no beaver, marten, grouse or diabase yet).

/** src: [name, address] of each source. */
/** @type {Record<string, [string, string]>} */
var GUIDE_SOURCES = {
  nd: ["North Dakota Game and Fish", "https://gf.nd.gov/sites/default/files/publications/tracks_signs_of_nd_wildlife.pdf"],
  parks: ["New York State Parks", "https://nystateparks.blog/2017/12/26/whats-that-thats-scat/"],
  winter: ["New York State Parks, winter", "https://nystateparks.blog/2015/03/24/winter-scat-identification/"],
  fs: ["Field & Stream", "https://fieldandstream.com/stories/hunting/hunters-guide-to-animal-poop"],
  bear: ["Field & Stream, bears", "https://fieldandstream.com/stories/survival-stories/wilderness-survival/what-does-bear-poop-look-like"],
  coon: ["Field & Stream, raccoons", "https://fieldandstream.com/stories/survival-stories/wilderness-survival/what-does-raccoon-poop-look-like"],
  ne: ["NE Nature", "https://nenature.org/learn/reading-animal-signs"],
  amherst: ["Amherst College", "https://citscima.wordpress.amherst.edu/scat-and-track-identification/"],
  otter: ["Amigos Bravos otter handout", "https://amigosbravos.org/uploads/fck/file/Tracks_Scat.pdf"],
  trap: ["New York DEC trapper manual", "https://extapps.dec.ny.gov/docs/wildlife_pdf/trapedman.pdf"],
  g88: ["NYS Geological Association, 1988", "https://ottohmuller.com/nysga2ge/Files/1988/NYSGA%201988%20A5%20-%20Grenville%20Calc-Silicate,%20Anorthosite,%20Gabbro,%20And%20Iron-Rich%20Syenitic%20Rocks%20From%20The%20Northeastern%20Adirondacks.pdf"],
  g02: ["NYS Geological Association, 2002", "https://ottohmuller.com/nysga2ge/Files/2002/NYSGA%202002%20C1%20-%20Timing%20and%20Depth%20of%20Intrusion%20of%20the%20Marcy%20Anorthosite%20Massif%20-%20Implications%20from%20Field%20Relations,%20Geochronology%20and%20Geochemistry%20at%20Woolen%20Mill,%20etc..pdf"],
  g02b: ["NYS Geological Association, 2002 (B1)", "https://ottohmuller.com/nysga2ge/Files/2002/NYSGA%202002%20B1%20-%20Geology%20and%20Geochronology%20of%20the%20Eastern%20Adirondacks.pdf"],
  g02s: ["NYS Geological Association, 2002 (A1)", "https://www.nysga-online.org/wp-content/uploads/2019/06/NYSGA-2002-A1-Geology-and-Geochronology-of-the-Southern-Adirondacks.pdf"],
  usgs: ["USGS Professional Paper 959", "https://pubs.usgs.gov/pp/0959a-f/report.pdf"]
};

// draw: [kind, length in inches, width in inches, how many], drawn to one scale so sizes compare (js/screens/nature.js).
/** @type {{ name: string, shape: "pellets" | "rope" | "pile" | "bird", size: string, look: string, draw: [string, number, number, number], src: string[] }[]} */
var DROPPINGS = [
  { name: "White-tailed deer", shape: "pellets", size: "About ½ in long", look: "Oval, pointed at one end and slightly dished at the other, in a pile.", draw: ["point", 0.5, 0.35, 9], src: ["nd", "parks"] },
  { name: "Moose", shape: "pellets", size: "About 1 in long", look: "Oval, rounded at both ends, much bigger than deer. Looser in summer.", draw: ["oval", 1, 0.62, 7], src: ["fs", "nd"] },
  { name: "Snowshoe hare", shape: "pellets", size: "Pea-sized", look: "Round balls of pressed plant fiber, often in clusters.", draw: ["oval", 0.33, 0.33, 8], src: ["ne"] },
  { name: "Porcupine", shape: "pellets", size: "Up to 1 in long, just over ¼ in wide", look: "Light brown and curved like a cashew. Heaped at a den entrance.", draw: ["curve", 0.9, 0.28, 6], src: ["nd", "parks"] },
  { name: "Coyote", shape: "rope", size: "Up to 5 in long", look: "One cord with pointed ends, often with hair in it. Left on rocks and trail crossings.", draw: ["rope", 5, 0.9, 1], src: ["nd", "fs", "winter"] },
  { name: "Red fox", shape: "rope", size: "2 to 3 in long", look: "Like a small coyote's: pointed ends, fur and bone. Often up on a rock.", draw: ["rope", 2.5, 0.5, 1], src: ["fs", "parks"] },
  { name: "Bobcat", shape: "rope", size: "3 to 5 in long, ½ to 1 in wide", look: "A tube in clear segments.", draw: ["segment", 4, 0.75, 1], src: ["fs"] },
  { name: "Fisher", shape: "rope", size: "About 3½ in long, ½ in wide", look: "Black or brown, folded over on itself, thin at both ends. Porcupine quills in it are the best clue.", draw: ["fold", 3.5, 0.5, 1], src: ["amherst"] },
  { name: "Raccoon", shape: "rope", size: "2 to 3 in long", look: "Grainy, in segments. Many in one spot, used again and again.", draw: ["segment", 2.5, 0.6, 2], src: ["coon"] },
  { name: "River otter", shape: "pile", size: "3 to 6 in long, about 1 in wide", look: "Full of fish scales and bones, near water. Often falls apart.", draw: ["loose", 4, 1, 1], src: ["otter", "trap"] },
  { name: "Black bear", shape: "rope", size: "5 to 12 in long, 1½ to 2½ in wide", look: "Very big tube of grass, roots or fruit.", draw: ["rope", 8, 2, 1], src: ["fs", "bear"] },
  { name: "Black bear, berry season", shape: "pile", size: "A wide, loose pile", look: "Berries and seeds you can still make out.", draw: ["loose", 6, 3, 1], src: ["bear", "fs"] },
  { name: "Wild turkey", shape: "bird", size: "About ⅜ in wide", look: "White on one end. A male's is J-shaped, a female's is a spiral blob.", draw: ["jay", 1.6, 0.375, 1], src: ["fs", "parks"] }
];

/** @type {{ name: string, look: string, where: string, tint: [string, string, string], src: string[] }[]} */
var ROCKS = [
  { name: "Anorthosite", look: "Mostly one mineral, feldspar. Look for blue-gray crystals 2 to 8 inches long that flash in the light, in a finer background.", where: "Under almost all of the High Peaks", tint: ["#8d939b", "#5d6c80", "#b9bcc0"], src: ["g88", "usgs", "g02"] },
  { name: "Whiteface-type anorthosite", look: "Fewer big crystals, more dark minerals, often streaky, sometimes with red garnet.", where: "Named for Whiteface; part of the same Marcy mass", tint: ["#a9abad", "#4b4e50", "#8b3a34"], src: ["g02", "g02b"] },
  { name: "Garnet rims", look: "Thin red to brown rings around dark grains inside the anorthosite, called necklaces.", where: "Found throughout Adirondack anorthosite", tint: ["#9a9ea3", "#8e2f2b", "#2f3133"], src: ["g02b"] },
  { name: "Metagabbro", look: "Dark gray and fine-grained, sometimes rich in garnet.", where: "Described in the northeastern Adirondacks", tint: ["#3e4144", "#5a5e60", "#7a3a35"], src: ["g88"] },
  { name: "Charnockite", look: "Drab olive green when freshly broken, with a maple-sugar brown skin where it has weathered.", where: "Described in the southern Adirondacks", tint: ["#6d7152", "#8a6a45", "#50543c"], src: ["g02s"] }
];
