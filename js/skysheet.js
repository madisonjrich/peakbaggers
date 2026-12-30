// @ts-check
// WEATHER SHEETS: the list of all 46 summits for one hour (filter, sort), and one summit in detail (the slice through its clouds, the
// hours after, temperature and wind). Opened from the weather panel (js/skymap.js) and by tapping a peak while it is open.
var SkySheet = (function () {
  "use strict";
  var h = U.h, FEET = .3048;
  /** @type {SkyCall["state"][]} */ var STATES = ["above", "clear", "maybe", "cloud"];
  var WHY = { cloud: "Maybe in cloud", below: "Maybe, cloud just below", seen: "Maybe, cloud seen nearby", rain: "Maybe, rain falling", snow: "Maybe, snow falling" };
  var pick = { show: "all", sort: "view", todo: false }; // remembered while the app is open
  /** "Today 3 PM". Times are Adirondack time, wherever the phone is. @param {number} t */
  function when(t) {
    /** @param {number} x */ function day(x) { return new Date(x).toLocaleDateString("en-US", { timeZone: "America/New_York", weekday: "long" }); }
    var d = day(t), name = d === day(Date.now()) ? "Today" : d === day(Date.now() + 86400000) ? "Tomorrow" : d;
    return name + " " + clock(t);
  }
  /** @param {number} t @param {boolean} [mins] */
  function clock(t, mins) { return new Date(t).toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: mins ? "2-digit" : undefined }); }
  /** @param {SkyCall} c */
  function words(c) { return c.why ? WHY[c.why] : SkyPaint.WORDS[c.state]; }
  /** The airports' own cloud reports, for the hours they count for. @param {SkyHour} s */
  function seen(s) { return SkySeen.forHour(s.hour).map(function (r) { return h("div", { class: "stat-row" }, h("span", null, r.name + ", " + clock(r.time, true)), h("b", null, r.text.charAt(0).toUpperCase() + r.text.slice(1))); }); }
  /** @param {SkyHour} s */
  function source(s) {
    return [h("p", { class: "fine" }, "Forecast, not a sighting: NOAA's HRRR model, " + clock(s.run) + " run. It works in 3 km squares and can miss cloud. Checked 4 hours ahead against the Lake Placid and Saranac Lake airports on 77 past hours: when it put cloud below 4,500 ft it was right 15 of 18 times; when it didn't, there was cloud anyway 25 of 135 times. More than 6 hours ahead, cloud shows as \"Maybe\"."),
      h("p", { class: "fine" }, h("a", { href: "https://registry.opendata.aws/noaa-hrrr-pds/", target: "_blank", rel: "noopener" }, "Clouds: NOAA HRRR"), " · ", h("a", { href: "https://open-meteo.com/", target: "_blank", rel: "noopener" }, "Weather data by Open-Meteo.com"))];
  }

  /** All 46 for one hour. @param {SkyHour} s @param {Id} who @param {string} [show] a state to start on */
  function list(s, who, show) {
    pick.show = show || "all";
    var done = Rules.personStats(Data.state, who).done, calls = PEAKS.map(function (p) { return { p: p, c: SkyModel.judge(s, p) }; });
    var chips = h("div", { class: "chips sky-chips" }), rows = h("div", { class: "sky-list" }), order = h("select", { "aria-label": "Sort", onchange: function () { pick.sort = /** @type {HTMLSelectElement} */ (order).value; draw(); } },
      [["view", "Best view"], ["tall", "Tallest"], ["name", "Name"]].map(function (o) { return h("option", { value: o[0], selected: o[0] === pick.sort }, o[1]); }));
    function draw() {
      U.clear(chips); U.clear(rows);
      var pool = calls.filter(function (x) { return !pick.todo || !done[x.p.id]; });
      ["all"].concat(STATES).forEach(function (k) {
        var n = k === "all" ? pool.length : pool.filter(function (x) { return x.c.state === k; }).length; if (!n && k !== "all" && k !== pick.show) return;
        chips.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(pick.show === k), onclick: function () { pick.show = k; draw(); } }, (k === "all" ? "All" : SkyPaint.WORDS[/** @type {"clear"} */ (k)]) + " " + n));
      });
      chips.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(pick.todo), onclick: function () { pick.todo = !pick.todo; draw(); } }, "Not bagged yet"));
      var out = pool.filter(function (x) { return pick.show === "all" || x.c.state === pick.show; });
      out.sort(function (a, b) { return pick.sort === "name" ? (a.p.short < b.p.short ? -1 : 1) : (pick.sort === "view" ? STATES.indexOf(a.c.state) - STATES.indexOf(b.c.state) || a.c.share - b.c.share : 0) || b.p.elev - a.p.elev; });
      out.forEach(function (x) { rows.appendChild(h("button", { type: "button", class: "sky-row", onclick: function () { peak(s, x.p, who); } }, SkyPaint.icon(x.c.state), h("span", { class: "grow" }, h("b", null, x.p.short), h("small", null, x.p.elev.toLocaleString() + " ft")), h("span", { class: "sky-say" }, words(x.c)))); });
      if (!out.length) rows.appendChild(h("p", { class: "small" }, "None at this hour."));
    }
    draw();
    App.sheet(when(s.hour), h("div", null, h("div", { class: "sky-sort" }, order), h("div", { class: "sheet-stats" }, seen(s)), chips, rows, source(s)), "sky-sheet");
  }

  /** Temperature and wind at the summit for the hour, from Open-Meteo at the summit's own height. @param {Peak} p @param {number} hour */
  function air(p, hour) {
    var t = SkyModel.topOf(p);
    return fetch("https://api.open-meteo.com/v1/forecast?latitude=" + t[0] + "&longitude=" + t[1] + "&elevation=" + Math.round(p.elev * FEET) + "&forecast_days=4&timeformat=unixtime&hourly=temperature_2m,wind_speed_10m,wind_gusts_10m&temperature_unit=fahrenheit&wind_speed_unit=mph")
      .then(function (r) { if (!r.ok) throw new Error("air"); return r.json(); }).then(function (j) {
        var i = j.hourly.time.indexOf(hour / 1000), v = [j.hourly.temperature_2m[i], j.hourly.wind_speed_10m[i], j.hourly.wind_gusts_10m[i]];
        if (!v.every(function (n) { return typeof n === "number"; })) throw new Error("air");
        return Math.round(v[0]) + "\u00b0, wind " + Math.round(v[1]) + " mph, gusts " + Math.round(v[2]);
      });
  }
  /** One summit. @param {SkyHour} first @param {Peak} p @param {Id} who */
  function peak(first, p, who) {
    var s = first, body = h("div"), hours = h("div", { class: "sky-hours" }), more = h("button", { type: "button", class: "btn light wide", onclick: next }), busy = false;
    function draw() {
      var c = SkyModel.judge(s, p), wind = h("b"), row = h("div", { class: "stat-row" }, h("span", null, "At the summit"), wind);
      U.clear(body); body.appendChild(h("p", { class: "sky-call" }, SkyPaint.icon(c.state), h("b", null, words(c)), h("span", null, when(s.hour) + (s.day === false ? ", dark" : ""))));
      body.appendChild(SkyPaint.slice(s, p));
      var stats = h("div", { class: "sheet-stats" }, seen(s)); body.appendChild(stats);
      var asked = s.hour; air(p, asked).then(function (t) { if (s.hour !== asked) return; wind.textContent = t; stats.appendChild(row); }, function () { /* no answer: the line stays out */ });
      strip();
    }
    function strip() {
      U.clear(hours); var from = SkyModel.nowHour(), any = 0;
      for (var k = 0; k <= SkyModel.AHEAD; k++) (function (t) {
        var got = SkyModel.have(t); if (!got) return; any++;
        var c = SkyModel.judge(got, p); hours.appendChild(h("button", { type: "button", "aria-pressed": String(t === s.hour), "aria-label": when(t) + ", " + words(c), onclick: function () { s = /** @type {SkyHour} */ (got); draw(); } }, SkyPaint.icon(c.state), h("span", null, clock(t)), when(t).indexOf("Today") ? h("span", null, new Date(t).toLocaleDateString("en-US", { timeZone: "America/New_York", weekday: "short" })) : null));
      })(from + k * SkyModel.HOUR);
      hours.hidden = any < 2; more.textContent = busy ? "Loading" : "Load the next 6 hours (about 12 MB)"; more.disabled = busy; more.hidden = !busy && !wanted().length;
    }
    function wanted() { var end = SkyModel.nowHour() + SkyModel.AHEAD * SkyModel.HOUR, out = []; for (var t = s.hour + SkyModel.HOUR; t <= end && out.length < 6; t += SkyModel.HOUR) if (!SkyModel.have(t)) out.push(t); return out; }
    function next() {
      if (busy) return; busy = true; strip();
      wanted().reduce(function (q, t) { return q.then(function () { if (body.isConnected) return SkyModel.load(t).then(strip); }); }, /** @type {Promise<any>} */ (Promise.resolve()))
        .catch(function () { App.toast("Some hours didn't load. They need signal."); }).then(function () { busy = false; strip(); });
    }
    draw();
    App.sheet(p.short + ", " + p.elev.toLocaleString() + " ft", h("div", null, body, hours, more, h("button", { type: "button", class: "btn light wide", onclick: function () { PeakCard.open(App.person(who), p); } }, "Peak card"), source(first)), "sky-sheet");
  }
  return { list: list, peak: peak, when: when, clock: clock, words: words, STATES: STATES };
})();
