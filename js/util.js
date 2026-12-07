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

  return { h: h, esc: esc, niceDate: niceDate, today: today, newId: newId, peak: peak, flavorName: flavorName, clear: clear };
})();
