// @ts-check
// BADGES: one hiker's achievements, in the BADGES tab of their page. Owner, Dec 9 2026: "more fun visually".
// Each badge is a round trail patch drawn in code (no image files): a coloured ring, a little scene in the middle,
// and its name. Earned ones are in full colour and sit straight (owner, Dec 11 2026); locked ones are grey with a progress ring
// showing how close the hiker is. Colours come from the ADK 46-R logo set (PRODUCT.md "Colours") plus brown.
var Badges = (function () {
  "use strict";
  var h = U.h, NS = "http://www.w3.org/2000/svg";
  var GREEN = "#047A3B", YELLOW = "#F8BA0F", RED = "#D21219", BLUE = "#3A9FD8", BROWN = "#8a4b16", SNOW = "#EAF4FB";

  // What goes in the middle of each patch: [ring colour, sky colour, scene]
  /** @type {Record<string, [string, string, string]>} */
  var LOOK = {
    first: [GREEN, "#CFE8D6", "flag"], ten: [GREEN, "#CFE8D6", "num:10"], half: [YELLOW, "#FFF1C7", "num:23"],
    "46": [YELLOW, "#FFF1C7", "num:46"], marcy: [RED, "#FFE0DD", "sun"], grace: [GREEN, "#CFE8D6", "peaks"],
    u4k: [BROWN, "#F1E3D3", "num:<4K"], dix: [GREEN, "#CFE8D6", "five"], lgr: [BROWN, "#F1E3D3", "jaw"],
    bigday: [YELLOW, "#FFF1C7", "sun3"], repeat: [BROWN, "#F1E3D3", "loop"], w1: [BLUE, SNOW, "flake"],
    w46: [BLUE, SNOW, "flake46"], scoop: [RED, "#FFE0DD", "cone"], sim: [YELLOW, "#FFF1C7", "steps"], perfect: [RED, "#FFE0DD", "cone46"]
  };

  /** @param {string} name @param {Record<string, string>} [attrs] @param {(Node | string | null)[]} [kids] */
  function el(name, attrs, kids) {
    var e = document.createElementNS(NS, name);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, /** @type {Record<string, string>} */ (attrs)[k]); });
    (kids || []).forEach(function (k) { if (k) e.appendChild(typeof k === "string" ? document.createTextNode(k) : k); });
    return e;
  }
  /** @param {string} fill */
  function mountains(fill) { return el("path", { d: "M14 62 34 32 44 44 54 28 70 62z", fill: fill }); }
  function caps() { return el("path", { d: "M34 32 29 39.5 34 37 38 40zM54 28 49.5 35 54 33 58 36z", fill: "#fff" }); }
  /** @param {string} s @param {number} size @param {number} y @param {string} fill */
  function text(s, size, y, fill) { return el("text", { x: "42", y: String(y), "text-anchor": "middle", "font-size": String(size), "font-weight": "700", fill: fill, "font-family": "Roboto, sans-serif" }, [s]); }

  /** @param {string} kind @param {string} ring */
  function scene(kind, ring) {
    var g = el("g");
    /** @param {Element} x */
    var add = function (x) { g.appendChild(x); };
    if (kind.indexOf("num:") === 0) { add(mountains(ring)); add(caps()); add(text(kind.slice(4), 20, 30, "#1b1d22")); return g; }
    switch (kind) {
      case "flag": add(mountains(ring)); add(caps()); add(el("path", { d: "M54 28V14", stroke: "#1b1d22", "stroke-width": "2" })); add(el("path", { d: "M54 14h11l-3 4 3 4H54z", fill: RED })); break;
      case "sun": add(el("circle", { cx: "60", cy: "26", r: "8", fill: YELLOW })); add(mountains(ring)); add(caps()); break;
      case "peaks": add(mountains(ring)); add(caps()); add(el("path", { d: "M42 22c-3-4-9-1-6 3l6 6 6-6c3-4-3-7-6-3z", fill: RED })); break;
      case "five": add(el("path", { d: "M12 62 20 44 26 52 33 36 40 50 47 34 54 50 61 40 72 62z", fill: ring })); break;
      case "jaw": add(el("path", { d: "M12 62 20 40 25 48 31 36 37 46 44 30 50 44 57 34 63 46 72 62z", fill: ring })); add(el("path", { d: "M20 40 18 46 22 44zM44 30 41 37 46 35z", fill: "#fff" })); break;
      case "sun3": add(el("circle", { cx: "42", cy: "36", r: "16", fill: YELLOW })); add(text("3", 20, 43, "#1b1d22")); add(el("path", { d: "M14 64 30 50 42 58 56 48 70 64z", fill: GREEN })); break;
      case "loop": add(mountains(ring)); add(caps()); add(el("path", { d: "M28 22a14 9 0 1 1 28 0", fill: "none", stroke: "#1b1d22", "stroke-width": "2.5" })); add(el("path", { d: "M56 16v7h-7", fill: "none", stroke: "#1b1d22", "stroke-width": "2.5" })); break;
      case "flake": case "flake46":
        add(mountains("#FFFFFF")); add(el("path", { d: "M14 62 34 32 44 44 54 28 70 62", fill: "none", stroke: ring, "stroke-width": "2" }));
        add(el("path", { d: "M42 12v26M30.7 18.5l22.6 13M30.7 31.5l22.6-13", stroke: ring, "stroke-width": "3", "stroke-linecap": "round" }));
        if (kind === "flake46") add(text("46", 13, 58, ring));
        break;
      case "steps": // Hiking Simulator: a trail of footprints up the mountain
        add(mountains(GREEN)); add(caps());
        [[22, 58], [28, 52], [34, 47], [40, 41], [46, 36], [52, 31]].forEach(function (p, i) {
          add(el("ellipse", { cx: String(p[0] + (i % 2 ? 2 : -2)), cy: String(p[1]), rx: "2", ry: "3", fill: "#1b1d22", transform: "rotate(30 " + p[0] + " " + p[1] + ")" }));
        });
        break;
      case "cone": case "cone46":
        add(el("path", { d: "M32 34 42 64 52 34z", fill: "#D9A35B", stroke: BROWN, "stroke-width": "1.5" }));
        add(el("circle", { cx: "42", cy: "28", r: "12", fill: "#F7EEDD" }));
        add(el("circle", { cx: "46", cy: "22", r: "3", fill: RED }));
        if (kind === "cone46") add(text("46", 11, 31, RED));
        break;
    }
    return g;
  }

  // The patch: ring, sky, scene, and (when locked) a progress arc around the outside.
  /** @param {Badge} b */
  function patch(b) {
    var look = LOOK[b.id] || [GREEN, "#CFE8D6", "peaks"], ring = look[0];
    var pct = Math.min(b.have, b.need) / b.need, r = 39, C = 2 * Math.PI * r;
    return el("svg", { viewBox: "0 0 84 84", width: "84", height: "84", class: "patch", "aria-hidden": "true" }, [
      el("circle", { cx: "42", cy: "42", r: "40", fill: ring }),
      el("circle", { cx: "42", cy: "42", r: "33", fill: look[1] }),
      el("clipPath", { id: "clip-" + b.id }, [el("circle", { cx: "42", cy: "42", r: "33" })]),
      el("g", { "clip-path": "url(#clip-" + b.id + ")" }, [scene(look[2], ring)]),
      el("circle", { cx: "42", cy: "42", r: "36.5", fill: "none", stroke: "#fff", "stroke-width": "1.2", "stroke-dasharray": "2 2.4", opacity: ".8" }),
      !b.got && pct > 0 ? el("circle", { cx: "42", cy: "42", r: String(r), fill: "none", stroke: YELLOW, "stroke-width": "3", "stroke-linecap": "round",
        "stroke-dasharray": (C * pct).toFixed(1) + " " + C.toFixed(1), transform: "rotate(-90 42 42)", class: "progress" }) : null
    ]);
  }

  /** @param {Id} personId */
  function grid(personId) {
    var box = h("div", { class: "badges mt" });
    Rules.badgeList(Data.state, personId, PEAKS.map(function (p) { return p.id; }), UNDER_4000, GROUPS).concat(personId === Data.state.me ? [Hike.badge(personId)] : []).forEach(function (b, i) {
      box.appendChild(h("div", { class: "bdg" + (b.got ? " got" : ""),
        "aria-label": b.name + ". " + b.hint + ". " + (b.got ? "Earned." : b.have + " of " + b.need + ".") },
        patch(b), h("b", null, b.name), h("span", null, b.hint),
        !b.got && b.need > 1 ? h("span", { class: "bdg-count" }, b.have + "/" + b.need) : null));
    });
    return box;
  }
  return { grid: grid };
})();
