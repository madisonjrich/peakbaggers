// Tests for js/rules.js. Run: node tests/rules-test.js  (prints ALL GOOD or the failures)
const R = require("../js/rules.js");
let fails = 0;
function eq(got, want, what) {
  if (JSON.stringify(got) !== JSON.stringify(want)) { fails++; console.log("FAIL:", what, "got", got, "want", want); }
}

// --- Winter rule edges (Dec 21 - Mar 21 inclusive) ---
eq(R.isWinter("2025-12-20"), false, "Dec 20 is not winter");
eq(R.isWinter("2025-12-21"), true, "Dec 21 is winter");
eq(R.isWinter("2026-01-15"), true, "Jan is winter");
eq(R.isWinter("2024-02-29"), true, "Leap day is winter");
eq(R.isWinter("2026-03-21"), true, "Mar 21 is winter");
eq(R.isWinter("2026-03-22"), false, "Mar 22 is not winter");
eq(R.isWinter("2019-03-23"), false, "Mar 30 is not winter (the Dial/Nippletop case)");
eq(R.isWinter("2026-02"), true, "month-only Feb is winter");
eq(R.isWinter("2026-03"), null, "month-only Mar is unknown");
eq(R.isWinter("2025-12"), null, "month-only Dec is unknown");
eq(R.isWinter("2026-08"), false, "month-only Aug is not winter");
eq(R.isWinter("2012"), null, "year-only is unknown");
eq(R.isWinter(""), null, "blank is unknown");
eq(R.precisionOf("2026-8-15"), "unknown", "badly formatted date is not trusted");

// --- Typed dates (owner, Dec 11 2026: type anything, saved as a real date) ---
[["2026-09-12", "2026-09-12"], ["2026-9-2", "2026-09-02"], ["9/12/2026", "2026-09-12"], ["9/12/26", "2026-09-12"], ["9-12-2026", "2026-09-12"],
 ["9/2026", "2026-09"], ["2012-08", "2012-08"], ["2012", "2012"], ["Sept 12 2026", "2026-09-12"], ["12 September 2026", "2026-09-12"],
 ["Sep 12th, 2026", "2026-09-12"], ["August 2012", "2012-08"], ["Aug '12", "2012-08"], ["summer 2012", "2012"], ["Dec 11, 2026", "2026-12-11"],
 ["  ", ""], ["", ""], ["9/12", null], ["Sept 12", null], ["2/30/2026", null], ["13/1/2026", null], ["2024-02-29", "2024-02-29"],
 ["2023-02-29", null], ["12 2026", null], ["1850", null], ["sometime", null], ["Aug 2012 2013", null]
].forEach(([typed, want]) => eq(R.parseDate(typed), want, "parseDate " + JSON.stringify(typed)));

// --- Sorting with fuzzy dates ---
eq(["2012", "", "2012-08", "2012-08-31"].sort((a, b) => R.sortKey(a) < R.sortKey(b) ? -1 : 1), ["2012-08-31", "2012-08", "2012", ""], "fuzzy dates sort after exact ones");

// --- People, team, counts ---
const S = {
  people: [{ id: "a", name: "Ash", team: "couple" }, { id: "b", name: "Birch", team: "couple" }, { id: "c", name: "Cedar" }],
  trips: [{ id: "t1", start: "2019-03-23" }, { id: "t2", start: "2020-02-08" }, { id: "t3", start: "2021-06-19", key: "Y", keyLabel: "Big day" }],
  climbs: [
    { id: 1, trip: "t1", person: "a", peak: "dial", date: "2019-03-23" },
    { id: 2, trip: "t1", person: "b", peak: "dial", date: "2019-03-23" },
    { id: 3, trip: "t2", person: "a", peak: "nye", date: "2020-02-08" },
    { id: 4, trip: "t2", person: "b", peak: "nye", date: "2020-02-08" },
    { id: 5, trip: "t3", person: "a", peak: "cliff", date: "2021-06-19" },
    { id: 6, trip: "t3", person: "c", peak: "cliff", date: "2021-06-19" },
    { id: 7, trip: "t3", person: "a", peak: "cliff", date: "2021-08-14" },
    { id: 8, trip: "t2", person: "c", peak: "street", date: "2020-02-08", deleted: "Y" }
  ],
  ratings: [
    { id: "r1", flavor: "f", person: "a", score: "40", date: "2020-02-08", updated_at: "1" },
    { id: "r2", flavor: "f", person: "a", score: "30", date: "2020-02-23", updated_at: "2" },
    { id: "r3", flavor: "f", person: "b", score: "", date: "2020-02-08", updated_at: "1" }
  ]
};
const a = R.personStats(S, "a");
eq(a.count, 3, "Ash has 3 distinct peaks");
eq(a.climbs, 4, "Ash has 4 climbs (repeat of Cliff)");
eq(a.winterCount, 1, "only Nye counts as winter for Ash");
eq(R.personStats(S, "c").count, 1, "deleted climb is ignored");
const team = R.teamStats(S, ["a", "b"]);
eq(team.count, 2, "team has Dial and Nye together");
eq(team.winterCount, 1, "team winter: Nye only (Dial 3/30 is not winter)");
eq(Object.keys(team.done).includes("cliff"), false, "Cliff was not a team climb");
eq(R.teamMembers(S), { couple: ["a", "b"] }, "team found from roster");

