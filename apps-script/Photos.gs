// PHOTOS: a hiker's own photo of a peak (shown on that peak's card), their profile picture (peak "profile", head cut-out PNG (peak "head"),
// shown on their Crew tile), and trip photos (any number per trip, shown on the trip card; owner Dec 9 2026).
// The pictures are saved in a folder in the sheet owner's Google Drive ("Peak Baggers photos").
// The folder is NOT shared: the only way to see a photo is through this server, as a signed-in crew member.
// The Photos tab lists who has a photo of which peak, and the Drive file id.

var PHOTO_MAX_BYTES = 450000; // the phone shrinks photos to about 1000 px first, so real ones are ~150-300 KB

// The Drive folder. Made the first time someone saves a photo; its id is kept in Script Properties.
function photoFolder() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty("PHOTO_FOLDER");
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* deleted by hand: make a new one */ } }
  var f = DriveApp.createFolder(testing() ? "Peak Baggers TEST photos" : "Peak Baggers photos");
  props.setProperty("PHOTO_FOLDER", f.getId());
  return f;
}

function photoId(person, peak) { return person + "--" + peak; }

// payload: {person, peak | trip | bonus, jpeg: base64 text}. For a peak, replaces that person's earlier photo of that peak.
function savePhoto(me, p) {
  var roster = readTable("Roster");
  if (!roster.some(function (r) { return r.id === p.person; }) || !canActFor(me, p.person, roster)) {
    throw userError("You can only add photos for yourself or someone you log for.", "forbidden");
  }
  var trip = "", bonus = "";
  if (p.bonus) {
    // A bonus-list peak (owner, Dec 15 2026): any number of photos, like a trip. Its key is the same as on the
    // Bonus tab (js/bonusrules.js itemKey); the row's peak is "b-<key>" so it can never clash with a 46er's photo.
    bonus = String(p.bonus);
    if (!/^[a-z0-9-]{3,80}$/.test(bonus)) throw userError("Bad bonus peak.");
  } else if (p.trip) {
    trip = String(p.trip);
    if (!readTable("Trips").some(function (t) { return t.id === trip && t.deleted !== "Y"; })) throw userError("That trip isn't in the log.");
  } else if (p.peak !== "profile" && p.peak !== "head" && !isPeak(p.peak)) throw userError("Bad peak.");
  if (typeof p.jpeg !== "string" || !/^[A-Za-z0-9+\/]+=*$/.test(p.jpeg)) throw userError("That photo couldn't be read.");
  var bytes = Utilities.base64Decode(p.jpeg);
  if (bytes.length > PHOTO_MAX_BYTES) throw userError("That photo is too big.");
  // Every JPEG file starts with the bytes FF D8 FF; a head cut-out (peak "head") is a PNG instead, which starts
  // with 89 50 4E 47. Anything else is refused.
  var png = !trip && !bonus && p.peak === "head";
  var okStart = png ? ((bytes[0] & 255) === 0x89 && (bytes[1] & 255) === 0x50 && (bytes[2] & 255) === 0x4E && (bytes[3] & 255) === 0x47)
    : ((bytes[0] & 255) === 0xFF && (bytes[1] & 255) === 0xD8 && (bytes[2] & 255) === 0xFF);
  if (bytes.length < 60 || !okStart) throw userError("That photo couldn't be read.");
  var file = photoFolder().createFile(Utilities.newBlob(bytes, png ? "image/png" : "image/jpeg",
    p.person + "-" + (bonus ? "bonus-" + bonus : trip ? "trip-" + trip : p.peak) + (png ? ".png" : ".jpg")));
  if (bonus) {
    return withLock(function () {
      var rec = { id: "bonus--" + p.person + "--" + Utilities.getUuid().slice(0, 8), person: p.person, peak: "b-" + bonus,
        trip: "", file: file.getId(), updated_at: nowIso(), by: me.id, deleted: "" };
      upsert("Photos", rec);
      return { ok: true, photo: rec };
    });
  }
  if (trip) {
    // Trip photos never replace each other: each one gets its own row.
    return withLock(function () {
      var rec = { id: "trip--" + trip + "--" + Utilities.getUuid().slice(0, 8), person: p.person, peak: "", trip: trip,
        file: file.getId(), updated_at: nowIso(), by: me.id, deleted: "" };
      upsert("Photos", rec);
      return { ok: true, photo: rec };
    });
  }
  return replacePhoto(me, p.person, p.peak, file);
}

// One photo per person per slot (a peak, "profile" or "head"): the new file takes over and the old one goes to the trash.
function replacePhoto(me, person, peak, file) {
  return withLock(function () {
    var id = photoId(person, peak);
    var old = readTable("Photos").filter(function (r) { return r.id === id; })[0];
    var rec = { id: id, person: person, peak: peak, file: file.getId(), updated_at: nowIso(), by: me.id, deleted: "" };
    upsert("Photos", rec);
    if (old && old.file && old.file !== rec.file) trashPhotoFile(old.file);
    return { ok: true, photo: rec };
  });
}

