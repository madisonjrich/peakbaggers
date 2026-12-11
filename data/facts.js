// "Did you know?" facts on the Crew page. Public reference data only.
// Rule: every fact here was read on its source page (Dec 2026). Add a fact only with a source you have read.
// Owner, Dec 10 2026: fun facts, not rules; any Adirondack topic, not only the High Peaks.
var SRC = {
  wiki: "https://en.wikipedia.org/wiki/Adirondack_High_Peaks",
  club: "https://en.wikipedia.org/wiki/Adirondack_Forty-Sixers",
  winterPdf: "https://adk46er.org/wp-content/uploads/2021/11/winter_hiking.pdf",
  visit: "https://visitadirondacks.com/recreation/hiking-old-2026/high-peaks",
  esther: "https://en.wikipedia.org/wiki/Esther_Mountain",
  couch: "https://en.wikipedia.org/wiki/Couchsachraga_Peak",
  nipple: "https://en.wikipedia.org/wiki/Nippletop",
  marcy: "https://en.wikipedia.org/wiki/Mount_Marcy",
  marshall: "https://en.wikipedia.org/wiki/Mount_Marshall_(New_York)",
  skylight: "https://en.wikipedia.org/wiki/Mount_Skylight",
  whiteface: "https://en.wikipedia.org/wiki/Whiteface_Mountain",
  placid: "https://en.wikipedia.org/wiki/Lake_Placid,_New_York",
  miracle: "https://en.wikipedia.org/wiki/Miracle_on_Ice",
  chair: "https://en.wikipedia.org/wiki/Adirondack_chair",
  murray: "https://en.wikipedia.org/wiki/William_Henry_Harrison_Murray",
  park: "https://en.wikipedia.org/wiki/Adirondack_Park",
  champ: "https://en.wikipedia.org/wiki/Champ_(folklore)"
};

/** @type {{ text: string, src: string }[]} */
var FACTS = [
  // High Peaks
  { text: "Esther Mountain is named for Esther McComb, who climbed it in 1839 at age 15. She was trying to climb Whiteface at the time.", src: SRC.esther },
  { text: "Couchsachraga comes from a native name for the area that translates to \"dismal wilderness\". It's also only 3,820 ft tall.", src: SRC.couch },
  { text: "Blake, Cliff, Nye and Couchsachraga turned out to be under 4,000 ft. They stayed on the list anyway.", src: SRC.wiki },
  { text: "Ebenezer Emmons, first recorded up Nippletop (1837), named it Dial. Locals kept calling it Nippletop for the shape of its summit, so \"Dial\" got moved to the peak next door.", src: SRC.nipple },
  { text: "\"Tahawus\", the cloud-splitter name for Marcy, was proposed by a poet in 1837. Nobody has found it used before him.", src: SRC.marcy },
  { text: "Mount Marshall has also been Mount Clinton and Herbert Peak. Herbert was dropped because guide Herb Clark was still alive, and the living can't get an official peak.", src: SRC.marshall },
  { text: "Skylight is named for a rock formation on top that looks like a window. Hikers used to carry a rock up to add to its cairn (now discouraged).", src: SRC.skylight },
  { text: "Bob Marshall once climbed 14 peaks in one day. He did Big Slide before breakfast, then the Wolfjaws, Armstrong, Gothics, Saddleback, Basin, Haystack, Marcy, Skylight, Iroquois, Algonquin, Wright and Mount Jo, and was back at the Loj for dinner.", src: SRC.visit },
  { text: "The first three 46ers finished on Mount Emmons on June 10, 1925, back when many of the peaks had no trails at all.", src: SRC.club },
  { text: "Grace Hudowalski was the 9th 46er and the first woman (1937). She was club historian for over 60 years and wrote personal letters to people working on their 46. East Dix is now Grace Peak.", src: SRC.club },
  { text: "Twenty of the 46 have no official trail to the top, so you follow herd paths instead.", src: SRC.wiki },
  { text: "Spruce traps are caused by snow drifting over air pockets in the branches. They make weak spots that can give way under you, snowshoes and all.", src: SRC.winterPdf },
  { text: "Yellow-Yellow was a 125-lb bear who figured out how to open bear canisters. She worked the Marcy Dam to Lake Colden corridor.", src: SRC.visit },
  { text: "Teddy Roosevelt was hiking Marcy in 1901 when word reached him at Lake Tear of the Clouds that McKinley was gravely ill. He learned he was president at the North Creek train station.", src: SRC.visit },
  { text: "Lake Tear of the Clouds, below Marcy, is the source of the Hudson River.", src: SRC.visit },
  { text: "Mount Jo is named for Josephine Schofield, Henry Van Hoevenberg's fiancée. She died within a year of their engagement in 1877.", src: SRC.visit },
  // Whiteface and Lake Placid
  { text: "You can reach the top of Whiteface without hiking: drive 5 miles up the highway, walk a 426-ft tunnel into the mountain, and take an elevator to the summit.", src: SRC.whiteface },
  { text: "Whiteface hosted all six alpine ski events at the 1980 Winter Olympics.", src: SRC.whiteface },
  { text: "Lake Placid is one of only four places to host the Winter Olympics twice (1932 and 1980).", src: SRC.placid },
  { text: "The Miracle on Ice happened in Lake Placid on Feb 22, 1980, when the USA beat the Soviet Union 4 to 3. The gold medal wasn't won until two days later, against Finland.", src: SRC.miracle },
  { text: "Melvil Dewey, of the Dewey Decimal System, designed the Lake Placid Club in 1895. Keeping it open in winter 1905 helped start winter sports there.", src: SRC.placid },
  // The rest of the Adirondacks
  { text: "The Adirondack chair was invented around 1900 to 1903 by Thomas Lee in Westport, NY. His friend Harry Bunnell is the one who patented it.", src: SRC.chair },
  { text: "An 1869 book by \"Adirondack\" Murray went through eight printings in a year. The crowds it sent north on packed weekend trains were called \"Murray's Fools\".", src: SRC.murray },
  { text: "At 6.1 million acres, the Adirondack Park is the largest park in the lower 48. About half of it is private land, with 105 towns and villages inside.", src: SRC.park },
  { text: "Elk were brought into the Adirondacks in the early 1900s. Poachers wiped them out.", src: SRC.park },
  { text: "Champ is Lake Champlain's lake monster. The famous 1977 photo of a long neck was taken in a bay only about 14 ft deep, and the negative was thrown out.", src: SRC.champ }
];
