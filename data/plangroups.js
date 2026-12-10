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
// Trailheads as the guides write them; St Huberts and AMR (the Ausable Club lot) are the same place, so one name.
var GROUP_MILES = {
  "cascade-and-porter": [5.6, 2200, "AR", "Cascade, Route 73"], "big-slide": [8.6, 2800, "AR", "The Garden, via the Brothers"],
  "street-and-nye": [8.4, 2725, "AR", "Adirondack Loj"], "whiteface-and-esther": [9.5, 0, "TT", "ASRC"],
  "giant-and-rocky-peak-ridge": [10.4, 0, "TT", "Roaring Brook Falls"], "wright-algonquin-iroquois": [10.2, 0, "TT", "Adirondack Loj"],
  "colden": [10.6, 2950, "AR", "Adirondack Loj"], "tabletop-and-phelps": [12.3, 0, "TT", "Adirondack Loj"],
  "nippletop-and-dial": [13, 4300, "AR", "AMR (St Huberts)"], "colvin-and-blake": [13.2, 3800, "AR", "AMR (St Huberts)"],
  "marshall": [11.2, 3200, "AR", "Adirondack Loj or Upper Works"], "marcy-skylight-gray": [18, 0, "TT", "Adirondack Loj or Upper Works"],
  "panther-couchsachraga-santanoni": [15.8, 4600, "AR", "Tahawus Rd, before Upper Works"], "cliff-and-redfield": [17.6, 4500, "AR", "Upper Works"],
  "lower-great-range": [17, 0, "TT", "AMR (St Huberts)"], "seward-donaldson-emmons": [18, 5400, "AR", "Coreys Rd, via Calkins Brook"],
  "seymour": [14, 4000, "AR", "Coreys Rd"], "dix-hough-south-dix-grace-macomb": [15, 5800, "AR", "Elk Lake Rd"],
  "allen": [18.2, 3400, "AR", "Upper Works"], "haystack-basin-and-saddleback": [18.7, 0, "TT", "The Garden"],
  "marcy": [14.8, 3166, "AR", "Adirondack Loj"], "skylight-gray": [17.8, 4200, "AR", "Adirondack Loj or Upper Works"]
};

// Extra groups from the guides (not in the crew's sheet).
var EXTRA_GROUPS = [
  { id: "x-sawteeth-gothics-armstrong", name: "Sawteeth, Gothics and Armstrong", peaks: ["sawteeth", "gothics", "armstrong"], trailhead: "AMR (St Huberts)" }, // TT split
  { id: "x-wolfjaws", name: "Upper and Lower Wolfjaw", peaks: ["upper-wolfjaw", "lower-wolfjaw"], miles: 11.6, gain: 3200, src: "AR", trailhead: "AMR (St Huberts)" },             // TT split
  { id: "x-dix-range-no-dix", name: "Macomb, Carson, Grace and Hough", peaks: ["macomb", "carson", "grace", "hough"], trailhead: "Elk Lake Rd" }, // TT split
  { id: "x-dix", name: "Dix", peaks: ["dix"], trailhead: "Elk Lake Rd" },                                                                  // TT split ("come back for Dix")
  { id: "x-seward-range-all", name: "Seward Range with Seymour", peaks: ["seward", "donaldson", "emmons", "seymour"], miles: 21, src: "TT", trailhead: "Coreys Rd" }, // TT "over 21 miles"
];

// Crew groups left out of the planner (owner, Dec 10 2026): Seward, Donaldson and Emmons (use the Seward
// Range with Seymour, or Seymour alone).
var PLAN_SKIP = ["seward-donaldson-emmons"];

var PLAN_GROUPS = GROUPS.filter(function (g) { return PLAN_SKIP.indexOf(g.id) < 0; }).map(function (g) {
  var m = GROUP_MILES[g.id];
  return m ? { id: g.id, name: g.name, peaks: g.peaks, miles: m[0], gain: m[1], src: m[2], trailhead: m[3] } : g;
}).concat(EXTRA_GROUPS);

// Trailheads on the map (owner, Dec 10 2026: every trailhead in the planner, visible zoomed out). Locations are
// NY DEC parking lots (data/trails.js, same source). name = the planner's trailhead name, dec = the DEC lot name.
// Adirondack Loj, The Garden, Coreys Rd and Tahawus Rd (Santanoni): points the owner gave (Dec 10 2026); the owner
// checks them on the map. Loj and Garden are within about 75 m of DEC trail starts; the Santanoni point
// is 1.3 km from the nearest DEC trail line (owner: fine, will check). Coreys Rd moved Dec 10 to the owner's
// Seward Trailhead point (at the DEC lot and the Blueberry trail start).
var TRAILHEAD_POINTS = [
  { name: "Cascade, Route 73", dec: "Cascade Mountain Parking", lat: 44.21968, lon: -73.88588 },
  { name: "ASRC", dec: "Asrc Trail Parking", lat: 44.3944, lon: -73.85769 },
  { name: "AMR (St Huberts)", dec: "Amr Parking Lot", lat: 44.14975, lon: -73.768 },
  { name: "Roaring Brook Falls", dec: "Roaring Brook Falls Parking Lot", lat: 44.15045, lon: -73.76759 },
  { name: "Upper Works", dec: "Upper Works Trail Parking", lat: 44.08917, lon: -74.0564 },
  { name: "Elk Lake Rd", dec: "Elk Lake Parking Lot", lat: 44.01971, lon: -73.82668 },
  { name: "Adirondack Loj", dec: "", lat: 44.18305, lon: -73.96447 },
  { name: "The Garden", dec: "", lat: 44.18911, lon: -73.81585 },
  { name: "Coreys Rd", dec: "", lat: 44.1917547, lon: -74.2638391 }, // owner's Seward Trailhead point, Dec 10 2026
  { name: "Tahawus Rd", dec: "", lat: 44.06907, lon: -74.06149 }
];
// The planner groups that start at a trailhead ("Adirondack Loj or Upper Works" counts for both).
function groupsAt(name) { return PLAN_GROUPS.filter(function (g) { return (g.trailhead || "").split(" or ").some(function (t) { return t.split(",")[0] === name.split(",")[0] || t === name; }); }); }
