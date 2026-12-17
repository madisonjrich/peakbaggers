// @ts-check
// HIKING SIMULATOR: LEADERBOARD at the top of the hike list, above "Select a hike to begin." (owner, Dec 17 2026).
// Built only from what every phone shares: the finished hikes on the sheet's SimHikes tab (one row per finish). Steps
// on a hike still in progress stay on that hiker's own phone, so they don't count until the hike is finished.
// Ranked by steps on finished hikes, then by hikes finished (Claude's call). Everyone on the crew is listed, even at 0.
var HikeBoard = (function () {
  "use strict";
  var h = U.h;

  /** @returns {{ id: Id, name: string, steps: number, hikes: number }[]} */
  function rows() {
    /** @type {Record<string, { steps: number, hikes: number }>} */ var by = {};
    (Data.state.simhikes || []).forEach(function (x) {
      var s = Number(x.steps);
      if (!(s > 0)) return;
      var r = by[x.person] || (by[x.person] = { steps: 0, hikes: 0 });
      r.steps += s; r.hikes += 1;
    });
    return App.hikers().map(function (p) {
      var r = by[p.id] || { steps: 0, hikes: 0 };
      return { id: p.id, name: p.trail || p.name, steps: r.steps, hikes: r.hikes };
    }).sort(function (a, b) { return b.steps - a.steps || b.hikes - a.hikes || a.name.localeCompare(b.name); });
  }

  /** the board @returns {HTMLElement} */
  function board() {
    var list = rows(), place = 0, last = -1;
    return h("section", { class: "hike-board", "aria-label": "Leaderboard" },
      h("h2", null, "Leaderboard"),
      h("ol", null, list.map(function (r, i) {
        if (r.steps !== last) { place = i + 1; last = r.steps; } // a tie shares a place
        return h("li", { class: r.id === Data.state.me ? "me" : "" },
          h("span", { class: "hike-board-at" }, String(place)),
          h("b", null, r.name),
          h("span", null, n(r.steps) + " steps · " + r.hikes + (r.hikes === 1 ? " hike" : " hikes")));
      })));
  }
  /** @param {number} x */
  function n(x) { return Math.round(x).toLocaleString("en-US"); }

  return { board: board, rows: rows };
})();
