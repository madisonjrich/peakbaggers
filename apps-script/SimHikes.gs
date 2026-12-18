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

// LIVE LEADERBOARD (owner, Dec 18 2026: "Can the leaderboard update live or close to live with step counts"). Each
// phone sends the steps on its hike in progress about every 30 seconds while hiking (0 when the hike ends), one row
// per hiker on the SimLive tab. The board adds them to the finished hikes. Only for yourself, like saveSimHike.
// payload: { route, steps }
function saveSimLive(me, p) {
  var steps = Number(p.steps), route = p.route === "" || p.route === undefined ? "" : p.route;
  if (typeof route !== "string" || (route && !/^[a-z0-9-]{1,60}$/.test(route)) ||
      !(steps === Math.floor(steps) && steps >= 0 && steps <= 100000)) throw userError("Bad simulator steps.");
  return withLock(function () {
    var now = nowIso();
    upsert("SimLive", { person: me.id, route: route, steps: String(steps), updated_at: now }, "person");
    return { ok: true, updated_at: now };
  });
}
// Everyone's hike in progress: [{ person, route, steps, updated_at }]. A read, so no lock.
function getSimLive(me) {
  return { ok: true, live: readTable("SimLive").map(function (r) {
    return { person: String(r.person), route: String(r.route || ""), steps: String(r.steps || "0"), updated_at: String(r.updated_at || "") };
  }) };
}
