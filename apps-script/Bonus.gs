// BONUS LISTS (owner, Dec 11 2026): ticks on the bonus peak-list checklists (js/screens/bonus.js).
// One row per person + peak on the Bonus tab; unticking sets on = "" on the same row (nothing is deleted).
// peak = the app's key for a bonus peak: Peakbagger name + rounded elevation, e.g. "ampersand-mountain-3352".
// Only the hiker, someone who logs for them, or the owner can tick for them (canActFor).

// date (owner, Dec 12 2026): when it was done, asked right after ticking; "" = not given. Unticking clears it.
// note (owner, Dec 15 2026): the hiker's own words about that peak (up to 2000 characters). Their photos of a bonus
// peak are on the Photos tab (apps-script/Photos.gs, peak "b-<key>"). A field left out of the payload keeps what
// the row already has, so saving a note never wipes the date, and a quick tick never wipes the note. Unticking still
// clears the date, but keeps the note.
// payload: { tick: { id, person, peak, on, date?, note? } }
function saveBonus(me, p) {
  var t = p.tick || {};
  if (!isId(t.id) || typeof t.peak !== "string" || !/^[a-z0-9-]{3,80}$/.test(t.peak) || (t.on !== "Y" && t.on !== "") || !isDateText(t.date || "") ||
      (t.note !== undefined && typeof t.note !== "string")) {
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
    var rec = { id: old ? old.id : t.id, person: t.person, peak: t.peak, on: t.on, updated_at: now };
    if (t.on !== "Y") rec.date = "";
    else if (t.date !== undefined) rec.date = t.date;
    if (t.note !== undefined) rec.note = text(t.note, 2000);
    upsert("Bonus", rec);
    return { ok: true, updated_at: now };
  });
}
