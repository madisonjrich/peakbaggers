// Hike groups for Plan a trip: the crew's groups (data/groups.js) plus common splits and combos from two
// trail guides, each with round-trip miles where a guide gives them. Read Dec 10 2026:
//   TT = https://adktrailtalesandtails.com/46er-peak-summary-and-guide/ ("46 Ways To Get Home")
//   AR = https://www.adirondackregion.com/guides/high-peaks
// Each group's numbers come from ONE guide so miles, climb and trailhead describe the same route: AR where
// its table names that exact group (it also gives elevation gain), otherwise TT (miles only). Where AR's
// table gives no trailhead, TT's is used. Giant and Rocky Peak Ridge stays on TT: AR gives 13.4 mi, TT 10.4 mi
// from Roaring Brook Falls, and AR doesn't say from where. The guides disagree on several distances (routes
// differ): Seward-Donaldson-Emmons 15.9 TT / 18 AR (AR via Calkins Brook), Marshall ~14 / 11.2, Allen 20 / 18.2,
// Santanoni Range 17 / 15.8, Dix Range ~16 / 15, Colden 12 / 10.6, Cascade and Porter 6.2 / 5.6.
// "~" or "minimum" distances in TT are used as given. Only used by the planner: badges and the
// Log keep data/groups.js, so these extra groups don't add badges.
var GUIDE_SRC = { TT: "https://adktrailtalesandtails.com/46er-peak-summary-and-guide/", AR: "https://www.adirondackregion.com/guides/high-peaks" };

// The crew's groups: group id -> [round-trip miles, elevation gain ft (0 = not given), source, trailhead].
// Trailheads as the guide writes them (St Huberts and AMR = the Ausable Club lot).
var GROUP_MILES = {
  "cascade-and-porter": [5.6, 2200, "AR", "Route 73"], "big-slide": [8.6, 2800, "AR", "The Garden, via the Brothers"],
  "street-and-nye": [8.4, 2725, "AR", "Adirondack Loj"], "whiteface-and-esther": [9.5, 0, "TT", "ASRC"],
  "giant-and-rocky-peak-ridge": [10.4, 0, "TT", "Roaring Brook Falls"], "wright-algonquin-iroquois": [10.2, 0, "TT", "Adirondack Loj"],
  "colden": [10.6, 2950, "AR", "Adirondack Loj"], "tabletop-and-phelps": [12.3, 0, "TT", "Adirondack Loj"],
  "nippletop-and-dial": [13, 4300, "AR", "AMR"], "colvin-and-blake": [13.2, 3800, "AR", "AMR"],
  "marshall": [11.2, 3200, "AR", "Adirondack Loj or Upper Works"], "marcy-skylight-gray": [18, 0, "TT", "Adirondack Loj or Upper Works"],
  "panther-couchsachraga-santanoni": [15.8, 4600, "AR", "Tahawus Rd, before Upper Works"], "cliff-and-redfield": [17.6, 4500, "AR", "Upper Works"],
  "lower-great-range": [17, 0, "TT", "St Huberts"], "seward-donaldson-emmons": [18, 5400, "AR", "Coreys Rd, via Calkins Brook"],
  "seymour": [14, 4000, "AR", "Coreys Rd"], "dix-hough-south-dix-grace-macomb": [15, 5800, "AR", "Elk Lake Rd"],
  "allen": [18.2, 3400, "AR", "Upper Works"], "haystack-basin-and-saddleback": [18.7, 0, "TT", "The Garden"],
  "marcy": [14.8, 3166, "AR", "Adirondack Loj"], "skylight-gray": [17.8, 4200, "AR", "Adirondack Loj or Upper Works"]
};

// Extra groups from the guides (not in the crew's sheet).
var EXTRA_GROUPS = [
  { id: "x-algonquin-iroquois", name: "Algonquin and Iroquois", peaks: ["algonquin", "iroquois"], miles: 9.6, gain: 3300, src: "AR", trailhead: "Adirondack Loj" },            // AR combos table
  { id: "x-wright", name: "Wright", peaks: ["wright"], miles: 7, gain: 2400, src: "AR", trailhead: "Adirondack Loj" },                                     // AR table; TT: easy to come back for alone
  { id: "x-gothics-armstrong-wolfjaws", name: "Gothics, Armstrong and the Wolfjaws", peaks: ["gothics", "armstrong", "upper-wolfjaw", "lower-wolfjaw"] }, // AR
  { id: "x-sawteeth-gothics-armstrong", name: "Sawteeth, Gothics and Armstrong", peaks: ["sawteeth", "gothics", "armstrong"], trailhead: "St Huberts" }, // TT split
  { id: "x-wolfjaws", name: "Upper and Lower Wolfjaw", peaks: ["upper-wolfjaw", "lower-wolfjaw"], miles: 11.6, gain: 3200, src: "AR", trailhead: "AMR" },             // TT split
  { id: "x-dix-range-no-dix", name: "Macomb, Carson, Grace and Hough", peaks: ["macomb", "carson", "grace", "hough"], trailhead: "Elk Lake Rd" }, // TT split
  { id: "x-dix", name: "Dix", peaks: ["dix"], trailhead: "Elk Lake Rd" },                                                                  // TT split ("come back for Dix")
  { id: "x-seward-range-all", name: "Seward Range with Seymour", peaks: ["seward", "donaldson", "emmons", "seymour"], miles: 21, src: "TT", trailhead: "Coreys Rd" }, // TT "over 21 miles"
  { id: "x-rocky-peak", name: "Rocky Peak Ridge", peaks: ["rocky-peak"], trailhead: "Route 9" }                                        // TT alternate
];

var PLAN_GROUPS = GROUPS.map(function (g) {
  var m = GROUP_MILES[g.id];
  return m ? { id: g.id, name: g.name, peaks: g.peaks, miles: m[0], gain: m[1], src: m[2], trailhead: m[3] } : g;
}).concat(EXTRA_GROUPS);
