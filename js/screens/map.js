// MAP: aerial photo (or topo) with the trails to the high peaks, trailhead parking, lean-tos and backcountry
// campsites, and the peaks one hiker has bagged (winter ones in blue-white), each with its name. Stars mark key events.
// Tap anything to open a card at the bottom. Cards are built from text, never HTML strings.
var MapScreen = (function () {
  "use strict";
  var h = U.h, who = null;
  var USGS = "https://basemap.nationalmap.gov/arcgis/rest/services/";
  // Map symbols, each its own shape so they can be told apart at a glance (drawn here, no icon library)
  var SYMBOL = {
    parking: '<div class="th-pin">P</div>',
    leanto: '<svg width="16" height="14" viewBox="0 0 16 14"><path d="M1 13V6l14-5v12z" fill="#8a4b16" stroke="#fff" stroke-width="1.5"/></svg>',
    camp: '<svg width="16" height="14" viewBox="0 0 16 14"><path d="M1 13L8 1l7 12z" fill="#2f6b2f" stroke="#fff" stroke-width="1.5"/><path d="M8 13V8" stroke="#fff" stroke-width="1.5"/></svg>'
  };
  var STAR = '<svg class="star-pin" viewBox="0 0 24 24" style="margin:9px"><path d="M12 2l3 7 7 .6-5.4 4.6 1.7 7.3L12 17.8 5.7 21.5l1.7-7.3L2 9.6 9 9z" fill="#F2C230" stroke="#2B2118" stroke-width="1.5"/></svg>';

  // Background maps. USGS = US Geological Survey (public domain). Tiles are 256-pixel squares of map.
  function baseLayers() {
    return {
      "Aerial photo": L.tileLayer(USGS + "USGSImageryOnly/MapServer/tile/{z}/{y}/{x}", {
        maxNativeZoom: 16, maxZoom: 17, attribution: "Imagery: USGS" }),
      "Topo (USGS)": L.tileLayer(USGS + "USGSTopo/MapServer/tile/{z}/{y}/{x}", {
        maxNativeZoom: 16, maxZoom: 17, attribution: "USGS" }),
      "Topo (OpenTopoMap)": L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
        maxNativeZoom: 15, maxZoom: 17, attribution: "OpenTopoMap (CC-BY-SA), data: OpenStreetMap contributors" })
    };
  }

  // Trails: drawn twice (dark edge, then bright line) so they show on photos and on topo maps.
  function trailLayer() {
    var paint = L.canvas({ padding: 0.5, tolerance: 10 }), group = L.layerGroup();
    TRAILS.forEach(function (t) {
      var pts = []; for (var i = 0; i < t[1].length; i += 2) pts.push([t[1][i], t[1][i + 1]]);
      L.polyline(pts, { renderer: paint, color: "#1a1206", weight: 2.6, opacity: 0.6, interactive: false }).addTo(group);
      L.polyline(pts, { renderer: paint, color: "#FF9F1C", weight: 1.3, opacity: 1 })
        .on("click", function () { App.toast(t[0] || "Trail (no name)"); }).addTo(group);
    });
    return group;
  }
  // Points (parking, lean-tos). Their names come from a file in this repo, but are still shown as text only.
  function pointLayer(list, symbol, word) {
    var group = L.layerGroup();
    list.forEach(function (p) {
      L.marker([p[1], p[2]], { title: p[0], alt: p[0], icon: L.divIcon({ className: "", iconSize: [32, 32], iconAnchor: [16, 16],
        html: '<div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center">' + SYMBOL[symbol] + "</div>" }) })
        .on("click", function () { App.toast(word + ": " + p[0]); }).addTo(group);
    });
    return group;
  }
  // Show a layer only when zoomed in far enough (so the whole-region view isn't cluttered).
  function showFrom(map, layer, zoom, wanted) {
    function check() {
      var want = wanted() && map.getZoom() >= zoom;
      if (want && !map.hasLayer(layer)) layer.addTo(map);
      if (!want && map.hasLayer(layer)) map.removeLayer(layer);
    }
    map.on("zoomend", check); check(); return check;
  }

  // Peak names that would overlap a taller peak's name are hidden until you zoom in.
  function declutter(labels) {
    var kept = [];
    labels.forEach(function (el) { // PEAKS are sorted tallest first, so taller peaks win
      if (!el) return;
      el.classList.remove("hide");
      var r = el.getBoundingClientRect();
      var hit = kept.some(function (k) { return r.left < k.right + 2 && r.right > k.left - 2 && r.top < k.bottom && r.bottom > k.top; });
      if (hit) el.classList.add("hide"); else kept.push(r);
    });
  }

  function view() {
    var s = Data.state;
    who = who || s.me;
    var holder = h("div", { id: "map", role: "application", "aria-label": "Map of the 46 high peaks" });
    var chips = h("div", { class: "chips map-chips" });
    var key = h("div", { class: "map-key", "aria-hidden": "true" },
      h("span", null, h("i", { style: "background:#F2C230" }), "bagged"), h("span", null, h("i", { style: "background:#DCEBFA" }), "winter"),
      h("span", null, h("i", { style: "background:#FF9F1C;border:0;border-radius:0;height:3px" }), "trail"));
    var body = h("main", { class: "screen full" }, holder, chips, key);

    function after() {
      if (typeof L === "undefined") { holder.appendChild(h("p", { class: "note" }, "Map library didn't load.")); return; }
      var map = L.map(holder, { zoomControl: false, attributionControl: true, zoomSnap: 0.25 });
      map.fitBounds(PEAKS.map(function (p) { return [p.lat, p.lon]; }), { paddingTopLeft: [24, 70], paddingBottomRight: [24, 40] });
      var bases = baseLayers(); bases["Aerial photo"].addTo(map);
      // Trails, parking, lean-tos and campsites only appear once you zoom in, so the whole-region view stays clean.
      // The layer switcher (top right) turns each on and off with a stand-in layer; showFrom adds the real one when zoomed in.
      var layers = [
        ["Trails", trailLayer(), 11.5], ["Trailhead parking", pointLayer(TRAILHEADS, "parking", "Trailhead parking"), 11.5],
        ["Lean-tos", pointLayer(LEANTOS, "leanto", "Lean-to"), 12.5], ["Campsites", pointLayer(CAMPSITES, "camp", "Backcountry campsite"), 12.5]
      ], switches = {};
      layers.forEach(function (l) {
        var sw = L.layerGroup().addTo(map), want = true;
        var check = showFrom(map, l[1], l[2], function () { return want; });
        map.on("overlayadd overlayremove", function (e) { if (e.layer === sw) { want = e.type === "overlayadd"; check(); } });
        switches[l[0]] = sw;
      });
      L.control.layers(bases, switches, { position: "topright" }).addTo(map);
      map.attributionControl.setPrefix(false).addAttribution("Trails: NYS DEC");
      L.control.zoom({ position: "bottomright" }).addTo(map);
      L.control.scale({ position: "bottomleft", imperial: true, metric: false }).addTo(map);
      var layer = L.layerGroup().addTo(map), labels = [];

      function draw() {
        layer.clearLayers(); labels = [];
        U.clear(chips);
        App.hikers().forEach(function (p) {
          chips.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(p.id === who),
            onclick: function () { who = p.id; draw(); } }, p.name));
        });
        var st = Rules.personStats(s, who);
        PEAKS.forEach(function (p) {
          if (!st.done[p.id]) return; // only the peaks this hiker has bagged
          var cls = st.winter[p.id] ? "w" : "on";
          var m = L.marker([p.lat, p.lon], { title: p.name, alt: p.name, icon: L.divIcon({ className: "", iconSize: [44, 44], iconAnchor: [22, 22],
            html: '<div style="width:44px;height:44px;display:flex;align-items:center;justify-content:center"><div class="pin ' + cls + '"></div></div>' }) });
          m.bindTooltip(p.short, { permanent: true, direction: "right", offset: [-6, 0], className: "peak-label" });
          m.on("click", function () { peakCard(p, st); });
          m.addTo(layer);
          labels.push(m.getTooltip().getElement());
        });
        Rules.keyEvents(s, function (id) { return U.peak(id).short; }).forEach(function (ev) {
          var c = Rules.liveClimbs(s).filter(function (x) { return x.trip === ev.trip; })[0];
          if (!c) return;
          var pk = U.peak(c.peak);
          // Same spot as the peak, drawn up and to the left of its pin (so it stays beside it at every zoom)
          var m = L.marker([pk.lat, pk.lon], { title: ev.label, icon: L.divIcon({ className: "", iconSize: [44, 44], iconAnchor: [40, 38], html: STAR }) });
          m.on("click", function () { App.sheet(U.niceDate(ev.date), h("div", null, h("p", null, h("b", null, ev.label)), Trips.card(ev.trip))); });
          m.addTo(layer);
        });
        declutter(labels);
      }
      function peakCard(p, st) {
        var c = st.first[p.id];
        App.sheet(p.name, h("div", null,
          h("p", { class: "small" }, p.elev.toLocaleString() + " ft"),
          h("p", null, App.person(who).name + ": " + (c ? "bagged " + U.niceDate(c.date) + (st.winter[p.id] ? " (has a winter climb)" : "") : "not yet")),
          c ? Trips.card(c.trip) : null));
      }
      map.on("zoomend moveend", function () { setTimeout(function () { declutter(labels); }, 30); });
      draw();
      setTimeout(function () { map.invalidateSize(); declutter(labels); }, 50);
    }
    return { top: App.top("MAP"), body: body, after: after, photo: false }; // the map is its own picture
  }
  return { view: view };
})();
