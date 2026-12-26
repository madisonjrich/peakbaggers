// @ts-check
// 3D MAP: the Map tab in 3D (owner, Dec 26 2026; first tried in the playground). Opened with the "3D" button on the
// flat map; "2D" goes back. Ground heights are real and not stretched taller. Two fingers turn, tilt and zoom; on a
// laptop, right-drag turns and tilts. Same peaks, colours, trails, parking and sites as the flat map, for the same hiker.
// Tap a peak: fly there, then open its peak card or look around from the top (js/map3dtop.js).
// Map library: MapLibre (vendor/maplibre), about 1.4 MB, so it only loads when 3D is first opened. Needs signal.
// Pictures and heights come from USGS and Amazon's open data store; nothing here is private.
var Map3d = (function () {
  "use strict";
  var h = U.h, LIB = "vendor/maplibre/", USGS = "https://basemap.nationalmap.gov/arcgis/rest/services/";
  var HEIGHTS = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
  var START = { center: [-73.93, 44.14], zoom: 9.7, pitch: 50, bearing: -10 };
  var GHOST = "#C9CCD1", USED = "#8EE0A8"; // trails, as on the flat map
  /** @type {Promise<void> | null} */ var lib = null;
  /** cam: where you left the map. @type {{ on: boolean, topo: boolean, cam: any }} */
  var state = { on: false, topo: false, cam: null };

  function library() {
    return lib = lib || new Promise(function (done, fail) {
      document.head.appendChild(h("link", { rel: "stylesheet", href: LIB + "maplibre-gl.css" }));
      var el = document.createElement("script"); el.src = LIB + "maplibre-gl-csp.js"; // the build that fits our "own files only" rule (index.html)
      el.onload = function () { maplibregl.setWorkerUrl(LIB + "maplibre-gl-csp-worker.js"); done(); };
      el.onerror = function () { lib = null; el.remove(); fail(new Error("library")); };
      document.head.appendChild(el);
    });
  }

  // ---- What's on the map ----
  /** @param {any[]} list */
  function shapes(list) { return { type: "FeatureCollection", features: list }; }
  /** @param {number} lat @param {number} lon @param {Record<string, any>} props */
  function point(lat, lon, props) { return { type: "Feature", properties: props, geometry: { type: "Point", coordinates: [lon, lat] } }; }
  /** @param {string} name @param {string} key @param {number[]} flat lat, lon, lat, lon... */
  function line(name, key, flat) {
    var c = []; for (var i = 0; i < flat.length; i += 2) c.push([flat[i + 1], flat[i]]);
    return { type: "Feature", properties: { name: name || "Trail (no name)", key: key }, geometry: { type: "LineString", coordinates: c } };
  }
  /** The crew's own routes once they've loaded (private; js/routes.js), else the DEC trails. @param {Route[] | null} routes */
  function trails(routes) {
    if (!routes) return TRAILS.map(function (t) { return line(t[0], t[0], t[1]); });
    /** @type {any[]} */ var out = [];
    routes.forEach(function (r) { r.lines.forEach(function (flat) { out.push(line(r.name, r.group, flat)); }); });
    return out;
  }
  /** @param {string} path @param {number} max */
  function pictures(path, max) { return { type: "raster", tiles: [USGS + path + "/MapServer/tile/{z}/{y}/{x}"], tileSize: 256, minzoom: 5, maxzoom: max, attribution: "Imagery and topo: USGS" }; }
  function heights() { return { type: "raster-dem", tiles: [HEIGHTS], encoding: "terrarium", tileSize: 256, minzoom: 5, maxzoom: 14, attribution: "Heights: USGS 3DEP (Terrain Tiles)" }; }
  /** Line width that grows as you zoom in. @param {number} a @param {number} b @param {number} c */
  function wide(a, b, c) { return ["interpolate", ["linear"], ["zoom"], 9, a, 12, b, 15, c]; }

  function style() {
    var round = { "line-join": "round", "line-cap": "round" };
    return { version: 8,
      sources: {
        photo: pictures("USGSImageryOnly", 16), topo: pictures("USGSTopo", 16), heights: heights(),
        shade: heights(), // the same heights again: the library wants its own copy for the shading
        trails: { type: "geojson", data: shapes(trails(null)), attribution: "Trails: NYS DEC" },
        sites: { type: "geojson", data: shapes([]) }, peaks: { type: "geojson", data: shapes([]) },
        parking: { type: "geojson", data: shapes(TRAILHEAD_POINTS.map(function (t) { return point(t.lat, t.lon, { name: t.name }); })) }
      },
      layers: [
        { id: "back", type: "background", paint: { "background-color": "#3a4238" } },
        { id: "photo", type: "raster", source: "photo", layout: { visibility: state.topo ? "none" : "visible" } },
        { id: "topo", type: "raster", source: "topo", layout: { visibility: state.topo ? "visible" : "none" } },
        { id: "shade", type: "hillshade", source: "shade", maxzoom: 16, paint: { "hillshade-exaggeration": .4, "hillshade-shadow-color": "#0c1410", "hillshade-highlight-color": "#fff7e0", "hillshade-accent-color": "#0c1410" } },
        { id: "trail-edge", type: "line", source: "trails", layout: round, paint: { "line-color": "#1a1206", "line-width": wide(1.2, 2.8, 5), "line-opacity": .55 } },
        { id: "trail", type: "line", source: "trails", layout: round, paint: { "line-color": GHOST, "line-width": wide(.6, 1.4, 2.4), "line-opacity": .85 } },
        { id: "trail-used", type: "line", source: "trails", filter: ["in", ["get", "key"], ["literal", []]], layout: round, paint: { "line-color": USED, "line-width": wide(.9, 2, 3.2) } },
        { id: "sites", type: "symbol", source: "sites", minzoom: 11.8, layout: { "icon-image": ["get", "icon"], "icon-padding": 1 } },
        { id: "parking", type: "symbol", source: "parking", minzoom: 10.2, layout: { "icon-image": "parking" } },
        // every mountain always shows; a name that would run into another waits until you zoom in, as on the flat map
        { id: "peaks", type: "symbol", source: "peaks", layout: { "icon-image": ["get", "icon"], "icon-anchor": "bottom", "icon-allow-overlap": true, "icon-ignore-placement": true, "symbol-sort-key": ["-", 0, ["get", "order"]] } },
        { id: "names", type: "symbol", source: "peaks", layout: { "icon-image": ["get", "sign"], "icon-anchor": "bottom", "icon-offset": [0, -PeakIcon.H], "symbol-sort-key": ["get", "order"], "icon-padding": 1 } }
      ],
      terrain: { source: "heights", exaggeration: 1 },
      sky: { "sky-color": "#6fa3d2", "horizon-color": "#dbe5ec", "fog-color": "#cbd6dd", "sky-horizon-blend": .7, "horizon-fog-blend": .6, "fog-ground-blend": .85 }
    };
  }

  // ---- Signs: icons and names drawn as small pictures, so no outside font files are needed ----
  /** @param {string} svg @returns {Promise<HTMLImageElement>} */
  function picture(svg) {
    return new Promise(function (done, fail) {
      var img = new Image(); img.onload = function () { done(img); }; img.onerror = function () { fail(new Error("icon")); };
      var big = svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/ width="(\d+)" height="(\d+)"/, function (_, w, t) { return ' width="' + w * 3 + '" height="' + t * 3 + '"'; });
      img.src = "data:image/svg+xml," + encodeURIComponent(big);
    });
  }
  /** Draws at 3x so it stays sharp on a phone. @param {number} w @param {number} t @param {(g: CanvasRenderingContext2D) => void} paint */
  function drawn(w, t, paint) {
    var c = document.createElement("canvas"); c.width = w * 3; c.height = t * 3;
    var g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d")); g.scale(3, 3); paint(g);
    return g.getImageData(0, 0, c.width, c.height);
  }
  var TAPS = ["peaks", "names", "sites", "parking", "trail"]; // first one under your finger wins
  var FONT = "700 12px Roboto, Arial, sans-serif";
  /** @param {HTMLImageElement} img @param {boolean} ghost not bagged yet: smaller and see-through */
  function mountain(img, ghost) {
    var w = ghost ? PeakIcon.GW : PeakIcon.W, t = ghost ? PeakIcon.GH : PeakIcon.H;
    return drawn(w, t, function (g) { g.globalAlpha = ghost ? .6 : 1; g.drawImage(img, 0, 0, w, t); });
  }
  /** @param {string} name */
  function sign(name) {
    var ruler = /** @type {CanvasRenderingContext2D} */ (document.createElement("canvas").getContext("2d")); ruler.font = FONT;
    var w = Math.ceil(ruler.measureText(name).width + 8);
    return drawn(w, 16, function (g) {
      g.font = FONT; g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.85)"; g.fillStyle = "#fff";
      g.strokeText(name, w / 2, 12); g.fillText(name, w / 2, 12);
    });
  }
  /** Adds a picture to the map once. @param {any} map @param {string} id @param {() => ImageData} make */
  function keep(map, id, make) { if (!map.hasImage(id)) map.addImage(id, make(), { pixelRatio: 3 }); }

  /** Colours everything for one hiker. @param {any} map @param {Id} me @param {Route[] | null} routes */
  function mark(map, me, routes) {
    var m = MapScreen.marks(me), kinds = /** @type {("bagged" | "winter" | "todo")[]} */ (["bagged", "winter", "todo"]);
    var jobs = kinds.map(function (k) { return Promise.all([picture(PeakIcon.svg(k, false)), picture(PeakIcon.svg(k, true))]); });
    var sites = [["leanto", LEANTOS], ["camp", CAMPSITES]];
    return Promise.all([Promise.all(jobs), Promise.all(["leanto", "camp"].map(function (s) { return Promise.all([picture(MapScreen.symbol(s, false)), picture(MapScreen.symbol(s, true))]); }))]).then(function (r) {
      if (map.gone) return;
      map.getSource("peaks").setData(shapes(PEAKS.map(function (p, i) {
        var kind = m.kind(p.id), star = !!m.starred[p.id], id = "peak-" + kind + (star ? "-star" : ""), top = SUMMITS[p.id];
        keep(map, id, function () { return mountain(r[0][kinds.indexOf(kind)][star ? 1 : 0], kind === "todo"); });
        keep(map, "name-" + p.id, function () { return sign(p.short); });
        return point(top[0], top[1], { id: p.id, icon: id, sign: "name-" + p.id, order: (kind === "todo" ? 100 : 0) + i }); // bagged names win a clash, then taller
      })));
      map.getSource("sites").setData(shapes([].concat.apply([], /** @type {any} */ (sites.map(function (s, k) {
        return /** @type {MapPoint[]} */ (s[1]).map(function (p, n) {
          var on = !!m.stayedAt(p[0]).length, id = s[0] + (on ? "-on" : "");
          keep(map, id, function () { return drawn(18, 16, function (g) { g.globalAlpha = on ? 1 : .8; g.drawImage(r[1][k][on ? 1 : 0], 1, 1, 16, 14); }); });
          return point(p[1], p[2], { icon: id, kind: s[0], n: n });
        });
      })))));
      var used = routes ? Routes.done(me) : m.trails;
      map.setFilter("trail-used", ["in", ["get", "key"], ["literal", Object.keys(used).filter(function (k) { return used[k]; })]]);
    });
  }

  // ---- The map itself ----
  /** @param {HTMLElement} holder */
  function build(holder) {
    var map = new maplibregl.Map(Object.assign({ container: holder, style: style(), maxPitch: 82, minZoom: 8, maxZoom: 17.5, attributionControl: false,
      maxBounds: [[-75.2, 43.4], [-72.8, 44.9]], pixelRatio: Math.min(window.devicePixelRatio || 1, 2), maxTileCacheSize: 60, fadeDuration: 0 }, state.cam || START));
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: false, showZoom: false }), "top-right");
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");
    map.once("idle", function () { var a = holder.querySelector(".maplibregl-ctrl-attrib"); if (a) { a.classList.remove("maplibregl-compact-show"); a.removeAttribute("open"); } }); // credits fold into the (i)
    keep(map, "parking", function () { return drawn(20, 20, function (g) { g.fillStyle = "#fff"; g.fillRect(0, 0, 20, 20); g.fillStyle = "#F8BA0F"; g.fillRect(2, 2, 16, 16); g.fillStyle = "#1b1b1b"; g.font = FONT; g.textAlign = "center"; g.fillText("P", 10, 14.4); }); });
    map.on("moveend", function () {
      if (Map3dTop.isOpen()) return;
      map._elevationFreeze = false; map.triggerRepaint(); // follow the ground again after a flight
      var c = map.getCenter(); state.cam = { center: [c.lng, c.lat], zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() };
    });
    return map;
  }

  /** Flies to a summit. The library only knows the ground it has loaded, so it is told the summit's height first; without
      this the camera could end up inside the mountain. (Uses inner parts of MapLibre 5.24.2.) @param {any} map @param {string} id */
  function flyTo(map, id) {
    var top = SUMMITS[id], t = map.terrain;
    if (t) {
      delete t.getElevationForLngLatZoom;
      var real = t.getElevationForLngLatZoom;
      t.getElevationForLngLatZoom = /** @param {any} at @param {number} z */ function (at, z) { return Math.abs(at.lng - top[1]) + Math.abs(at.lat - top[0]) < 1e-6 ? top[2] : real.call(t, at, z); };
    }
    var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.flyTo({ center: [top[1], top[0]], zoom: Math.max(13.4, map.getZoom()), pitch: 68, duration: still ? 0 : 1600 });
  }

  /** @param {any} map @param {HTMLElement} pick the bar for the peak you tapped @param {() => Id} who */
  function taps(map, pick, who) {
    map.on("click", /** @param {any} e */ function (e) {
      var near = map.queryRenderedFeatures([[e.point.x - 9, e.point.y - 9], [e.point.x + 9, e.point.y + 9]], { layers: TAPS });
      /** How far your finger was from a peak's mountain, so the nearest one wins where they crowd. @param {any} f */
      function off(f) { var t = SUMMITS[f.properties.id], q = t && map.project([t[1], t[0]]); return q ? Math.hypot(q.x - e.point.x, q.y - PeakIcon.H / 2 - e.point.y) : 0; }
      var hit = TAPS.map(function (l) { return near.filter(/** @param {any} f */ function (f) { return f.layer.id === l; }).sort(/** @param {any} a @param {any} b */ function (a, b) { return off(a) - off(b); })[0]; }).filter(Boolean)[0];
      App.clearToasts(); U.clear(pick); if (!hit) return;
      var p = hit.properties;
      if (hit.layer.id === "peaks" || hit.layer.id === "names") return choose(map, pick, p.id, who);
      if (hit.layer.id === "sites") { var s = (p.kind === "leanto" ? LEANTOS : CAMPSITES)[p.n]; return MapScreen.siteToast(p.kind === "leanto" ? "Lean-to" : "Backcountry campsite", s[0], MapScreen.marks(who()).stayedAt(s[0])); }
      App.toast(hit.layer.id === "parking" ? "Trailhead: " + p.name : p.name);
    });
    ["peaks", "sites", "parking"].forEach(function (l) {
      map.on("mouseenter", l, function () { map.getCanvas().style.cursor = "pointer"; });
      map.on("mouseleave", l, function () { map.getCanvas().style.cursor = ""; });
    });
  }
  /** @param {any} map @param {HTMLElement} pick @param {string} id @param {() => Id} who */
  function choose(map, pick, id, who) {
    var p = U.peak(id);
    flyTo(map, id);
    pick.appendChild(h("div", { class: "m3-bar" }, h("b", null, p.name),
      h("div", { class: "m3-row" },
        h("button", { type: "button", class: "btn", onclick: function () { U.clear(pick); Map3dTop.open(map, id); } }, "View from the top"),
        h("button", { type: "button", class: "btn light", onclick: function () { PeakCard.open(App.person(who()), p); } }, "Peak card"))));
  }

  // ---- The screen ----
  /** @param {boolean} on */
  function turn(on) { state.on = on; App.route(); }
  /** The "3D" button for the flat map's top right corner. */
  function button() { return h("button", { type: "button", class: "m3-switch", "aria-label": "Show the map in 3D", onclick: function () { turn(true); } }, "3D"); }

  /** @param {Id} me @param {(id: Id) => void} picked tells the flat map which hiker is showing @returns {View} */
  function view(me, picked) {
    /** @type {any} */ var map = null;
    /** @type {Route[] | null} */ var routes = null;
    var holder = h("div", { id: "map", class: "m3", role: "application", "aria-label": "3D map of the 46 high peaks" });
    var wait = h("p", { class: "m3-wait", role: "status" }, "Loading the mountains"), pick = h("div", { class: "m3-pick" });
    var ground = h("button", { type: "button", class: "m3-switch", onclick: function () { state.topo = !state.topo; label(); swap(); } });
    function label() { ground.textContent = state.topo ? "Photo" : "Topo"; ground.setAttribute("aria-label", state.topo ? "Show the aerial photo" : "Show the topo map"); }
    function swap() { if (map) ["photo", "topo"].forEach(function (l) { map.setLayoutProperty(l, "visibility", (l === "topo") === state.topo ? "visible" : "none"); }); }
    var chips = MapScreen.chips(me, function (id) { me = id; picked(id); if (map) mark(map, me, routes); });
    label();
    /** @param {any} e */
    function failed(e) {
      if (!holder.isConnected) return;
      console.warn(e); turn(false);
      App.toast(/webgl/i.test(String(e && e.message)) ? "This phone or browser can't draw the 3D map." : "The 3D map didn't load. It needs signal.");
    }
    function after() {
      Promise.all([library(), document.fonts ? document.fonts.load(FONT) : null]).then(function () {
        if (!holder.isConnected) return;
        map = build(holder); /** @type {any} */ (holder).map3d = map; // for tests
        var watch = setInterval(function () { if (holder.isConnected) return; clearInterval(watch); map.gone = true; Map3dTop.close(); map.remove(); }, 400); // frees the graphics memory when you leave
        map.once("load", function () {
          mark(map, me, routes).catch(failed); taps(map, pick, function () { return me; }); swap();
          Routes.load().then(function (r) { if (!r || !r.length || map.gone) return; routes = r; map.getSource("trails").setData(shapes(trails(r))); mark(map, me, routes); });
        });
        map.once("idle", function () { wait.remove(); }); setTimeout(function () { wait.remove(); }, 12000);
      }).catch(failed);
    }
    var top = App.top("Map"); top.classList.add("over-map");
    return { top: top, dock: chips, after: after, body: h("main", { class: "screen full" }, holder,
      h("div", { class: "m3-switches" }, h("button", { type: "button", class: "m3-switch", "aria-label": "Show the flat map", onclick: function () { turn(false); } }, "2D"), ground), pick, wait) };
  }
  return { view: view, button: button, isOn: function () { return state.on; } };
})();
