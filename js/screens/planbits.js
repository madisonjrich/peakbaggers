// PLAN BITS: three tabs of the planned trip page (js/screens/planned.js).
// Bring: food and gear someone is bringing for everyone (so nobody brings two stoves), and gear someone can lend.
// Gear: the packing list (data/gear.js plus the trip's own extra items); ticks are yours, kept on this phone.
// Travel: cars (driver, leaving when and from where, riders) and where we sleep each night (booked or not).
var PlanBits = (function () {
  "use strict";
  var h = U.h;

  // ---------- Bring ----------
  function bring(t, redraw) {
    var me = Data.state.me, line = Planned.line, names = Planned.names;
    var share = function (it) {
      PlanEdit.open(it.id ? "Change" : "I'm bringing", it, [["time", "For", "pick", [["food", "Food to share"], ["gear", "Gear to share"]]], ["text", "What", "text"], ["who", "Who's bringing it", "person"]], [], redraw);
    };
    var lend = function (it) {
      PlanEdit.open(it.id ? "Change" : "I can lend", it, [["text", "What", "text"], ["who", "Whose it is", "person"], ["with", "Who's borrowing it", "people"]], [], redraw);
    };
    function list(kind, food) {
      var items = PlanItems.of(t.id, "share").filter(function (x) { return x.time === kind; });
      return h("section", { class: "card" }, h("h3", null, food),
        items.length ? h("div", { class: "plan-lines" }, items.map(function (x) {
          return line("", [h("span", null, x.text), x.who ? h("span", { class: "plan-who" }, " · " + names(x.who)) : null], function () { share(x); });
        })) : h("p", { class: "small" }, "Nothing yet."),
        Planned.addBtn("I'm bringing", function () { share({ trip: t.id, kind: "share", time: kind, who: me }); }));
    }
    var lends = PlanItems.of(t.id, "lend");
    return h("div", null, list("food", "Food to share"), list("gear", "Gear to share"),
      h("section", { class: "card" }, h("h3", null, "Can lend"),
        lends.length ? h("div", { class: "plan-lines" }, lends.map(function (x) {
          return line("", [h("span", null, x.text), h("span", { class: "plan-who" }, " · " + (names(x.who) || "?") + (x["with"] ? " → " + names(x["with"]) : ", free"))], function () { lend(x); });
        })) : h("p", { class: "small" }, "Nothing yet."),
        Planned.addBtn("I can lend", function () { lend({ trip: t.id, kind: "lend", who: me }); })));
  }

  // ---------- Gear ----------
  function gear(t, redraw) {
    var ticks = PlanItems.packed(t.id), extra = PlanItems.of(t.id, "gear");
    var cats = GEAR.map(function (c) { return [c[0], c[1].map(function (g) { return { key: c[0] + "|" + g[0], text: g[0], must: g[1] }; })]; });
    extra.forEach(function (x) {
      var cat = cats.filter(function (c) { return c[0] === x.time; })[0];
      if (!cat) cats.push(cat = [x.time || "Extra", []]);
      cat[1].push({ key: "x|" + x.id, text: x.text, must: x.done === "Y", item: x });
    });
    var edit = function (it) {
      PlanEdit.open(it.id ? "Change item" : "Add to the list", it, [["time", "Group", "pick", GEAR.map(function (c) { return [c[0], c[0]]; })], ["text", "Item", "text"], ["done", "Must-have", "toggle"]], [], redraw);
    };
    var all = [].concat.apply([], cats.map(function (c) { return c[1]; })), must = all.filter(function (g) { return g.must; });
    return h("div", null,
      h("p", { class: "small pack-count" }, must.filter(function (g) { return ticks[g.key]; }).length + " of " + must.length + " must-haves packed · ticks are yours, on this phone"),
      cats.map(function (c) {
        return h("section", { class: "card" }, h("h3", null, c[0]), h("div", { class: "pack-list" }, c[1].map(function (g) {
          var box = h("button", { type: "button", class: "pack-item", role: "checkbox", "aria-checked": String(!!ticks[g.key]), onclick: function () {
            if (ticks[g.key]) delete ticks[g.key]; else ticks[g.key] = true;
            PlanItems.setPacked(t.id, ticks); redraw(); } },
            h("span", { class: "tick", "aria-hidden": "true" }, ticks[g.key] ? "✓" : ""), h("span", { class: "grow" }, g.text), g.must ? h("span", { class: "must" }, "Must") : null);
          return g.item ? h("div", { class: "row pack-row" }, box, h("button", { type: "button", class: "chip small-edit", "aria-label": "Change " + g.text, onclick: function () { edit(g.item); } }, "Edit")) : box;
        })));
      }),
      Planned.addBtn("Add to the list", function () { edit({ trip: t.id, kind: "gear", time: GEAR[0][0] }); }),
      h("ul", { class: "fine gear-tips" }, GEAR_TIPS.map(function (s) { return h("li", null, s); })));
  }

  // ---------- Travel ----------
  function travel(t, redraw) {
    var days = PlanItems.days(t), line = Planned.line, names = Planned.names, me = Data.state.me;
    var before = (function () { if (!days.length) return []; var x = new Date(days[0] + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() - 1); return [x.toISOString().slice(0, 10)]; })();
    var ride = function (it) {
      PlanEdit.open(it.id ? "Change car" : "Add a car", it, [["who", "Driver", "person"], ["day", "Leaving", "day"], ["time", "Time", "text"], ["text", "From where", "text"],
        ["with", "Riders", "people"], ["note", "Notes (seats, gear space)", "textarea"]], before.concat(days), redraw);
    };
    var stay = function (it) {
      PlanEdit.open(it.id ? "Change stay" : "Add a stay", it, [["day", "Night of", "day"], ["text", "Where", "text"], ["time", "Site or check-in", "text"],
        ["done", "Booked", "toggle"], ["url", "Booking link", "url"], ["note", "Notes (cost, confirmation)", "textarea"]], days, redraw);
    };
    var rides = PlanItems.of(t.id, "ride"), stays = PlanItems.of(t.id, "stay").sort(function (a, b) { return a.day < b.day ? -1 : 1; });
    return h("div", null,
      h("section", { class: "card" }, h("h3", null, "Cars"),
        rides.length ? h("div", { class: "plan-lines" }, rides.map(function (x) {
          return line("", h("span", null, h("b", null, (Planned.name(x.who) || "Driver not set") + " drives"),
            h("span", { class: "plan-sub" }, [x.day ? PlanItems.dayName(x.day) : "", x.time, x.text].filter(Boolean).join(" · ")),
            x["with"] ? h("span", { class: "plan-sub" }, "With " + names(x["with"])) : null,
            x.note ? h("span", { class: "plan-sub" }, x.note) : null), function () { ride(x); });
        })) : h("p", { class: "small" }, "No cars yet."),
        Planned.addBtn("Add a car", function () { ride({ trip: t.id, kind: "ride", who: me, day: days[0] || "" }); })),
      h("section", { class: "card" }, h("h3", null, "Where we sleep"),
        stays.length ? h("div", { class: "plan-lines" }, stays.map(function (x) {
          return line("", h("span", null, h("b", null, x.text), " ", h("span", { class: "booked" + (x.done === "Y" ? " yes" : "") }, x.done === "Y" ? "Booked" : "Not booked"),
            h("span", { class: "plan-sub" }, [x.day ? "Night of " + PlanItems.dayName(x.day) : "", x.time].filter(Boolean).join(" · ")),
            x.note ? h("span", { class: "plan-sub" }, x.note) : null), function () { stay(x); });
        })) : h("p", { class: "small" }, "Nothing yet."),
        stays.filter(function (x) { return x.url; }).map(function (x) { return h("a", { class: "plan-sub booking", href: x.url, target: "_blank", rel: "noopener" }, "Booking: " + x.text); }),
        Planned.addBtn("Add a stay", function () { stay({ trip: t.id, kind: "stay", day: days[0] || "" }); })));
  }

  return { bring: bring, gear: gear, travel: travel };
})();
