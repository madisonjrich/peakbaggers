// TRIP EDITS (owner, Dec 14 2026): small changes made right on the trip card, without resending the whole trip.
// - editTrip: a trip's nickname, where they stayed (one line per night), others who went, the hiking order of its
//   peaks, which trip photo is on the card, its bonus-list peaks and its linked trips (Dec 17 2026).
// - setLinks: linked trips (owner, Dec 17 2026: a fire tower or canoe trip on the same weekend as a 46 hike), written on
//   both trips' rows. Also used by saveTrip and saveOther when they send links.
// - savePhotoCaption: the little note under a trip photo (or a bonus-peak photo, Dec 15 2026) in the full-screen viewer.
// Who may: anyone on the crew, i.e. any signed-in session (owner, Dec 14 2026: "anyone on the crew can fix any saved trip").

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

// Bonus-list stops (owner, Dec 15 2026): the app's bonus keys (Bonus.gs), each once, at most 100. They tick those lists
// for everyone who went; nothing is written to the Bonus tab, so taking one off the trip unticks it.
function cleanBonus(v) {
  var bonus = uniq(String(v || "").split(",").filter(function (k) { return /^[a-z0-9-]{3,80}$/.test(k); }));
  if (bonus.length > 100) throw userError("Too many bonus peaks on one trip.");
  return bonus.join(",");
}

// Linked trips: trip `id` gets exactly these links (saved trips only: not itself, a plan or a deleted trip; at most 20),
// and every other trip gets `id` added or taken off its own links to match. Call inside withLock, after the trip's row exists.
function setLinks(id, v) {
  var trips = readTable("Trips");
  var ok = function (x) { return trips.some(function (t) { return t.id === x && t.deleted !== "Y" && t.status !== "plan"; }); };
  var want = uniq(String(v || "").split(",").filter(function (x) { return isId(x) && x !== id && ok(x); }));
  if (want.length > 20) throw userError("Too many linked trips.");
  var recs = [{ id: id, links: want.join(",") }];
  trips.forEach(function (t) {
    if (t.id === id) return;
    var l = String(t.links || "").split(",").filter(Boolean), has = l.indexOf(id) >= 0, should = want.indexOf(t.id) >= 0;
    if (has && !should) recs.push({ id: t.id, links: l.filter(function (x) { return x !== id; }).join(",") });
    else if (!has && should) recs.push({ id: t.id, links: l.concat([id]).join(",") });
  });
  upsertMany("Trips", recs);
}

// payload: { id, title?, stayed?, others?, order?, cover?, bonus?, links? }. Only the fields sent are changed.
function editTrip(me, p) {
  if (!p || !isId(p.id)) throw userError("Bad trip id.");
  return withLock(function () {
    var t = readTable("Trips").filter(function (x) { return x.id === p.id; })[0];
    if (!t || t.deleted === "Y" || t.status === "plan") throw userError("That trip isn't in the log.");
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
    if (p.bonus !== undefined) rec.bonus = cleanBonus(p.bonus);
    upsert("Trips", rec);
    if (p.links !== undefined) setLinks(p.id, p.links);
    return { ok: true, updated_at: rec.updated_at };
  });
}

// payload: { id (a trip photo's id), caption }
function savePhotoCaption(me, p) {
  if (!p || !isId(p.id)) throw userError("Bad photo id.");
  return withLock(function () {
    var ph = readTable("Photos").filter(function (x) { return x.id === p.id; })[0];
    var bonus = ph && String(ph.peak || "").indexOf("b-") === 0;
    if (!ph || ph.deleted === "Y" || (!ph.trip && !bonus)) throw userError("That photo isn't here any more.");
    // A bonus-peak photo (owner, Dec 15 2026) belongs to its hiker: only they (or someone who logs for them) write its note.
    if (bonus && !canActFor(me, ph.person, readTable("Roster"))) throw userError("You can only write notes on your own photos.", "forbidden");
    var now = nowIso();
    upsert("Photos", { id: ph.id, caption: text(p.caption, 500).trim(), updated_at: now });
    return { ok: true, updated_at: now };
  });
}
