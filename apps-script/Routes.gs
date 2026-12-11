// ROUTES: the crew's 19 picked hike routes for the map (owner, Dec 11 2026). They come from AllTrails track
// downloads, so they are kept out of the public repo: one JSON file in the owner's Drive (Script Property
// ROUTES_FILE = its file id), handed only to signed-in crew. Format: { about, routes: [{ group, name, route,
// lines: [[lat, lon, lat, lon, ...], ...] }] } (group = an id from data/groups.js).
function getRoutes(me) {
  var id = PropertiesService.getScriptProperties().getProperty("ROUTES_FILE");
  if (!id) throw userError("The map routes aren't set up yet.", "gone");
  var text = DriveApp.getFileById(id).getBlob().getDataAsString();
  var doc = JSON.parse(text); // a broken file fails here, not on the phone
  if (!doc || !Array.isArray(doc.routes)) throw userError("The routes file isn't in the right format.");
  return { ok: true, routes: doc.routes };
}