// payload: {person, peak}, or {id} for a trip photo or a bonus peak photo. The card goes back to the stock photo.
function deletePhoto(me, p) {
  var roster = readTable("Roster");
  var rowId = p.id ? String(p.id) : photoId(p.person, p.peak);
  var found = readTable("Photos").filter(function (r) { return r.id === rowId; })[0];
  var owner = found ? found.person : p.person;
  if (!canActFor(me, owner, roster)) throw userError("You can only remove your own photos.", "forbidden");
  return withLock(function () {
    var old = readTable("Photos").filter(function (r) { return r.id === rowId; })[0];
    if (old && old.deleted !== "Y") {
      upsert("Photos", { id: old.id, deleted: "Y", updated_at: nowIso(), by: me.id });
      trashPhotoFile(old.file);
    }
    return { ok: true };
  });
}

// payload: {file}. Only files listed on the Photos tab can be read, so no other Drive file is ever reachable.
function getPhoto(me, p) {
  var row = readTable("Photos").filter(function (r) { return r.file && r.file === p.file && r.deleted !== "Y"; })[0];
  if (!row) throw userError("That photo was removed.", "gone");
  var bytes = DriveApp.getFileById(row.file).getBlob().getBytes();
  return { ok: true, file: row.file, jpeg: Utilities.base64Encode(bytes) };
}

