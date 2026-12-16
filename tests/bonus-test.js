// Tests for the bonus lists (js/bonusrules.js + data/bonuslists.js). Run: node tests/bonus-test.js
const fs = require("fs"), vm = require("vm");
const B = require("../js/bonusrules.js");
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + "/../data/bonuslists.js", "utf8") + ";this.PB = BONUS_LISTS.slice();", ctx);
vm.runInContext(fs.readFileSync(__dirname + "/../data/challenges.js", "utf8") + ";this.L = BONUS_LISTS;", ctx);
vm.runInContext(fs.readFileSync(__dirname + "/../data/peaks.js", "utf8") + ";this.P = PEAKS;", ctx);
const L = ctx.L, P = ctx.P;
let fails = 0;
function eq(got, want, what) { if (JSON.stringify(got) !== JSON.stringify(want)) { fails++; console.log("FAIL:", what, "got", got, "want", want); } }
const byId = Object.fromEntries(L.map(l => [l.id, l]));

// The lists match the Peakbagger pages printed Dec 11 2026 (peak counts).
eq(ctx.PB.map(l => l.peaks.length), [6, 3, 9, 12, 10, 9, 40, 40, 32, 100, 40, 73, 119, 62], "peak counts per list");
// The challenges added Dec 12 2026 (data/challenges.js): stops per list, as read on their sources.
eq(L.slice(ctx.PB.length).map(l => l.id + ":" + l.peaks.length).join(" "), "chester:11 tri-lakes-369er:18 brant-lake:4 wilmington:7 moriah:4 fulton-chain:3 wilmington-family:7 northern-pathways:5 inlet-family:17 adk-gateway-8:18 " +
  "adk-gateway-lite:19 great8-river:8 great8-nature:8 great8-falls:8 indian-lake:15 " +
  "hamilton-towers:8 adk-27r:27 hamilton-falls:19 fifty-falls:67 npt:10 trans-adk:7 nct-100:1 cranberry-50:10 ne8:8 ne8-winter:8 neu8:8 neu8-winter:8 sky-runner:8 sky-runner-winter:8", "stops per challenge");
L.forEach(l => { if (!l.lid && !l.src && !l.srcName) eq(l.id, "a list with a source", "every list names its source"); });
L.forEach(l => { if ((l.count === "some" || l.count === "points") && !l.need) eq(l.id, "a list with need", "some/points lists say how many"); });
eq(byId["adk-29er"].peaks.filter(p => p[2] !== "alt").length, 29, "29er: 29 main peaks");
eq(byId["adk-29er-junior"].peaks.filter(p => p[2] !== "alt").length, 29, "29er Junior: 29 main peaks");
eq(byId["fire-towers"].peaks.filter(p => p[2] === "C").length, 5, "fire towers: 5 Catskill");
eq(new Set(L.map(l => l.id)).size, L.length, "list ids are unique");
L.forEach(l => eq(new Set(l.peaks.map(p => B.key(p[0], p[1]))).size, l.peaks.length, l.name + ": no two peaks share a key"));
L.forEach(l => l.peaks.forEach(p => { if (!/^[a-z0-9-]{3,80}$/.test(B.itemKey(l, p))) eq(B.itemKey(l, p), "a plain key", "key the server accepts"); }));
// The North East Ultra 8 versions (owner, Dec 12 2026) keep their own ticks: a tick on one doesn't tick another.
const neu = L.filter(l => l.own), neuKeys = neu.flatMap(l => l.peaks.map(p => B.itemKey(l, p)));
eq([neu.length, new Set(neuKeys).size], [6, 48], "6 North East Ultra 8 lists, 48 separate keys");
eq(B.progress(byId["neu8"], { [B.itemKey(byId["ne8"], byId["ne8"].peaks[0])]: true }), { done: 0, goal: 8 }, "a North East 8 tick doesn't count on the Ultra 8");

// The 46: every app peak once, and every one is on the Hundred Highest (so the Peakbagger names and elevations match).
eq(B.FORTY6.map(x => x[2]).sort(), P.map(p => p.id).sort(), "FORTY6 covers the app's 46 peak ids exactly once");
const h100 = new Set(byId["adk-100"].peaks.map(p => B.key(p[0], p[1])));
eq(B.FORTY6.filter(x => !h100.has(B.key(x[0], x[1]))).map(x => x[0]), [], "every 46er key is on the Hundred Highest");
eq(byId["adk-100"].peaks.filter(p => B.forty6(B.key(p[0], p[1]))).length, 46, "the Hundred Highest holds all 46");
eq(B.forty6(B.key("Saddleback Mountain", 3621.4)), "", "the other Saddleback (Jay range) is not a 46er");
eq(B.key("T.R. Mountain", 3831.4), "t-r-mountain-3831", "key: punctuation becomes dashes");

