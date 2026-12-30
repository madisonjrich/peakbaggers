// @ts-check
// MAP: aerial photo (or topo) with the trails to the high peaks, trailhead parking, lean-tos and backcountry
// campsites, and the peaks one hiker has bagged: a small mountain (js/peakicon.js) with its name just to the right.
// Winter peaks are blue; a key event puts a star on its mountain. Lean-tos and campsites the hiker stayed at (the
// trip's "Stayed at", matched to the DEC name) turn the logo red. Tap a peak for the peak card (js/screens/peakcard.js).
var MapScreen = (function () {
  "use strict";
  var h = U.h;
  /** The hiker whose peaks show (picked with the chips). @type {Id | null} */ var who = null;
  var USGS = "https://basemap.nationalmap.gov/arcgis/rest/services/";
  // Map symbols, each its own shape so they can be told apart at a glance (drawn here, no icon library)
  // Lean-tos and campsites (owner, Dec 9 2026): the ones this hiker stayed at in the original lean-to brown; the rest
  // in the see-through "ghost" grey of the not-yet-bagged peaks (css: .site.ghost).
  var STAYED = "#8a4b16", GHOST = "#C9CCD1";
  /** @type {Record<string, (on: boolean) => string>} */
  var SYMBOL = {
    parking: function () { return '<div class="th-main small">P</div>'; }, // same yellow P as the planner trailheads, smaller
    leanto: function (on) { return '<svg class="' + (on ? "site on" : "site ghost") + '" width="16" height="14" viewBox="0 0 16 14"><path d="M1 13V6l14-5v12z" fill="' + (on ? STAYED : GHOST) + '" stroke="#fff" stroke-width="1.5"/></svg>'; },
    camp: function (on) { return '<svg class="' + (on ? "site on" : "site ghost") + '" width="16" height="14" viewBox="0 0 16 14"><path d="M1 13L8 1l7 12z" fill="' + (on ? STAYED : GHOST) + '" stroke="#fff" stroke-width="1.5"/><path d="M8 13V8" stroke="#fff" stroke-width="1.5"/></svg>'; }
  };
  // "Duck Hole #2 Lean-To" and "duck hole 2 lean-to" match; generic names like "Campsite" never match anything.
  /** @param {string | undefined} name */
  function siteKey(name) {
    return String(name || "").toLowerCase().replace(/lean[\s-]*to|campsite|primitive|#/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
  }

  // Background maps. USGS = US Geological Survey (public domain). Tiles are 256-pixel squares of map.
  function baseLayers() {
    return {
      "Aerial photo": Aerials.flat(L.tileLayer(USGS + "USGSImageryOnly/MapServer/tile/{z}/{y}/{x}", {
        maxNativeZoom: 16, maxZoom: 17, attribution: "Imagery: USGS" })), // older years: js/aerials.js
      "Topo (USGS)": L.tileLayer(USGS + "USGSTopo/MapServer/tile/{z}/{y}/{x}", {
        maxNativeZoom: 16, maxZoom: 17, attribution: "USGS" }),
      "Topo (OpenTopoMap)": L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
        maxNativeZoom: 15, maxZoom: 17, attribution: "OpenTopoMap (CC-BY-SA), data: OpenStreetMap contributors" })
    };
  }

  // Trails: drawn twice (dark edge, then the coloured line) so they show on photos and on topo maps.
  // Round 16 (owner, Dec 9 2026): trails this hiker has used are light green, the rest ghost grey (js/trailuse.js
  // decides which). group.mark(used) recolours them; used ones are drawn on top.
  var TRAIL_USED = "#8EE0A8"; // light tint of the logo green #047A3B (Claude's pick of "light green")
  // Dec 11 2026 (owner): once the crew's own 19 routes load (js/routes.js, private), they replace the DEC trails.
  // A route is light green when the hiker has bagged every peak of its hike group (Claude's call).
  function trailLayer() {
    var paint = L.canvas({ padding: 0.5, tolerance: 10 }), group = L.layerGroup();
    /** Leaflet polylines, with .name (what marks them used), .edge and .used added. @type {any[]} */ var lines = [];
    /** @param {string} name @param {string} key @param {string} label @param {number[]} flat */
    function draw(name, key, label, flat) {
      /** @type {number[][]} */ var pts = []; for (var i = 0; i < flat.length; i += 2) pts.push([flat[i], flat[i + 1]]);
      var edge = L.polyline(pts, { renderer: paint, color: "#1a1206", weight: 2.6, opacity: 0.5, interactive: false }).addTo(group);
      var line = L.polyline(pts, { renderer: paint, color: GHOST, weight: 1.3, opacity: 0.85 })
        .on("click", function () { App.toast(label + (line.used ? " (" + (group.routes ? "done" : "you've used it") + ")" : "")); }).addTo(group);
      line.name = key; line.edge = edge; lines.push(line);
    }
    TRAILS.forEach(function (t) { draw(t[0], t[0], t[0] || "Trail (no name)", t[1]); });
    /** @param {Route[]} routes */
    group.useRoutes = function (routes) {
      group.clearLayers(); lines = []; group.routes = true;
      routes.forEach(function (r) { r.lines.forEach(function (flat) { draw(r.name, r.group, r.name, flat); }); });
      group.last = null;
    };
    /** @param {Record<string, boolean>} used */
    group.mark = function (used) {
      group.last = used;
      lines.forEach(/** @param {any} l */ function (l) {
        var on = !!used[l.name];
        l.used = on;
        l.setStyle(on ? { color: TRAIL_USED, weight: 2, opacity: 1 } : { color: GHOST, weight: 1.3, opacity: 0.85 });
        l.edge.setStyle({ weight: on ? 3.4 : 2.6, opacity: on ? 0.7 : 0.5 });
      });
      // Canvas draws in order, so lift the used trails above the grey ones (only once the layer is on the map).
      lines.forEach(function (l) { if (l.used && l._map) { l.edge.bringToFront(); l.bringToFront(); } });
    };
    group.on("add", function () { if (group.last) group.mark(group.last); }); // shown only once zoomed in
    return group;
  }

  // Place names and roads (owner, Dec 9 2026, rounds 16-17): towns, ponds and lakes, brooks, historic spots, and road
  // lines with their names, from the USGS National Map (public domain), drawn as see-through images once zoomed in.
  // Round 17: the images are drawn at the phone's own sharpness (the ArcGIS "export" request with a matching dpi), so
  // the text is no longer pixelated, and the round route-number signs ("73" every few hundred feet) are left out.
  // ArcGIS REST layer ids (read from the services' ?f=json, Dec 9 2026):
  //   geonames: 1-3 towns and places, 6 streams, 7 other water (lakes, ponds, falls), 10 crossings, 12-14 historical
  //   points. 5 Landforms is left out: it repeats the peak names the app already draws.
  //   transportation: 29-32 highways, secondary, connecting and local road lines; 19-21 their full names.
  //   16-18 (interstate, US and state route number signs) are left out.
  var CARTO = "https://carto.nationalmap.gov/arcgis/rest/services/";
  var SharpTiles = L.TileLayer.extend({
    /** @param {{ x: number, y: number, z: number }} c */
    getTileUrl: function (c) {
      var R = 20037508.342789244, size = 2 * R / Math.pow(2, c.z), r = Math.min(3, Math.max(1, Math.round(window.devicePixelRatio || 1)));
      var minx = -R + c.x * size, maxy = R - c.y * size;
      return this._url + "/export?f=image&format=png32&transparent=true&bboxSR=3857&imageSR=3857" +
        "&bbox=" + [minx, maxy - size, minx + size, maxy].map(function (v) { return v.toFixed(1); }).join(",") +
        "&size=" + 256 * r + "," + 256 * r + "&dpi=" + 96 * r + "&layers=show:" + this.options.show;
    }
  });
  function placeLayer() {
    var roads = new SharpTiles(CARTO + "transportation/MapServer", { show: "29,30,31,32,19,20,21",
      attribution: "Roads: USGS", maxZoom: 17, className: "place-roads" });
    var names = new SharpTiles(CARTO + "geonames/MapServer", { show: "1,2,3,6,7,10,12,13,14",
      attribution: "Place names: USGS GNIS", maxZoom: 17, className: "place-names" });
    return L.layerGroup([roads, names]);
  }

  // Points (parking, lean-tos). Their names come from a file in this repo, but are still shown as text only.
  // group.mark(keys) recolours the points whose name is in keys (siteKey -> the trips that stayed there).
  /** Tapping a lean-to, campsite or lot: its name, and if they stayed there, each stay's date links to its trip card
      (owner, Dec 9 2026). Also used by the 3D map. @param {string} word @param {string} name @param {Trip[]} [trips] */
  function siteToast(word, name, trips) {
    if (!trips || !trips.length) return App.toast(word + ": " + name);
    var all = trips;
    /** @type {Child[]} */ var links = [];
    all.forEach(function (t, i) {
      if (i) links.push(i === all.length - 1 ? " and " : ", ");
      links.push(U.h("button", { type: "button", class: "toast-link", onclick: function () { App.clearToasts(); Trips.open(t.id); } },
        t.start ? U.niceDate(t.start) : "an unknown date"));
    });
    // Two lines, no full stops (owner, Dec 9 2026).
    App.toast([U.h("span", { class: "toast-line" }, word + ": " + name), U.h("span", { class: "toast-line" }, /** @type {Child[]} */ (["Stayed here on "]).concat(links))], 6000);
  }
  /** @param {MapPoint[]} list @param {string} symbol @param {string} word */
  function pointLayer(list, symbol, word) {
    var group = L.layerGroup();
    /** Leaflet markers, with .key, .trips and .stayed added. @type {any[]} */ var markers = [];
    /** @param {boolean} on */
    function icon(on) { return L.divIcon({ className: "", iconSize: [32, 32], iconAnchor: [16, 16],
      html: '<div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center">' + SYMBOL[symbol](on) + "</div>" }); }
    list.forEach(function (p) {
      var m = L.marker([p[1], p[2]], { title: p[0], alt: p[0], icon: icon(false) })
        .on("click", function () { siteToast(word, p[0], m.trips); }).addTo(group);
      m.key = siteKey(p[0]); markers.push(m);
    });
    /** @param {Record<string, Trip[]>} keys */
    group.mark = function (keys) {
      markers.forEach(function (m) {
        var on = !!(m.key && keys[m.key]);
        m.trips = on ? keys[m.key] : []; // the trips that stayed here, oldest first
        if (on !== !!m.stayed) { m.stayed = on; m.setIcon(icon(on)); }
      });
    };
    return group;
  }
  // Show a layer only when zoomed in far enough (so the whole-region view isn't cluttered).
  /** @param {any} map @param {any} layer @param {number} zoom @param {() => boolean} wanted */
  function showFrom(map, layer, zoom, wanted) {
    function check() {
      var want = wanted() && map.getZoom() >= zoom;
      if (want && !map.hasLayer(layer)) layer.addTo(map);
      if (!want && map.hasLayer(layer)) map.removeLayer(layer);
    }
    map.on("zoomend", check); check(); return check;
  }

  // A peak name that would overlap another mountain icon or a taller peak's name is hidden until you zoom in.
  /** @type {Record<string, string>} */
  var TH_SIDE = { "AMR (St Huberts)": "bottom", "Upper Works": "left", "Elk Lake Rd": "left", "Adirondack Loj": "top" };
  /** @type {Record<string, number[]>} */
  var TH_OFFSET = { right: [10, 0], left: [-10, 0], top: [0, -10], bottom: [0, 10] };
  var SPLIT_ZOOM = 15; // AMR and Roaring Brook Falls get their own Ps from here in

  // DEC trailhead parking lots, leaving out any lot within 150 m of a planner trailhead (that one already has a P).
  /** @param {any} map */
  function decParking(map) {
    return TRAILHEADS.filter(function (p) {
      return !TRAILHEAD_POINTS.some(function (t) { return map.distance([t.lat, t.lon], [p[1], p[2]]) < 150; });
    });
  }

  // Labels in `always` (the trailhead names) are never hidden; other names give way to them.
  /** Elements may carry _dot (a town's dot). @param {any[]} labels @param {(Element | null)[]} icons @param {(Element | null)[]} [always] */
  function declutter(labels, icons, always) {
    var kept = icons.map(function (el) { return el ? el.getBoundingClientRect() : null; }).filter(/** @returns {r is DOMRect} */ function (r) { return !!r; });
    (always || []).forEach(function (el) { if (el) { el.classList.remove("hide"); kept.push(el.getBoundingClientRect()); } });
    labels.forEach(function (el) { // PEAKS are sorted tallest first, so taller peaks win
      if (!el) return;
      el.classList.remove("hide");
      var r = el.getBoundingClientRect();
      var hit = kept.some(function (k) { return r.left < k.right + 1 && r.right > k.left - 1 && r.top < k.bottom && r.bottom > k.top; });
      if (hit) el.classList.add("hide"); else kept.push(r);
      if (el._dot) el._dot.style.visibility = hit ? "hidden" : ""; // a town's dot hides with its name
    });
  }

  // One hiker's marks, for the flat and the 3D map: each peak's colour, key-event stars, used trails, places stayed.
  /** @param {Id} me */
  function marks(me) {
    var s = Data.state, st = Rules.personStats(s, me), mine = Rules.climbsOf(s, me);
    // Key events: only this hiker's own (owner, Dec 8 2026), each starred on its peak (see Rules.personKeyEvents)
    /** @type {Record<string, boolean>} */ var starred = {};
    Rules.personKeyEvents(s, me, function (id) { return U.peak(id).short; }).forEach(function (ev) { starred[ev.peak] = true; });
    // Lean-tos and campsites this hiker stayed at
    /** @type {Record<string, Trip[]>} */ var stayed = {};
    /** @type {Record<Id, boolean>} */ var myTrips = {};
    mine.forEach(function (c) { myTrips[c.trip] = true; });
    // Other trips (canoe, camping...; owner Dec 15 2026) they went on count too: a campsite stayed at turns brown.
    Rules.live(s.trips).forEach(function (t) { if (U.isOther(t) && Trips.whoOn(t.id).indexOf(me) >= 0) myTrips[t.id] = true; });
    Rules.live(s.trips).forEach(function (t) { var k = siteKey(t.stayed); if (myTrips[t.id] && k) (stayed[k] = stayed[k] || []).push(t); });
    Object.keys(stayed).forEach(function (k) { stayed[k].sort(function (a, b) { return Rules.sortKey(a.start || "") < Rules.sortKey(b.start || "") ? -1 : 1; }); });
    return { starred: starred, stayed: stayed, trails: TrailUse.forPerson(me),
      /** The trips that stayed at a named place. @param {string} name */ stayedAt: function (name) { return stayed[siteKey(name)] || []; },
      // Every peak shows: bagged green, winter blue, not bagged yet light grey (owner, Dec 8 2026)
      /** @param {string} id @returns {"todo" | "winter" | "bagged"} */ kind: function (id) { return !st.done[id] ? "todo" : st.winter[id] ? "winter" : "bagged"; } };
  }
  // The hiker names above the menu. @param pick gets the hiker tapped.
  /** @param {Id} me @param {(id: Id) => void} pick */
  function nameChips(me, pick) {
    var row = h("div", { class: "chips map-chips" });
    App.hikers().forEach(function (p) {
      row.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(p.id === me), onclick: function (/** @type {Event} */ e) {
        row.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c === e.currentTarget)); }); pick(p.id); } }, p.name));
    });
    return row;
  }

  /** Where the weather (js/skymap.js) draws on the flat map: a dark sheet, then the cloud or the radar, over the ground and under the trails.
      @param {any} map @param {HTMLElement} into @param {() => void} peaks @returns {SkyHost} */
  function skyHost(map, into, peaks) {
    ["skydim", "sky"].forEach(function (n, i) { var p = map.createPane(n); p.style.zIndex = 250 + i; p.style.pointerEvents = "none"; });
    var area = [[SkyModel.LAT[0], SkyModel.LON[0]], [SkyModel.LAT[1], SkyModel.LON[1]]], dark = L.rectangle([[38, -84], [50, -64]], { pane: "skydim", stroke: false, fillColor: "#0d1118", fillOpacity: .5, interactive: false });
    /** @type {any} */ var cloud = null;
    /** The radar pictures on the map, by time. @type {Record<string, any>} */ var shown = {};
    return { into: into, who: function () { return /** @type {Id} */ (who); }, peaks: peaks,
      fit: function () { map.fitBounds(PEAKS.map(function (p) { return [p.lat, p.lon]; }), { paddingTopLeft: [108, 36], paddingBottomRight: [90, 210] }); },
      dim: function (on) { if (on) dark.addTo(map); else dark.remove(); },
      cloud: function (c) { if (cloud) cloud.remove(); cloud = c ? L.imageOverlay(c.toDataURL(), area, { pane: "sky", interactive: false, attribution: "Clouds: NOAA HRRR" }).addTo(map) : null; },
      radar: function (times, show) {
        Object.keys(shown).forEach(function (k) { if (!times || times.indexOf(+k) < 0) { shown[+k].remove(); delete shown[+k]; } });
        (times || []).forEach(function (t, i) {
          if (!shown[t]) shown[t] = L.tileLayer(SkyRadar.url(t), { pane: "sky", maxNativeZoom: SkyRadar.ZOOM, maxZoom: 17, opacity: 0, attribution: SkyRadar.CREDIT }).addTo(map); // all loaded, one visible, so playing never flickers
          shown[t].setOpacity(i === show ? .8 : 0);
        });
      } };
  }

  /** @returns {View} */
  function view() {
    var s = Data.state;
    who = who || s.me;
    if (Map3d.isOn()) return Map3d.view(/** @type {Id} */ (who), function (id) { who = id; });
    var holder = h("div", { id: "map", role: "application", "aria-label": "Map of the 46 high peaks" });
    /** @type {() => void} */ var draw = function () {};
    var chips = nameChips(/** @type {Id} */ (who), function (id) { who = id; draw(); });
    // no map key: the icons explain themselves (owner, Dec 8 2026). The hiker chips sit in the dock above the menu,
    // in thumb reach (owner, Dec 9 2026, round 17; were across the top of the map).
    var body = h("main", { class: "screen full" }, holder);

    function after() {
      if (typeof L === "undefined") { holder.appendChild(h("p", { class: "note" }, "Map library didn't load.")); return; }
      var map = L.map(holder, { zoomControl: false, attributionControl: true, zoomSnap: 0.25, doubleClickZoom: false });
      MapTap.bind(map, holder); // double tap zooms in, also on an iPhone (owner, Dec 16 2026; js/maptap.js)
      /** @type {any} */ (holder).leafletMap = map; // for tests (tests/ui-test.js)
      map.fitBounds(/** @type {{ lat: number, lon: number }[]} */ (PEAKS).concat(TRAILHEAD_POINTS).map(function (p) { return [p.lat, p.lon]; }), { paddingTopLeft: [24, 70], paddingBottomRight: [24, 40] }); // peaks and trailheads all in view
      var bases = baseLayers(); bases["Topo (USGS)"].addTo(map); // topo first (owner, Dec 11 2026; USGS of the two topos = Claude's pick)
      // Trails, parking, lean-tos and campsites only appear once you zoom in, so the whole-region view stays clean.
      // The layer switcher (top right) turns each on and off with a stand-in layer; showFrom adds the real one when zoomed in.
      var layers = [
        ["Trails", trailLayer(), 11.5], ["Trailhead parking", pointLayer(decParking(map), "parking", "Trailhead parking"), 11.5],
        ["Lean-tos", pointLayer(LEANTOS, "leanto", "Lean-to"), 12.5], ["Campsites", pointLayer(CAMPSITES, "camp", "Backcountry campsite"), 12.5],
        ["Place names", placeLayer(), 13]
      ], thOn = true, townsOn = true, /** @type {Record<string, any>} */ switches = {}, sites = [layers[2][1], layers[3][1]], trailsLayer = layers[0][1];
      // The crew's own routes, when they load (private; js/routes.js), take the DEC trails' place.
      Routes.load().then(function (r) { if (r && r.length) { trailsLayer.useRoutes(r);
        map.attributionControl.removeAttribution("Trails: NYS DEC").addAttribution("Routes: AllTrails"); if (trailsLayer.who) trailsLayer.mark(Routes.done(trailsLayer.who)); } });
      layers.forEach(function (l) {
        var sw = L.layerGroup().addTo(map), want = true;
        var check = showFrom(map, l[1], l[2], function () { return want; });
        map.on("overlayadd overlayremove", /** @param {any} e */ function (e) {
          if (e.layer !== sw) return;
          want = e.type === "overlayadd"; check();
          if (l[0] === "Trailhead parking") { thOn = want; syncTrailheads(); } // one switch for all trailhead parking (owner, Dec 10 2026)
          if (l[0] === "Place names") { townsOn = want; var tp = map.getPane("towns"); if (tp) tp.style.display = want ? "" : "none"; draw(); } // towns go with place names (owner, Dec 11 2026)
        });
        switches[l[0]] = sw;
      });
      L.control.layers(bases, switches, { position: "topright" }).addTo(map);
      var corner = L.control({ position: "topright" }); // "3D" under the layer button (owner, Dec 26 2026; js/map3d.js)
      corner.onAdd = function () { var el = h("div", { class: "m3-corner" }, Map3d.button(), Sight.button(), Sky.button()); L.DomEvent.disableClickPropagation(el); return el; };
      corner.addTo(map);
      // The year picker shows only while the aerial photo is the background (owner, Dec 29 2026; js/aerials.js)
      var photo = bases["Aerial photo"], years = L.control({ position: "topleft" });
      years.onAdd = function () { var el = Aerials.picker(photo.refresh); L.DomEvent.disableClickPropagation(el); L.DomEvent.disableScrollPropagation(el); return el; };
      map.on("baselayerchange", /** @param {any} e */ function (e) { if (e.layer === photo) years.addTo(map); else years.remove(); });
      map.attributionControl.setPrefix(false).addAttribution("Trails: NYS DEC");
      L.control.zoom({ position: "bottomright" }).addTo(map);
      L.control.scale({ position: "bottomleft", imperial: true, metric: false }).addTo(map);
      // Not-bagged "ghost" peaks get their own pane, faded as one sheet, so overlapping ghosts don't get darker (owner, Dec 8 2026)
      map.createPane("ghosts").style.zIndex = 590; // just under the coloured peaks (markerPane is 600)
      var layer = L.layerGroup().addTo(map);
      /** @type {any[]} */ var labels = [];
      /** @type {(Element | null)[]} */ var icons = [];
      // The planner's trailheads (data/plangroups.js), shown at every zoom (owner, Dec 10 2026). Tap: which hike groups start there.
      // They share the "Trailhead parking" switch with the DEC lots (decParking leaves out lots a planner P already marks).
      map.createPane("trailheads").style.zIndex = 650;
      var thGroup = L.layerGroup();
      /** @type {any[]} */ var thSplit = [];
      /** @type {any[]} */ var thJoined = [];
      /** @param {string[]} names @param {number} lat @param {number} lon */
      function thMarker(names, lat, lon) {
        var m = L.marker([lat, lon], { title: names.join(" · "), alt: "Trailhead: " + names.join(" · "), pane: "trailheads",
          icon: L.divIcon({ className: "", iconSize: [20, 20], iconAnchor: [10, 10], tooltipAnchor: [0, 0], html: '<div class="th-main">P</div>' }) });
        var side = TH_SIDE[names[0]] || "right"; // each name on the side with fewest peaks when zoomed out
        m.bindTooltip(names.join("\n"), { permanent: true, direction: side, offset: TH_OFFSET[side], className: "peak-label th-label", pane: "trailheads" });
        m.on("click", function () {
          App.toast(names.map(function (n) { return "Trailhead: " + n + " · " + groupsAt(n).map(function (g) { return g.name; }).join(", "); }).join("\n"), 6000);
        });
        return m;
      }
      // Trailheads closer than 200 m (AMR and Roaring Brook Falls, about 80 m apart) share one P zoomed out and split
      // into their own Ps from zoom 15 (owner, Dec 10 2026).
      /** @type {{ lat: number, lon: number, list: TrailheadPoint[] }[]} */ var spots = [];
      TRAILHEAD_POINTS.forEach(function (t) {
        var near = spots.filter(function (sp) { return map.distance([sp.lat, sp.lon], [t.lat, t.lon]) < 200; })[0];
        if (near) near.list.push(t); else spots.push({ lat: t.lat, lon: t.lon, list: [t] });
      });
      spots.forEach(function (sp) {
        var each = sp.list.map(function (t) { return thMarker([t.name], t.lat, t.lon); });
        if (sp.list.length === 1) { thGroup.addLayer(each[0]); return; }
        thJoined.push(thMarker(sp.list.map(function (t) { return t.name; }), sp.lat, sp.lon));
        thSplit = thSplit.concat(each);
      });
      function syncTrailheads() {
        var split = map.getZoom() >= SPLIT_ZOOM;
        thJoined.forEach(/** @param {any} m */ function (m) { if (split) thGroup.removeLayer(m); else thGroup.addLayer(m); });
        thSplit.forEach(/** @param {any} m */ function (m) { if (split) thGroup.addLayer(m); else thGroup.removeLayer(m); });
        if (thOn && !map.hasLayer(thGroup)) thGroup.addTo(map);
        if (!thOn && map.hasLayer(thGroup)) map.removeLayer(thGroup);
        setTimeout(tidy, 30);
      }
      // The trailhead Ps and names showing right now (Leaflet makes new elements each time a marker is added back).
      /** @param {"icon" | "label"} kind @returns {(Element | null)[]} */
      function thEls(kind) {
        /** @type {(Element | null)[]} */ var out = [];
        if (map.hasLayer(thGroup)) thGroup.eachLayer(/** @param {any} m */ function (m) { out.push(kind === "icon" ? m.getElement() : m.getTooltip().getElement()); });
        return out;
      }

      // Towns, for finding your way (owner, Dec 10 2026): plain white names at every zoom, under everything else. The
      // "Place names" switch turns them off too (owner, Dec 11 2026: "Make town names turn off with place names").
      map.createPane("towns").style.zIndex = 580;
      var townLabels = MAP_TOWNS.map(function (t) {
        var m = L.marker([t[1], t[2]], { pane: "towns", interactive: false, keyboard: false,
          icon: L.divIcon({ className: "", iconSize: [6, 6], iconAnchor: [3, 3], html: '<div class="town-dot"></div>' }) });
        m.bindTooltip(t[0], { permanent: true, direction: "right", offset: [3, 0], className: "peak-label town-label", pane: "towns" });
        m.addTo(map);
        var el = m.getTooltip().getElement(); el._dot = m.getElement();
        return el;
      });

      draw = function () {
        layer.clearLayers(); labels = []; icons = [];
        var me = /** @type {Id} */ (who); // set at the top of view()
        var m3 = marks(me), starred = m3.starred;
        sites.forEach(function (g) { g.mark(m3.stayed); });
        trailsLayer.mark(trailsLayer.routes ? Routes.done(me) : m3.trails);
        trailsLayer.who = me;
        /** @type {any[]} */ var later = [];
        PEAKS.forEach(function (p) {
          // Every peak shows: bagged green, winter blue, not bagged yet light grey (owner, Dec 8 2026)
          var sky = Sky.mark(p.id), kind = sky ? "bagged" : m3.kind(p.id), ghost = kind === "todo"; // sky: its weather symbol while the weather is open (js/skymap.js)
          var W = ghost ? PeakIcon.GW : PeakIcon.W, H = ghost ? PeakIcon.GH : PeakIcon.H; // ghosts are a bit smaller
          var m = L.marker([p.lat, p.lon], { title: p.name, alt: p.name, pane: ghost ? "ghosts" : "markerPane", icon: L.divIcon({ className: "peak-marker", iconSize: [W, H], iconAnchor: [W / 2, H / 2],
            tooltipAnchor: [W / 2, 0], html: sky ? SkyPaint.svg(sky) : PeakIcon.svg(kind, !!starred[p.id]) }) });
          m.bindTooltip(p.short, { permanent: true, direction: "right", offset: [-3, 0], className: "peak-label" + (kind === "todo" ? " todo" : "") });
          m.on("click", function () { if (!Sky.tap(p.id, me)) PeakCard.open(App.person(me), p); });
          m.addTo(layer);
          icons.push(m.getElement());
          (kind === "todo" ? later : labels).push(m.getTooltip().getElement()); // bagged names win a clash
        });
        labels = labels.concat(later, townsOn ? townLabels : []);
        tidy();
      };
      // Trailhead names always show (owner: visible zoomed out); other names give way to them.
      function tidy() { declutter(labels, icons.concat(thEls("icon")), thEls("label")); }
      map.on("zoomend", syncTrailheads);
      map.on("moveend", function () { setTimeout(tidy, 30); });
      draw(); syncTrailheads();
      Sky.attach(skyHost(map, body, function () { draw(); }));
      setTimeout(function () { map.invalidateSize(); tidy(); }, 50);
    }
    // The map runs up into the blur under the status bar (owner, Dec 10 2026: the map may, buttons and text may not),
    // so its (screen-reader-only) header takes no room.
    var top = App.top("Map"); top.classList.add("over-map");
    return { top: top, body: body, dock: chips, after: after };
  }
  /** @param {string} name @param {boolean} on */
  function symbol(name, on) { return SYMBOL[name](on); }
  return { view: view, marks: marks, chips: nameChips, symbol: symbol, siteToast: siteToast };
})();
