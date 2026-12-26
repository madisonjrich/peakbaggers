// A new version on the website reaches an app that is already open (js/update.js). Run: node tests/update-test.js
// 1. coming back to the app: it starts over by itself and shows the new number; 2. not on the Log, where someone is filling something in,
// but at the next change of screen; 3. the very first visit doesn't start over.
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".woff2": "font/woff2" };
let version = 9001, fails = 0;
const ok = (c, what) => { if (!c) { fails++; console.log("FAIL:", what); } else console.log("ok:", what); };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  let b = fs.readFileSync(f);
  if (f.endsWith("sw.js")) b = String(b).replace(/pb-v\d+(?=";)/, "pb-v" + version);
  if (f.endsWith("update.js")) b = String(b).replace(/PB_VERSION = \d+/, "PB_VERSION = " + version);
  if (f.endsWith("app.js")) b = String(b).replace('location.protocol === "https:"', "true"); // the app only does this on https
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); res.end(b);
});
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port + "/?demo=1", browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["iPhone 13"] }), page = await ctx.newPage();
  await ctx.route(/^https:/, r => r.abort());
  let loads = 0; page.on("load", () => loads++);
  const shown = v => page.waitForFunction(v => { const e = document.querySelector(".app-version"); return e && e.textContent === "Version " + v; }, v, { timeout: 15000 }).then(() => true, () => false);
  const now = () => page.evaluate(() => PB_VERSION);
  const back = async () => { for (const v of [true, false]) await page.evaluate(v => { Object.defineProperty(document, "hidden", { configurable: true, get: () => v }); document.dispatchEvent(new Event("visibilitychange")); }, v); };
  const arrived = v => page.waitForFunction(async v => { const k = await caches.keys(); return k.includes("pb-v" + v) && !k.includes("pb-v" + (v - 1)); }, v, { timeout: 15000 });

  await page.goto(base + "#crew"); ok(await shown(9001), "the Crew page shows the version number");
  await arrived(9001); await page.waitForTimeout(1500); ok(loads === 1, "the first visit doesn't start over (" + loads + " load)");
  version = 9002; await back(); ok(await shown(9002), "back in the app: it starts over with the new version");
  await page.waitForTimeout(1500); ok(loads === 2, "once, not again and again (" + loads + " loads)");

  await page.evaluate(() => { location.hash = "#log"; }); await page.waitForTimeout(500);
  version = 9003; await back(); await arrived(9003); await page.waitForTimeout(1500);
  ok(await now() === 9002, "on the Log it waits");
  await page.evaluate(() => { location.hash = "#crew"; }); ok(await shown(9003), "and starts over at the next change of screen");
  await browser.close(); server.close();
  console.log(fails ? fails + " FAILED" : "ALL GOOD"); process.exit(fails ? 1 : 0);
})();
