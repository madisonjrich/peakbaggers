// WRITES: every change the app can make. Each one checks permission on the server.
// The acting person always comes from the session, never from what the phone says.

// Save a whole trip (new, or an edit by someone on it): shared details + one row per (person, peak).
// payload: { trip: {id,start,end,title,stayed,key,keyLabel,keyFor,trails}, climbs: [{id,person,peak,date}],
//            known: [climb ids the phone showed when editing], note: {id,person,text}, force }
// Only climbs listed in `known` can be removed, so a phone with an old copy can't erase new climbs.
function saveTrip(me, p) {
  var t = p.trip || {}, climbs = checkClimbs(p.climbs);
  var known = Array.isArray(p.known) ? p.known.filter(isId) : [];
  if (!isId(t.id)) throw userError("Bad trip id.");
  if (!isDateText(t.start || "") || !isDateText(t.end || "")) throw userError("Bad date.");
  if (t.start && t.end && t.end < t.start) throw userError("The end date is before the start date.");
  return withLock(function () {
    var roster = readTable("Roster"), trips = readTable("Trips"), old = trips.filter(function (x) { return x.id === t.id; })[0];
    var all = readTable("Climbs");
    climbs.forEach(function (c) {
      if (roster.every(function (r) { return r.id !== c.person; })) throw userError("Bad climb.");
    });
    sameTripOnly(all, climbs, t.id);
    if (old && old.deleted === "Y") throw userError("That trip was deleted.");
    var oldClimbs = all.filter(function (c) { return c.trip === t.id && c.deleted !== "Y"; });
    var people = uniq((old ? oldClimbs : climbs).map(function (c) { return c.person; }));
    var member = me.role === "owner" || people.some(function (id) { return canActFor(me, id, roster); });
    if (!member) throw userError(old ? "You can only change trips you were on." : "A new trip has to include you.", "forbidden");
    if (!old && !p.force) {
      var peaks = climbs.map(function (c) { return c.peak; });
      var dup = trips.filter(function (x) {
        return x.deleted !== "Y" && x.start && x.start === t.start &&
          all.some(function (c) { return c.trip === x.id && c.deleted !== "Y" && peaks.indexOf(c.peak) >= 0; });
      })[0];
      if (dup) return { ok: false, code: "duplicate", trip: dup.id, by: dup.created_by, error: "Someone already logged this trip." };
    }
    var now = nowIso();
    upsert("Trips", { id: t.id, start: t.start || "", end: t.end || "", title: text(t.title, 120), stayed: text(t.stayed, 120),
      key: t.key === "Y" ? "Y" : "", keyLabel: text(t.keyLabel, 200), keyFor: t.key === "Y" ? keyFor(t.keyFor, climbs) : "", trails: text(t.trails, 1000), created_by: old ? old.created_by : me.id,
      updated_by: me.id, updated_at: now, deleted: "" });
    var rows = climbs.map(function (c) { return { id: c.id, trip: t.id, person: c.person, peak: c.peak, date: c.date || "", deleted: "" }; });
    oldClimbs.forEach(function (oc) {
      var gone = known.indexOf(oc.id) >= 0 && !climbs.some(function (c) { return c.id === oc.id; });
      if (gone) rows.push({ id: oc.id, deleted: "Y" });
    });
    upsertMany("Climbs", rows);
    noteWithTrip(me, p.note, t.id, roster, now);
    return { ok: true, updated_at: now };
  });
}

// Whose key event a starred trip is: person ids, comma separated, kept only if that person is on the trip.
function keyFor(v, climbs) {
  var on = climbs.map(function (c) { return c.person; });
  return String(v || "").split(",").filter(function (id) { return isId(id) && on.indexOf(id) >= 0; })
    .filter(function (id, i, all) { return all.indexOf(id) === i; }).join(",");
}

