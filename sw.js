// SERVICE WORKER: keeps a copy of the app's files on the phone so it opens with no signal.
// When you change ANY file in FILES, bump CACHE (pb-v1 -> pb-v2) and PB_VERSION in js/update.js, or phones keep the old copy.
var CACHE = "pb-v295";
// Peak photos and demo crew photos live in their own copy, kept across app updates: before Dec 11 2026 every CACHE
// bump threw away every peak photo the phone had opened (about 4 MB) and they downloaded again. If a photo file is ever
// REPLACED under the same name, bump PICS too.
var PICS = "pb-pics-1";
var FILES = [
  "./", "index.html", "manifest.json",
  "css/fonts.css", "css/base.css", "css/theme.css", "css/passport.css", "css/peaks.css",
  "css/hike.css", "css/bonus.css", "css/juice.css", "css/tripcard.css", "css/map3d.css", "css/sky.css", "css/sight.css", "css/nature.css",
  "vendor/leaflet/leaflet.css", "vendor/leaflet/leaflet.js", "vendor/leaflet/images/layers.png", "vendor/leaflet/images/layers-2x.png",
  "fonts/NationalPark-800.woff2", "fonts/Roboto-var.woff2",
  "icons/icon-180.png", "icons/icon-192.png", "img/sim/beaver.png", "img/sim/party-shark.png",
  "js/config.js", "data/peaks.js", "data/groups.js", "data/plangroups.js", "data/simpoints.js", "data/towns.js", "data/flavors.js", "data/flavor-photos.js", "data/facts.js", "data/tips.js", "data/trails.js", "data/profiles.js", "data/summits.js", "data/skylines.json", "data/photos.js", "data/forecast.js", "data/bonuslists.js", "data/challenges.js", "data/bonuslinks.js", "data/naturesounds.js", "data/natureguide.js",
  "js/rules.js", "js/bonusrules.js", "js/util.js", "js/peakart.js", "js/peakicon.js", "js/busy.js", "js/photos.js", "js/tripphotos.js", "js/bonusdetails.js", "js/faces.js", "js/weather.js", "js/trailuse.js", "js/routes.js", "js/demo-data.js", "js/data.js", "js/signin.js",
  "js/screens/bonus.js", "js/screens/peaks.js", "js/screens/crew.js", "js/screens/trips.js", "js/screens/tripcard.js", "js/screens/othertrips.js", "js/screens/otherlog.js", "js/triplinks.js", "js/screens/stats.js", "js/screens/peakcard.js", "js/screens/person.js", "js/screens/log.js", "js/screens/plan.js", "js/screens/planned.js", "js/screens/tripdoc.js",
  "js/update.js", "js/maptap.js", "js/crewfiles.js", "js/aerials.js", "js/skygrib.js", "js/skyseen.js", "js/skymodel.js", "js/skyradar.js", "js/skypaint.js", "js/skysheet.js", "js/skymap.js", "js/map3dtiles.js", "js/map3dcam.js", "js/map3dnames.js", "js/map3dpaint.js", "js/map3dscenes.js", "js/map3dphoto.js", "js/map3dcrew.js", "js/map3dpins.js", "js/map3dtrees.js", "js/map3dtop.js", "js/map3d.js", "js/sightmath.js", "js/sightnames.js", "js/sight.js", "js/screens/map.js", "js/hikesim.js", "js/hikeart.js", "js/hikeweapons.js", "js/hikesecrets.js", "js/hikesecrets2.js", "js/hikesecrets3.js", "js/hikesecrets4.js", "js/hikesecrets5.js", "js/hikeideas.js", "js/hikeideas2.js", "js/hikeideas3.js", "js/hikeitems.js", "js/hikedemo.js", "js/hikesea.js", "js/hikekit.js", "js/hikewear.js", "js/hikefun.js", "js/hikerides.js", "js/hikenew.js", "js/hikepseudo.js", "js/hikenewrides.js", "js/hikehiker.js", "js/hikecar.js", "js/hikeballoon.js", "js/hikeextras.js", "js/hikeparty.js", "js/hikegear.js", "js/hikepowers.js", "js/hikedeck.js", "js/hikemeet.js", "js/hikechat.js", "js/hikeheli.js", "js/hikehaptic.js", "js/hikedisaster.js", "js/hikeweather.js", "js/hikeworld.js", "js/hikedraw.js", "js/hikedev.js", "js/hikelines.js", "js/hikelive.js", "js/hikeboard.js", "js/hikepreview.js", "js/hikesheet.js", "js/screens/hike.js", "js/screens/badges.js", "js/screens/patches.js", "js/screens/scoops.js", "js/naturesound.js", "js/nature-worker.js", "js/nature-tap.js", "js/screens/nature.js", "js/app.js", "js/swipeback.js", "js/start.js"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    // cache: "reload" = fetch fresh from the website, not from the browser's own short-term copy, so old and new files never mix
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    // Delete old copies of the app. Keep "pb-photos" (the crew's own peak photos, see js/photos.js), "pb-3d" (js/crewfiles.js), "pb-nature-1" (the sound model, js/naturesound.js) and PICS: never wiped.
    return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== "pb-photos" && k !== "pb-3d" && k !== "pb-nature-1" && k !== PICS; }).map(function (k) { return caches.delete(k); }));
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
      if (keep && res.ok) { var copy = res.clone(); caches.open(PICS).then(function (c) { c.put(e.request, copy); }); }
      return res;
    });
  }));
});
