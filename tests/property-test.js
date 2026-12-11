// PROPERTY TESTS: instead of a few hand-picked examples, each rule is checked against thousands of made-up cases
// (fast-check picks them, and when one fails it shrinks it to the smallest case that still fails).
// Where the possible inputs are few enough (every calendar day 1900-2100), ALL of them are checked: that is a proof
// for that range, not a sample. Each block says which past bug or hidden rule it guards.
// Run: node tests/property-test.js   (prints ALL GOOD, or each broken rule with the smallest example that breaks it)
// Needs the developer tools: npm install (fast-check).
const fc = require("fast-check"), fs = require("fs"), path = require("path"), vm = require("vm");
const R = require("../js/rules.js");
const { makeWorld } = require("./fake-google.js");
const ROOT = path.join(__dirname, "..");
const load = f => { const c = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, f), "utf8"), c); return c; };
const PEAK_IDS = load("data/peaks.js").PEAKS.map(p => p.id), GROUPS = load("data/groups.js").GROUPS;

let fails = 0, known = 0;
const RUNS = +process.env.RUNS || 300;
// check(): must hold. Known problems are listed with expect: "counterexample" so the suite stays green while they're
// open, and turns red the day one is fixed (so the note gets updated).
function check(name, prop, opts = {}) {
  try { fc.assert(prop, { numRuns: opts.runs || RUNS, seed: 46 }); if (opts.expect === "counterexample") { fails++; console.log("FIXED? (was a known problem):", name); } }
  catch (e) {
    if (opts.expect === "counterexample") { known++; console.log("KNOWN PROBLEM:", name, "\n   ", e.message.split("\n").find(l => /Counterexample/.test(l)) || ""); }
    else { fails++; console.log("FAIL:", name, "\n", e.message.split("\n").slice(0, 6).join("\n")); }
  }
}
function exhaustive(name, cond) { if (!cond) { fails++; console.log("FAIL:", name); } }
// prove(): runs a check over every case; it throws with the first case that breaks the rule.
function prove(name, run) { try { run(); } catch (e) { fails++; console.log("FAIL:", name, "\n   ", e.message); } }

// ---------- Every calendar day 1900-2100 (73,414 days): proofs by checking every case ----------
const DAYS = [];
for (let t = Date.UTC(1900, 0, 1); t <= Date.UTC(2100, 11, 31); t += 864e5) DAYS.push(new Date(t).toISOString().slice(0, 10));
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const W = makeWorld();

// Winter 46 (club FAQ: Dec 21 to Mar 21 inclusive). Bug guarded: the Dial/Nippletop Mar 23 trip.
// Written a second, different way (month-day text compared as strings) so it isn't the code checking itself.
exhaustive("winter: every day 1900-2100 matches the club's Dec 21-Mar 21 rule",
  DAYS.every(d => R.isWinter(d) === (d.slice(5) >= "12-21" || d.slice(5) <= "03-21")));
// A month-only date: winter only if EVERY day of that month is, not winter only if NO day is, else unknown.
{
  const months = {}; DAYS.forEach(d => { const m = d.slice(0, 7), w = R.isWinter(d); months[m] = months[m] || new Set(); months[m].add(w); });
  exhaustive("winter: month-only dates agree with their days (every month 1900-2100)", Object.keys(months).every(m => {
    const s = months[m], want = s.size === 2 ? null : [...s][0]; return R.isWinter(m) === want; }));
}
// Typed dates (Dec 11 2026 round): every day, typed 5 common ways, reads back as that day.
exhaustive("typed dates: every day 1900-2100 typed as 2026-09-12, 9/12/2026, Sep 12 2026, 12 September 2026, September 12th, 2026", DAYS.every(d => {
  const y = +d.slice(0, 4), m = +d.slice(5, 7), day = +d.slice(8);
  return [d, `${m}/${day}/${y}`, `${MON[m - 1]} ${day} ${y}`, `${day} ${FULL[m - 1]} ${y}`, `${FULL[m - 1]} ${day}th, ${y}`].every(t => R.parseDate(t) === d); }));
// The phone and the server must agree on what a date is, or a typed date the phone accepts gets refused later.
exhaustive("typed dates: every day the phone reads, the server accepts", DAYS.every(d => W.ctx.isDateText(R.parseDate(d))));

