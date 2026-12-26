// Runs the real apps-script/*.gs files against a FAKE in-memory spreadsheet.
// Run: node tests/server-test.js   (prints ALL GOOD or the failures)
// What it can't prove: real Google behavior (email delivery, the apostrophe text rule). See docs/SETUP.md checks.
const fs = require("fs"), path = require("path"), vm = require("vm");
const { makeWorld } = require("./fake-google.js");

let fails = 0;
const ok = (cond, what) => { if (!cond) { fails++; console.log("FAIL:", what); } };
const W = makeWorld(), { call, sent, drive, props } = W;

// --- Sign-in ---
ok(call("readAll", {}, "nope").code === "signin", "no token -> sign in");
ok(call("requestCode", { email: "stranger@x.com" }).ok && sent.length === 0, "stranger gets same answer but no email");
ok(!W.sheets.Codes || !W.sheets.Codes.rows.some(r => r.includes("stranger@x.com")), "a stranger's request writes nothing to the sheet");
ok(call("requestCode", { email: "not an email" }).ok === false, "bad email refused");
call("requestCode", { email: "ASH@x.com " });
ok(sent.length === 1 && sent[0].to === "ash@x.com", "code emailed to roster member (case/space ignored)");
const code = sent[0].subject.match(/\d{6}/)[0];
const wrong = String((+code + 1) % 1000000).padStart(6, "0");
ok(call("verifyCode", { email: "ash@x.com", code: wrong }).code === "bad_code", "wrong code refused");
const t1 = call("verifyCode", { email: "ash@x.com", code }).token;
ok(/^[a-f0-9]{64}$/.test(t1), "right code gives a token");
ok(call("verifyCode", { email: "ash@x.com", code }).ok === false, "a code works only once");
ok(!W.sheets.Sessions.rows.some(r => r.includes(t1)), "token itself is not stored, only its hash");
// Brute force: 5 wrong tries locks the code
call("requestCode", { email: "birch@x.com" }); const bcode = sent[sent.length - 1].subject.match(/\d{6}/)[0];
for (let i = 0; i < 8; i++) call("verifyCode", { email: "birch@x.com", code: "000000" === bcode ? "111111" : "000000" });
ok(call("verifyCode", { email: "birch@x.com", code: bcode }).code === "bad_code", "locked after 8 wrong tries (even the right code fails)");
call("requestCode", { email: "birch@x.com" }); const bcode2 = sent[sent.length - 1].subject.match(/\d{6}/)[0];
ok(call("verifyCode", { email: "birch@x.com", code: bcode2 }).ok === false, "a new code does not reset the wrong-guess count");
for (let i = 0; i < 8; i++) call("requestCode", { email: "cedar@x.com" });
ok(call("requestCode", { email: "cedar@x.com" }).code === "slow_down", "code requests are rate limited");
// Strangers get the same answers as crew (no way to find out who is on the list)
for (let i = 0; i < 8; i++) call("requestCode", { email: "who@x.com" });
ok(call("requestCode", { email: "who@x.com" }).code === "slow_down", "stranger is rate limited the same way");
ok(call("verifyCode", { email: "who@x.com", code: "123456" }).error === call("verifyCode", { email: "ash@x.com", code: wrong }).error, "stranger's wrong code gets the same message");
ok(!sent.some(m => m.to === "who@x.com"), "stranger never gets an email");

const read = call("readAll", {}, t1);
ok(read.ok && read.data.me === "p1", "signed-in read works");
ok(!JSON.stringify(read.data.people).includes("@"), "read-all never includes emails");

// --- Trips ---
const trip = { id: "trip0001", start: "2026-09-12", title: "=HYPERLINK(\"http://evil\")" };
const climbs = [{ id: "c0000001", person: "p1", peak: "marcy", date: "2026-09-12" }, { id: "c0000002", person: "p2", peak: "marcy", date: "2026-09-12" }];
ok(call("saveTrip", { trip, climbs }, t1).ok, "owner saves a trip");
ok(W.sheets.Trips.rows[1][3] === "=HYPERLINK(\"http://evil\")", "formula-looking title stored as text (apostrophe stripped by Sheets)");
ok(call("saveTrip", { trip, climbs }, t1).ok, "saving the same trip again (retry) is fine");
ok(W.sheets.Climbs.rows.length === 3, "retry did not duplicate climbs");
// Cedar (p3) signs in
W.sent.length = 0; const t3 = (() => { W.ctx.upsert("Codes", { email: "cedar@x.com", sent: "0", window_start: "0" }, "email"); return W.signIn("cedar@x.com"); })();
ok(!!t3, "second member signs in");
const dupe = call("saveTrip", { trip: { id: "trip0002", start: "2026-09-12" }, climbs: [{ id: "c0000003", person: "p3", peak: "marcy", date: "2026-09-12" }] }, t3);
ok(dupe.code === "duplicate" && dupe.trip === "trip0001", "same date + peak is caught as a duplicate");
ok(call("saveTrip", { trip, climbs: [climbs[0]] }, t3).ok && W.sheets.Climbs.rows.some(r => r[0] === "c0000002" && r[5] !== "Y"),
  "anyone on the crew can fix a trip, but climbs their phone wasn't shown ('known') stay");
const before = JSON.stringify(W.sheets.Trips.rows[1]);
const join = call("joinTrip", { trip: "trip0001", climbs: [{ id: "c0000003", person: "p3", peak: "marcy", date: "2026-09-12" }] }, t3);
ok(join.ok && join.added === 1 && JSON.stringify(W.sheets.Trips.rows[1]) === before, "join adds my climb and leaves the trip's details alone");
ok(call("joinTrip", { trip: "trip0001", climbs: [{ id: "c0000003", person: "p3", peak: "marcy", date: "2026-09-12" }] }, t3).added === 0, "join retry adds nothing");
ok(call("joinTrip", { trip: "trip0001", climbs: [{ id: "c0000099", person: "p2", peak: "nye", date: "2026-09-12" }] }, t3).code === "forbidden", "can't join someone else onto a trip");
ok(call("joinTrip", { trip: "trip0001", climbs: [{ id: "c0000098", person: "p1", peak: "nye" }] }, t1).ok && W.sheets.Climbs.rows.filter(r => r[1] === "trip0001" && r[5] !== "Y").length === 4, "member's join keeps everyone's climbs");
// A member editing with an old copy (doesn't know about Cedar's climb) can't erase it
ok(call("saveTrip", { trip: { id: "trip0001", start: "2026-09-12", title: "edited" }, climbs, known: ["c0000001", "c0000002"] }, t1).ok, "member edits trip");
ok(W.sheets.Climbs.rows.some(r => r[0] === "c0000003" && r[5] !== "Y"), "edit doesn't remove a climb the editor never saw");
ok(W.sheets.Climbs.rows.some(r => r[0] === "c0000098" && r[5] !== "Y"), "climbs left off without being 'known' stay");
// Climb ids can't be reused to move or rewrite another trip's climb
ok(call("saveTrip", { trip: { id: "trip0100", start: "2026-10-10" }, climbs: [{ id: "c0000001", person: "p3", peak: "nye", date: "2026-10-10" }] }, t3).code === "forbidden", "can't steal a climb id from another trip");
ok(W.sheets.Climbs.rows.some(r => r[0] === "c0000001" && r[1] === "trip0001" && r[3] === "marcy"), "stolen climb is unchanged");
ok(call("saveTrip", { trip: { id: "trip0003", start: "2026-09-01" }, climbs: [{ id: "c0000004", person: "p1", peak: "nye", date: "2026-09-01" }] }, t3).code === "forbidden", "can't log a new trip only for someone else");
ok(call("saveTrip", { trip: { id: "trip0004", start: "2026-13-01" }, climbs: [{ id: "c0000005", person: "p3", peak: "nye", date: "2026-13-01" }] }, t3).ok === false, "bad month refused");
ok(call("saveTrip", { trip: { id: "trip0005", start: "2026-09-02" }, climbs: [{ id: "c0000006", person: "p3", peak: "pyramid", date: "2026-09-02" }] }, t3).ok === false, "non-46 peak refused");
ok(call("saveTrip", { trip: { id: "trip0001", start: "2026-09-12", title: "edited" }, climbs: [climbs[0], { id: "c0000003", person: "p3", peak: "marcy", date: "2026-09-12" }], known: ["c0000001", "c0000002", "c0000003"] }, t3).ok &&
  W.sheets.Climbs.rows.some(r => r[0] === "c0000002" && r[5] === "Y"), "anyone on the crew can take a friend's climb off a trip (a deliberate fix)");
