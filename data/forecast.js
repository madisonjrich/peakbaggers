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
  cascade: "Cascade", nye: "Nye-Mountain"
};
var FORECAST_BASE = "https://www.mountain-forecast.com/peaks/";
var FORECAST_ALL = "https://www.mountain-forecast.com/subranges/adirondacks/locations";
