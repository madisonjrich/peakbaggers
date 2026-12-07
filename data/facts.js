// "Did you know?" facts. Public reference data only.
// Rule: every fact here was read on its source page (Dec 2026). Add a fact only with a source you have read.
var SRC = {
  wiki: "https://en.wikipedia.org/wiki/Adirondack_High_Peaks",
  faq: "https://adk46er.org/faqs/",
  winter: "https://adk46er.org/winter-46ers/",
  winterPdf: "https://adk46er.org/wp-content/uploads/2021/11/winter_hiking.pdf",
  visit: "https://visitadirondacks.com/recreation/hiking-old-2026/high-peaks",
  adknet: "https://www.adirondack.net/hiking/high-peaks/",
  stewarts: "https://www.stewartsshops.com/ice-cream/flavors/"
};

var FACTS = [
  { text: "The list was put together by Bob Marshall, George Marshall and Herbert Clark, with input from Russell Carson.", src: SRC.wiki },
  { text: "The Marshall brothers and Herb Clark climbed every peak on their list between 1918 and 1925.", src: SRC.wiki },
  { text: "The rule was 4,000 ft or higher. Later surveys put Blake, Cliff, Nye and Couchsachraga under 4,000. They stayed on the list.", src: SRC.wiki },
  { text: "Twenty of the 46 have no official trail to the top. You follow herd paths.", src: SRC.wiki },
  { text: "Winter 46 means every peak between December 21 and March 21, inclusive. Fixed dates, not the solstice.", src: SRC.faq },
  { text: "Winter climbs also count toward your regular 46.", src: SRC.faq },
  { text: "Finish the winter round and you don't get a new number. A W goes after the one you have.", src: SRC.winter },
  { text: "Winter finishers can wear the Winter 46-R rocker patch.", src: SRC.winter },
  { text: "Snowshoes or skis are required by regulation once there is 8 inches of snow on the trail.", src: SRC.winterPdf },
  { text: "Spruce traps: snow drifts over air pockets in the branches, then gives way under you, snowshoes and all.", src: SRC.winterPdf },
  { text: "Bear canisters are required for overnights in the Eastern High Peaks from April 1 to November 30.", src: SRC.visit },
  { text: "No camping above 4,000 ft.", src: SRC.visit },
  { text: "Day groups in the High Peaks are capped at 15 people.", src: SRC.visit },
  { text: "Bob Marshall's 14-in-1 day: Big Slide before breakfast, then the Wolfjaws, Armstrong, Gothics, Saddleback, Basin, Haystack, Marcy, Skylight, Iroquois, Algonquin, Wright and Mount Jo. Back to the Loj for dinner.", src: SRC.visit },
  { text: "Phelps Mountain is named for Orson \"Old Mountain\" Phelps, a famous guide known as the Sage of the High Peaks.", src: SRC.visit },
  { text: "Teddy Roosevelt was hiking Marcy in 1901 when word reached him at Lake Tear of the Clouds that McKinley was gravely ill. He learned he was president at the North Creek train station.", src: SRC.visit },
  { text: "Lake Tear of the Clouds, below Marcy, is the source of the Hudson River.", src: SRC.visit },
  { text: "Yellow-Yellow was a 125-lb bear who figured out how to open bear canisters. She worked the Marcy Dam to Lake Colden corridor.", src: SRC.visit },
  { text: "Mount Jo is named for Josephine Schofield, Henry Van Hoevenberg's fiancée. She died within a year of their engagement in 1877.", src: SRC.visit },
  { text: "Bob Marshall later co-founded The Wilderness Society. Mount Marshall is named for him.", src: SRC.visit },
  { text: "The difficulty scores in this app (1 to 7) come from adirondack.net, which calls them estimates.", src: SRC.adknet },
  { text: "Stewart's sells its hard ice cream as cones, pints and half gallons. Not every flavor comes in every size.", src: SRC.stewarts }
];
