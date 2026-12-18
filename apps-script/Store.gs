// STORE: reading and writing sheet tabs as lists of records.
// Rows are found by id and columns by header name, so sorting or editing the sheet by hand is safe.

var TABS = {
  Roster:   ["id", "email", "name", "trail", "color", "team", "hiker", "managed_by", "role", "finish", "club_number", "tips"],
  Sessions: ["id", "person", "token_hash", "created", "last_used", "device"],
  Codes:    ["email", "code_hash", "expires", "tries", "sent", "window_start"],
  Trips:    ["id", "start", "end", "title", "stayed", "key", "keyLabel", "keyFor", "trails", "status", "plan", "going", "doc", "created_by", "updated_by", "updated_at", "deleted", "others", "order", "cover", "kind", "place", "bonus", "links"], // order, cover: Dec 14 2026 (apps-script/TripEdits.gs); kind, place, bonus: Dec 15 2026 (OtherTrips.gs); links: Dec 17 2026 (TripEdits.gs)
  Climbs:   ["id", "trip", "person", "peak", "date", "deleted"],
  Notes:    ["id", "trip", "person", "text", "updated_at", "deleted", "snack", "gear", "lessons", "leave"],
  Ratings:  ["id", "flavor", "person", "score", "trip", "date", "note", "updated_by", "updated_at", "deleted"],
  Flavors:  ["id", "name", "added_by", "added_at"],
  Photos:   ["id", "person", "peak", "trip", "file", "updated_at", "by", "deleted", "caption"], // caption: Dec 14 2026
  SimHikes: ["id", "person", "route", "steps", "date", "updated_at"], // Hiking Simulator finishes (apps-script/SimHikes.gs)
  SimLive:  ["person", "route", "steps", "updated_at"], // each hiker's simulator hike in progress, for the live leaderboard (apps-script/SimHikes.gs, Dec 18 2026)
  Bonus:    ["id", "person", "peak", "on", "updated_at", "date", "note"], // bonus-list ticks (apps-script/Bonus.gs); date added Dec 12 2026, note Dec 15 2026
  Suggestions: ["id", "person", "kind", "text", "updated_at"], // simulator suggestions, for the owner only (apps-script/Suggestions.gs)
  SimConfig: ["key", "value", "person", "updated_at"], // simulator developer-mode settings, owner only (apps-script/SimConfig.gs)
  SimLines: ["kind", "text"] // simulator speech-bubble lines the owner types in (car, zip, zipat); private, never in the public code (owner, Dec 17 2026)
};

function tab(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw userError("The sheet is missing the " + name + " tab. Run setupSheets once.");
  return sh;
}

// Reads a tab into [{header: "text"}], plus _row (sheet row number) for updates.
function readTable(name) {
  var values = tab(name).getDataRange().getValues();
  if (values.length < 1) return [];
  var head = values[0].map(function (h) { return String(h).trim(); });
  var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(); // the sheet's own clock, so a typed date never slips a day
  return values.slice(1).map(function (r, i) {
    var o = { _row: i + 2 };
    head.forEach(function (h, j) {
      var v = r[j];
      if (v instanceof Date) v = Utilities.formatDate(v, tz, "yyyy-MM-dd"); // a date typed by hand
      o[h] = v == null ? "" : String(v);
    });
    return o;
  }).filter(function (o) { return o.id !== "" || o.email !== undefined && o.email !== ""; });
}

// Insert or update one record by id (or by `key` column).
function upsert(name, rec, key) { upsertMany(name, [rec], key); return rec; }

// Insert or update several records. Reads the tab ONCE (fast even with many climbs).
// Every written row is set to plain text first, so "2026-09" never turns into a date.
function upsertMany(name, recs, key) {
  key = key || "id";
  if (!recs.length) return;
  var sh = tab(name), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  var byKey = {}, next = sh.getLastRow() + 1;
  readTable(name).forEach(function (r) { byKey["k" + r[key]] = r; });
  recs.forEach(function (rec) {
    var found = byKey["k" + String(rec[key])];
    var line = head.map(function (h) { return safeCell(Object.prototype.hasOwnProperty.call(rec, h) ? rec[h] : (found ? found[h] : "")); });
    var row = found ? found._row : next++;
    if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
    var range = sh.getRange(row, 1, 1, line.length);
    range.setNumberFormat("@");
    range.setValues([line]);
    var stored = { _row: row };
    head.forEach(function (h, j) { stored[h] = String(line[j]).replace(/^'/, ""); });
    byKey["k" + stored[key]] = stored;
  });
}

// Text going into the sheet can never become a formula. If it starts (after any spaces) with
// = + - @ (or their wide versions) or an apostrophe, it gets an apostrophe in front, which Sheets
// treats as "this is text" and does not show. Invisible characters are removed.
function safeCell(v) {
  if (v === null || v === undefined) return "";
  var s = String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u200B-\u200D\u2060\uFEFF]/g, "");
  return /^[\s\u00A0]*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20']/.test(s) ? "'" + s : s;
}

function nowIso() { return new Date().toISOString(); }

// Crew list without emails or roles: this is what every member's phone receives.
function publicRoster() {
  return readTable("Roster").filter(function (p) { return p.id; }).map(function (p) {
    return { id: p.id, name: p.name, trail: p.trail, color: p.color, team: p.team, hiker: p.hiker || "Y",
      managed_by: p.managed_by, finish: p.finish, club_number: p.club_number, tips: p.tips };
  });
}

function strip(rows) { return rows.map(function (r) { var o = {}; for (var k in r) if (k !== "_row") o[k] = r[k]; return o; }); }

function readAll(me) {
  return { ok: true, data: {
    me: me.id, people: publicRoster(),
    trips: strip(readTable("Trips")), climbs: strip(readTable("Climbs")), notes: strip(readTable("Notes")),
    ratings: strip(readTable("Ratings")), flavors: strip(readTable("Flavors")), photos: photoList(), simhikes: strip(readTable("SimHikes")), simlive: strip(readTable("SimLive")), bonus: strip(readTable("Bonus")),
    simconfig: readSimConfig(), simlines: readSimLines(), canDev: me.role === "owner", serverTime: nowIso()
  } };
}
