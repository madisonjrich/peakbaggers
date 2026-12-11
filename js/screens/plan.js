// @ts-check
// PLAN A TRIP (owner, Dec 9-10 2026). Numbered steps: 1 when (one or several days), 2 who's going, 3 peaks,
// 4 nickname, 5 the trip's Google Doc. Step 3 starts with the numbered trip suggestion criteria, then the
// suggestions (best hike groups for who's going), then every hike group, then single peaks. Tap a row to pick it.
// Each row shows the heads of the people going who still need it. Saving makes a planned trip ("Upcoming" in the
// trip list) with its own page: links, then "Start the trip log", which opens the Log filled in.
// #plan = a new plan; #plan/ID = change that plan.
var Plan = (function () {
  "use strict";
  var h = U.h;
  /** The plan being typed. forId = the saved plan it edits ("" for a new one); allPeaks = the "show groups everyone has done" button.
   * @typedef {{ forId: Id, id: Id, start: DateText, end: DateText, title: string, doc: string, going: Id[], peaks: string[], allPeaks: boolean }} Draft */
  /** @type {Draft | null} */ var cur = null; // the plan being made: kept while the app is open, so switching tabs doesn't lose it

  /** @param {AppState} s @returns {Draft} */
  function fresh(s) { return { forId: "", id: U.newId(), start: U.today(), end: "", title: "", doc: "", going: [s.me], peaks: [], allPeaks: false }; }
  /** @param {PlannedTrip} t @returns {Draft} */
  function fromTrip(t) {
    /** @param {string | undefined} v */
    var list = function (v) { return String(v || "").split(",").filter(Boolean); };
    return { forId: t.id, id: t.id, start: t.start || U.today(), end: t.end || "", title: t.title || "", doc: t.doc || "",
      going: list(t.going), peaks: list(t.plan), allPeaks: false };
  }
  /** @param {string[]} list @param {string} v */
  function toggle(list, v) { var i = list.indexOf(v); if (i < 0) list.push(v); else list.splice(i, 1); }

  /** @param {string[]} args @returns {View} */
  function view(args) {
    var s = Data.state, editId = args && args[0];
    var found = editId ? s.trips.filter(function (t) { return t.id === editId && t.deleted !== "Y"; })[0] : null;
    if (editId && !(found && U.isPlan(found))) return gone();
    var old = found && U.isPlan(found) ? found : null;
    if (old && (!cur || cur.forId !== old.id)) cur = fromTrip(old);
    if (!old && (!cur || cur.forId)) cur = fresh(s);
    var p = /** @type {Draft} */ (cur), saving = false;
    var ABC = PEAKS.slice().sort(function (a, b) { return a.short < b.short ? -1 : 1; });

    var startIn = h("input", { type: "date", id: "pstart", value: p.start, max: "2100-12-31" });
    var endIn = h("input", { type: "date", id: "pend", value: p.end, min: p.start, max: "2100-12-31" });
    var nick = h("input", { type: "text", id: "pnick", maxlength: "80", autocomplete: "off", value: p.title });
    var doc = h("input", { type: "url", id: "pdoc", maxlength: "500", autocomplete: "off", value: p.doc, placeholder: "https://docs.google.com/..." });
    var who = h("div", { class: "chips" }), pickedLine = h("p", { class: "picked-line", "aria-live": "polite" }), peaksBox = h("div");
    var msg = h("p", { role: "status", class: "small save-msg" });

    // Who still needs a peak: anyone going who hasn't bagged it, or on a winter date hasn't bagged it in winter.
    /** @param {string[]} peakIds */
    function needers(peakIds) {
      var winter = Rules.isWinter(p.start) === true;
      return p.going.filter(function (id) {
        var st = Rules.personStats(s, id);
        return peakIds.some(function (k) { return !st.done[k] || (winter && !st.winter[k]); });
      }).map(App.person);
    }
    // One tappable row: name (and peaks) on the left, heads of who still needs it on the right.
    /** @param {string} label @param {string} sub @param {string[]} peakIds */
    function pickRow(label, sub, peakIds) {
      var n = peakIds.filter(function (k) { return p.peaks.indexOf(k) >= 0; }).length, all = n === peakIds.length;
      var need = needers(peakIds);
      return h("button", { type: "button", class: "pick-row", "aria-pressed": all ? "true" : n ? "mixed" : "false",
        "aria-label": label + (sub ? ", " + sub : "") + (need.length ? ". Still needed by " + need.map(function (x) { return x.name; }).join(", ") : ". Nobody going needs it"),
        onclick: function () {
          peakIds.forEach(function (k) { var i = p.peaks.indexOf(k); if (all && i >= 0) p.peaks.splice(i, 1); if (!all && i < 0) p.peaks.push(k); });
          drawPeaks(); } },
        h("span", { class: "pick-text" }, h("span", { class: "pick-name" }, label), sub ? h("span", { class: "pick-sub" }, sub) : null),
        need.length ? Faces.row(need) : h("span", { class: "pick-none" }, "Done"));
    }

    function drawWho() {
      U.clear(who);
      App.hikers().forEach(function (x) {
        who.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(p.going.indexOf(x.id) >= 0), onclick: function () {
          toggle(p.going, x.id); drawWho(); drawPeaks(); } }, x.name));
      });
    }
    // What's picked sits in the bar with Save, always on screen, so picking the first peak doesn't push the list down
    // (owner, Dec 10 2026). Tap a peak again in the list to drop it.
    function drawPicked() {
      var picked = ABC.filter(function (k) { return p.peaks.indexOf(k.id) >= 0; });
      pickedLine.textContent = !picked.length ? "No peaks picked yet" :
        picked.length + (picked.length > 1 ? " peaks picked: " : " peak picked: ") + picked.map(function (k) { return k.short; }).join(", ");
    }
    function drawPeaks() {
      drawPicked();
      U.clear(peaksBox);
      // One numbered list of every hike group that gives someone going something new (owner, Dec 10 2026: no
      // cut-off). Groups holding a peak someone going is saving for their 46th come next, with who and which peak.
      // Groups with nothing new for anyone going sit behind a "show" button. The groups cover all 46 peaks.
      var ranked = p.going.length ? Rules.plan(s, p.going, p.start, PLAN_GROUPS, Rules.teamMembers(s)).map(function (r) { return r.group; }) : [];
      /** @type {{ g: Group, why: string }[]} */ var held = [];
      /** @type {Group[]} */ var rest = [];
      PLAN_GROUPS.forEach(function (g) {
        if (ranked.indexOf(g) >= 0) return;
        var why = p.going.map(function (id) {
          var who = App.person(id), st = Rules.personStats(s, id);
          return who && who.finish && g.peaks.indexOf(who.finish) >= 0 && !st.done[who.finish] ? (who.trail || who.name) + " is saving " + U.peak(who.finish).short + " for their 46th" : "";
        }).filter(Boolean);
        if (why.length && p.going.length) held.push({ g: g, why: why.join(". ") }); else rest.push(g);
      });
      peaksBox.appendChild(h("h3", { class: "sub" }, "Suggestions"));
      if (!p.going.length) peaksBox.appendChild(h("p", { class: "small" }, "Pick who's going to see suggestions."));
      else if (!ranked.length) peaksBox.appendChild(h("p", { class: "small" }, "Nothing new for this group. Time for a repeat, or a Stewart's run."));
      if (ranked.length) peaksBox.appendChild(h("ol", { class: "sugg-list" }, ranked.map(function (g) { return groupBlock(g); })));
      if (held.length) {
        peaksBox.appendChild(h("h3", { class: "sub" }, "Saved for a 46th"));
        peaksBox.appendChild(h("ul", { class: "sugg-list other" }, held.map(function (x) { return groupBlock(x.g, x.why); })));
      }
      if (rest.length) {
        peaksBox.appendChild(h("button", { type: "button", class: "chip mt", "aria-expanded": String(p.allPeaks), onclick: function () { p.allPeaks = !p.allPeaks; drawPeaks(); } },
          p.allPeaks ? "Hide groups everyone going has done" : "Show groups everyone going has done (" + rest.length + ")"));
        if (p.allPeaks) peaksBox.appendChild(h("ul", { class: "sugg-list other" }, rest.map(function (g) { return groupBlock(g); })));
      }
    }
    // A group's name (tap it to pick or drop all its peaks) with one button per peak under it. Every group,
    // one-peak groups too, gets its name as a title so a lone peak never looks like part of the group above.
    // "8.4 mi round trip · 2,725 ft climb · Adirondack Loj": what the guides say about a group (data/plangroups.js).
    /** @param {Group} g */
    function about(g) {
      return [g.miles ? g.miles + " mi round trip" : "", g.gain ? g.gain.toLocaleString("en-US") + " ft climb" : "", g.trailhead || ""].filter(Boolean).join(" · ");
    }
    /** @param {Group} g @param {string} [why] */
    function groupBlock(g, why) {
      var n = g.peaks.filter(function (k) { return p.peaks.indexOf(k) >= 0; }).length, all = n === g.peaks.length;
      var head = h("button", { type: "button", class: "group-name", "aria-pressed": all ? "true" : n ? "mixed" : "false",
        onclick: function () {
          g.peaks.forEach(function (k) { var i = p.peaks.indexOf(k); if (all && i >= 0) p.peaks.splice(i, 1); if (!all && i < 0) p.peaks.push(k); });
          drawPeaks(); } }, g.name, about(g) ? h("span", { class: "pick-sub group-about" }, about(g)) : null);
      return h("li", { class: "sugg" }, head, why ? h("p", { class: "small held-why" }, why) : null, g.peaks.map(function (k) {
        return pickRow(U.peak(k).short, "", [k]); }));
    }

    startIn.addEventListener("change", function () {
      p.start = startIn.value || U.today(); endIn.min = p.start;
      if (p.end && p.end < p.start) { p.end = ""; endIn.value = ""; }
      drawPeaks();
    });
    endIn.addEventListener("change", function () { p.end = endIn.value; });
    nick.addEventListener("input", function () { p.title = nick.value; });
    doc.addEventListener("input", function () { p.doc = doc.value; });

    /** @param {MouseEvent} e */
    function save(e) {
      if (saving) return;
      var btn = /** @type {HTMLButtonElement} */ (e.currentTarget);
      if (!p.going.length) { msg.textContent = "Pick who's going."; return; }
      if (!p.going.some(App.canActFor)) { msg.textContent = "Include yourself (or someone you log for)."; return; }
      if (!p.peaks.length) { msg.textContent = "Pick at least one peak."; return; }
      if (p.end && p.end < p.start) { msg.textContent = "The last day is before the first day."; return; }
      var link = doc.value.trim();
      if (link && !/^https:\/\/[^\s"'<>]+$/.test(link)) { msg.textContent = "The trip doc link must start with https://"; return; }
      saving = true; btn.disabled = true; btn.textContent = "Saving...";
      var id = p.id;
      Data.send("savePlan", { trip: { id: id, start: p.start, end: p.end && p.end !== p.start ? p.end : "", title: nick.value.trim(), doc: link,
        plan: p.peaks.join(","), going: p.going.join(",") } }).then(function (r) {
        if (r && r.ok === false) { saving = false; btn.disabled = false; btn.textContent = "Save plan"; return; }
        cur = null;
        location.replace("#planned/" + id); // the plan's own page
        if (!link) Data.refresh().then(App.route, function () {}); // pick up the trip doc the server just made
      });
    }
    function del() {
      if (!old || !confirm("Delete this plan for everyone going? It can be restored from the sheet.")) return;
      Data.send("deleteTrip", { id: old.id }); cur = null; location.replace("#trips");
    }

    drawWho(); drawPeaks();
    /** @param {number} n @param {string} title */
    function step(n, title) { return h("h2", { class: "plan-step" }, h("span", { class: "step-no" }, String(n)), title); }
    var body = h("main", { class: "screen log plan" },
      step(1, "When"),
      h("div", { class: "row date-pair" },
        h("div", { class: "grow" }, h("label", { for: "pstart" }, "First day"), startIn),
        h("div", { class: "grow" }, h("label", { for: "pend" }, "Last day (if more than one)"), endIn)),
      step(2, "Who's going"), who,
      step(3, "Peaks"),
      h("h3", { class: "sub" }, "Trip suggestion criteria"),
      h("p", { class: "small criteria-note" }, "A peak that someone going has picked to save for their last (46th) hike is left out of the suggestions. Groups with that peak are listed separately, under \"Saved for a 46th\"."),
      h("p", { class: "small criteria-note" }, "Suggested hike groups are listed in this order:"),
      h("ol", { class: "criteria" },
        h("li", null, "Groups that give a new peak to the most people going (counting people still working on their first 46)"),
        h("li", null, "Then, the most new peaks for those people"),
        h("li", null, "Then, peaks still needed for a winter 46 by anyone going who has finished (only for trips Dec 21 to Mar 21), or for a shared couple goal"),
        h("li", null, "If still tied, the shorter round trip first (fewer peaks when a group has no miles)")),
      h("p", { class: "small criteria-note" }, "Heads show who's going and still needs that peak. Miles, climb (total elevation gain) and trailheads are for the crew's picked route for each group (AllTrails)."),
      peaksBox,
      step(4, "Trip nickname"), h("label", { for: "pnick", class: "sr-only" }, "Trip nickname"), nick,
      step(5, "Trip plan"), h("label", { for: "pdoc" }, "Link to this trip's Google Doc (packing, meals, rides)"), doc,
      h("p", { class: "small criteria-note" }, "Left empty, a copy of the trip doc template is made and shared with who's going."),
      old ? h("button", { class: "btn red wide mt", onclick: del }, "Delete plan") : null,
      h("div", { class: "save-bar" }, pickedLine, msg, h("button", { class: "btn wide", onclick: save }, "Save plan")));
    function clearMsg() { msg.textContent = ""; }
    body.addEventListener("click", function (e) { if (!/** @type {Element} */ (e.target).closest(".save-bar")) clearMsg(); });
    body.addEventListener("input", clearMsg);
    return { top: App.top(old ? "Edit plan" : "Plan a trip", "", true), body: body };
  }

  function gone() {
    return { top: App.top("Plan not found", "", true), body: h("main", { class: "screen" },
      h("p", null, "That plan isn't here. It may have been deleted or already logged."),
      h("a", { class: "btn wide mt", href: "#plan" }, "Plan a new trip")) };
  }
  return { view: view };
})();
