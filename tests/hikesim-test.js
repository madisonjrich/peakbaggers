// Tests for js/hikesim.js (the Hiking Simulator's numbers). Run: node tests/hikesim-test.js
const fs = require("fs"), path = require("path");
const load = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
// The data files are plain browser scripts that make globals; run them here the same way.
new Function(load("data/peaks.js") + load("data/groups.js") + load("data/plangroups.js") + load("data/simpoints.js") +
  "globalThis.PEAKS = PEAKS; globalThis.GROUPS = GROUPS; globalThis.PLAN_GROUPS = PLAN_GROUPS; globalThis.SIM_POINTS = SIM_POINTS;")();
globalThis.U = { peak: id => PEAKS.find(p => p.id === id) };
const S = require("../js/hikesim.js");
let fails = 0;
function ok(cond, what) { if (!cond) { fails++; console.log("FAIL:", what); } }
const near = (a, b, tol) => Math.abs(a - b) <= tol;

let totMi = 0, totH = 0;
ok(S.routes().length === 19, "all 19 of the crew's routes are playable (" + S.routes().length + ")");
S.routes().forEach(g => {
  const r = S.route(g.id), name = g.id;
  ok(r.steps === Math.round(g.miles * 2000), name + ": steps = miles x 2,000");
  // the real side view (USGS heights along the crew's track): climbs within 25% of the sheet's figure, starts at the
  // trailhead, ends back at the car (same lot, within 40 ft), and every summit is drawn within 150 ft of its height
  let up = 0; r.pts.forEach((p, i) => { if (i && p.ft > r.pts[i - 1].ft) up += p.ft - r.pts[i - 1].ft; });
  ok(Math.abs(up - g.gain) / g.gain < 0.25, name + ": real profile climbs about the sheet's " + g.gain + " ft (got " + Math.round(up) + ")");
  ok(r.pts[0].ft === r.startFt && Math.abs(r.pts[r.pts.length - 1].ft - r.startFt) < 40, name + ": starts and ends at the trailhead height");
  ok(r.pts.every((p, i) => !i || p.mi >= r.pts[i - 1].mi), name + ": miles never go backwards");
  r.peaks.forEach(p => ok(Math.abs(S.groundAt(r, p.mi) - p.ft) < 150, name + ": " + p.id + " drawn near its height (" + Math.round(S.groundAt(r, p.mi)) + " vs " + p.ft + ")"));
  const top = S.at(r, r.summitStep), end = S.at(r, r.steps);
  ok(top.bagged === r.peaks.length && top.toSummit < 1e-9, name + ": every summit bagged at the turnaround");
  // summits where the crew's track reaches them (data/simpoints.js), turning for home at the last one
  ok(near(r.peaks[r.peaks.length - 1].mi, Math.max(...SIM_POINTS[g.id].tops) * g.miles, 1e-9), name + ": last summit where the track turns for home");
  ok(r.peaks.every((p, i) => !i || p.mi > r.peaks[i - 1].mi), name + ": summits in the order the track reaches them");
  ok(r.spots.every(s => s.mi >= 0 && s.mi <= g.miles && s.name), name + ": places sit along the way and have names");
  ok(end.hours >= g.miles / 3 - 1e-9 && end.hours <= g.miles / 1 + 1e-9, name + ": time between 3 mph and 1 mph the whole way");
  totMi += g.miles; totH += end.hours;
  ok(end.leg === "done" && near(end.toCar, 0, 1e-9), name + ": back at the car at the last step");
  ok(S.at(r, 0).leg === "up" && S.at(r, r.summitStep).leg === "down", name + ": legs switch at the summit");
  let last = -1, mono = true;
  for (let k = 0; k <= r.steps; k += 97) { const h = S.at(r, k).hours; if (h < last) mono = false; last = h; }
  ok(mono, name + ": the clock never runs backwards");
});
// The crew's pace (owner, Dec 11 2026): 3 mph flat, 1 mph steep, about 2 mph over a day
ok(S.mph(0) === 3 && S.mph(5) === 3 && S.mph(-30) === 1 && S.mph(25) === 1 && S.mph(15) === 2, "3 mph flat, 1 mph steep (up or down), even in between");
ok(Math.abs(totMi / totH - 2) < 0.1, "the 19 routes average about 2 mph (" + (totMi / totH).toFixed(2) + ")");
ok(S.dur(0.01) === "36 s" && S.dur(0.5) === "30 min" && S.dur(3.0833) === "3 h 05 min", "durations read plainly");

// Who you meet (js/hikechat.js): a passing hiker offers two choices: Slap for the very first hiker ever met on this
// phone (owner, Dec 19 2026), else the next one from the pool in turn (Slap is in the pool too), then always Wave
// (owner, Dec 16 2026); a bear always offers the ride.
globalThis.HikeArt = { noise: n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); } };
globalThis.HikePseudo = { on: () => false };
const store = {}; globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
const C = new Function(load("js/hikechat.js") + "; return HikeChat;")();
const f0 = C.options("passer", 0, true).map(c => c.id);
ok(f0.join() === "slap,wave", "first hiker ever: Slap, Wave");
ok(C.options("passer", 1, true)[0].id !== "slap", "first hiker of a later hike: not Slap again (owner, Dec 19 2026)");
const firsts = [];
for (let i = 0; i < 40; i++) {
  const o = C.options("passer", i, false), ids = o.map(c => c.id);
  ok(o.length === 2 && ids[1] === "wave" && ids[0] !== "wave" && ids.every(id => C.find("passer", id)), "passer " + i + ": one in turn, then Wave");
  firsts.push(ids[0]);
  C.KINDS.forEach(k => { const a = C.options(k, i); ok(a.length === 3 && new Set(a.map(c => c.id)).size === 3 && (k !== "bear" || a[0].id === "ride"), k + " " + i + ": 3 choices" + (k === "bear" ? ", ride first" : "")); });
}
ok(new Set(firsts.slice(0, 20)).size === 20 && firsts.includes("slap") && firsts[20] === firsts[0], "the first choice goes through all 20 others in turn (Slap among them), then starts over");

console.log(fails ? fails + " FAILED" : "ALL GOOD");
process.exit(fails ? 1 : 0);
