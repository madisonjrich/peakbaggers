// SUN: sunset time for a day and place, for the trip plan's day-by-day page (the crew's trip docs list sunset).
// The standard sunrise equation (NOAA's simplified method): about a minute of accuracy, sea-level horizon,
// so it ignores mountains blocking the sun. Times are shown in New York time (the Adirondacks).
var Sun = (function () {
  "use strict";
  var RAD = Math.PI / 180;
  // dateStr "2026-07-31", lat/lon in degrees (west negative). Returns a Date (the moment of sunset), or null
  // if the sun doesn't set that day (never at Adirondack latitudes).
  function sunset(dateStr, lat, lon) {
    var noonUtc = Date.UTC(+dateStr.slice(0, 4), +dateStr.slice(5, 7) - 1, +dateStr.slice(8, 10), 12);
    var n = Math.round((noonUtc / 864e5 + 2440587.5) - 2451545.0 + 0.0008); // days since Jan 1 2000, 12:00 UTC
    var Js = n - lon / 360; // mean solar noon
    var M = (357.5291 + 0.98560028 * Js) % 360; // solar mean anomaly
    var C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
    var L = (M + C + 180 + 102.9372) % 360; // ecliptic longitude
    var Jt = 2451545.0 + Js + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * L * RAD); // solar transit
    var dec = Math.asin(Math.sin(L * RAD) * Math.sin(23.4397 * RAD)); // declination
    var cosW = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(dec)) / (Math.cos(lat * RAD) * Math.cos(dec));
    if (cosW < -1 || cosW > 1) return null;
    var Jset = Jt + Math.acos(cosW) / RAD / 360;
    return new Date((Jset - 2440587.5) * 864e5);
  }
  // "8:21 PM"
  function clock(d) { return d ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }) : ""; }
  return { sunset: sunset, clock: clock };
})();
if (typeof module !== "undefined") module.exports = Sun;
