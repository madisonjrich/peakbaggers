// NATURE PHOTOS ("What is this?", js/screens/nature.js; owner Dec 26 2026): passes one photo to an identification service and hands back
// the names. The services' keys stay here in Script Properties, never in the app's code, which is public:
//   PLANTNET_KEY   plants, Pl@ntNet, free up to 500 a day (https://my.plantnet.org)
//   CLAUDE_KEY     droppings and rocks, Claude by Anthropic, paid per photo (https://platform.claude.com)
// The photo isn't saved here, and nobody's name or exact location is sent: only the picture, the month and "Adirondack High Peaks".
var NATURE_DAY_MAX = { plant: 100, scat: 40, rock: 40 }; // for the whole crew, so a stuck phone can't run up a bill

function identify(me, p) {
  var kind = String(p.kind || "");
  if (!NATURE_DAY_MAX.hasOwnProperty(kind)) throw userError("Pick plant, droppings or rock.");
  if (typeof p.jpeg !== "string" || !/^[A-Za-z0-9+\/]+=*$/.test(p.jpeg)) throw userError("That photo couldn't be read.");
  var bytes = Utilities.base64Decode(p.jpeg);
  if (bytes.length < 60 || bytes.length > PHOTO_MAX_BYTES || (bytes[0] & 255) !== 0xFF || (bytes[1] & 255) !== 0xD8) throw userError("That photo couldn't be read.");
  var key = PropertiesService.getScriptProperties().getProperty(kind === "plant" ? "PLANTNET_KEY" : "CLAUDE_KEY");
  if (!key) throw userError(kind === "plant" ? "Plant matching isn't set up yet." : "Photo matching isn't set up for this yet. Use the field guide below.");
  countNature(kind);
  return kind === "plant" ? plantMatches(key, bytes) : claudeMatches(key, kind, p.jpeg, Math.min(12, Math.max(1, parseInt(p.month, 10) || 1)));
}

// One count per kind per day, kept in the Script Property NATURE_COUNT.
function countNature(kind) {
  withLock(function () {
    var props = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(), "America/New_York", "yyyy-MM-dd"), c = {};
    try { c = JSON.parse(props.getProperty("NATURE_COUNT") || "{}"); } catch (e) { c = {}; }
    if (c.day !== day) c = { day: day };
    if ((c[kind] || 0) >= NATURE_DAY_MAX[kind]) throw userError("That's the most photos for today. Try again tomorrow.");
    c[kind] = (c[kind] || 0) + 1;
    props.setProperty("NATURE_COUNT", JSON.stringify(c));
  });
}

// Run once by hand in the Apps Script editor BEFORE deploying: Google then asks for permission to reach other sites (docs/SETUP.md).
function allowNature() {
  UrlFetchApp.fetch("https://my.plantnet.org/", { muteHttpExceptions: true });
  console.log("Permission is on. Now press Deploy.");
}

