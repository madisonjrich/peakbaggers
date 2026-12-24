// @ts-check
// RECORD: follows a hike on the map with GPS (js/tracker.js does the recording). Works with no signal: the map comes
// from the phone once saved (js/tilestore.js). The four numbers and the buttons sit in the dock, in thumb reach.
var Record = (function () {
  "use strict";
  var h = U.h, LINE = "#F8BA0F", ME = "#3A9FD8"; // the logo yellow and the crew's winter blue

  /** 5025000 -> "1:23" (hours:minutes) @param {number} ms */
  function clock(ms) { var m = Math.max(0, Math.floor(ms / 60000)); return Math.floor(m / 60) + ":" + ("0" + m % 60).slice(-2); }
  /** @param {number} m */
  function miles(m) { return (m / TrackMath.MI).toFixed(m < 160934 ? 2 : 1); }
  /** @param {number} m */
  function feet(m) { return Math.round(m * TrackMath.FT).toLocaleString("en-US"); }
  /** @param {number} ms */
  function hour(ms) { return new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); }
  /** @param {number} ms @returns {DateText} */
  function day(ms) { var t = new Date(ms); return t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2); }
  /** @param {string} label @param {string} value @param {string} [cls] */
  function stat(label, value, cls) { return h("div", { class: "rec-stat" + (cls ? " " + cls : "") }, h("dd", null, value), h("dt", null, label)); }

  // ---------- The dock ----------
  // Where the last point is against the mapped trails. The state's trail data leaves out herd paths (9 of the 46 have no
  // mapped trail to the top), so this only says what's near. It never says "wrong way".
  /** @param {TrackPoint} p */
  function whereText(p) {
    var n = TrackMath.nearest(p[1], p[2], TRAILS);
    if (!n) return "No mapped trail within a mile";
    var name = n.name && !/^unnamed/i.test(n.name) ? n.name.replace("Casade", "Cascade") : "a mapped trail"; // the state's own typo
    if (n.metres <= Math.max(TrackMath.ON_TRAIL, p[4])) return "On " + name;
    return (n.metres < 300 ? Math.round(n.metres * TrackMath.FT / 10) * 10 + " ft" : (n.metres / TrackMath.MI).toFixed(1) + " mi") + " from " + name;
  }
  /** @param {TrackSum} s @param {TrackPoint} p */
  function light(s, p) {
    var set = TrackMath.sunset(Date.now(), p[1], p[2]), left = set - Date.now();
    return left > 0 ? stat("Until " + hour(set) + " sunset", clock(left), left < 36e5 ? "soon" : "") : stat("Sun set " + hour(set), "0:00", "soon");
  }
  function status() {
    var t = Tracker.hike, p = Tracker.sum.at;
    if (Tracker.problem) return h("p", { class: "rec-where bad", role: "alert" }, Tracker.problem);
    var top = Tracker.sum.summits.slice(-1)[0], pk = top && Date.now() - top.at < 3e5 ? U.peak(top.peak) : null; // for five minutes after a summit
    if (pk) return h("p", { class: "rec-where summit" }, pk.name + ", " + Number(pk.elev).toLocaleString("en-US") + " ft");
    if (t && t.state === "paused") return h("p", { class: "rec-where" }, "Paused");
    return h("p", { class: "rec-where" }, p ? whereText(p) : "Looking for GPS");
  }
  function going() {
    var t = /** @type {TrackHike} */ (Tracker.hike), s = Tracker.sum, on = t.state === "on";
    return h("div", { class: "rec" }, status(),
      h("dl", { class: "rec-stats" }, stat("Miles", miles(s.metres)), stat("Feet climbed", feet(s.up)), stat("Time", clock(Date.now() - t.start)),
        s.at ? light(s, s.at) : stat("Until sunset", "-:--")),
      h("div", { class: "rec-btns" },
        h("button", { type: "button", class: "btn light", onclick: function () { (on ? Tracker.pause() : Tracker.resume()).catch(fail); } }, on ? "Pause" : "Resume"),
        h("button", { type: "button", class: "btn", onclick: finish }, "Finish")),
      Tracker.locked ? null : h("p", { class: "fine" }, "Leave this screen open. The web page stops recording when the phone locks."));
  }
  function idle() {
    return h("div", { class: "rec" }, h("div", { class: "rec-btns" },
      h("button", { type: "button", class: "btn light", onclick: maps }, "Save maps"),
      h("button", { type: "button", class: "btn light", onclick: hikes }, "Recorded hikes")),
      h("button", { type: "button", class: "btn go wide", onclick: function () { Tracker.start().catch(fail); } }, "Start hike"));
  }
  /** @param {unknown} e */
  function fail(e) { App.toast(e instanceof Error && e.message ? e.message : "That didn't work. Try again."); }

  // ---------- Finishing ----------
  /** @param {TrackSum} s */
  function summary(s) {
    return h("div", null,
      h("dl", { class: "rec-stats" }, stat("Miles", miles(s.metres)), stat("Feet climbed", feet(s.up)), stat("Time", clock(s.last - s.first)), stat("Moving", clock(s.moving))),
      s.summits.length ? h("ul", { class: "rec-tops" }, s.summits.map(function (x) { return h("li", null, h("b", null, U.peak(x.peak).name), h("span", null, hour(x.at))); })) : null);
  }
  function finish() {
    var s = Tracker.sum, tops = s.summits.map(function (x) { return x.peak; }), busy = false;
    /** @param {boolean} keep @param {() => void} [then] */
    function end(keep, then) {
      if (busy) return;
      busy = true;
      Tracker.finish(keep).then(function () { close(); if (then) then(); }, function (e) { busy = false; fail(e); });
    }
    var start = Tracker.hike ? Tracker.hike.start : Date.now();
    var toss = h("button", { type: "button", class: "btn light wide mt", onclick: function () {
      if (toss.dataset.sure) return end(false);
      toss.dataset.sure = "1"; toss.textContent = "Delete it for good"; toss.className = "btn red wide mt";
    } }, "Delete this recording");
    var close = App.sheet("Finish this hike?", h("div", null, summary(s),
      h("button", { type: "button", class: "btn go wide mt", onclick: function () { end(true, function () { toLog(start, tops); }); } }, "Finish and log it"),
      h("button", { type: "button", class: "btn light wide mt", onclick: function () { end(true, function () { App.toast("Kept in Recorded hikes."); }); } }, "Finish without logging"), toss));
  }
  /** @param {number} start @param {string[]} tops */
  function toLog(start, tops) {
    if (!Log.fill(day(start), tops)) App.toast("You have a log you haven't saved yet, so this hike wasn't filled in.", 6000);
    location.hash = "#log";
  }

  // ---------- Recorded hikes on this phone ----------
  function hikes() {
    var box = h("div", { class: "rec-list" }), close = App.sheet("Recorded hikes", box);
    Tracker.list().then(function (all) {
      if (!all.length) box.appendChild(h("p", null, "None on this phone yet."));
      all.forEach(function (t) { var row = h("div", { class: "rec-row" }); box.appendChild(row); fillRow(row, t, close); });
      if (all.length) box.appendChild(h("p", { class: "fine" }, "Recordings are only on this phone. Share one to keep a copy."));
    }, fail);
  }
  /** @param {HTMLElement} row @param {TrackHike} t @param {() => void} close */
  function fillRow(row, t, close) {
    Tracker.pointsOf(t.id).then(function (pts) {
      var s = TrackMath.sum(pts, PEAKS), tops = s.summits.map(function (x) { return x.peak; });
      var name = tops.length ? tops.map(function (k) { return U.peak(k).short; }).join(", ") : "No summits";
      var del = h("button", { type: "button", class: "btn light", onclick: function () {
        if (!del.dataset.sure) { del.dataset.sure = "1"; del.textContent = "Sure?"; del.className = "btn red"; return; }
        Tracker.remove(t.id).then(function () { row.remove(); }, fail);
      } }, "Delete");
      row.appendChild(h("h3", null, name));
      row.appendChild(h("p", null, U.niceDate(day(t.start)) + " · " + miles(s.metres) + " mi · " + feet(s.up) + " ft · " + clock(s.last - s.first)));
      if (t.battery) row.appendChild(h("p", null, "Battery: " + t.battery.percent + "% in " + clock(t.battery.time)));
      row.appendChild(h("div", { class: "rec-btns" },
        h("button", { type: "button", class: "btn light", onclick: function () { share(name + " " + day(t.start), pts); } }, "Share"),
        h("button", { type: "button", class: "btn light", onclick: function () { close(); toLog(t.start, tops); } }, "Log it"), del));
    }, fail);
  }
  // A GPX file: opens in Gaia, CalTopo, AllTrails, Strava...
  /** @param {string} name @param {(TrackPoint | null)[]} pts */
  function share(name, pts) {
    var file = new File([TrackMath.gpx(name, pts)], name.replace(/[^\w, -]+/g, "") + ".gpx", { type: "application/gpx+xml" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(function () { /* closed the share menu */ }); return; }
    var a = h("a", { href: URL.createObjectURL(file), download: file.name }); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }

  // ---------- Saving maps for no signal ----------
  function maps() {
    var box = h("div", { class: "rec-list" });
    App.sheet("Save maps", box);
    TileStore.saved().then(function (have) {
      GROUPS.slice().sort(function (a, b) { return Number(have.indexOf(a.id) >= 0) - Number(have.indexOf(b.id) >= 0); }).forEach(function (g) { box.appendChild(mapRow(g, have.indexOf(g.id) >= 0)); }); // saved ones at the bottom
    }, fail);
  }
  /** @param {Group} g @param {boolean} have */
  function mapRow(g, have) {
    // About 19 KB a square (measured Dec 23 2026 on one square by Marcy), so the size is a rough guide.
    var mb = Math.max(1, Math.round(TileStore.squares(g.id).length * 19 / 1024));
    var btn = h("button", { type: "button", class: "btn light", disabled: have, onclick: function () {
      btn.disabled = true;
      TileStore.save(g.id, function (x) { btn.textContent = Math.round(x * 100) + "%"; })
        .then(function () { btn.textContent = "Saved"; }, function () { btn.disabled = false; btn.textContent = "Try again"; App.toast("The map didn't finish saving. It picks up where it stopped."); });
    } }, have ? "Saved" : "Save, " + mb + " MB");
    return h("div", { class: "rec-map" }, h("span", null, g.name), btn);
  }

  // ---------- The map ----------
  /** @param {HTMLElement} holder */
  function drawMap(holder) {
    var map = L.map(holder, { zoomControl: false, zoomSnap: 0.25, doubleClickZoom: false });
    MapTap.bind(map, holder);
    /** @type {any} */ (holder).leafletMap = map; // for tests
    map.attributionControl.setPrefix(false).addAttribution("Trails: NYS DEC");
    map.fitBounds(PEAKS.map(function (p) { return [p.lat, p.lon]; }), { padding: [24, 24] });
    TileStore.layer().addTo(map);
    var trails = MapScreen.trailLayer(), lots = MapScreen.parkingLayer(map);
    function near() { [trails, lots].forEach(function (l) { if (map.getZoom() >= 11.5) l.addTo(map); else map.removeLayer(l); }); }
    map.on("zoomend", near); near();
    /** @type {Element[]} */ var names = [], done = Rules.personStats(Data.state, Data.state.me).done;
    PEAKS.forEach(function (p) {
      var m = L.marker([p.lat, p.lon], { interactive: false, title: p.name, icon: L.divIcon({ className: "peak-marker", iconSize: [PeakIcon.GW, PeakIcon.GH], html: PeakIcon.svg(done[p.id] ? "bagged" : "todo") }) }).addTo(map);
      m.bindTooltip(p.short, { permanent: true, direction: "right", offset: [6, 0], className: "peak-label" });
      names.push(m.getTooltip().getElement());
    });
    function tidy() { MapScreen.declutter(names, []); }
    map.on("moveend", tidy); setTimeout(function () { map.invalidateSize(); tidy(); }, 50);
    return map;
  }

  /** Draws the hiker and the line, and keeps them in view until the map is dragged. @param {any} map @param {HTMLElement} back */
  function follower(map, back) {
    var on = true, zoomed = false, drawn = 0;
    var edge = L.polyline([], { color: "#1a1206", weight: 7, opacity: .7, interactive: false }).addTo(map);
    var line = L.polyline([], { color: LINE, weight: 4, opacity: 1, interactive: false }).addTo(map);
    var ring = L.circle([0, 0], { radius: 1, stroke: false, fillColor: ME, fillOpacity: .18, interactive: false });
    var dot = L.circleMarker([0, 0], { radius: 8, color: "#fff", weight: 3, fillColor: ME, fillOpacity: 1, interactive: false });
    map.on("dragstart", function () { on = false; back.hidden = !Tracker.sum.at; });
    /** @param {boolean} [force] */
    function show(force) {
      var s = Tracker.sum, p = s.at;
      if (force) { on = true; back.hidden = true; }
      if (s.used !== drawn) { drawn = s.used; edge.setLatLngs(s.line); line.setLatLngs(s.line); }
      if (!p) { ring.remove(); dot.remove(); return; }
      ring.setLatLng([p[1], p[2]]).setRadius(p[4]).addTo(map); dot.setLatLng([p[1], p[2]]).addTo(map);
      if (!on) return;
      if (!zoomed || force) { zoomed = true; map.setView([p[1], p[2]], Math.max(15, map.getZoom())); } else map.panTo([p[1], p[2]]);
    }
    return show;
  }

  /** @returns {View} */
  function view() {
    var holder = h("div", { id: "map", role: "application", "aria-label": "Map of your hike" }), dock = h("div");
    var back = h("button", { type: "button", class: "btn rec-back", hidden: true }, "Back to me");
    function draw() { U.clear(dock); dock.appendChild(Tracker.hike ? going() : idle()); }
    function after() {
      var show = typeof L === "undefined" ? function () {} : follower(drawMap(holder), back);
      back.onclick = function () { show(true); };
      show();
      var stop = Tracker.onChange(function () { if (!holder.isConnected) return end(); draw(); show(); });
      var tick = setInterval(function () { if (!holder.isConnected) return end(); if (Tracker.hike && !document.hidden) draw(); }, 15000); // the clock
      function end() { stop(); clearInterval(tick); }
    }
    draw();
    var top = App.top("Record a hike", "", true); top.classList.add("bare", "over-map"); // the map runs to the top, like the Map screen
    return { top: top, body: h("main", { class: "screen full" }, holder, back), dock: dock, after: after };
  }
  return { view: view };
})();
