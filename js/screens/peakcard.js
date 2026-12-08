// PEAK CARD: what opens when you tap a peak on someone's passport. The peak's photo shows as a band across the
// top of the card at full strength: the hiker's own photo if they added one, else a free stock photo, else the peak's outline.
// The photo credit sits in small print at the bottom (the Creative Commons licenses require it).
var PeakCard = (function () {
  "use strict";
  var h = U.h;

  function stock(peak) { return typeof PHOTOS !== "undefined" ? PHOTOS[peak.id] : null; }

  function credit(person, peak) {
    if (Photos.find(person.id, peak.id)) return h("p", { class: "fine" }, "Photo: " + person.name);
    var ph = stock(peak);
    if (!ph) return null;
    return h("p", { class: "fine" }, "Photo: " + ph.what + ", " + (ph.by || "unknown") + ", " + ph.license + ", ",
      h("a", { href: ph.page, target: "_blank", rel: "noopener" }, "Wikimedia Commons"));
  }

  // Add / change / remove buttons, for yourself and anyone you log for.
  function photoButtons(person, peak, reopen) {
    if (!App.canActFor(person.id)) return null;
    var mine = Photos.find(person.id, peak.id), self = person.id === Data.state.me;
    var pick = h("input", { type: "file", accept: "image/*", "aria-hidden": "true", tabindex: "-1" });
    var label = mine ? "CHANGE PHOTO" : self ? "ADD YOUR OWN PHOTO" : "ADD " + person.name.toUpperCase() + "'S PHOTO";
    var add = h("button", { type: "button", class: "btn light", onclick: function () { pick.click(); } }, label);
    function oops(e) {
      App.toast(e && e.name === "TypeError" && /fetch|network|load/i.test(e.message) ? "No signal. Try again when you have signal." : (e && e.message) || "That didn't work.");
    }
    pick.addEventListener("change", function () {
      var f = pick.files && pick.files[0];
      if (!f) return;
      add.disabled = true; add.textContent = "SENDING...";
      Photos.save(person.id, peak.id, f).then(reopen, function (e) { add.disabled = false; add.textContent = label; oops(e); });
    });
    var del = mine ? h("button", { type: "button", class: "btn light", onclick: function () {
      if (!confirm("Remove this photo? The card goes back to the regular picture.")) return;
      Photos.remove(person.id, peak.id).then(reopen, oops);
    } }, "REMOVE PHOTO") : null;
    return h("div", { class: "row photo-btns" }, pick, add, del);
  }

  function open(person, peak) {
    var st = Rules.personStats(Data.state, person.id);
    var cs = Rules.climbsOf(Data.state, person.id).filter(function (c) { return c.peak === peak.id; });
    var times = st.tally[peak.id] || 0, wt = st.winterTally[peak.id] || 0;
    var mine = Photos.find(person.id, peak.id), ph = stock(peak);
    var close = App.sheet(peak.name + ", " + peak.elev.toLocaleString() + " ft", h("div", null,
      !mine && !ph ? h("div", { class: "hero no-photo" }, PeakArt.hero(peak)) : h("div", { class: "photo-band", role: "img", "aria-label": "Photo of " + peak.name }),
      h("p", null, h("b", null, person.name + ": "), times ? "climbed " + times + (times > 1 ? " times" : " time") + (wt ? ", " + wt + " in winter" : "") : "not bagged yet"),
      cs.slice().reverse().map(function (c) { return Trips.card(c.trip); }),
      photoButtons(person, peak, function () { close(); open(person, peak); }),
      credit(person, peak)), ph || mine ? "photo-bg" : "");
    var panel = close.panel;
    // Full address: a relative url() inside a CSS variable is read relative to the stylesheet (css/), so it never loaded.
    if (ph) panel.style.setProperty("--photo", "url('" + new URL("img/peaks/" + peak.id + ".jpg", location.href).href + "')");
    if (mine) {
      Photos.url(mine).then(function (u) { panel.style.setProperty("--photo", "url('" + u + "')"); }) // u: a blob: address made on this phone
        .catch(function () { /* no signal: keep the stock picture */ });
    }
  }
  return { open: open };
})();