// Ticks: hand ticks (on = Y only, that person only) + 46ers bagged in the log.
const ticks = [{ id: "a1", person: "a", peak: "ampersand-mountain-3352", on: "Y" }, { id: "a2", person: "a", peak: "baker-mountain-2459", on: "" },
  { id: "b1", person: "b", peak: "scarface-mountain-3072", on: "Y" }];
const has = B.ticked(ticks, "a", { marcy: true });
eq([!!has["ampersand-mountain-3352"], !!has["baker-mountain-2459"], !!has["scarface-mountain-3072"], !!has["mount-marcy-5344"]], [true, false, false, true], "ticked: own Y ticks + bagged 46ers");
eq(B.progress(byId["saranac-6"], has), { done: 1, goal: 6 }, "Saranac 6: Ampersand counts");
eq(B.progress(byId["adk-blue"], has), { done: 1, goal: 10 }, "a peak on two lists counts on both");

// 29er: any 29, alternates stand in. Fire towers: at most 18 Adirondack + all 5 Catskill.
const all = (l) => Object.fromEntries(l.peaks.map(p => [B.key(p[0], p[1]), true]));
eq(B.progress(byId["adk-29er"], all(byId["adk-29er"])), { done: 29, goal: 29 }, "29er: 40 ticked still reads 29 / 29");
const alts = Object.fromEntries(byId["adk-29er"].peaks.filter(p => p[2] === "alt").map(p => [B.key(p[0], p[1]), true]));
eq(B.progress(byId["adk-29er"], alts), { done: 11, goal: 29 }, "29er: alternates count");
eq(B.progress(byId["fire-towers"], all(byId["fire-towers"])), { done: 23, goal: 23 }, "fire towers: all 32 = 23 / 23");
const adkOnly = Object.fromEntries(byId["fire-towers"].peaks.filter(p => p[2] !== "C").map(p => [B.key(p[0], p[1]), true]));
eq(B.progress(byId["fire-towers"], adkOnly), { done: 18, goal: 23 }, "fire towers: 27 Adirondack alone stops at 18");

// Challenges: optional "bonus" stops never count; "some" stops at need; "points" adds each stop's points.
const allOf = (l) => Object.fromEntries(l.peaks.map(p => [B.key(p[0], p[1]), true]));
eq(B.progress(byId["wilmington"], allOf(byId["wilmington"])), { done: 6, goal: 6 }, "Wilmington: Whiteface bonus doesn't count");
eq(B.progress(byId["wilmington"], B.ticked([], "a", { whiteface: true })), { done: 0, goal: 6 }, "Wilmington: Whiteface from the log ticks only the bonus");
eq(B.progress(byId["chester"], allOf(byId["chester"])), { done: 6, goal: 6 }, "Chester: 11 ticked reads 6 / 6");
const fours = Object.fromEntries(byId["hamilton-falls"].peaks.filter(p => p[2] === "4").map(p => [B.key(p[0], p[1]), true]));
eq(B.progress(byId["hamilton-falls"], fours), { done: 12, goal: 12 }, "waterfalls: four 4-point falls = 12 (capped at 12)");
const ones = Object.fromEntries(byId["hamilton-falls"].peaks.filter(p => p[2] === "1").slice(0, 5).map(p => [B.key(p[0], p[1]), true]));
eq(B.progress(byId["hamilton-falls"], ones), { done: 5, goal: 12 }, "waterfalls: five 1-point falls = 5");
eq(byId["hamilton-falls"].peaks.reduce((n, p) => n + Number(p[2]), 0), 39, "waterfalls: 39 points in all");
const snowy = B.key("Snowy Mountain", 3900.0);
// ADK 27r = the 27 Adirondack towers of the Fire Tower Challenge, same names, so ticks carry over (Dec 15 2026).
eq(byId["adk-27r"].peaks.map(p => B.key(p[0], p[1])).sort(), byId["fire-towers"].peaks.filter(p => p[2] !== "C").map(p => B.key(p[0], p[1])).sort(), "27r: same 27 towers as the ADK Fire Tower Challenge");
eq([byId["hamilton-towers"], byId["fire-towers"]].map(l => l.peaks.some(p => B.key(p[0], p[1]) === snowy)), [true, true], "Snowy: one tick counts on both tower lists");

