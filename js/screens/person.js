// PERSON: one hiker's passport. A stamp for every peak bagged, their trips, and their trail name.
var Person = (function () {
  "use strict";
  var h = U.h;

  function stampLabel(p) { return p.short; }

  function peakSheet(person, peak) {
    var cs = Rules.climbsOf(Data.state, person.id).filter(function (c) { return c.peak === peak.id; });
    App.sheet(peak.name + ", " + peak.elev.toLocaleString() + " ft", h("div", null,
      h("p", { class: "small" }, "Difficulty " + peak.diff + "/7 · " + peak.miles + " mi round trip · about " + peak.hours + " h (adirondack.net estimates)"),
      cs.length ? cs.map(function (c) { return tripCard(c.trip, person.id); }) : h("p", { class: "mt" }, "Not bagged yet.")));
  }

  // One trip, with everyone's notes. Used here and on the map.
  function tripCard(tripId, highlight) {
    var s = Data.state, t = s.trips.filter(function (x) { return x.id === tripId; })[0];
    if (!t) return null;
    var cs = Rules.live(s.climbs).filter(function (c) { return c.trip === tripId; });
    var who = cs.map(function (c) { return c.person; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var peaks = cs.map(function (c) { return c.peak; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var notes = Rules.live(s.notes).filter(function (n) { return n.trip === tripId; });
    var w = Rules.isWinter(t.start);
    return h("div", { class: "card mt" },
      h("div", { class: "row between" }, h("h3", null, t.title || peaks.map(function (p) { return U.peak(p).short; }).join(", ")),
        t.key === "Y" ? h("span", { class: "badge-sign" }, "KEY EVENT") : null),
      h("p", { class: "small" }, U.niceDate(t.start) + (w === true ? " · winter" : "") + (t.stayed ? " · stayed at " + t.stayed : "")),
      t.keyLabel ? h("p", { class: "small" }, h("b", null, t.keyLabel)) : null,
      h("p", { class: "small" }, "Peaks: " + peaks.map(function (p) { return U.peak(p).short; }).join(", ")),
      h("p", { class: "small" }, "With: " + who.map(function (id) { return App.person(id).name; }).join(", ")),
      notes.map(function (n) { return h("p", { class: "note small" }, h("b", null, App.person(n.person).name + ": "), n.text); }),
      who.some(App.canActFor) ? h("button", { class: "btn light mt", onclick: function () { location.hash = "#log/" + tripId; } }, "EDIT TRIP") : null);
  }

  function editProfile(p) {
    var trail = h("input", { type: "text", id: "trail", maxlength: "40", value: p.trail || "" });
    var finish = h("select", { id: "finish" }, h("option", { value: "" }, "No peak saved for last"),
      PEAKS.slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; }).map(function (pk) {
        return h("option", { value: pk.id, selected: p.finish === pk.id }, pk.name);
      }));
    var close = App.sheet("Edit " + p.name, h("div", null,
      h("label", { for: "trail" }, "Trail name"), trail,
      h("label", { for: "finish" }, "Saving a peak for your 46th? The planner will skip it."), finish,
      h("button", { class: "btn wide mt", onclick: function () {
        Data.send("saveProfile", { person: p.id, trail: trail.value.trim(), finish: finish.value });
        close(); App.route();
      } }, "SAVE")));
  }

  // Sign this phone out. Warns first if some changes haven't reached the sheet yet.
  function signOut() {
    var n = Data.pending().length;
    var warn = n ? n + " change" + (n > 1 ? "s haven't" : " hasn't") + " reached the sheet yet and will be lost. Sign out anyway?" : "Sign out of Peak Baggers on this phone?";
    if (!confirm(warn)) return;
    Data.signOut(); location.replace("#crew"); App.route();
  }

  function view(args) {
    if (!Data.state.people.some(function (x) { return x.id === args[0]; })) {
      return { top: App.top("NOT FOUND", "", true), body: h("main", { class: "screen" }, h("p", null, "That person isn't on the crew list.")) };
    }
    var p = App.person(args[0]), s = Rules.personStats(Data.state, p.id);
    var trips = Rules.climbsOf(Data.state, p.id).map(function (c) { return c.trip; })
      .filter(function (v, i, a) { return a.indexOf(v) === i; }).reverse();
    var body = h("main", { class: "screen" },
      h("div", { class: "passport" },
        h("div", { class: "row between" },
          h("div", null, h("h2", { style: "margin:0" }, p.name), h("p", { class: "small" }, p.trail ? "“" + p.trail + "”" : "No trail name yet")),
          h("div", { class: "big-count" }, String(s.count), h("span", { class: "small" }, "/46"))),
        h("p", { class: "small" }, s.climbs + " climbs · " + s.winterCount + " in winter" + (p.club_number ? " · 46er #" + p.club_number : "")),
        h("div", { class: "stamps mt" }, PEAKS.map(function (pk, i) {
          var c = s.first[pk.id], yr = c && c.date ? c.date.slice(0, 4) : "";
          return h("button", { class: "stamp" + (c ? " on c" + (i % 3) + (s.winter[pk.id] ? " w" : "") : ""),
            style: c ? "transform:rotate(" + (((i * 37) % 13) - 6) + "deg)" : null,
            "aria-label": pk.name + (c ? ", bagged " + U.niceDate(c.date) : ", not yet"),
            onclick: function () { peakSheet(p, pk); } }, stampLabel(pk), yr ? h("br") : null, yr);
        }))),
      App.canActFor(p.id) ? h("button", { class: "btn light wide mt", onclick: function () { editProfile(p); } }, "EDIT TRAIL NAME") : null,
      h("h2", null, "TRIPS"),
      trips.length ? trips.slice(0, 30).map(function (t) { return tripCard(t, p.id); }) : h("p", null, "No trips logged yet."),
      p.id === Data.state.me ? h("button", { class: "btn light wide mt", onclick: signOut }, "SIGN OUT OF THIS PHONE") : null);
    return { top: App.top(p.name.toUpperCase(), "PASSPORT", true), body: body };
  }
  return { view: view, tripCard: tripCard };
})();
