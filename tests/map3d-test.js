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
  const eye = () => page.evaluate(() => Object.assign({}, Map3dTop.eye())), away = (a, b) => Math.abs((a - b + 540) % 360 - 180);
  const there = async id => { await page.waitForFunction(id => { const e = Map3dTop.eye(), t = SUMMITS[id]; return e && Math.hypot((e.lat - t[0]) * 111195, (e.lon - t[1]) * 79700) < 200 && !document.querySelector(".m3-going"); }, id); await page.waitForTimeout(2100); };
  const drag = async (x, y, x2, y2, rest) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x2, y2, { steps: 8 }); if (rest) await page.waitForTimeout(150); await page.mouse.up(); };
  await page.evaluate(() => { Data.state.climbs = Data.state.climbs.filter(c => !["algonquin", "gray", "phelps"].includes(c.peak)); }); // the made-up hiker has all 46: take away three
  await page.click("text=View from the top"); await there("marcy");
  await page.screenshot({ path: path.join(OUT, "map3d-top.png") });
  ok(await page.locator(".m3-title b").innerText() === name && await page.locator(".m3-names span").count() > 2, "from the top: names the peak and the others in sight");
  ok(await page.locator(".m3-stand .btn:visible", { hasText: "Hide trees" }).count() === 1, "the trees can be hidden on every summit, open Marcy too");
  // Only summits the signed-in person has hiked
  const own = await page.evaluate(() => { const d = Rules.personStats(Data.state, Data.state.me).done; return { mine: PEAKS.filter(p => d[p.id]).map(p => p.id).sort(), list: [...document.querySelectorAll(".m3-stand option")].map(o => o.value).sort(), grey: [...document.querySelectorAll(".m3-names span")].every(s => s.classList.contains("ghost") !== !!d[PEAKS.find(p => p.short === s.textContent).id]) }; });
  ok(own.mine.length === 43 && own.mine.join() === own.list.join() && own.grey, "only hiked summits can be picked, the other names are grey: " + JSON.stringify(own));
  ok(await page.evaluate(() => [...document.querySelectorAll(".m3-stand button, .m3-stand select")].filter(e => e.offsetParent).every(e => { const r = e.getBoundingClientRect(); return r.height >= 44 && r.top >= 16 && r.left >= 8 && r.right <= innerWidth - 8 && r.bottom <= innerHeight; }) && document.documentElement.scrollWidth <= innerWidth), "from the top: buttons fit, 44 px or more");
  // Side to side is quick and stays level; up and down is slow and settles back to the horizon
  const e0 = await eye(); await drag(330, 250, 80, 290, true); await page.waitForTimeout(500); const e1 = await eye();
  ok(away(e1.bearing, e0.bearing) > 40 && Math.abs(e1.pitch - e0.pitch) < .1, "a sideways drag turns fast and stays level " + JSON.stringify([e0, e1]));
  await drag(200, 200, 200, 330, true); await page.waitForTimeout(700); const e2 = await eye(); ok(Math.abs(e2.pitch - 87) < .1, "a small tilt settles back to the horizon: " + e2.pitch);
  await drag(200, 100, 200, 600, true); await page.waitForTimeout(700); const e3 = await eye(); ok(e3.pitch > 96 && e3.pitch < 106, "a long pull up is slow and stays: " + e3.pitch);
  await drag(200, 450, 200, 70, true); await page.waitForTimeout(700);
  const flick = () => page.evaluate(() => { const b = document.querySelector(".m3-stand"); b.setPointerCapture = () => {}; const send = (t, x) => b.dispatchEvent(new PointerEvent(t, { pointerId: 9, clientX: x, clientY: 250, bubbles: true })); send("pointerdown", 330); for (let x = 320; x >= 230; x -= 10) send("pointermove", x); send("pointerup", 230); delete b.setPointerCapture; });
  const e4 = await eye(); await flick(); const e5 = await eye(); await page.waitForTimeout(1500); const e6 = await eye(); ok(away(e6.bearing, e5.bearing) > 5, "a flick glides on: " + [e4.bearing, e5.bearing, e6.bearing]);
  // A tap on the ground does nothing; a tap on a peak's name stands on that peak
  await page.mouse.click(195, 640); await page.waitForTimeout(300); ok(await page.locator(".m3-title b").innerText() === name, "a tap on the ground near your feet stays put");
  const aim = id => page.evaluate(id => { const e = Map3dTop.eye(), box = document.querySelector(".m3-stand"); const t = SUMMITS[id], way = (Math.atan2((t[1] - e.lon) * .717, t[0] - e.lat) * 180 / Math.PI + 360) % 360; e.bearing = way; e.fov = 20; window.dispatchEvent(new Event("resize")); return new Promise(r => setTimeout(() => { const s = [...box.querySelectorAll(".m3-names span")].find(s => s.textContent === U.peak(id).short); if (!s) return r({ look: Map3dTop.eye(), names: box.querySelector(".m3-names").innerText }); const q = s.getBoundingClientRect(); r([q.left + q.width / 2, q.top + q.height / 2]); }, 700)); }, id);
  const no = await aim("phelps"); ok(Array.isArray(no), "Phelps is named from Marcy, hiked or not: " + JSON.stringify(no));
  if (Array.isArray(no)) { await page.touchscreen.tap(no[0], no[1]); await page.waitForTimeout(1600); ok(await page.locator(".m3-title b").innerText() === name && /Hike Phelps/.test(await page.locator(".toast").innerText()), "a tap on a peak you haven't hiked stays put and says so"); await page.screenshot({ path: path.join(OUT, "map3d-not-yet.png") }); }
  const to = await aim("tabletop");
  ok(Array.isArray(to), "Tabletop is named from Marcy: " + JSON.stringify(to));
  if (Array.isArray(to)) {
    await page.touchscreen.tap(to[0], to[1]); await there("tabletop");
    ok(await page.locator(".m3-title b").innerText() === await page.evaluate(() => U.peak("tabletop").name), "a tap on Tabletop stands on Tabletop");
    ok(await page.locator(".m3-stand .btn:visible", { hasText: "Hide trees" }).count() === 1, "Tabletop has a trees button"); await page.screenshot({ path: path.join(OUT, "map3d-trees.png") });
    await page.click("text=Hide trees"); ok(await page.locator(".m3-stand .btn", { hasText: "Show trees" }).count() === 1, "trees off: the button offers them back"); await page.click("text=Show trees"); ok(await page.locator(".m3-stand .btn", { hasText: "Hide trees" }).count() === 1, "and on again");
    await page.selectOption(".m3-stand select", "marcy"); await there("marcy");
  }
  ok(await page.evaluate(async () => { const l = await (await fetch("data/summitview3/list.json")).json(); return PEAKS.every(p => l[p.id] && l[p.id].cover.length === 360 && l[p.id].see.split(" ").every(o => !o || SUMMITS[o])); }), "every peak has a place to stand and a tree line");
  // You never stand inside a tree: the crown of anything over 1 m above your feet keeps 1.4 m off, on all 46
  const tight = await page.evaluate(async () => { const out = []; for (const p of PEAKS) { const d = await Map3dTrees.load(p.id); d.sets.forEach(l => { for (let i = 0; i < l.length; i += 7) { const off = Math.hypot(l[i], l[i + 2]) - l[i + 4]; if (l[i + 1] + l[i + 3] > 1.1 && off < 1.4) out.push(p.id + " " + off.toFixed(2)); } }); } return out; });
  ok(!tight.length, "no tree stands on top of you: " + tight.slice(0, 5));
  // A bad spot in the height squares is evened out; a real summit is left alone
  const spike = await page.evaluate(() => { const S = 64, d = new Uint8ClampedArray(S * S * 4), put = (x, y, h) => { const o = (y * S + x) * 4, v = h + 32768; d[o] = v >> 8; d[o + 1] = v & 255; d[o + 3] = 255; }, get = (x, y) => d[(y * S + x) * 4] * 256 + d[(y * S + x) * 4 + 1] - 32768; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) put(x, y, 1500 - 20 * Math.hypot(x - 20, y - 20)); put(45, 45, 7964); put(50, 10, -2662); const n = Map3dTiles.smooth(d, S, 500, 280); return [n, get(45, 45) < 900, get(50, 10) > 700, get(20, 20)]; });
  ok(spike.join() === "2,true,true,1500", "spikes and pits in the heights are evened out, summits are not: " + spike);
  await page.click("text=Back to the map"); await page.waitForTimeout(400); const now = await cam();
  ok(Math.abs(now.z - was.z) < .1 && Math.abs(now.pitch - was.pitch) < 2 && now.max === 82, "back to the same place on the map " + JSON.stringify([was, now]));
  // Not hiked: no view on offer
  await page.evaluate(() => { Data.state.climbs = Data.state.climbs.filter(c => c.peak !== "marcy"); }); await page.setViewportSize({ width: 320, height: 640 }); await page.waitForTimeout(500);
  const at2 = await page.evaluate(() => { const m = document.querySelector("#map").map3d, t = SUMMITS.marcy, r = m.getContainer().getBoundingClientRect(); m.jumpTo({ center: [t[1], t[0]], zoom: 11, pitch: 0 }); const q = m.project([t[1], t[0]]); return [q.x + r.left, q.y + r.top - 8]; }); await still();
  await page.touchscreen.tap(at2[0], at2[1]); await page.waitForSelector(".m3-bar"); await page.waitForTimeout(300);
  ok(await page.locator(".m3-bar .btn", { hasText: "Hike it for the view" }).isDisabled() && await page.locator(".m3-bar", { hasText: "View from the top" }).count() === 0 && await page.evaluate(() => [...document.querySelectorAll(".m3-bar .btn")].every(b => b.scrollWidth <= b.clientWidth)), "a peak you haven't hiked offers no view, and the words fit at 320 px");
  await page.screenshot({ path: path.join(OUT, "map3d-not-hiked.png") });
  // Leaving frees it; coming back is still 3D; 2D goes back
  await page.evaluate(() => { location.hash = "#crew"; }); await page.waitForTimeout(800); ok(await page.locator(".maplibregl-map").count() === 0, "3D stops when you leave");
  await page.evaluate(() => { location.hash = "#map"; }); await still(); await page.click("text=2D"); await page.waitForTimeout(400);
  ok(await page.locator(".leaflet-container").count() === 1 && await page.locator(".leaflet-map-pane .peak-icon").count() === 46, "2D shows the flat map again");
  ok(!errors.length, "no errors: " + errors.slice(0, 3));
  await browser.close(); server.close(); console.log(fails ? fails + " FAILED" : "ALL GOOD"); process.exit(fails ? 1 : 0);
})().catch(e => { console.log("FAIL:", e.message.slice(0, 1200)); process.exit(1); });
