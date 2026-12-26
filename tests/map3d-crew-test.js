// Checks the crew's private 3D scenes and placed photos on the 3D map (js/crewfiles.js, js/map3dpins.js, js/map3dscenes.js,
// js/map3dcrew.js, js/map3dphoto.js) with a made-up crew folder and a pretend server: nothing real is in here.
// Run: node tests/map3d-crew-test.js   (screenshots: tests/screenshots/map3d-crew-*.png)
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const ROOT = path.join(__dirname, ".."), OUT = path.join(__dirname, "screenshots");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
let fails = 0, data, ready = true;
const ok = (c, what) => { if (!c) { fails++; console.log("FAIL:", what); } };
fs.mkdirSync(OUT, { recursive: true });
const folder = {}, asked = []; // the pretend Drive folder, and every file the phone asked for

/** A scene file: a WebP picture with packed shapes behind it (the format js/map3dscenes.js reads). */
function sceneFile(webp, at) {
  const parts = []; let size = 0;
  const put = b => { const s = size; parts.push(b); size += b.length; return [s]; };
  const steps = (v, sides, two) => { const n = v.length / sides, out = Buffer.alloc(v.length * (two ? 2 : 1)); for (let c = 0; c < sides; c++) { let last = 0; for (let i = 0; i < n; i++) { const d = v[i * sides + c] - last; last = v[i * sides + c]; out[c * n + i] = d & 255; if (two) out[v.length + c * n + i] = (d >> 8) & 255; } } return put(out); };
  const corners = v => { const out = Buffer.alloc(v.length * 2); let hi = 0; v.forEach((x, i) => { const d = hi - x; out[i] = d & 255; out[v.length + i] = d >> 8; if (x === hi) hi++; }); return put(out); };
  const G = 1000, floor = -150; // hundredths of a metre: a 20 m square of ground, 1.5 m under the phone, and one 1.8 m post
  const ground = { n: 5, k: 12, p: steps([0, floor, 0, -G, floor, -G, G, floor, -G, G, floor, G, -G, floor, G], 3, true), t: steps([32768, 32768, 0, 0, 65535, 0, 65535, 65535, 0, 65535], 2, true), i: corners([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1]) };
  const post = { n: 3, k: 3, p: steps([-40, floor, -300, 40, floor, -300, 0, 30, -300], 3, true), c: steps([200, 40, 40, 0, 200, 40, 40, 0, 240, 90, 60, 0], 4, false), i: corners([0, 1, 2]) };
  const head = Buffer.from(JSON.stringify({ o: at, bear: 0, s: .01, size: 20, ground, groups: [post], trees: [] })), n = Buffer.alloc(4); n.writeUInt32LE(head.length);
  return Buffer.concat([webp, zlib.deflateSync(Buffer.concat([n, head, ...parts]))]);
}
const server = http.createServer((req, res) => {
  const json = o => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url.startsWith("/js/config.js")) { res.writeHead(200, { "Content-Type": "text/javascript" }); return res.end('var PB_CONFIG = { API_URL: "/fake-exec" };'); }
  if (req.url.startsWith("/fake-exec")) {
    let b = ""; req.on("data", x => b += x).on("end", () => { const q = JSON.parse(b);
      if (q.action === "readAll") return json({ ok: true, data });
      if (q.action !== "getCrew3d") return json({ ok: false, code: "gone" });
      asked.push(q.payload.name); const f = folder[q.payload.name]; json(ready && f ? { ok: true, data: f.toString("base64") } : { ok: false, code: "gone", error: "Not there" }); }); return;
  }
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const demo = await browser.newPage(); await demo.goto(base + "?demo=1");
  data = await demo.evaluate(() => JSON.parse(JSON.stringify(DEMO_DATA))); data.serverTime = "2026-12-12T12:00:00Z";
  const paint = (w, h, c, type) => demo.evaluate(([w, h, c, type]) => { const k = document.createElement("canvas"); k.width = w; k.height = h; const g = k.getContext("2d"); g.fillStyle = c; g.fillRect(0, 0, w, h); return k.toDataURL(type).split(",")[1]; }, [w, h, c, type]).then(s => Buffer.from(s, "base64"));
  const HEIGHT = await paint(256, 256, "rgb(131,32,0)", "image/png"), GROUND = await paint(256, 256, "rgb(70,100,60)", "image/png"), WHITE = await paint(256, 256, "#fff", "image/png"); // 131 x 256 + 32 - 32768 = 800 m everywhere
  const marcy = await demo.evaluate(() => SUMMITS.marcy); await demo.close();
  const pics = []; for (let i = 0; i < 12; i++) { const p = await browser.newPage(); pics.push(Buffer.from((await p.evaluate(i => { const k = document.createElement("canvas"); k.width = 40; k.height = 30; const g = k.getContext("2d"); g.fillStyle = `hsl(${i * 30} 60% 50%)`; g.fillRect(0, 0, 40, 30); return k.toDataURL("image/webp"); }, i)).split(",")[1], "base64")); await p.close(); }
  // 12 made-up photos: 11 on Marcy's summit, one across the valley
  const photos = pics.map((_, i) => ({ g: "t", t: "2020-07-0" + (i % 9 + 1) + "T10:00:00", la: marcy[0] + (i === 11 ? .02 : 0), lo: marcy[1], s: i ? "gps" : "peak", w: 400, h: 300, d: 90, see: "algonquin whiteface", a: i === 3 ? [0, 0, 0, 24] : undefined }));
  const scene = (id, photo, peak) => ({ id, tab: id, name: "Made-up " + id, day: "Jul 1, 2020", photo, peak, near: .3, low: -1, stops: [["Everyone", 0, 3, -.5, 6, 0, 10], ["Red post", 0, 3, -.5, 3, 20, 5]] });
  folder["crew3d.json"] = Buffer.from(JSON.stringify({ v: "one", photos, trips: { t: { name: "Test trip", date: "" } }, scenes: [scene("postone", 0, "marcy"), scene("posttwo", 11, null)] }));
  folder["small.json"] = Buffer.from(JSON.stringify(pics.map(p => p.toString("base64"))));
  folder["photos-0.webp"] = Buffer.concat(pics.slice(0, 10)); folder["photos-1.webp"] = Buffer.concat(pics.slice(10));
  folder["scene-postone.webp"] = sceneFile(pics[4], [marcy[1], marcy[0], 900]); folder["scene-posttwo.webp"] = sceneFile(pics[5], [marcy[1], marcy[0] + .02, 900]);

  const ctx = await browser.newContext({ ...devices["iPhone 15"], deviceScaleFactor: 1, serviceWorkers: "block" }), page = await ctx.newPage(); page.setDefaultTimeout(12000);
  const errors = []; page.on("pageerror", e => errors.push(e.message)); page.on("console", m => { if (/Content Security/.test(m.text())) errors.push(m.text()); });
  await ctx.route(/^https:/, r => { const u = r.request().url(), t = /ImageryOnly.*tile\/(\d+)\/(\d+)\//.exec(u); if (!/nationalmap|elevation-tiles|orthos\.its/.test(u)) return r.abort();
    const north = t && +t[1] >= 9 && (+t[2] + 1) / 2 ** +t[1] <= .3599; // USGS sends white past the border (45 degrees north)
    r.fulfill({ status: 200, contentType: "image/png", headers: { "Access-Control-Allow-Origin": "*" }, body: /terrarium/.test(u) ? HEIGHT : north ? WHITE : GROUND }); });
  await page.addInitScript(() => { if (!sessionStorage.once) { sessionStorage.once = 1; localStorage.setItem("pb.token", JSON.stringify("test")); } });
  const M = (f, a) => page.evaluate(`(${f})(document.querySelector("#map").map3d, ${JSON.stringify(a === undefined ? null : a)})`);
  const open3d = async () => { await page.goto(base + "#map"); await page.reload(); await page.click(".leaflet-container"); await page.click("text=3D"); await page.waitForFunction(() => { const m = document.querySelector("#map").map3d; return m && m.loaded(); }); };
  const crewButton = page.locator("[aria-label='Crew photos and figures']");

  // The folder isn't there: a plain 3D map
  ready = false; await open3d(); await page.waitForTimeout(700);
  ok(await crewButton.count() === 0 && await page.locator(".m3-pin, .m3-flag").count() === 0, "no folder yet: the 3D map shows without the crew");
  // It is
  ready = true; await open3d(); await crewButton.waitFor();
  ok(await page.locator(".m3-pin, .m3-flag").count() === 0, "the whole-map view stays about the peaks: no pins");
  ok(!asked.some(n => /photos-|scene-/.test(n)), "big files aren't downloaded until they're needed: " + asked);
  await M((m, c) => m.jumpTo({ center: [c[1], c[0]], zoom: 14, pitch: 50, bearing: 0 }), marcy); await page.waitForSelector(".m3-pin"); await page.waitForTimeout(700);
  const labels = await page.locator(".m3-pin, .m3-flag button").evaluateAll(l => l.map(b => b.getAttribute("aria-label")));
  ok(labels.some(l => l === "11 photos") && labels.includes("Made-up postone, in 3D"), "zoomed in: photos at one spot share a pin with a count, scenes get a yellow pin: " + labels);
  ok(await page.locator(".m3-switches button").evaluateAll(l => l.every(b => b.getBoundingClientRect().width >= 44 && b.getBoundingClientRect().height >= 44)), "buttons are 44 px or more");
  const clash = await page.evaluate(() => { const a = document.querySelector("[aria-label='Crew photos and figures']").getBoundingClientRect(), b = document.querySelector(".maplibregl-ctrl-top-right").getBoundingClientRect(); return a.bottom > b.top; });
  ok(!clash, "the compass sits under the crew button");
  await crewButton.click(); ok(await page.locator(".m3-pin").count() === 0, "the crew button hides them"); await crewButton.click(); await page.waitForSelector(".m3-pin");
  await page.screenshot({ path: path.join(OUT, "map3d-crew-pins.png") });

  // Walk around a scene
  await page.locator(".m3-flag button").first().click(); await page.waitForFunction(() => document.querySelector(".m3-who").textContent === "Everyone"); await page.waitForTimeout(2800);
  await page.screenshot({ path: path.join(OUT, "map3d-crew-scene.png") });
  const o = await page.evaluate(() => Map3dScenes.onPeak("marcy").data.o);
  ok(Math.abs(o[2] - 801.5) < .05, "the scene is set on the map's own ground (800 m + the phone at 1.5 m), not at its stored height: " + o[2]);
  const red = await page.evaluate(() => new Promise(r => { const m = document.querySelector("#map").map3d; m.once("render", () => { const g = m.painter.context.gl, w = g.drawingBufferWidth, t = g.drawingBufferHeight, p = new Uint8Array(w * t * 4); g.readPixels(0, 0, w, t, g.RGBA, g.UNSIGNED_BYTE, p); let n = 0; for (let i = 0; i < p.length; i += 4) if (p[i] > 180 && p[i + 1] < 110 && p[i + 2] < 90) n++; r(n); }); m.triggerRepaint(); }));
  ok(red > 100, "the figure (a red post) is drawn: " + red + " red dots");
  ok(await page.locator(".tabs").isHidden() && await page.evaluate(() => document.querySelector(".m3-shut").getBoundingClientRect().top >= 16), "close-up views get the whole screen, controls clear of the status bar");
  await page.click("[aria-label='Next person']"); ok(await page.locator(".m3-who").innerText() === "Red post", "the arrow goes to the next person");
  await page.selectOption(".m3-panel select", "posttwo"); await page.waitForFunction(() => document.querySelector(".m3-who").textContent === "Everyone"); ok(await page.locator(".m3-title b").innerText() === "Made-up posttwo", "the list goes to another scene");
  // Its photo, then the next one
  await page.waitForTimeout(400); await page.click("text=See the photo"); await page.waitForFunction(() => document.querySelector(".m3-photo").style.visibility === ""); await page.waitForTimeout(1900);
  ok(await page.locator(".m3-count").innerText() === "12 of 12", "the scene's photo opens"); await page.click("[aria-label='Next photo']"); await page.waitForTimeout(1200); ok(await page.locator(".m3-count").innerText() === "1 of 12", "next photo, round to the first");
  await page.screenshot({ path: path.join(OUT, "map3d-crew-photo.png") });
  ok(await page.evaluate(() => { const i = document.querySelector(".m3-photo").getBoundingClientRect(), p = document.querySelector(".m3-panel").getBoundingClientRect(); return i.left >= 0 && i.right <= innerWidth && i.bottom <= p.top + 1 && p.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth; }), "the photo fits above its panel");
  await page.click("text=Back to the map"); await page.waitForTimeout(500);
  ok(await page.locator(".tabs").isVisible() && await M(m => m.getZoom() > 13.8 && m.getZoom() < 14.2 && m.getMaxPitch() === 82), "back to the same place, menu back");
  // A peak with a scene offers it
  await page.evaluate(() => { const m = document.querySelector("#map").map3d; m.jumpTo({ center: [SUMMITS.marcy[1], SUMMITS.marcy[0]], zoom: 11, pitch: 0 }); }); await page.waitForTimeout(700);
  const at = await M((m, c) => { const q = m.project([c[1], c[0]]); return [q.x, q.y - 8]; }, marcy); await page.touchscreen.tap(at[0], at[1]); await page.waitForSelector(".m3-bar");
  ok(await page.getByRole("button", { name: "The crew in 3D" }).count() === 1, "a peak with a scene offers it");
  // Kept on the phone, until sign-out
  const before = asked.length; await open3d(); await crewButton.waitFor(); await M((m, c) => m.jumpTo({ center: [c[1], c[0]], zoom: 14, pitch: 50 }), marcy); await page.waitForSelector(".m3-pin img[src]");
  ok(asked.slice(before).join() === "crew3d.json", "the second time only the lists are asked for: " + asked.slice(before));
  // The Canadian border: white squares never reach the map
  await M(m => m.jumpTo({ center: [-73.9, 45.3], zoom: 10, pitch: 0 })); await page.waitForTimeout(1500);
  const px = await page.evaluate(() => new Promise(r => { const m = document.querySelector("#map").map3d; m.once("render", () => { const g = m.painter.context.gl, p = new Uint8Array(4); g.readPixels(g.drawingBufferWidth / 2, g.drawingBufferHeight / 2, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); r([...p]); }); m.triggerRepaint(); }));
  ok(px[0] < 200, "north of the border shows the satellite picture, not white: " + px);
  await M(m => m.jumpTo({ zoom: 3 })); ok(await M(m => m.getZoom() < 6.5), "zooms out to the whole region: " + await M(m => m.getZoom()));
  page.once("dialog", d => d.accept()); await page.evaluate(() => { location.hash = "#person/" + Data.state.me; }); await page.click("text=Sign out of this phone"); await page.waitForTimeout(500);
  ok(!(await page.evaluate(() => caches.keys())).includes("pb-3d"), "signing out takes the files off the phone");
  ok(!errors.length, "no errors: " + errors.slice(0, 3));
  await browser.close(); server.close(); console.log(fails ? fails + " FAILED" : "ALL GOOD"); process.exit(fails ? 1 : 0);
})().catch(e => { console.log("FAIL:", e.message.slice(0, 1200)); process.exit(1); });
