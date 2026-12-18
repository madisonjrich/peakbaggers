// "Did the look change?" check for clean-ups that must not change anything you can see.
// Takes the same screenshots every time (fixed clock, fixed "random" numbers, no outside photos) and compares them.
//   node tests/look-test.js save   -> saves the reference pictures (run on the code BEFORE the change)
//   node tests/look-test.js        -> compares against them; lists every picture that differs by even one pixel
// Pictures go to tests/look/ (ignored by git). Uses tall phone screens so whole pages show, not just the top.
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), DIR = path.join(__dirname, "look"), SAVE = process.argv[2] === "save";
const REF = path.join(DIR, "ref"), NOW = path.join(DIR, "now");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  // The tests always run on the made-up demo crew, never the live sheet: serve config.js with no server address.
  if (req.url.startsWith("/js/config.js")) { res.writeHead(200, { "Content-Type": "text/javascript" }); return res.end('var PB_CONFIG = { API_URL: "" };'); }
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
const SCREENS = ["crew", "trips", "person/d-cedar", "person/d-cedar/peaks", "person/d-cedar/patches", "person/d-cedar/trips",
  "person/d-fern", "log", "plan", "planned/demo-plan-1", "planned/demo-plan-1/meals", "planned/demo-plan-1/gear", "map", "scoops", "tripdoc/demo-plan-1"];
// Panels opened by a tap: [name, screen, what to do]
const PANELS = [
  ["plus-menu", "crew", p => p.locator(".log-btn").click()],
  ["peak-card", "person/d-cedar/peaks", p => p.locator(".board .tile").first().click()],
  ["trip-card", "trips", p => p.locator(".trip-tile").first().click()],
  ["scoop-card", "scoops", p => p.locator(".flavor").first().click()],
  ["log-picked", "log", async p => { await p.getByRole("button", { name: "Cliff", exact: true }).click(); await p.fill("#date", "Sept 12 2026"); }],
  ["unsent-strip", "crew", p => p.evaluate(() => { localStorage.setItem("pb.outbox", JSON.stringify([{ id: "x1", me: Data.state.me, action: "saveNote", payload: { note: { id: "n1", text: "" } } }])); App.route(); })],
  ["toast", "trips", p => p.evaluate(() => App.toast("Trip saved."))],
  ["sign-in", "crew", p => p.evaluate(() => { const r = document.getElementById("app"); U.clear(r); SignIn.show(r); })],
  ["join-offer", "trips", p => p.evaluate(() => { const c = Rules.liveClimbs(Data.state)[0], t = Data.state.trips.filter(x => x.id === c.trip)[0];
    Join.offer({ action: "saveTrip", payload: { trip: { id: "new1", start: t.start }, climbs: [{ id: "c-new1", person: Data.state.me, peak: c.peak, date: t.start }] } }, { code: "duplicate", trip: t.id, by: t.created_by }); })],
  ["map-peak", "map", p => p.evaluate(() => { const m = document.querySelector(".leaflet-marker-icon"); if (m) m.click(); })]
];

(async () => {
  fs.mkdirSync(SAVE ? REF : NOW, { recursive: true });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/index.html`;
  const browser = await chromium.launch();
  const shots = [];
  for (const [label, dev] of [["phone", devices["iPhone 15"]], ["tall", { ...devices["iPhone 15"], viewport: { width: 393, height: 2600 } }]]) {
    const ctx = await browser.newContext({ ...dev });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await ctx.addInitScript(() => { let s = 42; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; });
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date("2026-12-11T12:00:00-05:00"));
    const snap = async name => { await page.waitForTimeout(500); const f = `${label}-${name.replace(/\//g, "-")}.png`;
      await page.screenshot({ path: path.join(SAVE ? REF : NOW, f), animations: "disabled", caret: "hide" }); shots.push(f); };
    for (const s of SCREENS) { await page.goto(base + "#" + s); await page.reload(); await snap(s); }
    for (const [name, s, act] of PANELS) { await page.goto(base + "#" + s); await page.reload(); await page.waitForTimeout(300); await act(page); await snap(name); }
    await ctx.close();
  }
  await browser.close(); server.close();
  if (SAVE) return console.log(`Saved ${shots.length} reference pictures in tests/look/ref`);
  const diff = shots.filter(f => !fs.existsSync(path.join(REF, f)) || !fs.readFileSync(path.join(REF, f)).equals(fs.readFileSync(path.join(NOW, f))));
  console.log(diff.length ? `${diff.length} of ${shots.length} pictures CHANGED:\n  ` + diff.join("\n  ") : `ALL SAME (${shots.length} pictures)`);
  process.exitCode = diff.length ? 1 : 0;
})();
