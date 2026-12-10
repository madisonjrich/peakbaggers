// PLANNED TRIP PAGE (owner, Dec 9 2026: "everything in the app"). What the crew's trip doc held, as tabs in the dock:
// Plan (when, peaks, who, links, start the log), Days (day-by-day plan with sunset), Meals (who brings what),
// Bring (food and gear to share, gear to lend), Gear (packing list), Travel (cars and where we sleep).
// #planned/ID[/days|meals|bring|gear|travel]. The lines live in the PlanItems tab (js/planitems.js).
var Planned = (function () {
  "use strict";
  var h = U.h;
  var TABS = [["", "Plan"], ["days", "Days"], ["meals", "Meals"], ["bring", "Bring"], ["gear", "Gear"], ["travel", "Travel"]];
  var CONDITIONS = "https://adk.org/high-peaks-conditions-report/"; // linked in every one of the crew's trip docs

  function tripOf(id) { return Data.state.trips.filter(function (t) { return t.id === id && t.deleted !== "Y"; })[0]; }
  function name(id) { var p = App.person(id); return p ? p.trail || p.name : "?"; }
  function names(v) { return PlanItems.ids(v).map(name).join(", "); }

  function tabs(t, here) {
    return h("nav", { class: "person-tabs plan-tabs", "aria-label": "Trip plan pages" }, TABS.map(function (x) {
      var href = "#planned/" + t.id + (x[0] ? "/" + x[0] : "");
      return h("a", { class: "btn light", href: href, "aria-current": x[0] === here ? "page" : null,
        onclick: function (e) { e.preventDefault(); if (x[0] !== here) location.replace(href); } }, x[1]);
    }));
  }

  function view(args) {
    var t = tripOf(args[0]);
    if (!t) return { top: App.top("Plan not found", "", true), body: h("main", { class: "screen" }, h("p", null, "That trip isn't here. It may have been deleted.")) };
    var here = TABS.some(function (x) { return x[0] === args[1]; }) ? args[1] || "" : "";
    var box = h("div");
    function draw() {
      U.clear(box);
      var parts = { "": overview, days: daysTab, meals: mealsTab, bring: PlanBits.bring, gear: PlanBits.gear, travel: PlanBits.travel };
      box.appendChild(parts[here](t, draw));
    }
    draw();
    var title = t.title ? "“" + t.title + "”" : U.tripPeaks(t.id).map(function (p) { return p.short; }).join(", ");
    return { top: App.top(title, "", true), body: h("main", { class: "screen planned" }, box), dock: tabs(t, here) };
  }

  // A button that opens the line's form. label: what it shows.
  function line(cls, kids, onclick) { return h("button", { type: "button", class: "plan-line " + (cls || ""), onclick: onclick }, kids); }
  function addBtn(label, onclick) { return h("button", { type: "button", class: "chip add-line", onclick: onclick }, "+ " + label); }

  // ---------- Plan: the overview ----------
  function overview(t, redraw) {
    var who = String(t.going || "").split(",").filter(Boolean), isPlan = U.isPlan(t);
    var days = t.start ? U.niceDate(t.start) + (t.end && t.end !== t.start ? " to " + U.niceDate(t.end) : "") : "Date not set";
    var links = PlanItems.of(t.id, "link");
    return h("div", null,
      h("p", { class: "trip-date" }, isPlan ? h("span", { class: "plan-badge inline" }, t.start && t.start >= U.today() ? "Upcoming" : "Planned") : null, " ", days),
      h("div", { class: "sheet-stats" },
        h("div", { class: "stat-row" }, h("span", null, "Peaks"), h("b", null, U.tripPeaks(t.id).map(function (p) { return p.name; }).join(", "))),
        h("div", { class: "stat-row" }, h("span", null, "Who's going"), h("b", { class: "who-went" }, Faces.row(who.map(App.person)), " ", who.map(name).join(", ")))),
      h("h2", { class: "caps" }, "Links"),
      h("div", { class: "plan-lines" },
        h("a", { class: "plan-line", href: CONDITIONS, target: "_blank", rel: "noopener" }, "High Peaks conditions report"),
        links.filter(function (l) { return l.url !== CONDITIONS; }).map(function (l) {
          return h("div", { class: "plan-line link-line" }, h("a", { href: l.url, target: "_blank", rel: "noopener" }, l.text || l.url),
            h("button", { type: "button", class: "chip small-edit", "aria-label": "Change " + (l.text || "link"), onclick: function () { editLink(t, l, redraw); } }, "Edit"));
        })),
      addBtn("Add a link", function () { editLink(t, { trip: t.id, kind: "link" }, redraw); }),
      isPlan ? h("div", { class: "row trip-btns mt" },
        h("a", { class: "btn", href: "#log/" + t.id }, "Start the trip log"),
        h("a", { class: "btn light", href: "#plan/" + t.id }, "Edit plan")) : null);
  }
  function editLink(t, l, redraw) {
    PlanEdit.open(l.id ? "Change link" : "Add a link", l, [["text", "Name", "text"], ["url", "Link", "url"]], [], redraw);
  }

  // ---------- Days: the day-by-day plan, with sunset ----------
  // The days shown: the night before (packing the car) through the last day.
  function planDays(t) {
    var d = PlanItems.days(t);
    if (!d.length) return d;
    var x = new Date(d[0] + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() - 1);
    return [x.toISOString().slice(0, 10)].concat(d);
  }
  // "5:30 AM" -> minutes, for sorting; lines without a time keep their order at the end.
  function minutes(s) {
    var m = /^(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m?/i.exec(String(s || "").trim());
    if (!m) return 9999;
    return (+m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0)) * 60 + (+m[2] || 0);
  }
  function sunPlace(t) { var top = U.tripPeaks(t.id)[0]; return top ? Weather.nearestTrailhead(top) : null; }
  function daysTab(t, redraw) {
    var all = planDays(t), items = PlanItems.of(t.id, "day"), th = sunPlace(t);
    if (!all.length) return h("p", null, "Set the plan's first day to plan each day.");
    var edit = function (it) { PlanEdit.open(it.id ? "Change" : "Add to the plan", it, [["day", "Day", "day"], ["time", "Time", "text"], ["text", "What", "text"]], all, redraw); };
    var shown = all.filter(function (d, i) { return i > 0 || items.some(function (x) { return x.day === d; }); });
    return h("div", null, shown.map(function (d) {
      var lines = items.filter(function (x) { return x.day === d; }).sort(function (a, b) { return minutes(a.time) - minutes(b.time); });
      var set = th ? Sun.clock(Sun.sunset(d, th[1], th[2])) : "";
      return h("section", { class: "card plan-day" },
        h("div", { class: "row between" }, h("h3", null, PlanItems.dayName(d)), set ? h("span", { class: "small sunset" }, "Sunset " + set) : null),
        h("div", { class: "plan-lines" }, lines.map(function (x) {
          return line("", [x.time ? h("b", { class: "plan-time" }, x.time) : null, h("span", null, x.text)], function () { edit(x); });
        })),
        addBtn("Add", function () { edit({ trip: t.id, kind: "day", day: d }); }));
    }), th ? h("p", { class: "fine" }, "Sunset at " + th[0] + " (nearest DEC parking to " + U.tripPeaks(t.id)[0].short +
      "), New York time, worked out from the date and place; mountains around you can hide the sun earlier.") : null,
      all.length && !shown.some(function (d) { return d === all[0]; }) ? addBtn("Add something the day before", function () { edit({ trip: t.id, kind: "day", day: all[0] }); }) : null);
  }

  // ---------- Meals: a grid of days and meals, with who brings each ----------
  var MEALS = [["breakfast", "Breakfast"], ["lunch", "Lunch"], ["dinner", "Dinner"]];
  function mealsTab(t, redraw) {
    var days = PlanItems.days(t), items = PlanItems.of(t.id, "meal");
    if (!days.length) return h("p", null, "Set the plan's first day to plan meals.");
    var edit = function (it) {
      PlanEdit.open(it.id ? "Change meal" : "Add a meal", it, [["day", "Day", "day"], ["time", "Meal", "pick", MEALS], ["text", "What", "text"], ["who", "Who's bringing it", "people"]], days, redraw);
    };
    return h("div", null, days.map(function (d) {
      return h("section", { class: "card plan-day" }, h("h3", null, PlanItems.dayName(d)),
        MEALS.map(function (m) {
          var here = items.filter(function (x) { return x.day === d && x.time === m[0]; });
          return h("div", { class: "meal-row" }, h("span", { class: "meal-name" }, m[1]),
            h("div", { class: "meal-items" },
              here.map(function (x) { return line("", [h("span", null, x.text), x.who ? h("span", { class: "plan-who" }, " · " + names(x.who)) : null], function () { edit(x); }); }),
              here.length ? null : h("button", { type: "button", class: "chip add-line", "aria-label": "Add " + m[1] + " on " + PlanItems.dayName(d),
                onclick: function () { edit({ trip: t.id, kind: "meal", day: d, time: m[0] }); } }, "+")));
        }));
    }));
  }

  return { view: view, line: line, addBtn: addBtn, name: name, names: names };
})();
