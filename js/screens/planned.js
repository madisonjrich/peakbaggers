// @ts-check
// PLANNED TRIP PAGE (#planned/ID). When, peaks and who's going (big), the trip doc in its own section (packing, meals,
// rides and stays live there: owner, Dec 10 2026), the summit forecast once the trip is within 16 days (js/weather.js),
// then links: Mountain Forecast for the peaks and the High Peaks conditions report. Then "Start the trip log" (the
// Log filled in from the plan) and "Edit plan".
var Planned = (function () {
  "use strict";
  var h = U.h;
  var CONDITIONS = "https://adk.org/high-peaks-conditions-report/"; // linked in every one of the crew's trip docs

  /** @param {Id} id */
  function tripOf(id) { return Data.state.trips.filter(function (t) { return t.id === id && t.deleted !== "Y"; })[0]; }
  /** @param {Id} id */
  function name(id) { var p = App.person(id); return p ? p.trail || p.name : "?"; }

  // Mountain Forecast pages (data/forecast.js): each plan peak that has one; if none does, the nearest peak that does.
  /** @param {Peak[]} peaks @returns {{ peak: Peak, near: boolean }[]} */
  function forecasts(peaks) {
    if (typeof FORECAST_SLUGS === "undefined" || !peaks.length) return [];
    var have = peaks.filter(function (p) { return FORECAST_SLUGS[p.id]; });
    if (have.length) return have.map(function (p) { return { peak: p, near: false }; });
    var best = null, bd = Infinity, k = Math.cos(peaks[0].lat * Math.PI / 180);
    PEAKS.forEach(function (q) {
      if (!FORECAST_SLUGS[q.id]) return;
      var dy = q.lat - peaks[0].lat, dx = (q.lon - peaks[0].lon) * k, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = q; }
    });
    return best ? [{ peak: best, near: true }] : [];
  }
  /** @param {string} href @param {string} label */
  function link(href, label) { return h("a", { class: "plan-line", href: href, target: "_blank", rel: "noopener" }, label); }

  // Summit forecast for the trip days, like the past-weather box on trip cards but full width (owner, Dec 10 2026).
  /** @param {Trip} t */
  function forecastBox(t) {
    var q = Weather.forecastQuestion(t);
    if (!q) return null;
    if (q.tooFar) return h("p", { class: "small" }, "The forecast shows here from " + U.niceDate(q.opens) + ", 16 days before the trip.");
    var box = h("div", { class: "wx-list" }, h("p", { class: "small" }, "Loading the forecast..."));
    Weather.forecast(t).then(function (w) {
      U.clear(box);
      var peak = U.peak(w.peak);
      w.days.forEach(function (d, i) {
        var b = w.base && w.base.days[i] && w.base.days[i].date === d.date ? w.base.days[i] : null;
        box.appendChild(h("div", { class: "wx-day" }, Weather.icon(d.code),
          h("div", { class: "wx-text" },
            h("div", { class: "wx-temps" }, h("span", { class: "wx-date" }, U.niceDate(d.date).replace(/,? \d{4}$/, "") + " "),
              h("b", null, Weather.temps(d)), h("span", null, " summit")),
            h("div", { class: "wx-line" }, (b ? Weather.temps(b) + " trailhead · " : "") + Weather.line(d)))));
      });
      box.appendChild(h("p", { class: "fine" }, "Forecast for the " + peak.name + " summit, the tallest peak on the trip: model estimates (°F); trailhead = " +
        (w.base ? w.base.name : "not available") + ", the nearest DEC parking. ",
        h("a", { href: "https://open-meteo.com/", target: "_blank", rel: "noopener" }, "Weather data by Open-Meteo.com")));
    }).catch(function () { U.clear(box); box.appendChild(h("p", { class: "small" }, "No forecast right now (no signal?). Try the Mountain Forecast links below.")); });
    return box;
  }

  /** @param {string} title @param {Child} content */
  function section(title, content) { return h("section", { class: "plan-sec" }, h("h2", { class: "plan-step" }, title), h("div", { class: "sec-box" }, content)); }

  /** @param {string[]} args */
  function view(args) {
    var t = tripOf(args[0]);
    if (!t) return { top: App.top("Plan not found", "", true), body: h("main", { class: "screen" }, h("p", null, "That trip isn't here. It may have been deleted.")) };
    var who = String(t.going || "").split(",").filter(Boolean), isPlan = U.isPlan(t), peaks = U.tripPeaks(t.id);
    var days = t.start ? U.niceDate(t.start) + (t.end && t.end !== t.start ? " to " + U.niceDate(t.end) : "") : "Date not set";
    var title = t.title ? "“" + t.title + "”" : peaks.map(function (p) { return p.short; }).join(", ");
    var body = h("main", { class: "screen planned" },
      h("p", { class: "trip-date" }, isPlan ? h("span", { class: "plan-badge inline" }, t.start && t.start >= U.today() ? "Upcoming" : "Planned") : null, " ", days),
      // Each section: a title (the same size as Plan a trip's step titles), then its content in a grey rounded box
      // (owner, Dec 10-11 2026). Only the Links section is link blue; the trip doc is a button,
      // titled "Trip plan" (owner, Dec 11 2026; sentence case per the app's label rule).
      section("Peaks", h("p", { class: "plan-big" }, peaks.map(function (p) { return p.name; }).join(", "))),
      section("Who's going", h("div", { class: "plan-who" }, who.map(function (id) { var x = App.person(id); return h("span", { class: "plan-person" }, Faces.head(x), name(id)); }))),
      // Demo: the doc button opens a made-up white page inside the app (js/screens/tripdoc.js, owner Dec 10 2026).
      section("Trip plan", Data.demo ? h("a", { class: "btn doc-btn", href: "#tripdoc/" + t.id }, "Open the trip plan Google Doc") :
        t.doc ? h("a", { class: "btn doc-btn", href: t.doc, target: "_blank", rel: "noopener" }, "Open the trip plan Google Doc") :
        h("p", { class: "plan-small" }, "No trip plan yet: it's made when the plan reaches the sheet, or add a link in ", h("a", { class: "text-link", href: "#plan/" + t.id }, "Edit plan"), ".")),
      section("Forecast", forecastBox(t) || h("p", { class: "plan-small" }, "Set a date to see the forecast.")),
      // Numbered, numbers in plain text and only the links blue (owner, Dec 11 2026).
      section("Links", h("ol", { class: "plan-lines numbered" },
        forecasts(peaks).map(function (f) {
          return link(FORECAST_BASE + FORECAST_SLUGS[f.peak.id] + "/forecasts/latest", "Mountain Forecast: " + f.peak.short + (f.near ? " (nearest peak with a forecast)" : ""));
        }).concat([link(FORECAST_ALL, "Mountain Forecast: all Adirondack peaks"), link(CONDITIONS, "High Peaks conditions report")])
          .map(function (a) { return h("li", null, a); }))),
      isPlan ? h("div", { class: "row trip-btns mt" },
        h("a", { class: "btn", href: "#log/" + t.id }, "Start the trip log"),
        h("a", { class: "btn light", href: "#plan/" + t.id }, "Edit plan")) : null);
    return { top: App.top(title, "", true), body: body };
  }
  return { view: view };
})();
