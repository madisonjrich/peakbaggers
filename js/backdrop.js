// BACKDROP: real peak photos behind the screens and on the crew cards (used by the "Glass" skin; other skins ignore it).
// - Each screen names the peak whose photo goes behind it (a hiker's page: their newest climb with a photo).
//   Screens that aren't about one peak get the "photo of the day", which changes once a day.
// - Stock photos come from data/photos.js and must be credited (Creative Commons), so every screen that shows one
//   gets a credit line in small print at the bottom. A hiker's own photo of that peak is used when they added one.
var Backdrop = (function () {
  "use strict";
  var h = U.h;

  function stock(peakId) { return typeof PHOTOS !== "undefined" && PHOTOS[peakId] ? PHOTOS[peakId] : null; }
  function address(peakId) { return new URL("img/peaks/" + peakId + ".jpg", document.baseURI).href; } // full address (see peakcard.js)
  function cssUrl(u) { return "url('" + u + "')"; }

  // The newest climb (by date) whose peak has a photo, for one person or several. Returns a peak id or "".
  function latest(personIds) {
    var cs = Rules.live(Data.state.climbs).filter(function (c) {
      return personIds.indexOf(c.person) >= 0 && (stock(c.peak) || Photos.find(c.person, c.peak));
    }).sort(function (a, b) { return (b.date || "") < (a.date || "") ? -1 : (b.date || "") > (a.date || "") ? 1 : 0; });
    return cs.length ? { peak: cs[0].peak, person: cs[0].person } : null;
  }

  // Same photo all day, a different one tomorrow.
  function ofTheDay() {
    var ids = PEAKS.map(function (p) { return p.id; }).filter(stock);
    var day = Math.floor(Date.now() / 864e5);
    return ids.length ? ids[day % ids.length] : "";
  }

  // Put a photo on an element (as the CSS variable `prop`). Uses the person's own photo if they have one.
  function paint(el, prop, pick) {
    if (!pick || !pick.peak) { el.style.removeProperty(prop); return; }
    if (stock(pick.peak)) el.style.setProperty(prop, cssUrl(address(pick.peak)));
    var own = pick.person ? Photos.find(pick.person, pick.peak) : null;
    if (own) Photos.url(own).then(function (u) { el.style.setProperty(prop, cssUrl(u)); }).catch(function () { /* keep the stock one */ });
  }

  // Small-print credit for the photos shown on a screen (picks: [{peak, person}]). Hidden unless the Glass skin is on.
  function credit(picks) {
    var seen = {}, parts = [];
    picks.forEach(function (k) {
      if (!k || !k.peak || seen[k.peak + (k.person || "")]) return;
      seen[k.peak + (k.person || "")] = true;
      if (k.person && Photos.find(k.person, k.peak)) { parts.push([U.peak(k.peak).short + ": " + App.person(k.person).name]); return; }
      var ph = stock(k.peak);
      if (ph) parts.push([ph.what + ", " + (ph.by || "unknown") + ", " + ph.license + ", ", h("a", { href: ph.page, target: "_blank", rel: "noopener" }, "Wikimedia Commons")]);
    });
    if (!parts.length) return null;
    var p = h("p", { class: "fine photo-credit" }, parts.length > 1 ? "Photos: " : "Photo: ");
    parts.forEach(function (bits, i) { if (i) p.appendChild(document.createTextNode("; ")); bits.forEach(function (b) { p.appendChild(typeof b === "string" ? document.createTextNode(b) : b); }); });
    return p;
  }

  return { latest: latest, ofTheDay: ofTheDay, paint: paint, credit: credit, stock: stock };
})();
