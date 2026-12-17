// WRITES: every change the app can make. Each one checks permission on the server.
// The acting person always comes from the session, never from what the phone says.

// Save a whole trip (new, or a fix by anyone on the crew): shared details + one row per (person, peak).
// payload: { trip: {id,start,end,title,stayed (one line per night),others,key,keyLabel,keyFor,trails,status,order,cover}, climbs: [{id,person,peak,date}],
//            known: [climb ids the phone showed when editing], note: {id,person,text,snack,gear,lessons,leave}, force }
// others: names of people who went but aren't on the crew list, typed in (owner, Dec 11 2026).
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
    if (old && old.status === "other") throw userError("That trip isn't a 46 hike."); // canoe, camping... (OtherTrips.gs) have no climbs
    // A planned trip (owner, Dec 9 2026) becomes a real trip here: it has no climbs yet, so whoever is in the
    // new climbs decides, like a new trip, and status goes back to "".
    var wasPlan = !!old && old.status === "plan";
    var oldClimbs = all.filter(function (c) { return c.trip === t.id && c.deleted !== "Y"; });
    var people = uniq((old && !wasPlan ? oldClimbs : climbs).map(function (c) { return c.person; }));
    // Anyone on the crew can fix a saved trip, even one they weren't on (owner, Dec 14 2026: deliberate corrections are fine).
    // What protects against accidents: only climbs the phone was shown (`known`) can come off, and a saved climb keeps
    // its person and peak (sameTripOnly). A new trip or a plan still has to include you.
    var member = me.role === "owner" || (!!old && !wasPlan) || people.some(function (id) { return canActFor(me, id, roster); });
    // A plan can only be turned into a trip by its maker or someone going (not by anyone who lists themselves).
    if (wasPlan && me.role !== "owner" && old.created_by !== me.id &&
      !String(old.going || "").split(",").some(function (id) { return canActFor(me, id, roster); })) member = false;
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
    // order (hiking order) and cover (trip card photo) are kept unless sent (owner, Dec 14 2026): older phones don't send them.
    var keptOrder = t.order !== undefined ? cleanOrder(t.order, climbs.map(function (c) { return c.peak; })) : old ? old.order || "" : "";
    var keptCover = t.cover !== undefined ? String(t.cover || "").slice(0, 64) : old ? old.cover || "" : "";
    var tripRec = { id: t.id, start: t.start || "", end: t.end || "", title: text(t.title, 120), stayed: cleanStayed(t.stayed), others: text(t.others, 500),
      order: keptOrder, cover: keptCover,
      key: t.key === "Y" ? "Y" : "", keyLabel: text(t.keyLabel, 200), keyFor: t.key === "Y" ? keyFor(t.keyFor, climbs) : "", trails: text(t.trails, 1000), status: "", created_by: old ? old.created_by : me.id,
      updated_by: me.id, updated_at: now, deleted: "" };
    // Bonus-list peaks done on the same outing (owner, Dec 17 2026): kept unless sent, like order and cover.
    if (t.bonus !== undefined) tripRec.bonus = cleanBonus(t.bonus);
    upsert("Trips", tripRec);
    if (t.links !== undefined) setLinks(t.id, t.links); // linked trips, both sides (TripEdits.gs)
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