ok(call("saveTrip", { trip: { id: "trip0001", start: "2026-09-12", title: "edited" }, climbs: climbs.concat([{ id: "c0000003", person: "p3", peak: "marcy", date: "2026-09-12" }]) }, t1).ok &&
  W.sheets.Climbs.rows.some(r => r[0] === "c0000002" && r[5] !== "Y"), "a climb taken off by mistake can be put back");
ok(call("saveTrip", { trip: { id: "trip0001", start: "2026-09-12" }, climbs: [{ id: "c0000001", person: "p3", peak: "marcy", date: "2026-09-12" }], known: [] }, t3).code === "forbidden" &&
  W.sheets.Climbs.rows.some(r => r[0] === "c0000001" && r[2] === "p1" && r[3] === "marcy"), "a trip member can't hand a friend's climb to someone else");
ok(call("saveTrip", { trip: { id: "trip0001", start: "2026-09-12" }, climbs: [{ id: "c0000001", person: "p1", peak: "nye", date: "2026-09-12" }], known: [] }, t3).code === "forbidden", "a trip member can't move a friend's climb to another peak");
ok(call("deleteTrip", { id: "trip0001" }, t3).code === "forbidden", "joining a trip doesn't let you delete it for everyone");
ok(call("deleteTrip", { id: "trip0001" }, t1).ok, "the trip's maker may delete it");

ok(call("saveTrip", { trip: { id: "trip0010", start: "2026-11-01" }, climbs: [{ id: "c0000010", person: "p3", peak: "nye", date: "2026-11-01" }],
  note: { id: "note0010", person: "p3", text: "+great day" } }, t3).ok && W.sheets.Notes.rows.some(r => r[0] === "note0010" && r[3] === "+great day"), "note saved with its trip, as text");
ok(call("saveTrip", { trip: { id: "trip0010" }, climbs: [{ id: "c0000010", person: "p3", peak: "nye", date: "2026-11-01" }],
  note: { id: "note0010", person: "p1", text: "overwrite" } }, t3).ok && !W.sheets.Notes.rows.some(r => r[3] === "overwrite"), "can't write a note as someone else via a trip");

// --- Planned trips (owner, Dec 9 2026, round 19) ---
ok(call("savePlan", { trip: { id: "plan0001", start: "2026-12-20", end: "2026-12-22", title: "Plan", plan: "marcy,gray", going: "p3,p1" } }, t3).ok, "member makes a plan for several days");
ok(call("readAll", {}, t1).data.trips.some(t => t.id === "plan0001" && t.status === "plan" && t.plan === "marcy,gray" && t.going === "p3,p1"), "plan saved with its peaks and who's going");
ok(call("savePlan", { trip: { id: "plan0002", start: "2026-12-20", plan: "marcy", going: "p1" } }, t3).code === "forbidden", "a plan has to include you");
ok(call("savePlan", { trip: { id: "plan0003", start: "2026-12-20", plan: "pyramid", going: "p3" } }, t3).ok === false, "non-46 peak refused in a plan");
ok(call("savePlan", { trip: { id: "plan0004", start: "2026-12-20", plan: "marcy", going: "p3,nobody1" } }, t3).ok === false, "plan with someone not on the Roster refused");
ok(call("savePlan", { trip: { id: "plan0005", start: "2026-12-22", end: "2026-12-20", plan: "marcy", going: "p3" } }, t3).ok === false, "plan ending before it starts refused");
ok(call("savePlan", { trip: { id: "trip0010", start: "2026-12-20", plan: "marcy", going: "p3" } }, t3).ok === false, "a logged trip can't be turned back into a plan");
ok(call("saveTrip", { trip: { id: "plan0001", start: "2026-12-20", end: "2026-12-22", title: "Plan", status: "" }, climbs: [{ id: "c0000301", person: "p3", peak: "marcy", date: "2026-12-20" }] }, t3).ok, "Start the trip log: a plan becomes a trip");
ok(call("readAll", {}, t1).data.trips.some(t => t.id === "plan0001" && t.status === ""), "logged plan is no longer a plan");
ok(call("savePlan", { trip: { id: "plan0006", start: "2026-12-27", plan: "dix", going: "p3" } }, t3).ok && call("deleteTrip", { id: "plan0006" }, t3).ok, "plan maker can delete their plan");

// --- Other trips: canoe, kayak, camping, backpacking (owner, Dec 15 2026; apps-script/OtherTrips.gs) ---
ok(call("saveOther", { trip: { id: "other001", start: "2025-08-10", end: "2025-08-13", title: "Paddle", kind: "canoe,camp,bogus", place: "=Lake", going: "p3,p1", others: "Sam", stayed: "Site 1\nSite 2" },
  note: { id: "onote001", person: "p3", text: "Loons all night" } }, t3).ok, "member logs an other trip with a note");
{
  const o = call("readAll", {}, t1).data.trips.find(t => t.id === "other001");
  ok(o && o.status === "other" && o.kind === "canoe,camp" && o.going === "p3,p1" && o.stayed === "Site 1\nSite 2", "other trip saved: status, known kinds only, who went, stayed");
  ok(o && o.place === "=Lake", "other trip's place saved as typed (stored as text, not a formula)");
  ok(W.sheets.Notes.rows.some(r => r[0] === "onote001" && r[1] === "other001"), "other trip's note saved with it");
}
ok(call("saveOther", { trip: { id: "other006", start: "2024-10-05", kind: "hike", going: "p3", bonus: "owls-head-mountain-2781,BAD KEY,owls-head-mountain-2781" } }, t3).ok &&
  call("readAll", {}, t3).data.trips.some(t => t.id === "other006" && t.bonus === "owls-head-mountain-2781" && t.kind === "hike"), "other trip keeps its bonus-list peaks (good keys, once each)");
ok(call("saveOther", { trip: { id: "other002", start: "2025-08-10", kind: "kayak", going: "p1" } }, t3).code === "forbidden", "a new other trip has to include you");
ok(call("saveOther", { trip: { id: "other003", start: "2025-08-10", kind: "kayak", going: "" } }, t3).ok === false, "other trip with nobody refused");
ok(call("saveOther", { trip: { id: "other004", start: "2025-08-10", kind: "kayak", going: "p3,nobody1" } }, t3).ok === false, "other trip with someone not on the Roster refused");
ok(call("saveOther", { trip: { id: "other005", start: "2025-08-12", end: "2025-08-10", going: "p3" } }, t3).ok === false, "other trip ending before it starts refused");
ok(call("saveOther", { trip: { id: "trip0010", start: "2025-08-10", going: "p3" } }, t3).ok === false, "a 46 trip can't be turned into an other trip");
ok(call("saveTrip", { trip: { id: "other001", start: "2025-08-10" }, climbs: [{ id: "c0000401", person: "p3", peak: "marcy", date: "2025-08-10" }] }, t3).ok === false, "an other trip can't get climbs (saveTrip)");
ok(call("joinTrip", { trip: "other001", climbs: [{ id: "c0000402", person: "p3", peak: "marcy" }] }, t3).ok === false, "an other trip can't get climbs (joinTrip)");
ok(call("editTrip", { id: "other001", title: "Paddle 2", stayed: "Site 3" }, t1).ok &&
  call("readAll", {}, t1).data.trips.some(t => t.id === "other001" && t.title === "Paddle 2" && t.kind === "canoe,camp"), "card edits work on an other trip and keep its kind");
