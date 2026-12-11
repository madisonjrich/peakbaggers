// @ts-check
// ROUTES: the crew's 19 picked hike routes for the map (owner, Dec 11 2026). They come from AllTrails track
// downloads, so they never go in this public repo. Live: fetched once from the owner's Drive through the server
// (getRoutes, apps-script/Routes.gs), then kept on the phone. Demo: only a copy placed at img/private/routes.json
// (git-ignored), so the public demo has none and the map shows the NY DEC trails instead.
// load() resolves with [{ group, name, route, lines: [[lat, lon, lat, lon, ...], ...] }] or null.
var Routes = (function () {
  "use strict";
  var KEY = "pb.routes";
  /** @type {Route[] | null} */ var got = null;

  // Which routes a hiker has finished: every peak of the route's hike group bagged. { group id: true }.
  /** @param {Id} personId @returns {Record<string, boolean>} */
  function done(personId) {
    var st = Rules.personStats(Data.state, personId);
    /** @type {Record<string, boolean>} */ var out = {};
    GROUPS.forEach(function (g) { if (g.peaks.every(function (k) { return st.done[k]; })) out[g.id] = true; });
    return out;
  }

  function load() {
    if (got) return Promise.resolve(got);
    if (Data.demo) {
      return fetch("img/private/routes.json").then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { return (got = d && d.routes ? d.routes : null); }, function () { return null; });
    }
    try { var kept = JSON.parse(localStorage.getItem(KEY) || "null"); if (kept && kept.length) return Promise.resolve(got = kept); } catch (e) { /* ignore */ }
    return Data.call("getRoutes", {}).then(function (r) {
      if (!r || !r.ok || !Array.isArray(r.routes)) return null;
      try { localStorage.setItem(KEY, JSON.stringify(r.routes)); } catch (e) { /* storage full: fetch again next time */ }
      return (got = r.routes);
    }, function () { return null; });
  }

  return { load: load, done: done };
})();
