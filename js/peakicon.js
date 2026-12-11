// @ts-check
// PEAK ICONS for the map: a small mountain instead of a dot (owner, Dec 8 2026).
// Bagged = green from the ADK 46-R patch. Winter = the blue from the Winter 46-R patch, in one of four styles
// (the owner picks one; WINTER sets it). Not bagged yet = light grey. A key event puts a star over the
// mountain's top right, inside the same icon (owner, Dec 8 2026).
// Green and star yellow: the ADK 46-R logo colours (adk46er.org logo, sampled Dec 8 2026; owner asked to use them throughout). Winter blue started as the Winter 46-R patch
// colour (#007E90); the owner asked for a lighter blue to stand apart from the green (Dec 8 2026).
var PeakIcon = (function () {
  "use strict";
  var GREEN = "#047A3B", WINTER_BLUE = "#3A9FD8", TODO_GREY = "#C9CCD1", STAR = "#F8BA0F"; // STAR: the logo's yellow
  var WINTER = "w"; // owner picked "Blue + W" (Dec 8 2026). Other styles kept: "plain" | "cap" | "flake"
  var W = 26, H = 22, GW = 20, GH = 17; // GW/GH: smaller size for not-bagged "ghost" peaks
  var MTN = "M1.5 20.5 9.5 5l3.6 6.2L15.8 8l8.7 12.5z"; // two summits, the left one taller
  var CAP = "M9.5 5 6.1 11.4l1.5-1 1.3 1.2 1.5-1.4 1.2 1 1.15-.6z M15.8 8 14.55 9.8l.8-.5.6.6.8-.6.35.5z"; // snow on both summits, jagged lower edge

  /** @param {number} x @param {number} y @param {number} r */
  function star(x, y, r) { // five-pointed star centred on x, y
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var a = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
      pts.push((x + rr * Math.cos(a)).toFixed(1) + "," + (y + rr * Math.sin(a)).toFixed(1));
    }
    return '<polygon points="' + pts.join(" ") + '" fill="' + STAR + '" stroke="#2B2118" stroke-width="1"/>';
  }

  // kind: "bagged", "winter" or "todo" (not bagged yet). key: true adds the star. style: a winter style (defaults to WINTER).
  /** @param {"bagged" | "winter" | "todo"} kind @param {boolean} [key] @param {string} [style] */
  function svg(kind, key, style) {
    var winter = kind === "winter", st = style || WINTER;
    var fill = winter ? WINTER_BLUE : kind === "todo" ? TODO_GREY : GREEN, extra = "";
    if (winter && st === "cap") extra = '<path d="' + CAP + '" fill="#fff"/>';
    if (winter && st === "w") extra = '<text x="13" y="19" text-anchor="middle" font-family="Roboto, Arial, sans-serif" font-weight="700" font-size="9" fill="#fff">W</text>';
    if (winter && st === "flake") extra = '<g stroke="#fff" stroke-width="1.2" stroke-linecap="round"><path d="M13 11.5v7M10 13.2l6 3.6M16 13.2l-6 3.6"/></g>';
    return '<svg class="peak-icon ' + kind + '" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H +
      '" aria-hidden="true"><path d="' + MTN + '" fill="' + fill + '" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>' + extra +
      (key ? star(19.5, 6.5, 5.5) : "") + "</svg>";
  }
  return { svg: svg, GREEN: GREEN, WINTER_BLUE: WINTER_BLUE, W: W, H: H, GW: GW, GH: GH };
})();
