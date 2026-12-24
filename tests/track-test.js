// Tests for js/trackmath.js on made-up hikes where the right answer is known. Run: node tests/track-test.js
const T = require("../js/trackmath.js");
let fails = 0;
const ok = (c, what) => { if (!c) { fails++; console.log("FAIL:", what); } };
const near = (got, want, by, what) => ok(Math.abs(got - want) <= by, `${what}: got ${got.toFixed(1)}, want ${want} give or take ${by}`);
// Repeatable random numbers with a bell curve, for GPS wobble.
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const bell = s => s * Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
const LAT = 44.11, LON = -73.92, KY = 111195, KX = KY * Math.cos(LAT * Math.PI / 180), T0 = Date.UTC(2026, 6, 4, 12);
const pt = (sec, x, y, alt, acc = 8) => [T0 + sec * 1000, LAT + y / KY, LON + x / KX, alt, acc, 6];
/** Wobble that drifts slowly, the way real GPS does. */
const drift = size => { let x = 0, y = 0; return () => { x = x * .95 + bell(size * .31); y = y * .95 + bell(size * .31); return [x, y]; }; };

// 5 km straight east at 1 m/s climbing 500 m, GPS 5 m off and height 3 m off.
{ const d = drift(5), pts = []; for (let s = 0; s <= 5000; s += 3) { const [a, b] = d(); pts.push(pt(s, s + a, b, 600 + s / 10 + bell(3))); }
  const r = T.sum(pts); near(r.metres, 5000, 250, "5 km walk, distance (5%)"); near(r.up, 500, 40, "5 km walk, climb"); near(r.down, 0, 25, "5 km walk, no false descent");
  near(r.moving / 1000, 5000, 200, "5 km walk, moving time"); }
// An hour's lunch on a summit must add next to nothing.
{ const d = drift(6), pts = []; for (let s = 0; s <= 3600; s += 3) { const [a, b] = d(); pts.push(pt(s, a, b, 1629 + bell(3))); }
  const r = T.sum(pts); ok(r.metres < 400, `an hour standing still adds little distance (${r.metres.toFixed(0)} m)`); ok(r.up < 50, `an hour standing still adds little climb (${r.up.toFixed(0)} m)`); console.log(`  standing an hour: ${r.metres.toFixed(0)} m, climb ${r.up.toFixed(0)} m`); }
// A steep scramble at 1 mph (0.45 m/s) in trees (GPS 12 m off) is still counted as walking.
{ const d = drift(7), pts = []; for (let s = 0; s <= 4000; s += 3) { const [a, b] = d(); pts.push(pt(s, s * .45 + a, b, 900 + s * .15 + bell(4), 12)); }
  const r = T.sum(pts); near(r.metres, 1800, 200, "1 mph scramble, distance"); near(r.up, 600, 50, "1 mph scramble, climb"); }
// One wild point (2 km away) is dropped; two that agree are believed but the jump isn't walked.
{ const pts = [pt(0, 0, 0, 600), pt(10, 10, 0, 600), pt(20, 2000, 0, 600), pt(30, 30, 0, 600), pt(60, 60, 0, 600)];
  const r = T.sum(pts); near(r.metres, 60, 3, "one GPS jump is ignored"); ok(r.dropped === 1, "the jump is dropped"); }
{ const pts = [pt(0, 0, 0, 600), pt(10, 3000, 0, 600), pt(20, 3010, 0, 600), pt(30, 3020, 0, 600)];
  const r = T.sum(pts); ok(r.metres < 30, "a real move after a bad start isn't counted as walking"); ok(r.line.length === 2, "and the line breaks there"); }
