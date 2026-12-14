// SETUP: run setupSheets() once from the Apps Script editor (select it, press Run).
// It adds the app's tabs to this spreadsheet. The old tabs (List, Summary, Calc, ...) are not touched.
// Safe to run again: it only adds what is missing (new tabs, and new columns at the right end of a tab).

function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  // The crew hikes in New York: the sheet's clock is New York time (File > Settings shows it), whatever the account's default.
  ss.setSpreadsheetTimeZone("America/New_York");
  Object.keys(TABS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    var cols = TABS[name].length;
    // Every column is plain text, so dates stay "2026-09-12" and notes never turn into formulas.
    sh.getRange(1, 1, sh.getMaxRows(), Math.max(cols, sh.getMaxColumns())).setNumberFormat("@");
    if (sh.getLastRow() === 0) sh.appendRow(TABS[name]);
    else { // a column added in a later version (e.g. Trips keyFor, Dec 2026) goes on the end; existing columns stay put
      var have = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
      TABS[name].filter(function (c) { return have.indexOf(c) < 0; }).forEach(function (c) { sh.getRange(1, sh.getLastColumn() + 1).setValue(c); });
    }
    sh.setFrozenRows(1);
  });
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty("SECRET")) {
    props.setProperty("SECRET", Utilities.getUuid() + Utilities.getUuid());
  }
  photoFolder(); // makes the "Peak Baggers photos" Drive folder (and asks for the Drive permission)
  props.setProperty("SETUP_TABS", JSON.stringify(TABS)); // remembers which tabs and columns this run made
  return "Done. Now fill in the Roster tab.";
}

// Runs setupSheets by itself, once, the first time a request arrives after new code added a tab or column
// (the automatic deploy in .github/workflows/deploy-apps-script.yml can't press Run in the editor).
// It compares the tab list in Store.gs with the one the last setupSheets run saved; same list = nothing to do.
// If it fails, the request still goes on, and the error is in the editor's Executions log.
function keepSheetsUpToDate() {
  var props = PropertiesService.getScriptProperties(), want = JSON.stringify(TABS);
  if (props.getProperty("SETUP_TABS") === want) return;
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (props.getProperty("SETUP_TABS") !== want) setupSheets(); // another request may have done it while we waited
  } catch (err) {
    console.error("Automatic setupSheets failed: " + (err && err.stack || err));
  } finally { lock.releaseLock(); }
}

// Run this after deploying to check that typed text is stored exactly as typed and never becomes a formula.
// It writes test rows to Notes, reads them back, then removes them. Look at the Execution log for the result.
function checkTextSafety() {
  var tests = ["=1+1", "'Twas cold", " =2+2", "2026-09", "+great day"], good = true;
  tests.forEach(function (t, i) {
    var id = "safety-test-" + i;
    upsert("Notes", { id: id, trip: "none", person: "none", text: t, updated_at: nowIso(), deleted: "Y" });
    var row = readTable("Notes").filter(function (n) { return n.id === id; })[0];
    var cell = tab("Notes").getRange(row._row, 4);
    var ok = cell.getFormula() === "" && row.text === t;
    if (!ok) { good = false; console.log("NOT SAFE: typed [" + t + "] came back as [" + row.text + "] formula [" + cell.getFormula() + "]"); }
    tab("Notes").deleteRow(row._row);
  });
  console.log(good ? "SAFE: every test note stayed exactly as typed." : "Tell Claude what the lines above say.");
  return good;
}
