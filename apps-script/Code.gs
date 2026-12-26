// PEAK BAGGERS server: the only door into the private Google Sheet.
// Merging a change to apps-script/ into main sends the files to Google by itself (.github/workflows/deploy-apps-script.yml,
// docs/DEPLOY.md); the hand way is copying every file into the sheet's Extensions > Apps Script editor.
// Either way, then: Deploy > Manage deployments > Edit > Version: New version > Deploy.
// Otherwise the web address keeps running the old code.

// The phone sends: POST, body = JSON text {action, token, payload}.
function doPost(e) {
  var out;
  try {
    var body = (e && e.postData && e.postData.contents) || "";
    if (body.length > 700000) throw userError("Too much data in one request.");
    var req = JSON.parse(body);
    // Only a photo can be big; everything else must stay small.
    if (body.length > 200000 && !(req && req.action === "savePhoto")) throw userError("Too much data in one request.");
    out = handle(req);
  } catch (err) {
    if (!err || !err.userMessage) console.error(err && err.stack || err);
    out = err && err.userMessage ? { ok: false, error: err.userMessage, code: err.code }
      : { ok: false, error: "Server busy. It will try again.", code: "error" };
  }
  // Always JSON, even on errors (an uncaught error would send an HTML page the phone can't read).
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// Opening the web address in a browser just says it's alive. No data.
function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true, app: testing() ? "peak-baggers TEST" : "peak-baggers" }))
    .setMimeType(ContentService.MimeType.JSON);
}

// The action lists are built when a request arrives (not when the file loads), because
// Apps Script loads files one by one and the functions live in other files.
function publicActions() { return { requestCode: requestCode, verifyCode: verifyCode }; }
// Actions that need a signed-in crew member. Anything not listed here is refused.
function crewActions() {
  return { readAll: readAll, saveTrip: saveTrip, savePlan: savePlan, joinTrip: joinTrip, deleteTrip: deleteTrip, saveNote: saveNote,
    saveRating: saveRating, saveFlavor: saveFlavor, saveProfile: saveProfile, signOut: signOut,
    savePhoto: savePhoto, deletePhoto: deletePhoto, getPhoto: getPhoto, getPatch: getPatch, listHeads: listHeads, getHead: getHead, pickHead: pickHead, getRoutes: getRoutes, getCrew3d: getCrew3d, saveSimHike: saveSimHike, saveSimLive: saveSimLive, getSimLive: getSimLive, saveBonus: saveBonus, saveSuggestion: saveSuggestion, saveSimConfig: saveSimConfig,
    editTrip: editTrip, savePhotoCaption: savePhotoCaption, saveOther: saveOther, identify: identify };
}

function handle(req) {
  if (!req || typeof req.action !== "string") throw userError("Bad request.");
  keepSheetsUpToDate(); // new code may need a new tab or column (apps-script/Setup.gs)
  var payload = (req.payload && typeof req.payload === "object") ? req.payload : {};
  var pub = publicActions(), crew = crewActions();
  if (pub.hasOwnProperty(req.action)) return pub[req.action](payload);
  if (!crew.hasOwnProperty(req.action)) throw userError("Unknown action.");
  var me = checkSession(req.token); // throws if not signed in
  return crew[req.action](me, payload, req.token);
}

// Every write happens inside one lock so two phones saving at once can't clobber each other.
function withLock(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { var r = fn(); SpreadsheetApp.flush(); return r; } finally { lock.releaseLock(); }
}

// A problem the person can fix or should be told about. Code "bad" = don't retry.
// Anything else that goes wrong comes back as code "error", and the phone tries again later.
function userError(msg, code) { var e = new Error(msg); e.userMessage = msg; e.code = code || "bad"; return e; }
