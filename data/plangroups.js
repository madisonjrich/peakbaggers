// Hike groups for Plan a trip: the crew's 19 groups (data/groups.js), each with the round-trip miles, elevation
// gain and trailhead of the route the owner picked for it (owner, Dec 11 2026). Miles and gain are the AllTrails
// listing figures the owner copied into the trail-groupings review sheet; Claude measured each downloaded track
// to check them (track length within about 4% of the listing on every route). Exceptions:
//   street-and-nye: the sheet reads ".7 mi" (a typo); 8.6 is Claude's measurement of the track.
//   marshall: listing gain 2,864 ft; the track's own elevations add up to about 4,050 ft (flagged to the owner).
// Earlier (Dec 10) the numbers came from two trail guides; their links stay here for reference:
var GUIDE_SRC = { TT: "https://adktrailtalesandtails.com/46er-peak-summary-and-guide/", AR: "https://www.adirondackregion.com/guides/high-peaks" };

// group id -> [round-trip miles, elevation gain ft, source ("AT" = the owner's AllTrails route), trailhead].
// Trailhead names match TRAILHEAD_POINTS below; St Huberts and AMR (the Ausable Club lot) are the same place.
/** @type {Record<string, [number, number, string, string]>} */
var GROUP_MILES = {
  "wright-algonquin-iroquois": [10.6, 4399, "AT", "Adirondack Loj"], "cliff-and-redfield": [18.6, 4051, "AT", "Upper Works"],
  "colden": [13.2, 3087, "AT", "Adirondack Loj"], "marcy-skylight-gray": [18.3, 5003, "AT", "Adirondack Loj"],
  "tabletop-and-phelps": [12.6, 3763, "AT", "Adirondack Loj"], "haystack-basin-and-saddleback": [17.1, 5055, "AT", "The Garden"],
  "lower-great-range": [15.6, 5564, "AT", "AMR (St Huberts)"], "cascade-and-porter": [5.8, 2329, "AT", "Cascade, Route 73"],
  "giant-and-rocky-peak-ridge": [9.6, 4852, "AT", "Roaring Brook Falls"], "big-slide": [7.6, 3120, "AT", "The Garden, via the Brothers"],
  "dix-hough-south-dix-grace-macomb": [15, 5144, "AT", "Elk Lake Rd"], "whiteface-and-esther": [9.6, 3664, "AT", "ASRC"],
  "colvin-and-blake": [14.2, 4087, "AT", "AMR (St Huberts)"], "nippletop-and-dial": [13.4, 4160, "AT", "AMR (St Huberts)"],
  "street-and-nye": [8.6, 2729, "AT", "Adirondack Loj"], "panther-couchsachraga-santanoni": [15.5, 4583, "AT", "Tahawus Rd, before Upper Works"],
  "marshall": [14, 2864, "AT", "Upper Works"], "seward-range": [21.9, 6499, "AT", "Coreys Rd"],
  "allen": [18.2, 3458, "AT", "Upper Works"]
};

// The planner uses exactly the crew's 19 groups (owner, Dec 11 2026: "These are the trails and groups I want to
// use"). The guides' extra splits (Wolfjaws, Sawteeth-Gothics-Armstrong, Dix alone ...) were dropped.
/** @type {Group[]} */
var PLAN_GROUPS = GROUPS.map(function (g) {
  var m = GROUP_MILES[g.id];
  return m ? { id: g.id, name: g.name, peaks: g.peaks, miles: m[0], gain: m[1], src: m[2], trailhead: m[3] } : g;
});

// Trailheads on the map (owner, Dec 10 2026: every trailhead in the planner, visible zoomed out). Locations are
// NY DEC parking lots (data/trails.js, same source). name = the planner's trailhead name, dec = the DEC lot name.
// Adirondack Loj, The Garden, Coreys Rd and Tahawus Rd (Santanoni): points the owner gave (Dec 10 2026); the owner
// checks them on the map. Loj and Garden are within about 75 m of DEC trail starts; the Santanoni point
// is 1.3 km from the nearest DEC trail line (owner: fine, will check). Coreys Rd moved Dec 10 to the owner's
// Seward Trailhead point (at the DEC lot and the Blueberry trail start).
/** @type {TrailheadPoint[]} */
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
/** @param {string} name @returns {Group[]} */
function groupsAt(name) { return PLAN_GROUPS.filter(function (g) { return (g.trailhead || "").split(" or ").some(function (t) { return t.split(",")[0] === name.split(",")[0] || t === name; }); }); }
