// Checks the aerial photo years (js/aerials.js) on the flat and the 3D map at iPhone size, with made-up map squares.
// Run: node tests/aerials-test.js
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
let fails = 0;
const ok = (c, what) => { if (!c) { fails++; console.log("FAIL:", what); } };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (req.url.startsWith("/js/config.js")) { res.writeHead(200, { "Content-Type": "text/javascript" }); return res.end('var PB_CONFIG = { API_URL: "" };'); }
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const ctx = await browser.newContext({ ...devices["iPhone 15"], deviceScaleFactor: 1, serviceWorkers: "block" }), page = await ctx.newPage(); page.setDefaultTimeout(12000);
  const errors = []; let asked = new Set();
  page.on("pageerror", e => errors.push(e.message)); page.on("console", m => { if (/Content Security/.test(m.text())) errors.push(m.text()); });
  // one colour, 256 px: heights read it as a level 24 m
  const png = Buffer.from(await page.evaluate(() => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.fillStyle = "rgb(128,24,0)"; g.fillRect(0, 0, 256, 256); return c.toDataURL("image/png").split(",")[1]; }), "base64");
  await ctx.route(/^https:/, r => {
    const u = r.request().url(), m = /orthos\.its.*wms\/(\w+)\//.exec(u); if (m) asked.add(m[1]);
    return /nationalmap|elevation-tiles|orthos\.its/.test(u) ? r.fulfill({ status: 200, contentType: "image/png", headers: { "Access-Control-Allow-Origin": "*" }, body: png }) : r.abort();
  });
  const pick = async id => { asked = new Set(); await page.selectOption(".aerial-year select", id); await page.waitForTimeout(1500); return [...asked].sort().join(); };
  const fits = () => page.evaluate(() => [...document.querySelectorAll(".aerial-year button, .aerial-year select")].every(e => { const r = e.getBoundingClientRect(); return r.height >= 44 && r.width >= 44 && r.top >= 16 && r.left >= 8; }) && document.documentElement.scrollWidth <= innerWidth);

  // Flat map
  await page.goto(`http://127.0.0.1:${server.address().port}/#map`); await page.waitForTimeout(3000);
  ok(await page.locator(".aerial-year").count() === 0, "flat: no year picker on the topo map");
  await page.locator(".leaflet-control-layers-base input").first().evaluate(i => i.click()); await page.waitForSelector(".aerial-year");
  ok(await page.locator(".aerial-year select option").count() === 8 && !asked.size, "flat: starts on the newest photo, nothing older loaded");
  ok(await fits(), "flat: picker is 44 px or more, clear of the status bar, no sideways scrolling");
  for (const [id, want] of [["2013", "2013,2014"], ["2009", "2008,2009"], ["1994", "napp"]]) { const got = await pick(id); ok(got === want, `flat: ${id} loads ${want}: ${got}`); }
  ok(!(await page.locator('.leaflet-tile-pane img[src*="USGSImageryOnly"]').count()), "flat: no newer photo left under the old one");
  ok(await page.locator('[aria-label="Older photo"]').isDisabled(), "no older than the oldest");
  await page.click('[aria-label="Newer photo"]'); ok(await page.locator(".aerial-year select").inputValue() === "2003", "the arrow goes one photo newer");
  await page.locator(".leaflet-control-layers-base input").nth(1).evaluate(i => i.click()); ok(await page.locator(".aerial-year").count() === 0, "flat: the picker goes away with the photo");

  // 3D map: same year, and only that year
  await page.click("text=3D"); await page.waitForFunction(() => { const m = document.querySelector("#map").map3d; return m && m.loaded(); }, null, { timeout: 30000 });
  const on = () => page.evaluate(() => { const m = document.querySelector("#map").map3d; return Map3d.PHOTOS.filter(l => m.getLayoutProperty(l, "visibility") !== "none").join(); });
  ok(await page.locator(".aerial-year select").inputValue() === "2003" && await on() === "far,aerial-2003", "3D keeps the year from the flat map: " + await on());
  ok(await fits(), "3D: picker fits");
  const got = await pick("2017"); ok(got === "2017,2020" && await on() === "far,aerial-2020,aerial-2017", "3D: 2017 loads 2017 and 2020: " + got);
  await page.click(".m3-switches >> text=Topo"); ok(!(await page.locator(".aerial-year").isVisible()) && await on() === "", "3D: Topo hides the photos and the picker");
  await page.click(".m3-switches >> text=Photo"); ok(await page.locator(".aerial-year").isVisible() && await on() === "far,aerial-2020,aerial-2017", "3D: Photo brings the same year back");
  await page.evaluate(() => { Map3dTop.open(document.querySelector("#map").map3d, "marcy"); }); await page.waitForSelector(".m3-stand");
  ok(!(await page.locator(".aerial-year").isVisible()), "from the top: no picker");
  await page.evaluate(() => Map3dTop.close()); await page.waitForTimeout(800); ok(await on() === "far,aerial-2020,aerial-2017", "back from the top: the same year: " + await on());
  await pick(""); ok(await on() === "far,photo,nys24,nys22", "3D: Newest is the map as it was: " + await on());

  ok(!errors.length, "no errors: " + errors.join(" | "));
  await browser.close(); server.close(); console.log(fails ? fails + " failed" : "aerials: all passed"); process.exit(fails ? 1 : 0);
})().catch(e => { console.log("FAIL:", e.message); process.exit(1); });
