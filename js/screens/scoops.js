// SCOOPS: Stewart's hard ice cream. Each flavor shows the crew's average; its card shows everyone's rating and review.
// #scoops/<tripId> (the button after saving a trip) picks that trip for new ratings.
var Scoops = (function () {
  "use strict";
  var h = U.h, filter = "all";
  var fromTrip = "";    // trip picked by the address, if any
  var redraw = null;    // redraws the list in place (keeps your scroll spot); set by view()

  function allFlavors() {
    return FLAVORS.concat(Data.state.flavors.map(function (f) { return { id: f.id, name: f.name, custom: true }; }))
      .sort(function (a, b) { return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });
  }
  function myRating(fid) {
    return Rules.flavorScores(Data.state, fid).latest[Data.state.me];
  }

  // The scoop card (owner's layout, Dec 9 2026): the flavor's own picture as wallpaper, then one block per crew member:
  // "Ash's rating: 32/46 Scoops", their review tucked in under it, and the trip it was tried on (only if there is one).
  // Tap your own rating to get a slider from 0 to 46. 0 means "no score yet" (the sheet only takes 1 to 46).
  function tripOf(id) { return Data.state.trips.filter(function (x) { return x.id === id && x.deleted !== "Y"; })[0]; }
  function autoTrip(personId) {
    // A new rating goes with the trip you came from, else a trip you were on today.
    var s = Data.state, mine = Rules.climbsOf(s, personId).map(function (c) { return c.trip; });
    if (fromTrip && mine.indexOf(fromTrip) >= 0) return fromTrip;
    return mine.filter(function (id) { var t = tripOf(id); return t && t.start === U.today(); })[0] || "";
  }
  function scoreLine(label, val) {
    return h("span", { class: "rating" }, label + ": " + (val || "_") + "/46 Scoops ", App.icon("scoops"));
  }

  function rate(f) {
    var s = Data.state, latest = Rules.flavorScores(s, f.id).latest, edits = [];
    var blocks = App.hikers().map(function (p) {
      var prev = latest[p.id], who = (p.trail || p.name) + "'s rating", can = App.canActFor(p.id);
      var tripId = prev ? prev.trip : can ? autoTrip(p.id) : "", t = tripId ? tripOf(tripId) : null;
      var val = prev && prev.score ? +prev.score : 0;
      var line = h("span", null, scoreLine(who, val));
      var box = h("div", { class: "rate-block" });
      if (!can) {
        box.appendChild(h("div", { class: "rate-line" }, line));
        if (prev && prev.note) box.appendChild(h("p", { class: "review small" }, prev.note));
        if (t) box.appendChild(h("p", { class: "review-trip small" }, U.tripTitle(t)));
        return box;
      }
      var slider = h("input", { type: "range", min: "0", max: "46", step: "1", value: String(val), class: "scoop-slider", "aria-label": who + ", 0 to 46" });
      var wrap = h("div", { class: "slider-wrap", hidden: "" }, slider);
      slider.addEventListener("input", function () { U.clear(line); line.appendChild(scoreLine(who, +slider.value)); });
      var note = h("textarea", { class: "review", maxlength: "1000", placeholder: "Review", "aria-label": (p.trail || p.name) + "'s review" }, prev ? prev.note : "");
      box.appendChild(h("button", { type: "button", class: "rate-line", "aria-expanded": "false", onclick: function () {
        wrap.hidden = !wrap.hidden; this.setAttribute("aria-expanded", String(!wrap.hidden)); if (!wrap.hidden) slider.focus();
      } }, line));
      box.appendChild(wrap);
      box.appendChild(note);
      if (t) box.appendChild(h("p", { class: "review-trip small" }, U.tripTitle(t)));
      edits.push({ p: p, prev: prev, slider: slider, note: note, trip: tripId, t: t });
      return box;
    });
    var close = App.sheet(f.name, h("div", null, blocks,
      edits.length ? h("button", { class: "btn wide mt", onclick: function () {
        var saved = 0;
        edits.forEach(function (e) {
          var v = +e.slider.value ? String(+e.slider.value) : "", n = e.note.value.trim();
          var old = e.prev ? { v: e.prev.score || "", n: e.prev.note || "" } : { v: "", n: "" };
          if (v === String(old.v) && n === old.n) return; // nothing changed for this person
          Data.send("saveRating", { rating: { id: e.prev ? e.prev.id : U.newId(), flavor: f.id, person: e.p.id, score: v, trip: e.trip,
            date: e.t ? e.t.start : (e.prev && e.prev.date) || U.today(), note: n } });
          saved++;
        });
        close();
        if (saved) { App.toast(f.name + " saved."); if (redraw) redraw(f.id); else App.route(); }
      } }, "Save") : null), "scoop-sheet");
    var pic = photoOf(f.id);
    if (pic) {
      close.panel.classList.add("pic");
      close.panel.style.backgroundImage = "linear-gradient(180deg, rgba(14,15,19,.55), rgba(14,15,19,.82) 40%, rgba(14,15,19,.92)), url(\"" + pic + "\")";
      if (typeof FLAVOR_PHOTO_POS !== "undefined" && /^\d{1,3}% \d{1,3}%$/.test(FLAVOR_PHOTO_POS[f.id] || "")) close.panel.style.backgroundPosition = FLAVOR_PHOTO_POS[f.id];
    }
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
  function photoOf(id) {
    var u = typeof FLAVOR_PHOTOS !== "undefined" && Object.prototype.hasOwnProperty.call(FLAVOR_PHOTOS, id) ? FLAVOR_PHOTOS[id] : "";
    return /^https:\/\/e2rvpv7nqoq\.exactdn\.com\/[^"'()\\\s]+$/.test(u) ? u : "";
  }

  // One line per flavor: its name and the crew's average rating, "Crew rating: 32/46 Scoops" plus the Scoops icon
  // from the bottom bar (owner, Dec 9 2026). Nobody has scored it yet: "_/46".
  function crewText(sc) { return "Crew rating: " + (sc.n ? String(Math.round(sc.avg * 10) / 10) : "_") + "/46 Scoops "; }

  // Set a row's picture once it is within about two screens of view; the rest wait until you scroll near them.
  var watcher = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(function (seen) {
    seen.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.style.backgroundImage = e.target.dataset.bg; delete e.target.dataset.bg; watcher.unobserve(e.target);
    });
  }, { rootMargin: "800px 0px" }) : null;
  function later(row, bg) {
    if (!watcher) { row.style.backgroundImage = bg; return; }
    row.dataset.bg = bg; watcher.observe(row);
  }

  function view(args) {
    var s = Data.state, list = h("div", { class: "flavors-list" }), chips = h("div", { class: "chips" });
    var flavors = allFlavors();
    var t = args && args[0] ? s.trips.filter(function (x) { return x.id === args[0] && x.deleted !== "Y"; })[0] : null;
    fromTrip = t ? t.id : "";
    var triedCount = h("b"), fill = h("div", { class: "fill" }), bar = h("div", { class: "pbar", role: "img" }, fill);
    // justRated: the flavor just saved, briefly marked so you can see it took.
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
      if (filter === "top") rows = rows.filter(function (r) { return r.sc.n; }).sort(function (a, b) { return b.sc.avg - a.sc.avg; });
      rows.forEach(function (r) {
        var cls = "flavor" + (r.mine ? "" : " untried") + (r.f.id === justRated ? " just-rated" : "");
        var pic = photoOf(r.f.id);
        var row = h("button", { class: cls + (pic ? " pic" : ""), onclick: function () { rate(r.f); } },
          h("span", { class: "grow" }, r.f.name), h("span", { class: "rating" }, crewText(r.sc), App.icon("scoops")));
        // Stewart's own picture of the flavor, zoomed in as the button's wallpaper. A dark wash on the left keeps the
        // name readable; if the picture fails to load the button just shows its plain dark colour.
        if (pic && typeof FLAVOR_PHOTO_POS !== "undefined" && /^\d{1,3}% \d{1,3}%$/.test(FLAVOR_PHOTO_POS[r.f.id] || "")) row.style.backgroundPosition = FLAVOR_PHOTO_POS[r.f.id];
        // Loaded only when the row comes near the screen (owner, Dec 9 2026: the page lagged loading all 68 at once).
        if (pic) later(row, "linear-gradient(90deg, rgba(14,15,19,.5), rgba(14,15,19,.12) 55%, rgba(14,15,19,.3)), url(\"" + pic + "\")");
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
      h("div", { class: "row between" }, h("b", { class: "caps" }, "Tried"), triedCount),
      bar,
      h("div", { class: "mt" }, chips),
      h("div", { class: "mt" }, list),
      h("button", { class: "btn light wide mt", onclick: addFlavor }, "Add a flavor"),
      h("p", { class: "fine" }, "Flavor list: ", h("a", { href: FLAVOR_SOURCE, target: "_blank", rel: "noopener" }, "Stewart's"), " (seasonal flavors may be missing)."));
    return { top: App.top("Scoops", t ? U.tripTitle(t) : ""), body: body };
  }
  return { view: view };
})();
