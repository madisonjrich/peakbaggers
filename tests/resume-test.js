// Coming back to the app fetches the crew's latest from the sheet (js/app.js resumeRefresh).
// A pretend server (made-up demo data) answers instead of Apps Script. Checks:
// 1. switching back to the app asks the server again and a new trip shows up on the Trips list;
// 2. it doesn't ask again within a minute;
// 3. on the Log screen it does not redraw (what you typed stays).
// Run: node tests/resume-test.js
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  if (req.url.startsWith("/js/config.js")) { res.writeHead(200, { "Content-Type": "text/javascript" }); return res.end('var PB_CONFIG = { API_URL: "/fake-exec" };'); }
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});

let data; // the made-up crew (js/demo-data.js), as the server would send it
let fails = 0, reads = 0;
const ok = (c, what) => { if (!c) { fails++; console.log("FAIL:", what); } else console.log("ok:", what); };

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch();
  const demo = await browser.newPage();
  await demo.goto(base + "?demo=1");
  data = await demo.evaluate(() => JSON.parse(JSON.stringify(DEMO_DATA)));
  data.serverTime = "2026-12-12T12:00:00Z";
  await demo.close();
  const page = await (await browser.newContext({ ...devices["iPhone 13"] })).newPage();
  await page.route("**/fake-exec", route => {
    const body = JSON.parse(route.request().postData() || "{}");
    if (body.action === "readAll") reads++;
    route.fulfill({ contentType: "application/json", body: JSON.stringify(body.action === "readAll" ? { ok: true, data } : { ok: true }) });
  });
  await page.addInitScript(() => { localStorage.setItem("pb.token", JSON.stringify("test")); });
  const hidden = v => page.evaluate(v => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => v });
    document.dispatchEvent(new Event("visibilitychange"));
  }, v);
  const skipMinute = () => page.evaluate(() => { const n = Date.now; Date.now = () => n() + 61000; });

  await page.goto(base + "#trips");
  await page.waitForTimeout(800);
  const startReads = reads;
  ok(startReads === 1, "app reads the sheet once at start (" + startReads + ")");

  // Someone else logs a trip while the app sits in the background.
  data.trips.push({ ...data.trips[0], id: "t-new", title: "Brand new resume trip", start: "2026-12-12" });
  data.climbs.push({ id: "c-new", trip: "t-new", person: data.me, peak: "marcy", date: "2026-12-12", deleted: "" });
  await skipMinute();
  await hidden(true); await hidden(false);
  await page.waitForTimeout(800);
  ok(reads === startReads + 1, "switching back reads the sheet again");
  ok(await page.getByText("Brand new resume trip").count() > 0, "the new trip shows on the Trips list without a restart");

  await hidden(true); await hidden(false);
  await page.waitForTimeout(500);
  ok(reads === startReads + 1, "no second read within a minute");

  // On the Log screen: a refresh must not wipe what is typed.
  await page.goto(base + "#log"); await page.waitForTimeout(800);
  const box = page.locator("input[type=text], textarea").first();
  await box.fill("half typed");
  await page.evaluate(() => /** @type {HTMLElement} */ (document.activeElement).blur());
  data.trips.push({ ...data.trips[0], id: "t-new2", title: "Another" });
  const r0 = reads;
  await skipMinute();
  await hidden(true); await hidden(false);
  await page.waitForTimeout(800);
  ok(reads === r0 + 1, "Log screen still fetches the latest");
  ok(await page.locator("input[type=text], textarea").first().inputValue() === "half typed", "Log screen is not redrawn (typing kept)");

  await browser.close(); server.close();
  console.log(fails ? fails + " FAILED" : "resume test passed");
  process.exit(fails ? 1 : 0);
})();