// Falls on two lists share one tick (Fifty Falls and the Great 8 Waterfall Crawl).
const ffKeys = new Set(byId["fifty-falls"].peaks.map(p => B.key(p[0], p[1])));
eq(byId["great8-falls"].peaks.filter(p => ffKeys.has(B.key(p[0], p[1]))).length, 5, "Waterfall Crawl: 5 falls shared with Fifty Falls");
eq(B.progress(byId["fifty-falls"], allOf(byId["fifty-falls"])), { done: 50, goal: 50 }, "Fifty Falls: any 50 of 67");

// Indian Lake 4-3-2-1: 4 + 3 + 2 + 1, the spare signature peak fills a difficult slot.
const il = byId["indian-lake"], ilk = (n) => B.key(n, il.peaks.find(p => p[0] === n)[1]);
eq(B.progress(il, allOf(il)), { done: 10, goal: 10 }, "Indian Lake: everything = 10 / 10");
eq(B.progress(il, { [ilk("Snowy Mountain")]: true, [ilk("Blue Mountain")]: true }), { done: 2, goal: 10 }, "Indian Lake: Snowy + Blue = signature + one difficult");
eq(B.progress(il, { [ilk("Snowy Mountain")]: true, [ilk("Blue Mountain")]: true, [ilk("Wakely Mountain")]: true, [ilk("Mount Adams")]: true }), { done: 3, goal: 10 }, "Indian Lake: difficult slots stop at 2");
eq(B.progress(il, { [ilk("OK Slip Falls")]: true }), { done: 1, goal: 10 }, "Indian Lake: OK Slip shares the waterfall tick");

// The 4,000-footers explanation names exactly the peaks that differ from the 46.
const obj = byId["adk-4000-objective"], objKeys = new Set(obj.peaks.map(p => B.key(p[0], p[1]))), f46 = new Set(B.FORTY6.map(x => B.key(x[0], x[1])));
const short = (n) => n.replace(/^Mount /, "").replace(/ (Peak|Mountain)$/, "").replace(" Mountain - ", " ");
const out = B.FORTY6.filter(x => !objKeys.has(B.key(x[0], x[1]))), added = obj.peaks.filter(p => !f46.has(B.key(p[0], p[1])));
out.forEach(x => { if (obj.rule.indexOf(short(x[0])) < 0) eq(x[0], "named in the rule", "4000 rule names every left-out 46er"); });
added.forEach(p => { if (obj.rule.indexOf(short(p[0])) < 0) eq(p[0], "named in the rule", "4000 rule names every added peak"); });
eq([out.length, added.length], [10, 4], "4000 objective: 10 of the 46 left out, 4 added");
eq(out.filter(x => x[1] < 4000).map(x => x[0]), ["Cliff Mountain", "Nye Mountain", "Couchsachraga Peak"], "the three under 4,000 ft");

// Official site / rules links (data/bonuslinks.js, Dec 14 2026) belong to real lists and are web links.
vm.runInContext(fs.readFileSync(__dirname + "/../data/bonuslinks.js", "utf8") + ";this.K = BONUS_LINKS;", ctx);
Object.keys(ctx.K).forEach(id => { if (!byId[id]) eq(id, "a list id", "links point at a real list"); });
Object.values(ctx.K).forEach(k => [k.site, k.rules].forEach(u => { if (u !== undefined && !/^https?:\/\/[a-z0-9.-]+\//.test(u)) eq(u, "a web link", "link is http(s)"); }));
{ // Tri-Lakes Trifecta (owner, Dec 16 2026) = Tupper Triad + Saranac 6 + Lake Placid 9, same keys so ticks count on all
  const key = (l, p) => B.itemKey(l, p), byId2 = id => L.filter(l => l.id === id)[0];
  const tri = byId2("tri-lakes-369er"), parts = ["tupper-triad", "saranac-6", "placid-9"].map(byId2);
  eq(tri.peaks.map(p => key(tri, p)).join(","), parts.map(l => l.peaks.map(p => key(l, p)).join(",")).join(","), "Tri-Lakes Trifecta = the 3 + 6 + 9 lists' own peaks");
}
eq(Object.keys(ctx.K).length, 34, "34 lists have an official link");

console.log(fails ? fails + " FAILED" : "ALL GOOD");
process.exit(fails ? 1 : 0);