// Points the phone calls poor aren't used; a pause isn't walked across.
ok(T.sum([pt(0, 0, 0, 600), pt(60, 50, 0, 600, 80)]).used === 1, "a point 80 m off isn't used");
{ const r = T.sum([pt(0, 0, 0, 600), pt(30, 30, 0, 600), null, pt(4000, 1500, 0, 600), pt(4030, 1530, 0, 600)]); near(r.metres, 60, 3, "nothing counted across a pause"); }
// Summits: reached inside the radius, not outside; the time is when they got there.
{ const pk = [{ id: "a", lat: LAT, lon: LON + 1000 / KX }, { id: "b", lat: LAT + 400 / KY, lon: LON + 1000 / KX }], pts = [];
  for (let s = 0; s <= 1000; s += 5) pts.push(pt(s, s, 0, 600)); const r = T.sum(pts, pk);
  ok(r.summits.length === 1 && r.summits[0].peak === "a", "walked over one summit, passed 400 m below the other"); near((r.summits[0].at - T0) / 1000, 1000 - T.SUMMIT_R, 6, "summit time = when they arrived"); }
{ const r = T.sum([[T0, 44.21253, -73.85393, 1240, 8, 5]], [{ id: "porter", lat: 44.2128, lon: -73.8516 }]); ok(r.summits.length === 1, "Porter counts at the high ground too, not only at the pin"); }
// Nearest trail measures to the line, not just its corners.
{ const tr = [["Far", [LAT + 500 / KY, LON, LAT + 500 / KY, LON + 2000 / KX]], ["Near", [LAT + 30 / KY, LON, LAT + 30 / KY, LON + 2000 / KX]]];
  const n = T.nearest(LAT, LON + 1000 / KX, tr); ok(n && n.name === "Near", "nearest trail by name"); near(n.metres, 30, 0.5, "distance to the middle of a trail"); ok(T.nearest(45, -75, tr) === null, "nothing near = null"); }
// GPX: pauses split the line, names are escaped.
{ const g = T.gpx('A & B <"x">', [pt(0, 0, 0, 600), null, pt(9, 9, 0, null)]); ok((g.match(/<trkseg>/g) || []).length === 2, "GPX splits at a pause"); ok(!/A & B|<"x">/.test(g), "GPX name is escaped"); ok((g.match(/<ele>/g) || []).length === 1, "no height = no height written"); }
// Sunset: checked against the Python "astral" library (Dec 23 2026) for a spot by Marcy, in universal time.
for (const [d, want] of [["2026-01-15", "21:42:52"], ["2026-06-22", "00:42:45"], ["2026-12-21", "21:19:42"], ["2026-03-20", "23:08:05"], ["2026-10-10", "22:20:05"]]) {
  const local = d === "2026-06-22" ? "2026-06-21" : d; near(T.sunset(Date.parse(local + "T16:00:00Z"), 44.18, -73.96) / 6e4, Date.parse(d + "T" + want + "Z") / 6e4, 1.5, "sunset " + local + ", minutes"); }
// Speed: a 14-hour hike must recount fast enough not to freeze the phone.
{ const H = 36e5, use = T.battery([[0, 90, 0, 0, 2], [H, 87, 0, 0, 0], [2 * H, 84, 0, 0, 1], [5 * H, 70, 0, 0, 2], [6 * H, 68, 0, 0, 0], [7 * H, 80, 1, 0, 0], [8 * H, 79, 0, 0, 0], [9 * H, 77, 0, 0, 1]]);
  ok(use && use.percent === 10 && use.time === 4 * H, "battery: pauses and charging are left out"); ok(T.battery([[0, 90, 0, 0, 2], [H / 2, 89, 0, 0, 1]]) === null, "battery: under an hour says nothing"); }
{ const pts = []; for (let s = 0; s < 50400; s += 4) pts.push(pt(s, s * .4, 0, 600)); const t = Date.now(); T.sum(pts, []); ok(Date.now() - t < 500, "14-hour hike recounts in under half a second"); }
console.log(fails ? fails + " FAILED" : "ALL GOOD (track)"); process.exit(fails ? 1 : 0);
