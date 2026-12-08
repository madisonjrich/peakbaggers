// CREW (the starting page, owner's layout Dec 8 2026): one tile per hiker, two columns. Each person taps their own
// tile to open their page. The tile will show a profile photo the owner picks; until then a placeholder: the
// person's colour with their initial. Under it: name and peaks bagged out of 46.
var Crew = (function () {
  "use strict";
  var h = U.h;

  function initials(name) { return String(name || "?").trim().split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase(); }

  // The demo hikers' placeholder stock photos (img/crew-demo/). Only files from that folder are allowed.
  function pic(p) { return /^img\/crew-demo\/[a-z0-9-]+\.jpg$/.test(p.pic || "") ? p.pic : ""; }

  function tile(p) {
    var s = Rules.personStats(Data.state, p.id);
    return h("a", { class: "crew-tile", href: "#person/" + p.id,
      "aria-label": p.name + ", " + s.count + " of 46 peaks, " + s.winterCount + " in winter. Open their page." },
      // placeholder photo (the person's colour comes from the sheet's Roster; only a colour, so it's set as a style)
      h("span", { class: "crew-pic" + (pic(p) ? " has-photo" : ""), style: pic(p) ? "background-image:url(\"" + pic(p) + "\")" :
        /^#[0-9a-fA-F]{3,6}$/.test(p.color || "") ? "background-color:" + p.color : null, "aria-hidden": "true" }, pic(p) ? null : initials(p.name)),
      h("span", { class: "crew-foot" }, h("b", null, p.name), h("span", null, s.count + "/46")));
  }

  function view() {
    var s = Data.state;
    // Most peaks first; ties by winter peaks, then by name so the order never jumps around.
    var people = App.hikers().map(function (p) { return { p: p, st: Rules.personStats(s, p.id) }; })
      .sort(function (a, b) { return b.st.count - a.st.count || b.st.winterCount - a.st.winterCount || (a.p.name < b.p.name ? -1 : 1); });
    // The tiles stretch to fill the screen down to the bottom row (owner, Dec 8 2026): one grid row per pair.
    var grid = h("div", { class: "crew-grid" }, people.map(function (x) { return tile(x.p); }));
    grid.style.gridTemplateRows = "repeat(" + Math.max(1, Math.ceil(people.length / 2)) + ", minmax(140px, 1fr))";
    var body = h("main", { class: "screen crew" }, grid);
    // The start page carries the app's name at the top (owner, Dec 8 2026); the other main screens have no title.
    var top = h("header", { class: "top bare crew-top" }, h("h1", { class: "app-name" }, "Peak Baggers"));
    return { top: top, body: body };
  }
  return { view: view };
})();
