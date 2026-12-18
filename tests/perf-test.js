// Speed check: how long the app takes to open and to draw each screen, in DEMO mode at iPhone size.
// Run: node tests/perf-test.js   (prints a table; nothing is pass/fail, it's for before/after comparisons)
// "Weak signal" = 1.6 Mbit/s down, 150 ms delay (Chrome's "slow 4G"); "slow phone" = the CPU slowed 4x.
// Photos from other websites (Stewart's, map tiles) are blocked so only our own files are measured.
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  // The tests always run on the made-up demo crew, never the live sheet: serve config.js with no server address.
  if (req.url.startsWith("/js/config.js")) { res.writeHead(200, { "Content-Type": "text/javascript" }); return res.end('var PB_CONFIG = { API_URL: "" };'); }
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
const SCREENS = ["crew", "trips", "person/d-cedar", "person/d-cedar/peaks", "person/d-cedar/patches", "person/d-cedar/trips", "log", "plan", "planned/demo-plan-1", "map", "scoops"];
const median = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];

async function open(browser, base, weak) {
  const ctx = await browser.newContext({ ...devices["iPhone 15"] });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  if (weak) await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  let bytes = 0, reqs = 0;
  cdp.on("Network.loadingFinished", e => { bytes += e.encodedDataLength; reqs++; });
  const t0 = Date.now();
  await page.goto(base + "#crew", { waitUntil: "commit" });
  await page.waitForSelector(".crew-tile");
  const shown = Date.now() - t0; // the Crew screen is on screen (photos may still be coming)
  await page.waitForLoadState("load");
  const ready = Date.now() - t0; // everything, photos included
  await page.waitForTimeout(weak ? 4000 : 1500);
  return { ctx, page, shown, ready, bytes, reqs };
}

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/index.html`;
  const browser = await chromium.launch();
  for (const weak of [false, true]) {
    const runs = [];
    for (let i = 0; i < 3; i++) { const o = await open(browser, base, weak); runs.push(o); if (i < 2) await o.ctx.close(); }
    console.log(`${weak ? "Weak signal" : "Fast signal"}, slow phone, first ever open: screen shown ${median(runs.map(r => r.shown))} ms, all loaded ${median(runs.map(r => r.ready))} ms, ` +
      `${runs[2].reqs} files, ${(runs[2].bytes / 1024).toFixed(0)} KB`);
    await runs[2].ctx.close();
  }
  // Drawing each screen (files already on the phone), median of 5, slow phone.
  const { ctx, page } = await open(browser, base, false);
  console.log("Screen draw times (slow phone, median of 5):");
  let total = 0;
  for (const s of SCREENS) {
    const times = [];
    for (let i = 0; i < 5; i++) {
      await page.evaluate(() => { location.hash = "#blank-" + Math.random(); });
      await page.waitForTimeout(50);
      times.push(await page.evaluate(h => { const t = performance.now(); location.hash = "#" + h; App.route(); return performance.now() - t; }, s));
    }
    total += median(times);
    console.log(`  ${s.padEnd(24)} ${median(times).toFixed(1)} ms`);
  }
  console.log(`  ${"all screens".padEnd(24)} ${total.toFixed(1)} ms`);
  await ctx.close(); await browser.close(); server.close();
})();
