// PLAN ITEMS: everything the crew fills in on a planned trip (owner, Dec 9 2026: "everything in the app").
// One record type for all of it, stored in the private sheet's PlanItems tab:
//   { id, trip, kind, day, time, text, note, who, with, done, url }
// kind  what it is                    fields used
// day   a line of the day-by-day plan  day (date), time ("5:30 AM"), text
// meal  a meal                         day, time ("breakfast" / "lunch" / "dinner"), text, who (bringing it)
// share something to share            time ("food" / "gear"), text, who (bringing it)
// lend  gear someone can lend          text, who (owner), with (borrowing it)
// gear  an extra packing-list item    time (category), text, done "Y" = must-have
// ride  a car                          who (driver), with (riders), day, time (leaving), text (from where), note
// stay  where we sleep                 day (night of), text (place), time (site / check-in), note, done "Y" = booked, url
// link  a link (AllTrails, permit...)  text, url
// Anyone on the crew may add, change or remove items (like the shared trip doc). The server records who.
var PlanItems = (function () {
  "use strict";
  var KINDS = ["day", "meal", "share", "lend", "gear", "ride", "stay", "link"];
  function of(tripId, kind) {
    return (Data.state.planItems || []).filter(function (x) { return x.trip === tripId && x.kind === kind && x.deleted !== "Y"; });
  }
  function ids(v) { return String(v || "").split(",").filter(Boolean); }
  function save(item) { return Data.send("savePlanItem", { item: item }); }
  function remove(item) { return Data.send("savePlanItem", { item: Object.assign({}, item, { deleted: "Y" }) }); }
  // The trip's days, first to last (at most 14), as "YYYY-MM-DD".
  function days(t) {
    var out = [], d = t.start, end = t.end && t.end > t.start ? t.end : t.start;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return out;
    while (d <= end && out.length < 14) {
      out.push(d);
      var x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + 1); d = x.toISOString().slice(0, 10);
    }
    return out;
  }
  // "Fri Jul 31"
  function dayName(d) { return new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }); }
  // Personal packing ticks stay on this phone only (it's your own bag).
  function packed(tripId) { try { return JSON.parse(localStorage.getItem("pb.packed." + tripId) || "{}"); } catch (e) { return {}; } }
  function setPacked(tripId, v) { try { localStorage.setItem("pb.packed." + tripId, JSON.stringify(v)); } catch (e) { /* full */ } }
  return { KINDS: KINDS, of: of, ids: ids, save: save, remove: remove, days: days, dayName: dayName, packed: packed, setPacked: setPacked };
})();
