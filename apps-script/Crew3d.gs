// CREW 3D: the crew's own 3D figures and placed photos for the 3D map (owner, Dec 26 2026). They show faces and where
// everyone has been and stayed, so they are kept out of the public repo: one folder in the owner's Drive named "Crew 3D"
// (Script Property CREW_3D_FOLDER = its id), handed out one file at a time, only to signed-in crew. js/crewfiles.js reads them.
var CREW_3D_FILE = /^(crew3d\.json|small\.json|photos-\d{1,3}\.webp|scene-[a-z]{1,20}\.webp)$/;
var CREW_3D_MAX = 8000000; // bytes; the biggest scene is about 3 MB

function crew3dFolder() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty("CREW_3D_FOLDER");
  if (!id) { // not set by hand: use the owner's only Drive folder with this name, and remember it
    var found = DriveApp.getFoldersByName("Crew 3D"), one = found.hasNext() ? found.next() : null;
    if (one && !found.hasNext()) { id = one.getId(); props.setProperty("CREW_3D_FOLDER", id); }
  }
  if (!id) throw userError("The crew's 3D files aren't set up yet.", "gone");
  return DriveApp.getFolderById(id);
}

// A 3D scene is only for the people in it (owner, Dec 26 2026: crew see only the "3d figures that they're a part of"). Each scene in
// crew3d.json has a list, who: [roster ids]. A scene without the list is shown to nobody.
function mayScene(me, s) { return !!s && Array.isArray(s.who) && s.who.indexOf(me.id) >= 0; }
function crewBook(folder) {
  var files = folder.getFilesByName("crew3d.json");
  if (!files.hasNext()) throw userError("The crew's 3D files aren't set up yet.", "gone");
  return JSON.parse(files.next().getBlob().getDataAsString());
}

// payload: {name}. One file from that folder; any other name is refused, and so is a scene this person isn't in.
function getCrew3d(me, p) {
  var name = String(p.name || "");
  if (!CREW_3D_FILE.test(name)) throw userError("Bad file name.");
  var folder = crew3dFolder(), scene = /^scene-([a-z]+)\.webp$/.exec(name);
  if (name === "crew3d.json") { // the lists, with only this person's scenes (and without who else may see them)
    var book = crewBook(folder);
    book.scenes = (book.scenes || []).filter(function (s) { return mayScene(me, s); }).map(function (s) { delete s.who; return s; });
    return { ok: true, name: name, data: Utilities.base64Encode(JSON.stringify(book), Utilities.Charset.UTF_8) };
  }
  if (scene && !mayScene(me, (crewBook(folder).scenes || []).filter(function (s) { return s.id === scene[1]; })[0])) throw userError("That 3D scene is only for the people in it.", "not_yours");
  var files = folder.getFilesByName(name);
  if (!files.hasNext()) throw userError("That 3D file isn't there.", "gone");
  var file = files.next();
  if (file.getSize() > CREW_3D_MAX) throw userError("That 3D file is too big.");
  return { ok: true, name: name, data: Utilities.base64Encode(file.getBlob().getBytes()) };
}
