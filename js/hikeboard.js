// @ts-check
// HIKING SIMULATOR: LEADERBOARD at the top of the hike list, above "Select a hike to begin." (owner, Dec 17 2026).
// Built from what every phone shares: the finished hikes on the sheet's SimHikes tab (one row per finish), plus each
// hiker's hike in progress, sent about every 30 seconds (js/hikelive.js; owner, Dec 18 2026: "Can the leaderboard
// update live or close to live with step counts"). The board refreshes itself while it's on screen.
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
      return { id: p.id, name: p.trail || p.name, steps: r.steps + HikeLive.of(p.id), hikes: r.hikes };
    }).sort(function (a, b) { return b.steps - a.steps || b.hikes - a.hikes || a.name.localeCompare(b.name); });
  }

  // Drawn like an arcade high-score screen (owner, Dec 17 2026: "a graphic within the screen, keep black and white but
  // stylize like arcade leader board, keep condensed to about a third of the screen"): a black panel with a double white
  // frame, blocky capitals, 1ST / 2ND / 3RD, scores padded with zeros. It never takes more than a third of the screen
  // (a longer crew scrolls inside it). Your own row is lit up white. Layout and wording are Claude's.
  /** the board @returns {HTMLElement} */
  function board() {
    var list = rows(), place = 0, last = -1;
    var el = h("section", { class: "hike-board", "aria-label": "Leaderboard" },
      h("h2", null, "High scores"),
      h("div", { class: "hike-board-head", "aria-hidden": "true" }, h("span", null, "Rank"), h("span", null, "Name"), h("span", null, "Steps"), h("span", null, "Hikes")),
      h("ol", null, list.map(function (r, i) {
        if (r.steps !== last) { place = i + 1; last = r.steps; } // a tie shares a place
        return h("li", { class: r.id === Data.state.me ? "me" : "" },
          h("span", { class: "hike-board-at" }, ord(place)),
          h("b", null, r.name),
          h("span", { "aria-label": n(r.steps) + " steps" }, pad(r.steps)),
          h("span", { "aria-label": r.hikes + (r.hikes === 1 ? " hike" : " hikes") }, String(r.hikes)));
      })));
    HikeLive.watch(el, function () { var top = el.querySelector("ol"), y = top ? top.scrollTop : 0, next = board(); el.replaceWith(next); var o = next.querySelector("ol"); if (o) o.scrollTop = y; });
    return el;
  }
  /** 1ST, 2ND, 3RD, 4TH... @param {number} k */
  function ord(k) { var t = k % 100, e = t >= 11 && t <= 13 ? "th" : ["th", "st", "nd", "rd"][k % 10] || "th"; return k + e; }
  /** a score padded with zeros to 6 digits, arcade style (more digits if it's bigger) @param {number} x */
  function pad(x) { var s = String(Math.round(x)); while (s.length < 6) s = "0" + s; return s; }
  /** @param {number} x */
  function n(x) { return Math.round(x).toLocaleString("en-US"); }

  return { board: board, rows: rows };
})();
