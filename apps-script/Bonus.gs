// BONUS LISTS (owner, Dec 11 2026): ticks on the bonus peak-list checklists (js/screens/bonus.js).
// One row per person + peak on the Bonus tab; unticking sets on = "" on the same row (nothing is deleted).
// peak = the app's key for a bonus peak: Peakbagger name + rounded elevation, e.g. "ampersand-mountain-3352".
// Only the hiker, someone who logs for them, or the owner can tick for them (canActFor).

// date (owner, Dec 12 2026): when it was done, asked right after ticking; "" = not given. Unticking clears it.
// payload: { tick: { id, person, peak, on, date? } }
function saveBonus(me, p) {
  var t = p.tick || {};
  if (!isId(t.id) || typeof t.peak !== "string" || !/^[a-z0-9-]{3,80}$/.test(t.peak) || (t.on !== "Y" && t.on !== "") || !isDateText(t.date || "")) {
    throw userError("Bad bonus tick.");
  }
  return withLock(function () {
    var roster = readTable("Roster");
    if (!roster.some(function (r) { return r.id === t.person; }) || !canActFor(me, t.person, roster)) {
      throw userError("You can only tick your own lists.", "forbidden");
    }
    var rows = readTable("Bonus"), old = rows.filter(function (r) { return r.person === t.person && r.peak === t.peak; })[0];
    // A tick's id can't be reused to overwrite someone else's row (Dec 14 2026 review).
    if (!old && rows.some(function (r) { return r.id === t.id; })) throw userError("That tick belongs to someone else.", "forbidden");
    var now = nowIso();
    upsert("Bonus", { id: old ? old.id : t.id, person: t.person, peak: t.peak, on: t.on, date: t.on === "Y" ? t.date || "" : "", updated_at: now });
    return { ok: true, updated_at: now };
  });
}
