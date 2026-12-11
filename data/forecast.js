// MOUNTAIN FORECAST: the page name (slug) of each high peak that has its own page on mountain-forecast.com.
// Only slugs seen in mountain-forecast.com's own page addresses (web search results, Dec 10 2026) are listed:
// the site names pages unevenly ("Cascade", "Table-Top-Mountain-New-York"), so the rest can't be guessed.
// The site couldn't be opened from Claude's cloud machine to check the others. Add more as the crew finds them.
// A plan links each of its peaks found here, else the nearest peak that is, plus the site's Adirondack list.
/** @type {Record<string, string>} */
var FORECAST_SLUGS = {
  marcy: "Mount-Marcy", algonquin: "Algonquin-Peak", skylight: "Mount-Skylight", whiteface: "Whiteface-Mountain",
  basin: "Basin-Mountain-New-York", gothics: "Gothics", colden: "Colden", wright: "Wright-Peak",
  saddleback: "Saddleback-Mountain-Keene-New-York", panther: "Panther-Peak-New-York", tabletop: "Table-Top-Mountain-New-York",
  seward: "Seward-Mountain-New-York", "big-slide": "Big-Slide-Mountain-New-York", street: "Street-Mountain-New-York",
  cascade: "Cascade", nye: "Nye-Mountain",
  // Added Dec 11 2026 (owner: "Mountain forecast has a website for each peak"), each seen as a page address in web
  // search results that day. Upper Wolfjaw, Sawteeth, Dial and Donaldson weren't found that way, so they still fall back.
  haystack: "Haystack", giant: "Giant-Mountain", dix: "Dix-Mountain", gray: "Gray-Peak-New-York", redfield: "Mount-Redfield",
  nippletop: "Nippletop", "rocky-peak": "Rocky-Peak-Ridge", porter: "Porter-Mountain", iroquois: "Iroquois-Peak",
  "lower-wolfjaw": "Lower-Wolfjaw-Mountain", macomb: "Macomb-Mountain", hough: "Hough-Peak", blake: "Blake-Peak",
  colvin: "Mount-Colvin", armstrong: "Armstrong-Mountain-Keene-Valley-New-York", couchsachraga: "Couchsachraga-Peak",
  seymour: "Seymour-Mountain-Franklin-County-New-York", carson: "South-Dix", grace: "East-Dix", santanoni: "Santanoni-Peak",
  allen: "Allen-Mountain-New-York", phelps: "Phelps-Mountain-New-York", esther: "Esther-Mountain",
  emmons: "Mount-Emmons-New-York", cliff: "Cliff-Mountain-New-York", marshall: "Mount-Marshall-New-York"
};
var FORECAST_BASE = "https://www.mountain-forecast.com/peaks/";
var FORECAST_ALL = "https://www.mountain-forecast.com/subranges/adirondacks/locations";
