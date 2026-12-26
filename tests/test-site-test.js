// Checks the test site (tools/build-test-site.js) at iPhone size: marked TEST everywhere, and never talking to the live server.
// Run: node tests/test-site-test.js   (screenshots: tests/screenshots/test-site-*.png)
const { chromium, devices } = require("playwright");
const { execFileSync } = require("child_process");
const http = require("http"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, ".."), DIST = path.join(ROOT, "dist"), OUT = path.join(__dirname, "screenshots");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".woff2": "font/woff2" };
const VERSION = /PB_VERSION = (\d+)/.exec(fs.readFileSync(path.join(ROOT, "js/update.js"), "utf8"))[1];
let fails = 0;
const ok = (c, what) => { if (!c) { fails++; console.log("FAIL:", what); } };
fs.mkdirSync(OUT, { recursive: true });
execFileSync("node", [path.join(ROOT, "tools/build-test-site.js")]);

ok(fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").includes('"pb-v' + VERSION + '"'), "sw.js and js/update.js carry the same version number");

// Which server each address gets. LIVE only for the crew's site and the iPhone app; anything else must never get it.
const cfg = (hostname, protocol) => { const c = { location: { hostname, protocol } }; vm.runInNewContext(fs.readFileSync(path.join(DIST, "js/config.js"), "utf8"), c); return c.PB_CONFIG.API_URL; };
const live = cfg("madisonjrich.github.io", "https:");
ok(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(live), "the crew's site gets the live server");
ok(cfg("localhost", "capacitor:") === live, "the iPhone app gets the live server");
const test = cfg("peakbaggers-test.example.workers.dev", "https:");
ok(test === "" || /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(test), "the TEST address looks right");
for (const h of ["peakbaggers-test.example.workers.dev", "localhost", "127.0.0.1", "madisonjrich.github.io.evil.com"]) ok(cfg(h, "https:") !== live, h + " never gets the live server");

const server = http.createServer((req, res) => {
  const f = path.join(DIST, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["iPhone 15"] }), page = await ctx.newPage(), google = [];
  page.on("request", r => { if (/script\.google/.test(r.url())) google.push(r.url()); });
  await ctx.route(/^https:/, r => r.abort());
  for (const s of ["crew", "trips", "log", "map", "scoops"]) {
    await page.goto(base + "?demo=1#" + s); await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, "test-site-" + s + ".png") });
    const r = await page.evaluate(() => ({ tag: getComputedStyle(document.querySelector(".tabs"), "::before").content, wide: document.documentElement.scrollWidth > innerWidth }));
    ok(r.tag === '"TEST ' + VERSION + '"', s + ": shows the TEST tag"); ok(!r.wide, s + ": no sideways scrolling");
  }
  ok(await page.title() === "TEST Peak Baggers", "the page's name says TEST");
  const sw = await page.evaluate(async () => { // (the app itself only registers it on https)
    const reg = await navigator.serviceWorker.register("sw.js");
    await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(r, 15000))]);
    return reg.active ? caches.keys() : [];
  });
  ok(sw.some(k => /^pb-test-/.test(k)), "every file on the offline list exists (the offline copy installed): " + sw);
  ok(google.length === 0, "made-up hikers (?demo=1): talks to no Google server: " + google);
  if (test) { // the first screen: sign in (nothing is really sent: every https request is stopped above)
    await page.goto(base); await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, "test-site-signin.png") });
    ok(await page.evaluate(() => { const h = document.querySelector("h1"); return !!h && getComputedStyle(h, "::after").content === '"TEST"'; }), "sign-in screen: shows the TEST tag");
    await page.fill("input", "someone@example.com"); await page.click("text=Email me a code"); await page.waitForTimeout(800);
    ok(google.length > 0 && google.every(u => u === test), "signing in asks the test server and nothing else: " + google);
  }
  await browser.close(); server.close();
  console.log(fails ? fails + " FAILED" : "ALL GOOD"); process.exit(fails ? 1 : 0);
})();
