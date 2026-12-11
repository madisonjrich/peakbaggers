// Tests for the bonus lists (js/bonusrules.js + data/bonuslists.js). Run: node tests/bonus-test.js
const fs = require("fs"), vm = require("vm");
const B = require("../js/bonusrules.js");
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + "/../data/bonuslists.js", "utf8") + ";this.L = BONUS_LISTS;", ctx);
vm.runInContext(fs.readFileSync(__dirname + "/../data/peaks.js", "utf8") + ";this.P = PEAKS;", ctx);
const L = ctx.L, P = ctx.P;
let fails = 0;
function eq(got, want, what) { if (JSON.stringify(got) !== JSON.stringify(want)) { fails++; console.log("FAIL:", what, "got", got, "want", want); } }
const byId = Object.fromEntries(L.map(l => [l.id, l]));

// The lists match the Peakbagger pages printed Dec 11 2026 (peak counts).
eq(L.map(l => l.peaks.length), [6, 3, 9, 12, 10, 9, 40, 40, 32, 100, 40, 73, 119, 62], "peak counts per list");
eq(byId["adk-29er"].peaks.filter(p => p[2] !== "alt").length, 29, "29er: 29 main peaks");
eq(byId["adk-29er-junior"].peaks.filter(p => p[2] !== "alt").length, 29, "29er Junior: 29 main peaks");
eq(byId["fire-towers"].peaks.filter(p => p[2] === "C").length, 5, "fire towers: 5 Catskill");
eq(new Set(L.map(l => l.id)).size, L.length, "list ids are unique");
L.forEach(l => eq(new Set(l.peaks.map(p => B.key(p[0], p[1]))).size, l.peaks.length, l.name + ": no two peaks share a key"));
L.forEach(l => l.peaks.forEach(p => { if (!/^[a-z0-9-]{3,80}$/.test(B.key(p[0], p[1]))) eq(B.key(p[0], p[1]), "a plain key", "key the server accepts"); }));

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

console.log(fails ? fails + " FAILED" : "ALL GOOD");
process.exit(fails ? 1 : 0);
