// WEATHER: what the weather was on a trip's summit, from Open-Meteo's historical weather service (owner's request,
// Dec 9 2026). Free for non-commercial use, data under CC BY 4.0: "Weather data by Open-Meteo.com" must show next to it.
// https://open-meteo.com/en/docs/historical-weather-api , https://open-meteo.com/en/licence (read Dec 9 2026).
// - It is a MODEL estimate (ECMWF IFS 9 km from 2017, ERA5 reanalysis before), not a reading from a station on the
//   peak. We pass the summit's elevation so Open-Meteo adjusts the temperature for height.
// - The phone asks for the trip's tallest peak and its dates only: no names, nothing personal is sent.
// - Past weather never changes, so each answer is kept on the phone (localStorage) and asked for only once.
var Weather = (function () {
  "use strict";
  var API = "https://archive-api.open-meteo.com/v1/archive", KEEP = "pb.weather.", MAX_DAYS = 7;
  var WHAT = { 0: "Clear", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Rime fog",
    51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 56: "Freezing drizzle", 57: "Freezing drizzle",
    61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain",
    71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains", 80: "Rain showers", 81: "Rain showers",
    82: "Heavy rain showers", 85: "Snow showers", 86: "Heavy snow showers", 95: "Thunderstorms", 96: "Thunderstorms, hail",
    97: "Heavy thunderstorms", 99: "Thunderstorms, hail" };

  function isDay(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || ""); }
  function addDays(s, n) { var d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

  // Which summit and days to ask for, or null (no full date, no peak, or the trip hasn't happened yet).
  function question(t) {
    var top = U.tripPeaks(t.id)[0];
    if (!top || !isDay(t.start) || t.start >= U.today()) return null;
    var end = isDay(t.end) && t.end >= t.start ? t.end : t.start;
    if (end >= U.today()) end = addDays(U.today(), -1);
    if (end > addDays(t.start, MAX_DAYS - 1)) end = addDays(t.start, MAX_DAYS - 1);
    return { peak: top, start: t.start, end: end };
  }

  // Resolves with { peak, days: [{ date, what, hi, lo, rain, snow, wind, gust }] } (°F, inches, mph), or rejects.
  function forTrip(t) {
    var q = question(t);
    if (!q) return Promise.reject(new Error("no weather for this trip"));
    var key = KEEP + q.peak.id + "." + q.start + "." + q.end;
    try { var kept = JSON.parse(localStorage.getItem(key) || "null"); if (kept && kept.days) return Promise.resolve(kept); } catch (e) { /* ask again */ }
    var url = API + "?latitude=" + q.peak.lat + "&longitude=" + q.peak.lon + "&elevation=" + Math.round(q.peak.elev * 0.3048) +
      "&start_date=" + q.start + "&end_date=" + q.end +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_speed_10m_max,wind_gusts_10m_max" +
      "&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=America%2FNew_York";
    return fetch(url).then(function (r) { if (!r.ok) throw new Error("weather " + r.status); return r.json(); }).then(function (j) {
      var d = j && j.daily;
      if (!d || !Array.isArray(d.time)) throw new Error("weather: no data");
      var days = d.time.map(function (date, i) {
        return { date: String(date), what: WHAT[d.weather_code[i]] || "", hi: d.temperature_2m_max[i], lo: d.temperature_2m_min[i],
          rain: d.precipitation_sum[i], snow: d.snowfall_sum[i], wind: d.wind_speed_10m_max[i], gust: d.wind_gusts_10m_max[i] };
      }).filter(function (x) { return typeof x.hi === "number" && typeof x.lo === "number"; });
      if (!days.length) throw new Error("weather: no data");
      var out = { peak: q.peak.id, days: days };
      try { localStorage.setItem(key, JSON.stringify(out)); } catch (e) { /* phone storage full: fine, ask next time */ }
      return out;
    });
  }

  // One line per day, e.g. "Partly cloudy · 68° / 55°F · 0.2 in rain · wind 8 mph, gusts 23".
  function line(x) {
    var parts = [x.what, Math.round(x.hi) + "° / " + Math.round(x.lo) + "°F"];
    if (x.snow >= 0.1) parts.push(x.snow.toFixed(1) + " in snow");
    else if (x.rain >= 0.01) parts.push(x.rain.toFixed(2) + " in rain");
    if (typeof x.wind === "number") parts.push("wind " + Math.round(x.wind) + " mph" + (typeof x.gust === "number" ? ", gusts " + Math.round(x.gust) : ""));
    return parts.filter(Boolean).join(" · ");
  }

  return { forTrip: forTrip, line: line, question: question };
})();