ok(call("saveOther", { trip: { id: "other001", start: "2025-08-10", title: "Paddle 3", kind: "canoe", going: "p1" } }, t1).ok, "anyone on the crew can fix a saved other trip");
ok(call("deleteTrip", { id: "other001" }, t1).ok, "someone who went can delete an other trip");
// --- Linked trips and bonus peaks on a 46 hike (owner, Dec 17 2026: a fire tower on the same weekend) ---
ok(call("saveTrip", { trip: { id: "trip0020", start: "2025-07-12", bonus: "owls-head-mountain-2781,BAD KEY" }, climbs: [{ id: "c0000020", person: "p3", peak: "marcy", date: "2025-07-12" }] }, t3).ok &&
  call("readAll", {}, t3).data.trips.some(t => t.id === "trip0020" && t.bonus === "owls-head-mountain-2781"), "a 46 hike keeps its bonus-list peaks (good keys only)");
ok(call("saveTrip", { trip: { id: "trip0020", start: "2025-07-12" }, climbs: [{ id: "c0000020", person: "p3", peak: "marcy", date: "2025-07-12" }] }, t3).ok &&
  call("readAll", {}, t3).data.trips.some(t => t.id === "trip0020" && t.bonus === "owls-head-mountain-2781"), "saving a 46 hike without bonus keeps its bonus peaks (older phones)");
ok(call("savePlan", { trip: { id: "plan0020", start: "2027-01-02", plan: "dix", going: "p3" } }, t3).ok &&
  call("saveOther", { trip: { id: "other010", start: "2025-07-13", kind: "hike", going: "p3", links: "trip0020,other010,plan0020,nosuch99" } }, t3).ok, "other trip saved with links");
{
  const tr = call("readAll", {}, t3).data.trips, a = tr.find(t => t.id === "other010"), b = tr.find(t => t.id === "trip0020");
  ok(a && a.links === "trip0020" && b && b.links === "other010", "a link is written on both trips; itself, a plan and unknown ids are dropped");
}
ok(call("editTrip", { id: "trip0020", links: "" }, t1).ok, "anyone on the crew can unlink from the other side");
{
  const tr = call("readAll", {}, t3).data.trips, a = tr.find(t => t.id === "other010"), b = tr.find(t => t.id === "trip0020");
  ok(a && a.links === "" && b && b.links === "", "unlinking clears both sides");
}
ok(call("editTrip", { id: "trip0020", bonus: "" }, t1).ok && call("readAll", {}, t3).data.trips.some(t => t.id === "trip0020" && t.bonus === ""), "bonus peaks can be taken off a 46 hike from the card");


// --- Notes, ratings, profile ---
ok(call("saveNote", { note: { id: "note0001", trip: "trip0001", person: "p1", text: "mine" } }, t1).ok, "write own note");
ok(call("saveNote", { note: { id: "note0001", trip: "trip0001", person: "p3", text: "changed" } }, t3).code === "forbidden", "can't edit someone else's note");
ok(call("saveRating", { rating: { id: "rate0001", flavor: "f-mint-chip", person: "p3", score: 47 } }, t3).ok === false, "score over 46 refused");
ok(call("saveRating", { rating: { id: "rate0001", flavor: "f-mint-chip", person: "p3", score: 46 } }, t3).ok, "score 46 ok");
ok(call("saveRating", { rating: { id: "rate0090", flavor: "f-mint-chip", person: "p3", score: 0 } }, t3).ok, "score 0 ok (a real, terrible score)");
ok(call("saveRating", { rating: { id: "rate0091", flavor: "f-mint-chip", person: "p3", score: -1 } }, t3).ok === false, "negative score refused");
// Dec 9 2026 (owner): anyone on the crew may rate and review for anyone; only the hiker can delete
ok(call("saveRating", { rating: { id: "rate0002", flavor: "f-mint-chip", person: "p1", score: 1, note: "Ash loved it" } }, t3).ok &&
  W.sheets.Ratings.rows.some(r => r[0] === "rate0002" && r[3] === "1" && r[6] === "Ash loved it" && r[7] === "p3"), "anyone can rate and review for someone else (and it records who)");
ok(call("saveRating", { rating: { id: "rate0002", flavor: "f-mint-chip", person: "p1", score: 1, deleted: "Y" } }, t3).code === "forbidden", "can't delete someone else's rating");
ok(call("saveRating", { rating: { id: "rate0004", flavor: "f-mint-chip", person: "nobody1", score: 3 } }, t3).ok === false, "rating for someone not on the Roster refused");
// Hiking Simulator finishes (owner, Dec 11 2026): saved for whoever is signed in, seen by everyone
ok(call("saveSimHike", { hike: { id: "sim00001", route: "cascade-and-porter", steps: 11600, date: "2026-12-11", person: "p1" } }, t3).ok &&
  call("readAll", {}, t1).data.simhikes.some(x => x.id === "sim00001" && x.person === "p3" && x.route === "cascade-and-porter"),
  "simulator finish saved for the signed-in person (not who the phone says) and everyone can read it");
ok(call("saveSimHike", { hike: { id: "sim00001", route: "cascade-and-porter", steps: 11600, date: "2026-12-11" } }, t3).ok &&
  W.sheets.SimHikes.rows.filter(r => r[0] === "sim00001").length === 1, "simulator finish sent twice = one row");
ok(call("saveSimHike", { hike: { id: "sim00002", route: "=HYPERLINK(1)", steps: 5, date: "" } }, t3).ok === false, "simulator route must be a plain id");
ok(call("saveSimHike", { hike: { id: "sim00003", route: "allen", steps: 0, date: "" } }, t3).ok === false, "simulator steps must be over 0");
// Live leaderboard (owner, Dec 18 2026): one row per hiker, their hike in progress, readable by everyone
ok(call("saveSimLive", { route: "allen", steps: 120, person: "p1" }, t3).ok && call("saveSimLive", { route: "allen", steps: 450 }, t3).ok &&
  W.sheets.SimLive.rows.filter(r => r[0] === "p3").length === 1 && call("getSimLive", {}, t1).live.some(x => x.person === "p3" && x.steps === "450" && x.route === "allen") &&
  call("readAll", {}, t1).data.simlive.some(x => x.person === "p3"),
  "live steps: one row per signed-in hiker (not who the phone says), updated in place, everyone can read them");
ok(call("saveSimLive", { route: "", steps: 0 }, t3).ok && call("getSimLive", {}, t1).live.some(x => x.person === "p3" && x.steps === "0"), "live steps back to 0 when the hike ends");
ok(call("saveSimLive", { route: "=HYPERLINK(1)", steps: 5 }, t3).ok === false && call("saveSimLive", { route: "allen", steps: -1 }, t3).ok === false &&
  call("saveSimLive", { route: "allen", steps: 1.5 }, t3).ok === false, "live steps: plain route id, whole number 0 or more");
// Simulator suggestions (owner, Dec 12 2026): saved to the owner's Suggestions tab, never sent back to phones
ok(call("saveSuggestion", { suggestion: { id: "sug00001", kind: "cheat", text: "=Jetpack" } }, t3).ok &&
  W.sheets.Suggestions.rows.some(r => r[0] === "sug00001" && r[1] === "p3" && r[2] === "cheat" && r[3] === "=Jetpack") &&
  call("readAll", {}, t1).data.suggestions === undefined, "suggestion saved as plain text for the owner, not shown in the app");
