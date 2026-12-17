// @ts-check
// UTIL: small helpers used everywhere.
// h() builds screen pieces from plain text, so anything a person typed is never treated as HTML.
var U = (function () {
  "use strict";

  // Child (text, an element, nothing, or a list of those) and Attrs (on* = event handler; style = inline style text;
  // true = present with no value) are defined in types/model.d.ts so screen files can use them too.
  // h("div", {class: "x", onclick: fn}, "text", child, [more children])
  /** @template {keyof HTMLElementTagNameMap} K @param {K} tag @param {Attrs | null} [attrs] @param {...Child} children @returns {HTMLElementTagNameMap[K]} */
  function h(tag, attrs, ...children) {
    var el = document.createElement(tag);
    var a = attrs || {};
    Object.keys(a).forEach(function (k) {
      var v = a[k];
      if (v === null || v === undefined || v === false) return;
      if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (k === "style") el.setAttribute("style", v);
      else if (k === "html") throw new Error("h(): no raw HTML allowed");
      else el.setAttribute(k, v === true ? "" : v);
    });
    children.forEach(function (c) { add(el, c); });
    return el;
  }
  /** @param {Node} el @param {Child} c @returns {void} */
  function add(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) return c.forEach(function (x) { add(el, x); });
    el.appendChild(typeof c === "object" ? c : document.createTextNode(String(c)));
  }

  // For the few places that build SVG markup as a string: escape every value first.
  /** @param {unknown} s */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return /** @type {Record<string, string>} */ ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  // "2026-09-12" -> "Sep 12, 2026"; "2012-08" -> "Aug 2012"; "" -> "date unknown"
  /** @param {DateText} d */
  function niceDate(d) {
    switch (Rules.precisionOf(d)) {
      case "day": return MON[+d.slice(5, 7) - 1] + " " + (+d.slice(8, 10)) + ", " + d.slice(0, 4);
      case "month": return MON[+d.slice(5, 7) - 1] + " " + d.slice(0, 4);
      case "year": return d;
      default: return "date unknown";
    }
  }
  function today() {
    var t = new Date(); // local phone time, turned straight into text
    return t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2);
  }
  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "id" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  }
  /** @param {string} id @returns {Peak} */
  function peak(id) { return PEAKS.filter(function (p) { return p.id === id; })[0] || { id: id, short: id, name: id }; }
  /** @param {string} id @param {CrewFlavor[]} [custom] */
  function flavorName(id, custom) {
    var f = /** @type {{ id: string, name: string }[]} */ (FLAVORS).concat(custom || []).filter(function (x) { return x.id === id; })[0];
    return f ? f.name : id;
  }
  /** @template {Node} E @param {E} el @returns {E} */
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

  // A trip's name is always its peaks (in hiking order) and date, e.g. "Marcy, Skylight, Gray · Jul 11, 2026".
  // A planned trip (status "plan", owner Dec 9 2026) has no climbs yet: its peaks are the plan's.
  /** @param {Trip | null | undefined} t @returns {t is PlannedTrip} */
  function isPlan(t) { return !!t && t.status === "plan"; }
  // A trip that isn't a 46 hike (status "other", owner Dec 15 2026): canoe, kayak, camping, backpacking. No peaks.
  /** @param {Trip | null | undefined} t @returns {t is OtherTrip} */
  function isOther(t) { return !!t && t.status === "other"; }
  // The kinds of other trip, in the order the buttons show. [key saved in the Trips kind column, label].
  var OTHER_KINDS = [["canoe", "Canoe"], ["kayak", "Kayak"], ["camp", "Camping"], ["backpack", "Backpacking"], ["hike", "Hike"], ["other", "Other"]]; // hike = not a 46er (bonus lists, owner Dec 15 2026)
  /** "canoe,camp" -> "Canoe, Camping". Unknown keys are left out. @param {string | undefined} kind */
  function kindLabel(kind) {
    var keys = String(kind || "").split(",");
    return OTHER_KINDS.filter(function (k) { return keys.indexOf(k[0]) >= 0; }).map(function (k) { return k[1]; }).join(", ");
  }
  // An other trip's name when it has no nickname: "Canoe trip", "Canoe and camping trip", or "Trip".
  /** @param {OtherTrip} t */
  function otherName(t) {
    var stops = t.bonus && typeof OtherTrips !== "undefined" ? OtherTrips.stopNames(t) : ""; // bonus-list peaks, like a hike's peaks
    if (stops) return stops;
    var k = kindLabel(t.kind).toLowerCase().split(", ").filter(function (x) { return x && x !== "other"; });
    if (!k.length) return t.place ? "Trip to " + t.place : "Trip";
    if (k.length === 1 && k[0] === "hike") return "Hike";
    var words = k.length > 1 ? k.slice(0, -1).join(", ") + " and " + k[k.length - 1] : k[0];
    return words.charAt(0).toUpperCase() + words.slice(1) + " trip";
  }
  /** @param {Id} tripId @returns {Peak[]} */
  function tripPeaks(tripId) {
    /** @type {Record<string, boolean>} */ var seen = {};
    var t = Data.state.trips.filter(function (x) { return x.id === tripId; })[0];
    if (isPlan(t)) String(t.plan || "").split(",").forEach(function (id) { seen[id] = true; });
    else Rules.live(Data.state.climbs).forEach(function (/** @type {Climb} */ c) { if (c.trip === tripId) seen[c.peak] = true; });
    return PEAKS.filter(function (p) { return seen[p.id]; }); // PEAKS is tallest first
  }
  /** @param {Trip} trip */
  function tripTitle(trip) {
    if (isOther(trip)) return (trip.title || otherName(trip)) + (trip.start ? " · " + niceDate(trip.start) : ""); // no peaks: its nickname or kind
    var names = hikedPeaks(trip.id).map(function (x) { return x.peak.short; }).join(", ") || "Trip"; // hiking order (owner, Dec 14 2026)
    return trip.start ? names + " · " + niceDate(trip.start) : names;
  }
  // A five-point star drawn as a picture (fonts don't all have one). on = filled.
  /** @param {boolean} [on] @param {number} [size] */
  function star(on, size) {
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", String(size || 18)); s.setAttribute("height", String(size || 18));
    s.setAttribute("class", "star" + (on ? " on" : "")); s.setAttribute("aria-hidden", "true");
    p.setAttribute("d", "M12 2l3 7 7 .6-5.4 4.6 1.7 7.3L12 17.8 5.7 21.5l1.7-7.3L2 9.6 9 9z");
    s.appendChild(p); return s;
  }

  // A logged trip's peaks in the order they were hiked (owner, Dec 14 2026): by day (each peak's climb date), then
  // the trip's own saved order (Trips `order` column), then the climbing-guide order (Rules.byWhen). day: the date of
  // its first climb on the trip ("" when the trip has no full dates).
  /** @param {Id} tripId @returns {{ peak: Peak, day: DateText }[]} */
  function hikedPeaks(tripId) {
    var t = Data.state.trips.filter(function (x) { return x.id === tripId; })[0];
    if (!t || isPlan(t)) return tripPeaks(tripId).map(function (p) { return { peak: p, day: "" }; });
    /** @type {Record<string, DateText>} */ var day = {};
    Rules.live(Data.state.climbs).forEach(function (/** @type {Climb} */ c) {
      if (c.trip !== tripId) return;
      var d = Rules.precisionOf(c.date) === "day" ? c.date : "";
      if (!(c.peak in day) || (d && (!day[c.peak] || d < day[c.peak]))) day[c.peak] = d;
    });
    var saved = String(t.order || "").split(",").filter(Boolean);
    /** @param {string} k */
    var rank = function (k) { var i = saved.indexOf(k); return i < 0 ? 1e6 : i; };
    return Object.keys(day).sort(function (a, b) {
      if (day[a] !== day[b]) return day[a] < day[b] ? -1 : 1;
      if (rank(a) !== rank(b)) return rank(a) - rank(b);
      return Rules.byWhen({ date: "", peak: a }, { date: "", peak: b });
    }).map(function (k) { return { peak: peak(k), day: day[k] }; });
  }

  // Press and hold (owner, Dec 14 2026: "long hold on any of the trip card fields should allow you to edit").
  // After HOLD_MS without moving, run fn; the tap that ends the hold does nothing else. The element gets the class
  // "holding" while the finger is down, so it can show that something is about to happen.
  var HOLD_MS = 450;
  /** @param {HTMLElement} el @param {() => void} fn */
  function longPress(el, fn) {
    /** @type {number} */ var timer = 0, x = 0, y = 0, fired = false;
    function stop() { clearTimeout(timer); timer = 0; el.classList.remove("holding"); }
    el.classList.add("holdable");
    el.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      fired = false; x = e.clientX; y = e.clientY; el.classList.add("holding");
      timer = window.setTimeout(function () { stop(); fired = true; if (navigator.vibrate) navigator.vibrate(12); fn(); }, HOLD_MS);
    });
    el.addEventListener("pointermove", function (e) { if (timer && Math.abs(e.clientX - x) + Math.abs(e.clientY - y) > 10) stop(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (k) { el.addEventListener(k, stop); });
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    // The finger lifting after a hold would also count as a tap: swallow that one click.
    el.addEventListener("click", function (e) { if (fired) { fired = false; e.preventDefault(); e.stopPropagation(); } }, true);
  }

  // "Birch" -> "Birch's", "Nine Lives" -> "Nine Lives'" (owner, Dec 9 2026).
  /** @param {string} name */
  function possessive(name) { return /s$/i.test(name) ? name + "'" : name + "'s"; }

  // Button text while photos upload: "Sending..." for one, "2 of 5 sent" for several.
  /** @param {number} done @param {number} total */
  function sentCount(done, total) { return total === 1 ? "Sending..." : done + " of " + total + " sent"; }

  return { isPlan: isPlan, isOther: isOther, OTHER_KINDS: OTHER_KINDS, kindLabel: kindLabel, otherName: otherName, possessive: possessive, h: h, esc: esc, niceDate: niceDate, today: today, newId: newId, peak: peak, flavorName: flavorName, clear: clear,
    tripPeaks: tripPeaks, hikedPeaks: hikedPeaks, tripTitle: tripTitle, star: star, longPress: longPress, sentCount: sentCount };
})();
