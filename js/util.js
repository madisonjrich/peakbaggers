// UTIL: small helpers used everywhere.
// h() builds screen pieces from plain text, so anything a person typed is never treated as HTML.
var U = (function () {
  "use strict";

  // h("div", {class: "x", onclick: fn}, "text", child, [more children])
  function h(tag, attrs) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (k === "style") el.setAttribute("style", v);
      else if (k === "html") throw new Error("h(): no raw HTML allowed");
      else el.setAttribute(k, v === true ? "" : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) return c.forEach(function (x) { add(el, x); });
    el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }

  // For the few places that build SVG markup as a string: escape every value first.
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  // "2026-09-12" -> "Sep 12, 2026"; "2012-08" -> "Aug 2012"; "" -> "date unknown"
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
  function peak(id) { return PEAKS.filter(function (p) { return p.id === id; })[0] || { id: id, short: id, name: id }; }
  function flavorName(id, custom) {
    var f = FLAVORS.concat(custom || []).filter(function (x) { return x.id === id; })[0];
    return f ? f.name : id;
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

  // A trip's name is always its peaks (tallest first) and date, e.g. "Marcy, Skylight, Gray · Jul 11, 2026".
  // A planned trip (status "plan", owner Dec 9 2026) has no climbs yet: its peaks are the plan's.
  function isPlan(t) { return !!t && t.status === "plan"; }
  function tripPeaks(tripId) {
    var seen = {}, t = Data.state.trips.filter(function (x) { return x.id === tripId; })[0];
    if (isPlan(t)) String(t.plan || "").split(",").forEach(function (id) { seen[id] = true; });
    else Rules.live(Data.state.climbs).forEach(function (c) { if (c.trip === tripId) seen[c.peak] = true; });
    return PEAKS.filter(function (p) { return seen[p.id]; }); // PEAKS is tallest first
  }
  function tripTitle(trip) {
    var names = tripPeaks(trip.id).map(function (p) { return p.short; }).join(", ") || "Trip";
    return trip.start ? names + " · " + niceDate(trip.start) : names;
  }
  // A five-point star drawn as a picture (fonts don't all have one). on = filled.
  function star(on, size) {
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", size || 18); s.setAttribute("height", size || 18);
    s.setAttribute("class", "star" + (on ? " on" : "")); s.setAttribute("aria-hidden", "true");
    p.setAttribute("d", "M12 2l3 7 7 .6-5.4 4.6 1.7 7.3L12 17.8 5.7 21.5l1.7-7.3L2 9.6 9 9z");
    s.appendChild(p); return s;
  }

  // "Birch" -> "Birch's", "Nine Lives" -> "Nine Lives'" (owner, Dec 9 2026).
  function possessive(name) { return /s$/i.test(name) ? name + "'" : name + "'s"; }

  return { isPlan: isPlan, possessive: possessive, h: h, esc: esc, niceDate: niceDate, today: today, newId: newId, peak: peak, flavorName: flavorName, clear: clear,
    tripPeaks: tripPeaks, tripTitle: tripTitle, star: star };
})();
