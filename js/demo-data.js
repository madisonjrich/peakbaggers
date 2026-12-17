// @ts-check
// DEMO DATA: made-up hikers and trips, used when js/config.js has no API_URL (and by the tests).
// Nothing here is real. Real crew data lives only in the private Google Sheet.
var DEMO_DATA = (function () {
  // pic: placeholder stock photos (CC0, see img/crew-demo/CREDITS.md), demo only.
  var people = [
    { id: "d-ash", pic: "img/crew-demo/hiker-dolomites.jpg", name: "Ash", trail: "Switchback", color: "#B3362B", team: "couple", hiker: "Y" },
    { id: "d-birch", pic: "img/crew-demo/hiker-steel-bridge.jpg", name: "Birch", trail: "", color: "#2E5A87", team: "couple", hiker: "Y", tips: "Y" },
    { id: "d-cedar", pic: "img/crew-demo/hiker-red-pack.jpg", name: "Cedar", trail: "Nine Lives", color: "#2F5D3A", hiker: "Y", finish: "allen", tips: "B" },
    { id: "d-fern", pic: "img/crew-demo/hiker-forest-backpack.jpg", name: "Fern", trail: "", color: "#8A6A4F", hiker: "Y" },
    { id: "d-hemlock", pic: "img/crew-demo/hiker-rocky-trail.jpg", name: "Hemlock", trail: "", color: "#6B4C8A", hiker: "Y" },
    { id: "d-sprout", pic: "img/crew-demo/hiker-teal-pack.jpg", name: "Sprout", trail: "Little Bean", color: "#D9932B", hiker: "Y", managed_by: "d-ash" }
  ];
  // [date, peaks, people, nickname (made-up puns, owner Dec 9 2026; the cheekier set was undone Dec 10), stayed, star label]
  /** @type {[string, string[], string[], string, string, string, string?][]} */
  var raw = [
    ["2011-05", ["wright"], ["d-ash"], "Mr. Wright Now", "", ""],
    ["2014-09-06", ["dix", "macomb", "carson", "hough", "grace"], ["d-ash", "d-birch"], "Five Dix in One Weekend", "Slide Brook lean-to", "First trip together"],
    ["2015-12-28", ["tabletop"], ["d-ash", "d-birch"], "Dancing on the Tabletop", "Marcy Dam", ""],
    ["2016-08-13", ["basin", "saddleback", "gothics", "armstrong", "sawteeth"], ["d-ash", "d-birch"], "Saddle Up and Show Some Teeth", "Johns Brook", ""],
    ["2016-09-24", ["esther", "whiteface"], ["d-ash", "d-birch"], "Whiteface, Red Face", "", ""],
    ["2018-01-27", ["blake", "colvin"], ["d-ash", "d-birch"], "Blake It Till You Make It", "", "Coldest day on record"],
    ["2019-06-15", ["nippletop", "dial"], ["d-ash", "d-birch"], "Nipple Dialing", "", ""],
    ["2020-02-08", ["street", "nye"], ["d-ash", "d-birch"], "Nye on Easy Street", "", ""],
    ["2020-09-12", ["couchsachraga", "santanoni", "panther"], ["d-ash", "d-birch", "d-cedar"], "Couch Potato Panthers", "", ""],
    ["2021-06-19", ["cliff", "gray"], ["d-ash", "d-birch"], "Fifty Shades of Gray", "", ""],
    ["2021-06-20", ["marshall", "redfield"], ["d-ash", "d-birch"], "Marshall Law", "", ""],
    ["2022-07-16", ["seward", "donaldson", "emmons"], ["d-ash", "d-birch"], "Seward Backup", "Blueberry lean-to", ""],
    ["2022-09-03", ["allen"], ["d-ash", "d-birch"], "Allen-tirely Too Long", "", ""],
    ["2023-05-27", ["phelps", "tabletop"], ["d-ash", "d-birch", "d-cedar"], "Phelps, I Need Somebody", "", ""],
    ["2024-02-10", ["cascade", "porter"], ["d-ash", "d-birch", "d-cedar"], "Porter Potty Break", "", ""],
    ["2025-02-15", ["algonquin", "iroquois"], ["d-ash", "d-birch"], "Algon-quitting Time", "", ""],
    ["2025-06-28", ["seymour"], ["d-ash", "d-birch", "d-cedar", "d-fern", "d-hemlock"], "Seymour Butts", "Ward Brook", ""],
    ["2025-09-20", ["dix", "macomb", "carson", "hough", "grace"], ["d-ash", "d-cedar", "d-fern"], "Return of the Dix", "", ""],
    ["2026-01-10", ["big-slide"], ["d-ash", "d-birch", "d-cedar", "d-fern", "d-hemlock"], "Big Slide Energy", "", ""],
    ["2026-07-11", ["marcy", "skylight", "gray"], ["d-ash", "d-birch", "d-cedar", "d-fern", "d-hemlock", "d-sprout"], "Marcy Me", "Feldspar lean-to", "Sprout's first peak", "d-sprout"]
  ];
  var all = PEAKS.map(function (p) { return p.id; });
  /** @type {Trip[]} */ var trips = [];
  /** @type {Climb[]} */ var climbs = [];
  /** @type {Note[]} */ var notes = [];
  raw.forEach(function (r, i) {
    var id = "demo-trip-" + i;
    trips.push({ id: id, start: r[0], end: "", title: r[3], stayed: r[4], key: r[5] ? "Y" : "", keyLabel: r[5], keyFor: r[5] ? r[6] || "" : "", created_by: r[2][0], deleted: "" });
    r[2].forEach(function (who) { r[1].forEach(function (pk) { climbs.push({ id: id + "-" + who + "-" + pk, trip: id, person: who, peak: pk, date: r[0], deleted: "" }); }); });
  });
  // A three-day trip (owner, Dec 14 2026): hike in, the peaks on day 2, hike out. Two nights, hiking order saved.
  var t19 = trips[19];
  t19.start = "2026-07-10"; t19.end = "2026-07-12"; t19.stayed = "Feldspar campsite\nFeldspar lean-to"; t19.order = "marcy,skylight,gray";
  // Ash finishes the rest without dates (an old list).
  /** @type {Record<string, number>} */ var ashDone = {}; climbs.forEach(function (c) { if (c.person === "d-ash") ashDone[c.peak] = 1; });
  var rest = all.filter(function (p) { return !ashDone[p]; });
  trips.push({ id: "demo-trip-old", start: "", title: "Old climbs, dates unknown", created_by: "d-ash", deleted: "" });
  rest.forEach(function (pk) { climbs.push({ id: "demo-old-" + pk, trip: "demo-trip-old", person: "d-ash", peak: pk, date: "", deleted: "" }); });
  notes.push({ id: "demo-note-1", trip: "demo-trip-19", person: "d-cedar", text: "Mad that Fern won the race up Skylight.", snack: "Cheddar and crackers", gear: "Microspikes", lessons: "Start before 6", leave: "The extra fleece", updated_at: "1" });
  notes.push({ id: "demo-note-2", trip: "demo-trip-5", person: "d-birch", text: "Frozen sandwich, best view.", updated_at: "1" });
  var ratings = [
    { id: "demo-r1", flavor: "f-mint-chip", person: "d-birch", score: "44", trip: "demo-trip-19", date: "2026-07-12", note: "Right mint to chip ratio.", updated_at: "1" },
    { id: "demo-r2", flavor: "f-mint-chip", person: "d-ash", score: "39", trip: "demo-trip-19", date: "2026-07-12", note: "", updated_at: "1" },
    { id: "demo-r3", flavor: "f-peanut-butter-pandemonium", person: "d-cedar", score: "41", trip: "demo-trip-18", date: "2026-01-10", note: "Candles in it.", updated_at: "1" },
    { id: "demo-r4", flavor: "f-campfire-smores", person: "d-ash", score: "", trip: "", date: "2026-02-22", note: "Turned to soup on the drive.", updated_at: "1" }
  ];
  // A planned trip (owner, Dec 9 2026). Made up. It starts a week from today so the demo shows a real forecast, and has a
  // made-up trip doc link (owner, Dec 10 2026: "show me a fake one for the demo"; it doesn't open a real doc).
  /** @param {number} n */
  function inDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  trips.push({ id: "demo-plan-1", start: inDays(7), end: inDays(9), title: "Redfield Me Softly", status: "plan", plan: "redfield,cliff,marcy,skylight,gray",
    going: "d-ash,d-cedar,d-fern", doc: "https://docs.google.com/document/d/DEMO-trip-doc-not-real", created_by: "d-ash", deleted: "" });
  // Other trips (owner, Dec 15 2026): not 46 hikes. Made up, like everything here.
  trips.push({ id: "demo-other-1", start: "2023-06-16", end: "2023-06-19", title: "Loon Lagoon", status: "other", kind: "canoe,camp", place: "Saranac Lakes",
    going: "d-ash,d-birch,d-cedar", others: "", stayed: "Island campsite\nIsland campsite\nBluff campsite", created_by: "d-ash", deleted: "" });
  trips.push({ id: "demo-other-2", start: "2022-09-03", end: "2022-09-04", title: "", status: "other", kind: "kayak", place: "Lake Lila",
    going: "d-ash,d-fern", others: "", stayed: "", created_by: "d-fern", deleted: "" });
  trips.push({ id: "demo-other-3", start: "2024-10-05", end: "", title: "", status: "other", kind: "hike", place: "",
    going: "d-ash,d-birch", others: "", stayed: "", bonus: "owls-head-mountain-2781,pitchoff-mountain-3505", created_by: "d-ash", deleted: "" });
  // Linked trips and a fire tower on a 46 weekend (owner, Dec 17 2026). Made up: Return of the Dix took in
  // Vanderwhacker's fire tower on the drive home, and the same crew paddled the next day (linked on both rows).
  var dix = trips.filter(function (t) { return t.title === "Return of the Dix"; })[0];
  dix.bonus = "vanderwhacker-mountain-3389";
  dix.links = "demo-other-4";
  trips.push({ id: "demo-other-4", start: "2025-09-21", end: "", title: "Recovery Paddle", status: "other", kind: "kayak", place: "Lake Durant",
    going: "d-ash,d-cedar,d-fern", others: "", stayed: "", links: dix.id, created_by: "d-cedar", deleted: "" });
  notes.push({ id: "demo-note-o1", trip: "demo-other-1", person: "d-birch", text: "Loons calling all night. Portage was longer than the map said.", updated_at: "1" });
  // Bonus-list ticks (made up): the demo hiker has done most of the Saranac Lake 6 and a few fire towers.
  /** @type {BonusTick[]} */
  var bonus = ["mckenzie-mountain-3861", "ampersand-mountain-3352", "baker-mountain-2459", "haystack-mountain-2880", "saint-regis-mountain-2880",
    "hurricane-mountain-3697", "bald-mountain-2352", "arab-mountain-2550", "goodnow-mountain-2702"].map(function (k, i) {
    return { id: "demo-b" + (i + 1), person: "d-ash", peak: k, on: "Y", updated_at: "1" };
  });
  return { me: "d-ash", people: people, trips: trips, climbs: climbs, notes: notes, ratings: ratings, flavors: [], simhikes: [], bonus: bonus, asOf: "" };
})();
