// TRIP DOCS: when a plan is saved with no trip doc link, the server copies the owner's trip doc template,
// fills in the nickname, dates, peaks and who's going, shares it with the people going (as editors), and
// saves the copy's link on the plan (Trips `doc` column).
// Setup: put the template's Google Doc id in Script Properties as TRIP_DOC_TEMPLATE. Copies go in a Drive
// folder "Peak Baggers trip docs", made the first time (its id is kept as TRIP_DOC_FOLDER).
// Sharing uses DriveApp.addEditors, which emails each person a normal "shared with you" note from Google.

var PEAK_NAMES = {"marcy":"Marcy", "algonquin":"Algonquin Peak", "haystack":"Haystack", "skylight":"Skylight", "whiteface":"Whiteface Mountain", "dix":"Dix Mountain", "gray":"Gray Peak", "iroquois":"Iroquois Peak", "basin":"Basin Mountain", "gothics":"Gothics", "colden":"Colden", "giant":"Giant Mountain", "nippletop":"Nippletop", "santanoni":"Santanoni Peak", "redfield":"Redfield", "wright":"Wright Peak", "saddleback":"Saddleback Mountain", "panther":"Panther Peak", "tabletop":"Tabletop Mountain", "rocky-peak":"Rocky Peak Ridge", "macomb":"Macomb Mountain", "armstrong":"Armstrong Mountain", "hough":"Hough Peak", "seward":"Seward Mountain", "marshall":"Marshall", "allen":"Allen Mountain", "big-slide":"Big Slide Mountain", "esther":"Esther Mountain", "upper-wolfjaw":"Upper Wolfjaw", "lower-wolfjaw":"Lower Wolfjaw", "street":"Street Mountain", "phelps":"Phelps Mountain", "donaldson":"Donaldson", "seymour":"Seymour Mountain", "sawteeth":"Sawteeth", "cascade":"Cascade Mountain", "carson":"Carson Peak (South Dix)", "porter":"Porter Mountain", "colvin":"Colvin", "emmons":"Emmons", "dial":"Dial Mountain", "grace":"Grace Peak (East Dix)", "blake":"Blake", "cliff":"Cliff Mountain", "nye":"Nye Mountain", "couchsachraga":"Couchsachraga Peak"};

function tripDocFolder() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty("TRIP_DOC_FOLDER");
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* deleted by hand: make a new one */ } }
  var f = DriveApp.createFolder(testing() ? "Peak Baggers TEST trip docs" : "Peak Baggers trip docs");
  props.setProperty("TRIP_DOC_FOLDER", f.getId());
  return f;
}

// "2026-07-31" -> "Fri Jul 31, 2026" (the sheet's dates are plain text, so no time zone shift).
function niceDate(d) {
  if (!d) return "";
  var p = d.split("-").map(Number), days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return days[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()] + " " + months[p[1] - 1] + " " + p[2] + ", " + p[0];
}

// Swaps each placeholder for its value by finding it and typing over it (no replacement-pattern rules to trip
// on, so a $ or \ in a nickname comes through as typed). Capped so a value holding a placeholder can't loop.
function fill(body, placeholder, value) {
  var pattern = placeholder.replace(/[\[\]().*+?^${}|\\]/g, "\\$&");
  for (var i = 0, r = body.findText(pattern); r && i < 20; i++, r = body.findText(pattern)) {
    var t = r.getElement().asText(), at = r.getStartOffset();
    t.deleteText(at, r.getEndOffsetInclusive());
    t.insertText(at, String(value) || "-");
  }
}

// Makes the doc and returns its link, or "" if there is no template set up or Drive says no.
function makeTripDoc(trip, roster) {
  var tpl = PropertiesService.getScriptProperties().getProperty("TRIP_DOC_TEMPLATE");
  if (!tpl) return "";
  try {
    var going = roster.filter(function (r) { return String(trip.going).split(",").indexOf(r.id) >= 0; });
    var peaks = String(trip.plan).split(",").map(function (k) { return PEAK_NAMES[k] || k; }).join(", ");
    var title = trip.title || peaks;
    var copy = DriveApp.getFileById(tpl).makeCopy(title + (trip.start ? " (" + trip.start + ")" : ""), tripDocFolder());
    var body = DocumentApp.openById(copy.getId()).getBody();
    fill(body, "[Trip nickname]", title);
    fill(body, "[first day] to [last day]", trip.end ? niceDate(trip.start) + " to " + niceDate(trip.end) : niceDate(trip.start) || "[date]");
    fill(body, "[peaks]", peaks);
    fill(body, "[names]", going.map(function (r) { return r.trail || r.name; }).join(", "));
    shareTripDoc(copy, going);
    return copy.getUrl();
  } catch (e) {
    console.error("Trip doc not made: " + e);
    return "";
  }
}

// Gives everyone going (who has an email on the Roster) edit access. Used again when a plan's crew changes,
// but only on docs this script owns (a pasted link to someone else's doc is left alone).
function shareTripDoc(file, going) {
  if (testing()) return; // the test copy never shares or emails (apps-script/TestCopy.gs)
  var have = file.getEditors().map(function (u) { return u.getEmail().toLowerCase(); });
  var add = going.map(function (r) { return String(r.email || "").trim().toLowerCase(); })
    .filter(function (e, i, all) { return e && all.indexOf(e) === i && have.indexOf(e) < 0; });
  if (add.length) file.addEditors(add);
}

function reshareTripDoc(link, going) {
  var m = /\/document\/d\/([\w-]+)/.exec(link || "");
  if (!m) return;
  try {
    // Only a Google Doc the app made (it sits in the trip docs folder). Without this check, a pasted link with the
    // id of any other file you own (even this sheet) would hand edit access to the people going.
    var file = DriveApp.getFileById(m[1]), folderId = PropertiesService.getScriptProperties().getProperty("TRIP_DOC_FOLDER");
    if (file.getMimeType() !== "application/vnd.google-apps.document" || !folderId) return;
    var parents = file.getParents(), inFolder = false;
    while (parents.hasNext()) if (parents.next().getId() === folderId) inFolder = true;
    if (inFolder && file.getOwner() && file.getOwner().getEmail() === Session.getEffectiveUser().getEmail()) shareTripDoc(file, going);
  } catch (e) { console.error("Trip doc not shared: " + e); }
}