ok(call("saveSuggestion", { suggestion: { id: "sug00002", kind: "other", text: "x" } }, t3).ok === false, "suggestion kind must be accessory or cheat");
// Simulator developer mode (owner, Dec 12 2026): only the sheet's owner saves it; every phone reads it
const simCfg = { order: { gear: ["hat", "bandana"], codes: ["car"] }, rules: { hat: { by: "vpeaks", need: 2 } }, checkFrom: "p1", bikeBroken: ["p3"] };
ok(call("saveSimConfig", { config: simCfg }, t3).ok === false, "only the owner can save simulator settings");
ok(call("saveSimConfig", { config: simCfg }, t1).ok && call("readAll", {}, t3).data.simconfig.rules.hat.need === 2 &&
  call("readAll", {}, t3).data.canDev === false && call("readAll", {}, t1).data.canDev === true, "owner saves simulator settings; everyone reads them; only the owner may edit");
ok(call("saveSimConfig", { config: { rules: { hat: { by: "=1+1", need: 2 } } } }, t1).ok === false, "simulator rule must be steps / vpeaks / peaks");
ok(call("saveSimConfig", { config: { order: { gear: ["<script>"] } } }, t1).ok === false, "simulator order holds plain ids only");
// Dec 16 2026: new ideas put in the game, rewritten taglines, and people lists (sunglasses, bird and rock experts)
ok(call("saveSimConfig", { config: { live: ["yogamat"], tags: { yogamat: "  Namaste  " }, noShades: ["p3"], birds: ["p1"], rocks: ["p2"] } }, t1).ok &&
  (c => c.live[0] === "yogamat" && c.tags.yogamat === "Namaste" && c.noShades[0] === "p3" && c.birds[0] === "p1" && c.rocks[0] === "p2")(call("readAll", {}, t3).data.simconfig),
  "owner saves new ideas in the game, taglines and people lists");
ok(call("saveSimConfig", { config: { tags: { yogamat: "x".repeat(161) } } }, t1).ok === false, "a tagline is at most 160 characters");
// Dec 17 2026: simulator lines from the private SimLines tab (quotes from a show, never in the public code)
W.ctx.upsert("SimLines", { kind: "car", text: "  A line  " }, "text"); W.ctx.upsert("SimLines", { kind: "nope", text: "x" }, "text"); W.ctx.upsert("SimLines", { kind: "zip", text: "" }, "text");
ok((l => l.length === 1 && l[0].kind === "car" && l[0].text === "A line")(call("readAll", {}, t3).data.simlines), "simulator lines: only car / zip / zipat rows with words, trimmed");
W.ctx.upsert("SimLines", { kind: "name", text: "pillows: A test name" }, "text");
ok(call("readAll", {}, t3).data.simlines.some(l => l.kind === "name" && l.text === "pillows: A test name"), "simulator lines: kind name rows (an item's private display name) come through (owner, Dec 17 2026)");
ok(call("saveSimConfig", { config: { tags: { "<b>": "x" } } }, t1).ok === false, "taglines are keyed by plain item ids");
ok(call("saveSimConfig", { config: { birds: ["not an id!"] } }, t1).ok === false, "bird experts are Roster ids");
// Bonus-list ticks (owner, Dec 11 2026): one row per person + peak, untick keeps the row, only for yourself
ok(call("saveBonus", { tick: { id: "bon00001", person: "p3", peak: "ampersand-mountain-3352", on: "Y" } }, t3).ok &&
  call("readAll", {}, t1).data.bonus.some(x => x.person === "p3" && x.peak === "ampersand-mountain-3352" && x.on === "Y"), "bonus tick saved and everyone can read it");
ok(call("saveBonus", { tick: { id: "bon00002", person: "p3", peak: "ampersand-mountain-3352", on: "" } }, t3).ok &&
  W.sheets.Bonus.rows.filter(r => r[1] === "p3" && r[2] === "ampersand-mountain-3352").length === 1 &&
  W.sheets.Bonus.rows.some(r => r[0] === "bon00001" && r[3] === ""), "untick reuses the same row (one row per person + peak)");
ok(call("saveBonus", { tick: { id: "bon00003", person: "p1", peak: "ampersand-mountain-3352", on: "Y" } }, t3).code === "forbidden", "can't tick someone else's list");
ok(call("saveBonus", { tick: { id: "bon00004", person: "p3", peak: "=HYPERLINK(1)", on: "Y" } }, t3).ok === false, "bonus peak must be a plain key");
ok(call("saveBonus", { tick: { id: "bon00005", person: "p3", peak: "ampersand-mountain-3352", on: "yes" } }, t3).ok === false, "bonus on must be Y or blank");
// The date asked after a tick (owner, Dec 12 2026): kept with the tick, must be a real date, cleared on untick.
ok(call("saveBonus", { tick: { id: "bon00006", person: "p3", peak: "baker-mountain-2459", on: "Y", date: "2025-08-14" } }, t3).ok &&
  call("readAll", {}, t1).data.bonus.some(x => x.peak === "baker-mountain-2459" && x.date === "2025-08-14"), "bonus tick keeps its date");
ok(call("saveBonus", { tick: { id: "bon00007", person: "p3", peak: "baker-mountain-2459", on: "Y", date: "2025-02-30" } }, t3).ok === false, "bonus date must be a real date");
ok(call("saveBonus", { tick: { id: "bon00008", person: "p3", peak: "baker-mountain-2459", on: "", date: "2025-08-14" } }, t3).ok &&
  call("readAll", {}, t1).data.bonus.some(x => x.peak === "baker-mountain-2459" && x.on === "" && x.date === ""), "untick clears the date");
// Notes on bonus peaks (owner, Dec 15 2026): kept with the tick; a save without note/date keeps them; untick keeps the note.
ok(call("saveBonus", { tick: { id: "bon00030", person: "p3", peak: "jay-mountain-3586", on: "Y", date: "2025-09-01", note: "Windy ridge" } }, t3).ok &&
  call("readAll", {}, t1).data.bonus.some(x => x.peak === "jay-mountain-3586" && x.note === "Windy ridge" && x.date === "2025-09-01"), "bonus note saved with the tick");
ok(call("saveBonus", { tick: { id: "bon00031", person: "p3", peak: "jay-mountain-3586", on: "Y" } }, t3).ok &&
  call("readAll", {}, t1).data.bonus.some(x => x.peak === "jay-mountain-3586" && x.note === "Windy ridge" && x.date === "2025-09-01"), "a quick re-tick keeps the note and date");
ok(call("saveBonus", { tick: { id: "bon00032", person: "p3", peak: "jay-mountain-3586", on: "" } }, t3).ok &&
  call("readAll", {}, t1).data.bonus.some(x => x.peak === "jay-mountain-3586" && x.on === "" && x.date === "" && x.note === "Windy ridge"), "untick clears the date, keeps the note");
ok(call("saveBonus", { tick: { id: "bon00034", person: "p3", peak: "jay-mountain-3586", on: "Y", note: 5 } }, t3).ok === false, "bonus note must be text");
ok(call("saveBonus", { tick: { id: "bon00020", person: "p1", peak: "hurricane-mountain-3694", on: "Y" } }, t1).ok, "owner ticks a bonus peak");
ok(call("saveBonus", { tick: { id: "bon00020", person: "p3", peak: "noonmark-mountain-3556", on: "Y" } }, t3).code === "forbidden" &&
  call("readAll", {}, t1).data.bonus.some(x => x.id === "bon00020" && x.person === "p1" && x.on === "Y"), "can't overwrite someone else's tick by reusing its id");
ok(call("saveProfile", { person: "p3", trail: "Nutner", color: "#aa3322" }, t3).ok, "edit own trail name");
ok(call("saveProfile", { person: "p1", trail: "x" }, t3).code === "forbidden", "can't edit others' profile");
// Managed person: p2 manages p4 (a baby)
W.ctx.upsert("Codes", { email: "birch@x.com", sent: "0", window_start: "0", tries: "0" }, "email");
const t2 = W.signIn("birch@x.com");
ok(call("savePlan", { trip: { id: "plan0010", start: "2027-07-30", plan: "marcy", going: "p3", doc: "https://docs.google.com/document/d/x" } }, t3).ok &&
  call("readAll", {}, t1).data.trips.some(t => t.id === "plan0010" && t.doc === "https://docs.google.com/document/d/x"), "plan keeps its trip doc link");
