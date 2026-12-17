// @ts-check
// BONUS PEAK DETAILS (owner, Dec 15 2026: "add notes and photos upload for bonus peaks").
// The sheet that opens from a bonus-list peak the hiker ticked by hand (js/screens/bonus.js): when they did it,
// their own note, and their photos of it. Peaks of the 46 don't use this: they open their peak card, which already
// has the hiker's photo and trip notes.
// - Date and note are saved with the tick on the sheet's Bonus tab (Data.send "saveBonus", works with no signal).
// - Photos go up at once, like trip photos (Photos.saveBonus; needs signal), any number per peak, on the Photos tab
//   with peak "b-<key>". Tap one to see it full screen (TripPhotos.show), where it can get a note or be removed.
// - Someone else's list: the same sheet, read-only, and only for peaks that have a date, note or photo.
var BonusDetails = (function () {
  "use strict";
  var h = U.h;

  /** The hiker's Bonus row for this peak, if any. @param {Id} personId @param {string} key @returns {BonusTick | null} */
  function tickOf(personId, key) {
    return (Data.state.bonus || []).filter(function (x) { return x.person === personId && x.peak === key; })[0] || null;
  }

  /** The small line under a row: "Aug 14, 2025 · Note · 3 photos" (only the parts there are). @param {Id} personId @param {string} key @param {boolean} on */
  function summary(personId, key, on) {
    var t = tickOf(personId, key), n = Photos.ofBonus(personId, key).length;
    return [on && t && t.date ? U.niceDate(t.date) : "", t && t.note ? "Note" : "", n ? n + (n === 1 ? " photo" : " photos") : ""].filter(Boolean).join(" · ");
  }
  /** Anything to show someone else? @param {Id} personId @param {string} key @param {boolean} on */
  function hasAny(personId, key, on) { return !!summary(personId, key, on); }

  /**
   * @param {Person} person @param {string} name the peak's name @param {string} key BonusRules.itemKey
   * @param {{ canEdit: boolean, on: boolean, changed: (on: boolean) => void }} opts changed(): after anything is saved
   */
  function open(person, name, key, opts) {
    var t = tickOf(person.id, key), canEdit = opts.canEdit;
    var photosBox = h("div", { class: "bonus-photos" });
    function drawPhotos() {
      U.clear(photosBox);
      var list = Photos.ofBonus(person.id, key);
      if (list.length) photosBox.appendChild(h("div", { class: "trip-photos" }, list.map(function (rec, i) {
        var im = h("img", { alt: rec.caption || "Photo " + (i + 1) });
        Photos.url(rec).then(function (u) { im.src = u; }).catch(function () { im.alt = "Photo not loaded (no signal)"; });
        return h("button", { type: "button", class: "thumb", "aria-label": "Open photo " + (i + 1) + " of " + list.length, onclick: function () {
          TripPhotos.show(list, i, { canEdit: canEdit, label: name + " photos", changed: function () { drawPhotos(); opts.changed(true); },
            remove: canEdit ? function (r) { return Photos.remove(r); } : undefined });
        } }, im);
      })));
      if (canEdit) photosBox.appendChild(addButton());
      else if (!list.length) photosBox.appendChild(h("p", { class: "small quiet" }, "No photos"));
    }
    function addButton() {
      var pick = h("input", { type: "file", accept: "image/*", multiple: "multiple", "aria-hidden": "true", tabindex: "-1", hidden: true });
      var btn = h("button", { type: "button", class: "btn light bonus-add-photos", onclick: function () { pick.click(); } }, "Add photos");
      pick.addEventListener("change", function () {
        if (!pick.files || !pick.files.length) return;
        btn.disabled = true; btn.textContent = U.sentCount(0, pick.files.length);
        Photos.saveBonus(person.id, key, pick.files, function (d, n) { btn.textContent = U.sentCount(d, n); }).then(function () { drawPhotos(); opts.changed(true); }, function (e) {
          drawPhotos(); opts.changed(true);
          App.toast(e && e.name === "TypeError" ? "No signal. Try again when you have signal." : (e && e.message) || "That didn't work.");
        });
      });
      return h("span", null, pick, btn);
    }
    drawPhotos();

    if (!canEdit) {
      App.sheet(name, h("div", { class: "bonus-when" },
        t && t.date && opts.on ? h("p", null, U.niceDate(t.date)) : null,
        t && t.note ? h("p", { class: "note bonus-note-read" }, t.note) : null,
        photosBox), "bonus-when-sheet");
      return;
    }

    // Date: typed any way, read like the Log's date box (Rules.parseDate). A fresh tick starts on today.
    var input = h("input", { type: "text", id: "bonus-date", autocomplete: "off", maxlength: "40",
      value: t && t.date ? U.niceDate(t.date) : U.niceDate(U.today()) });
    var read = h("p", { class: "small date-read", "aria-live": "polite" });
    function check() {
      var v = Rules.parseDate(input.value);
      read.classList.toggle("bad", v === null);
      read.textContent = v === null ? "Can't read that date. Try 9/12/2026, Aug 2012 or 2012." : v === "" ? "Saves with no date" : "Saves as " + U.niceDate(v);
      return v;
    }
    input.addEventListener("input", check);
    var note = /** @type {HTMLTextAreaElement} */ (h("textarea", { id: "bonus-note", class: "bonus-note", maxlength: "2000", rows: "3" }, t && t.note || ""));
    var close = App.sheet(name, h("div", { class: "bonus-when" },
      h("label", { for: "bonus-date" }, "When did you do it?"), input, read,
      h("label", { for: "bonus-note", class: "mt" }, "Notes"), note,
      h("p", { class: "bonus-label mt" }, "Photos"), photosBox,
      h("div", { class: "row bonus-when-btns" },
        h("button", { type: "button", class: "btn light grow", onclick: function () {
          Data.send("saveBonus", { tick: { id: U.newId(), person: person.id, peak: key, on: "" } });
          opts.changed(false); close();
        } }, "Untick"),
        h("button", { type: "button", class: "btn grow", onclick: function () {
          var v = check();
          if (v === null) return;
          Data.send("saveBonus", { tick: { id: U.newId(), person: person.id, peak: key, on: "Y", date: v || "", note: note.value.trim() } });
          opts.changed(true); close();
        } }, "Save"))), "bonus-when-sheet");
    check();
  }

  return { open: open, summary: summary, hasAny: hasAny };
})();
