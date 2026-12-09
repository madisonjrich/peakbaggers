// CREW (the starting page, owner's layout Dec 8 2026): one tile per hiker, two columns. Each person taps their own
// tile to open their page. The tile shows their profile picture (js/faces.js), their trail name (owner, Dec 9 2026:
// the photo already shows who it is; real name if they have no trail name yet) and peaks bagged out of 46.
// Press and hold a tile to change that hiker's profile picture or head cut-out (yourself or anyone you log for).
var Crew = (function () {
  "use strict";
  var h = U.h, HOLD_MS = 550;

  // One "choose / remove" pair for a picture slot: "profile" (the tile photo) or "head" (the cut-out head that floats on
  // trips; made with the iPhone's own cut-out: press and hold the person in Photos, then Share > Save Image).
  function slot(p, peak, labels, done) {
    var mine = Photos.find(p.id, peak);
    var pick = h("input", { type: "file", accept: peak === "head" ? "image/png,image/*" : "image/*", "aria-hidden": "true", tabindex: "-1" });
    var add = h("button", { type: "button", class: "btn wide mt", onclick: function () { pick.click(); } }, mine ? labels[1] : labels[0]);
    pick.addEventListener("change", function () {
      var f = pick.files && pick.files[0];
      if (!f) return;
      add.disabled = true; add.textContent = "Sending...";
      Photos.save(p.id, peak, f).then(done, function (e) {
        add.disabled = false; add.textContent = mine ? labels[1] : labels[0]; pick.value = "";
        App.toast(e && e.name === "TypeError" ? "No signal. Try again when you have signal." : (e && e.message) || "That didn't work.");
      });
    });
    return h("div", null, pick, add, mine ? h("button", { type: "button", class: "btn light wide mt", onclick: function () {
      Photos.remove(p.id, peak).then(done, function (e) { App.toast((e && e.message) || "That didn't work."); });
    } }, labels[2]) : null);
  }

  // The picture panel (press and hold a tile): the tile photo and the head cut-out.
  function pictureSheet(p) {
    var close = App.sheet((p.trail || p.name) + "'s picture", h("div", null,
      h("div", { class: "row center mt" }, Faces.paint(h("span", { class: "face big", "aria-hidden": "true" }), p),
        Photos.find(p.id, "head") ? h("span", { class: "face-big-gap" }, Faces.head(p)) : null),
      slot(p, "profile", ["Choose a picture", "Choose a new picture", "Remove picture"], again),
      slot(p, "head", ["Add a head cut-out", "Change head cut-out", "Remove head cut-out"], again)));
    function again() { close(); App.route(); }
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

  function ridge() {
    var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 120 30"); svg.setAttribute("class", "logo-ridge"); svg.setAttribute("aria-hidden", "true");
    p.setAttribute("d", "M2 28 L30 12 L40 18 L60 3 L76 16 L86 10 L118 28");
    p.setAttribute("fill", "none"); p.setAttribute("stroke", "#F8BA0F"); p.setAttribute("stroke-width", "3");
    p.setAttribute("stroke-linejoin", "round"); p.setAttribute("stroke-linecap", "round");
    svg.appendChild(p); return svg;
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
    // The logo (owner, Dec 9 2026): "Peak Baggers" in the retro National Park letters, centred, under a line drawing
    // of a ridge in the logo yellow.
    var top = h("header", { class: "top bare crew-top" }, h("h1", { class: "app-name logo" }, ridge(), h("span", null, "Peak Baggers")));
    return { top: top, body: body };
  }
  return { view: view };
})();
