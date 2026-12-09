// CREW (the starting page, owner's layout Dec 8 2026): one tile per hiker, two columns. Each person taps their own
// tile to open their page. The tile shows their profile picture (js/faces.js), their trail name (owner, Dec 9 2026:
// the photo already shows who it is; real name if they have no trail name yet) and peaks bagged out of 46.
// Press and hold a tile to change that hiker's profile picture (yourself or anyone you log for).
var Crew = (function () {
  "use strict";
  var h = U.h, HOLD_MS = 550;

  // The profile picture panel: add / change / remove.
  function pictureSheet(p) {
    var mine = Photos.find(p.id, "profile");
    var pick = h("input", { type: "file", accept: "image/*", "aria-hidden": "true", tabindex: "-1" });
    var add = h("button", { type: "button", class: "btn wide", onclick: function () { pick.click(); } }, mine ? "Choose a new picture" : "Choose a picture");
    var close = App.sheet((p.trail || p.name) + "'s picture", h("div", null,
      h("div", { class: "row center mt" }, Faces.paint(h("span", { class: "face big", "aria-hidden": "true" }), p)),
      pick, add,
      mine ? h("button", { type: "button", class: "btn light wide mt", onclick: function () {
        Photos.remove(p.id, "profile").then(function () { close(); App.route(); }, function (e) { App.toast((e && e.message) || "That didn't work."); });
      } }, "Remove picture") : null));
    pick.addEventListener("change", function () {
      var f = pick.files && pick.files[0];
      if (!f) return;
      add.disabled = true; add.textContent = "Sending...";
      Photos.save(p.id, "profile", f).then(function () { close(); App.route(); }, function (e) {
        add.disabled = false; add.textContent = "Choose a picture";
        App.toast(e && e.name === "TypeError" ? "No signal. Try again when you have signal." : (e && e.message) || "That didn't work.");
      });
    });
  }

  // Press and hold: open the picture panel instead of the hiker's page.
  function holdable(tile, p) {
    var timer = null, held = false;
    function start() { held = false; timer = setTimeout(function () { held = true; if (navigator.vibrate) navigator.vibrate(15); pictureSheet(p); }, HOLD_MS); }
    function stop() { clearTimeout(timer); }
    tile.addEventListener("pointerdown", start);
    ["pointerup", "pointerleave", "pointercancel", "pointermove"].forEach(function (ev) {
      tile.addEventListener(ev, function (e) { if (ev !== "pointermove" || Math.abs(e.movementY) + Math.abs(e.movementX) > 6) stop(); });
    });
    tile.addEventListener("click", function (e) { if (held) { e.preventDefault(); held = false; } });
    tile.addEventListener("contextmenu", function (e) { e.preventDefault(); }); // no phone link menu on a long press
    return tile;
  }

  function tile(p) {
    var s = Rules.personStats(Data.state, p.id), shown = p.trail || p.name;
    var t = h("a", { class: "crew-tile", href: "#person/" + p.id,
      "aria-label": shown + (p.trail ? " (" + p.name + ")" : "") + ", " + s.count + " of 46 peaks. Open their page. Press and hold to change their picture." },
      Faces.paint(h("span", { class: "crew-pic", "aria-hidden": "true" }), p),
      // All 46 done: the owner's 46-R patch sits in the top right corner (owner, Dec 9 2026).
      s.count >= 46 ? h("img", { class: "crew-patch", src: "img/badges/patch-46r.svg", alt: "46-R" }) : null,
      h("span", { class: "crew-foot" }, h("b", null, shown), h("span", null, s.count + "/46 Peaks")));
    return App.canActFor(p.id) ? holdable(t, p) : t;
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
