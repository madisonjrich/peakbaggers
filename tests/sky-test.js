// Checks the weather on the map (js/sky*.js): the NOAA file reader, the rules for clear / above / maybe / in cloud, and the panel on
// the flat and the 3D map at iPhone size, with made-up forecast files and radar squares. Run: node tests/sky-test.js
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
let fails = 0;
const ok = (c, what) => { if (!c) { fails++; console.log("FAIL:", what); } };

// ---- The reader, on a real NOAA grid (cloud water at 850 hPa, Dec 20 2026 12 UTC). The right answers come from ECMWF's eccodes.
const box = {}; vm.createContext(box);
for (const f of ["data/peaks.js", "data/summits.js", "js/skygrib.js", "js/skyseen.js", "js/skymodel.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), box);
const run = code => vm.runInContext(code, box);
box.bytes = new Uint8Array(fs.readFileSync(path.join(__dirname, "fixtures/hrrr-clmr850-2026122012.grib2")));
const cut = run("SkyGrib.decode(bytes, { i0: 1200, i1: 1400, j0: 600, j1: 700 })");
let sum = 0, wet = 0; cut.forEach(v => { sum += v; if (v > 0) wet++; });
ok(cut.length === 20000 && Math.abs(sum - .08833) < 1e-6 && wet === 2213 && Math.abs(cut[75 * 200 + 179] - .00023) < 1e-9 && Math.abs(cut[76 * 200 + 178] - .00022) < 1e-9, "reader: same numbers as eccodes");
const c = run("SkyGrib.cell(44.18904907807624, -74.00543290073745)"); ok(Math.abs(c[0] - 1520) < .01 && Math.abs(c[1] - 820) < .01, "reader: a place lands on its own 3 km square: " + c);
box.bad = box.bytes.slice(); box.bad[0] = 0; let threw = false; try { run("SkyGrib.decode(bad, SkyModel.BOX)"); } catch (e) { threw = true; } ok(threw, "reader: a file it doesn't know is an error, not a guess");

// ---- The rules. cloudy = which of the 7 levels hold thick cloud.
run(`function sky(cloudy, ahead, snow) { var B = SkyModel.BOX, n = (B.i1 - B.i0) * (B.j1 - B.j0), g = {};
  SkyModel.LEVELS.forEach(function (l) { g["CLMR " + l + " mb"] = new Float32Array(n).fill(cloudy.indexOf(l) >= 0 ? 3e-4 : 0); g["CIMIXR " + l + " mb"] = new Float32Array(n); });
  g["RWMR 850 mb"] = new Float32Array(n); g["SNMR 850 mb"] = new Float32Array(n).fill(snow || 0);
  return SkyModel.hourOf(ahead * 3600000, 0, [540, 762, 988, 1220, 1457, 1701, 1949], g, true); }
  function say(id, s) { var c = SkyModel.judge(s, PEAKS.filter(function (p) { return p.id === id; })[0]); return c.state + (c.why ? "/" + c.why : ""); }`);
const says = (code, want, what) => { const got = run(code); ok(got === want, what + ": " + got); };
says(`say("marcy", sky([], 3))`, "clear", "no cloud = clear view");
says(`say("marcy", sky([850, 825, 800], 3))`, "cloud", "cloud at 4,800 to 6,400 ft: Marcy (5,344 ft) is in it");
says(`say("couchsachraga", sky([825, 800], 3))`, "clear", "and Couchsachraga (3,820 ft) is under it, with a view");
says(`say("marcy", sky([950, 925, 900], 1))`, "above", "valley cloud up to 3,200 ft: Marcy stands above it");
says(`say("marcy", sky([950, 925, 900], 4))`, "maybe/below", "above the clouds is only promised for the next 2 hours");
says(`say("marcy", sky([850, 825, 800], 9))`, "maybe/cloud", "in cloud is only promised for the next 6 hours");
says(`say("marcy", sky([], 3, 1e-3))`, "maybe/snow", "heavy snow in the air takes the view");
ok(run(`SkyModel.cover(sky([850], 3), 1457)`) === 1 && run(`SkyModel.cover(sky([850], 3), 900)`) === 0, "share in cloud by height");
says(`new Date(SkyModel.runs(Date.UTC(2026, 9, 3, 12), Date.UTC(2026, 9, 2, 15, 30))[0]).toISOString()`, "2026-10-02T12:00:00.000Z", "past 18 hours ahead it takes the last run that reaches 48");
says(`SkyModel.fileFor(Date.UTC(2026, 0, 1, 23), Date.UTC(2026, 0, 2, 4))`, "https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20260101/conus/hrrr.t23z.wrfprsf05.grib2", "file name");

const report = (codes, ft) => JSON.stringify({ last_ob: { utc_valid: new Date(Date.now() - 6e5).toISOString(), "skycover[code]": codes, "skylevel[ft]": ft } });
const seen = (codes, ft) => run(`SkySeen.read(${report(codes, ft)}, "x", 1742)`);
ok(seen(["SCT", "OVC", null], [800, 1500, null]).ceiling === 3242 && /overcast at 3,200 ft/.test(seen(["OVC"], [1500]).text), "airport: the ceiling counts from the airport's own ground");
ok(seen(["CLR"], [null]).ceiling === null && /no cloud below 14,000 ft/.test(seen(["CLR"], [null]).text) && seen([null], [null]) === null, "airport: clear sky and no report are different things");

// ---- A made-up forecast file: every grid is one number everywhere
function grid(value) {
  const len = [16, 21, 81, 34, 21, 6, 5, 4], b = Buffer.alloc(len.reduce((a, n) => a + n)); b.write("GRIB"); b[7] = 2; b.writeUInt32BE(b.length, 12);
  let at = 16; const sec = (n, size) => { b.writeUInt32BE(size, at); b[at + 4] = n; const s = at; at += size; return s; };
  sec(1, 21); const s3 = sec(3, 81); b.writeUInt16BE(30, s3 + 12); b.writeUInt32BE(1799, s3 + 30); b.writeUInt32BE(1059, s3 + 34); b[s3 + 64] = 0x40;
  sec(4, 34); const s5 = sec(5, 21); b.writeFloatBE(value, s5 + 11); const s6 = sec(6, 6); b[s6 + 5] = 255; sec(7, 5); b.write("7777", at); return b;
}
const LEVELS = [800, 825, 850, 875, 900, 925, 950], parts = [];
LEVELS.forEach(l => { parts.push(["CLMR", l, l <= 850 ? 3e-4 : 0], ["CIMIXR", l, 0], ["RWMR", l, 0], ["SNMR", l, 0], ["HGT", l, { 850: 1457 }[l] || 0]); });
const file = Buffer.concat(parts.map(p => grid(p[2]))), one = grid(0).length, idx = parts.map((p, i) => `${i + 1}:${i * one}:d=x:${p[0]}:${p[1]} mb:3 hour fcst:`).concat(`${parts.length + 1}:${file.length}:d=x:END:x:`).join("\n");

const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (req.url.startsWith("/js/config.js")) { res.writeHead(200, { "Content-Type": "text/javascript" }); return res.end('var PB_CONFIG = { API_URL: "" };'); }
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const ctx = await browser.newContext({ ...devices["iPhone SE"], deviceScaleFactor: 1, serviceWorkers: "block" }), page = await ctx.newPage(); page.setDefaultTimeout(15000);
  const errors = [], radar = new Set(); let sky = report(["CLR"], [null]), down = false, files = 0;
  page.on("pageerror", e => errors.push(e.message)); page.on("console", m => { if (/Content Security/.test(m.text())) errors.push(m.text()); });
  const png = Buffer.from(await page.evaluate(() => { const k = document.createElement("canvas"); k.width = k.height = 256; const g = k.getContext("2d"); g.fillStyle = "rgb(128,24,0)"; g.fillRect(0, 0, 256, 256); return k.toDataURL("image/png").split(",")[1]; }), "base64");
  const open = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "range" };
  await ctx.route(/^https:/, r => {
    const u = r.request().url(), range = /bytes=(\d+)-(\d+)/.exec(r.request().headers().range || "");
    if (/noaa-hrrr/.test(u)) {
      if (down) return r.abort(); if (u.endsWith(".idx")) return r.fulfill({ status: 200, headers: open, body: idx });
      files++; return range ? r.fulfill({ status: 206, headers: open, body: file.subarray(+range[1], +range[2] + 1) }) : r.fulfill({ status: 200, headers: open });
    }
    if (/n0q_0\.json/.test(u)) return down ? r.abort() : r.fulfill({ status: 200, headers: open, contentType: "application/json", body: JSON.stringify({ meta: { valid: new Date(Math.floor(Date.now() / 3e5) * 3e5 - 3e5).toISOString() } }) });
    if (/current\.py/.test(u)) return r.fulfill({ status: 200, headers: open, contentType: "application/json", body: sky });
    const m = /USCOMP-N0Q-(\d+)\//.exec(u); if (m) radar.add(m[1]);
    return /nationalmap|elevation-tiles|orthos\.its|mesonet/.test(u) ? r.fulfill({ status: 200, contentType: "image/png", headers: open, body: png }) : r.abort(); // Open-Meteo stays silent: the heights then come from the file
  });
  const text = s => page.locator(s).innerText();
  /** Everything to tap is 44 px or more, inside the screen, clear of the blur at the top, and nothing scrolls sideways. */
  const fits = () => page.evaluate(() => [...document.querySelectorAll(".sky-panel button, .sky-ladder button, .sky-open")].filter(e => e.offsetParent).every(e => { const r = e.getBoundingClientRect(); return r.height >= 44 && r.width >= 43 && r.top >= 16 && r.left >= 8 && r.right <= innerWidth - 8; }) && document.documentElement.scrollWidth <= innerWidth);

  await page.goto(`http://127.0.0.1:${server.address().port}/#map`); await page.waitForSelector(".sky-open"); await page.waitForTimeout(800);
  ok(!files && !radar.size, "nothing is downloaded until the weather is opened");
  await page.click(".sky-open"); await page.waitForSelector(".sky-counts button");
  const all = await text(".sky-counts"); ok(/In cloud/.test(all) && /Clear view/.test(all), "flat: counts: " + all.replace(/\s+/g, " "));
  ok(await page.locator(".peak-marker .sky-cloud").count() > 5 && await page.locator(".peak-marker .sky-clear").count() > 5 && !await page.locator(".peak-marker .bagged").count(), "flat: every peak is its weather symbol");
  ok(/^Today|^Tomorrow/.test(await text(".sky-time b")) && /Forecast, NOAA \d+ [AP]M run/.test(await text(".sky-time span")), "flat: says it's a forecast and which run: " + await text(".sky-time"));
  ok(await fits(), "flat: buttons fit a small phone");
  ok(await page.locator(".leaflet-sky-pane img").count() === 1, "flat: the cloud layer is on");
  const before = await page.locator(".leaflet-sky-pane img").getAttribute("src"); await page.click('.sky-ladder button:has-text("3,500")'); ok(await page.locator(".leaflet-sky-pane img").getAttribute("src") !== before, "flat: another height, another cloud picture");
  await page.locator(".sky-panel input").fill("30"); await page.waitForFunction(() => /Rough forecast/.test(document.querySelector(".sky-time span").textContent));
  ok(!/In cloud/.test(await text(".sky-counts")) && /Maybe/.test(await text(".sky-counts")), "30 hours ahead: rough, and cloud is only a maybe");
  await page.locator(".sky-panel input").fill("0"); await page.waitForFunction(() => /^Forecast/.test(document.querySelector(".sky-time span").textContent) && document.querySelector(".sky-counts button"));

  await page.locator(".map-chips .chip").last().click(); // a hiker with peaks left to do
  await page.click('.sky-counts button:has-text("In cloud")'); await page.waitForSelector(".sky-row");
  const rows = await page.locator(".sky-row").count(); ok((await page.locator(".sky-row .sky-say").allInnerTexts()).every(t => t === "In cloud"), "list: starts on what you tapped");
  await page.click('.sky-chips button:has-text("All")'); ok(await page.locator(".sky-row").count() === 46 && rows < 46, "list: all 46");
  await page.click('.sky-chips button:has-text("Not bagged")'); const todo = await page.locator(".sky-row").count(); ok(todo > 0 && todo < 46, "list: not bagged yet: " + todo);
  ok(await page.evaluate(() => { const s = document.querySelector(".sky-sheet"); return s.scrollWidth <= s.clientWidth; }), "list: no sideways scrolling");
  await page.locator(".sky-row").first().click(); await page.waitForSelector(".sky-slice svg"); await page.click('button:has-text("Load the next 6 hours")'); await page.waitForFunction(() => document.querySelectorAll(".sky-hours button").length >= 7);
  ok(await page.locator(".sky-hours").evaluate(e => e.scrollWidth <= e.clientWidth), "peak: the hours wrap");
  for (let i = 0; i < 2; i++) await page.locator(".veil").last().click({ position: { x: 160, y: 20 } }); // tap above a sheet closes it

  await page.click('[data-tab=radar]'); await page.waitForSelector(".sky-roll");
  ok(/Radar at \d+:\d\d/.test(await text(".sky-time b")) && /Seen \d+ min ago/.test(await text(".sky-time span")), "radar: says when it was seen: " + await text(".sky-time"));
  ok(radar.size === 12 && !await page.locator(".peak-marker .sky-cloud").count() && !await page.locator(".sky-ladder").isVisible() && !await page.locator('.leaflet-sky-pane img[src^="data:"]').count(), "radar: 12 pictures, and no forecast mixed in");
  ok(await fits(), "radar: buttons fit"); const at = await text(".sky-time b"); await page.click(".sky-play"); await page.waitForTimeout(700); ok(await text(".sky-time b") !== at, "radar: plays"); await page.click(".sky-play");
  await page.click(".sky-close"); ok(!await page.locator(".sky-panel").count() && await page.locator(".peak-marker .bagged").count() > 0 && !await page.locator(".leaflet-sky-pane img").count(), "closing brings the hiker's peaks back");

  sky = report(["OVC"], [1500]); await page.evaluate(() => { const real = Date.now; Date.now = () => real() + 6 * 60000; }); await page.click(".sky-open"); await page.click("[data-tab=views]"); await page.waitForFunction(() => /overcast at 3,200 ft/.test((document.querySelector(".sky-seen") || {}).textContent));
  ok(!/Clear view/.test(await text(".sky-counts")) && await fits(), "an overcast airport overrules clear views: " + (await text(".sky-counts")).replace(/\s+/g, " ")); await page.click(".sky-close");
  down = true; await page.evaluate(() => { SkyModel.forget(); }); await page.click(".sky-open"); await page.waitForSelector(".sky-again");
  ok(/didn't load/.test(await text(".sky-counts")), "no signal: says so"); down = false; await page.click(".sky-again"); await page.waitForSelector(".sky-counts button"); ok(true, "");

  await page.click("text=3D"); await page.waitForFunction(() => { const m = document.querySelector("#map").map3d; return m && m.getLayer("sky-cloud"); }, null, { timeout: 30000 });
  ok(await page.locator(".sky-counts button").count() > 0 && await fits(), "3D: the panel is still open, and fits");
  await page.click("[data-tab=radar]"); await page.waitForFunction(() => { const m = document.querySelector("#map").map3d; return !m.getLayer("sky-cloud") && m.getStyle().layers.filter(l => /^radar-/.test(l.id)).length === 12; });
  await page.click(".sky-close"); ok(await page.evaluate(() => { const m = document.querySelector("#map").map3d; return !m.getStyle().layers.some(l => /^(radar|sky)-/.test(l.id)) && m.getPaintProperty("photo", "raster-brightness-max") === 1; }), "3D: closing leaves the map as it was");

  ok(!errors.length, "no errors: " + errors.join(" | "));
  await browser.close(); server.close(); console.log(fails ? fails + " failed" : "sky: all passed"); process.exit(fails ? 1 : 0);
})().catch(e => { console.log("FAIL:", e.message); process.exit(1); });
