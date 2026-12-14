// TRIP EDITS (owner, Dec 14 2026): small changes made right on the trip card, without resending the whole trip.
// - editTrip: a trip's nickname, where they stayed (one line per night), others who went, the hiking order of its
//   peaks, and which trip photo is on the card.
// - savePhotoCaption: the little note under a trip photo in the full-screen viewer.
// Who may: the owner, or anyone on the trip (or who logs for someone on it), same as editing the whole trip.

// The hiking order: peak ids, comma separated, each once. Only the trip's own peaks are kept.
function cleanOrder(v, tripPeaks) {
  var seen = {};
  return String(v || "").split(",").filter(function (k) {
    if (!isPeak(k) || seen[k] || tripPeaks.indexOf(k) < 0) return false;
    seen[k] = true; return true;
  }).join(",");
}
// Where they stayed, one line per night. Each line up to 120 characters, at most 30 nights.
function cleanStayed(v) {
  return text(v, 4000).split("\n").slice(0, 30).map(function (s) { return s.trim().slice(0, 120); }).join("\n").replace(/\n+$/, "");
}

function onTrip(me, tripId, roster) {
  if (me.role === "owner") return true;
  return readTable("Climbs").some(function (c) { return c.trip === tripId && c.deleted !== "Y" && canActFor(me, c.person, roster); });
}

// payload: { id, title?, stayed?, others?, order?, cover? }. Only the fields sent are changed.
function editTrip(me, p) {
  if (!p || !isId(p.id)) throw userError("Bad trip id.");
  return withLock(function () {
    var roster = readTable("Roster"), t = readTable("Trips").filter(function (x) { return x.id === p.id; })[0];
    if (!t || t.deleted === "Y" || t.status === "plan") throw userError("That trip isn't in the log.");
    if (!onTrip(me, p.id, roster)) throw userError("You can only change trips you were on.", "forbidden");
    var rec = { id: p.id, updated_by: me.id, updated_at: nowIso() };
    if (p.title !== undefined) rec.title = text(p.title, 120).trim();
    if (p.stayed !== undefined) rec.stayed = cleanStayed(p.stayed);
    if (p.others !== undefined) rec.others = text(p.others, 500).trim();
    if (p.order !== undefined) {
      var peaks = readTable("Climbs").filter(function (c) { return c.trip === p.id && c.deleted !== "Y"; }).map(function (c) { return c.peak; });
      rec.order = cleanOrder(p.order, peaks);
    }
    if (p.cover !== undefined) {
      var cover = String(p.cover || "");
      if (cover && !readTable("Photos").some(function (x) { return x.id === cover && x.trip === p.id && x.deleted !== "Y"; })) throw userError("That photo isn't on this trip.");
      rec.cover = cover;
    }
    upsert("Trips", rec);
    return { ok: true, updated_at: rec.updated_at };
  });
}

// payload: { id (a trip photo's id), caption }
function savePhotoCaption(me, p) {
  if (!p || !isId(p.id)) throw userError("Bad photo id.");
  return withLock(function () {
    var roster = readTable("Roster"), ph = readTable("Photos").filter(function (x) { return x.id === p.id; })[0];
    if (!ph || ph.deleted === "Y" || !ph.trip) throw userError("That photo isn't here any more.");
    if (!canActFor(me, ph.person, roster) && !onTrip(me, ph.trip, roster)) throw userError("You can only describe photos of trips you were on.", "forbidden");
    var now = nowIso();
    upsert("Photos", { id: ph.id, caption: text(p.caption, 500).trim(), updated_at: now });
    return { ok: true, updated_at: now };
  });
}
