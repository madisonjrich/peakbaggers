// @ts-check
// PATCHES: the Patches tab of a hiker's page (#person/ID/patches; replaced the drawn Badges tab, owner Dec 18 2026:
// "Replace badges with patches and show all of the patches that crew member has earned").
// Shows only real patches the hiker has earned, in three groups:
// - 46er: the round 46-R patch once they've finished the 46, with the winter rocker under it once they've finished
//   the winter 46.
// - Peaks: each bagged peak's own patch, in the order they first climbed them. Tap one to open that peak's card.
// - Bonus lists: the patch of each bonus list they've finished. Tap one to open that list.
// The pictures come from the owner's Drive through Photos.patch (never in this public repo). A patch that isn't set
// up there (or can't load with no signal) is left out rather than shown as an empty box.
var Patches = (function () {
  "use strict";
  var h = U.h;

  /** A patch picture that removes its whole tile if it can't load.
   * @param {string} name Photos.patch name @param {string} alt @param {string} cls @param {() => HTMLElement | null} tileOf */
  function img(name, alt, cls, tileOf) {
    var el = h("img", { class: cls, alt: alt, hidden: true });
    el.onload = function () { el.hidden = false; };
    el.onerror = function () { var t = tileOf(); if (t) t.remove(); };
    Photos.patch(name).then(function (u) { el.src = u; }).catch(function () { var t = tileOf(); if (t) t.remove(); });
    return el;
  }

  /** One tile: the patch, its name, and what it opens.
   * @param {string} name @param {string} label @param {string} [sub] @param {() => void} [open] @param {HTMLElement} [extra] */
  function tile(name, label, sub, open, extra) {
    /** @type {HTMLElement | null} */ var t = null;
    var pic = img(name, label + " patch", "pw-img", function () { return t; });
    t = h(open ? "button" : "div", open ? { type: "button", class: "pw-tile", onclick: open } : { class: "pw-tile" },
      h("span", { class: "pw-pics" }, pic, extra || null), h("b", null, label), sub ? h("span", null, sub) : null);
    return t;
  }

  /** @param {string} title @param {HTMLElement[]} tiles @param {boolean} [counted] show how many */
  function group(title, tiles, counted) {
    if (!tiles.length) return null;
    return h("section", { class: "pw-group" }, h("h3", { class: "sub" }, title + " ", counted ? h("span", { class: "quiet" }, String(tiles.length)) : null),
      h("div", { class: "pw-grid" }, tiles));
  }

  /** @param {Id} personId */
  function grid(personId) {
    var person = App.person(personId), s = Rules.personStats(Data.state, personId);
    /** @type {HTMLElement[]} */ var top = [];
    if (s.count >= 46) {
      var winter = s.winterCount >= 46;
      var rocker = winter ? h("img", { class: "pw-rocker", alt: "Winter rocker", hidden: true }) : null;
      if (rocker) {
        var r = rocker;
        r.onload = function () { r.hidden = false; }; r.onerror = function () { r.remove(); };
        Photos.patch("winter").then(function (u) { r.src = u; }).catch(function () { r.remove(); });
      }
      var last = s.order[45];
      top.push(tile("46r", winter ? "Winter 46er" : "46er", last && last.date ? U.niceDate(last.date) : "", undefined, rocker || undefined));
    }
    var peaks = s.order.map(function (c) {
      var pk = PEAKS.filter(function (x) { return x.id === c.peak; })[0];
      return pk ? tile("peak-" + pk.id, pk.name, c.date ? U.niceDate(c.date) : "", function () { PeakCard.open(person, pk); }) : null;
    }).filter(Boolean);
    var has = Bonus.hasFor(person);
    var lists = BONUS_LISTS.filter(function (l) { var pr = BonusRules.progress(l, has); return pr.goal > 0 && pr.done >= pr.goal; })
      .map(function (l) { return tile("bonus-" + l.id, l.name, "", function () { location.hash = "#person/" + personId + "/bonus/" + l.id; }); });
    var any = top.length + peaks.length + lists.length;
    return h("div", { class: "patch-wall mt" },
      group("46er", top), group("Peaks", /** @type {HTMLElement[]} */ (peaks), true), group("Bonus lists", lists, true),
      any ? null : h("p", { class: "quiet" }, "No patches yet."));
  }

  return { grid: grid };
})();
