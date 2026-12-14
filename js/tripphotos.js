// @ts-check
// TRIP PHOTOS on the trip card (owner, Dec 14 2026):
// - hero(): the photo at the top of the card. Swipe left and right through all the trip's photos; dots along the
//   bottom say how many there are and which one is showing. Tap it to see it full screen.
// - strip(): the small photos further down. Tap one to see it full screen.
// - viewer(): full screen, one photo at a time, swipe left and right. Underneath, a short note about the photo that
//   anyone on the trip can tap to write or change (Photos tab `caption` column). "Use on trip card" makes it the
//   card's photo (Trips `cover` column).
// The trip card's photo comes first everywhere; the rest keep the order they were added in.
var TripPhotos = (function () {
  "use strict";
  var h = U.h;

  /** @param {Trip} t @returns {PhotoRec[]} */
  function ordered(t) {
    var all = Photos.ofTrip(t.id), cover = all.filter(function (p) { return p.id === t.cover; })[0];
    return cover ? [cover].concat(all.filter(function (p) { return p !== cover; })) : all;
  }

  // One <img> that fills in when its picture arrives (from this phone, or from the server).
  /** @param {PhotoRec} rec @param {string} cls @param {string} alt */
  function img(rec, cls, alt) {
    var im = h("img", { class: cls, alt: alt, draggable: "false", decoding: "async" });
    Photos.url(rec).then(function (u) { im.src = u; }).catch(function () { im.alt = "Photo not loaded (no signal)"; im.classList.add("missing"); });
    return im;
  }
  /** @param {PhotoRec} rec */
  function altOf(rec) { return rec.caption || "Trip photo from " + App.person(rec.person).name; }

  // Which photo a sideways-scrolling row is showing.
  /** @param {HTMLElement} row */
  function shownIndex(row) { return Math.round(row.scrollLeft / Math.max(1, row.clientWidth)); }
  // A row of dots, one per photo; the one showing is filled.
  /** @param {number} n */
  function dots(n) {
    var box = h("div", { class: "photo-dots", "aria-hidden": "true" });
    for (var i = 0; i < n; i++) box.appendChild(h("span", { class: i ? "" : "on" }));
    return box;
  }
  /** @param {HTMLElement} box @param {number} i */
  function markDot(box, i) { Array.prototype.forEach.call(box.children, /** @param {Element} d @param {number} k */ function (d, k) { d.classList.toggle("on", k === i); }); }

  // The card's top photo. Returns null when the trip has no photos (the card then shows its tallest peak instead).
  /** @param {Trip} t @param {(i: number) => void} open @returns {{ el: HTMLElement, dots: HTMLElement | null } | null} */
  function hero(t, open) {
    var list = ordered(t);
    if (!list.length) return null;
    var row = h("div", { class: "hero-row no-swipe" }, list.map(function (rec, i) {
      return h("button", { type: "button", class: "hero-slide", "aria-label": "Photo " + (i + 1) + " of " + list.length + ". Open full screen.",
        onclick: function () { open(i); } }, img(rec, "", altOf(rec)));
    }));
    var d = list.length > 1 ? dots(list.length) : null;
    if (d) { var box = d; row.addEventListener("scroll", function () { markDot(box, shownIndex(row)); }, { passive: true }); }
    return { el: h("div", { class: "trip-hero" }, row), dots: d };
  }

  /** @param {Trip} t @param {(i: number) => void} open */
  function strip(t, open) {
    var list = ordered(t);
    if (!list.length) return null;
    return h("div", { class: "trip-photos" }, list.map(function (rec, i) {
      return h("button", { type: "button", class: "thumb", "aria-label": "Open photo " + (i + 1) + " of " + list.length, onclick: function () { open(i); } },
        img(rec, "", altOf(rec)));
    }));
  }

  // Full screen. canEdit: may write notes and pick the card photo. changed(): called on closing if something was saved.
  /** @param {Trip} t @param {number} start @param {boolean} canEdit @param {() => void} changed */
  function viewer(t, start, canEdit, changed) {
    var list = ordered(t);
    if (!list.length) return;
    var count = h("span", { class: "pv-count", "aria-live": "polite" });
    var foot = h("div", { class: "pv-foot" });
    var row = h("div", { class: "pv-row no-swipe" }, list.map(function (rec) {
      return h("div", { class: "pv-slide" }, img(rec, "", altOf(rec)));
    }));
    var dirty = false, shown = -1, coverId = t.cover && list.some(function (r) { return r.id === t.cover; }) ? t.cover : list[0].id;
    function close() { veil.remove(); document.removeEventListener("keydown", keys); if (dirty) changed(); }
    /** @param {KeyboardEvent} e */
    function keys(e) {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") row.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * row.clientWidth, behavior: "smooth" });
    }
    // The note and buttons under the photo that's showing.
    function drawFoot() {
      var i = Math.min(list.length - 1, Math.max(0, shownIndex(row)));
      if (i === shown) return;
      shown = i;
      var rec = list[i], isCover = rec.id === coverId;
      count.textContent = (i + 1) + " / " + list.length;
      U.clear(foot);
      var cap = h("p", { class: "pv-caption" + (rec.caption ? "" : " empty") }, rec.caption || (canEdit ? "Add a note about this photo" : ""));
      if (canEdit) {
        var edit = function () { editCaption(rec, cap); };
        cap.setAttribute("role", "button"); cap.setAttribute("tabindex", "0");
        cap.addEventListener("click", edit);
        cap.addEventListener("keydown", function (e) { if (e.key === "Enter") edit(); });
      }
      foot.appendChild(cap);
      foot.appendChild(h("p", { class: "pv-by" }, "Added by " + (App.person(rec.by || rec.person).trail || App.person(rec.by || rec.person).name)));
      if (canEdit) foot.appendChild(isCover ? h("p", { class: "pv-cover-on" }, "On the trip card")
        : h("button", { type: "button", class: "btn light pv-cover", onclick: function () {
          Data.send("editTrip", { id: t.id, cover: rec.id });
          coverId = rec.id; shown = -1; drawFoot(); dirty = true;
        } }, "Use on trip card"));
    }
    /** @param {PhotoRec} rec @param {HTMLElement} cap */
    function editCaption(rec, cap) {
      var box = h("textarea", { class: "pv-edit", maxlength: "500", "aria-label": "Note about this photo" }, rec.caption || "");
      var save = h("button", { type: "button", class: "btn", onclick: function () {
        var v = box.value.trim();
        Data.send("savePhotoCaption", { id: rec.id, caption: v });
        rec.caption = v; shown = -1; drawFoot(); dirty = true;
      } }, "Save");
      var cancel = h("button", { type: "button", class: "btn light", onclick: function () { shown = -1; drawFoot(); } }, "Cancel");
      cap.replaceWith(h("div", { class: "pv-editing" }, box, h("div", { class: "row" }, cancel, save)));
      box.focus();
    }
    var veil = h("div", { class: "photo-viewer", role: "dialog", "aria-modal": "true", "aria-label": "Trip photos" },
      h("div", { class: "pv-top" }, count, h("button", { type: "button", class: "pv-close", "aria-label": "Close", onclick: close }, "×")),
      row, foot);
    document.body.appendChild(veil);
    document.addEventListener("keydown", keys);
    row.addEventListener("scroll", function () { drawFoot(); }, { passive: true });
    requestAnimationFrame(function () { row.scrollLeft = start * row.clientWidth; drawFoot(); });
  }

  return { ordered: ordered, hero: hero, strip: strip, viewer: viewer, markDot: markDot };
})();