// payload: {name}. The 46er patch pictures live in the owner's Drive, never in the public repo (owner, Dec 10 2026).
// Their Drive file ids are Script Properties (Project Settings > Script Properties): PATCH_46R for the round 46-R
// patch, PATCH_WINTER for the winter rocker. Each peak's own patch (name "peak-<peak id>", owner Dec 11 2026) is a
// file named "<peak id>.webp" in the Drive folder whose id is PATCH_PEAKS_FOLDER. Each Stewart's scoop cut-out (name
// "scoop-<flavor id>", owner Dec 12 2026: the scoop sits in front of the flavor button's fade) is a see-through
// "<flavor id>.webp" in the folder whose id is SCOOPS_FOLDER. Each bonus list's patch (name "bonus-<list id>", owner
// Dec 15 2026) is "<list id>.webp" (or .png) in the folder whose id is BONUS_PATCHES_FOLDER (if that isn't set, the
// owner's one Drive folder named "Bonus patches" is found and remembered there). Only those files can be read this way.
function getPatch(me, p) {
  var keys = { "46r": "PATCH_46R", "winter": "PATCH_WINTER" };
  var props = PropertiesService.getScriptProperties(), name = String(p.name || ""), blob;
  var peak = /^peak-([a-z]+(-[a-z]+)*)$/.exec(name), scoop = /^scoop-(f-[a-z0-9]+(-[a-z0-9]+)*)$/.exec(name);
  var bonus = /^bonus-([a-z0-9]+(-[a-z0-9]+)*)$/.exec(name);
  if (bonus) {
    var bf = props.getProperty("BONUS_PATCHES_FOLDER");
    if (!bf) { // not set by hand: use the owner's only Drive folder named "Bonus patches", and remember it
      var found = DriveApp.getFoldersByName("Bonus patches");
      if (found.hasNext()) { var one = found.next(); if (!found.hasNext()) { bf = one.getId(); props.setProperty("BONUS_PATCHES_FOLDER", bf); } }
    }
    if (!bf) throw userError("Bonus list patches aren't set up yet.", "gone");
    var dir = DriveApp.getFolderById(bf), bfiles = dir.getFilesByName(bonus[1] + ".webp");
    if (!bfiles.hasNext()) bfiles = dir.getFilesByName(bonus[1] + ".png");
    if (!bfiles.hasNext()) throw userError("No patch for that list.", "gone");
    blob = bfiles.next().getBlob();
  } else if (scoop) {
    var sf = props.getProperty("SCOOPS_FOLDER");
    if (!sf) throw userError("Scoop cut-outs aren't set up yet.", "gone");
    var sfiles = DriveApp.getFolderById(sf).getFilesByName(scoop[1] + ".webp");
    if (!sfiles.hasNext()) throw userError("No cut-out for that flavor.", "gone");
    blob = sfiles.next().getBlob();
  } else if (peak) {
    var folder = props.getProperty("PATCH_PEAKS_FOLDER");
    if (!folder) throw userError("Peak patches aren't set up yet.", "gone");
    var files = DriveApp.getFolderById(folder).getFilesByName(peak[1] + ".webp");
    if (!files.hasNext()) throw userError("No patch for that peak.", "gone");
    blob = files.next().getBlob();
  } else {
    if (!Object.prototype.hasOwnProperty.call(keys, name)) throw userError("Bad patch.");
    var id = props.getProperty(keys[name]);
    if (!id) throw userError("That patch isn't set up yet.", "gone");
    blob = DriveApp.getFileById(id).getBlob();
  }
  return { ok: true, name: name, type: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}

// READY-MADE HEADS (owner, Dec 11 2026): head cut-outs made from the crew's photos, kept in a folder in the owner's
// Drive (never in the public repo). Script Property HEADS_FOLDER = that folder's id. Each file is a see-through PNG
// named "<first name> - <anything>.png", for example "Ash - IMG_0001.png". A hiker sees only the files named for them
// and can pick one as their head cut-out; picking copies it into the photos folder, so the ready-made file stays put.
// Files named "Everyone - <anything>.png" are offered to every hiker (owner, Dec 15 2026: the notebook doodle heads
// Sparky, Mud and Nutner as avatar options).
function headFilesFor(person) {
  var id = PropertiesService.getScriptProperties().getProperty("HEADS_FOLDER");
  if (!id) return [];
  var out = [], it = DriveApp.getFolderById(id).getFiles();
  while (it.hasNext()) {
    var f = it.next();
    if (isHeadFor(person, f)) out.push(f);
  }
  // Their own heads first, then everyone's, each by name.
  var key = function (f) { return (/^everyone\s*-/i.test(f.getName()) ? "1" : "0") + f.getName(); };
  return out.sort(function (a, b) { return key(a) < key(b) ? -1 : 1; });
}

// Is this Drive file a ready-made head offered to this person? (a PNG named for them, or for "Everyone")
function isHeadFor(person, f) {
  var name = String(person.name || "").trim().toLowerCase(), first = name.split(/\s+/)[0];
  var who = String(f.getName()).split(" - ")[0].trim().toLowerCase();
  return f.getMimeType() === "image/png" && !!who && (who === name || who === first || who === "everyone");
}

// The person the request is about, if the caller may act for them; otherwise an error.
function headPerson(me, p) {
  var roster = readTable("Roster"), person = roster.filter(function (r) { return r.id === p.person; })[0];
  if (!person || !canActFor(me, person.id, roster)) throw userError("You can only change your own avatar.", "forbidden");
  return person;
}

// One ready-made head file for this person, or an error if it isn't one of theirs.
// Opens the file by its id and checks it sits in the heads folder and is named for them (owner, Dec 17 2026: faster
// than the old way, which went through every file in the folder for each avatar shown or picked).
function headFile(person, fileId) {
  var folderId = PropertiesService.getScriptProperties().getProperty("HEADS_FOLDER"), f = null;
  if (folderId && /^[A-Za-z0-9_-]{1,200}$/.test(fileId)) {
    try { f = DriveApp.getFileById(fileId); } catch (e) { f = null; }
  }
  var inFolder = false;
  if (f && !f.isTrashed()) {
    var parents = f.getParents();
    while (parents.hasNext()) if (parents.next().getId() === folderId) { inFolder = true; break; }
  }
  if (!f || !inFolder || !isHeadFor(person, f)) throw userError("That avatar isn't there any more.", "gone");
  return f;
}

// payload: {person}. The ids of their ready-made heads (not the pictures).
function listHeads(me, p) {
  return { ok: true, heads: headFilesFor(headPerson(me, p)).map(function (f) { return f.getId(); }) };
}

// payload: {person, file}. One ready-made head picture.
function getHead(me, p) {
  var f = headFile(headPerson(me, p), String(p.file));
  return { ok: true, file: f.getId(), data: Utilities.base64Encode(f.getBlob().getBytes()) };
}

// payload: {person, file}. Makes that ready-made head their head cut-out (replaces the old one).
function pickHead(me, p) {
  var person = headPerson(me, p), f = headFile(person, String(p.file));
  if (f.getSize() > PHOTO_MAX_BYTES) throw userError("That avatar is too big.");
  // Drive copies the file itself, so the picture doesn't have to be read out and written back (faster).
  var copy = f.makeCopy(person.id + "-head.png", photoFolder());
  return replacePhoto(me, person.id, "head", copy);
}

// Moves a replaced photo to the Drive trash (Google empties it after 30 days).
function trashPhotoFile(fileId) {
  try {
    var file = DriveApp.getFileById(fileId);
    if (testing() && !testMayTrash(file)) return; // the test copy lists the live app's photos: leave those files alone
    file.setTrashed(true);
  } catch (e) { console.error("Could not trash photo " + fileId); }
}

// For readAll: the list of photos (not the pictures themselves). Empty if the Photos tab isn't there yet.
function photoList() {
  if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Photos")) return [];
  return strip(readTable("Photos")).filter(function (r) { return r.deleted !== "Y"; });
}
