// @ts-check
// WEATHER: what the weather was on a trip's summit, from Open-Meteo's historical weather service (owner's request,
// Dec 9 2026). Free for non-commercial use, data under CC BY 4.0: "Weather data by Open-Meteo.com" must show next to it.
// https://open-meteo.com/en/docs/historical-weather-api , https://open-meteo.com/en/licence (read Dec 9 2026).
// - It is a MODEL estimate (ECMWF IFS 9 km from 2017, ERA5 reanalysis before), not a reading from a station on the
//   peak. We pass the summit's elevation so Open-Meteo adjusts the temperature for height.
// - The phone asks for the trip's tallest peak and its dates only: no names, nothing personal is sent.
// - Past weather never changes, so each answer is kept on the phone (localStorage) and asked for only once.
// - Round 16 (owner, Dec 9 2026): temperatures lead, summit first, then the trailhead (the DEC parking lot nearest the
//   summit, data/trails.js TRAILHEADS; Open-Meteo uses the ground height at that spot) for contrast, like the summit /
//   base split on mountain-forecast.com. Each day gets a standard weather symbol (icon()).
var Weather = (function () {
  "use strict";
  var API = "https://archive-api.open-meteo.com/v1/archive", KEEP = "pb.wx3.", MAX_DAYS = 7;
  /** WMO weather code -> words. @type {Record<number, string>} */
  var WHAT = { 0: "Clear", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Rime fog",
    51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 56: "Freezing drizzle", 57: "Freezing drizzle",
    61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain",
    71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains", 80: "Rain showers", 81: "Rain showers",
    82: "Heavy rain showers", 85: "Snow showers", 86: "Heavy snow showers", 95: "Thunderstorms", 96: "Thunderstorms, hail",
    97: "Heavy thunderstorms", 99: "Thunderstorms, hail" };

  /** @param {string | undefined} s @returns {s is string} */
  function isDay(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || ""); }
  /** @param {DateText} s @param {number} n */
  function addDays(s, n) { var d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

  // The DEC trailhead parking lot nearest the summit in a straight line (not always the one the crew used).
  /** @param {Peak} peak @returns {MapPoint | null} */
  function nearestTrailhead(peak) {
    if (typeof TRAILHEADS === "undefined") return null;
    /** @type {MapPoint | null} */ var best = null; var bd = Infinity, k = Math.cos(peak.lat * Math.PI / 180);
    TRAILHEADS.forEach(function (t) {
      var dy = t[1] - peak.lat, dx = (t[2] - peak.lon) * k, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = t; }
    });
    return best;
  }

  /** @param {unknown} list @param {number} i @returns {number | undefined} */
  function pick(list, i) { var v = Array.isArray(list) ? list[i] : undefined; return typeof v === "number" ? v : undefined; }
  /** @param {unknown} list @param {number} i @returns {string | undefined} */
  function pickText(list, i) { var v = Array.isArray(list) ? list[i] : undefined; return typeof v === "string" ? v : undefined; }

  /** @param {number} lat @param {number} lon @param {number | null} elevM @param {{ start: DateText, end: DateText }} q @param {string} [api] @returns {Promise<WxDay[]>} */
  function ask(lat, lon, elevM, q, api) {
    var url = (api || API) + "?latitude=" + lat + "&longitude=" + lon + (elevM != null ? "&elevation=" + elevM : "") +
      "&start_date=" + q.start + "&end_date=" + q.end +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_speed_10m_max,wind_gusts_10m_max" +
      ",apparent_temperature_max,apparent_temperature_min,precipitation_hours,wind_direction_10m_dominant,sunrise,sunset,daylight_duration" +
      "&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=America%2FNew_York";
    return fetch(url).then(function (r) { if (!r.ok) throw new Error("weather " + r.status); return r.json(); }).then(function (j) {
      var d = j && j.daily;
      if (!d || !Array.isArray(d.time)) throw new Error("weather: no data");
      /** @type {WxDay[]} */
      var days = d.time.map(/** @param {string} date @param {number} i */ function (date, i) {
        return { date: String(date), code: d.weather_code[i], what: WHAT[d.weather_code[i]] || "", hi: d.temperature_2m_max[i], lo: d.temperature_2m_min[i],
          rain: d.precipitation_sum[i], snow: d.snowfall_sum[i], wind: d.wind_speed_10m_max[i], gust: d.wind_gusts_10m_max[i],
          // More for the press-and-hold sheet (owner, Dec 16 2026). Any of these can be missing: then that line is left out.
          feelsHi: pick(d.apparent_temperature_max, i), feelsLo: pick(d.apparent_temperature_min, i), wetHours: pick(d.precipitation_hours, i),
          windFrom: pick(d.wind_direction_10m_dominant, i), sunrise: pickText(d.sunrise, i), sunset: pickText(d.sunset, i), daylight: pick(d.daylight_duration, i) };
      }).filter(/** @param {WxDay} x */ function (x) { return typeof x.hi === "number" && typeof x.lo === "number"; });
      if (!days.length) throw new Error("weather: no data");
      return days;
    });
  }

  // Which summit and days to ask for, or null (no full date, no peak, or the trip hasn't happened yet).
  /** @param {Trip} t @returns {WxQuestion | null} */
  function question(t) {
    var top = U.tripPeaks(t.id)[0];
    if (!top || !isDay(t.start) || t.start >= U.today()) return null;
    var end = isDay(t.end) && t.end >= t.start ? t.end : t.start;
    if (end >= U.today()) end = addDays(U.today(), -1);
    if (end > addDays(t.start, MAX_DAYS - 1)) end = addDays(t.start, MAX_DAYS - 1);
    return { peak: top, start: t.start, end: end };
  }

  // Resolves with { peak, days: [{ date, code, what, hi, lo, rain, snow, wind, gust }], base: { name, days } or null }
  // (°F, inches, mph), or rejects. If only the trailhead question fails, base is null and the summit still shows.
  /** @param {Trip} t @returns {Promise<WxResult>} */
  function forTrip(t) {
    var q = question(t);
    if (!q) return Promise.reject(new Error("no weather for this trip"));
    var key = KEEP + q.peak.id + "." + q.start + "." + q.end;
    try { var kept = JSON.parse(localStorage.getItem(key) || "null"); if (kept && kept.days) return Promise.resolve(kept); } catch (e) { /* ask again */ }
    var th = nearestTrailhead(q.peak);
    var top = ask(q.peak.lat, q.peak.lon, Math.round(q.peak.elev * 0.3048), q);
    var base = th ? ask(th[1], th[2], null, q).then(function (days) { return { name: /** @type {MapPoint} */ (th)[0], days: days }; }, function () { return null; }) : Promise.resolve(null);
    var peakId = q.peak.id;
    return Promise.all([top, base]).then(function (r) {
      /** @type {WxResult} */ var out = { peak: peakId, days: r[0], base: r[1] };
      // Kept when both answered, or when there's no trailhead to ask about (then base is always null; before Dec 18 2026
      // those trips were asked again every time). If only the trailhead question failed, ask again next time.
      if (r[1] || !th) { try { localStorage.setItem(key, JSON.stringify(out)); } catch (e) { /* phone storage full: fine, ask next time */ } }
      return out;
    });
  }

  // "High 20° · Low 5°": labelled, so nobody has to guess which is which (owner, Dec 16 2026).
  /** @param {{ hi: number, lo: number }} x */
  function temps(x) { return "High " + Math.round(x.hi) + "° · Low " + Math.round(x.lo) + "°"; }

  // The rest of the day after the temperatures, e.g. "Partly cloudy · 0.20 in rain · wind 8 mph, gusts 23".
  /** @param {WxDay} x */
  function line(x) {
    var parts = [x.what];
    if (x.snow >= 0.1) parts.push(x.snow.toFixed(1) + " in snow");
    else if (x.rain >= 0.01) parts.push(x.rain.toFixed(2) + " in rain");
    if (typeof x.wind === "number") parts.push("wind " + Math.round(x.wind) + " mph" + (typeof x.gust === "number" ? ", gusts " + Math.round(x.gust) : ""));
    return parts.filter(Boolean).join(" · ");
  }

  // Pieces for the press-and-hold sheet (owner, Dec 16 2026). Each returns "" when the service didn't send it.
  // Feels like: Open-Meteo's "apparent temperature" (it counts wind, humidity and sun), summit high / low.
  /** @param {WxDay} x */
  function feels(x) { return typeof x.feelsHi === "number" && typeof x.feelsLo === "number" ? temps({ hi: x.feelsHi, lo: x.feelsLo }) : ""; }
  var COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  // "20 mph from the W, gusts 40". Direction = where the wind blows FROM (the day's main direction).
  /** @param {WxDay} x */
  function wind(x) {
    if (typeof x.wind !== "number") return "";
    var from = typeof x.windFrom === "number" ? " from the " + COMPASS[Math.round(((x.windFrom % 360) + 360) % 360 / 45) % 8] : "";
    return Math.round(x.wind) + " mph" + from + (typeof x.gust === "number" ? ", gusts " + Math.round(x.gust) : "");
  }
  // "2.1 in snow over 7 h", "0.30 in rain over 3 h" or "None".
  /** @param {WxDay} x */
  function wet(x) {
    var over = typeof x.wetHours === "number" && x.wetHours > 0 ? " over " + Math.round(x.wetHours) + " h" : "";
    if (x.snow >= 0.1) return x.snow.toFixed(1) + " in snow" + over;
    if (x.rain >= 0.01) return x.rain.toFixed(2) + " in rain" + over;
    return typeof x.rain === "number" ? "None" : "";
  }
  // Sun: "7:25 AM to 4:28 PM"; daylight: "9 h 3 min". Times are already Adirondack time (timezone=America/New_York).
  /** @param {string | undefined} iso */
  function clock(iso) {
    var m = /T(\d{2}):(\d{2})/.exec(iso || "");
    if (!m) return "";
    var hr = +m[1];
    return (hr % 12 || 12) + ":" + m[2] + (hr < 12 ? " AM" : " PM");
  }
  /** @param {WxDay} x */
  function sun(x) {
    var a = clock(x.sunrise), b = clock(x.sunset);
    return a && b ? a + " to " + b : "";
  }
  /** @param {WxDay} x */
  function daylight(x) {
    if (typeof x.daylight !== "number") return "";
    var mins = Math.round(x.daylight / 60);
    return Math.floor(mins / 60) + " h " + (mins % 60) + " min";
  }

  // Standard weather symbols, drawn here (no icon font, nothing fetched). WMO code -> sun, sun and cloud, cloud, fog,
  // drizzle, rain, freezing rain, snow, thunderstorm.
  var NS = "http://www.w3.org/2000/svg";
  /** @param {string} tag @param {Record<string, string | number>} at */
  function el(tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, String(at[k])); return e; }
  var CLOUD = "M14 34 h22 a8 8 0 0 0 0 -16 a11 11 0 0 0 -21 -2 a7.5 7.5 0 0 0 -1 18 z";
  /** @param {Element} g @param {number} cx @param {number} cy @param {number} r */
  function sunMark(g, cx, cy, r) {
    g.appendChild(el("circle", { cx: cx, cy: cy, r: r, class: "wx-sun" }));
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4, c = Math.cos(a), s2 = Math.sin(a);
      g.appendChild(el("line", { x1: cx + c * (r + 3), y1: cy + s2 * (r + 3), x2: cx + c * (r + 7), y2: cy + s2 * (r + 7), class: "wx-ray" }));
    }
  }
  /** @param {number} code */
  function kind(code) {
    if (code === 0 || code === 1) return "sun";
    if (code === 2) return "part";
    if (code === 3) return "cloud";
    if (code === 45 || code === 48) return "fog";
    if (code >= 51 && code <= 55) return "drizzle";
    if (code === 56 || code === 57 || code === 66 || code === 67) return "freeze";
    if ((code >= 61 && code <= 65) || (code >= 80 && code <= 82)) return "rain";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
    if (code >= 95) return "storm";
    return "cloud";
  }
  /** @param {number} code */
  function icon(code) {
    var k = kind(code), svg = el("svg", { viewBox: "0 0 48 48", class: "wx-icon wx-" + k, "aria-hidden": "true" });
    if (k === "sun") { sunMark(svg, 24, 24, 8); return svg; }
    if (k === "part") sunMark(svg, 31, 15, 6);
    svg.appendChild(el("path", { d: CLOUD, class: "wx-cloud" }));
    /** @param {number} n @param {number} len */
    function drops(n, len) { for (var i = 0; i < n; i++) svg.appendChild(el("line", { x1: 16 + i * 8, y1: 38, x2: 14 + i * 8, y2: 38 + len, class: "wx-drop" })); }
    /** @param {number} x @param {number} y */
    function flake(x, y) { // three crossing strokes, like the snowflake on trip tiles but tiny
      for (var i = 0; i < 3; i++) { var a = i * Math.PI / 3, c = Math.cos(a) * 3.2, s2 = Math.sin(a) * 3.2;
        svg.appendChild(el("line", { x1: x - c, y1: y - s2, x2: x + c, y2: y + s2, class: "wx-flake" })); }
    }
    function flakes() { flake(16, 41); flake(24, 44); flake(32, 41); }
    if (k === "fog") { [38, 43].forEach(function (y) { svg.appendChild(el("line", { x1: 10, y1: y, x2: 38, y2: y, class: "wx-fog" })); }); }
    if (k === "drizzle") drops(3, 3);
    if (k === "rain") drops(3, 7);
    if (k === "freeze") { drops(2, 6); flake(34, 42); }
    if (k === "snow") flakes();
    if (k === "storm") svg.appendChild(el("path", { d: "M25 33 l-5 8 h5 l-3 7 l9 -10 h-5 l3 -5 z", class: "wx-bolt" }));
    return svg;
  }

  // FORECAST for a planned trip (owner, Dec 10 2026): Open-Meteo's forecast service, same terms and credit as above
  // (https://open-meteo.com/en/docs , read Dec 10 2026: up to 16 days ahead). Summit of the trip's tallest peak and the
  // DEC lot nearest it, each trip day (up to MAX_DAYS). Not kept on the phone: forecasts change.
  var FORECAST = "https://api.open-meteo.com/v1/forecast", AHEAD = 16;
  /** @param {Trip} t @returns {WxForecastQuestion | null} */
  function forecastQuestion(t) {
    var top = U.tripPeaks(t.id)[0];
    if (!top || !isDay(t.start)) return null;
    var start = t.start < U.today() ? U.today() : t.start, last = addDays(U.today(), AHEAD - 1);
    var end = isDay(t.end) && t.end >= t.start ? t.end : t.start;
    if (end > addDays(start, MAX_DAYS - 1)) end = addDays(start, MAX_DAYS - 1);
    if (end > last) end = last;
    if (start > last || end < start) return { tooFar: true, opens: addDays(t.start, -(AHEAD - 1)) };
    return { peak: top, start: start, end: end };
  }
  /** @param {Trip} t @returns {Promise<WxResult>} */
  function forecast(t) {
    var q = forecastQuestion(t);
    if (!q || q.tooFar) return Promise.reject(new Error("no forecast yet"));
    var th = nearestTrailhead(q.peak);
    var top = ask(q.peak.lat, q.peak.lon, Math.round(q.peak.elev * 0.3048), q, FORECAST);
    var base = th ? ask(th[1], th[2], null, q, FORECAST).then(function (days) { return { name: /** @type {MapPoint} */ (th)[0], days: days }; }, function () { return null; }) : Promise.resolve(null);
    var peakId = q.peak.id;
    return Promise.all([top, base]).then(function (r) { return { peak: peakId, days: r[0], base: r[1] }; });
  }

  return { forTrip: forTrip, forecast: forecast, forecastQuestion: forecastQuestion, line: line, temps: temps, feels: feels, wind: wind, wet: wet, sun: sun, daylight: daylight, icon: icon, question: question, nearestTrailhead: nearestTrailhead };
})();
