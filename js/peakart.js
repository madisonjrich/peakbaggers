// @ts-check
// PEAK ART: small drawings of each peak, made from its real shape.
// Each peak's outline is a ground profile (the middle 3.3 km of it) (a "section cut", like on a drawing) through the summit,
// from USGS elevation data (data/profiles.js). These drawings are original; nothing is copied.
//   PeakArt.tile(peak, info)  -> a board tile: outline on top, name and elevation under it
//   PeakArt.patch(peak, info, n) -> a round patch with the name curved along the top
//   PeakArt.outline(peak, w, h)  -> the SVG path text for the outline (used by the hero too)
// info = { bagged: true/false, winter: true/false, times: how many climbs, winterTimes: how many in winter }
var PeakArt = (function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var RANGE = 1800; // feet shown from the bottom of a drawing to the summit (same for every peak, so shapes compare fairly)

  // Make an SVG element. Text is always set with textContent (never as HTML).
  /** @param {string} tag @param {Record<string, string | number> | null} attrs @param {(Node | string | null | undefined)[]} [kids] */
  function s(tag, attrs, kids) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, String(/** @type {Record<string, string | number>} */ (attrs)[k])); });
    (kids || []).forEach(function (c) { if (c != null) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return el;
  }

  // The outline as an SVG path, w wide and h tall, summit touching the top (with a little air).
  // Peaks without a profile get a plain triangle.
  /** @param {Peak} peak @param {number} w @param {number} h @param {number} [top] */
  function outline(peak, w, h, top) {
    var z = (typeof PROFILES !== "undefined" && PROFILES[peak.id]) || null;
    top = top == null ? h * 0.12 : top;
    if (!z) return "M0 " + h + " L" + (w * 0.5) + " " + top + " L" + w + " " + h + " Z";
    // Use the middle 41 points (about 3.3 km). The summit is the middle point; a taller neighbor is cut off at the top.
    var mid = (z.length - 1) / 2, part = z.slice(mid - 20, mid + 21), peakZ = z[mid], base = peakZ - RANGE, d = "M0 " + h;
    part.forEach(function (v, i) {
      var y = top + (h - top) * (1 - (v - base) / RANGE);
      d += " L" + (w * i / (part.length - 1)).toFixed(1) + " " + Math.max(0, Math.min(h, y)).toFixed(1);
    });
    return d + " L" + w + " " + h + " Z";
  }

  // Winter: the top of the outline gets a snow cap (the same shape, clipped to the top part).
  /** @param {string} d @param {number} w @param {number} h @param {string} clipId */
  function snowCap(d, w, h, clipId) {
    return [s("clipPath", { id: clipId }, [s("rect", { x: 0, y: 0, width: w, height: h * 0.36 })]),
      s("path", { d: d, fill: "#fff", "clip-path": "url(#" + clipId + ")", opacity: ".92" })];
  }

  /** @param {ArtInfo} info */
  function tally(info) {
    if (!info.times) return "";
    return "×" + info.times + (info.winterTimes ? " · " + info.winterTimes + "W" : "");
  }

  // Board tile, like a wooden tracker: a little outline of the peak, name and elevation under it.
  /** @param {Peak} peak @param {ArtInfo} info */
  function tile(peak, info) {
    var w = 100, h = 46, d = outline(peak, w, h);
    var svg = s("svg", { viewBox: "0 0 " + w + " " + h, class: "art", "aria-hidden": "true", preserveAspectRatio: "none" },
      [s("path", { d: d, class: "mtn" })].concat(info.winter ? snowCap(d, w, h, "cap-t-" + peak.id) : []));
    var t = tally(info);
    return U.h("span", { class: "tile-in" }, svg,
      U.h("span", { class: "tname" }, peak.short),
      U.h("span", { class: "telev" }, peak.elev.toLocaleString() + " ft"),
      t ? U.h("span", { class: "ttally" }, t) : null);
  }

  // Round patch: colored ring, the peak's outline in the middle, its name curving along the top.
  /** @param {Peak} peak @param {ArtInfo} info @param {number} n */
  function patch(peak, info, n) {
    var R = 50, arcId = "arc-" + peak.id, clipId = "clip-" + peak.id, w = 64, h = 34;
    var d = outline(peak, w, h, 4);
    var ink = "var(--stamp-" + (1 + (n % 3)) + ")";
    var kids = [
      s("defs", null, [
        s("path", { id: arcId, d: "M 15 50 A 35 35 0 0 1 85 50" }),
        s("clipPath", { id: clipId }, [s("circle", { cx: R, cy: R, r: 31 })])
      ]),
      s("circle", { cx: R, cy: R, r: 48, class: "ring", style: info.bagged ? "fill:" + ink : "" }),
      s("circle", { cx: R, cy: R, r: 31, class: "face" }),
      s("g", { "clip-path": "url(#" + clipId + ")" }, [
        s("g", { transform: "translate(18 40)" }, [s("path", { d: d, class: "mtn", style: info.bagged ? "fill:" + ink : "" })]
          .concat(info.winter ? snowCap(d, w, h, "cap-p-" + peak.id) : [])),
        s("rect", { x: 0, y: 74, width: 100, height: 26, class: "mtn", style: info.bagged ? "fill:" + ink : "" })
      ]),
      s("text", { class: "pname" }, [s("textPath", { href: "#" + arcId, startOffset: "50%", "text-anchor": "middle" }, [peak.short.toUpperCase()])]),
      s("text", { x: R, y: 93, class: "pelev", "text-anchor": "middle" }, [peak.elev.toLocaleString() + " FT"])
    ];
    var svg = s("svg", { viewBox: "0 0 100 100", class: "art", "aria-hidden": "true" }, kids);
    var t = tally(info);
    return U.h("span", { class: "patch-in" }, svg, t ? U.h("span", { class: "ttally" }, t) : null);
  }

  // A big outline for the top of the peak card when there's no photo.
  /** @param {Peak} peak */
  function hero(peak) {
    var w = 360, h = 150, d = outline(peak, w, h, 18);
    return s("svg", { viewBox: "0 0 " + w + " " + h, class: "hero-art", "aria-hidden": "true", preserveAspectRatio: "none" },
      [s("path", { d: d, class: "mtn" })]);
  }

  return { tile: tile, patch: patch, outline: outline, hero: hero };
})();
