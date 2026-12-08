// MAP: aerial photo (or topo) with the trails to the high peaks, trailhead parking, lean-tos and backcountry
// campsites, and the peaks one hiker has bagged: a small mountain (js/peakicon.js) with its name just to the right.
// Winter peaks are blue; a key event puts a star on its mountain. Lean-tos and campsites the hiker stayed at (the
// trip's "Stayed at", matched to the DEC name) turn orange. Tap a peak for the peak card (js/screens/peakcard.js).
var MapScreen = (function () {
  "use strict";
  var h = U.h, who = null;
  var USGS = "https://basemap.nationalmap.gov/arcgis/rest/services/";
  // Map symbols, each its own shape so they can be told apart at a glance (drawn here, no icon library)
  var STAYED = "#FF5700"; // orange: a lean-to or campsite this hiker stayed at
  var SYMBOL = {
    parking: function () { return '<div class="th-pin">P</div>'; },
    leanto: function (on) { return '<svg width="16" height="14" viewBox="0 0 16 14"><path d="M1 13V6l14-5v12z" fill="' + (on ? STAYED : "#8a4b16") + '" stroke="#fff" stroke-width="1.5"/></svg>'; },
    camp: function (on) { return '<svg width="16" height="14" viewBox="0 0 16 14"><path d="M1 13L8 1l7 12z" fill="' + (on ? STAYED : "#2f6b2f") + '" stroke="#fff" stroke-width="1.5"/><path d="M8 13V8" stroke="#fff" stroke-width="1.5"/></svg>'; }
  };
  // "Duck Hole #2 Lean-To" and "duck hole 2 lean-to" match; generic names like "Campsite" never match anything.
  function siteKey(name) {
    return String(name || "").toLowerCase().replace(/lean[\s-]*to|campsite|primitive|#/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
  }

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
      L.polyline(pts, { renderer: paint, color: "#D9D9D9", weight: 1.3, opacity: 1 }) // light grey (owner, Dec 8 2026)
        .on("click", function () { App.toast(t[0] || "Trail (no name)"); }).addTo(group);
    });
    return group;
  }
  // Points (parking, lean-tos). Their names come from a file in this repo, but are still shown as text only.
  // group.mark(keys) recolours the points whose name is in keys (a lookup of siteKey -> true).
  function pointLayer(list, symbol, word) {
    var group = L.layerGroup(), markers = [];
    function icon(on) { return L.divIcon({ className: "", iconSize: [32, 32], iconAnchor: [16, 16],
      html: '<div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center">' + SYMBOL[symbol](on) + "</div>" }); }
    list.forEach(function (p) {
      var m = L.marker([p[1], p[2]], { title: p[0], alt: p[0], icon: icon(false) })
        .on("click", function () { App.toast(word + ": " + p[0] + (m.stayed ? " (stayed here)" : "")); }).addTo(group);
      m.key = siteKey(p[0]); markers.push(m);
    });
    group.mark = function (keys) {
      markers.forEach(function (m) { var on = !!(m.key && keys[m.key]); if (on !== !!m.stayed) { m.stayed = on; m.setIcon(icon(on)); } });
    };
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

  // A peak name that would overlap another mountain icon or a taller peak's name is hidden until you zoom in.
  function declutter(labels, icons) {
    var kept = icons.filter(Boolean).map(function (el) { return el.getBoundingClientRect(); });
    labels.forEach(function (el) { // PEAKS are sorted tallest first, so taller peaks win
      if (!el) return;
      el.classList.remove("hide");
      var r = el.getBoundingClientRect();
      var hit = kept.some(function (k) { return r.left < k.right + 1 && r.right > k.left - 1 && r.top < k.bottom && r.bottom > k.top; });
      if (hit) el.classList.add("hide"); else kept.push(r);
    });
  }

  function view() {
    var s = Data.state;
    who = who || s.me;
    var holder = h("div", { id: "map", role: "application", "aria-label": "Map of the 46 high peaks" });
    var chips = h("div", { class: "chips map-chips" });
    function keyIcon(kind, star) { var b = h("b", { class: "key-icon" }); b.innerHTML = PeakIcon.svg(kind, star); return b; } // our own fixed SVG, no typed text
    var key = h("div", { class: "map-key", "aria-hidden": "true" },
      h("span", null, keyIcon("bagged"), "bagged"), h("span", null, keyIcon("winter"), "winter"), h("span", null, keyIcon("bagged", true), "key event"), h("span", null, keyIcon("todo"), "not yet"),
      h("span", null, h("i", { style: "background:#D9D9D9;border:0;border-radius:0;height:3px" }), "trail"),
      h("span", null, h("i", { style: "background:" + STAYED + ";border-radius:0" }), "stayed"));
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
      ], switches = {}, sites = [layers[2][1], layers[3][1]];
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
      var layer = L.layerGroup().addTo(map), labels = [], icons = [];

      function draw() {
        layer.clearLayers(); labels = []; icons = [];
        U.clear(chips);
        App.hikers().forEach(function (p) {
          chips.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(p.id === who),
            onclick: function () { who = p.id; draw(); } }, p.name));
        });
        var st = Rules.personStats(s, who), mine = Rules.climbsOf(s, who);
        // Key events: the star goes on the first peak this hiker climbed on that trip.
        var starred = {};
        Rules.keyEvents(s, function (id) { return U.peak(id).short; }).forEach(function (ev) {
          var c = mine.filter(function (x) { return x.trip === ev.trip; })[0];
          if (c) starred[c.peak] = true;
        });
        // Lean-tos and campsites this hiker stayed at
        var stayed = {}, myTrips = {};
        mine.forEach(function (c) { myTrips[c.trip] = true; });
        Rules.live(s.trips).forEach(function (t) { if (myTrips[t.id] && siteKey(t.stayed)) stayed[siteKey(t.stayed)] = true; });
        sites.forEach(function (g) { g.mark(stayed); });
        var later = [];
        PEAKS.forEach(function (p) {
          // Every peak shows: bagged green, winter blue, not bagged yet light grey (owner, Dec 8 2026)
          var W = PeakIcon.W, H = PeakIcon.H, kind = !st.done[p.id] ? "todo" : st.winter[p.id] ? "winter" : "bagged";
          var m = L.marker([p.lat, p.lon], { title: p.name, alt: p.name, icon: L.divIcon({ className: "peak-marker", iconSize: [W, H], iconAnchor: [W / 2, H / 2],
            tooltipAnchor: [W / 2, 0], html: PeakIcon.svg(kind, !!starred[p.id]) }), zIndexOffset: kind === "todo" ? -1000 : 0 });
          m.bindTooltip(p.short, { permanent: true, direction: "right", offset: [-3, 0], className: "peak-label" + (kind === "todo" ? " todo" : "") });
          m.on("click", function () { PeakCard.open(App.person(who), p); });
          m.addTo(layer);
          icons.push(m.getElement());
          (kind === "todo" ? later : labels).push(m.getTooltip().getElement()); // bagged names win a clash
        });
        labels = labels.concat(later);
        declutter(labels, icons);
      }
      map.on("zoomend moveend", function () { setTimeout(function () { declutter(labels, icons); }, 30); });
      draw();
      setTimeout(function () { map.invalidateSize(); declutter(labels, icons); }, 50);
    }
    return { top: App.top("Map"), body: body, after: after };
  }
  return { view: view };
})();
