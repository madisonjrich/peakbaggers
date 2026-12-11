// Runs the real apps-script/*.gs files against a FAKE in-memory spreadsheet.
// Run: node tests/server-test.js   (prints ALL GOOD or the failures)
// What it can't prove: real Google behavior (email delivery, the apostrophe text rule). See docs/SETUP.md checks.
const fs = require("fs"), vm = require("vm"), crypto = require("crypto"), path = require("path");

function makeWorld() {
  const sheets = {}, sent = [], props = {}, drive = {};
  function Sheet(name) {
    const rows = [];
    const api = {
      rows, getDataRange: () => ({ getValues: () => rows.map(r => r.slice()) }),
      getLastColumn: () => Math.max(0, ...rows.map(r => r.length)), getLastRow: () => rows.length,
      getMaxRows: () => 1000, getMaxColumns: () => 26,
      appendRow: line => { rows.push(line.map(store)); },
      getRange: (r, c, nr, nc) => ({
        getValues: () => rows.slice(r - 1, r - 1 + (nr || 1)).map(x => x.slice(c - 1, c - 1 + (nc || 1))),
        setValues: v => { v.forEach((line, i) => line.forEach((val, j) => { (rows[r - 1 + i] = rows[r - 1 + i] || [])[c - 1 + j] = store(val); })); },
        setNumberFormat: () => {}, getFormula: () => ""
      }),
      setFrozenRows: () => {}, deleteRow: r => rows.splice(r - 1, 1), insertRowsAfter: () => {}
    };
    return api;
  }
  // Like Sheets: a leading apostrophe means "text" and is not kept in the value.
  const store = v => (typeof v === "string" && v[0] === "'") ? v.slice(1) : v;
  const ctx = {
    console,
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = Sheet(n)) }), flush() {} },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: "sha256" }, Charset: { UTF_8: "utf8" },
      computeDigest: (alg, text) => Array.from(crypto.createHash("sha256").update(text, "utf8").digest()).map(b => b > 127 ? b - 256 : b),
      getUuid: () => crypto.randomUUID(), formatDate: d => d.toISOString().slice(0, 10),
      base64Decode: b64 => Array.from(Buffer.from(b64, "base64")).map(b => b > 127 ? b - 256 : b),
      base64Encode: bytes => Buffer.from(bytes.map(b => b & 255)).toString("base64"),
      newBlob: (bytes, type, name) => ({ bytes, type, name })
    },
    Session: { getScriptTimeZone: () => "America/New_York", getEffectiveUser: () => ({ getEmail: () => "owner@x.com" }) },
    MailApp: { sendEmail: (to, subject, body) => sent.push({ to, subject, body }) },
    // Fake Google Drive: files kept in memory. Bytes are signed (-128..127) like in Apps Script.
    DriveApp: (() => {
      let n = 0; const file = (id) => ({ getId: () => id, getBlob: () => ({ getBytes: () => drive[id].bytes, getDataAsString: () => drive[id].text }), setTrashed: v => { drive[id].trashed = v; },
        getUrl: () => "https://docs.google.com/document/d/" + id + "/edit", getOwner: () => ({ getEmail: () => "owner@x.com" }),
        getEditors: () => (drive[id].editors || []).map(e => ({ getEmail: () => e })),
        addEditors: list => { drive[id].editors = (drive[id].editors || []).concat(list); },
        makeCopy: name => { const c = "doc" + (++n); drive[c] = { text: drive[id].text, name, editors: [] }; return file(c); } });
      const folder = { getId: () => "folder1", createFile: blob => { const id = "file" + (++n); drive[id] = { bytes: blob.bytes, name: blob.name, trashed: false }; return file(id); } };
      return { createFolder: () => folder, getFolderById: () => folder,
        getFileById: id => { if (!drive[id]) throw new Error("no file"); return file(id); } };
    })(),
    // Fake Docs: a doc's body is one run of text; findText / deleteText / insertText work on it like Apps Script's.
    DocumentApp: { openById: id => ({ getBody: () => ({ findText: pat => { const m = new RegExp(pat).exec(drive[id].text); return m && {
      getStartOffset: () => m.index, getEndOffsetInclusive: () => m.index + m[0].length - 1,
      getElement: () => ({ asText: () => ({ deleteText: (a, b) => { drive[id].text = drive[id].text.slice(0, a) + drive[id].text.slice(b + 1); },
        insertText: (a, v) => { drive[id].text = drive[id].text.slice(0, a) + v + drive[id].text.slice(a); } }) }) }; } }) }) },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
    Date, JSON, Math, String, Number, Array, Object, Error, parseInt
  };
  vm.createContext(ctx);
  const dir = path.join(__dirname, "..", "apps-script");
  fs.readdirSync(dir).filter(f => f.endsWith(".gs")).forEach(f => vm.runInContext(fs.readFileSync(path.join(dir, f), "utf8"), ctx, { filename: f }));
  ctx.setupSheets();
  const roster = [["p1", "ash@x.com", "Ash", "", "", "couple", "Y", "", "owner"], ["p2", "birch@x.com", "Birch", "", "", "couple", "Y", "", ""],
    ["p3", "Cedar@X.com", "Cedar", "", "", "", "Y", "", ""], ["p4", "", "Sprout", "", "", "", "Y", "p2", ""]];
  roster.forEach(r => sheets.Roster.appendRow(r));
  const call = (action, payload, token) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ action, payload, token }) } }).s);
  function signIn(email) {
    call("requestCode", { email });
    const code = sent[sent.length - 1].subject.match(/\d{6}/)[0];
    return call("verifyCode", { email, code, device: "test" }).token;
  }
  return { ctx, sheets, sent, call, signIn, drive, props };
}

let fails = 0;
const ok = (cond, what) => { if (!cond) { fails++; console.log("FAIL:", what); } };
const W = makeWorld(), { call, sent, drive, props } = W;

// --- Sign-in ---
ok(call("readAll", {}, "nope").code === "signin", "no token -> sign in");
ok(call("requestCode", { email: "stranger@x.com" }).ok && sent.length === 0, "stranger gets same answer but no email");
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
ok(call("saveTrip", { trip, climbs: [climbs[0]] }, t3).code === "forbidden", "non-member can't remove others' climbs");
ok(call("saveTrip", { trip: { id: "trip0001", title: "hijack" }, climbs: climbs.concat([{ id: "c0000003", person: "p3", peak: "marcy", date: "2026-09-12" }]) }, t3).code === "forbidden", "non-member can't save someone's trip");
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
ok(call("deleteTrip", { id: "trip0001" }, t3).ok, "member (after joining) may delete");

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

// --- Map routes (owner, Dec 11 2026): private file in Drive, crew only ---
{
  ok(call("getRoutes", {}, t3).ok === false, "routes: not set up yet says so");
  drive.routes1 = { text: JSON.stringify({ about: "x", routes: [{ group: "allen", name: "Allen", lines: [[44, -74, 44.1, -74.1]] }] }) };
  props.ROUTES_FILE = "routes1";
  const r = call("getRoutes", {}, t3);
  ok(r.ok && r.routes.length === 1 && r.routes[0].group === "allen", "routes: a signed-in member gets them");
  ok(call("getRoutes", {}, "bad-token").ok === false, "routes: refused without a session");
}

console.log(fails ? fails + " FAILED" : "ALL GOOD");
process.exit(fails ? 1 : 0);