// --- The Grid (peak x month) ---
const g = R.grid(S, "a");
eq(g.filled, 4, "Ash: Dial Mar, Nye Feb, Cliff Jun, Cliff Aug = 4 squares");
eq(g.cells.nye[1], { n: 1, winter: true }, "Nye in Feb is a winter square");
eq(g.cells.dial[2], { n: 1, winter: false }, "Dial Mar 23 is not winter");
eq(g.cells.cliff[5] && g.cells.cliff[7] ? true : false, true, "Cliff fills Jun and Aug");
const g2 = R.grid({ trips: [], climbs: [
  { id: 1, trip: "x", person: "a", peak: "nye", date: "2020-02-08" }, { id: 2, trip: "y", person: "a", peak: "nye", date: "2021-02" },
  { id: 3, trip: "z", person: "a", peak: "nye", date: "2012" }, { id: 4, trip: "w", person: "a", peak: "nye", date: "" }] }, "a");
eq(g2.filled, 1, "two Februaries fill one square");
eq(g2.cells.nye[1].n, 2, "square counts both climbs");
eq(g2.unplaced, 2, "year-only and blank dates can't be placed");

// --- Ratings ---
const fs = R.flavorScores(S, "f");
eq(fs.avg, 30, "latest score per person; unscored excluded from average");
eq(fs.n, 1, "one scored rating");

// --- Badges ---
const badges = R.badgeList(S, "a", [], ["blake", "cliff", "nye", "couchsachraga"], []);
eq(badges.find(b => b.id === "u4k").have, 2, "Ash has 2 of the under-4000 peaks");
eq(badges.find(b => b.id === "scoop").got, true, "rated on a climb day");
eq(badges.find(b => b.id === "repeat").have, 2, "Cliff twice");

// --- Key events ---
const ev = R.keyEvents(S, p => p);
eq(ev.some(e => e.kind === "star" && e.label === "Big day"), true, "starred trip becomes a key event");
eq(ev.find(e => e.kind === "first" && e.person === "a").label, "Ash's first high peak: dial", "first peak event");

// --- Planner ---
const groups = [{ id: "g1", name: "Cliff and Redfield", peaks: ["cliff", "redfield"] },
  { id: "g2", name: "Seward range", peaks: ["seward", "donaldson", "emmons"] },
  { id: "g3", name: "Nye", peaks: ["nye"] }];
const ranked = R.plan(S, ["a", "c"], "2026-09-12", groups, {});
eq(ranked[0].group.id, "g2", "group new for both people ranks first");
eq(ranked.map(r => r.group.id).includes("g3"), true, "Nye is new for Cedar");
// Tie on everything else: the shorter round trip goes first when both have miles, else fewer peaks.
const tieMiles = R.plan(S, ["c"], "2026-09-12", [{ id: "long", peaks: ["street"], miles: 12 }, { id: "short", peaks: ["phelps"], miles: 9 }], {});
eq(tieMiles.length === 2 ? tieMiles[0].group.id : "", "short", "shorter round trip breaks a tie");
S.people[2].finish = "emmons";
eq(R.plan(S, ["a", "c"], "2026-09-12", groups, {}).some(r => r.group.id === "g2"), false, "saved finishing peak is skipped");


// --- Review fixes ---
const T = { trips: [{ id: "x1", start: "2026-12-20" }, { id: "x2", start: "2026-12-20" }, { id: "x3", start: "2026-07-01", deleted: "Y" }],
  climbs: [
    { id: "k1", trip: "x1", person: "a", peak: "gray", date: "2026-12-21" }, { id: "k2", trip: "x1", person: "b", peak: "gray", date: "2026-12-20" },
    { id: "k3", trip: "x2", person: "b", peak: "skylight", date: "2026-12-21" }, { id: "k4", trip: "x2", person: "a", peak: "skylight", date: "2026-12-21" },
    { id: "k5", trip: "x3", person: "a", peak: "nye", date: "2026-07-01" }] };
const ts = R.teamStats(T, ["a", "b"]);
eq(!!ts.winter.gray, false, "team winter needs every member's date in winter (one was Dec 20)");
eq(!!ts.winter.skylight, true, "both on Dec 21 = team winter");
eq(R.personStats(T, "a").done.nye, undefined, "climb on a deleted trip doesn't count");
const tie = { ratings: [{ id: "r-a", flavor: "f", person: "a", score: "10", updated_at: "1" }, { id: "r-b", flavor: "f", person: "a", score: "20", updated_at: "1" }] };
const tie2 = { ratings: tie.ratings.slice().reverse() };
eq(R.flavorScores(tie, "f").avg === R.flavorScores(tie2, "f").avg, true, "same-time ratings: same answer in any row order");


// --- A trip's own hiking order (owner, Dec 14 2026) decides the first peak on a multi-peak day ---
{
  const st = { people: [{ id: "z", name: "Zed" }], trips: [{ id: "tz", start: "2026-07-11" }], climbs: [
    { id: "z1", trip: "tz", person: "z", peak: "skylight", date: "2026-07-11" }, { id: "z2", trip: "tz", person: "z", peak: "marcy", date: "2026-07-11" }] };
  const guideFirst = R.personStats(st, "z").order[0].peak;
  st.trips[0].order = guideFirst === "marcy" ? "skylight,marcy" : "marcy,skylight";
  eq(R.personStats(st, "z").order[0].peak, guideFirst === "marcy" ? "skylight" : "marcy", "trip order beats the guide order for the first peak");
  eq(R.keyEvents(st, p => p).filter(e => e.kind === "first")[0].peak, R.personStats(st, "z").order[0].peak, "first-peak milestone follows the trip order");
}
console.log(fails ? fails + " FAILED" : "ALL GOOD");
process.exit(fails ? 1 : 0);