// https://my.plantnet.org/doc/api/identify : scores run 0 to 1; 404 = it doesn't look like a plant.
function plantMatches(key, bytes) {
  var res = UrlFetchApp.fetch("https://my-api.plantnet.org/v2/identify/all?nb-results=4&include-related-images=true&lang=en&api-key=" + encodeURIComponent(key),
    { method: "post", payload: { images: Utilities.newBlob(bytes, "image/jpeg", "plant.jpg"), organs: "auto" }, muteHttpExceptions: true });
  var code = res.getResponseCode();
  if (code === 404) return { ok: true, matches: [], note: "That doesn't look like a plant. Try closer, on one leaf or flower." };
  if (code === 429) throw userError("Pl@ntNet has had its limit for today. Try again tomorrow.");
  if (code !== 200) { console.error("Pl@ntNet " + code + ": " + res.getContentText().slice(0, 300)); throw userError("Pl@ntNet didn't answer. Try again in a minute."); }
  var list = (JSON.parse(res.getContentText()).results || []).filter(function (r) { return r.score >= 0.05; }).slice(0, 4);
  return { ok: true, matches: list.map(function (r) {
    var s = r.species || {}, latin = String(s.scientificNameWithoutAuthor || ""), pic = (r.images || [])[0];
    return { name: String((s.commonNames || [])[0] || latin), latin: latin, word: r.score >= 0.7 ? "Strong match" : r.score >= 0.3 ? "Likely" : "Maybe",
      pic: pic && pic.url && /^https:\/\/bs\.plantnet\.org\//.test(pic.url.s) ? pic.url.s : "", credit: pic ? String(pic.citation || pic.author || "").slice(0, 120) : "" };
  }), note: list.length ? "" : "No good match. Try closer, on one leaf or flower." };
}

var NATURE_ASK = {
  scat: "The photo should show animal droppings found on or near a hiking trail. Which animals could have left them? Consider only animals that live in the Adirondacks, and dogs. " +
    "Base each match on what is visible: shape, ends, segments, contents, and size only if something in the photo gives scale.",
  rock: "The photo should show a rock, a mineral or a rock outcrop. What could it be? Most High Peaks bedrock is anorthosite; other rocks occur as bands, dikes, glacial boulders and at the edges. " +
    "Do not name anorthosite just because it is common: say what in the photo supports each match."
};
// One question with a picture, answered in a fixed shape. https://platform.claude.com/docs/en/api/messages
function claudeMatches(key, kind, jpeg, month) {
  var months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var ask = {
    model: "claude-opus-5-6", max_tokens: 8000, fallbacks: "default",
    system: "You help hikers identify things they photograph in the Adirondack High Peaks, New York. Accuracy matters more than giving an answer. " +
      "Use \"strong\" only when visible features rule out the look-alikes, \"likely\" when they favor one, \"maybe\" otherwise. " +
      "If the photo is unclear or shows something else, return no matches and say in note what to photograph instead. Never say that something is safe to touch or eat. Plain words, one short sentence per field.",
    messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: "image/jpeg", data: jpeg } },
      { type: "text", text: NATURE_ASK[kind] + " The month is " + months[month - 1] + ". Give at most three matches, best first." }] }],
    output_config: { effort: "medium", format: { type: "json_schema", schema: { type: "object", additionalProperties: false, required: ["matches", "note"], properties: {
      matches: { type: "array", items: { type: "object", additionalProperties: false, required: ["name", "sure", "why"], properties: {
        name: { type: "string" }, sure: { type: "string", enum: ["strong", "likely", "maybe"] }, why: { type: "string", description: "The visible features behind this match" } } } },
      note: { type: "string", description: "What to check on the spot to be surer, or empty" } } } } }
  };
  var res = UrlFetchApp.fetch("https://api.anthropic.com/v1/messages", { method: "post", contentType: "application/json", muteHttpExceptions: true, payload: JSON.stringify(ask),
    headers: { "x-api-key": key, "anthropic-version": "2026-10-21", "anthropic-beta": "server-side-fallback-2026-07-01" } });
  var code = res.getResponseCode(), got = null;
  if (code !== 200) { console.error("Claude " + code + ": " + res.getContentText().slice(0, 300)); throw userError("The photo service didn't answer. Try again in a minute, or use the field guide."); }
  var msg = JSON.parse(res.getContentText());
  if (msg.stop_reason === "end_turn") {
    var text = (msg.content || []).filter(function (b) { return b.type === "text"; }).map(function (b) { return b.text; }).join("");
    try { got = JSON.parse(text); } catch (e) { got = null; }
  }
  if (!got || !Array.isArray(got.matches)) { console.error("Claude stopped: " + msg.stop_reason); throw userError("No answer for that photo. Try another one."); }
  var WORDS = { strong: "Strong match", likely: "Likely", maybe: "Maybe" };
  return { ok: true, note: String(got.note || "").slice(0, 300), matches: got.matches.slice(0, 3).map(function (m) {
    return { name: String(m.name).slice(0, 80), word: WORDS[m.sure] || "Maybe", why: String(m.why).slice(0, 300) };
  }) };
}
