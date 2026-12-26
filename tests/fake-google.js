// A FAKE Google (in-memory spreadsheet, Drive, Mail...) that runs the real apps-script/*.gs files.
// Used by tests/server-test.js and tests/property-test.js.
const fs = require("fs"), vm = require("vm"), crypto = require("crypto"), path = require("path");

function makeWorld() {
  const sheets = {}, sent = [], props = {}, drive = {}, file0 = { name: "Peak Baggers app (private)" };
  function Sheet(name) {
    const rows = [];
    const api = {
      rows, getDataRange: () => ({ getValues: () => rows.map(r => r.slice()) }),
      getLastColumn: () => Math.max(0, ...rows.map(r => r.length)), getLastRow: () => rows.length,
      getMaxRows: () => 1000, getMaxColumns: () => 26,
      appendRow: line => { rows.push(line.map(store)); },
      getRange: (r, c, nr, nc) => ({
        getValues: () => rows.slice(r - 1, r - 1 + (nr || 1)).map(x => x.slice(c - 1, c - 1 + (nc || 1))),
        setValues: v => { v.forEach((line, i) => line.forEach((val, j) => { (rows[r - 1 + i] = rows[r - 1 + i] || [])[c - 1 + j] = store(val); })); },
        setValue: val => { (rows[r - 1] = rows[r - 1] || [])[c - 1] = store(val); },
        setNumberFormat: () => {}, getFormula: () => "",
        clearContent: () => { rows.splice(r - 1, nr || 1); } // (only ever used on every row under the header)
      }),
      setFrozenRows: () => {}, deleteRow: r => rows.splice(r - 1, 1), insertRowsAfter: () => {}
    };
    return api;
  }
  // Like Sheets: a leading apostrophe means "text" and is not kept in the value.
  const incoming = []; // every value written to a cell, exactly as the server sent it (before the apostrophe rule)
  const store = v => { incoming.push(v); return (typeof v === "string" && v[0] === "'") ? v.slice(1) : v; };
  const ctx = {
    console,
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getName: () => file0.name, getSpreadsheetTimeZone: () => "America/New_York", setSpreadsheetTimeZone() {}, getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = Sheet(n)) }), flush() {} },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: "sha256" }, Charset: { UTF_8: "utf8" },
      computeDigest: (alg, text) => Array.from(crypto.createHash("sha256").update(text, "utf8").digest()).map(b => b > 127 ? b - 256 : b),
      getUuid: () => crypto.randomUUID(), formatDate: d => d.toISOString().slice(0, 10),
      base64Decode: b64 => Array.from(Buffer.from(b64, "base64")).map(b => b > 127 ? b - 256 : b),
      base64Encode: v => (typeof v === "string" ? Buffer.from(v, "utf8") : Buffer.from(v.map(b => b & 255))).toString("base64"),
      newBlob: (bytes, type, name) => ({ bytes, type, name })
    },
    Session: { getScriptTimeZone: () => "America/New_York", getEffectiveUser: () => ({ getEmail: () => "owner@x.com" }) },
    CacheService: (() => { const c = {}; return { getScriptCache: () => ({ get: k => (k in c ? c[k] : null), put: (k, v) => { c[k] = v; } }) }; })(),
    MailApp: { sendEmail: (to, subject, body) => sent.push({ to, subject, body }) },
    // Fake Google Drive: files kept in memory. Bytes are signed (-128..127) like in Apps Script.
    DriveApp: (() => {
      let n = 0; const file = (id) => ({ getId: () => id, getName: () => drive[id].name, getMimeType: () => drive[id].type || "", getParents: () => { const ps = drive[id].parent ? [drive[id].parent] : []; return { hasNext: () => ps.length > 0, next: () => ({ getId: () => ps.shift() }) }; }, getBlob: () => ({ getBytes: () => drive[id].bytes, getDataAsString: () => drive[id].text !== undefined ? drive[id].text : Buffer.from(drive[id].bytes || []).toString("utf8"), getContentType: () => drive[id].type || "image/png" }), setTrashed: v => { drive[id].trashed = v; },
        getUrl: () => "https://docs.google.com/document/d/" + id + "/edit", getOwner: () => ({ getEmail: () => "owner@x.com" }),
        getEditors: () => (drive[id].editors || []).map(e => ({ getEmail: () => e })),
        addEditors: list => { drive[id].editors = (drive[id].editors || []).concat(list); },
        isTrashed: () => !!drive[id].trashed, getSize: () => (drive[id].bytes || []).length,
        // A copy keeps the file's kind and contents (a template without a kind is a Google Doc), in the given folder.
        makeCopy: (name, into) => { const c = "doc" + (++n); drive[c] = { text: drive[id].text, bytes: drive[id].bytes, name, editors: [], type: drive[id].type || "application/vnd.google-apps.document", parent: into ? into.getId() : "folder1" }; return file(c); } });
      const folder = { getId: () => "folder1", createFile: blob => { const id = "file" + (++n); drive[id] = { bytes: blob.bytes, name: blob.name, type: blob.type, trashed: false, parent: "folder1" }; return file(id); },
        getFilesByName: name => { const ids = Object.keys(drive).filter(k => drive[k].name === name && !drive[k].trashed); return { hasNext: () => ids.length > 0, next: () => file(ids.shift()) }; } };
      // getFiles() lists the files whose drive entry has that folder id as parent (ready-made heads).
      const listing = fid => ({ getFiles: () => { const ids = Object.keys(drive).filter(k => drive[k].parent === fid && !drive[k].trashed); let i = 0;
        return { hasNext: () => i < ids.length, next: () => file(ids[i++]) }; } });
      // getFoldersByName: folders named in the test's drive entries ({ folder: true, name }).
      const byName = name => { const ids = Object.keys(drive).filter(k => drive[k].folder && drive[k].name === name && !drive[k].trashed);
        return { hasNext: () => ids.length > 0, next: () => { const id = ids.shift(); return Object.assign({}, folder, listing(id), { getId: () => id }); } }; };
      return { createFolder: () => folder, getFilesByName: folder.getFilesByName, getFoldersByName: byName, getFolderById: fid => Object.assign({}, folder, listing(fid)),
        getFileById: id => { if (!drive[id]) throw new Error("no file"); return file(id); } };
    })(),
    // Fake Docs: a doc's body is one run of text; findText / deleteText / insertText work on it like Apps Script's.
    DocumentApp: { openById: id => ({ getBody: () => ({ findText: pat => { const m = new RegExp(pat).exec(drive[id].text); return m && {
      getStartOffset: () => m.index, getEndOffsetInclusive: () => m.index + m[0].length - 1,
      getElement: () => ({ asText: () => ({ deleteText: (a, b) => { drive[id].text = drive[id].text.slice(0, a) + drive[id].text.slice(b + 1); },
        insertText: (a, v) => { drive[id].text = drive[id].text.slice(0, a) + v + drive[id].text.slice(a); } }) }) }; } }) }) },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
    Date, JSON, Math, String, Number, Array, Object, Error, parseInt
  };
  vm.createContext(ctx);
  const dir = path.join(__dirname, "..", "apps-script");
  fs.readdirSync(dir).filter(f => f.endsWith(".gs")).forEach(f => vm.runInContext(fs.readFileSync(path.join(dir, f), "utf8"), ctx, { filename: f }));
  ctx.setupSheets();
  const roster = [["p1", "ash@x.com", "Ash", "", "", "couple", "Y", "", "owner"], ["p2", "birch@x.com", "Birch", "", "", "couple", "Y", "", ""],
    ["p3", "Cedar@X.com", "Cedar", "", "", "", "Y", "", ""], ["p4", "", "Sprout", "", "", "", "Y", "p2", ""]];
  roster.forEach(r => sheets.Roster.appendRow(r));
  const call = (action, payload, token) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ action, payload, token }) } }).s);
  function signIn(email) {
    call("requestCode", { email });
    const code = sent[sent.length - 1].subject.match(/\d{6}/)[0];
    return call("verifyCode", { email, code, device: "test" }).token;
  }
  return { ctx, sheets, sent, call, signIn, drive, props, incoming, file: file0 };
}

module.exports = { makeWorld };
