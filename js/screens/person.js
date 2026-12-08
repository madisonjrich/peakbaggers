// PERSON: one hiker's page, with four tabs: PEAKS (the 46 as stamps, board tiles or patches, with times climbed;
// tap one for its card), STATS, BADGES and PAST TRIPS. Also their trail name and the phone's sign-out button.
var Person = (function () {
  "use strict";
  var h = U.h;

  var VIEW_KEY = "pb.passportView", VIEWS = [["stamps", "STAMPS"], ["board", "BOARD"], ["patches", "PATCHES"]];
  function currentView() {
    var v = ""; try { v = localStorage.getItem(VIEW_KEY) || ""; } catch (e) { /* private mode */ }
    return VIEWS.some(function (x) { return x[0] === v; }) ? v : "stamps";
  }

  // The 46 peaks, drawn one of three ways. Each is a button that opens the peak card.
  function peakGrid(p, s, kind) {
    var cls = { stamps: "stamps", board: "board", patches: "patches" }[kind];
    return h("div", { class: cls + " mt" }, PEAKS.map(function (pk, i) {
      var c = s.first[pk.id], info = { bagged: !!c, winter: !!s.winter[pk.id], times: s.tally[pk.id] || 0, winterTimes: s.winterTally[pk.id] || 0 };
      var label = pk.name + (c ? ", climbed " + info.times + (info.times > 1 ? " times" : " time") + ", first " + U.niceDate(c.date) : ", not yet");
      var open = function () { PeakCard.open(p, pk); };
      if (kind === "board") return h("button", { type: "button", class: "tile" + (c ? " on" : "") + (info.winter ? " w" : ""), "aria-label": label, onclick: open }, PeakArt.tile(pk, info));
      if (kind === "patches") return h("button", { type: "button", class: "patch" + (c ? " on" : ""), "aria-label": label, onclick: open }, PeakArt.patch(pk, info, i));
      var yr = c && c.date ? c.date.slice(0, 4) : "";
      return h("button", { type: "button", class: "stamp" + (c ? " on c" + (i % 3) + (info.winter ? " w" : "") : ""),
        style: c ? "transform:rotate(" + (((i * 37) % 13) - 6) + "deg)" : null, "aria-label": label, onclick: open },
        pk.short, yr ? h("br") : null, yr, info.times > 1 ? h("span", { class: "stally" }, "×" + info.times) : null);
    }));
  }

  function editProfile(p) {
    var trail = h("input", { type: "text", id: "trail", maxlength: "40", value: p.trail || "" });
    var finish = h("select", { id: "finish" }, h("option", { value: "" }, "No peak saved for last"),
      PEAKS.slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; }).map(function (pk) {
        return h("option", { value: pk.id, selected: p.finish === pk.id }, pk.name);
      }));
    var close = App.sheet("Edit " + p.name, h("div", null,
      h("label", { for: "trail" }, "Trail name"), trail,
      h("label", { for: "finish" }, "Peak saved for your 46th (the planner skips it)"), finish,
      h("button", { class: "btn wide mt", onclick: function () {
        Data.send("saveProfile", { person: p.id, trail: trail.value.trim(), finish: finish.value });
        close(); App.route();
      } }, "SAVE")));
  }

  // Sign this phone out. Warns first if some changes haven't reached the sheet yet.
  function signOut() {
    var n = Data.pending().length;
    var warn = n ? n + " change" + (n > 1 ? "s haven't" : " hasn't") + " reached the sheet yet and will be lost. Sign out anyway?" : "Sign out of Peak Baggers on this phone?";
    if (!confirm(warn)) return;
    Data.signOut(); location.replace("#crew"); App.route();
  }

  // The page: name and count on top, then four tabs. The tab is part of the address (#person/ID/stats),
  // so BACK returns to the tab you were on.
  var TABS = [["peaks", "PEAKS"], ["stats", "STATS"], ["badges", "BADGES"], ["trips", "PAST TRIPS"]];
  function view(args) {
    if (!Data.state.people.some(function (x) { return x.id === args[0]; })) {
      return { top: App.top("NOT FOUND", "", true), body: h("main", { class: "screen" }, h("p", null, "That person isn't on the crew list.")) };
    }
    var p = App.person(args[0]), s = Rules.personStats(Data.state, p.id);
    var tab = TABS.some(function (t) { return t[0] === args[1]; }) ? args[1] : "peaks";
    var tabs = h("div", { class: "seg tabs4 mt", role: "tablist" }, TABS.map(function (t) {
      return h("button", { type: "button", role: "tab", "aria-selected": String(t[0] === tab), "aria-pressed": String(t[0] === tab),
        onclick: function () { location.replace("#person/" + p.id + (t[0] === "peaks" ? "" : "/" + t[0])); } }, t[1]);
    }));
    var content;
    if (tab === "stats") content = Stats.view(p.id);
    else if (tab === "badges") content = Badges.grid(p.id);
    else if (tab === "trips") content = Trips.list(p.id);
    else content = peaksTab(p, s);
    var body = h("main", { class: "screen" },
      h("div", { class: "row between" },
        // The name is already in the header, so only the trail name shows here (F13 in the Dec 2026 design critique).
        h("div", { class: "grow" }, p.trail ? h("p", { class: "trail-name" }, "“" + p.trail + "”") : null),
        h("div", { class: "big-count" }, String(s.count), h("span", { class: "small" }, "/46"))),
      tabs, content,
      tab === "peaks" && App.canActFor(p.id) ? h("button", { class: "btn light wide mt", onclick: function () { editProfile(p); } }, "EDIT TRAIL NAME") : null,
      tab === "peaks" && p.id === Data.state.me ? h("button", { class: "btn light wide mt", onclick: signOut }, "SIGN OUT OF THIS PHONE") : null);
    return { top: App.top(p.name.toUpperCase(), "", true), body: body };
  }

  // PEAKS tab: the 46 peaks as stamps, board tiles or patches (the choice is remembered on this phone).
  function peaksTab(p, s) {
    var view = currentView();
    var holder = h("div", null, peakGrid(p, s, view)), seg = h("div", { class: "seg small-seg mt", role: "group", "aria-label": "How to show the peaks" });
    VIEWS.forEach(function (v) {
      seg.appendChild(h("button", { type: "button", "aria-pressed": String(v[0] === view), onclick: function (e) {
        try { localStorage.setItem(VIEW_KEY, v[0]); } catch (err) { /* ignore */ }
        Array.prototype.forEach.call(seg.children, function (b) { b.setAttribute("aria-pressed", String(b === e.currentTarget)); });
        U.clear(holder); holder.appendChild(peakGrid(p, s, v[0]));
      } }, v[1]));
    });
    return h("div", { class: "passport mt" }, seg, holder);
  }
  return { view: view };
})();