// Plan a trip (owner, Dec 9 2026): a Trips row with status "plan", the planned peaks and who's going, no climbs.
// payload: { trip: {id, start, end, title, doc (https link to the trip's Google Doc), plan: "peakId,peakId", going: "personId,personId"} }
// You must be going (or plan for someone you log for); an existing plan can be changed by its maker or anyone going.
// "Start the trip log" turns it into a real trip through saveTrip.
function savePlan(me, p) {
  var t = p.trip || {};
  if (!isId(t.id)) throw userError("Bad trip id.");
  if (!isDateText(t.start || "") || !isDateText(t.end || "")) throw userError("Bad date.");
  if (t.start && t.end && t.end < t.start) throw userError("The end date is before the start date.");
  var plan = uniq(String(t.plan || "").split(",").filter(Boolean)), going = uniq(String(t.going || "").split(",").filter(Boolean));
  if (!plan.length || plan.length > 46 || plan.some(function (k) { return !isPeak(k); })) throw userError("Bad peaks.");
  if (!going.length || going.length > 50) throw userError("Pick who's going.");
  var doc = String(t.doc || "").trim();
  if (doc && (!/^https:\/\/[^\s"'<>]+$/.test(doc) || doc.length > 500)) throw userError("The trip doc link must start with https://");
  var roster;
  var saved = withLock(function () {
    roster = readTable("Roster");
    var old = readTable("Trips").filter(function (x) { return x.id === t.id; })[0];
    if (going.some(function (id) { return roster.every(function (r) { return r.id !== id; }); })) throw userError("Bad hiker.");
    if (old && (old.deleted === "Y" || old.status !== "plan")) throw userError("That plan is gone or already logged.");
    var mine = function (ids) { return ids.some(function (id) { return canActFor(me, id, roster); }); };
    var oldGoing = old ? String(old.going || "").split(",") : [];
    // An existing plan: its maker, someone already going, or the owner. (Not anyone who adds themselves.)
    var ok = old ? me.role === "owner" || old.created_by === me.id || mine(oldGoing) : mine(going);
    if (!ok) throw userError(old ? "Only people going can change this plan." : "A plan has to include you.", "forbidden");
    var now = nowIso();
    upsert("Trips", { id: t.id, start: t.start || "", end: t.end || "", title: text(t.title, 120), status: "plan",
      plan: plan.join(","), going: going.join(","), doc: doc, created_by: old ? old.created_by : me.id, updated_by: me.id, updated_at: now, deleted: "" });
    return { ok: true, updated_at: now };
  });
  // The trip doc (TripDocs.gs): made from the template when there's no link yet, outside the lock because
  // copying takes a few seconds. Otherwise anyone newly going gets edit access to a doc the app made.
  var people = roster.filter(function (r) { return going.indexOf(r.id) >= 0; });
  if (doc) { reshareTripDoc(doc, people); return saved; }
  var made = makeTripDoc({ start: t.start || "", end: t.end || "", title: text(t.title, 120), plan: plan.join(","), going: going.join(",") }, roster);
  if (!made) return saved;
  return withLock(function () {
    var row = readTable("Trips").filter(function (x) { return x.id === t.id; })[0];
    if (!row || row.doc) return saved; // someone pasted a link in the meantime: keep theirs
    var now = nowIso();
    upsert("Trips", { id: t.id, doc: made, updated_at: now });
    return { ok: true, updated_at: now, doc: made };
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
    if (trip.status === "other") throw userError("That trip isn't a 46 hike."); // no climbs on a canoe or camping trip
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

// A climb id belongs to one trip and one person + peak forever: nobody can move another trip's climb by reusing its id,
// or hand a friend's climb to someone else or another peak (Dec 14 2026 review). Its date can still change (Edit trip).
function sameTripOnly(all, climbs, tripId) {
  climbs.forEach(function (c) {
    if (all.some(function (x) { return x.id === c.id && x.trip !== tripId; })) throw userError("That climb belongs to another trip.", "forbidden");
    if (all.some(function (x) { return x.id === c.id && (x.person !== c.person || x.peak !== c.peak); })) {
      throw userError("A saved climb can't move to another person or peak.", "forbidden");
    }
  });
}

// The note that comes with a trip, with that hiker's favorite snack, favorite gear, lessons learned and what to
// leave behind next time (owner, Dec 11 2026). All empty deletes your existing note.
function noteWithTrip(me, n, tripId, roster, now) {
  if (!n || !isId(n.id) || !canActFor(me, n.person, roster)) return;
  var rec = { text: text(n.text, 5000).trim(), snack: text(n.snack, 200).trim(), gear: text(n.gear, 200).trim(),
    lessons: text(n.lessons, 2000).trim(), leave: text(n.leave, 2000).trim() };
  var any = Object.keys(rec).some(function (k) { return rec[k]; });
  var old = readTable("Notes").filter(function (x) { return x.id === n.id; })[0];
  if (old && (old.person !== n.person || old.trip !== tripId)) return;
  if (!any && !old) return;
  upsert("Notes", Object.assign(rec, { id: n.id, trip: tripId, person: n.person, updated_at: now, deleted: any ? "" : "Y" }));
}

function deleteTrip(me, p) {
  return withLock(function () {
    var roster = readTable("Roster"), t = readTable("Trips").filter(function (x) { return x.id === p.id; })[0];
    if (!t) throw userError("No such trip.");
    var cs = readTable("Climbs").filter(function (c) { return c.trip === t.id && c.deleted !== "Y"; });
    // Who logged it, the owner, or someone whose climbs are the only ones on it. (Joining a trip doesn't
    // let you delete everyone else's climbs.)
    var ok = me.role === "owner" || t.created_by === me.id ||
      (cs.length > 0 && cs.every(function (c) { return canActFor(me, c.person, roster); }));
    // A plan has no climbs: its maker or anyone going can delete it.
    // An other trip (canoe, camping...) has no climbs either: the same goes (OtherTrips.gs).
    if (t.status === "plan" || t.status === "other") ok = ok || t.created_by === me.id || String(t.going || "").split(",").some(function (id) { return canActFor(me, id, roster); });
    if (!ok) throw userError("Only the person who logged this trip can delete it.", "forbidden");
    upsert("Trips", { id: t.id, deleted: "Y", updated_by: me.id, updated_at: nowIso() });
    upsertMany("Climbs", cs.map(function (c) { return { id: c.id, deleted: "Y" }; })); // one sheet write, not one per climb
    return { ok: true };
  });
}

// Notes belong to their author. payload: { note: {id, trip, person, text, snack, gear, lessons, leave, deleted} }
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
    var rec = { id: n.id, trip: old ? old.trip : n.trip, person: author, text: text(n.text, 5000),
      updated_at: now, deleted: n.deleted === "Y" ? "Y" : "" };
    // The card's note editor also sends snack, gear, lessons and leave (owner, Dec 16 2026); a box not sent keeps what the row has.
    [["snack", 200], ["gear", 200], ["lessons", 2000], ["leave", 2000]].forEach(function (f) {
      if (Object.prototype.hasOwnProperty.call(n, f[0])) rec[f[0]] = text(n[f[0]], f[1]).trim();
    });
    upsert("Notes", rec);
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
    // Anyone on the crew may rate and review for anyone (owner, Dec 9 2026: "everyone should have the ability to
    // rate"). The rating must belong to someone on the Roster (managed hikers have no email); only the hiker (or whoever logs for them) can delete it.
    // updated_by records who made each change.
    if (!roster.some(function (x) { return x.id === who; })) throw userError("Bad rating.");
    if (r.deleted === "Y" && !canActFor(me, who, roster)) throw userError("You can only delete your own ratings.", "forbidden");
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
