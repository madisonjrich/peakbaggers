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
console.log(fails ? fails + " FAILED" : "ALL GOOD");
process.exit(fails ? 1 : 0);