// Trip doc made from the template when a plan has no link (TripDocs.gs).
drive.tpl = { text: "[Trip nickname] Dates: [first day] to [last day] Peaks: [peaks] Who: [names]", editors: [] };
props.TRIP_DOC_TEMPLATE = "tpl";
const made = call("savePlan", { trip: { id: "plan0012", start: "2027-07-30", end: "2027-08-01", title: "Big $1 trip", plan: "marcy,big-slide", going: "p3" } }, t3);
const madeId = made.doc && made.doc.split("/d/")[1].split("/")[0];
ok(made.ok && madeId && call("readAll", {}, t1).data.trips.some(t => t.id === "plan0012" && t.doc === made.doc), "plan with no link gets a trip doc");
ok(madeId && drive[madeId].text === "Big $1 trip Dates: Fri Jul 30, 2027 to Sun Aug 1, 2027 Peaks: Marcy, Big Slide Mountain Who: Nutner", "trip doc filled in: " + (madeId && drive[madeId].text));
ok(madeId && drive[madeId].editors.join() === "cedar@x.com" && drive.tpl.text.indexOf("[peaks]") >= 0, "trip doc shared with who's going; template untouched");
call("savePlan", { trip: { id: "plan0012", start: "2027-07-30", plan: "marcy", going: "p3,p1", doc: made.doc } }, t3);
ok(madeId && drive[madeId].editors.join() === "cedar@x.com,ash@x.com", "someone added to the plan gets the doc too");
drive.sheetfile = { type: "application/vnd.google-apps.spreadsheet", editors: [] };
drive.loosedoc = { type: "application/vnd.google-apps.document", editors: [] };
call("savePlan", { trip: { id: "plan0013", start: "2027-07-30", plan: "marcy", going: "p3", doc: "https://docs.google.com/document/d/sheetfile/edit" } }, t3);
call("savePlan", { trip: { id: "plan0014", start: "2027-07-30", plan: "marcy", going: "p3", doc: "https://docs.google.com/document/d/loosedoc/edit" } }, t3);
ok(drive.sheetfile.editors.length === 0 && drive.loosedoc.editors.length === 0, "a pasted link never shares a file the app didn't make (e.g. the sheet)");
ok(call("savePlan", { trip: { id: "plan0012", start: "2027-07-30", plan: "marcy", going: "p2", doc: "https://evil.example/x" } }, t2).code === "forbidden", "can't take over someone's plan by listing yourself");
ok(call("saveTrip", { trip: { id: "plan0012", start: "2027-07-30" }, climbs: [{ id: "c0000700", person: "p2", peak: "marcy", date: "2027-07-30" }] }, t2).code === "forbidden", "can't turn someone's plan into your trip");
delete props.TRIP_DOC_TEMPLATE;
ok(call("savePlan", { trip: { id: "plan0011", start: "2027-07-30", plan: "marcy", going: "p3", doc: "javascript:alert(1)" } }, t3).ok === false, "non-https trip doc link refused");
ok(call("savePlan", { trip: { id: "plan0007", start: "2026-12-27", plan: "dix", going: "p3" } }, t3).ok && call("deleteTrip", { id: "plan0007" }, t2).code === "forbidden", "someone not going can't delete a plan");
ok(call("saveProfile", { person: "p4", trail: "Little Bean" }, t2).ok, "parent edits baby's profile");
ok(call("saveTrip", { trip: { id: "trip0019", start: "2026-10-01" }, climbs: [{ id: "c0000009", person: "p4", peak: "cascade", date: "2026-10-01" }] }, t2).ok, "parent logs a hike for the baby");
ok(call("bogus", {}, t2).ok === false, "unknown action refused");
ok(call("setupSheets", {}, t2).ok === false, "setup can't be called from the web");
// Removing someone from the Roster locks them out at once
W.sheets.Roster.rows[3][1] = "";
ok(call("readAll", {}, t3).code === "signin", "removed member is locked out");
ok(call("signOut", {}, t2).ok && call("readAll", {}, t2).code === "signin", "sign out ends the session");


// --- Input edge cases ---
W.sheets.Roster.rows[3][1] = "cedar@x.com"; // put Cedar back on the list
ok(!W.ctx.isDateText("2026-02-30") && !W.ctx.isDateText("2026-04-31") && W.ctx.isDateText("2028-02-29"), "real calendar days only");
ok(call("saveTrip", { trip: { id: "trip0200", start: "2026-09-05", end: "2026-09-01" }, climbs: [{ id: "c0000200", person: "p3", peak: "nye" }] }, t3).ok === false, "end before start refused");
[true, [5], "0x10", "1e1", "46 ", 47, 1.5, -1].forEach(v => {
  let threw = false; try { W.ctx.score(v); } catch (e) { threw = true; } ok(threw, "score " + JSON.stringify(v) + " refused");
});
["=1", " =1", "\t=1", "\uFEFF=1", "\uFF1D1", "'Twas", "@x", "-1", "+1"].forEach(v => ok(W.ctx.safeCell(v)[0] === "'", "guarded: " + JSON.stringify(v)));
ok(W.ctx.safeCell("Normal note") === "Normal note", "plain text untouched");
ok(call("saveFlavor", { flavor: { id: "f-mint-chip", name: "fake" } }, t3).ok === false, "crew can't take a Stewart's flavor id");
ok(call("saveFlavor", { flavor: { id: "f-crew-pistachio", name: "Pistachio" } }, t3).ok, "crew flavor saved");
// Profile: changing the trail name doesn't touch (or validate) the color typed by hand in the sheet
W.ctx.upsert("Roster", { id: "p3", color: "red" });
ok(call("saveProfile", { person: "p3", trail: "Nutner" }, t3).ok, "trail name saves even if the sheet color is hand-typed");
// A note emptied in the trip form is deleted
call("saveTrip", { trip: { id: "trip0300", start: "2026-11-02" }, climbs: [{ id: "c0000300", person: "p3", peak: "dial" }], note: { id: "note0300", person: "p3", text: "oops" } }, t3);
call("saveTrip", { trip: { id: "trip0300", start: "2026-11-02" }, climbs: [{ id: "c0000300", person: "p3", peak: "dial" }], known: ["c0000300"], note: { id: "note0300", person: "p3", text: "" } }, t3);
ok(W.sheets.Notes.rows.some(r => r[0] === "note0300" && r[5] === "Y"), "emptied note is deleted");
// Unreadable session date = expired
const t9 = (() => { W.ctx.upsert("Codes", { email: "birch@x.com", sent: "0", window_start: "0", tries: "0" }, "email"); return W.signIn("birch@x.com"); })();
W.sheets.Sessions.rows.forEach(r => { if (r[1] === "p2") r[3] = "garbage"; });
ok(call("readAll", {}, t9).code === "signin", "session with unreadable date is refused");
// Server problems are "error" (phone retries); bad input is "bad" (phone stops)
ok(call("saveTrip", { trip: { id: "x" } }, t3).code === "bad", "bad input says bad");

// --- PEAK_IDS on the server match data/peaks.js ---
const pk = {}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "data", "peaks.js"), "utf8"), pk);
ok(JSON.stringify(pk.PEAKS.map(p => p.id).sort()) === JSON.stringify(W.ctx.PEAK_IDS.slice().sort()), "server peak list matches data/peaks.js");

