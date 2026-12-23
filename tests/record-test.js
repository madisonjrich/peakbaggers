// Records a made-up walk up Cascade on a fake GPS, at iPhone size, with no signal: closes the app halfway, picks the
// hike up again, finishes it and checks the Log is filled in. Run: node tests/record-test.js
const { chromium, devices } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
let fails = 0; const ok = (c, what) => { if (!c) { fails++; console.log("FAIL:", what); } };
const server = http.createServer((q, r) => {
  if (q.url.startsWith("/js/config.js")) { r.writeHead(200, { "Content-Type": "text/javascript" }); return r.end('var PB_CONFIG = { API_URL: "" };'); }
  const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/index.html`, browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["iPhone 15"], timezoneId: "America/New_York" });
  await ctx.route(/nationalmap|exactdn|open-meteo/, r => r.abort()); // no signal
  await ctx.addInitScript(() => { let give = null;
    navigator.geolocation.watchPosition = f => { give = f; return 1; }; navigator.geolocation.clearWatch = () => { give = null; };
    window.fix = (t, la, lo, alt) => give({ timestamp: t, coords: { latitude: la, longitude: lo, altitude: alt, accuracy: 7, altitudeAccuracy: 5 } }); });
  const page = await ctx.newPage(); page.on("pageerror", e => ok(false, "script error " + e));
  const btn = n => page.getByRole("button", { name: n, exact: true }), A = [44.2189, -73.8877], B = [44.2186, -73.8604], t0 = Date.now() - 41 * 6e4;
  const walk = (from, to) => page.evaluate(([A, B, t0, from, to]) => { for (let i = from; i <= to; i++) fix(t0 + i * 6e4, A[0] + (B[0] - A[0]) * i / 40, A[1] + (B[1] - A[1]) * i / 40, 660 + i * 14.7); }, [A, B, t0, from, to]);
  await page.goto(base + "#record"); await btn("Start hike").click(); await page.waitForTimeout(300);
  await walk(0, 20); await page.waitForTimeout(500);
  await page.reload(); await page.waitForTimeout(800);
  ok(await page.evaluate(() => Tracker.hike && Tracker.hike.state === "on" && Tracker.count === 22), "after closing the app halfway, all 21 points are back, plus a gap mark");
  await walk(21, 40); await page.waitForTimeout(300);
  const got = await page.evaluate(() => ({ m: Tracker.sum.metres, up: Tracker.sum.up, tops: Tracker.sum.summits.map(s => s.peak) }));
  ok(Math.abs(got.m - 2177 * 39 / 40) < 40, `distance, without the gap (${got.m.toFixed(0)} m)`);
  ok(got.up > 520 && got.up < 600, `climb (${got.up.toFixed(0)} m)`); ok(got.tops.join() === "cascade", "Cascade counted, Porter not: " + got.tops);
  ok(/Cascade Mountain/.test(await page.locator(".rec-where").textContent()), "the summit is named when they get there");
  ok(await page.evaluate(() => { const d = document.querySelector(".dock").getBoundingClientRect(); return d.height < innerHeight * .55 && document.querySelector("main").scrollWidth <= innerWidth; }), "the dock leaves room for the map, nothing sticks out");
  await btn("Pause").click(); ok(await btn("Resume").isVisible(), "Pause turns into Resume"); await btn("Resume").click();
  await btn("Finish").click(); await btn("Finish and log it").click(); await page.waitForTimeout(500);
  ok(/#log$/.test(page.url()) && /Cascade/.test(await page.locator(".picked").textContent()), "the Log opens with Cascade picked");
  await page.goto(base + "#record"); await btn("Recorded hikes").click(); await page.waitForTimeout(500);
  ok(await page.locator(".rec-row").count() === 1, "the hike is kept in Recorded hikes");
  await btn("Delete").click(); ok(await page.locator(".rec-row").count() === 1, "one tap on Delete only asks"); await btn("Sure?").click(); await page.waitForTimeout(300);
  ok(await page.locator(".rec-row").count() === 0, "the second tap deletes it");
  await browser.close(); server.close(); console.log(fails ? fails + " FAILED" : "ALL GOOD (record)"); process.exit(fails ? 1 : 0);
})();
