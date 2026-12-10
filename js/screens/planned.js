// PLANNED TRIP PAGE (#planned/ID). When, peaks, who's going, then links: the trip's Google Doc (packing, meals,
// rides and stays live there: owner, Dec 10 2026), Mountain Forecast for the peaks, the High Peaks conditions report.
// Then "Start the trip log" (the Log filled in from the plan) and "Edit plan".
var Planned = (function () {
  "use strict";
  var h = U.h;
  var CONDITIONS = "https://adk.org/high-peaks-conditions-report/"; // linked in every one of the crew's trip docs

  function tripOf(id) { return Data.state.trips.filter(function (t) { return t.id === id && t.deleted !== "Y"; })[0]; }
  function name(id) { var p = App.person(id); return p ? p.trail || p.name : "?"; }

  // Mountain Forecast pages (data/forecast.js): each plan peak that has one; if none does, the nearest peak that does.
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
  function link(href, label) { return h("a", { class: "plan-line", href: href, target: "_blank", rel: "noopener" }, label); }

  function view(args) {
    var t = tripOf(args[0]);
    if (!t) return { top: App.top("Plan not found", "", true), body: h("main", { class: "screen" }, h("p", null, "That trip isn't here. It may have been deleted.")) };
    var who = String(t.going || "").split(",").filter(Boolean), isPlan = U.isPlan(t), peaks = U.tripPeaks(t.id);
    var days = t.start ? U.niceDate(t.start) + (t.end && t.end !== t.start ? " to " + U.niceDate(t.end) : "") : "Date not set";
    var title = t.title ? "“" + t.title + "”" : peaks.map(function (p) { return p.short; }).join(", ");
    var body = h("main", { class: "screen planned" },
      h("p", { class: "trip-date" }, isPlan ? h("span", { class: "plan-badge inline" }, t.start && t.start >= U.today() ? "Upcoming" : "Planned") : null, " ", days),
      h("div", { class: "sheet-stats" },
        h("div", { class: "stat-row" }, h("span", null, "Peaks"), h("b", null, peaks.map(function (p) { return p.name; }).join(", "))),
        h("div", { class: "stat-row" }, h("span", null, "Who's going"), h("b", { class: "who-went" }, Faces.row(who.map(App.person)), " ", who.map(name).join(", ")))),
      h("h2", { class: "plan-step" }, "Links"),
      h("div", { class: "plan-lines" },
        t.doc ? link(t.doc, "Trip doc") : h("a", { class: "plan-line muted-line", href: "#plan/" + t.id }, "No trip doc yet: it's made when the plan reaches the sheet, or add a link in Edit plan"),
        forecasts(peaks).map(function (f) {
          return link(FORECAST_BASE + FORECAST_SLUGS[f.peak.id] + "/forecasts/latest", "Mountain Forecast: " + f.peak.short + (f.near ? " (nearest peak with a forecast)" : ""));
        }),
        link(FORECAST_ALL, "Mountain Forecast: all Adirondack peaks"),
        link(CONDITIONS, "High Peaks conditions report")),
      isPlan ? h("div", { class: "row trip-btns mt" },
        h("a", { class: "btn", href: "#log/" + t.id }, "Start the trip log"),
        h("a", { class: "btn light", href: "#plan/" + t.id }, "Edit plan")) : null);
    return { top: App.top(title, "", true), body: body };
  }
  return { view: view };
})();
