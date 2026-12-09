// SCOOPS: Stewart's hard ice cream. Rate each flavor from 1 to 46, tie it to a trip, add flavors.
// #scoops/<tripId> (the button after saving a trip) picks that trip for new ratings.
var Scoops = (function () {
  "use strict";
  var h = U.h, filter = "all", query = "";
  var fromTrip = "";    // trip picked by the address, if any
  var redraw = null;    // redraws the list in place (keeps your scroll spot); set by view()

  function allFlavors() {
    return FLAVORS.concat(Data.state.flavors.map(function (f) { return { id: f.id, name: f.name, custom: true }; }))
      .sort(function (a, b) { return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });
  }
  function myRating(fid) {
    return Rules.flavorScores(Data.state, fid).latest[Data.state.me];
  }

  function rate(f, forPerson) {
    var s = Data.state, me = forPerson || s.me, prev = Rules.flavorScores(s, f.id).latest[me];
    var score = h("input", { type: "number", id: "score", min: "1", max: "46", step: "1", inputmode: "numeric", value: prev ? prev.score : "" });
    var myTrips = Rules.climbsOf(s, me).map(function (c) { return c.trip; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).reverse().slice(0, 15);
    // Which trip to pick: the one it was rated on before, else the trip you came from, else today's trip.
    var today = myTrips.filter(function (id) { var t = s.trips.filter(function (x) { return x.id === id; })[0]; return t && t.start === U.today(); })[0];
    var pick = prev ? prev.trip : myTrips.indexOf(fromTrip) >= 0 ? fromTrip : today || "";
    var trip = h("select", { id: "rtrip" }, h("option", { value: "" }, "Not tied to a trip"), myTrips.map(function (id) {
      var t = s.trips.filter(function (x) { return x.id === id; })[0];
      return t ? h("option", { value: id, selected: pick === id }, U.tripTitle(t)) : null;
    }));
    var note = h("textarea", { id: "rnote", maxlength: "1000" }, prev ? prev.note : "");
    var msg = h("p", { class: "small", role: "status" });
    var others = Rules.flavorScores(s, f.id).latest;
    var close = App.sheet(f.name, h("div", null,
      Object.keys(others).length ? h("div", { class: "small" }, Object.keys(others).map(function (id) {
        var r = others[id]; return h("p", null, h("b", null, App.person(id).name + ": "), (r.score ? r.score + "/46" : "not scored yet") + (r.note ? " · " + r.note : ""));
      })) : null,
      h("label", { for: "score" }, App.person(me).name + "'s score, 1 to 46"), score,
      h("label", { for: "rtrip" }, "Which trip?"), trip,
      h("label", { for: "rnote" }, "Note"), note, msg,
      h("button", { class: "btn wide mt", onclick: function () {
        var v = score.value.trim();
        if (v && !(/^\d+$/.test(v) && +v >= 1 && +v <= 46)) { msg.textContent = "Whole number from 1 to 46, or leave it blank to score later."; return; }
        var t = s.trips.filter(function (x) { return x.id === trip.value; })[0];
        Data.send("saveRating", { rating: { id: prev ? prev.id : U.newId(), flavor: f.id, person: me, score: v, trip: trip.value,
          date: t ? t.start : U.today(), note: note.value.trim() } });
        close();
        App.toast(f.name + ": " + (v ? v + "/46" : "saved, score it later"));
        if (redraw) redraw(f.id); else App.route();
      } }, "Save")));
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

  // A little ice cream cone drawn as a picture, beside each rating (owner, Dec 9 2026).
  function cone() {
    var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 16 22"); svg.setAttribute("width", "13"); svg.setAttribute("height", "18");
    svg.setAttribute("class", "cone"); svg.setAttribute("aria-hidden", "true");
    [["path", { d: "M3 9.5 8 21l5-11.5z", fill: "#D9A35B", stroke: "#8a4b16", "stroke-width": "1" }],
     ["path", { d: "M5 12l5 3M4.5 10.5l7 4.5M6.5 17l3-2", stroke: "#8a4b16", "stroke-width": ".8", fill: "none" }],
     ["circle", { cx: "8", cy: "6.5", r: "5", fill: "#F7EEDD", stroke: "#fff", "stroke-width": ".6" }],
     ["circle", { cx: "10", cy: "4.6", r: "1.3", fill: "#D21219" }]].forEach(function (d) {
      var el = document.createElementNS(NS, d[0]); Object.keys(d[1]).forEach(function (k) { el.setAttribute(k, d[1][k]); }); svg.appendChild(el);
    });
    return svg;
  }

  // The link to Stewart's picture of a flavor (data/flavor-photos.js), only if it really is on Stewart's image server.
  function photoOf(id) {
    var u = typeof FLAVOR_PHOTOS !== "undefined" && Object.prototype.hasOwnProperty.call(FLAVOR_PHOTOS, id) ? FLAVOR_PHOTOS[id] : "";
    return /^https:\/\/e2rvpv7nqoq\.exactdn\.com\/[^"'()\\\s]+$/.test(u) ? u : "";
  }

  // One line per flavor: its name and your rating. Rated: "Rating: 32/46 Scoops". Tried but not rated yet:
  // "Rating: ?/46 Scoops" in red. Not tried: "Rating: _/46 Scoops" and the whole line in gray.
  function ratingText(mine) { return "Rating: " + (mine ? (mine.score || "?") : "_") + "/46 Scoops"; }

  function view(args) {
    var s = Data.state, list = h("div", { class: "flavors-list" }), chips = h("div", { class: "chips" });
    var flavors = allFlavors();
    var t = args && args[0] ? s.trips.filter(function (x) { return x.id === args[0] && x.deleted !== "Y"; })[0] : null;
    fromTrip = t ? t.id : "";
    var triedCount = h("b"), fill = h("div", { class: "fill" }), bar = h("div", { class: "pbar", role: "img" }, fill);
    var find = h("input", { type: "search", id: "flavorFind", placeholder: "Find a flavor", "aria-label": "Find a flavor", autocomplete: "off", enterkeyhint: "done", value: query });
    find.addEventListener("input", function () { query = find.value; draw(); });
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
      var q = query.trim().toLowerCase();
      if (q) rows = rows.filter(function (r) { return r.f.name.toLowerCase().indexOf(q) >= 0; });
      rows.forEach(function (r) {
        var cls = "flavor" + (r.mine ? (r.mine.score ? "" : " unrated") : " untried") + (r.f.id === justRated ? " just-rated" : "");
        var pic = photoOf(r.f.id);
        var row = h("button", { class: cls + (pic ? " pic" : ""), onclick: function () { rate(r.f); } },
          h("span", { class: "grow" }, r.f.name), h("span", { class: "rating" }, cone(), ratingText(r.mine)));
        // Stewart's own picture of the flavor, zoomed in as the button's wallpaper. A dark wash on the left keeps the
        // name readable; if the picture fails to load the button just shows its plain dark colour.
        if (pic && typeof FLAVOR_PHOTO_POS !== "undefined" && /^\d{1,3}% \d{1,3}%$/.test(FLAVOR_PHOTO_POS[r.f.id] || "")) row.style.backgroundPosition = FLAVOR_PHOTO_POS[r.f.id];
        if (pic) row.style.backgroundImage = "linear-gradient(90deg, rgba(14,15,19,.5), rgba(14,15,19,.12) 55%, rgba(14,15,19,.3)), url(\"" + pic + "\")";
        list.appendChild(row);
        if (r.f.id === justRated) {
          row.scrollIntoView({ block: "nearest" });
          setTimeout(function () { row.classList.remove("just-rated"); }, 2500);
        }
      });
      if (!rows.length) list.appendChild(h("p", { class: "mt" }, q ? "No flavor matches \u201c" + query.trim() + "\u201d." : "Nothing here yet."));
    }
    redraw = draw;
    draw();
    var body = h("main", { class: "screen" },
      h("div", { class: "row between" }, h("b", { class: "caps" }, "Tried"), triedCount),
      bar,
      h("div", { class: "mt" }, find),
      h("div", { class: "mt" }, chips),
      h("div", { class: "mt" }, list),
      h("button", { class: "btn light wide mt", onclick: addFlavor }, "Add a flavor"),
      h("p", { class: "fine" }, "Flavor list: ", h("a", { href: FLAVOR_SOURCE, target: "_blank", rel: "noopener" }, "Stewart's"), " (seasonal flavors may be missing)."));
    return { top: App.top("Scoops", t ? U.tripTitle(t) : ""), body: body };
  }
  return { view: view };
})();
