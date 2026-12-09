// FACES: a hiker's picture wherever the app shows who went (trip tiles, trip cards) and on their Crew tile.
// Order: their own profile picture (Photos, peak "profile"), else a DEMO placeholder (img/crew-demo/), else
// their colour with their initial. Owner's request, Dec 9 2026.
var Faces = (function () {
  "use strict";
  var h = U.h;

  function initials(name) { return String(name || "?").trim().split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase(); }
  function demoPic(p) { return /^img\/crew-demo\/[a-z0-9-]+\.jpg$/.test(p.pic || "") ? p.pic : ""; }
  function colour(p) { return /^#[0-9a-fA-F]{3,6}$/.test(p.color || "") ? p.color : ""; }

  // Paint el with the person's picture (as a background) or their colour and initial.
  function paint(el, p) {
    var own = typeof Photos !== "undefined" && Photos.find(p.id, "profile");
    var still = demoPic(p);
    el.style.backgroundColor = colour(p) || "";
    if (still) { el.style.backgroundImage = "url(\"" + still + "\")"; el.classList.add("has-photo"); }
    else el.textContent = initials(p.name);
    if (own) {
      Photos.url(own).then(function (u) {
        el.textContent = ""; el.style.backgroundImage = "url(\"" + u + "\")"; el.classList.add("has-photo");
      }).catch(function () { /* no signal: keep the placeholder */ });
    }
    return el;
  }

  // A small round head for lists of who went. title: their name, for anyone who long-presses or hovers.
  function head(p) { return paint(h("span", { class: "face", title: p.name, "aria-hidden": "true" }), p); }

  // A row of heads, overlapping a little.
  function row(people, label) {
    return h("span", { class: "faces", role: "img", "aria-label": label || people.map(function (p) { return p.name; }).join(", ") },
      people.map(head));
  }
  return { paint: paint, head: head, row: row, initials: initials };
})();
