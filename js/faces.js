// @ts-check
// FACES: a hiker's picture wherever the app shows who went (trip tiles, trip cards) and on their Crew tile.
// Order: their own profile picture (Photos, peak "profile"), else a DEMO placeholder (img/crew-demo/), else
// their colour with their initial. Owner's request, Dec 9 2026.
var Faces = (function () {
  "use strict";
  var h = U.h;

  /** @param {string} name */
  function initials(name) { return String(name || "?").trim().split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase(); }
  /** @param {Person} p */
  function demoPic(p) { return /^img\/crew-demo\/[a-z0-9-]+\.jpg$/.test(p.pic || "") ? p.pic : ""; }
  /** @param {Person} p */
  function colour(p) { return /^#[0-9a-fA-F]{3,6}$/.test(p.color || "") ? p.color : ""; }

  // Paint el with the person's picture (as a background) or their colour and initial.
  /** @template {HTMLElement} E @param {E} el @param {Person} p @returns {E} */
  function paint(el, p) {
    var own = typeof Photos !== "undefined" && Photos.find(p.id, "profile");
    var still = demoPic(p);
    // Someone with a picture gets a plain neutral box while it loads, never their colour and initial: those used to
    // flash on every app open before the picture arrived (owner, Dec 10 2026).
    if (still) { el.style.backgroundImage = "url(\"" + still + "\")"; el.classList.add("has-photo"); }
    else if (!own) { el.style.backgroundColor = colour(p) || ""; el.textContent = initials(p.name); }
    if (own) {
      Photos.url(own).then(function (u) {
        el.textContent = ""; el.style.backgroundImage = "url(\"" + u + "\")"; el.classList.add("has-photo");
      }).catch(function () { // no signal: fall back to their colour and initial
        if (!still) { el.style.backgroundColor = colour(p) || ""; el.textContent = initials(p.name); }
      });
    }
    return el;
  }

  // A small head for lists of who went. title: their name. If they added a head cut-out (a see-through PNG made
  // with the iPhone's own cut-out, owner's choice Dec 9 2026) it floats with no circle; otherwise a round face.
  /** @param {Person} p */
  function head(p) {
    var cut = typeof Photos !== "undefined" && Photos.find(p.id, "head");
    var el = paint(h("span", { class: "face", title: p.name, "aria-hidden": "true" }), p);
    if (cut) {
      Photos.url(cut).then(function (u) {
        el.textContent = ""; el.className = "face floating"; el.style.backgroundColor = ""; el.style.backgroundImage = "url(\"" + u + "\")";
      }).catch(function () { /* no signal: keep the round face */ });
    }
    return el;
  }

  // A row of heads, overlapping a little.
  /** @param {Person[]} people @param {string} [label] */
  function row(people, label) {
    return h("span", { class: "faces", role: "img", "aria-label": label || people.map(function (p) { return p.name; }).join(", ") },
      people.map(head));
  }
  return { paint: paint, head: head, row: row, initials: initials };
})();
