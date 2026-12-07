// CHECK: small rules for what a request may contain. No sheet access here, so tests can run it.

// Must match data/peaks.js (tests/server-test.js checks this).
var PEAK_IDS = ["marcy", "algonquin", "haystack", "skylight", "whiteface", "dix", "gray", "iroquois", "basin",
  "gothics", "colden", "giant", "nippletop", "santanoni", "redfield", "wright", "saddleback", "panther", "tabletop",
  "rocky-peak", "macomb", "armstrong", "hough", "seward", "marshall", "allen", "big-slide", "esther",
  "upper-wolfjaw", "lower-wolfjaw", "street", "phelps", "donaldson", "seymour", "sawteeth", "cascade", "carson",
  "porter", "colvin", "emmons", "dial", "grace", "blake", "cliff", "nye", "couchsachraga"];

function isId(v) { return typeof v === "string" && /^[A-Za-z0-9_-]{4,64}$/.test(v); }
function isPeak(v) { return PEAK_IDS.indexOf(v) >= 0; }
function isFlavorId(v) { return typeof v === "string" && /^f-[a-z0-9-]{1,80}$/.test(v); }

// "2026-09-12", "2026-08", "2026" or "" (unknown). Real calendar days only (no Feb 30), years 1900-2100.
function isDateText(v) {
  if (v === "") return true;
  if (typeof v !== "string") return false;
  var m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(v);
  if (!m || +m[1] < 1900 || +m[1] > 2100) return false;
  if (m[2] && (+m[2] < 1 || +m[2] > 12)) return false;
  if (m[3]) {
    var daysInMonth = new Date(Date.UTC(+m[1], +m[2], 0)).getUTCDate(); // day 0 of next month = last day of this one
    if (+m[3] < 1 || +m[3] > daysInMonth) return false;
  }
  return true;
}

function text(v, max) {
  if (v === undefined || v === null) return "";
  if (typeof v !== "string" && typeof v !== "number") throw userError("Bad text field.");
  return String(v).slice(0, max);
}

function score(v) {
  if (v === "" || v === null || v === undefined) return "";
  if ((typeof v !== "string" && typeof v !== "number") || !/^\d{1,2}$/.test(String(v)) || +v < 1 || +v > 46) {
    throw userError("Scores are whole numbers from 1 to 46.");
  }
  return String(+v);
}

// Who may act as whom: yourself, anyone you manage (e.g. a parent logging for a baby), or the owner.
function canActFor(me, personId, roster) {
  if (me.id === personId || me.role === "owner") return true;
  return roster.some(function (p) { return p.id === personId && p.managed_by === me.id; });
}
