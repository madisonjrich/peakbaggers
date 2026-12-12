// SUGGESTIONS for the Hiking Simulator (owner, Dec 12 2026: "Add accessory and cheat code suggestion boxes that come
// to me"). Each one is a row on the Suggestions tab, which only the sheet's owner reads: the app never downloads it.
// Anyone signed in can send one, as themselves. Text is stored as plain text (a leading = + - @ is neutralised so the
// sheet never runs it as a formula).

// payload: { suggestion: { id, kind: "accessory" | "cheat", text } }
function saveSuggestion(me, p) {
  var x = p.suggestion || {}, text = String(x.text || "").trim();
  if (!isId(x.id) || (x.kind !== "accessory" && x.kind !== "cheat") || !text || text.length > 500) throw userError("Bad suggestion.");
  if (/^[=+\-@]/.test(text)) text = "'" + text;
  return withLock(function () {
    var old = readTable("Suggestions").filter(function (r) { return r.id === x.id; })[0];
    if (old) return { ok: true, updated_at: old.updated_at }; // sent twice (weak signal): already saved
    var now = nowIso();
    upsert("Suggestions", { id: x.id, person: me.id, kind: x.kind, text: text, updated_at: now });
    return { ok: true, updated_at: now };
  });
}
