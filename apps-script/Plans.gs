// PLANS: the lines of a planned trip's page (js/planitems.js): day-by-day plan, meals, things to share, gear to lend,
// extra packing items, rides, stays and links. Owner, Dec 9 2026: the whole trip doc lives in the app.
// Anyone on the crew may add, change or remove a line, like the shared trip doc they replace; updated_by records who.
// payload: { item: { id, trip, kind, day, time, text, note, who, with, done, url, deleted } }
var PLAN_KINDS = ["day", "meal", "share", "lend", "gear", "ride", "stay", "link"];

function savePlanItem(me, p) {
  var x = p.item || {};
  if (!isId(x.id) || !isId(x.trip) || PLAN_KINDS.indexOf(x.kind) < 0) throw userError("Bad plan line.");
  if (!isDateText(x.day || "") ) throw userError("Bad date.");
  var url = String(x.url || "").trim();
  if (url && (!/^https:\/\/[^\s"'<>]+$/.test(url) || url.length > 500)) throw userError("Links must start with https://");
  return withLock(function () {
    var roster = readTable("Roster");
    var trip = readTable("Trips").filter(function (t) { return t.id === x.trip; })[0];
    if (!trip || trip.deleted === "Y") throw userError("That trip is gone.");
    var old = readTable("PlanItems").filter(function (r) { return r.id === x.id; })[0];
    if (old && (old.trip !== x.trip || old.kind !== x.kind)) throw userError("Bad plan line.", "forbidden");
    var people = function (v) {
      var list = String(v || "").split(",").filter(Boolean);
      if (list.length > 50 || list.some(function (id) { return roster.every(function (r) { return r.id !== id; }); })) throw userError("Bad hiker.");
      return list.filter(function (id, i) { return list.indexOf(id) === i; }).join(",");
    };
    var now = nowIso();
    upsert("PlanItems", { id: x.id, trip: x.trip, kind: x.kind, day: x.day || "", time: text(x.time, 40), text: text(x.text, 500),
      note: text(x.note, 500), who: people(x.who), "with": people(x["with"]), done: x.done === "Y" ? "Y" : "", url: url,
      created_by: old ? old.created_by : me.id, updated_by: me.id, updated_at: now, deleted: x.deleted === "Y" ? "Y" : "" });
    return { ok: true, updated_at: now };
  });
}
