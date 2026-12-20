// HIKING SIMULATOR DEVELOPER MODE (owner, Dec 12 2026: "Turn on developer mode in the app so I can drag and rearrange
// the order of accessories and cheat codes, and type in the steps, virtual peak, or real peak criteria"). The settings
// are one row on the SimConfig tab (key "config", value = JSON). Only the sheet's owner (Roster role "owner") can save
// them; every phone reads them in readAll and uses them over the app's defaults (js/hikeitems.js).

var SIM_ID = /^[a-z]{1,20}$/, SIM_PERSON = /^[A-Za-z0-9_-]{1,64}$/; // item ids; Roster person ids

// payload: { config: { order: { gear: [id], codes: [id] }, rules: { id: { by, need } }, checkFrom: personId, bikeBroken: [personId],
//   live: [id], tags: { id: text }, noShades: [personId], birds: [personId], rocks: [personId] } }
// Dec 16 2026 (owner): live = new ideas put in the game; tags = taglines the owner rewrote; noShades = who can't use
// sunglasses; birds / rocks = the crew's bird and rock experts. Peak Power-ups (the old "cheat codes") keep the key "codes".
function saveSimConfig(me, p) {
  if (me.role !== "owner") throw userError("Only the sheet's owner can change the simulator settings.");
  var clean = cleanSimConfig(p.config);
  var text = JSON.stringify(clean);
  if (text.length > 45000) throw userError("Simulator settings are too big.");
  return withLock(function () {
    var now = nowIso();
    upsert("SimConfig", { key: "config", value: text, person: me.id, updated_at: now }, "key");
    return { ok: true, updated_at: now };
  });
}

// Keeps only what the app understands; anything else is dropped or refused.
function cleanSimConfig(c) {
  if (!c || typeof c !== "object") throw userError("Bad simulator settings.");
  function ids(a, max) {
    if (a === undefined) return [];
    if (!Array.isArray(a) || a.length > max || a.some(function (x) { return typeof x !== "string" || !SIM_ID.test(x); })) throw userError("Bad simulator settings.");
    return a.slice();
  }
  var out = { order: { gear: ids(c.order && c.order.gear, 120), codes: ids(c.order && c.order.codes, 120) }, rules: {}, checkFrom: "", bikeBroken: [],
    live: ids(c.live, 120), tags: {}, noShades: [], birds: [], rocks: [] };
  var rules = c.rules || {};
  if (typeof rules !== "object") throw userError("Bad simulator settings.");
  Object.keys(rules).forEach(function (k) {
    var r = rules[k], need = Number(r && r.need);
    if (!SIM_ID.test(k) || !r || ["steps", "vpeaks", "peaks"].indexOf(r.by) < 0 || !(need === Math.floor(need) && need >= 0 && need <= 10000000)) throw userError("Bad simulator settings.");
    out.rules[k] = { by: r.by, need: need };
  });
  if (c.checkFrom) { if (typeof c.checkFrom !== "string" || !SIM_PERSON.test(c.checkFrom)) throw userError("Bad simulator settings."); out.checkFrom = c.checkFrom; }
  ["bikeBroken", "noShades", "birds", "rocks"].forEach(function (key) { // lists of people (Roster ids)
    var a = c[key];
    if (a === undefined) return;
    if (!Array.isArray(a) || a.length > 30 || a.some(function (x) { return typeof x !== "string" || !SIM_PERSON.test(x); })) throw userError("Bad simulator settings.");
    out[key] = a.slice();
  });
  var tags = c.tags || {};
  if (typeof tags !== "object" || Array.isArray(tags) || Object.keys(tags).length > 160) throw userError("Bad simulator settings.");
  Object.keys(tags).forEach(function (k) { // taglines: plain text, shown with textContent in the app
    var t = tags[k];
    if (!SIM_ID.test(k) || typeof t !== "string" || t.length > 160) throw userError("Bad simulator settings.");
    if (t.trim()) out.tags[k] = t.trim();
  });
  return out;
}

// The saved settings, or null. Read by readAll.
function readSimConfig() {
  var row = readTable("SimConfig").filter(function (r) { return r.key === "config"; })[0];
  if (!row || !row.value) return null;
  try { return JSON.parse(row.value); } catch (e) { return null; }
}

// SIMULATOR LINES (owner, Dec 17 2026): quotes from a show for speech bubbles, kept only on this private sheet ("Don't
// put them in the public"). The owner types them on the SimLines tab, one per row: kind = car (said every third Car
// ride), zip (said after a zipline landing) or zipat (said to you after that). Only signed-in crew get them.
// kind = name: an accessory's display name, text "<item id>: <name>" (owner, Dec 17 2026: a crew member's name on the
// pillow pack stays on this private sheet, not in the public code).
function readSimLines() {
  return readTable("SimLines").filter(function (r) {
    return ["car", "zip", "zipat", "name", "song"].indexOf(String(r.kind).trim().toLowerCase()) >= 0 && String(r.text || "").trim();
  }).map(function (r) { return { kind: String(r.kind).trim().toLowerCase(), text: String(r.text).trim().slice(0, 200) }; });
}
