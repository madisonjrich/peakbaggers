// Checks the camera view (js/sight.js, js/sightmath.js) at iPhone size, with a drawn picture for a camera and made-up sensor readings.
// Run: node tests/sight-test.js   (screenshots: tests/screenshots/sight-*.png)
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, ".."), OUT = path.join(__dirname, "screenshots");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
let fails = 0;
const ok = (c, what) => { if (!c) { fails++; console.log("FAIL:", what); } };
fs.mkdirSync(OUT, { recursive: true });
const RAD = Math.PI / 180, half = a => ((a + 180) % 360 + 360) % 360 - 180;

/** The browser's three angles for a phone whose camera points this way (the reverse of SightMath.pose, by WebKit's own formulas). side: 90 = held sideways. */
function angles(yaw, pitch, roll, side = 0) {
  const y = yaw * RAD, p = pitch * RAD, r = (roll + side) * RAD;
  const look = [Math.sin(y) * Math.cos(p), Math.cos(y) * Math.cos(p), Math.sin(p)], level = [Math.cos(y), -Math.sin(y), 0], over = [-Math.sin(y) * Math.sin(p), -Math.cos(y) * Math.sin(p), Math.cos(p)];
  const X = level.map((v, i) => v * Math.cos(r) + over[i] * Math.sin(r)), Y = level.map((v, i) => -v * Math.sin(r) + over[i] * Math.cos(r)), Z = look.map(v => -v);
  let a, b, g;
  if (Z[2] > 0) { a = Math.atan2(-Y[0], Y[1]); b = Math.asin(Y[2]); g = Math.atan2(-X[2], Z[2]); }
  else { a = Math.atan2(Y[0], -Y[1]); b = -Math.asin(Y[2]); b += b >= 0 ? -Math.PI : Math.PI; g = Math.atan2(X[2], -Z[2]); }
  return { alpha: (a / RAD + 360) % 360, beta: b / RAD, gamma: g / RAD, top: Math.atan2(Y[0], Y[1]) / RAD };
}

// ---- The numbers
const box = {}; vm.createContext(box); vm.runInContext(fs.readFileSync(path.join(ROOT, "js/sightmath.js"), "utf8") + ";this.S = SightMath", box); const S = box.S;
for (const side of [0, 90, -90]) for (let yaw = 5; yaw < 360; yaw += 35) for (const pitch of [-50, -8, 6, 30]) for (const roll of [-20, 0, 12]) {
  const a = angles(yaw, pitch, roll, side), p = S.pose(a.alpha, a.beta, a.gamma, !!side);
  if (Math.abs(half(p.yaw - yaw)) > .01 || Math.abs(p.pitch - pitch) > .01 || Math.abs(half(p.roll - roll)) > .01) ok(false, "camera direction from the sensors " + JSON.stringify([side, yaw, pitch, roll, p]));
}
/** Raises the phone and pans, with the sensors' zero `zero` degrees off north. flips: does the compass turn around once the phone is tipped back? */
function settle(zero, flips, side = 0) {
  const n = S.north(); let t = 1000;
  for (let i = 0; i < 400; i++) { t += 16; const yaw = 40 + i * .1, pitch = Math.min(12, -60 + i), a = angles(yaw - zero, pitch, 1, side), p = S.pose(a.alpha, a.beta, a.gamma, !!side);
    const heading = side ? a.top + zero : yaw + (flips && pitch > 0 ? 180 : 0); n.feed(p, (heading - S.MAGNETIC + 360) % 360, 10, t); }
  return Math.abs(half(n.offset() - zero));
}
for (const zero of [0, 77, 190, -100]) { ok(settle(zero, false) < 1, "finds north, zero " + zero); ok(settle(zero, true) < 1, "finds north when the compass flips past upright, zero " + zero); ok(settle(zero, false, 90) < 1, "finds north held sideways, zero " + zero); }
{ const n = S.north(), a = angles(100, -30, 0), p = S.pose(a.alpha, a.beta, a.gamma, false); let t = 0; for (let i = 0; i < 600; i++) n.feed(p, 113.1 + (i % 2 ? 6 : -6), 10, t += 16); ok(Math.abs(half(n.offset())) < 1, "a jumpy compass evens out");
  for (let i = 0; i < 400; i++) n.feed(p, 203.1, 10, t += 16); ok(Math.abs(half(n.offset() - 90)) < 2, "a compass that corrects itself is followed: " + n.offset());
  const m = n.offset(); for (let i = 0; i < 300; i++) n.feed(p, 20, -1, t += 16); ok(n.offset() === m, "a compass that says it has no reading is ignored"); }

