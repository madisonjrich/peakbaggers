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
  function altOf(rec) { return rec.caption || (rec.trip ? "Trip photo" : "Photo") + " from " + App.person(rec.person).name; }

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
    var el = h("div", { class: "trip-hero" }, row, d);
    fitTo(el, /** @type {HTMLImageElement | null} */ (row.querySelector("img")));
    return { el: el, dots: d };
  }
  // Whole photo, never cropped (owner, Dec 16 2026): the box takes the shape of the first photo once it arrives;
  // a later photo of another shape shows whole with dark bars at its sides.
  /** @param {HTMLElement} el @param {HTMLImageElement | null} im */
  function fitTo(el, im) {
    if (!im) return;
    var pic = im;
    function fit() { if (pic.naturalWidth && pic.naturalHeight) el.style.setProperty("--ratio", pic.naturalWidth + " / " + pic.naturalHeight); }
    if (pic.complete) fit(); else pic.addEventListener("load", fit, { once: true });
  }
  // The trip's name and dates laid over the bottom of the top photo (owner, Dec 17 2026: the whole photo stays, the
  // title and date sit on it). Moves the card's own h2 and date line, so press-and-hold on them still works.
  /** @param {HTMLElement} photo @param {HTMLElement} panel @param {HTMLElement} date */
  function caption(photo, panel, date) {
    var title = panel.querySelector("h2");
    photo.appendChild(h("div", { class: "hero-cap" }, title, date));
    photo.classList.add("with-cap");
  }
  // One still photo at the top of the card (a peak's stand-in photo when the trip has none of its own).
  /** @param {string} src @param {string} alt */
  function still(src, alt) {
    var im = h("img", { src: src, alt: alt, draggable: "false", decoding: "async" });
    var el = h("div", { class: "trip-hero" }, h("div", { class: "hero-row" }, h("div", { class: "hero-slide" }, im)));
    fitTo(el, /** @type {HTMLImageElement} */ (im));
    return el;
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
    show(ordered(t), start, { canEdit: canEdit, label: "Trip photos", changed: changed, cover: t.cover || "",
      setCover: function (rec) { Data.send("editTrip", { id: t.id, cover: rec.id }); } });
  }

  // The same full-screen viewer for any list of photos (owner, Dec 15 2026: bonus-list peak photos use it too).
  // opts.setCover: shows "Use on trip card" (trips only). opts.remove: shows "Remove photo"; the viewer closes after.
  /** @typedef {{ canEdit: boolean, label: string, changed: () => void, cover?: string,
   *   setCover?: (rec: PhotoRec) => void, remove?: (rec: PhotoRec) => Promise<void> }} ViewOpts */
  /** @param {PhotoRec[]} list @param {number} start @param {ViewOpts} opts */
  function show(list, start, opts) {
    var canEdit = opts.canEdit, changed = opts.changed;
    if (!list.length) return;
    var count = h("span", { class: "pv-count", "aria-live": "polite" });
    var foot = h("div", { class: "pv-foot" });
    var row = h("div", { class: "pv-row no-swipe" }, list.map(function (rec) {
      return h("div", { class: "pv-slide" }, img(rec, "", altOf(rec)));
    }));
    var dirty = false, shown = -1, coverId = opts.cover && list.some(function (r) { return r.id === opts.cover; }) ? opts.cover : list[0].id;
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
      var setCover = opts.setCover, remove = opts.remove;
      if (canEdit && setCover) foot.appendChild(isCover ? h("p", { class: "pv-cover-on" }, "On the trip card")
        : h("button", { type: "button", class: "btn light pv-cover", onclick: function () {
          if (setCover) setCover(rec);
          coverId = rec.id; shown = -1; drawFoot(); dirty = true;
        } }, "Use on trip card"));
      if (canEdit && remove) {
        var gone = remove, rm = h("button", { type: "button", class: "btn light pv-cover", onclick: function () {
          rm.disabled = true; rm.textContent = "Removing...";
          gone(rec).then(function () { dirty = true; close(); }, function (e) {
            rm.disabled = false; rm.textContent = "Remove photo";
            App.toast(e && e.name === "TypeError" ? "No signal. Try again when you have signal." : (e && e.message) || "That didn't work.");
          });
        } }, "Remove photo");
        foot.appendChild(rm);
      }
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
    var veil = h("div", { class: "photo-viewer", role: "dialog", "aria-modal": "true", "aria-label": opts.label },
      h("div", { class: "pv-top" }, count, h("button", { type: "button", class: "pv-close", "aria-label": "Close", onclick: close }, "×")),
      row, foot);
    document.body.appendChild(veil);
    document.addEventListener("keydown", keys);
    row.addEventListener("scroll", function () { drawFoot(); }, { passive: true });
    requestAnimationFrame(function () { row.scrollLeft = start * row.clientWidth; drawFoot(); });
  }

  return { still: still, caption: caption, ordered: ordered, hero: hero, strip: strip, viewer: viewer, show: show, markDot: markDot };
})();
