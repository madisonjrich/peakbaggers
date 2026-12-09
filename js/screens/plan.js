// PLAN A TRIP (owner, Dec 9 2026, round 19). Pick the days (one or several), who's going, and the peaks: whole hike
// groups from the suggestions, single peaks, or any mix of them (a custom grouping). Saving makes a planned trip: it
// shows in the trip list marked "Upcoming" and its card has "Start the trip log", which opens the Log filled in.
// Suggestions come back ranked for the most new peaks (miles: data/groups.js, from AllTrails), people still on their
// first 46 first. The first day decides winter (Dec 21 - Mar 21).
// #plan = a new plan; #plan/ID = change that plan.
var Plan = (function () {
  "use strict";
  var h = U.h;
  var cur = null; // the plan being made: kept while the app is open, so switching tabs doesn't lose it

  function fresh(s) { return { forId: "", id: U.newId(), start: U.today(), end: "", title: "", going: [s.me], peaks: [] }; }
  function fromTrip(t) {
    var list = function (v) { return String(v || "").split(",").filter(Boolean); };
    return { forId: t.id, id: t.id, start: t.start || U.today(), end: t.end || "", title: t.title || "", going: list(t.going), peaks: list(t.plan) };
  }
  function toggle(list, v) { var i = list.indexOf(v); if (i < 0) list.push(v); else list.splice(i, 1); }

  function view(args) {
    var s = Data.state, editId = args && args[0];
    var old = editId ? s.trips.filter(function (t) { return t.id === editId && t.deleted !== "Y"; })[0] : null;
    if (editId && !U.isPlan(old)) return gone();
    if (old && (!cur || cur.forId !== old.id)) cur = fromTrip(old);
    if (!old && (!cur || cur.forId)) cur = fresh(s);
    var p = cur, saving = false;
    var ABC = PEAKS.slice().sort(function (a, b) { return a.short < b.short ? -1 : 1; });

    var startIn = h("input", { type: "date", id: "pstart", value: p.start, max: "2100-12-31" });
    var endIn = h("input", { type: "date", id: "pend", value: p.end, min: p.start, max: "2100-12-31" });
    var nick = h("input", { type: "text", id: "pnick", maxlength: "80", autocomplete: "off", value: p.title });
    var who = h("div", { class: "chips" }), pickedBox = h("div", { class: "picked" }), peakBox = h("div", { class: "chips" }), out = h("div", { class: "mt" });
    var msg = h("p", { role: "status", class: "small save-msg" });

    function drawWho() {
      U.clear(who);
      App.hikers().forEach(function (x) {
        who.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(p.going.indexOf(x.id) >= 0), onclick: function () {
          toggle(p.going, x.id); drawWho(); drawIdeas(); } }, x.name));
      });
    }
    // The picked peaks, A to Z. Tap one to take it off.
    function drawPicked() {
      U.clear(pickedBox);
      var picked = ABC.filter(function (k) { return p.peaks.indexOf(k.id) >= 0; });
      pickedBox.classList.toggle("hidden", !picked.length);
      if (!picked.length) return;
      pickedBox.appendChild(h("p", { class: "picked-count" }, picked.length + (picked.length > 1 ? " peaks" : " peak")));
      pickedBox.appendChild(h("div", { class: "chips" }, picked.map(function (k) {
        return h("button", { type: "button", class: "chip", "aria-pressed": "true", "aria-label": "Remove " + k.short,
          onclick: function () { toggle(p.peaks, k.id); redraw(); } }, k.short);
      })));
    }
    // Single peaks, A to Z: build any grouping.
    function drawPeaks() {
      U.clear(peakBox);
      ABC.forEach(function (k) {
        peakBox.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(p.peaks.indexOf(k.id) >= 0),
          onclick: function () { toggle(p.peaks, k.id); redraw(); } }, k.short));
      });
    }
    // Suggested hike groups, ranked. "Add" puts the whole group in the plan; tap again to take it out.
    function drawIdeas() {
      U.clear(out);
      if (!p.going.length) { out.appendChild(h("p", null, "Pick who's going to see ideas.")); return; }
      var winter = Rules.isWinter(p.start) === true;
      var ranked = Rules.plan(s, p.going, p.start, GROUPS, Rules.teamMembers(s));
      if (!ranked.length) out.appendChild(h("p", { class: "card" }, "Nothing new for this group. Time for a repeat, or a Stewart's run."));
      ranked.slice(0, 12).forEach(function (r, i) {
        var all = r.group.peaks.every(function (k) { return p.peaks.indexOf(k) >= 0; });
        out.appendChild(h("div", { class: "card" },
          h("div", { class: "row between" }, h("h3", null, (i + 1) + ". " + r.group.name),
            r.group.miles ? h("span", { class: "badge-sign" }, r.group.miles + " MI") : null),
          h("p", { class: "small" }, r.group.peaks.map(function (k) { return U.peak(k).short; }).join(", ")),
          r.newFor.length ? h("p", { class: "small" }, h("b", null, "New for: "),
            r.newFor.map(function (n) { return App.person(n.id).name + " (" + n.n + ")"; }).join(", ")) : null,
          r.extra ? h("p", { class: "small" }, h("b", null, winter ? "Winter/team needs: " : "Team needs: "), String(r.extra)) : null,
          h("button", { type: "button", class: "chip mt", "aria-pressed": String(all), onclick: function () {
            r.group.peaks.forEach(function (k) { var j = p.peaks.indexOf(k); if (all && j >= 0) p.peaks.splice(j, 1); if (!all && j < 0) p.peaks.push(k); });
            redraw(); } }, all ? "Added" : "Add")));
      });
    }
    function redraw() { drawPicked(); drawPeaks(); drawIdeas(); }

    startIn.addEventListener("change", function () {
      p.start = startIn.value || U.today(); endIn.min = p.start;
      if (p.end && p.end < p.start) { p.end = ""; endIn.value = ""; }
      drawIdeas();
    });
    endIn.addEventListener("change", function () { p.end = endIn.value; });
    nick.addEventListener("input", function () { p.title = nick.value; });

    function save(e) {
      if (saving) return;
      if (!p.peaks.length) { msg.textContent = "Pick at least one peak."; return; }
      if (!p.going.length) { msg.textContent = "Pick who's going."; return; }
      if (!p.going.some(App.canActFor)) { msg.textContent = "Include yourself (or someone you log for)."; return; }
      if (p.end && p.end < p.start) { msg.textContent = "The last day is before the first day."; return; }
      saving = true; e.target.disabled = true; e.target.textContent = "Saving...";
      var id = p.id;
      Data.send("savePlan", { trip: { id: id, start: p.start, end: p.end && p.end !== p.start ? p.end : "", title: nick.value.trim(),
        status: "plan", plan: p.peaks.join(","), going: p.going.join(",") } }).then(function (r) {
        if (r && r.ok === false) { saving = false; e.target.disabled = false; e.target.textContent = "Save plan"; return; }
        cur = null;
        location.replace("#trips");
        setTimeout(function () { Trips.open(id); }, 60); // after the trip list has drawn
      });
    }
    function del() {
      if (!confirm("Delete this plan for everyone going? It can be restored from the sheet.")) return;
      Data.send("deleteTrip", { id: old.id }); cur = null; location.replace("#trips");
    }

    drawWho(); redraw();
    var body = h("main", { class: "screen log plan" },
      h("div", { class: "row date-pair" },
        h("div", { class: "grow" }, h("label", { for: "pstart" }, "First day"), startIn),
        h("div", { class: "grow" }, h("label", { for: "pend" }, "Last day (if more than one)"), endIn)),
      h("h2", { class: "caps" }, "Who's going"), who,
      h("h2", { class: "caps" }, "Peaks"), pickedBox,
      h("h3", { class: "sub" }, "Ideas"), out,
      h("h3", { class: "sub" }, "One peak"), peakBox,
      h("label", { for: "pnick" }, "Trip nickname"), nick,
      old ? h("button", { class: "btn red wide mt", onclick: del }, "Delete plan") : null,
      h("p", { class: "fine" }, "Ideas order: most people getting a new peak, then most new peaks, then winter and team needs, then shorter outings. " +
        "On a winter date (Dec 21 to Mar 21) winter needs count. A peak someone saved for their 46th is left out. Miles: round trip, from AllTrails."),
      h("div", { class: "save-bar" }, msg, h("button", { class: "btn wide", onclick: save }, "Save plan")));
    function clearMsg() { msg.textContent = ""; }
    body.addEventListener("click", function (e) { if (!e.target.closest(".save-bar")) clearMsg(); });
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
