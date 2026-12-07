// SCOOPS: Stewart's hard ice cream. Rate each flavor from 1 to 46, tie it to a trip, add flavors.
var Scoops = (function () {
  "use strict";
  var h = U.h, filter = "all";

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
    var trip = h("select", { id: "rtrip" }, h("option", { value: "" }, "Not tied to a trip"), myTrips.map(function (id) {
      var t = s.trips.filter(function (x) { return x.id === id; })[0];
      return t ? h("option", { value: id, selected: prev && prev.trip === id }, U.niceDate(t.start) + " " + (t.title || "")) : null;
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
        close(); App.route();
      } }, "SAVE")));
  }

  function addFlavor() {
    var name = h("input", { type: "text", id: "fname", maxlength: "60" });
    var close = App.sheet("Add a flavor", h("div", null, h("p", { class: "small" }, "Missing from the list, or not from Stewart's? Add it."),
      h("label", { for: "fname" }, "Flavor name"), name,
      h("button", { class: "btn wide mt", onclick: function () {
        var n = name.value.trim(); if (!n) return;
        if (allFlavors().some(function (f) { return f.name.toLowerCase() === n.toLowerCase(); })) { close(); App.toast("Already on the list."); return; }
        // Crew flavors get ids starting "f-crew-" plus a random tail, so names in any language work.
        var slug = n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
        var id = "f-crew-" + (slug ? slug + "-" : "") + U.newId().replace(/[^a-z0-9]/g, "").slice(0, 8);
        Data.send("saveFlavor", { flavor: { id: id, name: n } }); close(); App.route();
      } }, "ADD")));
  }

  function view() {
    var s = Data.state, list = h("div"), chips = h("div", { class: "chips" });
    var flavors = allFlavors(), unscored = flavors.filter(function (f) { var r = myRating(f.id); return r && !r.score; });
    function draw() {
      U.clear(list); U.clear(chips);
      [["all", "All"], ["untried", "Untried"], ["mine", "Mine"], ["top", "Crew favorites"]].forEach(function (c) {
        chips.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(filter === c[0]), onclick: function () { filter = c[0]; draw(); } }, c[1]));
      });
      var rows = flavors.map(function (f) { return { f: f, sc: Rules.flavorScores(s, f.id), mine: myRating(f.id) }; });
      if (filter === "untried") rows = rows.filter(function (r) { return !r.sc.tried; });
      if (filter === "mine") rows = rows.filter(function (r) { return r.mine; });
      if (filter === "top") rows = rows.filter(function (r) { return r.sc.n; }).sort(function (a, b) { return b.sc.avg - a.sc.avg; });
      rows.forEach(function (r) {
        list.appendChild(h("button", { class: "flavor", onclick: function () { rate(r.f); } },
          h("span", { class: "grow" }, r.f.name, h("br"), h("span", { class: "small muted" },
            (r.mine ? "You: " + (r.mine.score ? r.mine.score + "/46" : "not scored yet") : "Not tried") + (r.f.onSite === false ? " · not on Stewart's list now" : "") + (r.f.custom ? " · added by the crew" : ""))),
          h("span", { class: "score" }, r.sc.n ? String(Math.round(r.sc.avg)) : "", r.sc.n ? h("small", null, "/46 crew") : null)));
      });
      if (!rows.length) list.appendChild(h("p", { class: "mt" }, "Nothing here yet."));
    }
    draw();
    var tried = flavors.filter(function (f) { return myRating(f.id); }).length;
    var body = h("main", { class: "screen" },
      h("p", { class: "small" }, "You've tried " + tried + " of " + flavors.length + ". ",
        h("a", { href: FLAVOR_SOURCE, target: "_blank", rel: "noopener" }, "Stewart's list"), " may be missing seasonal flavors."),
      unscored.length ? h("div", { class: "note" }, h("b", null, "RATE LATER: "), unscored.length + " flavor" + (unscored.length > 1 ? "s" : "") + " waiting for your score. ",
        unscored.slice(0, 5).map(function (f) { return h("button", { class: "chip", style: "margin:4px 4px 0 0", onclick: function () { rate(f); } }, f.name); })) : null,
      h("div", { class: "mt" }, chips),
      h("button", { class: "btn light wide mt", onclick: addFlavor }, "ADD A FLAVOR"),
      list);
    return { top: App.top("SCOOPS", "STEWART'S, RATED OUT OF 46"), body: body };
  }
  return { view: view };
})();
