// Checks the 3D map (js/map3d.js, js/map3dtop.js) at iPhone size, with made-up ground instead of the real map servers.
// Run: node tests/map3d-test.js   (screenshots: tests/screenshots/map3d-*.png)
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const ROOT = path.join(__dirname, ".."), OUT = path.join(__dirname, "screenshots");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
let fails = 0;
const ok = (c, what) => { if (!c) { fails++; console.log("FAIL:", what); } };
fs.mkdirSync(OUT, { recursive: true });

// A 256 x 256 square of one colour. Heights use colour too: red x 256 + green - 32768 metres, so (131, 32) = 800 m everywhere.
function square(r, g, b) {
  const crc = (buf) => { let c = ~0; for (const x of buf) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
  const chunk = (type, data) => { const t = Buffer.concat([Buffer.from(type), data]), n = Buffer.alloc(4), s = Buffer.alloc(4); n.writeUInt32BE(data.length); s.writeUInt32BE(crc(t)); return Buffer.concat([n, t, s]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(256, 0); head.writeUInt32BE(256, 4); head[8] = 8; head[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(768)]); for (let x = 0; x < 256; x++) row.set([r, g, b], 1 + x * 3);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(Buffer.concat(Array(256).fill(row)))), chunk("IEND", Buffer.alloc(0))]);
}
const GROUND = square(70, 100, 60), LEVEL = square(131, 32, 0);

const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (req.url.startsWith("/js/config.js")) { res.writeHead(200, { "Content-Type": "text/javascript" }); return res.end('var PB_CONFIG = { API_URL: "" };'); }
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const ctx = await browser.newContext({ ...devices["iPhone 15"], deviceScaleFactor: 1 }), page = await ctx.newPage(); page.setDefaultTimeout(12000);
  const errors = [], hosts = new Set();
  page.on("pageerror", e => errors.push(e.message)); page.on("console", m => { if (/Content Security/.test(m.text())) errors.push(m.text()); });
  await ctx.route(/^https:/, r => {
    const u = r.request().url(), body = /terrarium/.test(u) ? LEVEL : GROUND;
    if (/nationalmap|elevation-tiles|orthos\.its/.test(u)) { hosts.add(new URL(u).hostname); return r.fulfill({ status: 200, contentType: "image/png", headers: { "Access-Control-Allow-Origin": "*" }, body }); }
    return r.abort();
  });
  const still = () => page.waitForFunction(() => { const m = document.querySelector("#map").map3d; return m && m.loaded() && !m.isMoving() && m.areTilesLoaded(); }, null, { timeout: 40000 });
  const cam = () => page.evaluate(() => { const m = document.querySelector("#map").map3d; return { z: m.getZoom(), pitch: m.getPitch(), max: m.getMaxPitch() }; });

  await page.goto(`http://127.0.0.1:${server.address().port}/#map`); await page.waitForTimeout(500);
  ok(!(await page.evaluate(() => typeof maplibregl !== "undefined")), "the 3D library isn't loaded until it's asked for");
  await page.click("text=3D"); await still(); await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, "map3d-start.png") });
  ok(hosts.has("s3.amazonaws.com") && hosts.has("basemap.nationalmap.gov"), "ground pictures and heights are allowed through: " + [...hosts]);
  const shown = await page.evaluate(() => document.querySelector("#map").map3d.querySourceFeatures("peaks").reduce((s, f) => s.add(f.properties.id), new Set()).size);
  ok(shown === 46, "all 46 peaks are on the 3D map: " + shown);
  const same = await page.evaluate(() => { const m = MapScreen.marks(Data.state.me), st = Rules.personStats(Data.state, Data.state.me); return PEAKS.every(p => (m.kind(p.id) !== "todo") === !!st.done[p.id]); });
  ok(same, "bagged peaks match the log");
  ok(await page.evaluate(() => PEAKS.every(p => SUMMITS[p.id] && Math.hypot((SUMMITS[p.id][0] - p.lat) * 111195, (SUMMITS[p.id][1] - p.lon) * 79700) < 180)), "every peak has a summit spot near its map spot");
  // Clear of the status bar, big enough to tap, no sideways scroll
  ok(await page.evaluate(() => [...document.querySelectorAll(".m3-switch, .m3 .maplibregl-ctrl-group button")].every(b => { const r = b.getBoundingClientRect(); return r.top >= 16 && r.width >= 44 && r.height >= 44; })), "3D buttons: 44 px or more, 16 px below the status bar");
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scrolling");
  // Topo and back
  await page.click(".m3-switches button:nth-child(2)"); await still();
  ok(await page.evaluate(() => document.querySelector("#map").map3d.getLayoutProperty("topo", "visibility")) === "visible", "Topo shows the topo map"); await page.click("text=Photo");
  // Another hiker's peaks
  const before = await page.evaluate(() => JSON.stringify(document.querySelector("#map").map3d.getFilter("trail-used")));
  await page.locator(".map-chips .chip").nth(2).click(); await page.waitForTimeout(500);
  ok(await page.evaluate(() => JSON.stringify(document.querySelector("#map").map3d.getFilter("trail-used"))) !== before, "picking another hiker recolours the trails");
  // Tap a peak, open its card, look from the top, come back
  const at = await page.evaluate(() => { const m = document.querySelector("#map").map3d, t = SUMMITS.marcy, q = m.project([t[1], t[0]]), r = m.getContainer().getBoundingClientRect(); return [q.x + r.left, q.y + r.top - 8]; });
  await page.touchscreen.tap(at[0], at[1]); await page.waitForSelector(".m3-bar"); await page.waitForTimeout(1900); await still();
  ok(await page.locator(".m3-bar b").innerText() === await page.evaluate(() => U.peak("marcy").name), "tapping Marcy picks Marcy");
  await page.click("text=Peak card"); ok(await page.locator(".peak-sheet").count() === 1, "the peak card opens"); await page.locator(".peak-sheet .close").evaluate(b => b.click());
  const was = await cam(), name = await page.locator(".m3-bar b").innerText();
  await page.click("text=View from the top"); await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, "map3d-top.png") });
  ok(await page.locator(".m3-where").innerText() === name && await page.locator(".m3-names span").count() > 2, "from the top: names the peak and the others in sight");
  const seen = await page.locator(".m3-names").innerText();
  await page.mouse.move(300, 250); await page.mouse.down(); await page.mouse.move(40, 250, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(300);
  ok(await page.locator(".m3-names").innerText() !== seen, "dragging looks around");
  await page.click("text=Back to the map"); await page.waitForTimeout(400); const now = await cam();
  ok(Math.abs(now.z - was.z) < .1 && Math.abs(now.pitch - was.pitch) < 2 && now.max === 82, "back to the same place on the map " + JSON.stringify([was, now]));
  // Leaving frees it; coming back is still 3D; 2D goes back
  await page.evaluate(() => { location.hash = "#crew"; }); await page.waitForTimeout(800); ok(await page.locator(".maplibregl-map").count() === 0, "3D stops when you leave");
  await page.evaluate(() => { location.hash = "#map"; }); await still(); await page.click("text=2D"); await page.waitForTimeout(400);
  ok(await page.locator(".leaflet-container").count() === 1 && await page.locator(".leaflet-map-pane .peak-icon").count() === 46, "2D shows the flat map again");
  ok(!errors.length, "no errors: " + errors.slice(0, 3));
  await browser.close(); server.close(); console.log(fails ? fails + " FAILED" : "ALL GOOD"); process.exit(fails ? 1 : 0);
})().catch(e => { console.log("FAIL:", e.message.slice(0, 1200)); process.exit(1); });
