// PERSON: one hiker's passport. The 46 peaks (as stamps, a board of tiles, or patches) with how many
// times each was climbed, their trips, and their trail name. Tap a peak for its card (photo on top).
var Person = (function () {
  "use strict";
  var h = U.h;

  var VIEW_KEY = "pb.passportView", VIEWS = [["stamps", "STAMPS"], ["board", "BOARD"], ["patches", "PATCHES"]];
  function currentView() {
    var v = ""; try { v = localStorage.getItem(VIEW_KEY) || ""; } catch (e) { /* private mode */ }
    return VIEWS.some(function (x) { return x[0] === v; }) ? v : "stamps";
  }

  // Top of the peak card: the hiker's own photo if they added one, else a free stock photo, else the outline.
  function stock(peak) { return typeof PHOTOS !== "undefined" ? PHOTOS[peak.id] : null; }
  function peakHero(person, peak) {
    var mine = Photos.find(person.id, peak.id), ph = stock(peak), hero;
    if (ph) hero = h("div", { class: "hero", style: "background-image:url('img/peaks/" + peak.id + ".jpg')", role: "img", "aria-label": "Photo: " + ph.what });
    else hero = h("div", { class: "hero no-photo" }, PeakArt.hero(peak));
    if (mine) {
      Photos.url(mine).then(function (u) { // u is a blob: address made on this phone, never typed text
        U.clear(hero); hero.className = "hero"; hero.style.backgroundImage = "url('" + u + "')";
        hero.setAttribute("role", "img"); hero.setAttribute("aria-label", person.name + "'s photo of " + peak.name);
      }).catch(function () { /* no signal: keep the stock picture */ });
    }
    return hero;
  }
  function photoCredit(person, peak) {
    if (Photos.find(person.id, peak.id)) return h("p", { class: "credit" }, person.name + "'s own photo.");
    var ph = stock(peak);
    if (!ph) return null;
    return h("p", { class: "credit" }, ph.what + ". Photo: " + (ph.by || "unknown") + ", " + ph.license + ", ",
      h("a", { href: ph.page, target: "_blank", rel: "noopener" }, "Wikimedia Commons"));
  }
  // Add / change / remove buttons, for yourself and anyone you log for.
  function photoButtons(person, peak, reopen) {
    if (!App.canActFor(person.id)) return null;
    var mine = Photos.find(person.id, peak.id), self = person.id === Data.state.me;
    var pick = h("input", { type: "file", accept: "image/*", "aria-hidden": "true", tabindex: "-1" });
    var label = mine ? "CHANGE PHOTO" : self ? "ADD YOUR OWN PHOTO" : "ADD " + person.name.toUpperCase() + "'S PHOTO";
    var add = h("button", { type: "button", class: "btn light", onclick: function () { pick.click(); } }, label);
    function busy(on, label) { add.disabled = on; add.textContent = label; }
    function oops(e) {
      App.toast(e && e.name === "TypeError" && /fetch|network|load/i.test(e.message) ? "No signal. Try again when you have signal." : (e && e.message) || "That didn't work.");
    }
    pick.addEventListener("change", function () {
      var f = pick.files && pick.files[0];
      if (!f) return;
      busy(true, "SENDING...");
      Photos.save(person.id, peak.id, f).then(reopen, function (e) { busy(false, label); oops(e); });
    });
    var del = mine ? h("button", { type: "button", class: "btn light", onclick: function () {
      if (!confirm("Remove this photo? The card goes back to the regular picture.")) return;
      Photos.remove(person.id, peak.id).then(reopen, oops);
    } }, "REMOVE PHOTO") : null;
    return h("div", { class: "row photo-btns" }, pick, add, del);
  }

  function peakSheet(person, peak) {
    var st = Rules.personStats(Data.state, person.id);
    var cs = Rules.climbsOf(Data.state, person.id).filter(function (c) { return c.peak === peak.id; });
    var times = st.tally[peak.id] || 0, wt = st.winterTally[peak.id] || 0;
    var close = App.sheet(peak.name + ", " + peak.elev.toLocaleString() + " ft", h("div", null,
      photoCredit(person, peak),
      photoButtons(person, peak, function () { close(); peakSheet(person, peak); }),
      h("p", { class: "small" }, "Difficulty " + peak.diff + "/7 · " + peak.miles + " mi round trip · about " + peak.hours + " h (adirondack.net estimates)"),
      h("p", { class: "mt" }, h("b", null, person.name + ": "), times ? "climbed " + times + (times > 1 ? " times" : " time") + (wt ? ", " + wt + " in winter" : "") : "not bagged yet"),
      cs.slice().reverse().map(function (c) { return tripCard(c.trip, person.id); })), peakHero(person, peak));
  }

  // The 46 peaks, drawn one of three ways. Each is a button that opens the peak card.
  function peakGrid(p, s, kind) {
    var cls = { stamps: "stamps", board: "board", patches: "patches" }[kind];
    return h("div", { class: cls + " mt" }, PEAKS.map(function (pk, i) {
      var c = s.first[pk.id], info = { bagged: !!c, winter: !!s.winter[pk.id], times: s.tally[pk.id] || 0, winterTimes: s.winterTally[pk.id] || 0 };
      var label = pk.name + (c ? ", climbed " + info.times + (info.times > 1 ? " times" : " time") + ", first " + U.niceDate(c.date) : ", not yet");
      var open = function () { peakSheet(p, pk); };
      if (kind === "board") return h("button", { type: "button", class: "tile" + (c ? " on" : "") + (info.winter ? " w" : ""), "aria-label": label, onclick: open }, PeakArt.tile(pk, info));
      if (kind === "patches") return h("button", { type: "button", class: "patch" + (c ? " on" : ""), "aria-label": label, onclick: open }, PeakArt.patch(pk, info, i));
      var yr = c && c.date ? c.date.slice(0, 4) : "";
      return h("button", { type: "button", class: "stamp" + (c ? " on c" + (i % 3) + (info.winter ? " w" : "") : ""),
        style: c ? "transform:rotate(" + (((i * 37) % 13) - 6) + "deg)" : null, "aria-label": label, onclick: open },
        pk.short, yr ? h("br") : null, yr, info.times > 1 ? h("span", { class: "stally" }, "×" + info.times) : null);
    }));
  }

  // One trip, with everyone's notes. Used here and on the map.
  function tripCard(tripId, highlight) {
    var s = Data.state, t = s.trips.filter(function (x) { return x.id === tripId; })[0];
    if (!t) return null;
    var cs = Rules.live(s.climbs).filter(function (c) { return c.trip === tripId; });
    var who = cs.map(function (c) { return c.person; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var peaks = cs.map(function (c) { return c.peak; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var notes = Rules.live(s.notes).filter(function (n) { return n.trip === tripId; });
    var w = Rules.isWinter(t.start);
    return h("div", { class: "card mt" },
      h("div", { class: "row between" }, h("h3", null, t.title || peaks.map(function (p) { return U.peak(p).short; }).join(", ")),
        t.key === "Y" ? h("span", { class: "badge-sign" }, "KEY EVENT") : null),
      h("p", { class: "small" }, U.niceDate(t.start) + (w === true ? " · winter" : "") + (t.stayed ? " · stayed at " + t.stayed : "")),
      t.keyLabel ? h("p", { class: "small" }, h("b", null, t.keyLabel)) : null,
      h("p", { class: "small" }, "Peaks: " + peaks.map(function (p) { return U.peak(p).short; }).join(", ")),
      h("p", { class: "small" }, "With: " + who.map(function (id) { return App.person(id).name; }).join(", ")),
      notes.map(function (n) { return h("p", { class: "note small" }, h("b", null, App.person(n.person).name + ": "), n.text); }),
      who.some(App.canActFor) ? h("button", { class: "btn light mt", onclick: function () { location.hash = "#log/" + tripId; } }, "EDIT TRIP") : null);
  }

  function editProfile(p) {
    var trail = h("input", { type: "text", id: "trail", maxlength: "40", value: p.trail || "" });
    var finish = h("select", { id: "finish" }, h("option", { value: "" }, "No peak saved for last"),
      PEAKS.slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; }).map(function (pk) {
        return h("option", { value: pk.id, selected: p.finish === pk.id }, pk.name);
      }));
    var close = App.sheet("Edit " + p.name, h("div", null,
      h("label", { for: "trail" }, "Trail name"), trail,
      h("label", { for: "finish" }, "Saving a peak for your 46th? The planner will skip it."), finish,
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

  function view(args) {
    if (!Data.state.people.some(function (x) { return x.id === args[0]; })) {
      return { top: App.top("NOT FOUND", "", true), body: h("main", { class: "screen" }, h("p", null, "That person isn't on the crew list.")) };
    }
    var p = App.person(args[0]), s = Rules.personStats(Data.state, p.id), view = currentView();
    var trips = Rules.climbsOf(Data.state, p.id).map(function (c) { return c.trip; })
      .filter(function (v, i, a) { return a.indexOf(v) === i; }).reverse();
    // View switch: redraws only the grid, so the page doesn't jump.
    var holder = h("div", null, peakGrid(p, s, view)), seg = h("div", { class: "seg mt", role: "group", "aria-label": "How to show the peaks" });
    VIEWS.forEach(function (v) {
      seg.appendChild(h("button", { type: "button", "aria-pressed": String(v[0] === view), onclick: function (e) {
        try { localStorage.setItem(VIEW_KEY, v[0]); } catch (err) { /* ignore */ }
        Array.prototype.forEach.call(seg.children, function (b) { b.setAttribute("aria-pressed", String(b === e.currentTarget)); });
        U.clear(holder); holder.appendChild(peakGrid(p, s, v[0]));
      } }, v[1]));
    });
    var body = h("main", { class: "screen" },
      h("div", { class: "passport" },
        h("div", { class: "row between" },
          h("div", null, h("h2", { style: "margin:0" }, p.name), h("p", { class: "small" }, p.trail ? "“" + p.trail + "”" : "No trail name yet")),
          h("div", { class: "big-count" }, String(s.count), h("span", { class: "small" }, "/46"))),
        h("p", { class: "small" }, s.climbs + " climbs · " + s.winterCount + " in winter" + (p.club_number ? " · 46er #" + p.club_number : "")),
        seg, holder,
        h("p", { class: "small muted mt" }, "×2 = climbed twice. W = in winter. Tap a peak for its card.")),
      App.canActFor(p.id) ? h("button", { class: "btn light wide mt", onclick: function () { editProfile(p); } }, "EDIT TRAIL NAME") : null,
      h("h2", null, "TRIPS"),
      trips.length ? trips.slice(0, 30).map(function (t) { return tripCard(t, p.id); }) : h("p", null, "No trips logged yet."),
      p.id === Data.state.me ? h("button", { class: "btn light wide mt", onclick: signOut }, "SIGN OUT OF THIS PHONE") : null);
    return { top: App.top(p.name.toUpperCase(), "PASSPORT", true), body: body };
  }
  return { view: view, tripCard: tripCard };
})();
