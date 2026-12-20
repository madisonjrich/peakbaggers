// @ts-check
// HIKING SIMULATOR: THE LIVE LEADERBOARD (owner, Dec 18 2026: "Can the leaderboard update live or close to live with
// step counts"). Every phone sends the steps on its hike in progress to the sheet's SimLive tab about every 30
// seconds while you hike (and 0 straight away when the hike ends or starts over), and the hike list asks for
// everyone's about every 30 seconds while it's on screen. The board adds those steps to the finished hikes.
// 30 seconds is Claude's number: the sheet's server takes 1 to 3 seconds a call, so faster would cost battery and
// signal for little gain. Sending is quiet and best effort: a missed one is simply sent with the next.
var HikeLive = (function () {
  "use strict";
  var EVERY_MS = 30000;
  var sent = -1, sentAt = 0, wait = 0, want = { route: "", steps: 0 };
  /** @type {Record<string, number>} */ var steps = {}; // person -> steps on their hike in progress
  /** @type {Record<string, string>} */ var routes = {}; // person -> the route of that hike (crew on the trail, js/hikesecrets4.js)
  var fetchedAt = 0;

  function live() { return !Data.demo && Data.signedIn(); }
  function push() {
    wait = 0;
    if (!live() || want.steps === sent) return;
    var w = { route: want.route, steps: want.steps };
    sent = w.steps; sentAt = Date.now();
    Data.post("saveSimLive", w).then(function (r) { if (!r || !r.ok) sent = -1; }, function () { sent = -1; });
  }
  /** Your hike in progress changed (js/screens/hike.js save()): its route and steps, or null when it ended.
   * @param {{ route: string, steps: number } | null} game */
  function mine(game) {
    want = game ? { route: game.route, steps: Math.max(0, Math.round(game.steps)) } : { route: "", steps: 0 };
    if (Data.state.me) steps[Data.state.me] = want.steps; // your own row moves at once on your phone
    if (!live()) return;
    if (!want.steps) { if (wait) clearTimeout(wait); push(); return; } // ended or started over: say so now
    if (!wait) wait = setTimeout(push, Math.max(0, EVERY_MS - (Date.now() - sentAt)));
  }
  /** Fetch everyone's hike in progress, then call done if anything changed. @param {() => void} done */
  function fetch(done) {
    if (!live()) return;
    fetchedAt = Date.now();
    Data.post("getSimLive", {}).then(function (r) {
      if (!r || !r.ok || !Array.isArray(r.live)) return;
      var was = JSON.stringify(steps);
      read(r.live);
      if (JSON.stringify(steps) !== was) done();
    }, function () { /* no signal: try again next time */ });
  }
  /** @param {SimLive[]} rows */
  function read(rows) {
    /** @type {Record<string, number>} */ var next = {};
    /** @type {Record<string, string>} */ var rt = {};
    rows.forEach(function (x) { var s = Number(x.steps); if (s > 0) { next[x.person] = Math.round(s); rt[x.person] = String(x.route || ""); } });
    routes = rt;
    if (Data.state.me && Object.prototype.hasOwnProperty.call(steps, Data.state.me)) next[Data.state.me] = steps[Data.state.me] || 0; // this phone knows its own best
    steps = next;
  }
  /** Steps on a hiker's hike in progress. @param {Id} person */
  function of(person) {
    if (!fetchedAt && Data.state.simlive) { read(Data.state.simlive); fetchedAt = 1; } // from the last full load, until the first fetch
    return steps[person] || 0;
  }
  /** Keep the board fresh while it's on screen: fetch now and every 30 s until el leaves the page.
   * @param {HTMLElement} el @param {() => void} redraw */
  function watch(el, redraw) {
    if (!live()) return;
    function tick() { if (!el.isConnected) return; if (!document.hidden) fetch(redraw); setTimeout(tick, EVERY_MS); }
    setTimeout(tick, Date.now() - fetchedAt < 5000 ? EVERY_MS : 0);
  }
  /** Crew on the same route right now, not you: where each last was (hidden extra 46, owner Dec 20 2026). @param {string} route */
  function others(route) {
    of(""); // read the last full load if nothing fetched yet
    return Object.keys(routes).filter(function (k) { return routes[k] === route && k !== Data.state.me && steps[k] > 0; }).map(function (k) { return { person: k, steps: steps[k] }; });
  }
  return { mine: mine, of: of, watch: watch, others: others };
})();