// Join someone's trip: ONLY adds climbs (for you or someone you manage). Never changes the trip's
// details or anyone else's climbs. Also used for "add to my earlier trip".
// payload: { trip: tripId, climbs: [{id,person,peak,date}], note: {id,person,text} }
function joinTrip(me, p) {
  var climbs = checkClimbs(p.climbs);
  if (!isId(p.trip)) throw userError("Bad trip id.");
  return withLock(function () {
    var roster = readTable("Roster"), trip = readTable("Trips").filter(function (x) { return x.id === p.trip; })[0];
    if (!trip || trip.deleted === "Y") throw userError("That trip is gone.");
    var all = readTable("Climbs"), live = all.filter(function (c) { return c.trip === trip.id && c.deleted !== "Y"; });
    climbs.forEach(function (c) { if (!canActFor(me, c.person, roster)) throw userError("You can only add your own climbs.", "forbidden"); });
    sameTripOnly(all, climbs, trip.id);
    var add = climbs.filter(function (c) {
      var again = all.some(function (x) { return x.id === c.id; }); // a retry of the same join
      var already = live.some(function (x) { return x.person === c.person && x.peak === c.peak; });
      return !again && !already;
    }).map(function (c) { return { id: c.id, trip: trip.id, person: c.person, peak: c.peak, date: c.date || trip.start || "", deleted: "" }; });
    upsertMany("Climbs", add);
    noteWithTrip(me, p.note, trip.id, roster, nowIso());
    return { ok: true, added: add.length };
  });
}

// Checks the shape of a list of climbs (no sheet access).
function checkClimbs(list) {
  var climbs = Array.isArray(list) ? list : [];
  if (climbs.length < 1) throw userError("A trip needs at least one climb.");
  if (climbs.length > 300) throw userError("Too many climbs in one trip (300 at most).");
  var seen = {};
  climbs.forEach(function (c) {
    if (!c || !isId(c.id) || !isPeak(c.peak) || typeof c.person !== "string" || !isDateText(c.date || "") || seen["k" + c.id]) throw userError("Bad climb.");
    seen["k" + c.id] = 1;
  });
  return climbs;
}

// A climb id belongs to one trip forever: nobody can move or rewrite another trip's climb by reusing its id.
function sameTripOnly(all, climbs, tripId) {
  climbs.forEach(function (c) {
    if (all.some(function (x) { return x.id === c.id && x.trip !== tripId; })) throw userError("That climb belongs to another trip.", "forbidden");
  });
}

// The note that comes with a trip. Empty text deletes your existing note.
function noteWithTrip(me, n, tripId, roster, now) {
  if (!n || !isId(n.id) || !canActFor(me, n.person, roster)) return;
  var body = text(n.text, 5000).trim();
  var old = readTable("Notes").filter(function (x) { return x.id === n.id; })[0];
  if (old && (old.person !== n.person || old.trip !== tripId)) return;
  if (!body && !old) return;
  upsert("Notes", { id: n.id, trip: tripId, person: n.person, text: body, updated_at: now, deleted: body ? "" : "Y" });
}

function deleteTrip(me, p) {
  return withLock(function () {
    var roster = readTable("Roster"), t = readTable("Trips").filter(function (x) { return x.id === p.id; })[0];
    if (!t) throw userError("No such trip.");
    var cs = readTable("Climbs").filter(function (c) { return c.trip === t.id && c.deleted !== "Y"; });
    var ok = me.role === "owner" || cs.some(function (c) { return canActFor(me, c.person, roster); });
    if (!ok) throw userError("You can only delete trips you were on.", "forbidden");
    upsert("Trips", { id: t.id, deleted: "Y", updated_by: me.id, updated_at: nowIso() });
    cs.forEach(function (c) { upsert("Climbs", { id: c.id, deleted: "Y" }); });
    return { ok: true };
  });
}