// --- 46er patches from the owner's Drive (never in the repo) ---
{
  ok(call("getPatch", { name: "peak-marcy" }, t1).code === "gone", "peak patches: not set up yet says so");
  W.ctx.PropertiesService.getScriptProperties().setProperty("PATCH_PEAKS_FOLDER", "folder1");
  W.ctx.DriveApp.getFolderById("folder1").createFile({ bytes: [1, 2, 3], type: "image/webp", name: "marcy.webp" });
  const g = call("getPatch", { name: "peak-marcy" }, t1);
  ok(g.ok && g.type === "image/webp" && g.data === Buffer.from([1, 2, 3]).toString("base64"), "a peak's patch loads from the patch folder");
  ok(call("getPatch", { name: "peak-dix" }, t1).code === "gone", "a missing peak patch says so");
  ok(call("getPatch", { name: "bonus-saranac-6" }, t1).code === "gone", "bonus patches: not set up yet says so");
  W.ctx.DriveApp.getFolderById("folder2").createFile({ bytes: [4, 5], type: "image/png", name: "saranac-6.png" });
  W.drive.bp1 = { folder: true, name: "Bonus patches" };
  ok(call("getPatch", { name: "bonus-saranac-6" }, t1).ok && W.ctx.PropertiesService.getScriptProperties().getProperty("BONUS_PATCHES_FOLDER") === "bp1",
    "bonus patches: with no Script Property, the Drive folder named Bonus patches is found and remembered");
  const bp = call("getPatch", { name: "bonus-saranac-6" }, t1);
  ok(bp.ok && bp.type === "image/png" && bp.data === Buffer.from([4, 5]).toString("base64"), "a bonus list's patch loads (png too)");
  ok(call("getPatch", { name: "bonus-adk-9" }, t1).code === "gone" && call("getPatch", { name: "bonus-../x" }, t1).ok === false, "missing or odd bonus patch refused");
  ok(call("getPatch", { name: "peak-../x" }, t1).ok === false && call("getPatch", { name: "other" }, t1).ok === false, "odd patch names refused");
}

// --- Personal peak photos ---
{
  const jpeg = n => Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]), Buffer.alloc(n, 7)]).toString("base64");
  const s1 = call("savePhoto", { person: "p3", peak: "marcy", jpeg: jpeg(5000) }, t3);
  ok(s1.ok && s1.photo.file && W.drive[s1.photo.file], "member saves own photo; it goes to Drive");
  ok(call("readAll", {}, t1).data.photos.some(x => x.person === "p3" && x.peak === "marcy"), "photo is listed for the crew");
  const g = call("getPhoto", { file: s1.photo.file }, t1);
  ok(g.ok && g.jpeg === jpeg(5000), "another member can load it");
  ok(call("getPhoto", { file: "some-other-drive-file" }, t1).ok === false, "only listed photos can be read (no other Drive file)");
  ok(call("savePhoto", { person: "p4", peak: "marcy", jpeg: jpeg(5000) }, t3).code === "forbidden", "can't add a photo for someone you don't log for");
  ok(call("savePhoto", { person: "p4", peak: "marcy", jpeg: jpeg(5000) }, t1).ok, "owner can add one for anyone");
  ok(call("savePhoto", { person: "p3", peak: "nope", jpeg: jpeg(5000) }, t3).ok === false, "bad peak refused");
  ok(call("savePhoto", { person: "p3", peak: "dix", jpeg: Buffer.from("<html>not a photo</html>".repeat(10)).toString("base64") }, t3).ok === false, "non-JPEG refused");
  ok(call("savePhoto", { person: "p3", peak: "dix", jpeg: jpeg(460000) }, t3).ok === false, "too-big photo refused");
  ok(call("savePhoto", { person: "p3", peak: "dix", jpeg: "not base64 <script>" }, t3).ok === false, "garbage refused");
  ok(call("saveNote", { note: { id: "n-big", trip: "trip0001", person: "p3", text: "x".repeat(250000) } }, t3).error === "Too much data in one request.", "only photos may be big requests");
  // Bonus-peak photos (owner, Dec 15 2026): many per peak, peak "b-<key>", removed by id, notes only by their hiker
  const b1 = call("savePhoto", { person: "p3", bonus: "jay-mountain-3586", jpeg: jpeg(5000) }, t3);
  const b2 = call("savePhoto", { person: "p3", bonus: "jay-mountain-3586", jpeg: jpeg(5100) }, t3);
  ok(b1.ok && b2.ok && b1.photo.id !== b2.photo.id && b1.photo.peak === "b-jay-mountain-3586" && !b1.photo.trip &&
    call("readAll", {}, t1).data.photos.filter(x => x.peak === "b-jay-mountain-3586").length === 2, "two bonus-peak photos, both kept");
  ok(call("savePhoto", { person: "p3", bonus: "=HYPERLINK(1)", jpeg: jpeg(5000) }, t3).ok === false, "bonus photo key must be plain");
  ok(call("savePhoto", { person: "p1", bonus: "jay-mountain-3586", jpeg: jpeg(5000) }, t3).code === "forbidden", "can't add a bonus photo for someone else");
  ok(call("savePhotoCaption", { id: b1.photo.id, caption: "Summit" }, t3).ok, "hiker writes a note on their bonus photo");
  const tb = (() => { W.ctx.upsert("Codes", { email: "birch@x.com", sent: "0", window_start: "0", tries: "0" }, "email"); return W.signIn("birch@x.com"); })();
  ok(call("savePhotoCaption", { id: b1.photo.id, caption: "Mine" }, tb).code === "forbidden", "others can't write on it");
  ok(call("deletePhoto", { id: b1.photo.id }, t3).ok &&
    call("readAll", {}, t1).data.photos.filter(x => x.peak === "b-jay-mountain-3586").length === 1, "bonus photo removed by id");
  const s2 = call("savePhoto", { person: "p3", peak: "marcy", jpeg: jpeg(6000) }, t3);
  ok(s2.ok && s2.photo.file !== s1.photo.file && W.drive[s1.photo.file].trashed, "replacing a photo trashes the old file");
  ok(call("readAll", {}, t1).data.photos.filter(x => x.person === "p3" && x.peak === "marcy").length === 1, "still one photo per person per peak");
  ok(call("deletePhoto", { person: "p3", peak: "marcy" }, t1).ok, "owner can remove it");
  ok(!call("readAll", {}, t1).data.photos.some(x => x.person === "p3" && x.peak === "marcy") && W.drive[s2.photo.file].trashed, "removed photo is gone and trashed");
  ok(call("getPhoto", { file: s2.photo.file }, t1).ok === false, "removed photo can't be loaded");
  ok(call("deletePhoto", { person: "p4", peak: "marcy" }, t3).code === "forbidden", "can't remove someone else's photo");
  // Profile pictures (peak "profile") and trip photos (owner, Dec 9 2026)
  const pr = call("savePhoto", { person: "p3", peak: "profile", jpeg: jpeg(5000) }, t3);
  ok(pr.ok && pr.photo.peak === "profile", "member saves own profile picture");
  ok(call("savePhoto", { person: "p4", peak: "profile", jpeg: jpeg(5000) }, t3).code === "forbidden", "can't set someone else's profile picture");
  // Head cut-outs (peak "head") are PNGs; a JPEG is refused there, and a PNG anywhere else.
  const png = n => Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), Buffer.alloc(n)]).toString("base64");
  const hd = call("savePhoto", { person: "p3", peak: "head", jpeg: png(3000) }, t3);
  ok(hd.ok && hd.photo.peak === "head", "member saves own head cut-out (PNG)");
  ok(!call("savePhoto", { person: "p3", peak: "head", jpeg: jpeg(3000) }, t3).ok, "head cut-out must be a PNG");
  ok(!call("savePhoto", { person: "p3", peak: "profile", jpeg: png(3000) }, t3).ok, "profile picture must be a JPEG");
  // Ready-made heads (owner, Dec 11 2026): a Drive folder (Script Property HEADS_FOLDER) of "<first name> - ....png" files.
  ok(call("listHeads", { person: "p3" }, t3).heads.length === 0, "no heads folder set up: empty list");
  W.props.HEADS_FOLDER = "heads1";
  const bytes = Array.from(Buffer.from(png(2000), "base64")).map(b => b > 127 ? b - 256 : b);
  W.drive.hc1 = { name: "Cedar - IMG_1.png", type: "image/png", parent: "heads1", bytes };
  W.drive.hc2 = { name: "cedar - IMG_2.png", type: "image/png", parent: "heads1", bytes };
  W.drive.hb1 = { name: "Birch - IMG_1.png", type: "image/png", parent: "heads1", bytes };
  W.drive.hcj = { name: "Cedar - notes.jpg", type: "image/jpeg", parent: "heads1", bytes };
  W.drive.hx1 = { name: "Cedar - IMG_9.png", type: "image/png", parent: "elsewhere", bytes };
  const lh = call("listHeads", { person: "p3" }, t3);
  ok(lh.ok && JSON.stringify(lh.heads) === JSON.stringify(["hc1", "hc2"]), "lists only that hiker's PNGs from the heads folder " + JSON.stringify(lh));
  // "Everyone - ..." heads (the notebook doodles, owner Dec 15 2026) are offered to every hiker, and can be picked.
  W.drive.he1 = { name: "Everyone - Doodle.png", type: "image/png", parent: "heads1", bytes };
  ok(JSON.stringify(call("listHeads", { person: "p3" }, t3).heads) === JSON.stringify(["hc1", "hc2", "he1"]), "everyone's heads are listed too");
  ok(call("getHead", { person: "p3", file: "he1" }, t3).ok, "anyone can see an everyone head");
  ok(call("listHeads", { person: "p4" }, t3).code === "forbidden", "can't list heads for someone you don't log for");
  ok(call("getHead", { person: "p3", file: "hc1" }, t3).data === Buffer.from(bytes.map(b => b & 255)).toString("base64"), "gets one of their heads");
  ok(call("getHead", { person: "p3", file: "hb1" }, t3).code === "gone", "can't read someone else's head through your name");
  ok(call("getHead", { person: "p3", file: "hx1" }, t3).code === "gone", "can't read a file outside the heads folder");
  ok(call("getHead", { person: "p3", file: s1.photo.file }, t3).code === "gone", "can't read any other Drive file");
  const before = call("readAll", {}, t1).data.photos.filter(x => x.person === "p3" && x.peak === "head")[0];
  const pk1 = call("pickHead", { person: "p3", file: "hc2" }, t3);
  ok(pk1.ok && pk1.photo.peak === "head" && pk1.photo.file !== "hc2" && W.drive[pk1.photo.file], "picking copies it in as their head cut-out");
