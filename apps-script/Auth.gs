// AUTH: sign in with a 6-digit code sent by email, then a 90-day session.
// Only emails on the Roster tab get a code. Delete a row in Sessions to sign that phone out.

// Limits: a code works 10 minutes. Per email per day: 8 codes and 8 wrong guesses in total
// (wrong guesses are NOT reset by asking for a new code). All emails together: 60 code emails a day,
// which keeps well under Google's daily email limit.
var CODE_MINUTES = 10, CODE_TRIES = 8, CODES_PER_DAY = 8, MAIL_PER_DAY = 60, SESSION_DAYS = 90, DAY = 86400000;
var BAD_CODE = "That code didn't work. Check it, or ask for a new one.";

function secret() {
  var s = PropertiesService.getScriptProperties().getProperty("SECRET");
  if (!s) throw userError("Server not set up yet. Run setupSheets once.");
  return s;
}

function sha256Hex(text) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ("0" + (b & 255).toString(16)).slice(-2); }).join("");
}

function cleanEmail(e) { return String(e || "").trim().toLowerCase().slice(0, 200); }

function rosterByEmail(email) {
  return readTable("Roster").filter(function (p) { return p.id && cleanEmail(p.email) === email; })[0];
}

// Step 1: "email me a code". Strangers get exactly the same answers as crew (including
// "too many codes"), so this can't be used to find out who is on the crew list. Only crew get an email.
function requestCode(p) {
  var email = cleanEmail(p.email);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw userError("That doesn't look like an email address.");
  if (!anonBudget()) throw userError("Too many sign-in tries right now. Try again in an hour.", "slow_down");
  if (!rosterByEmail(email)) return strangerCode(email);
  return withLock(function () {
    var person = rosterByEmail(email);
    var row = readTable("Codes").filter(function (c) { return c.email === email; })[0] || {};
    var now = Date.now(), windowStart = +row.window_start || 0, sent = +row.sent || 0, tries = +row.tries || 0;
    if (now - windowStart > DAY) { windowStart = now; sent = 0; tries = 0; }
    if (sent >= CODES_PER_DAY || !mailBudget(!!person)) throw userError("Too many codes today. Try again tomorrow.", "slow_down");
    var code = String(parseInt(Utilities.getUuid().replace(/-/g, "").slice(0, 12), 16) % 1000000);
    while (code.length < 6) code = "0" + code;
    upsert("Codes", { email: email, code_hash: person ? sha256Hex(secret() + "|" + email + "|" + code) : "",
      expires: String(now + CODE_MINUTES * 60000), tries: String(tries), sent: String(sent + 1), window_start: String(windowStart) }, "email");
    if (person) {
      // The test copy (apps-script/TestCopy.gs) mails every code to the sheet's owner, never to the address typed.
      MailApp.sendEmail(testing() ? Session.getEffectiveUser().getEmail() : email, (testing() ? "TEST " : "") + "Peak Baggers code: " + code,
        "Your Peak Baggers sign-in code is " + code + "\n\nIt works for " + CODE_MINUTES +
        " minutes. If you didn't ask for it, ignore this email." + (testing() ? "\n\nThis is the TEST app. Typed: " + email : ""));
    }
    return { ok: true };
  });
}

// Someone not on the Roster asked for a code: same answers as crew, but nothing is written to the sheet
// (a flood of made-up emails used to add a Codes row each and slow every save). Counted in the script's cache.
function strangerCode(email) {
  var cache = CacheService.getScriptCache(), key = "rc:" + sha256Hex(email), n = +(cache.get(key) || 0);
  if (n >= CODES_PER_DAY || !mailBudget(false)) throw userError("Too many codes today. Try again tomorrow.", "slow_down");
  cache.put(key, String(n + 1), 21600); // 6 hours, the cache's longest
  return { ok: true };
}

// All sign-in calls together (they need no session, so anyone can send them): at most ANON_PER_HOUR an hour.
// Checked before the lock, so a flood can't hold up the crew's saves. Crew already signed in are not affected.
var ANON_PER_HOUR = 300;
function anonBudget() {
  var cache = CacheService.getScriptCache(), key = "anon:" + new Date().toISOString().slice(0, 13), n = +(cache.get(key) || 0);
  if (n >= ANON_PER_HOUR) return false;
  cache.put(key, String(n + 1), 3700);
  return true;
}

// Counts code emails per day for everyone together. Returns false when today's limit is used up.
function mailBudget(willSend) {
  var props = PropertiesService.getScriptProperties(), today = new Date().toISOString().slice(0, 10);
  var n = props.getProperty("MAIL_DAY") === today ? +props.getProperty("MAIL_COUNT") || 0 : 0;
  if (n >= MAIL_PER_DAY) return false;
  if (willSend) { props.setProperty("MAIL_DAY", today); props.setProperty("MAIL_COUNT", String(n + 1)); }
  return true;
}

// Step 2: type the code, get a session token for this phone.
// Every kind of failure (wrong, expired, too many tries, not crew) gets the same answer.
function verifyCode(p) {
  var email = cleanEmail(p.email), code = String(p.code || "").replace(/\D/g, "");
  if (!anonBudget()) throw userError("Too many sign-in tries right now. Try again in an hour.", "slow_down");
  if (!readTable("Codes").some(function (c) { return c.email === email; })) throw userError(BAD_CODE, "bad_code"); // no lock for strangers
  return withLock(function () {
    var row = readTable("Codes").filter(function (c) { return c.email === email; })[0];
    if (!row) throw userError(BAD_CODE, "bad_code");
    var good = row.code_hash && Date.now() <= +row.expires && +row.tries < CODE_TRIES &&
      sha256Hex(secret() + "|" + email + "|" + code) === row.code_hash;
    var person = good && rosterByEmail(email);
    if (!person) {
      upsert("Codes", { email: email, tries: String(+row.tries + 1) }, "email");
      throw userError(BAD_CODE, "bad_code");
    }
    upsert("Codes", { email: email, code_hash: "", tries: "0" }, "email"); // a code works once
    var token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "");
    var now = nowIso();
    upsert("Sessions", { id: Utilities.getUuid(), person: person.id, token_hash: sha256Hex(token),
      created: now, last_used: now, device: String(p.device || "").slice(0, 80) });
    return { ok: true, token: token, me: person.id };
  });
}

// Every crew action starts here. Throws "signin" if the phone's session is not valid.
function checkSession(token) {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) throw userError("Please sign in.", "signin");
  var h = sha256Hex(token);
  var s = readTable("Sessions").filter(function (x) { return x.token_hash === h; })[0];
  if (!s) throw userError("Please sign in.", "signin");
  var age = Date.now() - Date.parse(s.created); // NaN if the date is unreadable: treated as expired
  if (!(age >= 0 && age <= SESSION_DAYS * DAY)) throw userError("Please sign in again.", "signin");
  var me = readTable("Roster").filter(function (r) { return r.id && r.id === s.person && r.email; })[0];
  if (!me) throw userError("Not on the crew list.", "signin"); // removed from Roster = locked out at once
  if (!(Date.now() - Date.parse(s.last_used) <= DAY)) {
    withLock(function () { upsert("Sessions", { id: s.id, last_used: nowIso() }); });
  }
  return me;
}

function signOut(me, p, token) {
  var h = sha256Hex(token);
  return withLock(function () {
    var s = readTable("Sessions").filter(function (x) { return x.token_hash === h; })[0];
    if (s) upsert("Sessions", { id: s.id, token_hash: "signed-out" });
    return { ok: true };
  });
}
