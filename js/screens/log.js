// LOG: add or edit a trip. Pick the date, the peaks (tap a hike group to pick them all), and who went.
// If not everyone did every peak, untick them in the "who did which" grid.
var Log = (function () {
  "use strict";
  var h = U.h;

  function view(args) {
    var s = Data.state, editId = args[0], old = editId && s.trips.filter(function (t) { return t.id === editId; })[0];
    if (editId && (!old || old.deleted === "Y")) return gone();
    var oldClimbs = old ? Rules.live(s.climbs).filter(function (c) { return c.trip === editId; }) : [];
    // Only people on a trip (or logging for someone on it) can change it. Others can join it.
    var canEdit = !old || oldClimbs.some(function (c) { return App.canActFor(c.person); });
    var tripId = old ? old.id : U.newId(), newIds = {}; // made once, so a double tap can't make two trips
    var saving = false;
    var sel = { peaks: [], people: [], skip: {} };
    if (old) {
      oldClimbs.forEach(function (c) { if (sel.peaks.indexOf(c.peak) < 0) sel.peaks.push(c.peak); if (sel.people.indexOf(c.person) < 0) sel.people.push(c.person); });
      sel.people.forEach(function (p) { sel.peaks.forEach(function (k) {
        if (!oldClimbs.some(function (c) { return c.person === p && c.peak === k; })) sel.skip[p + "|" + k] = true; }); });
    } else sel.people.push(s.me);
    var myOldNote = old && Rules.live(s.notes).filter(function (n) { return n.trip === editId && n.person === s.me; })[0];

    var fuzzy = old && Rules.precisionOf(old.start) !== "day";
    var dateIn = h("input", { type: "date", id: "date", value: old ? (fuzzy ? "" : old.start) : U.today(), max: "2100-12-31" });
    var fuzzyIn = h("input", { type: "text", id: "fuzzy", placeholder: "2012-08, 2012, or blank if unknown", value: fuzzy ? old.start : "", inputmode: "numeric" });
    var fuzzyBox = h("div", { class: fuzzy ? "" : "hidden" }, h("label", { for: "fuzzy" }, "Month or year (YYYY-MM or YYYY)"), fuzzyIn);
    var title = h("input", { type: "text", id: "title", maxlength: "120", value: old ? old.title || "" : "", placeholder: "Optional, e.g. Feldspar trip" });
    var stayed = h("input", { type: "text", id: "stayed", maxlength: "120", value: old ? old.stayed || "" : "" });
    var note = h("textarea", { id: "note", maxlength: "5000" }, myOldNote ? myOldNote.text : "");
    var star = h("input", { type: "checkbox", id: "star", checked: old && old.key === "Y" });
    var starLabel = h("input", { type: "text", id: "starLabel", maxlength: "200", value: old ? old.keyLabel || "" : "", placeholder: "What made it special" });
    var search = h("input", { type: "search", id: "search", placeholder: "Search peaks" });
    var peakBox = h("div", { class: "chips" }), peopleBox = h("div", { class: "chips" }), grid = h("div", { class: "mt" });
    var msg = h("p", { role: "status", class: "small" });

    function toggle(list, v) { var i = list.indexOf(v); if (i < 0) list.push(v); else list.splice(i, 1); }
    function drawPeaks() {
      var q = search.value.trim().toLowerCase();
      U.clear(peakBox);
      PEAKS.filter(function (p) { return !q || p.name.toLowerCase().indexOf(q) >= 0 || sel.peaks.indexOf(p.id) >= 0; })
        .forEach(function (p) {
          peakBox.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(sel.peaks.indexOf(p.id) >= 0),
            onclick: function () { toggle(sel.peaks, p.id); drawPeaks(); drawGrid(); } }, p.short));
        });
    }
    function drawPeople() {
      U.clear(peopleBox);
      App.hikers().forEach(function (p) {
        peopleBox.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(sel.people.indexOf(p.id) >= 0),
          onclick: function () { toggle(sel.people, p.id); drawPeople(); drawGrid(); } }, p.name));
      });
    }
    function drawGrid() {
      U.clear(grid);
      if (sel.peaks.length < 2 || sel.people.length < 2) return;
      grid.appendChild(h("p", { class: "small" }, "Who did which? Untick anyone who skipped a peak."));
      grid.appendChild(h("div", { class: "scroll-x" }, h("table", { class: "small", style: "border-collapse:collapse;width:100%" },
        h("tr", null, h("th"), sel.peaks.map(function (k) { return h("th", { style: "font-weight:700;padding:2px" }, U.peak(k).short); })),
        sel.people.map(function (p) {
          return h("tr", null, h("td", null, App.person(p).name), sel.peaks.map(function (k) {
            var key = p + "|" + k;
            return h("td", { class: "center" }, h("input", { type: "checkbox", style: "width:26px;height:26px", checked: !sel.skip[key],
              "aria-label": App.person(p).name + " did " + U.peak(k).short,
              onchange: function (e) { if (e.target.checked) delete sel.skip[key]; else sel.skip[key] = true; } }));
          }));
        }))));
    }

    function save(e) {
      if (saving) return;
      var date = fuzzyBox.classList.contains("hidden") ? dateIn.value : fuzzyIn.value.trim();
      if (date && Rules.precisionOf(date) === "unknown") { msg.textContent = "Date must look like 2026-09-12, 2026-08 or 2026."; return; }
      if (!sel.peaks.length) { msg.textContent = "Pick at least one peak."; return; }
      if (!sel.people.length) { msg.textContent = "Pick who went."; return; }
      if (!sel.people.some(App.canActFor) && !old) { msg.textContent = "Include yourself (or someone you log for)."; return; }
      var climbs = [];
      sel.people.forEach(function (p) { sel.peaks.forEach(function (k) {
        if (sel.skip[p + "|" + k]) return;
        var prev = oldClimbs.filter(function (c) { return c.person === p && c.peak === k; })[0];
        var keepDate = prev && old && old.start === date ? prev.date : date; // keeps day-2 dates on multi-day trips
        var id = prev ? prev.id : (newIds[p + "|" + k] = newIds[p + "|" + k] || U.newId());
        climbs.push({ id: id, person: p, peak: k, date: keepDate });
      }); });
      if (!climbs.length) { msg.textContent = "Every box is unticked."; return; }
      var payload = { trip: { id: tripId, start: date, end: old ? old.end || "" : "", title: title.value.trim(), stayed: stayed.value.trim(),
        key: star.checked ? "Y" : "", keyLabel: star.checked ? starLabel.value.trim() : "" }, climbs: climbs,
        known: oldClimbs.map(function (c) { return c.id; }) };
      if (note.value.trim() || myOldNote) payload.note = { id: myOldNote ? myOldNote.id : U.newId(), person: s.me, text: note.value.trim() };
      saving = true; e.target.disabled = true;
      Data.send("saveTrip", payload).then(function (r) {
        if (r && r.ok === false) return; // App shows what went wrong (or offers to join a duplicate)
        // replace (not a new step) so BACK from the passport doesn't land on this form again
        var who = sel.people.indexOf(s.me) >= 0 ? s.me : (sel.people.filter(App.canActFor)[0] || sel.people[0]);
        location.replace("#person/" + who);
        setTimeout(function () { // after the passport screen has drawn
          App.sheet("Saved", h("div", null, h("p", null, Data.pending().length ? "Saved on this phone. It sends when you have signal." : "Trip saved."),
            h("a", { class: "btn wide mt", style: "display:block;text-align:center;line-height:28px", href: "#scoops" }, "STEWART'S ON THE WAY HOME? RATE IT")));
        }, 60);
      });
    }
    // Not on this trip: add me (all its peaks) without changing anything else.
    function joinIt(e) {
      if (saving) return; saving = true; e.target.disabled = true;
      var peaks = sel.peaks.slice();
      Data.send("joinTrip", { trip: old.id, climbs: peaks.map(function (k) { return { id: U.newId(), person: s.me, peak: k, date: old.start }; }),
        note: note.value.trim() ? { id: U.newId(), person: s.me, text: note.value.trim() } : null });
      location.replace("#person/" + s.me);
    }
    function del() {
      if (!confirm("Delete this trip for everyone on it? It can be restored from the sheet.")) return;
      Data.send("deleteTrip", { id: old.id }); location.hash = "#crew";
    }

    drawPeaks(); drawPeople(); drawGrid();
    search.addEventListener("input", drawPeaks);
    var body = h("main", { class: "screen" },
      h("label", { for: "date" }, "Date"), dateIn,
      h("button", { type: "button", class: "chip mt", onclick: function () { fuzzyBox.classList.toggle("hidden"); } }, "I only know the month or year"),
      fuzzyBox,
      h("h2", null, "PEAKS"),
      h("div", { class: "chips" }, GROUPS.map(function (g) {
        return h("button", { type: "button", class: "chip", onclick: function () {
          var all = g.peaks.every(function (k) { return sel.peaks.indexOf(k) >= 0; });
          g.peaks.forEach(function (k) { var i = sel.peaks.indexOf(k); if (all && i >= 0) sel.peaks.splice(i, 1); if (!all && i < 0) sel.peaks.push(k); });
          drawPeaks(); drawGrid(); } }, g.name);
      })),
      h("div", { class: "mt" }, search), h("div", { class: "mt" }, peakBox),
      h("h2", null, "WHO WENT"), peopleBox, grid,
      h("label", { for: "title" }, "Trip name"), title,
      h("label", { for: "stayed" }, "Stayed at"), stayed,
      h("label", { for: "note" }, "Your note"), note,
      h("label", { class: "row", for: "star" }, star, " Key event (shows on the map and Badges)"), starLabel,
      msg,
      canEdit ? h("button", { class: "btn wide mt", onclick: save }, old ? "SAVE CHANGES" : "SAVE TRIP")
        : h("div", { class: "note mt" }, "Only people on this trip can change it. Were you there too?",
          h("button", { class: "btn wide mt", onclick: joinIt }, "I WAS THERE: ADD ME")),
      old && canEdit ? h("button", { class: "btn red wide mt", onclick: del }, "DELETE TRIP") : null);
    return { top: App.top(old ? "EDIT TRIP" : "LOG A HIKE", old ? U.niceDate(old.start) : "WHAT DID YOU BAG?", !!old), body: body };
  }
  function gone() {
    return { top: App.top("TRIP NOT FOUND", "", true), body: h("main", { class: "screen" },
      h("p", null, "That trip isn't here. It may have been deleted, or this phone hasn't caught up yet."),
      h("a", { class: "btn wide mt", style: "display:block;text-align:center", href: "#log" }, "LOG A NEW HIKE")) };
  }
  return { view: view };
})();