ok(W.drive[pk1.photo.file].type === "image/png" && W.drive[pk1.photo.file].parent === "folder1" && W.drive[pk1.photo.file].bytes === bytes, "the copy is the same PNG, in the photos folder");
W.drive.hc3 = { name: "Cedar - IMG_3.png", type: "image/png", parent: "heads1", bytes, trashed: true };
ok(call("getHead", { person: "p3", file: "hc3" }, t3).code === "gone", "a head in the Drive trash can't be read");
ok(call("getHead", { person: "p3", file: "../x" }, t3).code === "gone", "an odd file id is refused");
  ok(W.drive[before.file].trashed && !W.drive.hc2.trashed, "the old head goes to the trash; the ready-made one stays");
  ok(call("pickHead", { person: "p3", file: "hb1" }, t3).code === "gone", "can't pick someone else's head");
  ok(call("pickHead", { person: "p2", file: "hb1" }, t1).ok, "owner can pick for anyone");
  ok(call("pickHead", { person: "p3", file: "he1" }, t3).ok, "a hiker can pick an everyone head");
  const pt = call("saveTrip", { trip: { id: "trip0077", start: "2026-10-04" }, climbs: [{ id: "c0000199", person: "p3", peak: "cascade", date: "2026-10-04" }] }, t3); ok(pt.ok, "a trip for the photo tests " + JSON.stringify(pt));
  const tp1 = call("savePhoto", { person: "p3", trip: "trip0077", jpeg: jpeg(5000) }, t3);
  const tp2 = call("savePhoto", { person: "p3", trip: "trip0077", jpeg: jpeg(5100) }, t3);
  ok(tp1.ok && tp2.ok && tp1.photo.id !== tp2.photo.id && tp1.photo.trip === "trip0077", "trip photos: each one is kept (no replacing)");
  ok(call("readAll", {}, t1).data.photos.filter(x => x.trip === "trip0077").length === 2, "trip photos are listed for the crew");
  ok(call("savePhoto", { person: "p3", trip: "no-such-trip", jpeg: jpeg(5000) }, t3).ok === false, "photo for an unknown trip refused");
  ok(call("deletePhoto", { id: tp1.photo.id }, t3).ok && W.drive[tp1.photo.file].trashed, "uploader can remove their trip photo");
  ok(call("readAll", {}, t1).data.photos.filter(x => x.trip === "trip0077").length === 1, "the other trip photo stays");
  const tp3 = call("savePhoto", { person: "p4", trip: "trip0077", jpeg: jpeg(5000) }, t1);
  ok(call("deletePhoto", { id: tp3.photo.id }, t3).code === "forbidden", "can't remove someone else's trip photo");
}


// --- Trip card edits (owner, Dec 14 2026): nickname, stayed per night, hiking order, cover photo, photo captions ---
{
  const jpeg = n => Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]), Buffer.alloc(n, 7)]).toString("base64");
  const id = "trip0900", T = () => W.ctx.readTable("Trips").filter(r => r.id === id)[0];
  const cl = [{ id: "c0000901", person: "p1", peak: "street", date: "2026-10-01" }, { id: "c0000902", person: "p1", peak: "nye", date: "2026-10-01" }];
  ok(call("saveTrip", { trip: { id, start: "2026-10-01", end: "2026-10-02" }, climbs: cl }, t1).ok, "editTrip: a trip to edit");
  ok(call("editTrip", { id, title: "Big day", stayed: "Lean-to A\nLean-to B", order: "nye,nope,marcy,street,nye" }, t1).ok, "editTrip: member edits");
  ok(T().title === "Big day" && T().stayed === "Lean-to A\nLean-to B" && T().order === "nye,street", "editTrip: fields saved; order keeps only the trip's own peaks, once each");
  call("editTrip", { id, title: "Again" }, t1);
  ok(T().stayed === "Lean-to A\nLean-to B" && T().order === "nye,street" && T().start === "2026-10-01", "editTrip: fields not sent stay as they were");
  ok(call("editTrip", { id, title: "Fixed by a friend" }, t3).ok && T().title === "Fixed by a friend", "editTrip: anyone on the crew can fix a saved trip (owner, Dec 14 2026)");
  call("editTrip", { id, title: "Again" }, t1);
  ok(call("editTrip", { id, title: "x" }, "bad-token").ok === false, "editTrip: refused without a session");
  ok(call("editTrip", { id, cover: "trip--nope--1234" }, t1).ok === false, "editTrip: cover must be one of the trip's photos");
  const ph = call("savePhoto", { person: "p1", trip: id, jpeg: jpeg(5000) }, t1);
  ok(ph.ok && call("editTrip", { id, cover: ph.photo.id }, t1).ok && T().cover === ph.photo.id, "editTrip: cover set to a trip photo");
  ok(call("savePhotoCaption", { id: ph.photo.id, caption: "Summit lunch" }, t1).ok &&
    W.ctx.readTable("Photos").filter(r => r.id === ph.photo.id)[0].caption === "Summit lunch", "savePhotoCaption: saved");
  ok(call("savePhotoCaption", { id: ph.photo.id, caption: "x" }, "bad-token").ok === false, "savePhotoCaption: refused without a session");
  ok(call("saveTrip", { trip: { id, start: "2026-10-01", title: "Again" }, climbs: cl }, t1).ok && T().order === "nye,street" && T().cover === ph.photo.id,
    "saveTrip from an older phone (no order or cover sent) keeps them");
}