// ---------- Typed text: never crashes, and never gives the server something it refuses ----------
const dateish = fc.oneof(fc.string(), fc.stringMatching(/^[0-9 \/.\-,'a-zA-Z]{0,20}$/),
  fc.tuple(fc.integer({ min: 0, max: 13 }), fc.integer({ min: 0, max: 32 }), fc.integer({ min: 0, max: 2200 })).map(([m, d, y]) => `${m}/${d}/${y}`));
check("typed dates: any text gives a date the server accepts, blank, or 'can't read it'",
  fc.property(dateish, t => { const r = R.parseDate(t); return r === null || r === "" || W.ctx.isDateText(r); }), { runs: 3000 });

// Problem D (fixed Dec 11 2026): the phone used to trust any "dddd-dd-dd" as a day, so a date typed straight into
// the sheet (e.g. 2026-02-30) counted. Now the phone and the server agree on what is a date. PROVED for every
// year 1800-2199 with every month 00-99 and every day 00-99 (about 4 million texts), plus every 4-digit year alone.
prove("the phone and the server agree on which texts are dates (every dddd, dddd-dd, dddd-dd-dd shape)", () => {
  const two = n => String(n).padStart(2, "0");
  const same = s => {
    const phone = R.precisionOf(s) !== "unknown", server = W.ctx.isDateText(s);
    if (phone !== server) throw new Error("disagree on " + JSON.stringify(s) + ": phone " + phone + ", server " + server);
  };
  for (let y = 0; y <= 9999; y++) same(String(y).padStart(4, "0"));
  for (let y = 1800; y <= 2199; y++) for (let m = 0; m <= 99; m++) {
    same(y + "-" + two(m));
    for (let d = 0; d <= 99; d++) same(y + "-" + two(m) + "-" + two(d));
  }
});

// Sorting: an exact day comes before a month-only date in the same month, which comes before year-only, then unknown.
const anyDate = fc.oneof(fc.constantFrom(...DAYS.filter((d, i) => i % 97 === 0)), fc.constantFrom(...DAYS.filter((d, i) => i % 389 === 0).map(d => d.slice(0, 7))),
  fc.integer({ min: 1900, max: 2100 }).map(String), fc.constant(""));
check("sorting: later dates never sort before earlier ones, and fuzzier dates go after exact ones in the same period",
  fc.property(anyDate, anyDate, (a, b) => {
    if (!a || !b) return !a ? R.sortKey(a) >= R.sortKey(b) || !b : true;
    const pa = a.slice(0, Math.min(a.length, b.length)), pb = b.slice(0, pa.length);
    if (pa !== pb) return (R.sortKey(a) < R.sortKey(b)) === (pa < pb);
    return a.length >= b.length ? R.sortKey(a) <= R.sortKey(b) : R.sortKey(a) >= R.sortKey(b); }), { runs: 3000 });

// ---------- Counting rules (personStats, teamStats) on random logs ----------
const people = ["a", "b", "c"];
const climbArb = fc.record({ person: fc.constantFrom(...people), peak: fc.constantFrom(...PEAK_IDS), trip: fc.constantFrom("t1", "t2", "t3", "t4", "t5"),
  date: fc.constantFrom("2020-01-05", "2020-06-01", "2021-03-21", "2021-03-22", "2021-12", "2022", ""), deleted: fc.constantFrom("", "", "", "Y") });
const stateArb = fc.record({ climbs: fc.array(climbArb, { maxLength: 120 }), tripDeleted: fc.subarray(["t1", "t2", "t3", "t4", "t5"]) })
  .map(({ climbs, tripDeleted }) => ({ people: people.map(id => ({ id, name: id.toUpperCase(), team: id === "c" ? "" : "couple" })),
    trips: ["t1", "t2", "t3", "t4", "t5"].map(id => ({ id, start: "2020-01-05", deleted: tripDeleted.includes(id) ? "Y" : "" })),
    climbs: climbs.map((c, i) => Object.assign({ id: "c" + i }, c)), ratings: [] }));
const shuffled = (s, seed) => { const a = s.climbs.slice(); let x = seed; for (let i = a.length - 1; i > 0; i--) { x = (x * 16807) % 2147483647; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return Object.assign({}, s, { climbs: a }); };

check("a 46 count is the number of different peaks in climbs that count (not deleted, trip not deleted), never over 46",
  fc.property(stateArb, s => people.every(p => {
    const gone = new Set(s.trips.filter(t => t.deleted === "Y").map(t => t.id));
    const want = new Set(s.climbs.filter(c => c.person === p && c.deleted !== "Y" && !gone.has(c.trip)).map(c => c.peak));
    const st = R.personStats(s, p); return st.count === want.size && st.count <= 46 && Object.keys(st.done).every(k => want.has(k)); })));
check("winter peaks are a subset of bagged peaks; winter count never exceeds the 46 count",
  fc.property(stateArb, s => people.every(p => { const st = R.personStats(s, p); return st.winterCount <= st.count && Object.keys(st.winter).every(k => st.done[k]); })));
check("repeat climbs count as climbs but a peak counts once (CLAUDE.md rule)",
  fc.property(stateArb, fc.constantFrom(...people), fc.constantFrom(...PEAK_IDS), (s, p, pk) => {
    const before = R.personStats(s, p), live = !s.trips[0].deleted;
    const s2 = Object.assign({}, s, { climbs: s.climbs.concat([{ id: "x1", person: p, peak: pk, trip: "t1", date: "2020-06-01" }, { id: "x2", person: p, peak: pk, trip: "t1", date: "2020-06-01" }]) });
    const after = R.personStats(s2, p);
    return !live || (after.count === before.count + (before.done[pk] ? 0 : 1) && after.climbs === before.climbs + 2); }));
check("counts don't depend on the order rows come back from the sheet",
  fc.property(stateArb, fc.integer({ min: 1, max: 1e9 }), (s, seed) => people.every(p => {
    const a = R.personStats(s, p), b = R.personStats(shuffled(s, seed), p);
    return a.count === b.count && a.winterCount === b.winterCount && JSON.stringify(a.tally) === JSON.stringify(Object.assign({}, ...Object.keys(a.tally).map(k => ({ [k]: b.tally[k] })))); })));
// Problem B (fixed Dec 11 2026, owner's choice): when several new peaks share the earliest date (or have no date), the
// hike group's climbing order (data/groups.js) decides which is "first", "46th" and the first winter peak. It used to
// depend on the order the sheet's rows came back in, so two phones could disagree.
R.usePeakOrder(GROUPS);
check("which peak is someone's FIRST (and every step of their order) doesn't depend on row order",
  fc.property(stateArb, fc.integer({ min: 1, max: 1e9 }), (s, seed) => people.every(p => {
    const a = R.personStats(s, p), b = R.personStats(shuffled(s, seed), p);
    const ids = st => JSON.stringify(st.order.map(c => c.id)) + JSON.stringify(Object.keys(st.winter).sort().map(k => st.winter[k].id));
    return ids(a) === ids(b); })));
check("same-day new peaks go in the hike group's climbing order",
  fc.property(fc.constantFrom(...GROUPS.filter(g => g.peaks.length > 1)), fc.integer({ min: 1, max: 1e9 }), fc.constantFrom("2020-07-04", "2020-07", "2020", ""), (g, seed, date) => {
    const s = { people: [{ id: "a", name: "A" }], trips: [{ id: "t1", start: date, deleted: "" }],
      climbs: g.peaks.map((k, i) => ({ id: "c" + i, person: "a", peak: k, trip: "t1", date: date, deleted: "" })) };
    return JSON.stringify(R.personStats(shuffled(s, seed), "a").order.map(c => c.peak)) === JSON.stringify(g.peaks); }));
check("team (couple) peaks are peaks both of them bagged; team winter peaks are team peaks",
  fc.property(stateArb, s => { const t = R.teamStats(s, ["a", "b"]), A = R.personStats(s, "a"), B = R.personStats(s, "b");
    return Object.keys(t.done).every(k => A.done[k] && B.done[k]) && Object.keys(t.winter).every(k => t.done[k] && A.winter[k] && B.winter[k]) && t.count <= Math.min(A.count, B.count); }));

// ---------- Trip planner ----------
check("planner: every suggestion gives someone something new, and never includes a peak someone is saving for last",
  fc.property(stateArb, fc.subarray(people, { minLength: 1 }), fc.constantFrom("2026-07-01", "2026-01-10"), fc.option(fc.constantFrom(...PEAK_IDS)), (s, going, date, fin) => {
    s.people[0].finish = fin || "";
    const res = R.plan(s, going, date, GROUPS, R.teamMembers(s));
    const saving = going.includes("a") && fin && !R.personStats(s, "a").done[fin] ? fin : null;
    return res.every(r => r.firstPeaks + r.extra > 0 && !(saving && r.group.peaks.includes(saving))) &&
      res.every((r, i) => i === 0 || res[i - 1].firstPeople >= r.firstPeople); }));

// ---------- Ice cream ----------
const ratingArb = fc.array(fc.record({ person: fc.constantFrom(...people), score: fc.oneof(fc.integer({ min: 0, max: 46 }).map(String), fc.constant("")),
  updated_at: fc.constantFrom("2026-01-01T00:00:00.000Z", "2026-01-02T00:00:00.000Z", "2026-01-03T00:00:00.000Z"), deleted: fc.constantFrom("", "", "Y") }), { maxLength: 20 })
  .map(rs => rs.map((r, i) => Object.assign({ id: "r" + String(i).padStart(3, "0"), flavor: "f-x" }, r)));
check("crew flavor score: same on every phone whatever the row order, between 0 and 46, one vote per person",
  fc.property(ratingArb, fc.integer({ min: 1, max: 1e9 }), (rs, seed) => {
    const a = R.flavorScores({ ratings: rs }, "f-x"), b = R.flavorScores({ ratings: shuffled({ climbs: rs }, seed).climbs }, "f-x");
    return a.avg === b.avg && a.n === b.n && a.n <= people.length && (a.avg === null || (a.avg >= 0 && a.avg <= 46)); }));

// ---------- Server: text can never become a spreadsheet formula (PLAN.md rule) ----------
{
  const t1 = W.signIn("ash@x.com");
  let n = 0;
  check("server: any typed text is stored so the sheet can't run it, and reads back as typed",
    fc.property(fc.oneof(fc.string(), fc.string({ unit: "grapheme" }), fc.constantFrom("=1+1", " =HYPERLINK(\"x\")", "+1", "-5 degrees", "@me", "'quoted", "＝1", "​=1", "\t=1")), txt => {
      const id = "prop" + (n++).toString().padStart(4, "0");
      W.incoming.length = 0;
      const r = W.call("saveTrip", { trip: { id, start: "", title: txt }, climbs: [{ id: id + "c", person: "p1", peak: "marcy", date: "" }], note: { id: id + "n", person: "p1", text: txt }, force: true }, t1);
      if (!r.ok) return false;
      const row = W.sheets.Trips.rows.find(x => x[0] === id), cells = row.filter(v => typeof v === "string");
      const formula = v => /^[\s ]*[=+\-@＝＋－＠]/.test(v);
      // What Sheets keeps is the value after its leading apostrophe rule (fake-google strips it like Sheets does).
      const raw = W.sheets.Trips.rawRows ? W.sheets.Trips.rawRows : null;
      const back = W.call("readAll", {}, t1).data.trips.find(x => x.id === id);
      const clean = txt.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F​-‍⁠﻿]/g, "").slice(0, 120);
      return back.title === clean && W.incoming.filter(v => typeof v === "string").every(v => !formula(v) || v[0] === "'"); }), { runs: 200 });
}

// ---------- Server: sending a change twice (lost answer on weak signal) changes nothing ----------
// The outbox resends anything it didn't hear back about, so every action must be safe to repeat.
{
  const actionArb = fc.array(fc.oneof(
    fc.record({ kind: fc.constant("trip"), n: fc.integer({ min: 0, max: 3 }), peaks: fc.subarray(PEAK_IDS.slice(0, 8), { minLength: 1, maxLength: 3 }), date: fc.constantFrom("2026-01-02", "2026-07-04", "") }),
    fc.record({ kind: fc.constant("join"), n: fc.integer({ min: 0, max: 3 }), peak: fc.constantFrom(...PEAK_IDS.slice(0, 8)) }),
    fc.record({ kind: fc.constant("rate"), n: fc.integer({ min: 0, max: 3 }), score: fc.integer({ min: 0, max: 46 }) }),
    fc.record({ kind: fc.constant("del"), n: fc.integer({ min: 0, max: 3 }) })), { minLength: 1, maxLength: 8 });
  const payload = (a, k) => {
    const T = "trip" + a.n + "x" + k;
    if (a.kind === "trip") return ["saveTrip", { trip: { id: T, start: a.date }, climbs: a.peaks.map(p => ({ id: T + p.slice(0, 4), person: "p1", peak: p, date: a.date })), force: true }];
    if (a.kind === "join") return ["joinTrip", { trip: T, climbs: [{ id: T + "j" + a.peak.slice(0, 4), person: "p3", peak: a.peak, date: "" }] }];
    if (a.kind === "rate") return ["saveRating", { rating: { id: "rate" + a.n + "x" + k, flavor: "f-mint-chip", person: "p1", score: a.score } }];
    return ["deleteTrip", { id: T }];
  };
  const snapshot = w => JSON.stringify(["Trips", "Climbs", "Ratings", "Notes"].map(t => w.sheets[t].rows.map(r => r.filter((v, i) => !/_at$/.test(w.sheets[t].rows[0][i] || ""))).map(r => r.join("|")).sort()));
  let k = 0;
  check("server: every change can be sent twice (or three times) with the same result as once",
    fc.property(actionArb, fc.array(fc.integer({ min: 1, max: 3 }), { minLength: 8, maxLength: 8 }), (acts, times) => {
      k++;
      const once = makeWorld(), many = makeWorld();
      const [ta1, ta3] = [once.signIn("ash@x.com"), once.signIn("cedar@x.com")], [tb1, tb3] = [many.signIn("ash@x.com"), many.signIn("cedar@x.com")];
      acts.forEach((a, i) => { const [act, p] = payload(a, k); const tok = act === "joinTrip" ? [ta3, tb3] : [ta1, tb1];
        once.call(act, p, tok[0]); for (let j = 0; j < times[i]; j++) many.call(act, p, tok[1]); });
      return snapshot(once) === snapshot(many); }), { runs: 60 });
}


// ---------- The phone's outbox vs the server, on a bad connection (async, so it runs last) ----------
// Bugs guarded: saves that hung on weak signal (Dec 8 2026 critique F1), resends after a lost answer.
// Hidden rule checked: what the phone shows right after a change (its own guess) is exactly what it shows after it
// next downloads the sheet. If not, things would jump or vanish on the next app open.
async function outboxProperty() {
  const project = st => JSON.stringify({
    trips: st.trips.map(t => [t.id, t.start || "", t.deleted || "", t.title || ""]).sort(),
    climbs: st.climbs.map(c => [c.id, c.trip, c.person, c.peak, c.date || "", c.deleted || ""]).sort(),
    ratings: st.ratings.map(r => [r.id, r.person, r.flavor, String(r.score), r.deleted || ""]).sort(),
    notes: st.notes.filter(n => n.deleted !== "Y").map(n => [n.id, n.trip, n.person, n.text || "", n.snack || "", n.gear || ""]).sort() });
  const net = fc.constantFrom("ok", "ok", "ok", "lost-before", "lost-after");
  const step = fc.oneof(
    fc.record({ kind: fc.constant("new"), peaks: fc.subarray(PEAK_IDS.slice(0, 6), { minLength: 1, maxLength: 3 }), date: fc.constantFrom("2026-01-02", "2026-07-04"), title: fc.string({ maxLength: 8 }), net, force: fc.boolean(),
      note: fc.option(fc.record({ text: fc.constantFrom("", "Great day", " "), snack: fc.constantFrom("", "Pretzels"), gear: fc.constantFrom("", "Spikes") })) }),
    fc.record({ kind: fc.constant("edit"), pick: fc.nat(), drop: fc.nat(), title: fc.string({ maxLength: 8 }), net }),
    fc.record({ kind: fc.constant("join"), pick: fc.nat(), peak: fc.constantFrom(...PEAK_IDS.slice(0, 6)), net }),
    fc.record({ kind: fc.constant("del"), pick: fc.nat(), net }),
    fc.record({ kind: fc.constant("rate"), pick: fc.nat(), score: fc.oneof(fc.integer({ min: 0, max: 46 }), fc.constant("")), net }));
  let run = 0, refused = 0;
  await fc.assert(fc.asyncProperty(fc.array(step, { minLength: 1, maxLength: 10 }), async steps => {
    run++;
    const w = makeWorld(), token = w.signIn("ash@x.com"), store = {}; let mode = "ok";
    const ctx = { PB_CONFIG: { API_URL: "https://x" }, location: { search: "" }, navigator: { onLine: true, platform: "t" }, console,
      window: { addEventListener() {} }, setInterval() {}, setTimeout() { return 0; }, clearTimeout() {}, AbortController: undefined,
      localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
      U: { newId: () => "id" + (run * 1000 + (++idn)) }, JSON, Object, Promise, Date, Array, String, Math };
    let idn = 0;
    ctx.fetch = (url, o) => { const b = JSON.parse(o.body);
      if (mode === "lost-before") return Promise.reject(new Error("no signal"));
      const res = w.call(b.action, b.payload, b.token);
      if (mode === "lost-after") return Promise.reject(new Error("answer lost"));
      return Promise.resolve({ json: () => Promise.resolve(res) }); };
    store["pb.token"] = JSON.stringify(token); store["pb.me"] = JSON.stringify("p1");
    vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, "js/data.js"), "utf8") + ";this.Data = Data;", ctx);
    const D = ctx.Data; D.load(); await D.refresh();
    const mine = () => D.state.trips.filter(t => t.deleted !== "Y" && t.status !== "plan");
    for (const s of steps) {
      mode = s.net; const trips = mine(), t = trips.length ? trips[s.pick % trips.length] : null;
      if (s.kind === "new") { const id = ctx.U.newId();
        await D.send("saveTrip", { trip: { id, start: s.date, end: "", title: s.title }, climbs: s.peaks.map(p => ({ id: ctx.U.newId(), person: "p1", peak: p, date: s.date })), known: [], force: s.force,
          note: s.note ? Object.assign({ id: ctx.U.newId(), person: "p1" }, s.note) : undefined }); }
      if (s.kind === "edit" && t) { const cs = D.state.climbs.filter(c => c.trip === t.id && c.deleted !== "Y"); if (cs.length < 2) continue;
        const keep = cs.filter((c, i) => i !== s.drop % cs.length);
        await D.send("saveTrip", { trip: { id: t.id, start: t.start, end: t.end || "", title: s.title }, climbs: keep.map(c => ({ id: c.id, person: c.person, peak: c.peak, date: c.date })), known: cs.map(c => c.id) }); }
      if (s.kind === "join" && t) await D.send("joinTrip", { trip: t.id, climbs: [{ id: ctx.U.newId(), person: "p1", peak: s.peak, date: t.start }] });
      if (s.kind === "del" && t) await D.send("deleteTrip", { id: t.id });
      if (s.kind === "rate") await D.send("saveRating", { rating: { id: "rt" + (s.pick % 3) + "x" + run, flavor: "f-mint-chip", person: "p1", score: String(s.score), trip: "", date: "" } });
    }
    mode = "ok";
    for (let i = 0; i < 20 && D.pending().filter(x => !x.held).length; i++) await D.flush();
    for (let i = 0; i < 5; i++) await new Promise(r => setImmediate(r)); // let any background refresh land
    const bad = D.takeNotices().filter(n => !n.retry && n.result.code !== "duplicate"); refused += bad.length;
    if (process.env.SHOW) bad.forEach(n => console.log("refused:", n.item.action, n.result.error));
    const guess = project(D.state); await D.refresh(); const truth = project(D.state);
    if (guess !== truth && process.env.SHOW) console.log("phone showed  " + guess + "\nsheet+outbox  " + truth);
    if (guess !== truth) throw new Error("phone showed " + guess + "\n   but the sheet + its outbox say " + truth);
    return true;
  }), { numRuns: +process.env.RUNS || 150, seed: 46 });
  return refused;
}

(async () => {
  try { const refused = await outboxProperty();
    // Known problem: a change to a trip that is still waiting on the "Already logged, join it?" question is sent
    // ahead of it and refused ("That trip is gone"). The phone says "Not saved" and puts the change back, so nothing
    // is silently wrong, but the change is lost. Shrunk example: log Whiteface Jul 4; log it again (question
    // pops up, not answered yet); add Marcy to that second trip -> refused.
    if (refused) { known++; console.log("KNOWN PROBLEM: outbox: no change is refused when the person did nothing wrong (" + refused + " refusals in the random runs)"); }
    else { fails++; console.log("FIXED? (was a known problem): outbox refusals"); } } catch (e) { fails++; console.log("FAIL: outbox: what the phone shows matches the sheet after sending\n", e.message.split("\n").filter(l => /Counterexample|phone showed|sheet \+|Got /.test(l)).join("\n")); }
  console.log(fails ? fails + " FAILED" : "ALL GOOD" + (known ? ` (${known} known problems listed above, see tests/INVARIANTS.md)` : ""));
process.exit(fails ? 1 : 0);
})();
