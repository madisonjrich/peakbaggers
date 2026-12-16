// OTHER TRIPS (owner, Dec 15 2026): trips that aren't 46 hikes, such as a canoe, kayak, camping or backpacking trip.
// One Trips row with status "other". It has no climbs: who went is in `going` (crew ids, commas), anyone else in
// `others`, what kind of trip in `kind` (keys below, commas), and where in `place`. Notes and photos work as on any trip
// (saveNote, savePhoto); the card's small changes (nickname, stayed at, card photo) go through editTrip (TripEdits.gs).
// Who may: a new one has to include you (or someone you log for), like a new hike; after that anyone on the crew can
// fix it (owner, Dec 14 2026: "anyone on the crew can fix any saved trip").

var OTHER_KINDS = ["canoe", "kayak", "camp", "backpack", "hike", "other"]; // same keys as js/util.js OTHER_KINDS

// payload: { trip: { id, start, end, title, kind, place, going, others, stayed, bonus }, note?: { id, person, text } }
function saveOther(me, p) {
  var t = p.trip || {};
  if (!isId(t.id)) throw userError("Bad trip id.");
  if (!isDateText(t.start || "") || !isDateText(t.end || "")) throw userError("Bad date.");
  if (t.start && t.end && t.end < t.start) throw userError("The end date is before the start date.");
  var going = uniq(String(t.going || "").split(",").filter(Boolean));
  var kind = uniq(String(t.kind || "").split(",").filter(function (k) { return OTHER_KINDS.indexOf(k) >= 0; }));
  if (!going.length || going.length > 50) throw userError("Pick who went.");
  // Bonus-list stops done on the trip (owner, Dec 15 2026): the app's bonus keys (Bonus.gs), at most 100. They tick
  // those lists for everyone who went; nothing is written to the Bonus tab, so taking one off the trip unticks it.
  var bonus = uniq(String(t.bonus || "").split(",").filter(function (k) { return /^[a-z0-9-]{3,80}$/.test(k); }));
  if (bonus.length > 100) throw userError("Too many bonus peaks on one trip.");
  return withLock(function () {
    var roster = readTable("Roster"), old = readTable("Trips").filter(function (x) { return x.id === t.id; })[0];
    if (going.some(function (id) { return roster.every(function (r) { return r.id !== id; }); })) throw userError("Bad hiker.");
    if (old && old.deleted === "Y") throw userError("That trip was deleted.");
    if (old && old.status !== "other") throw userError("That's a 46 trip or a plan, not an other trip.");
    var ok = me.role === "owner" || !!old || going.some(function (id) { return canActFor(me, id, roster); });
    if (!ok) throw userError("A new trip has to include you.", "forbidden");
    var now = nowIso();
    upsert("Trips", { id: t.id, start: t.start || "", end: t.end || "", title: text(t.title, 120).trim(), kind: kind.join(","),
      place: text(t.place, 200).trim(), going: going.join(","), bonus: bonus.join(","), others: text(t.others, 500).trim(), stayed: cleanStayed(t.stayed),
      status: "other", created_by: old ? old.created_by : me.id, updated_by: me.id, updated_at: now, deleted: "" });
    noteWithTrip(me, p.note, t.id, roster, now);
    return { ok: true, updated_at: now };
  });
}