// --- Map routes (owner, Dec 11 2026): private file in Drive, crew only ---
{
  ok(call("getRoutes", {}, t3).ok === false, "routes: not set up yet says so");
  drive.routes1 = { text: JSON.stringify({ about: "x", routes: [{ group: "allen", name: "Allen", lines: [[44, -74, 44.1, -74.1]] }] }) };
  props.ROUTES_FILE = "routes1";
  const r = call("getRoutes", {}, t3);
  ok(r.ok && r.routes.length === 1 && r.routes[0].group === "allen", "routes: a signed-in member gets them");
  ok(call("getRoutes", {}, "bad-token").ok === false, "routes: refused without a session");
}

// --- Crew 3D (owner, Dec 26 2026): private 3D figures and placed photos, one Drive folder, crew only ---
{
  const ask = (name, t) => call("getCrew3d", { name }, t === undefined ? t3 : t);
  ok(ask("crew3d.json").code === "gone", "crew 3D: not set up yet says so");
  drive.c3d = { folder: true, name: "Crew 3D" }; drive.c3dA = { folder: true, name: "Crew 3D" };
  ok(ask("crew3d.json").code === "gone" && !props.CREW_3D_FOLDER, "crew 3D: two folders with that name = it doesn't guess");
  delete drive.c3dA; drive.c3dF = { name: "crew3d.json", parent: "c3d", text: JSON.stringify({ v: "a", photos: [1], scenes: [{ id: "mine", name: "é", who: ["p3"] }, { id: "theirs", who: ["p1"] }, { id: "nolist" }] }) };
  const r = ask("crew3d.json");
  const lists = t => JSON.parse(Buffer.from(ask("crew3d.json", t).data, "base64").toString());
  ok(r.ok && lists().photos.length === 1 && props.CREW_3D_FOLDER === "c3d", "crew 3D: a signed-in member gets a file; the folder is remembered");
  drive.secret = { name: "taxes.pdf", parent: "c3d", bytes: [1] };
  ok(["taxes.pdf", "", "../crew3d.json", "scene-.webp", "scene-A.webp", "crew3d.json.pdf"].every(n => !ask(n).ok), "crew 3D: only its own kinds of file names");
  // Only the scenes you're in, and nobody is told who else is
  ok(JSON.stringify(lists().scenes) === '[{"id":"mine","name":"é"}]' && JSON.stringify(lists(t1).scenes) === '[{"id":"theirs"}]', "crew 3D: the list has only your own scenes");
  ["mine", "theirs", "nolist"].forEach((s, i) => { drive["s" + i] = { name: "scene-" + s + ".webp", parent: "c3d", bytes: [7] }; });
  ok(ask("scene-mine.webp").ok && ask("scene-theirs.webp", t1).ok, "crew 3D: you get a scene you're in");
  ok(ask("scene-theirs.webp").code === "not_yours" && ask("scene-nolist.webp").code === "not_yours" && ask("scene-mine.webp", t1).code === "not_yours" && ask("scene-other.webp").code === "not_yours", "crew 3D: other scenes are refused, even asked for by name");
  delete drive.s0; ok(ask("scene-mine.webp").code === "gone", "crew 3D: a missing scene says so");
  ok(ask("crew3d.json", "bad-token").code === "signin" && ask("crew3d.json", "").code === "signin", "crew 3D: refused without a session");
}

// --- Automatic setupSheets after an automatic deploy (Setup.gs keepSheetsUpToDate) ---
{
  const before = props.SETUP_TABS;
  ok(before === JSON.stringify(W.ctx.TABS), "setup: remembers which tabs and columns it made");
  W.ctx.TABS.Notes.push("test_col"); // as if new code added a column
  ok(call("readAll", {}, t3).ok, "setup: requests still work while new columns are added");
  ok(W.sheets.Notes.rows[0].includes("test_col"), "setup: the first request after new code adds the new column");
  ok(props.SETUP_TABS === JSON.stringify(W.ctx.TABS), "setup: then remembers the new list (runs once, not every request)");
  W.ctx.TABS.Notes.pop();
}

// --- The test copy (apps-script/TestCopy.gs): a copied sheet can't email the crew, share docs or touch the live photos ---
{
  const T = makeWorld(), refuses = () => { try { T.ctx.setupTestCopy(); return false; } catch (e) { return /STOPPED/.test(e.message); } };
  const jpeg = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF]), Buffer.alloc(100)]).toString("base64");
  T.ctx.upsert("Trips", { id: "trip0009", start: "2026-09-12", status: "plan", plan: "marcy", going: "p2", doc: "https://docs.google.com/document/d/livedoc/edit" });
  T.drive.livephoto = { name: "p1-marcy.jpg", bytes: [1], parent: "livefolder" };
  T.ctx.upsert("Photos", { id: "p1--marcy", person: "p1", peak: "marcy", file: "livephoto" });
  T.signIn("birch@x.com");
  const was = JSON.stringify([T.sheets.Roster.rows, T.sheets.Sessions.rows]);
  ok(refuses(), "test copy: refuses to run on a sheet without TEST in its name");
  T.file.name = "Peak Baggers app TEST (private)";
  ok(refuses(), "test copy: refuses to run on a server that is already live");
  ok(JSON.stringify([T.sheets.Roster.rows, T.sheets.Sessions.rows]) === was && !T.props.TEST_APP, "test copy: a refused run changes nothing");
  Object.keys(T.props).forEach(k => delete T.props[k]); // a copied sheet comes without the Script Properties
  T.drive.tpl = { name: "Trip doc template (Peak Baggers)", text: "[Trip nickname] [names]" };
  T.ctx.setupTestCopy();
  ok(T.sheets.Sessions.rows.length === 1 && T.sheets.Codes.rows.length === 1, "test copy: everyone is signed out");
  ok(!JSON.stringify(T.sheets.Roster.rows).toLowerCase().includes("@x.com"), "test copy: no real email is left on the Roster");
  ok(T.props.TRIP_DOC_TEMPLATE === "tpl", "test copy: finds the trip doc template by name");
  ok(!T.ctx.readTable("Trips")[0].doc, "test copy: links to the crew's real trip docs are gone");
  T.sent.length = 0;
  const tk = T.signIn("p2@example.com"), own = T.signIn("p1@example.com");
  ok(!!tk && !!own && T.sent.length === 2 && T.sent.every(m => m.to === "owner@x.com" && /^TEST/.test(m.subject)), "test copy: every sign-in code goes to the owner");
  const plan = T.call("savePlan", { trip: { id: "trip0010", start: "2026-10-10", title: "Try", plan: "marcy", going: "p1,p2" } }, own);
  const docs = Object.values(T.drive).filter(d => d.editors);
  ok(plan.ok && docs.length === 1 && docs[0].editors.length === 0, "test copy: makes a trip doc but shares it with nobody");
  ok(T.call("savePhoto", { person: "p1", peak: "marcy", jpeg }, own).ok && !T.drive.livephoto.trashed, "test copy: replacing a photo leaves the live file alone");
  const mine = T.ctx.readTable("Photos").filter(r => r.id === "p1--marcy")[0].file;
  ok(T.call("deletePhoto", { person: "p1", peak: "marcy" }, own).ok && T.drive[mine].trashed, "test copy: its own photo files can be trashed");
  ok(JSON.parse(T.ctx.doGet().s).app === "peak-baggers TEST" && JSON.parse(W.ctx.doGet().s).app === "peak-baggers", "test copy: the server address says which one it is");
}

console.log(fails ? fails + " FAILED" : "ALL GOOD");
process.exit(fails ? 1 : 0);
