// MAP: the 46 peaks colored for one hiker (bagged / winter / not yet) and stars for key events.
// Tap anything to open a card at the bottom. Cards are built from text, never HTML strings.
var MapScreen = (function () {
  "use strict";
  var h = U.h, who = null;

  function view() {
    var s = Data.state;
    who = who || s.me;
    var holder = h("div", { id: "map", role: "application", "aria-label": "Map of the 46 high peaks" });
    var chips = h("div", { class: "chips map-chips" });
    var body = h("main", { class: "screen full" }, holder, chips);

    function after() {
      if (typeof L === "undefined") { holder.appendChild(h("p", { class: "note" }, "Map library didn't load.")); return; }
      var map = L.map(holder, { zoomControl: false, attributionControl: true, zoomSnap: 0.25 });
      // Fit all 46 peaks on screen, leaving room for the name chips at the top.
      map.fitBounds(PEAKS.map(function (p) { return [p.lat, p.lon]; }), { paddingTopLeft: [24, 70], paddingBottomRight: [24, 24] });
      L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
        maxZoom: 15, attribution: "Map: OpenTopoMap (CC-BY-SA), data: OpenStreetMap contributors"
      }).addTo(map);
      L.control.zoom({ position: "bottomright" }).addTo(map);
      var layer = L.layerGroup().addTo(map);

      function draw() {
        layer.clearLayers();
        U.clear(chips);
        App.hikers().forEach(function (p) {
          chips.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(p.id === who),
            onclick: function () { who = p.id; draw(); } }, p.name));
        });
        var st = Rules.personStats(s, who);
        PEAKS.forEach(function (p) {
          var cls = st.winter[p.id] ? "w" : st.done[p.id] ? "on" : "off";
          var m = L.marker([p.lat, p.lon], { title: p.name, alt: p.name, icon: L.divIcon({ className: "", iconSize: [44, 44], iconAnchor: [22, 22],
            html: '<div style="width:44px;height:44px;display:flex;align-items:center;justify-content:center"><div class="pin ' + cls + '"></div></div>' }) });
          m.on("click", function () { peakCard(p, st); });
          m.addTo(layer);
        });
        Rules.keyEvents(s, function (id) { return U.peak(id).short; }).forEach(function (ev) {
          var c = Rules.live(s.climbs).filter(function (x) { return x.trip === ev.trip; })[0];
          if (!c) return;
          var pk = U.peak(c.peak);
          var m = L.marker([pk.lat + 0.004, pk.lon + 0.004], { title: ev.label, icon: L.divIcon({ className: "", iconSize: [44, 44], iconAnchor: [22, 22],
            html: '<svg class="star-pin" viewBox="0 0 24 24" style="margin:9px"><path d="M12 2l3 7 7 .6-5.4 4.6 1.7 7.3L12 17.8 5.7 21.5l1.7-7.3L2 9.6 9 9z" fill="#F2C230" stroke="#2B2118" stroke-width="1.5"/></svg>' }) });
          m.on("click", function () { App.sheet(U.niceDate(ev.date), h("div", null, h("p", null, h("b", null, ev.label)), Person.tripCard(ev.trip))); });
          m.addTo(layer);
        });
      }
      function peakCard(p, st) {
        var c = st.first[p.id];
        App.sheet(p.name, h("div", null,
          h("p", { class: "small" }, p.elev.toLocaleString() + " ft · difficulty " + p.diff + "/7 · " + p.miles + " mi · ~" + p.hours + " h"),
          h("p", null, App.person(who).name + ": " + (c ? "bagged " + U.niceDate(c.date) + (st.winter[p.id] ? " (has a winter climb)" : "") : "not yet")),
          c ? Person.tripCard(c.trip) : null));
      }
      draw();
      setTimeout(function () { map.invalidateSize(); }, 50);
    }
    return { top: App.top("MAP", "TAP A PEAK OR A STAR"), body: body, after: after };
  }
  return { view: view };
})();
