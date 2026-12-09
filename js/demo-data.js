// DEMO DATA: made-up hikers and trips, used when js/config.js has no API_URL (and by the tests).
// Nothing here is real. Real crew data lives only in the private Google Sheet.
var DEMO_DATA = (function () {
  // pic: placeholder stock photos (CC0, see img/crew-demo/CREDITS.md), demo only.
  var people = [
    { id: "d-ash", pic: "img/crew-demo/hiker-dolomites.jpg", name: "Ash", trail: "Switchback", color: "#B3362B", team: "couple", hiker: "Y" },
    { id: "d-birch", pic: "img/crew-demo/hiker-steel-bridge.jpg", name: "Birch", trail: "", color: "#2E5A87", team: "couple", hiker: "Y" },
    { id: "d-cedar", pic: "img/crew-demo/hiker-red-pack.jpg", name: "Cedar", trail: "Nine Lives", color: "#2F5D3A", hiker: "Y", finish: "allen" },
    { id: "d-fern", pic: "img/crew-demo/hiker-forest-backpack.jpg", name: "Fern", trail: "", color: "#8A6A4F", hiker: "Y" },
    { id: "d-hemlock", pic: "img/crew-demo/hiker-rocky-trail.jpg", name: "Hemlock", trail: "", color: "#6B4C8A", hiker: "Y" },
    { id: "d-sprout", pic: "img/crew-demo/hiker-teal-pack.jpg", name: "Sprout", trail: "Little Bean", color: "#D9932B", hiker: "Y", managed_by: "d-ash" }
  ];
  // [date, peaks, people, nickname (made-up puns, cheekier per owner Dec 9 2026), stayed, star label]
  var raw = [
    ["2011-05", ["wright"], ["d-ash"], "Mr. Wright, Right Now", "", ""],
    ["2014-09-06", ["dix", "macomb", "carson", "hough", "grace"], ["d-ash", "d-birch"], "Five Dix in One Weekend", "Slide Brook lean-to", "First trip together"],
    ["2015-12-28", ["tabletop"], ["d-ash", "d-birch"], "Bent Over the Tabletop", "Marcy Dam", ""],
    ["2016-08-13", ["basin", "saddleback", "gothics", "armstrong", "sawteeth"], ["d-ash", "d-birch"], "Straddling the Saddleback", "Johns Brook", ""],
    ["2016-09-24", ["esther", "whiteface"], ["d-ash", "d-birch"], "Hot and Bothered on Whiteface", "", ""],
    ["2018-01-27", ["blake", "colvin"], ["d-ash", "d-birch"], "Blake Me Over the Edge", "", "Coldest day on record"],
    ["2019-06-15", ["nippletop", "dial"], ["d-ash", "d-birch"], "Nipples Out on Dial", "", ""],
    ["2020-02-08", ["street", "nye"], ["d-ash", "d-birch"], "Streetwalkers", "", ""],
    ["2020-09-12", ["couchsachraga", "santanoni", "panther"], ["d-ash", "d-birch", "d-cedar"], "Couch Surfing on Santa's Lap", "", ""],
    ["2021-06-19", ["cliff", "gray"], ["d-ash", "d-birch"], "Fifty Shades of Gray", "", ""],
    ["2021-06-20", ["marshall", "redfield"], ["d-ash", "d-birch"], "Spread Eagle on Redfield", "", ""],
    ["2022-07-16", ["seward", "donaldson", "emmons"], ["d-ash", "d-birch"], "Seward Backside", "Blueberry lean-to", ""],
    ["2022-09-03", ["allen"], ["d-ash", "d-birch"], "Allen Night Long", "", ""],
    ["2023-05-27", ["phelps", "tabletop"], ["d-ash", "d-birch", "d-cedar"], "Phelping Each Other Out", "", ""],
    ["2024-02-10", ["cascade", "porter"], ["d-ash", "d-birch", "d-cedar"], "Porter Potty Mouth", "", ""],
    ["2025-02-15", ["algonquin", "iroquois"], ["d-ash", "d-birch"], "Iroquois Booty Call", "", ""],
    ["2025-06-28", ["seymour"], ["d-ash", "d-birch", "d-cedar", "d-fern", "d-hemlock"], "Seymour Butts", "Ward Brook", ""],
    ["2025-09-20", ["dix", "macomb", "carson", "hough", "grace"], ["d-ash", "d-cedar", "d-fern"], "Return of the Dix", "", ""],
    ["2026-01-10", ["big-slide"], ["d-ash", "d-birch", "d-cedar", "d-fern", "d-hemlock"], "Big Slide Energy", "", ""],
    ["2026-07-11", ["marcy", "skylight", "gray"], ["d-ash", "d-birch", "d-cedar", "d-fern", "d-hemlock", "d-sprout"], "Mount Me, Marcy", "Feldspar lean-to", "Sprout's first peak", "d-sprout"]
  ];
  var all = PEAKS.map(function (p) { return p.id; }), trips = [], climbs = [], notes = [];
  raw.forEach(function (r, i) {
    var id = "demo-trip-" + i;
    trips.push({ id: id, start: r[0], end: "", title: r[3], stayed: r[4], key: r[5] ? "Y" : "", keyLabel: r[5], keyFor: r[5] ? r[6] || "" : "", created_by: r[2][0], deleted: "" });
    r[2].forEach(function (who) { r[1].forEach(function (pk) { climbs.push({ id: id + "-" + who + "-" + pk, trip: id, person: who, peak: pk, date: r[0], deleted: "" }); }); });
  });
  // Ash finishes the rest without dates (an old list).
  var ashDone = {}; climbs.forEach(function (c) { if (c.person === "d-ash") ashDone[c.peak] = 1; });
  var rest = all.filter(function (p) { return !ashDone[p]; });
  trips.push({ id: "demo-trip-old", start: "", title: "Old climbs, dates unknown", created_by: "d-ash", deleted: "" });
  rest.forEach(function (pk) { climbs.push({ id: "demo-old-" + pk, trip: "demo-trip-old", person: "d-ash", peak: pk, date: "", deleted: "" }); });
  notes.push({ id: "demo-note-1", trip: "demo-trip-19", person: "d-cedar", text: "Mad that Fern won the race up Skylight.", updated_at: "1" });
  notes.push({ id: "demo-note-2", trip: "demo-trip-5", person: "d-birch", text: "Frozen sandwich, best view.", updated_at: "1" });
  var ratings = [
    { id: "demo-r1", flavor: "f-mint-chip", person: "d-birch", score: "44", trip: "demo-trip-19", date: "2026-07-12", note: "Right mint to chip ratio.", updated_at: "1" },
    { id: "demo-r2", flavor: "f-mint-chip", person: "d-ash", score: "39", trip: "demo-trip-19", date: "2026-07-12", note: "", updated_at: "1" },
    { id: "demo-r3", flavor: "f-peanut-butter-pandemonium", person: "d-cedar", score: "41", trip: "demo-trip-18", date: "2026-01-10", note: "Candles in it.", updated_at: "1" },
    { id: "demo-r4", flavor: "f-campfire-smores", person: "d-ash", score: "", trip: "", date: "2026-02-15", note: "Turned to soup on the drive.", updated_at: "1" }
  ];
  // A planned trip (owner, Dec 9 2026) with a filled-in plan page. All made up.
  trips.push({ id: "demo-plan-1", start: "2027-07-30", end: "2027-08-01", title: "Redfield Me Softly", status: "plan", plan: "redfield,cliff,marcy,skylight,gray",
    going: "d-ash,d-cedar,d-fern", created_by: "d-ash", deleted: "" });
  var P = "demo-plan-1", n = 0, planItems = [];
  function pi(o) { planItems.push(Object.assign({ id: "demo-pi-" + (n++), trip: P, day: "", time: "", text: "", note: "", who: "", with: "", done: "", url: "", deleted: "" }, o)); }
  pi({ kind: "day", day: "2027-07-29", time: "7:30 PM", text: "Pack the car" });
  pi({ kind: "day", day: "2027-07-30", time: "5:30 AM", text: "Leave for Upper Works trailhead" });
  pi({ kind: "day", day: "2027-07-30", time: "12:00 PM", text: "Hike in to the Uphill lean-to, 7.1 mi" });
  pi({ kind: "day", day: "2027-07-31", time: "7:00 AM", text: "Marcy, Skylight, Gray, back to the lean-to" });
  pi({ kind: "day", day: "2027-08-01", time: "6:30 AM", text: "Redfield and Cliff, then out to the car" });
  pi({ kind: "meal", day: "2027-07-30", time: "lunch", text: "Pasta salad, hummus wraps", who: "d-cedar" });
  pi({ kind: "meal", day: "2027-07-30", time: "dinner", text: "Backpacker meals, everyone buys one" });
  pi({ kind: "meal", day: "2027-07-31", time: "dinner", text: "Rice and beans for everyone", who: "d-ash" });
  pi({ kind: "share", time: "food", text: "Liquid IV, 15 packs", who: "d-fern" });
  pi({ kind: "share", time: "food", text: "Goldfish and pretzels", who: "d-fern" });
  pi({ kind: "share", time: "gear", text: "Water filter", who: "d-ash" });
  pi({ kind: "share", time: "gear", text: "2 stoves and pots", who: "d-ash" });
  pi({ kind: "share", time: "gear", text: "Bear canisters (2)", who: "d-cedar" });
  pi({ kind: "lend", text: "20F sleeping bag", who: "d-ash", with: "d-fern" });
  pi({ kind: "lend", text: "Sleeping pad", who: "d-ash" });
  pi({ kind: "ride", who: "d-ash", with: "d-cedar,d-fern", day: "2027-07-30", time: "5:30 AM", text: "From Ash's" });
  pi({ kind: "stay", day: "2027-07-30", text: "Uphill lean-to", time: "First come, first served", done: "" });
  pi({ kind: "stay", day: "2027-07-31", text: "Uphill lean-to" });
  pi({ kind: "link", text: "High Peaks conditions report", url: "https://adk.org/high-peaks-conditions-report/" });
  return { me: "d-ash", people: people, trips: trips, climbs: climbs, notes: notes, ratings: ratings, flavors: [], planItems: planItems, asOf: "" };
})();
