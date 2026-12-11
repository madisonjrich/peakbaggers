// Tests for js/hikesim.js (the Hiking Simulator's numbers). Run: node tests/hikesim-test.js
const fs = require("fs"), path = require("path");
const load = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
// The data files are plain browser scripts that make globals; run them here the same way.
new Function(load("data/peaks.js") + load("data/groups.js") + load("data/plangroups.js") +
  "globalThis.PEAKS = PEAKS; globalThis.GROUPS = GROUPS; globalThis.PLAN_GROUPS = PLAN_GROUPS;")();
globalThis.U = { peak: id => PEAKS.find(p => p.id === id) };
const S = require("../js/hikesim.js");
let fails = 0;
function ok(cond, what) { if (!cond) { fails++; console.log("FAIL:", what); } }
const near = (a, b, tol) => Math.abs(a - b) <= tol;

ok(S.routes().length === 19, "all 19 of the crew's routes are playable (" + S.routes().length + ")");
S.routes().forEach(g => {
  const r = S.route(g.id), name = g.id;
  ok(r.steps === Math.round(g.miles * 2000), name + ": steps = miles x 2,000");
  // the drawn shape climbs exactly the guide's total climb
  let up = 0; r.pts.forEach((p, i) => { if (i && p.ft > r.pts[i - 1].ft) up += p.ft - r.pts[i - 1].ft; });
  ok(near(up, g.gain, 1), name + ": shape climbs the guide's " + g.gain + " ft (got " + Math.round(up) + ")");
  ok(r.pts[0].ft === r.startFt && r.pts[r.pts.length - 1].ft === r.startFt, name + ": starts and ends at the trailhead height");
  ok(r.pts.every((p, i) => !i || p.mi >= r.pts[i - 1].mi), name + ": miles never go backwards");
  ok(r.pts.every(p => p.ft >= r.startFt), name + ": never below the trailhead");
  const top = S.at(r, r.summitStep), end = S.at(r, r.steps);
  ok(top.bagged === r.peaks.length && top.toSummit < 1e-9, name + ": every summit bagged at the turnaround");
  ok(near(r.peaks[r.peaks.length - 1].mi, g.miles / 2, 1e-9), name + ": last summit at half the miles");
  ok(near(end.hours, g.miles * 0.66 + g.gain / 1000 * 0.79, 1e-6), name + ": total time = 0.66 h/mi + 0.79 h per 1,000 ft");
  ok(end.leg === "done" && near(end.toCar, 0, 1e-9), name + ": back at the car at the last step");
  ok(S.at(r, 0).leg === "up" && S.at(r, r.summitStep).leg === "down", name + ": legs switch at the summit");
  let last = -1, mono = true;
  for (let k = 0; k <= r.steps; k += 97) { const h = S.at(r, k).hours; if (h < last) mono = false; last = h; }
  ok(mono, name + ": the clock never runs backwards");
});
ok(S.dur(0.01) === "36 s" && S.dur(0.5) === "30 min" && S.dur(3.0833) === "3 h 05 min", "durations read plainly");
console.log(fails ? fails + " FAILED" : "ALL GOOD");
process.exit(fails ? 1 : 0);
