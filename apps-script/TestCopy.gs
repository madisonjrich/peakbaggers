// TEST COPY: makes a COPY of the app's sheet safe to try things on (owner, Dec 26 2026; steps in docs/TEST-SITE.md).
// The same server code runs in the live sheet and in the test copy. The Script Property TEST_APP = Y (set by
// setupTestCopy below, only ever in the copy) switches these on. On the live sheet testing() is false and nothing changes:
//   - sign-in codes go to the sheet's owner only, whatever email was typed (Auth.gs);
//   - trip docs are not shared with anyone, so no "shared with you" emails (TripDocs.gs);
//   - replacing or removing a photo never touches the live app's photo files (Photos.gs).
var TEST_DOMAIN = "@example.com"; // reserved for examples: nobody has such an address, and no mail is sent to it

function testing() { return PropertiesService.getScriptProperties().getProperty("TEST_APP") === "Y"; }

// Run once in the copy, from the Apps Script editor, BEFORE its first deployment.
function setupTestCopy() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), props = PropertiesService.getScriptProperties();
  if (!/\bTEST\b/.test(ss.getName())) throw new Error("STOPPED, nothing changed: this sheet's name doesn't have TEST in it. Only run this in the test copy.");
  if (props.getProperty("SECRET") && !testing()) throw new Error("STOPPED, nothing changed: this server is already set up as a live one. Tell Claude.");
  props.setProperty("TEST_APP", "Y");
  setupSheets();
  ["Sessions", "Codes"].forEach(function (name) { // nobody is signed in to the copy
    var sh = tab(name);
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent();
  });
  // Real emails out. Each hiker signs in as <id>@example.com, and every code comes to the owner.
  var crew = readTable("Roster").filter(function (r) { return r.id; });
  upsertMany("Roster", crew.map(function (r) { return { id: r.id, email: r.id + TEST_DOMAIN }; }));
  // Trip doc links out: they open the crew's real docs.
  upsertMany("Trips", readTable("Trips").filter(function (t) { return t.id && t.doc; }).map(function (t) { return { id: t.id, doc: "" }; }));
  var missing = findDriveFiles(props);
  console.log("DONE. This sheet is now the TEST copy.\nSign in with: " + crew.map(function (r) { return r.id + TEST_DOMAIN; }).join(", ") +
    "\nEvery code goes to " + Session.getEffectiveUser().getEmail() +
    (missing.length ? "\nNot found in Drive (those pictures just won't show): " + missing.join(", ") : "\nAll the picture folders were found."));
}

// A copied sheet doesn't bring the Script Properties along, so find the same Drive files by name. The app only reads
// these (or copies from them). Two files with one name = can't tell which, so it's reported instead of guessed.
function findDriveFiles(props) {
  var files = { TRIP_DOC_TEMPLATE: "Trip doc template (Peak Baggers)", PATCH_46R: "patch-46r.png", PATCH_WINTER: "winter-rocker.png", ROUTES_FILE: "peak-baggers-routes.json" };
  var folders = { PATCH_PEAKS_FOLDER: "Peak patches", SCOOPS_FOLDER: "Scoop cut-outs", HEADS_FOLDER: "App heads", BONUS_PATCHES_FOLDER: "Bonus patches", CREW_3D_FOLDER: "Crew 3D" };
  var missing = [];
  function look(key, name, found) {
    if (props.getProperty(key)) return;
    var one = found.hasNext() ? found.next() : null;
    if (!one || found.hasNext()) missing.push(name); else props.setProperty(key, one.getId());
  }
  Object.keys(files).forEach(function (k) { look(k, files[k], DriveApp.getFilesByName(files[k])); });
  Object.keys(folders).forEach(function (k) { look(k, folders[k], DriveApp.getFoldersByName(folders[k])); });
  return missing;
}

// In the test copy a photo file may only be trashed if the test copy made it (it sits in the test photos folder).
function testMayTrash(file) {
  var mine = photoFolder().getId(), parents = file.getParents();
  while (parents.hasNext()) if (parents.next().getId() === mine) return true;
  return false;
}
