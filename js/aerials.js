// @ts-check
// AERIAL PHOTOS BY YEAR for the Map tab, flat and 3D (owner, Dec 29 2026: "historic aerial imagery options").
// The State's photo server has every year ready-made as map squares, free and without a key. The State flies one part of New York each year,
// so some entries are two flights that together cover the High Peaks. All 46 summits have a photo in every entry (checked Dec 29 2026).
// Nothing older was found as ready-made map squares: older flights exist only as single, unplaced or paid-for photos.
// "infrared" = taken in color infrared, where living plants, mostly evergreens in spring, come out red.
var Aerials = (function () {
  "use strict";
  var h = U.h, SERVER = "https://orthos.its.ny.gov/arcgis/rest/services/wms/", EDGES = [-79.8, 40.45, -71.8, 45.02]; // west, south, east, north
  var STATE = "Photos: NYS ITS";
  /** Newest first. parts: the flights, drawn in this order; max: the closest zoom the server has. "" = the map's own newest photos.
      @type {{ id: string, name: string, parts: string[], max: number, credit: string }[]} */
  var YEARS = [
    { id: "", name: "Newest", parts: [], max: 0, credit: "" },
    { id: "2022", name: "2022 / 2024", parts: ["2024", "2022"], max: 19, credit: STATE },         // 2022 = Essex County side, 2024 = Franklin and Hamilton side
    { id: "2019", name: "Summer 2019", parts: ["NAIP_2019"], max: 18, credit: "Photos: USDA" }, // the only one with leaves on
    { id: "2017", name: "2017 / 2020", parts: ["2020", "2017"], max: 19, credit: STATE },
    { id: "2013", name: "2013 / 2014", parts: ["2014", "2013"], max: 19, credit: STATE },
    { id: "2009", name: "2009", parts: ["2008", "2009"], max: 19, credit: STATE },                 // 2009 leaves out Lake Placid village, flown in 2008
    { id: "2003", name: "2003 infrared", parts: ["2003"], max: 19, credit: STATE },
    { id: "1994", name: "1994\u201398 infrared", parts: ["napp"], max: 18, credit: "Photos: USGS" }
  ];
  /** Which one is showing; both maps share it, so 2D and 3D match. */ var now = 0;
  function year() { return YEARS[now]; }
  /** @param {string} part */
  function url(part) { return SERVER + part + "/MapServer/tile/{z}/{y}/{x}"; }

  // ---- 3D: every flight is a layer that stays off, and loads nothing, until its year is picked
  /** @param {string} part */
  function layerId(part) { return "aerial-" + part; }
  function layerIds() { return YEARS.reduce(function (all, y) { return all.concat(y.parts.map(layerId)); }, /** @type {string[]} */ ([])); }
  function sources3d() {
    /** @type {Record<string, any>} */ var out = {};
    YEARS.forEach(function (y) { y.parts.forEach(function (p) { out[layerId(p)] = { type: "raster", tiles: [url(p)], tileSize: 256, minzoom: 9, maxzoom: y.max, bounds: EDGES, attribution: y.credit }; }); });
    return out;
  }
  function layers3d() { return layerIds().map(function (id) { return { id: id, type: "raster", source: id, layout: { visibility: "none" } }; }); }
  /** Is this photo layer part of the year showing? The coarse world picture stays on under all of them, for past the State's edge. @param {string} id */
  function shows(id) { return id === "far" || (now ? year().parts.map(layerId).indexOf(id) >= 0 : id.indexOf("aerial-") < 0); }

  // ---- Flat map
  /** The "Aerial photo" background: `newest` until a year is picked. .refresh() after a pick. @param {any} newest */
  function flat(newest) {
    var group = L.layerGroup();
    group.refresh = function () {
      group.clearLayers();
      if (!now) { group.addLayer(newest); return; }
      year().parts.forEach(function (p) { group.addLayer(L.tileLayer(url(p), { maxNativeZoom: 17, maxZoom: 17, attribution: year().credit, bounds: [[EDGES[1], EDGES[0]], [EDGES[3], EDGES[2]]] })); });
    };
    group.refresh(); return group;
  }

  // ---- The picker: older, the year (tap for the whole list), newer
  /** @param {() => void} changed @returns {HTMLElement} */
  function picker(changed) {
    var list = /** @type {HTMLSelectElement} */ (h("select", { "aria-label": "Year of the aerial photo", onchange: function () { go(list.selectedIndex); } },
      YEARS.map(function (y) { return h("option", { value: y.id }, y.name); })));
    /** @param {string} label @param {number} step @param {string} d */
    function arrow(label, step, d) {
      var b = /** @type {HTMLButtonElement} */ (h("button", { type: "button", "aria-label": label, onclick: function () { go(now + step); } }));
      b.innerHTML = '<svg width="12" height="16" viewBox="0 0 12 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
      return b;
    }
    var older = arrow("Older photo", 1, "M9 2L3 8l6 6"), newer = arrow("Newer photo", -1, "M3 2l6 6-6 6");
    function show() { list.selectedIndex = now; older.disabled = now === YEARS.length - 1; newer.disabled = now === 0; }
    /** @param {number} to */
    function go(to) { if (to < 0 || to >= YEARS.length) return; now = to; show(); changed(); }
    show();
    return h("div", { class: "aerial-year", role: "group", "aria-label": "Aerial photo year" }, older, list, newer);
  }
  return { YEARS: YEARS, year: year, layerIds: layerIds, sources3d: sources3d, layers3d: layers3d, shows: shows, flat: flat, picker: picker };
})();
