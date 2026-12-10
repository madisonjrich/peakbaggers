// SERVICE WORKER: keeps a copy of the app's files on the phone so it opens with no signal.
// When you change ANY file in FILES, bump CACHE (pb-v1 -> pb-v2) or phones keep the old copy.
var CACHE = "pb-v50";
var FILES = [
  "./", "index.html", "manifest.json",
  "css/fonts.css", "css/base.css", "css/theme.css", "css/passport.css", "css/peaks.css",
  "css/skins/topo.css", "css/skins/poster.css", "css/skins/notebook.css", "css/skins/night.css", "css/skins/lodge.css", "css/skins/marker.css", "css/skins/juice.css",
  "vendor/leaflet/leaflet.css", "vendor/leaflet/leaflet.js", "vendor/leaflet/images/layers.png", "vendor/leaflet/images/layers-2x.png",
  "fonts/Bitter-400.woff2", "fonts/Bitter-400i.woff2", "fonts/Bitter-700.woff2", "fonts/CourierPrime-400.woff2", "fonts/CourierPrime-700.woff2",
  "fonts/NationalPark-700.woff2", "fonts/NationalPark-800.woff2", "fonts/Roboto-var.woff2",
  "icons/icon.svg", "img/badges/patch-46r.png", "icons/icon-180.png", "icons/icon-192.png",
  "js/config.js", "data/peaks.js", "data/groups.js", "data/flavors.js", "data/flavor-photos.js", "data/facts.js", "data/trails.js", "data/profiles.js", "data/photos.js", "data/gear.js",
  "js/rules.js", "js/util.js", "js/skins.js", "js/peakart.js", "js/peakicon.js", "js/photos.js", "js/faces.js", "js/weather.js", "js/trailuse.js", "js/sun.js", "js/planitems.js", "js/demo-data.js", "js/data.js", "js/signin.js",
  "js/screens/peaks.js", "js/screens/crew.js", "js/screens/trips.js", "js/screens/stats.js", "js/screens/peakcard.js", "js/screens/person.js", "js/screens/log.js", "js/screens/plan.js", "js/screens/planedit.js", "js/screens/planned.js", "js/screens/planbits.js",
  "js/screens/map.js", "js/screens/badges.js", "js/screens/scoops.js", "js/app.js", "js/swipeback.js", "js/start.js"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    // cache: "reload" = fetch fresh from the website, not from the browser's own short-term copy, so old and new files never mix
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    // Delete old copies of the app. Keep "pb-photos" (the crew's own peak photos, see js/photos.js): never wiped.
    return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== "pb-photos"; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Our own files: from the phone's copy first. Everything else (server, map tiles): straight to the network.
self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Peak photos (img/peaks/) are big, so they aren't copied at install. Each one is kept the first time it's opened.
  var keep = url.pathname.indexOf("/img/peaks/") >= 0 || url.pathname.indexOf("/img/crew-demo/") >= 0;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(e.request).then(function (res) {
      if (keep && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
      return res;
    });
  }));
});
