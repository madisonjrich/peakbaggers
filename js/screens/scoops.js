// @ts-check
// SCOOPS: Stewart's hard ice cream. Each flavor shows the crew's average; its card shows everyone's rating and review.
// #scoops/<tripId> (the button after saving a trip) picks that trip for new ratings.
var Scoops = (function () {
  "use strict";
  var h = U.h, filter = "all";
  var fromTrip = "";    // trip picked by the address, if any
  /** @type {((justRated?: string) => void) | null} */ var redraw = null;    // redraws the list in place (keeps your scroll spot); set by view()
  // Tagline under the Tried bar (owner asked for a funny one, Dec 11 2026; wording is Claude's, to confirm).
  var TAGLINE = "Calories burned, calories returned. One scoop per peak, minimum.";

  /** A flavor on Stewart's list, or one the crew added (custom). @typedef {Flavor & { custom?: boolean }} AnyFlavor */
  /** @returns {AnyFlavor[]} */
  function allFlavors() {
    return FLAVORS.concat(Data.state.flavors.map(function (f) { return { id: f.id, name: f.name, custom: true }; }))
      .sort(function (a, b) { return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });
  }
  /** @param {string} fid */
  function myRating(fid) {
    return Rules.flavorScores(Data.state, fid).latest[Data.state.me];
  }

  // The scoop card (owner's layout, Dec 9 2026; condensed Dec 11, see rate()): the whole scoop, then one block per crew
  // member with their score, review and the trip it was tried on (only if there is one). Rate opens a slider from 0 to 46. 0 is a real (terrible) score; "_" means not scored yet, and
  // "Clear" sets it back to "_" (owner, Dec 9 2026).
  /** @param {Id} id */
  function tripOf(id) { return Data.state.trips.filter(function (x) { return x.id === id && x.deleted !== "Y"; })[0]; }
  /** @param {Id} personId */
  function autoTrip(personId) {
    // A new rating goes with the trip you came from, else a trip you were on today.
    var s = Data.state, mine = Rules.climbsOf(s, personId).map(function (c) { return c.trip; });
    if (fromTrip && mine.indexOf(fromTrip) >= 0) return fromTrip;
    return mine.filter(function (id) { var t = tripOf(id); return t && t.start === U.today(); })[0] || "";
  }


  // The trip a rating came from, as a link to its trip card (owner, Dec 9 2026, round 17), labelled "Trip: <name>"
  // (owner, Dec 11 2026).
  /** @param {Trip} t */
  function tripLink(t) {
    return h("button", { type: "button", class: "review-trip small link", onclick: function () { Trips.open(t.id); } }, "Trip: " + U.tripTitle(t));
  }

  // The rating card (owner, Dec 11 2026: condensed; the whole scoop shown, the same size for every flavor; each crew
  // member by their avatar and name only; a Rate button; type sizes like the flavor list). One compact block per hiker:
  // avatar, name, score on one line with the Rate button; the slider opens under it; a one-line review that grows.
  /** One hiker's rating as it's being changed on the card. @typedef {{ val: number | null, p: Person, prev: Rating | undefined, note: HTMLTextAreaElement, trip: Id | undefined, t: Trip | null }} Edit */
  /** @param {AnyFlavor} f */
  function rate(f) {
    var s = Data.state, latest = Rules.flavorScores(s, f.id).latest;
    /** @type {Edit[]} */ var edits = [];
    var blocks = App.hikers().map(function (p) {
      var prev = latest[p.id], who = p.trail || p.name; // anyone can rate and review for anyone (owner, Dec 9 2026)
      var tripId = prev ? prev.trip : autoTrip(p.id), t = tripId ? tripOf(tripId) : null;
      var val = prev && prev.score !== "" && prev.score != null ? +prev.score : null;
      var score = h("span", { class: "rate-score" });
      var box = h("div", { class: "rate-block" });
      var note = h("textarea", { class: "review", rows: "1", maxlength: "1000", placeholder: "Review", "aria-label": who + "'s review" }, prev ? prev.note : "");
      function grow() { note.style.height = "auto"; note.style.height = Math.max(40, note.scrollHeight + 2) + "px"; }
      note.addEventListener("input", grow);
      /** @type {Edit} */ var ed = { val: val, p: p, prev: prev, note: note, trip: tripId, t: t };
      var slider = h("input", { type: "range", min: "0", max: "46", step: "1", value: String(val === null ? 23 : val), class: "scoop-slider", "aria-label": who + "'s rating, 0 to 46" });
      function show() { U.clear(score); score.appendChild(h("b", null, ed.val === null ? "_" : String(ed.val))); score.appendChild(document.createTextNode("/46")); }
      show();
      var clear = h("button", { type: "button", class: "chip slider-clear", onclick: function () { ed.val = null; show(); } }, "Clear");
      var wrap = h("div", { class: "slider-wrap", hidden: "" }, slider, clear);
      slider.addEventListener("input", function () { ed.val = +slider.value; show(); });
      var btn = h("button", { type: "button", class: "chip rate-btn", "aria-expanded": "false", onclick: function () {
        wrap.hidden = !wrap.hidden; btn.setAttribute("aria-expanded", String(!wrap.hidden)); btn.textContent = wrap.hidden ? "Rate" : "Done";
        if (!wrap.hidden) slider.focus();
      } }, "Rate");
      box.appendChild(h("div", { class: "rate-head" }, Faces.head(p), h("span", { class: "rate-name" }, who), score, btn));
      box.appendChild(wrap);
      box.appendChild(note);
      if (t) box.appendChild(tripLink(t));
      edits.push(ed);
      setTimeout(grow, 0);
      return box;
    });
    var pic = photoOf(f.id);
    var scoop = null;
    if (pic) {
      // The whole scoop, never cropped (background-size: contain), in a box the same height for every flavor, on the
      // white, like Stewart's own pictures.
      scoop = h("div", { class: "scoop-pic", role: "img", "aria-label": f.name });
      scoop.style.backgroundImage = "url(\"" + pic + "\")";
    }
    var close = App.sheet(f.name, h("div", null, scoop, blocks,
      edits.length ? h("button", { class: "btn wide mt", onclick: function () {
        var saved = 0;
        edits.forEach(function (e) {
          var v = e.val === null ? "" : String(e.val), n = e.note.value.trim();
          var old = e.prev ? { v: e.prev.score || "", n: e.prev.note || "" } : { v: "", n: "" };
          if (v === String(old.v) && n === old.n) return; // nothing changed for this person
          Data.send("saveRating", { rating: { id: e.prev ? e.prev.id : U.newId(), flavor: f.id, person: e.p.id, score: v, trip: e.trip,
            date: e.t ? e.t.start : (e.prev && e.prev.date) || U.today(), note: n } });
          saved++;
        });
        close();
        if (saved) { App.toast(f.name + " saved."); if (redraw) redraw(f.id); else App.route(); }
      } }, "Save") : null), "scoop-sheet");
  }

  function addFlavor() {
    var name = h("input", { type: "text", id: "fname", maxlength: "60" });
    var close = App.sheet("Add a flavor", h("div", null,
      h("label", { for: "fname" }, "Flavor name"), name,
      h("button", { class: "btn wide mt", onclick: function () {
        var n = name.value.trim(); if (!n) return;
        if (allFlavors().some(function (f) { return f.name.toLowerCase() === n.toLowerCase(); })) { close(); App.toast("Already on the list."); return; }
        // Crew flavors get ids starting "f-crew-" plus a random tail, so names in any language work.
        var slug = n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
        var id = "f-crew-" + (slug ? slug + "-" : "") + U.newId().replace(/[^a-z0-9]/g, "").slice(0, 8);
        Data.send("saveFlavor", { flavor: { id: id, name: n } }); close();
        App.toast(n + " added."); if (redraw) redraw(id); else App.route();
      } }, "Add")));
  }

  // The link to Stewart's picture of a flavor (data/flavor-photos.js), only if it really is on Stewart's image server.
  /** @param {string} id */
  function photoOf(id) {
    var u = typeof FLAVOR_PHOTOS !== "undefined" && Object.prototype.hasOwnProperty.call(FLAVOR_PHOTOS, id) ? FLAVOR_PHOTOS[id] : "";
    return /^https:\/\/e2rvpv7nqoq\.exactdn\.com\/[^"'()\\\s]+$/.test(u) ? u : "";
  }

  // One line per flavor: its name and the crew's average rating, "Crew rating: 32/46 Scoops" plus the Scoops icon
  // from the bottom bar (owner, Dec 9 2026). Nobody has scored it yet: "_/46".
  /** The crew's average to one decimal, or "_" when nobody has scored it. @param {FlavorScore} sc */
  function avgText(sc) { return sc.n && sc.avg !== null ? String(Math.round(sc.avg * 10) / 10) : "_"; }
  /** @param {FlavorScore} sc */
  function crewText(sc) { return "Crew rating: " + avgText(sc) + "/46 Scoops "; }
  // On the button the crew rating is a score chip (owner, Dec 10 2026: "a trendy way to show the crew rating"):
  // a small "Rating" label over a big number and "/46" (owner, Dec 10 2026: no icon). Screen readers get the full sentence.
  /** @param {FlavorScore} sc */
  function crewChip(sc) {
    var n = avgText(sc);
    return h("span", { class: "rating crew-chip", "aria-label": crewText(sc).trim() },
      h("span", { class: "chip-label", "aria-hidden": "true" }, "Rating"),
      h("span", { class: "chip-score", "aria-hidden": "true" }, h("b", null, n), h("small", null, "/46")));
  }

  // Pictures load in the background a moment after the app opens (owner, Dec 9 2026: on first open the buttons were
  // black and the pictures popped in one by one). Each button shows its picture's average colour until the picture is
  // ready, then the picture fades in over it; once loaded they come straight from the phone's cache.
  /** @type {Record<string, boolean>} */ var loaded = {};
  /** @type {Record<string, HTMLImageElement> | null} */ var warming = null;
  function warm() {
    if (warming || typeof FLAVOR_PHOTOS === "undefined") return;
    /** @type {Record<string, HTMLImageElement>} */ var w = {};
    warming = w;
    Object.keys(FLAVOR_PHOTOS).forEach(function (id) {
      var u = photoOf(id); if (!u) return;
      var img = new Image(); img.decoding = "async";
      img.onload = function () { loaded[u] = true; }; img.src = u; w[u] = img;
    });
  }
  /** @param {string} id */
  function colourOf(id) {
    var c = typeof FLAVOR_COLORS !== "undefined" && Object.prototype.hasOwnProperty.call(FLAVOR_COLORS, id) ? FLAVOR_COLORS[id] : "";
    return /^#[0-9a-f]{6}$/i.test(c) ? c : "";
  }
  // The scoop itself in front of the fade (owner, Dec 12 2026: "don't fade the scoop, bring this in front on the fade
  // layer"): a see-through cut-out of the same Stewart's picture (kept in the owner's Drive, never in the repo; made
  // by Claude with a background-removal model), laid exactly over the faded picture at the same size and spot. If
  // there's no cut-out for a flavor (or it can't load), the button just keeps the faded picture.
  /** @param {HTMLElement} row @param {string} id */
  function cutOut(row, id) {
    if (row.querySelector(".scoop-cut")) return;
    Photos.patch("scoop-" + id).then(function (u) {
      var im = new Image();
      im.onload = function () {
        if (row.querySelector(".scoop-cut")) return;
        var cut = U.h("span", { class: "scoop-cut", "aria-hidden": "true" });
        cut.style.backgroundImage = "url(\"" + u + "\")";
        row.insertBefore(cut, row.firstChild);
        row.classList.add("has-cut");
      };
      im.src = u;
    }).catch(function () { /* no cut-out: keep the faded picture */ });
  }
  /** @param {HTMLElement} row @param {string} id @param {string} pic @param {string} wash */
  function paintRow(row, id, pic, wash) {
    var bg = wash + ", url(\"" + pic + "\")";
    row.dataset.pic = pic;
    if (colourOf(id)) row.style.backgroundColor = colourOf(id);
    var img = (warming && warming[pic]) || new Image();
    if (loaded[pic] && img.naturalWidth) { fit(); return; }
    // Not ready yet: show the colour under the wash, then fade the picture in.
    row.style.backgroundImage = wash;
    function show() { loaded[pic] = true; row.classList.add("fade-in"); fit(); }
    // Most of Stewart's pictures are only 300-600 px wide, so zoomed across the whole button they looked pixelated
    // (owner, Dec 10 2026: "okay if it doesn't fill the whole button"). Every picture now sits behind the flavor name,
    // all the same size and framing (owner: "like Heavenly Medley"), faded into a light button.
    function fit() {
      if (!img.naturalWidth) { row.style.backgroundImage = bg; return; }
      row.classList.add("pic-small");
      row.style.backgroundImage = "none";
      // The rest of the button is a dark tint of the flavor's own colour (owner, Dec 11 2026: the light one made the page
      // much brighter than the rest of the app; a green "tried" colour
      // and a checker for untried flavors were tried and dropped the same day).
      if (colourOf(id)) { var tint = "color-mix(in srgb, " + colourOf(id) + " 30%, #1c1d21)"; row.style.backgroundColor = tint; row.style.setProperty("--tint-bg", tint); }
      row.style.setProperty("--pic", "url(\"" + pic + "\")");
      var pos = typeof FLAVOR_PHOTO_POS !== "undefined" && /^\d{1,3}% \d{1,3}%$/.test(FLAVOR_PHOTO_POS[id] || "") ? FLAVOR_PHOTO_POS[id] : "";
      if (pos) row.style.setProperty("--pic-pos", pos);
      var zoom = typeof FLAVOR_PHOTO_ZOOM !== "undefined" && /^\d{2,3}%$/.test(FLAVOR_PHOTO_ZOOM[id] || "") ? FLAVOR_PHOTO_ZOOM[id] : "";
      if (zoom) row.style.setProperty("--pic-size", zoom + " auto");
      cutOut(row, id);
    }
    if (img.complete && img.naturalWidth) show(); else { img.addEventListener("load", show); if (!img.src) img.src = pic; }
  }

  /** @param {string[]} args @returns {View} */
  function view(args) {
    var s = Data.state, list = h("div", { class: "flavors-list" }), chips = h("div", { class: "chips" });
    var flavors = allFlavors();
    var t = args && args[0] ? s.trips.filter(function (x) { return x.id === args[0] && x.deleted !== "Y"; })[0] : null;
    fromTrip = t ? t.id : "";
    var triedCount = h("span"), fill = h("div", { class: "fill" }), bar = h("div", { class: "pbar", role: "img" }, fill);
    // justRated: the flavor just saved, briefly marked so you can see it took.
    /** @param {string} [justRated] */
    function draw(justRated) {
      flavors = allFlavors();
      var tried = flavors.filter(function (f) { return myRating(f.id); }).length;
      triedCount.textContent = tried + " / " + flavors.length;
      fill.style.width = (flavors.length ? tried / flavors.length * 100 : 0).toFixed(1) + "%";
      bar.setAttribute("aria-label", "Tried " + tried + " of " + flavors.length);
      U.clear(list); U.clear(chips);
      [["all", "All"], ["untried", "Untried"], ["mine", "Mine"], ["top", "Crew favorites"]].forEach(function (c) {
        chips.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(filter === c[0]), onclick: function () { filter = c[0]; draw(); } }, c[1]));
      });
      var rows = flavors.map(function (f) { return { f: f, sc: Rules.flavorScores(s, f.id), mine: myRating(f.id) }; });
      if (filter === "untried") rows = rows.filter(function (r) { return !r.mine; });
      if (filter === "mine") rows = rows.filter(function (r) { return r.mine; });
      if (filter === "top") rows = rows.filter(function (r) { return r.sc.n; }).sort(function (a, b) { return (b.sc.avg || 0) - (a.sc.avg || 0); }); // all have an average here
      rows.forEach(function (r) {
        var cls = "flavor" + (r.mine ? "" : " untried") + (r.f.id === justRated ? " just-rated" : "");
        var pic = photoOf(r.f.id);
        var row = h("button", { class: cls + (pic ? " pic" : ""), onclick: function () { rate(r.f); } },
          h("span", { class: "grow" }, r.f.name), crewChip(r.sc));
        // Stewart's own picture of the flavor, zoomed in as the button's wallpaper. A dark wash on the left keeps the
        // name readable; if the picture fails to load the button just shows its plain dark colour.
        if (pic && typeof FLAVOR_PHOTO_POS !== "undefined" && /^\d{1,3}% \d{1,3}%$/.test(FLAVOR_PHOTO_POS[r.f.id] || "")) row.style.backgroundPosition = FLAVOR_PHOTO_POS[r.f.id];
        // Average colour first, then the picture (already loading in the background since the app opened).
        if (pic) paintRow(row, r.f.id, pic, "linear-gradient(90deg, rgba(14,15,19,.5), rgba(14,15,19,.12) 55%, rgba(14,15,19,.3))");
        list.appendChild(row);
        if (r.f.id === justRated) {
          row.scrollIntoView({ block: "nearest" });
          setTimeout(function () { row.classList.remove("just-rated"); }, 2500);
        }
      });
      if (!rows.length) list.appendChild(h("p", { class: "mt" }, "Nothing here yet."));
    }
    redraw = draw;
    draw();
    var body = h("main", { class: "screen" },
      h("div", { class: "row between page-hint-row" }, h("span", { class: "page-hint" }, "Tried"), h("span", { class: "page-hint" }, triedCount)), // same top line as Crew and Trips (owner, Dec 11 2026)
      bar,
      h("p", { class: "scoops-tagline" }, TAGLINE),
      h("div", { class: "mt" }, list),
      h("button", { class: "btn light wide mt", onclick: addFlavor }, "Add a flavor"),
      h("p", { class: "fine" }, "Flavor list: ", h("a", { href: FLAVOR_SOURCE, target: "_blank", rel: "noopener" }, "Stewart's"), " (seasonal flavors may be missing)."));
    // Filters sit in the dock above the menu, in thumb reach (owner, Dec 9 2026, round 17).
    return { top: App.top("Scoops", t ? U.tripTitle(t) : ""), body: body, dock: chips };
  }
  return { view: view, warm: warm };
})();