// Notes belong to their author. payload: { note: {id, trip, person, text, deleted} }
function saveNote(me, p) {
  var n = p.note || {};
  if (!isId(n.id) || !isId(n.trip)) throw userError("Bad note.");
  return withLock(function () {
    var roster = readTable("Roster");
    var old = readTable("Notes").filter(function (x) { return x.id === n.id; })[0];
    var author = old ? old.person : n.person;
    if (!canActFor(me, author, roster)) throw userError("You can only edit your own notes.", "forbidden");
    if (!readTable("Trips").some(function (t) { return t.id === n.trip; })) throw userError("No such trip.");
    var now = nowIso();
    upsert("Notes", { id: n.id, trip: old ? old.trip : n.trip, person: author, text: text(n.text, 5000),
      updated_at: now, deleted: n.deleted === "Y" ? "Y" : "" });
    return { ok: true, updated_at: now };
  });
}

// payload: { rating: {id, flavor, person, score, trip, date, note, deleted} }
function saveRating(me, p) {
  var r = p.rating || {};
  if (!isId(r.id) || !isFlavorId(r.flavor) || !isDateText(r.date || "") || (r.trip && !isId(r.trip))) throw userError("Bad rating.");
  var s = score(r.score);
  return withLock(function () {
    var roster = readTable("Roster");
    var old = readTable("Ratings").filter(function (x) { return x.id === r.id; })[0];
    var who = old ? old.person : r.person;
    var now = nowIso();
    if (!canActFor(me, who, roster)) {
      // Anyone on the crew may write anyone's REVIEW (owner, Dec 9 2026, round 17). The score, trip, date and
      // deleting stay with the hiker (or whoever logs for them): a review-only edit must leave the score as it was.
      if (!roster.some(function (x) { return x.id === who && x.email; })) throw userError("Bad rating.");
      if (old ? old.flavor !== r.flavor : r.flavor === undefined) throw userError("Bad rating.");
      if (String(s) !== String(old ? old.score : "") || r.deleted === "Y") throw userError("You can only change your own scores.", "forbidden");
      upsert("Ratings", { id: r.id, flavor: r.flavor, person: who, score: old ? old.score : "", trip: old ? old.trip : "", date: old ? old.date : "",
        note: text(r.note, 1000), updated_by: me.id, updated_at: now, deleted: "" });
      return { ok: true, updated_at: now };
    }
    upsert("Ratings", { id: r.id, flavor: r.flavor, person: who, score: s, trip: r.trip || "", date: r.date || "",
      note: text(r.note, 1000), updated_by: me.id, updated_at: now, deleted: r.deleted === "Y" ? "Y" : "" });
    return { ok: true, updated_at: now };
  });
}

// New flavors from the crew (any brand). Adding only; nobody edits someone else's flavor.
function saveFlavor(me, p) {
  var f = p.flavor || {}, name = text(f.name, 60).trim();
  // Crew-added flavors always have ids starting "f-crew-", so they can't take over a Stewart's flavor.
  if (!isFlavorId(f.id) || f.id.indexOf("f-crew-") !== 0 || !name) throw userError("Bad flavor.");
  return withLock(function () {
    if (readTable("Flavors").some(function (x) { return x.id === f.id; })) return { ok: true };
    upsert("Flavors", { id: f.id, name: name, added_by: me.id, added_at: nowIso() });
    return { ok: true };
  });
}

// Trail name, color, saved finishing peak. payload: { person, trail?, color?, finish? }
// Only the fields that were sent are changed.
function saveProfile(me, p) {
  return withLock(function () {
    var roster = readTable("Roster");
    if (!canActFor(me, p.person, roster) || !roster.some(function (r) { return r.id === p.person; })) throw userError("You can only edit your own profile.", "forbidden");
    var rec = { id: p.person };
    if (p.trail !== undefined) rec.trail = text(p.trail, 40);
    if (p.color !== undefined) {
      if (p.color && !/^#[0-9a-fA-F]{6}$/.test(p.color)) throw userError("Bad color.");
      rec.color = p.color || "";
    }
    if (p.finish !== undefined) {
      if (p.finish && !isPeak(p.finish)) throw userError("Bad peak.");
      rec.finish = p.finish || "";
    }
    upsert("Roster", rec);
    return { ok: true };
  });
}

function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
