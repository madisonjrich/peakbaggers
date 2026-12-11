// HIKING SIMULATOR finishes (owner, Dec 11 2026: "make the badges visible to everyone"). One row per finished
// simulated hike on the SimHikes tab; the app gives the "Sore Thumbs" badge to anyone with a row.
// Only the person who did the tapping can save one, and only for themselves.

// payload: { hike: { id, route, steps, date } }
function saveSimHike(me, p) {
  var x = p.hike || {}, steps = Number(x.steps);
  if (!isId(x.id) || typeof x.route !== "string" || !/^[a-z0-9-]{1,60}$/.test(x.route) || !isDateText(x.date || "") ||
      !(steps === Math.floor(steps) && steps > 0 && steps <= 100000)) throw userError("Bad simulator hike.");
  return withLock(function () {
    var old = readTable("SimHikes").filter(function (r) { return r.id === x.id; })[0];
    if (old) return { ok: true, updated_at: old.updated_at }; // sent twice (weak signal): already saved
    var now = nowIso();
    upsert("SimHikes", { id: x.id, person: me.id, route: x.route, steps: String(steps), date: x.date || "", updated_at: now });
    return { ok: true, updated_at: now };
  });
}