// ---- The horizon file against the 3D map's own list of peaks in sight
const lines = JSON.parse(fs.readFileSync(path.join(ROOT, "data/skylines.json"))), c2 = {}; vm.createContext(c2); vm.runInContext(fs.readFileSync(path.join(ROOT, "data/summits.js"), "utf8"), c2);
ok(Object.keys(lines).length === 46 && Object.keys(c2.SUMMITS).every(k => lines[k] && lines[k].line.length === 2880 && lines[k].trees.length === 720), "all 46 summits have a horizon");
let over = 0; for (const k in lines) { const l = S.unpack(lines[k].line), e = { lon: lines[k].at[0], lat: lines[k].at[1], alt: lines[k].at[2] + 1.6 };
  for (const id of lines[k].see.split(" ").filter(Boolean)) { const t = S.toward(e, c2.SUMMITS[id]), i = Math.round(t.way * 4); if (t.far > 1500 && t.up > Math.max(...[-2, -1, 0, 1, 2].map(d => l[(i + d + 1440) % 1440])) + .35) { over++; console.log("  above the line:", k, id, t); } } }
ok(over === 0, "no peak in sight stands above the horizon line: " + over);

// ---- The screen
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (req.url.startsWith("/js/config.js")) { res.writeHead(200, { "Content-Type": "text/javascript" }); return res.end('var PB_CONFIG = { API_URL: "" };'); }
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
/** In the page: a drawn sky and ground for a camera, and a hand to hold the phone. */
function pretend() {
  window.asked = []; window.stopped = 0; window.DeviceOrientationEvent.requestPermission = () => { asked.push("motion " + (navigator.userActivation.isActive ? "in a tap" : "too late")); return Promise.resolve(window.noMotion ? "denied" : "granted"); };
  navigator.mediaDevices.getUserMedia = async want => {
    asked.push("camera"); if (window.noCamera) throw new DOMException("no", "NotAllowedError"); window.want = want;
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const g = c.getContext("2d");
    const paint = () => { g.fillStyle = "#8fb4d8"; g.fillRect(0, 0, 1080, 1920); g.fillStyle = "#4c6a50"; g.fillRect(0, 960, 1080, 960); }; paint(); setInterval(paint, 100);
    const s = c.captureStream(10); s.getTracks().forEach(t => { const stop = t.stop.bind(t); t.stop = () => { stopped++; stop(); }; }); return s;
  };
  window.hold = (a, compass, error) => { window.held = [a, compass, error]; };
  setInterval(() => { if (!window.held) return; const e = new Event("deviceorientation"), [a, compass, error] = held; Object.assign(e, a, { webkitCompassHeading: compass, webkitCompassAccuracy: error }); window.dispatchEvent(e); }, 16);
}
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r)); const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch(), at = id => ({ latitude: c2.SUMMITS[id][0], longitude: c2.SUMMITS[id][1], accuracy: 6 });
  const ctx = await browser.newContext({ ...devices["iPhone 15"], geolocation: at("algonquin"), permissions: ["geolocation"] }), page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const errors = []; page.on("pageerror", e => errors.push(e.message)); page.on("console", m => { if (/Content Security/.test(m.text())) errors.push(m.text()); });
  await ctx.route(/^https:/, r => r.abort()); await page.addInitScript(pretend);
  const hold = (yaw, pitch, roll, off = 0, side = 0) => page.evaluate(([a, c]) => hold(a, c, 9), [angles(yaw - 70, pitch, roll, side), ((side ? angles(yaw, pitch, roll, side).top : yaw) + 13.1 + off + 720) % 360]); // the sensors' zero is 70 degrees off north
  const shut = async () => { await page.click("[aria-label='Close the camera']"); await page.mouse.move(20, 300); }; // off the layer button, which opens under a mouse
  const open = () => page.click("[aria-label='Name the peaks through the camera']"), title = () => page.locator(".sight-title b").innerText(), fine = () => page.locator(".sight-fine").innerText();
  const mark = id => page.evaluate(id => { const m = Sight.marks().find(m => m.id === id); return m && [m.x, m.y]; }, id);
  const way = (from, to) => { const p = lines[from].at; return S.toward({ lon: p[0], lat: p[1], alt: p[2] + 1.6 }, c2.SUMMITS[to]); };

  await page.goto(url + "#map"); await page.waitForTimeout(500);
  await page.evaluate(() => { Data.state.climbs = Data.state.climbs.filter(c => !["algonquin", "gray"].includes(c.peak)); }); // the made-up hiker has all 46: take away two
  ok(await page.evaluate(() => { const b = document.querySelector("[aria-label='Name the peaks through the camera']").getBoundingClientRect(); return b.width >= 44 && b.height >= 44 && b.top >= 16; }), "the camera button is big enough");
  await page.screenshot({ path: path.join(OUT, "sight-map.png") });
  const colden = way("algonquin", "colden"), marcy = way("algonquin", "marcy");
  await hold(marcy.way, -40, 0); await open(); await page.waitForTimeout(700); await hold(marcy.way, -4, 0); await page.waitForTimeout(700);
  ok((await page.evaluate(() => asked.join())) === "motion in a tap,camera", "asks for motion inside the tap, then for the camera: " + await page.evaluate(() => asked.join()));
  ok(await title() === "On Algonquin", "GPS finds the summit, hiked or not: " + await title());
  ok(/^Compass could be off by 9/.test(await fine()), "says how sure the compass is: " + await fine());
  const m0 = await mark("marcy"), c0 = await mark("colden"); ok(m0 && Math.abs(m0[0]) < 6, "Marcy is straight ahead: " + m0);
  ok(c0 && Math.sign(c0[0]) === Math.sign(half(colden.way - marcy.way)), "Colden is on its own side: " + c0);
  await page.screenshot({ path: path.join(OUT, "sight-algonquin.png") });
  ok(await page.evaluate(() => [...document.querySelectorAll(".sight button, .sight select")].filter(e => e.offsetParent).every(e => { const r = e.getBoundingClientRect(); return r.height >= 44 && r.width >= 44 && r.top >= 16 && r.left >= 8 && r.right <= innerWidth - 8 && r.bottom <= innerHeight; }) && document.documentElement.scrollWidth <= innerWidth), "buttons fit, 44 px or more, clear of the status bar");
  // Tilting the phone up moves the mountains down, turning right moves them left, leaning keeps them on the picture
  await hold(marcy.way + 5, -4, 0); await page.waitForTimeout(400); const m1 = await mark("marcy"); ok(m1[0] < m0[0] - 40, "turning right moves the names left"); await hold(marcy.way, 1, 0); await page.waitForTimeout(400); ok((await mark("marcy"))[1] > m0[1] + 40, "tilting up moves the names down");
  // A tap on a name
  const f = await page.evaluate(() => { const b = document.querySelector(".sight").getBoundingClientRect(); return [b.width / 2, b.height / 2]; }), tap = async id => { const m = await mark(id); await page.touchscreen.tap(f[0] + m[0], f[1] + m[1]); await page.waitForTimeout(150); };
  await hold(marcy.way, -4, 0); await page.waitForTimeout(400); await tap("marcy"); ok(await title() === await page.evaluate(() => U.peak("marcy").name) && /5,344 ft, [\d.]+ mi/.test(await page.locator(".sight-way").innerText()), "a tap names the peak, its height and distance: " + await page.locator(".sight-way").innerText()); await page.touchscreen.tap(60, 200);
  // Lining up: the compass is 8 degrees off, the drag puts it right, and the compass no longer moves it
  await shut(); ok(await page.evaluate(() => stopped) === 1 && !(await page.locator(".sight").count()), "closing turns the camera off");
  await hold(marcy.way, -40, 0, 8); await open(); await page.waitForTimeout(700); await hold(marcy.way, -4, 0, 8); await page.waitForTimeout(500);
  const w0 = await mark("marcy"); ok(w0[0] < -50, "a compass 8 degrees off puts Marcy 8 degrees off: " + w0);
  await page.click("text=Line up"); await page.waitForTimeout(150); await page.screenshot({ path: path.join(OUT, "sight-line-up.png") });
  const drag = async (x, y) => { await page.mouse.move(200, 300); await page.mouse.down(); await page.mouse.move(200 + x, 300 + y, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(100); };
  await drag(-w0[0], 0); const w1 = await mark("marcy"); ok(Math.abs(w1[0]) < 3 && Math.abs(w1[1] - w0[1]) < 3, "the drag moves the line with the finger: " + [w0, w1]);
  await drag(30, 40); await page.click("text=Cancel"); await page.waitForTimeout(100); ok(Math.abs((await mark("marcy"))[0] - w0[0]) < 3, "Cancel puts it back");
  await page.click("text=Line up"); await drag(-w0[0], 0); await page.click("text=Done"); await hold(marcy.way, -4, 0, 25); await page.waitForTimeout(2800); ok(Math.abs((await mark("marcy"))[0]) < 4 && await fine() === "Lined up", "lined up, the compass no longer pulls it away: " + await mark("marcy"));
  await hold(marcy.way + 90, -4, 0, 25); await page.waitForTimeout(300); await hold(marcy.way, -4, 15, 25); await page.waitForTimeout(300); const w2 = await mark("marcy"); ok(Math.abs(w2[0]) < 4, "and it still turns with you: " + w2); await page.screenshot({ path: path.join(OUT, "sight-lean.png") });
  await page.evaluate(() => { location.hash = "#crew"; }); await page.waitForTimeout(200); ok(!(await page.locator(".sight").count()) && await page.evaluate(() => stopped) === 2, "going to another screen closes the camera");
  // At home: hiked summits only
  await ctx.setGeolocation({ latitude: 43.05, longitude: -76.15, accuracy: 10 }); await page.evaluate(() => { location.hash = "#map"; }); await page.waitForTimeout(400); await hold(200, -30, 0); await open(); await page.waitForTimeout(700);
  ok(/^As seen from /.test(await title()), "away from the summits it says so: " + await title());
  ok(await page.evaluate(() => { const v = [...document.querySelectorAll(".sight option")].map(o => o.value); return v.length === 44 && !v.includes("algonquin"); }), "only hiked summits can be picked away from them");
  await page.selectOption(".sight select", "whiteface"); await page.waitForTimeout(300); ok(await title() === "As seen from Whiteface", "picking one shows its view"); await ctx.setGeolocation({ latitude: 43.06, longitude: -76.15, accuracy: 10 }); await page.waitForTimeout(400); ok(await title() === "As seen from Whiteface", "a new GPS reading keeps your pick");
  await shut();
  // Sideways, and a small phone
  const size = async (width, height) => { await page.setViewportSize({ width, height }); await page.reload(); await page.waitForTimeout(500); };
  await size(852, 393); await hold(200, -30, 0, 0, 90); await open(); await page.waitForTimeout(600); await hold(200, -3, 0, 0, 90); await page.waitForTimeout(400); await page.screenshot({ path: path.join(OUT, "sight-sideways.png") });
  ok(Math.abs(half((await page.evaluate(() => Sight.look().yaw)) - 200)) < 2, "held sideways it still knows the way"); await shut();
  await size(320, 568); await hold(200, -30, 0); await open(); await page.waitForTimeout(600); await page.click("text=Line up"); ok(await page.evaluate(() => [...document.querySelectorAll(".sight .btn")].filter(e => e.offsetParent).every(e => e.scrollWidth <= e.clientWidth + 1)), "buttons fit a small phone"); await page.screenshot({ path: path.join(OUT, "sight-small.png") }); await shut();
  // Said no
  await page.evaluate(() => { noCamera = true; }); await open(); await page.waitForTimeout(500); ok(/camera is off/.test(await page.locator(".toast").last().innerText()), "says so when the camera isn't allowed"); await shut();
  await page.evaluate(() => { noCamera = false; noMotion = true; }); await open(); await page.waitForTimeout(500); ok(/Motion is off/.test(await page.locator(".toast").last().innerText()), "says so when motion isn't allowed");
  ok(!errors.length, "no errors: " + errors.join(" | "));
  await browser.close(); server.close(); console.log(fails ? fails + " failed" : "camera view: all passed"); process.exit(fails ? 1 : 0);
})();
