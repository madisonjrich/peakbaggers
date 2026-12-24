// Clicks through every screen at iPhone sizes in DEMO mode and checks for errors and sideways overflow.
// Run: node tests/ui-test.js   (starts its own little web server; screenshots go to tests/screenshots/)
// Only some parts: ONLY=screens,flow node tests/ui-test.js   (names in PARTS below; parts can run side by side)
const { engine, devices } = require("./engine");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = path.join(__dirname, "screenshots");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
fs.mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  // The tests always run on the made-up demo crew, never the live sheet: serve config.js with no server address.
  if (req.url.startsWith("/js/config.js")) { res.writeHead(200, { "Content-Type": "text/javascript" }); return res.end('var PB_CONFIG = { API_URL: "" };'); }
  if (req.url.startsWith("/sw-next.js")) { // sw.js as the next app version would be (for the update test)
    res.writeHead(200, { "Content-Type": "text/javascript" });
    return res.end(fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").replace(/var CACHE = "pb-v\d+"/, 'var CACHE = "pb-v-next"'));
  }
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});

const PARTS = ["screens", "flow", "offline", "lists", "crew", "plan", "planpage", "small", "stress", "hold"];
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : PARTS;
for (const p of ONLY) if (!PARTS.includes(p)) throw new Error("No test part called " + p + ". Parts: " + PARTS.join(", "));
/** @param {string} p */
const part = p => ONLY.includes(p);

let fails = 0;
const ok = (c, what) => { if (!c) { fails++; console.log("FAIL:", what); } };

// Every script must at least be valid JavaScript. A typo in sw.js leaves phones stuck on an old version.
{
  const vm = require("vm");
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name.startsWith(".") || e.name === "vendor" || e.name === "node_modules" || e.name === "tests" || e.name === "tools" ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]);
  for (const f of walk(ROOT).filter(f => f.endsWith(".js"))) {
    try { new vm.Script(fs.readFileSync(f, "utf8"), { filename: f }); } catch (e) { ok(false, path.relative(ROOT, f) + ": " + e.message); }
  }
}

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const port = server.address().port, base = `http://127.0.0.1:${port}/index.html`;
  const browser = await engine.launch();
  // Collects script errors. WebKit also reports a weather request that got no answer, or was cut off by leaving the page, as an
  // error, although the app handles it (the weather is just left out: tripcard.js, stats.js). Only that message is skipped.
  /** @param {string[]} errors */
  const note = errors => e => { if (!/open-meteo.*due to access control checks/.test(String(e))) errors.push(String(e)); };
  // Every pretend phone starts with no weather service (works like no signal), so a busy or slow outside service can't fail a test.
  // Tests about the weather put their own stand-in answers on top.
  /** @param {object} options */
  const newPhone = async options => {
    const ctx = await browser.newContext(options);
    await ctx.route(/open-meteo/, r => r.abort());
    return ctx;
  };
  if (part("screens")) for (const [label, dev] of [["iphone-se", devices["iPhone SE"]], ["iphone-15", devices["iPhone 15"]], ["iphone-15-pro-max", devices["iPhone 15 Pro Max"]]]) {
    const ctx = await newPhone({ ...dev });
    await ctx.route(/opentopomap|nationalmap/, r => r.abort()); // no map tiles in tests (works like no signal)
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", note(errors));
    // A file that didn't load counts as an error, except outside services and img/private/ (never in the repo, so missing here on purpose).
    const mayBeMissing = u => /^https?:/.test(u) && (!u.startsWith(`http://127.0.0.1:${port}/`) || u.includes("/img/private/"));
    page.on("console", m => { if (m.type() === "error" && !/ERR_FAILED|net::/.test(m.text()) && !mayBeMissing(m.location().url)) errors.push(m.text() + " " + m.location().url); });
    for (const screen of ["crew", "trips", "person/d-cedar", "person/d-cedar/peaks", "person/d-ash/bonus/fire-towers", "person/d-cedar/bonus/ny-county-hp", "person/d-cedar/bonus/grid", "person/d-cedar/patches", "person/d-cedar/trips", "log", "plan", "planned/demo-plan-1", "planned/demo-plan-1/meals", "map", "scoops", "hike", "hike/pick"]) {
      await page.goto(base + "#" + screen); await page.waitForTimeout(400);
      const wide = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      ok(wide[0] <= wide[1], `${label} ${screen}: no sideways scrolling (${wide})`);
      const inner = await page.evaluate(() => { const m = document.querySelector("main"); return m ? [m.scrollWidth, m.clientWidth] : [0, 0]; });
      ok(inner[0] <= inner[1], `${label} ${screen}: nothing sticks out inside the screen (${inner})`);
      const tabsVisible = await page.locator("nav.tabs").isVisible();
      ok(tabsVisible === !/^hike/.test(screen), `${label} ${screen}: tab bar visible (hidden on the Hiking Simulator, owner Dec 11 2026)`);
      if (label === "iphone-15") await page.screenshot({ path: path.join(OUT, screen.replace(/\//g, "-") + ".png") });
    }
    ok(errors.length === 0, `${label}: no script errors: ${errors.join(" | ")}`);
    await ctx.close();
  }

  // A full flow on one phone: log a hike, catch a duplicate, rate a flavor, check the count moved.
  if (part("flow")) { // (not indented, so the lines below keep their history)
  const ctx = await newPhone({ ...devices["iPhone 15"] });
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", note(errors));
  await page.goto(base + "#person/d-fern"); await page.waitForTimeout(300);
  const before = await page.locator(".big-count").innerText();
  await page.evaluate(() => { localStorage.clear(); });
  // Fern logs Cliff (new for her) as herself: switch "me" to Fern in demo
  await page.evaluate(() => { const s = JSON.parse(JSON.stringify(DEMO_DATA)); s.me = "d-fern"; localStorage.setItem("pb.demo", JSON.stringify(s)); });
  await page.goto(base + "#log"); await page.reload(); await page.waitForTimeout(300);
  await page.fill("#date", "2026-09-12");
  await page.getByRole("button", { name: "Cliff", exact: true }).click();
  await page.fill("#note", "<img src=x onerror=alert(1)> =1+1");
  // Steps, typed-in people and the snack/gear/lessons boxes (owner, Dec 11 2026)
  ok(await page.locator(".log h2.plan-step").count() === 7 && await page.locator(".log h2.plan-step").first().innerText().then(t => /Trip nickname/.test(t)) && await page.locator(".log h3.sub", { hasText: /Hike groups|One peak/ }).count() === 0, "log: seven numbered steps (bonus peaks, linked trips Dec 17 2026), nickname first, no group/peak subtitles (owner, Dec 11 2026)");
  ok(await page.locator("#peakFind").count() === 0 && await page.locator(".log .trail-pick").count() === 0 && await page.locator(".log .group-chip", { hasText: /^(Colden|Big Slide|Marshall|Allen)$/ }).count() === 0 &&
    await page.locator(".log .peak-pick .chip:not(.group-chip)", { hasText: /^Colden$/ }).count() === 1, "log: no Find a peak, no Trails taken, one-peak groups only as peak buttons (owner, Dec 11 2026)");
  ok(await page.locator(".log .group-chip", { hasText: "MacIntyre Range" }).evaluate(el => el.style.getPropertyValue("--tint")) === await page.locator(".log .peak-pick .chip:not(.group-chip)", { hasText: /^Wright$/ }).evaluate(el => el.style.getPropertyValue("--tint")), "log: a group and its peaks share one colour");
  ok(await page.locator(".log .peak-pick .chip", { hasText: "Grace Peak (East Dix)" }).count() === 1, "log: renamed peak shows its old name");
  await page.fill("#others", "Pat, Lee"); await page.fill("#snack", "Pretzels"); await page.fill("#gear", "Microspikes");
  await page.fill("#lessons", "Start earlier"); await page.fill("#leave", "Extra fleece");
  await page.fill("#date", "Sept 12th, 2026");
  ok(/Sep 12, 2026/.test(await page.locator("#date + .date-read").innerText()), "log: typed date read back");
  await page.getByRole("button", { name: "SAVE TRIP" }).click(); await page.waitForTimeout(300);
  ok(await page.getByText("Trip saved.").isVisible(), "trip saved message");
  await page.goto(base + "#person/d-fern"); await page.waitForTimeout(300);
  const after = await page.locator(".big-count").innerText();
  ok(parseInt(after) === parseInt(before) + 1, `Fern's count went up by one (${before} -> ${after})`);
  await page.goto(base + "#person/d-fern/trips"); await page.waitForTimeout(300);
  await page.locator(".trip-tile:not(:has(.plan-badge))", { hasText: "Cliff" }).first().click(); await page.waitForTimeout(200);
  ok(await page.getByText("<img src=x onerror=alert(1)> =1+1").first().isVisible(), "a note with HTML in it shows as plain text");
  ok(await page.locator("img[src=x]").count() === 0, "no HTML got injected");
  const extra = await page.evaluate(() => { const t = Data.state.trips.filter(x => x.others === "Pat, Lee")[0];
    const n = t && Data.state.notes.filter(x => x.trip === t.id)[0];
    return t && n ? [t.start, n.snack, n.gear, n.lessons, n.leave].join("|") : "none"; });
  ok(extra === "2026-09-12|Pretzels|Microspikes|Start earlier|Extra fleece", "log: others, snack, gear, lessons saved " + extra);
  // Who went is faces only (owner, Dec 14 2026); people typed in get an initials face, named in the row's label.
  ok(/Pat, Lee/.test(await page.locator(".edit-who .faces").getAttribute("aria-label")) && await page.getByText("Pretzels").first().isVisible(), "trip card shows others (as faces) and the snack");
  // Same date + peak again: duplicate offer
  await page.goto(base + "#log"); await page.waitForTimeout(300);
  await page.fill("#date", "2026-09-12");
  await page.getByRole("button", { name: "Cliff", exact: true }).click();
  await page.getByRole("button", { name: "SAVE TRIP" }).click(); await page.waitForTimeout(300);
  ok(await page.getByRole("heading", { name: "Already logged" }).isVisible(), "duplicate trip offers to join");
  await page.getByRole("button", { name: /add to my earlier trip|join/i }).click(); await page.waitForTimeout(200);
  // Key event for one hiker only: Fern and Ash go, the star is Fern's (owner, Dec 8 2026)
  await page.goto(base + "#log"); await page.waitForTimeout(300);
  await page.fill("#date", "2026-08-15");
  await page.getByRole("button", { name: "Redfield", exact: true }).click();
  await page.locator(".log .chips button", { hasText: /^Ash$/ }).first().click();
  await page.locator(".star-btn").click(); await page.fill("#starLabel", "Test star");
  ok(await page.locator(".key-for .chip[aria-pressed=true]").count() === 2, "key event: everyone who went is picked to start");
  await page.locator(".key-for .chip", { hasText: "Ash" }).click();
  await page.getByRole("button", { name: "SAVE TRIP" }).click(); await page.waitForTimeout(300);
  const kf = await page.evaluate(() => { const t = Data.state.trips.filter(x => x.keyLabel === "Test star")[0];
    const has = id => Rules.personKeyEvents(Data.state, id, x => x).some(e => e.what === "Test star");
    return { keyFor: t && t.keyFor, fern: has("d-fern"), ash: has("d-ash") }; });
  ok(kf.keyFor === "d-fern" && kf.fern && !kf.ash, "key event only for the hiker it names " + JSON.stringify(kf));
  // Rate a flavor
  await page.goto(base + "#scoops"); await page.waitForTimeout(300);
  await page.getByRole("button", { name: /^Mint Chip/ }).click();
  // Scoop card (owner, Dec 9 2026): one block per crew member, tap your own rating for a 0-46 slider.
  ok(await page.locator(".sheet .rate-block").count() === await page.evaluate(() => App.hikers().length), "scoop card: one block per crew member");
  ok(await page.locator(".sheet #rtrip").count() === 0 && await page.getByText("Which trip").count() === 0, "scoop card: no trip picker");
  const meAt = await page.evaluate(() => App.hikers().findIndex(p => p.id === Data.state.me));
  await page.locator(".sheet button.rate-btn").nth(meAt).click();
  ok(await page.locator(".sheet .rate-name").nth(meAt).innerText().then(t => !/rating/.test(t)) && await page.locator(".sheet .rate-head").nth(meAt).locator(".head, img, .face").count() > 0, "scoop card: just the name, with the avatar (owner, Dec 11 2026)");
  ok(await page.locator(".scoop-slider").nth(meAt).getAttribute("max") === "46" && await page.locator(".scoop-slider").nth(meAt).getAttribute("min") === "0", "scoop card: slider 0 to 46");
  await page.locator(".scoop-slider").nth(meAt).evaluate(s => { s.value = 46; s.dispatchEvent(new Event("input")); });
  await page.getByRole("button", { name: "SAVE" }).click(); await page.waitForTimeout(200);
  ok(/^Crew rating: [\d.]+\/46 Scoops/.test(await page.locator(".flavor", { hasText: "Mint Chip" }).locator(".rating").getAttribute("aria-label")), "crew rating shown");
  ok(await page.evaluate(() => Rules.flavorScores(Data.state, "f-mint-chip").latest[Data.state.me].score) == 46, "rating saved");
  // Round 17 (owner): every hiker's review box can be typed in; only your own has the score slider
  await page.locator(".flavor", { hasText: "Mint Chip" }).click(); await page.waitForTimeout(200);
  ok(await page.locator(".rate-block textarea.review").count() === await page.evaluate(() => App.hikers().length) &&
    await page.locator(".rate-block textarea.review[readonly]").count() === 0 && await page.locator(".rate-block .scoop-slider").count() === await page.evaluate(() => App.hikers().length),
    "scoop card: everyone can rate and review for everyone");
  await page.locator(".sheet .close").last().evaluate(b => b.click());
  // Trip weather (js/weather.js): asks only for past trips with a full date, for the tallest peak, never for the future.
  const wq = await page.evaluate(() => { const past = Data.state.trips.filter(t => /^\d{4}-\d{2}-\d{2}$/.test(t.start) && t.start < U.today())[0];
    const q = Weather.question(past), fut = Weather.question(Object.assign({}, past, { start: "2099-01-01", end: "" }));
    return { ok: !!q && q.peak.id === U.tripPeaks(past.id)[0].id && q.start === past.start, fut: fut }; });
  ok(wq.ok && wq.fut === null, "weather: past trips ask for the tallest peak, future trips ask nothing");
  // Round 16: weather symbols + summit and trailhead temps (Open-Meteo answered by a stand-in, never the real service)
  await page.route(/archive-api\.open-meteo\.com/, r => { const u = new URL(r.request().url()), d = u.searchParams.get("start_date");
    const up = !!u.searchParams.get("elevation");
    r.fulfill({ contentType: "application/json", body: JSON.stringify({ daily: { time: [d], weather_code: [73], temperature_2m_max: [up ? 20 : 33], temperature_2m_min: [up ? 5 : 18],
      precipitation_sum: [0.3], snowfall_sum: [2.1], wind_speed_10m_max: [20], wind_gusts_10m_max: [40],
      apparent_temperature_max: [up ? 6 : 27], apparent_temperature_min: [up ? -14 : 9], precipitation_hours: [7], wind_direction_10m_dominant: [292],
      sunrise: [d + "T07:25"], sunset: [d + "T16:28"], daylight_duration: [32580] } }) }); });
  await page.evaluate(() => { const t = Data.state.trips.filter(t => Weather.question(t))[0]; Trips.open(t.id); });
  await page.waitForSelector(".wx-day", { timeout: 5000 }).catch(() => {});
  ok(await page.locator(".wx-corner .wx-day .wx-icon.wx-snow").count() >= 1 && /H 20° L 5°/.test(await page.locator(".wx-temps").first().innerText()) &&
    await page.locator(".wx-corner .wx-date").count() === 1 && await page.locator(".wx-corner .wx-line").count() === 0 && /Open-Meteo/.test(await page.locator(".trip-fine").innerText()),
    "weather (owner, Dec 16 2026): the corner shows only the symbol, date and summit temps; credit in the small print");
  { const pb = await page.locator(".sheet.trip-sheet").boundingBox(), wb = await page.locator(".wx-corner").boundingBox();
    ok(!!pb && !!wb && Math.abs(wb.y - pb.y - 16) <= 1 && Math.abs(pb.x + pb.width - (wb.x + wb.width) - 16) <= 1,
      "weather (owner, Dec 16 2026): the box sits in the card's top right corner, 16px in"); }
  // Press and hold the corner: every day in full, trailhead temps and the rest included.
  { const bb = await page.locator(".wx-corner").boundingBox(); await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up(); await page.waitForTimeout(300); }
  { const full = await page.locator(".wx-full").innerText().catch(() => "");
    ok(/Summit\s+High 20° · Low 5°/.test(full) && /Trailhead\s+High 33° · Low 18°/.test(full) && /Feels like\s+High 6° · Low -14°/.test(full) && /2\.1 in snow over 7 h/.test(full) &&
      /20 mph from the W, gusts 40/.test(full) && /7:25 AM to 4:28 PM/.test(full) && /9 h 3 min/.test(full),
      "weather: press and hold the corner for trailhead temps, feels like, snow, wind direction, sun and daylight"); }
  await page.locator(".sheet .close").last().evaluate(b => b.click());
  await page.locator(".sheet .close").last().evaluate(b => b.click());
  // One 46er patch per hiker who finished on the trip (owner, Dec 16 2026); winter rocker only under the winter finisher's.
  { const r = await page.evaluate(() => {
      const t = Data.state.trips.filter(t => !U.isPlan(t) && !U.isOther(t))[0], ppl = Data.state.people.slice(0, 3), orig = Rules.keyEvents;
      Rules.keyEvents = (s, f) => orig(s, f).filter(e => e.kind !== "finish" && e.kind !== "winter46").concat(
        ppl.map(p => ({ kind: "finish", person: p.id, peak: "marcy", trip: t.id, date: t.start, label: "x" })),
        [{ kind: "winter46", person: ppl[1].id, peak: "marcy", trip: t.id, date: t.start, label: "x" }]);
      try { const all = Trips.finishPatch(t, undefined, "on-tile"), one = Trips.finishPatch(t, ppl[1].id, "on-tile");
        return { all: all ? all.querySelectorAll(".finish-patch").length : 0, many: !!all && all.classList.contains("many"),
          rockers: all ? all.querySelectorAll(".finish-patch")[1].querySelectorAll(".finish-rocker").length + all.querySelectorAll(".finish-rocker").length : 0,
          one: one ? one.querySelectorAll(".finish-patch").length : 0 };
      } finally { Rules.keyEvents = orig; } });
    ok(r.all === 3 && r.many && r.one === 1 && r.rockers === 2, "trips: one 46er patch per finisher on the trip, only the hiker's own on their page " + JSON.stringify(r)); }
  // Round 16: trails reaching a bagged summit are guessed as used; a saved list on the trip wins
  const tg = await page.evaluate(() => ({ g: TrailUse.guess(["marcy"]), s: TrailUse.forTrip({ id: "x", trails: "Phelps Trail | Klondike Notch Trail" }) }));
  ok(tg.g.indexOf("Van Hoevenberg Trail To Marcy") >= 0 && tg.s.join() === "Phelps Trail,Klondike Notch Trail", "trails: guess from summits, saved list wins");
  ok(errors.length === 0, "flow: no script errors " + errors.join(" | "));
  }

  // --- The service worker installs, takes over, and copies every file in its list ---
  if (part("offline")) {
    const ctx = await newPhone({ ...devices["iPhone 15"] });
    const page = await ctx.newPage();
    await page.goto(base);
    const sw = await page.evaluate(async () => {
      try {
        const reg = await navigator.serviceWorker.register("sw.js");
        await navigator.serviceWorker.ready;
        // "ready" can resolve while the worker is still "activating": wait for it to finish (avoids a timing failure)
        const w = reg.active;
        if (w && w.state !== "activated") await new Promise(r => w.addEventListener("statechange", () => w.state === "activated" && r()));
        const keys = await caches.keys(); const c = await caches.open(keys.filter(k => /^pb-v/.test(k))[0]);
        return { state: (reg.active || {}).state, files: (await c.keys()).length };
      } catch (e) { return { error: String(e) }; }
    });
    ok(sw.state === "activated" && sw.files > 40, "service worker installs and copies the app " + JSON.stringify(sw));
    // A peak photo opened once survives the next app update (Dec 11 2026: updates used to wipe them all).
    await page.reload(); await page.evaluate(() => fetch("img/peaks/marcy.jpg").then(r => r.blob()));
    await page.waitForTimeout(300);
    const kept = await page.evaluate(async () => {
      await navigator.serviceWorker.register("sw-next.js");
      for (let i = 0; i < 50 && !(await caches.keys()).includes("pb-v-next"); i++) await new Promise(r => setTimeout(r, 100));
      for (let i = 0; i < 50 && (await caches.keys()).some(k => /^pb-v\d/.test(k)); i++) await new Promise(r => setTimeout(r, 100));
      return { keys: await caches.keys(), photo: !!(await caches.match("img/peaks/marcy.jpg")) };
    });
    ok(kept.photo && kept.keys.includes("pb-v-next") && !kept.keys.some(k => /^pb-v\d/.test(k)), "app update keeps the peak photos, drops the old app copy " + JSON.stringify(kept));
    await ctx.close();
  }

  // --- Taste-review changes: hiker tabs, trip list sort/filter, scoops rows, map shows bagged peaks only ---
  if (part("lists")) {
    const ctx = await newPhone({ ...devices["iPhone 15"] });
    await ctx.route(/opentopomap|nationalmap/, r => r.abort());
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", note(errors));
    await page.goto(base); await page.evaluate(() => localStorage.clear());
    ok(await page.locator("nav.tabs a").count() === 5 && await page.locator("nav.tabs > :nth-child(3).log-btn").count() === 1, "5 bottom tabs (Simulator last, owner Dec 11 2026) and the + third");
    await page.goto(base + "#person/d-ash"); await page.reload(); await page.waitForTimeout(200);
    // Hiker page (owner, Dec 8 2026): stats on the main page, three buttons across the bottom open Peaks / Past trips / Badges
    ok(await page.locator("main .stat-row").count() > 0, "hiker page shows stats");
    // Dec 9 2026: Stats / Peaks / Past trips / Badges across the top, the current one marked
    ok(await page.locator(".person-tabs a").count() === 4 && await page.locator('.person-tabs a[aria-current="page"]').innerText() === "Stats", "hiker page: four tabs across the top, Stats marked");
    ok(await page.getByRole("button", { name: /update profile/i }).count() === 1, "hiker page: Update profile button");
    for (const [t, sel] of [["Peaks", ".board .tile"], ["Patches", ".patch-wall"], ["Past trips", ".trip-tile"]]) {
      await page.goto(base + "#person/d-ash"); await page.waitForTimeout(150);
      await page.locator(".person-subs a", { hasText: t }).click(); await page.waitForTimeout(200);
      ok(await page.locator(sel).count() > 0, "hiker " + t + " page shows " + sel);
    }
    // Dec 18 2026: Patches replaced Badges; the old address still lands there. Ash has all 46: the 46er group and 46 peak
    // patches are asked for (the pictures themselves live in the owner's Drive, so a test copy may have none to show).
    await page.goto(base + "#person/d-ash/badges"); await page.waitForTimeout(150);
    ok(await page.locator(".patch-wall").count() === 1 && await page.locator(".bdg").count() === 0 && await page.locator('.person-tabs a[aria-current="page"]').innerText() === "Patches", "old badges address opens Patches");
    const asked = await page.evaluate(() => { const n = []; const real = Photos.patch; Photos.patch = (x) => { n.push(x); return real(x); }; Patches.grid("d-ash"); Photos.patch = real; return n; });
    ok(asked.includes("46r") && asked.filter(x => x.startsWith("peak-")).length === 46, "patches: 46-R and all 46 peak patches for a finisher " + asked.length);
    const askedNew = await page.evaluate(() => { const n = []; const real = Photos.patch; Photos.patch = (x) => { n.push(x); return real(x); };
      const p = Data.state.people.filter(x => Rules.personStats(Data.state, x.id).count < 46)[0]; Patches.grid(p.id); Photos.patch = real;
      return { n: n.filter(x => x.startsWith("peak-")).length, want: Rules.personStats(Data.state, p.id).count, r: n.includes("46r") }; });
    ok(askedNew.n === askedNew.want && !askedNew.r, "patches: only bagged peaks, no 46-R before finishing " + JSON.stringify(askedNew));
    await page.goto(base + "#person/d-ash/trips"); await page.waitForTimeout(150);
    // Past trips looks like the Trips tab (owner, Dec 9 2026): photo tiles with every peak's name, date chip, heads of who went
    const titles = await page.locator(".trip-tile .peak-name").allInnerTexts();
    const named = await page.evaluate(() => Data.state.trips.map(t => U.hikedPeaks(t.id).map(x => x.peak.short).join(", "))); // hiking order (Dec 14 2026)
    ok(titles.length > 0 && titles.every(x => named.indexOf(x.trim()) >= 0), "trip tiles list every peak " + titles.slice(0, 2));
    ok(await page.locator(".trip-tile .faces .face").count() > 0 && await page.locator(".trip-tile .peak-who").count() === 0, "trip tiles show heads, not names");
    // Round 19 (owner, Dec 9 2026): the star is each key-event line's bullet; the snowflake sits right after the date
    ok(await page.locator(".trip-tile .trip-keys .star.on").count() > 0, "key events: a star bullet on each key-event line");
    ok(await page.locator(".trip-tile .peak-stamp .stamp-snow .snow").count() > 0 && await page.locator(".trip-marks").count() === 0, "winter trips: snowflake after the date");
    const all = titles.length;
    await page.getByRole("button", { name: "SORT / FILTER" }).click();
    await page.locator(".sheet .chip", { hasText: "Key events" }).click();
    await page.getByRole("button", { name: "DONE" }).click(); await page.waitForTimeout(150);
    const keyRows = await page.locator(".trip-tile").count();
    ok(keyRows > 0 && keyRows < all && keyRows === await page.locator(".trip-tile").evaluateAll(ts => ts.filter(t => t.querySelector(".trip-keys .star.on")).length), `filter Key events: ${all} -> ${keyRows}, all starred`);
    await page.getByRole("button", { name: "SORT / FILTER" }).click();
    await page.getByRole("button", { name: "CLEAR" }).click(); await page.waitForTimeout(150);
    ok(await page.locator(".trip-tile").count() === all, "CLEAR brings every trip back");
    // Scoops: progress bar on top, untried rows grey with "_", rows show only the flavor and rating
    await page.goto(base + "#scoops"); await page.waitForTimeout(200);
    ok(await page.locator(".pbar").count() === 1, "scoops: progress bar");
    ok(await page.getByText(/rate later/i).count() === 0, "scoops: no RATE LATER");
    const untried = page.locator(".flavor.untried").first();
    ok(/^Crew rating: ([\d.]+|_)\/46 Scoops$/.test(((await untried.locator(".rating").getAttribute("aria-label")) || "").trim()), "scoops: rows show the crew rating");
    ok(await untried.locator(".rating svg").count() === 0, "scoops: no icon on the rating chip (owner, Dec 10 2026)");
    ok(await page.locator("#flavorFind").count() === 0, "scoops: no search bar");
    ok(await page.locator(".flavor.untried.pic").first().evaluate(el => getComputedStyle(el).filter === "none"), "scoops: Stewart's pictures stay in colour even when untried");
    ok(await page.getByRole("button", { name: "ADD A FLAVOR" }).count() === 1, "scoops: ADD A FLAVOR");
    // Stewart's own flavor pictures as button wallpaper, linked from their image server only (owner, Dec 8 2026)
    const pics = await page.locator(".flavor.pic").evaluateAll(els => els.map(el => 'url("' + el.dataset.pic + '")'));
    ok(pics.length > 40, "scoops: flavors with a Stewart's picture show it (" + pics.length + ")");
    ok(pics.every(b => /url\("https:\/\/e2rvpv7nqoq\.exactdn\.com\//.test(b)), "scoops: pictures only come from Stewart's image server");
    ok(await page.locator(".flavor.pic").first().evaluate(el => getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)" && !/rgb\(42, 44, 51\)/.test(getComputedStyle(el).backgroundColor)), "scoops: buttons show the picture's colour while it loads");
    ok(await page.locator(".flavor.pic", { hasText: "After Dinner Mint" }).count() === 1, "scoops: retired flavors get a best-guess picture too");
    // Map: one peak marker per bagged peak for the chosen hiker
    await page.goto(base + "#map"); await page.waitForTimeout(500);
    const pins = await page.locator(".leaflet-marker-pane .peak-icon:not(.todo)").count();
    ok(await page.locator(".leaflet-map-pane .peak-icon").count() === 46, "map shows all 46 peaks (not bagged ones as ghosts)");
    // Key-event stars: only the chosen hiker's own events, and the peak card says what the event was
    const ev = await page.evaluate(() => { const e = Rules.personKeyEvents(Data.state, Data.state.me, id => id); return { n: new Set(e.map(x => x.peak)).size, peak: e[0] && e[0].peak, what: e[0] && e[0].what }; });
    const starsShown = await page.locator(".peak-marker svg polygon").count();
    ok(ev.n > 0 && starsShown === ev.n, `map: stars only on this hiker's key-event peaks (${starsShown} shown, ${ev.n} expected)`);
    await page.locator(".peak-marker:has(polygon)").first().dispatchEvent("click"); await page.waitForTimeout(300); // markers bunch up at this zoom, so no real tap
    ok(await page.locator(".sheet .stat-row.key-event").count() > 0, "peak card shows the key event");
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);
    const cedar = await page.evaluate(() => Rules.personStats(Data.state, Data.state.me).count);
    ok(pins === cedar, `map: one coloured mountain per bagged peak (${pins} markers, ${cedar} bagged)`);
    ok(errors.length === 0, "taste: no script errors " + errors.join(" | "));
    await ctx.close();
  }

  // --- Crew (home, owner's layout Dec 8 2026): tiles two across; Trips tab; peak cards on a hiker's Peaks page; + menu ---
  if (part("crew")) {
    const ctx = await newPhone({ ...devices["iPhone 15"] });
    await ctx.route(/opentopomap|nationalmap/, r => r.abort());
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", note(errors));
    await page.goto(base); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
    ok(await page.locator(".crew-tile").count() === await page.evaluate(() => App.hikers().length), "home is Crew: one tile per hiker");
    const cols = await page.locator(".crew-tile").evaluateAll(ts => new Set(ts.map(t => Math.round(t.getBoundingClientRect().left))).size);
    ok(cols === 2, "crew tiles: two columns (" + cols + ")");
    ok(await page.locator(".note", { hasText: /trail register/i }).count() === 0, "crew: no fun facts");
    ok(await page.locator("main button, main a", { hasText: /plan a trip/i }).count() === 0, "crew: no Plan a trip button");
    ok(await page.locator('nav.tabs a[href="#trips"]').count() === 1 && await page.locator('nav.tabs a[href="#peaks"]').count() === 0, "bottom row: Trips replaces Peaks");
    await page.locator(".crew-tile").first().click(); await page.waitForTimeout(200);
    ok(/#person\//.test(page.url()), "a crew tile opens that person's page");
    // Trips: every trip as a photo card, newest first
    await page.goto(base + "#trips"); await page.waitForTimeout(300);
    const nTrips = await page.evaluate(() => { const t = {}; Rules.liveClimbs(Data.state).forEach(c => t[c.trip] = 1); return Data.state.trips.filter(x => (t[x.id] || x.status === "plan") && x.deleted !== "Y").length; });
    ok(await page.locator(".trip-tile").count() === nTrips, `trips: one card per trip (${nTrips})`);
    await page.locator(".trip-tile:not(:has(.plan-badge))").first().click(); await page.waitForTimeout(150);
    ok(await page.locator(".sheet.trip-sheet").count() === 1, "trips: a tile opens the trip card");
    ok(await page.locator(".sheet.trip-sheet h2").innerText() === "\u201C" + await page.evaluate(() => Data.state.trips.filter(t => t.id === "demo-trip-19")[0].title) + "\u201D", "trip card: nickname at the top");
    ok(await page.locator(".sheet.trip-sheet .note").count() >= 1 && await page.getByRole("button", { name: "Add photos" }).count() === 1, "trip card: everyone's notes and an Add photos button");
    ok(await page.locator(".list-tools .chip", { hasText: "Sort / filter" }).count() === 1, "trips tab has the same sort / filter");
    // Round of Dec 14 2026: "Trip notes", peaks in hiking order open the peak card, no "Highest", press and hold to edit
    ok(await page.locator(".trip-sheet .notes-head").innerText() === "Trip notes", "trip card: notes headed Trip notes");
    ok(await page.locator(".trip-sheet .stat-row", { hasText: "Highest" }).count() === 0, "trip card: no Highest row");
    const want19 = await page.evaluate(() => U.hikedPeaks("demo-trip-19").map(x => x.peak.short).join(","));
    ok((await page.locator(".trip-sheet .peak-link").allInnerTexts()).join(",") === want19 && want19 === "Marcy,Skylight,Gray", "trip card: peaks in hiking order " + want19);
    ok(await page.locator(".trip-sheet .night").count() === 2, "trip card: stayed at, one line per night");
    {
      const bb = await page.locator(".trip-sheet .edit-peaks").boundingBox();
      await page.mouse.move(bb.x + 10, bb.y + bb.height / 2); await page.mouse.down(); await page.waitForTimeout(650); await page.mouse.up(); await page.waitForTimeout(150);
      ok(await page.locator(".sheet h2", { hasText: "Hiking order" }).count() === 1, "trip card: press and hold Peaks opens the hiking order");
      await page.locator(".sheet .close").last().evaluate(b => b.click());
    }
    // Owner, Dec 16 2026: "leave a blank note in the app for people to fill in". A hiker on the trip with no note (or an
    // empty one) gets a blank note on the card; it opens the note editor with snack, gear, lessons and leave boxes.
    {
      const tid = await page.evaluate(() => {
        const me = Data.state.me, live = Rules.live(Data.state.notes);
        return Rules.live(Data.state.trips).filter(t => !U.isPlan(t) && !U.isOther(t) && Trips.whoOn(t.id).indexOf(me) >= 0 &&
          !live.some(n => n.trip === t.id && n.person === me))[0].id;
      });
      await page.evaluate(() => document.querySelectorAll(".sheet .close").forEach(b => b.click())); await page.waitForTimeout(200);
      await page.evaluate(id => TripCard.open(id), tid); await page.waitForTimeout(200);
      ok(await page.locator(".trip-sheet .note-blank .note-add", { hasText: "Add your note" }).count() === 1, "trip card: a blank note for me on a trip I have no note on");
      await page.locator(".trip-sheet .note-blank").scrollIntoViewIfNeeded();
      await page.screenshot({ path: "tests/screenshots/trip-blank-note.png" });
      await page.locator(".trip-sheet .note-add").click(); await page.waitForTimeout(150);
      ok(await page.locator(".edit-sheet .note-more input, .edit-sheet .note-more textarea").count() === 4, "note editor: snack, gear, lessons, leave boxes");
      await page.locator(".edit-sheet .big-note").fill("Blank note filled <b>in</b>");
      await page.locator("#note-gear").fill("Poles");
      await page.screenshot({ path: "tests/screenshots/trip-note-editor.png" });
      await page.locator(".edit-sheet button", { hasText: "Save note" }).click(); await page.waitForTimeout(250);
      ok(await page.locator(".trip-sheet .note-text", { hasText: "Blank note filled <b>in</b>" }).count() === 1 &&
        await page.locator(".trip-sheet .note-extra", { hasText: "Poles" }).count() === 1 && await page.locator(".trip-sheet .note-blank").count() === 0,
        "trip card: the filled-in note shows as written (escaped), with its gear; the blank is gone");
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "trip card with notes: no sideways scroll");
      await page.evaluate(() => document.querySelectorAll(".sheet .close").forEach(b => b.click())); await page.waitForTimeout(150);
    }
    await page.goto(base + "#log/demo-trip-19"); await page.waitForTimeout(300);
    ok(await page.locator(".log .hiked-days .who-did").count() === 3 && await page.locator('.log .nights input[list="siteList"]').count() === 2, "edit trip: day per peak and a stayed-at box per night");
    ok((await page.locator("#note").boundingBox()).height >= 250, "edit trip: the note box is big");
    await page.goto(base + "#trips"); await page.waitForTimeout(300);
    await page.evaluate(() => Trips.open("demo-trip-19")); await page.waitForTimeout(200);
    await page.locator(".trip-sheet .peak-link").first().click(); await page.waitForTimeout(150);
    ok(await page.locator(".sheet.peak-sheet:not(.trip-sheet) h2").last().innerText() === "Marcy", "trip card: a peak opens its peak card");
    await page.locator(".sheet .close").last().evaluate(b => b.click());

    await page.locator(".sheet .close").last().evaluate(b => b.click());
    // A hiker's Peaks page: their photo cards, last climb + count, map colours; the peak card opens with its numbers
    await page.goto(base + "#person/" + await page.evaluate(() => Data.state.me) + "/peaks"); await page.waitForTimeout(300);
    const mine = await page.evaluate(() => Rules.personStats(Data.state, Data.state.me).count);
    // Peaks page (owner, Dec 9 2026, round 16): the board of 46 elevation outlines, bagged ones filled in
    ok(await page.locator(".board .tile").count() === 46 && await page.locator(".pic-row").count() === 0, "Peaks page: all 46 peaks as outline tiles");
    ok(await page.locator(".board .tile.on").count() === mine, "Peaks: bagged tiles filled in");
    // The Grid (owner, Dec 11 2026): 46 rows x 12 months, filled squares = Rules.grid. Since the same day it is the
    // first bonus list (owner: "make the 46er grid a bonus list"), on its own page.
    const gridWant = await page.evaluate(() => Rules.grid(Data.state, Data.state.me).filled);
    ok(await page.locator(".grid-table").count() === 0 && (await page.locator(".bonus .bonus-row").first().innerText()).replace(/\s+/g, " ") === "The Grid " + gridWant + " / 552", "Grid: first bonus list, with its count");
    await page.locator(".bonus .bonus-row", { hasText: "The Grid" }).click(); await page.waitForTimeout(250);
    ok(/\/bonus\/grid$/.test(page.url()) && await page.locator(".grid-table tbody tr").count() === 46 && await page.locator(".grid-table tbody td").count() === 552, "Grid: 46 peaks x 12 months");
    ok(await page.locator(".grid-table td.on").count() === gridWant && (await page.locator(".bonus-title .bonus-count").innerText()) === gridWant + " / 552", "Grid: filled squares match the count");
    await page.goto(base + "#person/" + await page.evaluate(() => Data.state.me) + "/peaks"); await page.waitForTimeout(300);
    // Round 17 (owner, Dec 9 2026): no Sort / filter; winter tiles on light blue; hiker tabs frozen above the menu
    ok(await page.locator(".list-tools").count() === 0, "Peaks: no Sort / filter");
    ok(await page.locator(".dock .person-tabs a").count() === 4 && await page.evaluate(() => { const d = document.querySelector(".dock").getBoundingClientRect(), t = document.querySelector(".tabs").getBoundingClientRect(); return Math.abs(d.bottom - t.top) < 2; }), "hiker tabs sit in the dock right above the menu");
    const wt = await page.locator(".board .tile.w").count();
    ok(wt === 0 || await page.locator(".board .tile.w").first().evaluate(el => getComputedStyle(el).backgroundColor) === "rgb(169, 214, 240)", "Peaks: winter tiles light blue");
    // Bonus lists (owner, Dec 11 2026): under the board, one row per list; a list's page is a checklist you tap
    ok(await page.locator(".bonus .bonus-row").count() === await page.evaluate(() => BONUS_LISTS.length) + 2, "Peaks: the Grid, Hiking Simulator + one row per bonus list");
    // Hiking Simulator peaks (owner, Dec 11 2026): ticked from finished simulator hikes, 46 rows under the 19 routes
    await page.evaluate(() => { Data.state.simhikes = [{ id: "s1", person: "d-ash", route: "cascade-and-porter", steps: 11600, date: "2026-12-11" }]; });
    await page.evaluate(() => { location.hash = "#person/d-ash/bonus/sim"; }); await page.waitForTimeout(250);
    ok(await page.locator(".bonus-page .bonus-peak").count() === 46 && await page.locator(".bonus-page .bonus-peak.on").count() === 2 &&
      (await page.locator(".bonus-title .bonus-count").innerText()) === "2 / 46", "Hiking Simulator list: 46 peaks, a finished Cascade and Porter ticks 2");
    await page.evaluate(() => { Data.state.simhikes = []; history.back(); }); await page.waitForTimeout(250);
    // Dec 12 2026 (owner): the X closes a list and lands back at the same spot on Peaks.
    await page.locator(".bonus .bonus-row", { hasText: "Saranac Lake 6" }).scrollIntoViewIfNeeded();
    const spot = await page.evaluate(() => document.querySelector("#app .screen").scrollTop);
    await page.locator(".bonus .bonus-row", { hasText: "Saranac Lake 6" }).click(); await page.waitForTimeout(250);
    ok(await page.locator(".bonus-title .bonus-x").count() === 1, "a bonus list has an X");
    await page.locator(".bonus-x").click(); await page.waitForTimeout(300);
    const back = await page.evaluate(() => document.querySelector("#app .screen").scrollTop);
    ok(/\/peaks$/.test(page.url()) && spot > 200 && Math.abs(back - spot) < 2, "X goes back to Peaks at the same spot (" + spot + " -> " + back + ")");
    await page.locator(".bonus .bonus-row", { hasText: "Saranac Lake 6" }).click(); await page.waitForTimeout(250);
    ok(/#person\/d-ash\/bonus\/saranac-6$/.test(page.url()) && await page.locator(".bonus-page .bonus-peak").count() === 6, "bonus list opens as a 6-row checklist");
    ok((await page.locator(".bonus-links a").allInnerTexts()).join(",") === "Official site" && await page.locator(".bonus-links a").first().getAttribute("target") === "_blank", "a list shows its official site link (new tab)");
    const sl6 = async () => (await page.locator(".bonus-title .bonus-count").innerText()).trim();
    const was = await sl6();
    await page.locator(".bonus-peak", { hasText: "Scarface" }).click(); await page.waitForTimeout(150);
    ok(was === "5 / 6" && await sl6() === "6 / 6" && await page.locator(".bonus-peak.on", { hasText: "Scarface" }).count() === 1, "ticking a peak ticks it and moves the count (" + was + ")");
    ok(await page.evaluate(() => (Data.state.bonus || []).some(t => t.person === "d-ash" && t.peak === "scarface-mountain-3072" && t.on === "Y")), "the tick is saved (Bonus tab row)");
    // Then it asks when (owner, Dec 12 2026): typed like the Log's date box.
    ok(await page.locator(".sheet label", { hasText: "When did you do it?" }).count() === 1, "ticking asks the date");
    await page.locator("#bonus-date").fill("8/14/2025");
    ok((await page.locator(".bonus-when .date-read").innerText()).indexOf("2025") >= 0, "the date line says what will be saved");
    await page.locator(".sheet button", { hasText: "Save" }).click(); await page.waitForTimeout(150);
    ok(await page.locator(".veil").count() === 0 && await page.evaluate(() => Data.state.bonus.some(t => t.peak === "scarface-mountain-3072" && t.date === "2025-08-14")) &&
      (await page.locator(".bonus-peak.on", { hasText: "Scarface" }).innerText()).indexOf("2025") >= 0, "the date is saved with the tick and shown on the row");
    // Notes and photos (owner, Dec 15 2026): tapping a ticked peak opens its sheet again; Untick is in there.
    await page.locator(".bonus-peak", { hasText: "Scarface" }).click(); await page.waitForTimeout(150);
    ok(await page.locator(".veil #bonus-note").count() === 1 && await sl6() === "6 / 6", "tapping a ticked peak opens its notes and photos (still ticked)");
    await page.locator("#bonus-note").fill("Windy on top <b>x</b>");
    await page.locator(".sheet input[type=file]").setInputFiles({ name: "a.jpg", mimeType: "image/jpeg", buffer: require("fs").readFileSync("img/crew-demo/hiker-dolomites.jpg") });
    await page.waitForFunction(() => document.querySelectorAll(".sheet .bonus-photos .thumb").length === 1, null, { timeout: 5000 }).catch(() => {});
    ok(await page.locator(".sheet .bonus-photos .thumb").count() === 1, "a photo added to a bonus peak shows in its sheet");
    await page.screenshot({ path: path.join(OUT, "bonus-details.png") });
    await page.locator(".sheet button", { hasText: "Save" }).click(); await page.waitForTimeout(150);
    ok((await page.locator(".bonus-peak.on", { hasText: "Scarface" }).innerText()).replace(/\s+/g, " ").indexOf("Aug 14, 2025 · Note · 1 photo") >= 0 &&
      await page.evaluate(() => Data.state.bonus.some(t => t.peak === "scarface-mountain-3072" && t.note === "Windy on top <b>x</b>" && t.date === "2025-08-14")), "note saved, date kept; row says date, Note, 1 photo");
    await page.locator(".bonus-peak", { hasText: "Scarface" }).click(); await page.waitForTimeout(150);
    ok(await page.locator("#bonus-note").inputValue() === "Windy on top <b>x</b>", "the note comes back as typed (shown as text)");
    await page.locator(".sheet .bonus-photos .thumb").click(); await page.waitForTimeout(200);
    ok(await page.locator(".photo-viewer .pv-cover", { hasText: "Remove photo" }).count() === 1 && await page.locator(".photo-viewer", { hasText: "Use on trip card" }).count() === 0, "bonus photo opens full screen with Remove, no trip-card button");
    await page.locator(".photo-viewer .pv-close").click(); await page.waitForTimeout(100);
    await page.locator(".sheet button", { hasText: "Untick" }).click(); await page.waitForTimeout(150);
    ok(await sl6() === "5 / 6" && await page.evaluate(() => Data.state.bonus.filter(t => t.person === "d-ash" && t.peak === "scarface-mountain-3072").length === 1), "unticking keeps one row per peak");
    await page.locator(".person-tabs a", { hasText: "Peaks" }).click(); await page.waitForTimeout(200);
    ok(/\/peaks$/.test(page.url()), "Peaks tab goes back from a bonus list");
    await page.goto(base + "#person/d-cedar/bonus/saranac-6"); await page.waitForTimeout(200);
    ok(await page.locator(".bonus-page button.bonus-peak").count() === 0, "someone else's list is read-only");
    await page.goto(base + "#person/d-ash/bonus/adk-100"); await page.waitForTimeout(200);
    const bagged = await page.evaluate(() => Rules.personStats(Data.state, "d-ash").count);
    ok(await page.locator(".bonus-peak.on").count() >= bagged, "46ers on a bonus list tick themselves from the log");
    // Non-Peakbagger challenges (owner, Dec 12 2026): points for waterfalls, and the 4,000-footers explanation.
    await page.goto(base + "#person/d-ash/bonus/hamilton-falls"); await page.waitForTimeout(200);
    ok(await page.locator(".bonus-page .bonus-peak").count() === 19 && (await page.locator(".bonus-title .bonus-count").innerText()) === "0 / 12 points", "waterfall list: 19 falls, 12 points");
    await page.locator(".bonus-peak", { hasText: "OK Slip" }).click(); await page.waitForTimeout(150);
    await page.locator(".sheet .close").dispatchEvent("click"); await page.waitForTimeout(150);
    ok((await page.locator(".bonus-title .bonus-count").innerText()) === "4 / 12 points" && await page.evaluate(() => Data.state.bonus.some(t => t.peak === "ok-slip-falls-0" && t.on === "Y" && !t.date)), "a 4-point fall adds 4; closing the sheet keeps the tick with no date");
    await page.goto(base + "#person/d-ash/bonus/adk-4000-objective"); await page.waitForTimeout(200);
    ok((await page.locator(".bonus-page .fine").innerText()).indexOf("Couchsachraga") >= 0, "4,000-footers page says how it differs from the 46");
    await page.goto(base + "#person/" + await page.evaluate(() => Data.state.me) + "/peaks"); await page.waitForTimeout(300);
    await page.locator(".board .tile").first().click(); await page.waitForTimeout(100);
    ok(await page.locator(".sheet .sheet-stats .stat-row:not(.key-event)").count() === 5, "peak panel shows its numbers");
    ok(await page.locator(".sheet .fine", { hasText: "adirondack.net" }).count() === 1, "peak panel names its source");
    // Peak card (round 16): the elevation outline on top, no photo background, no Add photo buttons
    ok(await page.locator(".sheet .peak-hero .hero-art").count() === 1 && await page.locator(".sheet.photo-bg, .sheet .photo-btns").count() === 0, "peak card: outline graphic, no photos");
    await page.locator(".sheet .close").last().evaluate(b => b.click());
    // The + sits in the bottom row and opens a menu: Plan a trip, Log a hike, Log some Stewart's Scoops (owner, Dec 8 2026)
    await page.goto(base + "#crew"); await page.waitForTimeout(200);
    // Round 16 (owner, Dec 9 2026): a sourced fun fact replaced the logo; tap for the next one
    const f1 = await page.locator(".crew .fact-text").innerText();
    // The first one is picked at random and may be a crew tip (no source link, owner Dec 10 2026).
    const isTip = /Tip from|Reminder from|Trail tip/i.test(await page.locator(".crew .fact-kicker").innerText());
    ok(f1.length > 10 && (isTip || await page.locator(".crew .fact-src").getAttribute("href")) && await page.locator(".top .log-btn").count() === 0, "crew (start page): fun fact with source up top, no + up top");
    await page.locator(".crew .fact").click();
    ok(await page.locator(".crew .fact-text").innerText() !== f1, "crew: tapping the fact shows another");
    ok(await page.locator(".crew .fine").count() === 0, "crew: no demo note");
    // Round 17: the fun fact sits under the tiles; together they reach down to the menu
    ok(await page.evaluate(() => { var f = document.querySelector(".crew .fact-box").getBoundingClientRect(), g = document.querySelector(".crew-grid").getBoundingClientRect(), t = document.querySelector(".tabs").getBoundingClientRect();
      return f.top >= g.bottom - 1 && t.top - f.bottom < 40 && f.width >= innerWidth - 48; }), "crew: tiles, then the full-width fun fact, down to the bottom row");
    await page.goto(base + "#trips"); await page.waitForTimeout(200);
    ok(await page.locator(".top .log-btn").count() === 0 && await page.locator(".top h1:not(.sr-only)").count() === 0, "main screens: no title, no + up top");
    ok(await page.locator(".top.bare").evaluate(el => el.getBoundingClientRect().height < 24 && el.querySelectorAll(":scope > :not(.sr-only)").length === 0), "main screens: no visible header, just a small top gap");
    await page.locator(".tabs .log-btn").click(); await page.waitForTimeout(200);
    ok(await page.locator(".new-menu a").count() === 4, "+ menu: four choices (Plan, Log a hike, Log another trip, Scoops; the Hiking Simulator moved to Crew)");
    await page.locator(".new-menu a", { hasText: "Log a hike" }).click(); await page.waitForTimeout(200);
    ok(/#log$/.test(page.url()) && await page.locator("#date").count() === 1 && await page.locator(".veil").count() === 0, "+ menu opens Log and closes");
    // Hiking Simulator (owner, Dec 11 2026): one tap = one step, kept on the phone, finishing earns the badge
    // Its tab sits in the bottom row, and the X closes it back to Crew (owner, Dec 11 2026)
    await page.goto(base + "#crew"); await page.waitForTimeout(200);
    await page.locator("nav.tabs a[href='#hike/pick']").click(); await page.waitForTimeout(200);
    ok(await page.locator(".hike-route").count() > 0, "the Simulator tab in the bottom row opens the list of hikes");
    await page.locator(".hike-x").click(); await page.waitForTimeout(200);
    ok(await page.evaluate(() => location.hash) === "#crew", "the X closes the Hiking Simulator back to Crew");
    await page.goto(base + "#hike/pick"); await page.waitForTimeout(200);
    ok(await page.locator(".hike-route").count() === 19, "hike: all 19 routes to pick from");
    await page.locator(".hike-route", { hasText: "Cascade and Porter" }).click(); await page.waitForTimeout(200);
    for (const f of ["L", "R", "L", "L", "R", "L"]) await page.locator(".hike-foot[data-foot='" + f + "']").dispatchEvent("pointerdown");
    await page.reload(); await page.waitForTimeout(300);
    ok((await page.locator(".hike-count b").innerText()) === "5", "hike: left/right buttons, feet take turns (same foot twice = no step), still there after closing (owner, Dec 12 2026)");
    ok(/ to the top$/.test(await page.locator(".hike-time").innerText()) && (await page.locator(".hike-count small").innerText()) === "steps" && !(await page.locator(".tabs").isVisible()) &&
      await page.locator(".hike").evaluate(el => getComputedStyle(el).backgroundColor === "rgb(255, 255, 255)"), "hike: white page, just steps and time to the top, no bottom row (owner, Dec 11 2026)");
    await page.locator(".hike-x").click(); await page.waitForTimeout(200);
    ok(await page.evaluate(() => location.hash) === "#hike/pick" && await page.locator(".hike-route").count() === 19, "the X on a hike goes back to the hike list (owner, Dec 11 2026)");
    ok(await page.locator(".hike-gear-btn").count() === 0, "hike list: no Customize button on the list (owner, Dec 12 2026, round 7)");
    // "Customize" (owner, Dec 11-12 2026): a panel 3/4 of the screen tall, opened from the game; packs and colours
    // unlock by steps and only show once unlocked; accessories in categories, one worn from each; up to 3 cheat codes;
    // the head is the signed-in hiker's own (no head picker). In demo mode everything is unlocked unless the demo
    // switch is off. Winter switched off for the counts.
    await page.evaluate(() => { localStorage.setItem("pb-hiker-winter", "0"); });
    await page.locator(".hike-route.going").click(); await page.waitForTimeout(200);
    await page.locator(".hike-pick-btn").click(); await page.waitForTimeout(400);
    const sheetH = await page.locator(".hike-sheet").evaluate(el => el.getBoundingClientRect().height / innerHeight);
    const sub = async (t) => { await page.locator(".gear-menu", { hasText: t }).click(); await page.waitForTimeout(150); };
    const gearBack = async () => { await page.locator(".gear-back").click(); await page.waitForTimeout(150); };
    ok(Math.abs(sheetH - 0.75) < 0.02 && (await page.locator(".hike-sheet h2").innerText()) === "Customize" && await page.locator(".gear-head").count() === 0 &&
      await page.locator(".gear-tile").count() === 0 && await page.locator(".gear-unlocks").count() === 0 && await page.locator(".gear-menus.pair .gear-menu").count() === 3 && /^Virtual Peak Prizes\s*46 of 46 unlocked/.test(await page.locator(".gear-menu").nth(2).innerText()) &&
      /^Accessories\s*\d+ of \d+ unlocked/.test(await page.locator(".gear-menu").first().innerText()) && /^Peak Power-ups\s*\d+ of \d+ unlocked/.test(await page.locator(".gear-menu").nth(1).innerText()) &&
      await page.locator(".gear-menu").first().evaluate(el => el.getBoundingClientRect().right <= el.nextElementSibling.getBoundingClientRect().left),
      "customize: 3/4 panel, three buttons, Accessories, Peak Power-ups, Virtual Peak Prizes, each 'N of M unlocked' (owner, Dec 17 2026)");
    await sub("Virtual Peak Prizes");
    ok(await page.locator(".gear-tiles .gear-tile").count() === 46 && /Shardblade/.test(await page.locator(".gear-tile").first().innerText()) && /^Shardblade\s*1 virtual peak/.test(await page.locator(".gear-unlocks li").first().innerText()) && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      "Virtual Peak Prizes: the 46 weapons in their own section, Shardblade first at 1 virtual peak, no Weapon label (owner, Dec 17 and 18 2026)");
    await gearBack();
    await sub("Accessories");
    ok(await page.locator(".gear-tile").count() - await page.locator(".gear-cats .gear-tile").count() === 9 && await page.locator(".gear-colour").count() === 29 && await page.locator(".gear-colours").evaluate(el => el.scrollWidth > el.clientWidth && getComputedStyle(el).flexWrap === "nowrap") && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "accessories submenu: backpacks and pack colours are inside it (owner, Dec 17 2026)");
    ok(await page.locator(".gear-cats .gear-tile").count() === 104 && await page.locator(".gear-cats .gear-tile canvas").count() === 104 && await page.locator(".gear-cats h3.gear-title").count() === 7 && await page.locator(".gear-suggest-in").count() === 1 && await page.locator(".gear-unlocks li").count() >= 45,
      "accessories submenu: 104 accessories (Loki in a poncho, the 1-billion-step secret formula, 42 of the 50 Dec 18 ideas and 7 under-the-sea ones added Dec 18 2026), weapons moved to Virtual Peak Prizes and the last 7 drafts put in the game Dec 17 2026 (two notebook pets Dec 15, nine new ones the owner put in the game Dec 16 2026, Black flies moved over from Peak Power-ups Dec 17; Unicorn horn, wig, mustache, trekking poles, superhero suit, sandals, camp chair, hammock deleted Dec 17; 45 virtual peak weapons, Rex and Hector and Edna in the game, Sunglasses deleted, Jetpack made a Peak Power-up, Dec 17), each a tile with a little picture and a title like Backpack (owner, Dec 17 2026), everything open in demo mode, its own unlock list at the bottom");
    await page.locator(".gear-cats .gear-tile", { hasText: "Bandana" }).click(); await page.waitForTimeout(100);
    await page.locator(".gear-cats .gear-tile", { hasText: "Sun hat" }).click(); await page.waitForTimeout(100);
    await page.locator(".gear-cats .gear-tile", { hasText: "Cape" }).click(); await page.waitForTimeout(100);
    ok(await page.locator(".gear-cats .gear-tile.on").count() === 2 && await page.locator(".gear-cats .gear-tile.on", { hasText: "Sun hat" }).count() === 1,
      "customize: one accessory per category, a new one replaces the old (owner, Dec 12 2026, round 7)");
    await gearBack(); await sub("Peak Power-ups");
    ok(await page.locator(".gear-list .gear-row:disabled").count() === 0 && await page.locator(".gear-unlocks").count() === 0, "Peak Power-ups submenu: all open in demo mode, no unlock list (owner, Dec 17 2026)");
    for (let i = 0; i < 4; i++) { await page.locator(".gear-list .gear-row").nth(i).click(); await page.waitForTimeout(150); }
    const onNames = async () => (await page.locator(".gear-list .gear-row.on b").allInnerTexts()).map(t => t.split("\n")[0]);
    const was3 = await onNames(), fifth = page.locator(".gear-list .gear-row:not(.on)").first(), fifthName = (await fifth.locator("b").innerText()).split("\n")[0];
    await fifth.click(); await page.waitForTimeout(150);
    const now = await onNames();
    ok(was3.length === 3 && now.length === 3 && now.includes(fifthName) && now.filter(x => was3.includes(x)).length === 2 && /Select any three/.test(await page.locator(".hike-sheet-body").innerText()),
      "customize: 3 Peak Power-ups at a time; a 4th drops the first one picked (owner, Dec 17 2026)");
    await page.locator(".hike-sheet-x").click(); await page.waitForTimeout(300);
    ok(await page.locator(".hike-veil").count() === 0, "customize: the X closes the panel");
    await page.evaluate(() => { localStorage.setItem("pb-hiker-winter", "1"); });
    await page.locator(".hike-pick-btn").click(); await page.waitForTimeout(400); await sub("Accessories");
    ok(await page.locator(".gear-cats .gear-tile", { hasText: "Expedition suit" }).count() === 0 && await page.locator(".gear-cats .gear-tile", { hasText: "Cape" }).count() === 1 && await page.locator(".gear-cats .gear-tile").count() === 104,
      "customize: winter accessories are switched off for now, so the summer ones stay in winter (owner, Dec 17 2026)");
    await page.locator(".hike-sheet-x").click(); await page.waitForTimeout(300);
    await page.evaluate(() => { localStorage.setItem("pb-hiker-all", "0"); localStorage.setItem("pb-hiker-winter", "0"); });
    await page.locator(".hike-pick-btn").click(); await page.waitForTimeout(400); await sub("Accessories");
    ok(await page.locator(".gear-tile").count() - await page.locator(".gear-cats .gear-tile").count() === 1 && await page.locator(".gear-colour").count() === 3 &&
      await page.locator(".gear-unlocks li b small").evaluateAll(els => els.filter(e => /^Pack( colour)?$/.test(e.textContent)).length) === 34, "accessories: locked packs and colours are hidden (Red, Black, White free), their 34 unlocks (baby carrier added Dec 18 2026) in the list at the bottom (owner, Dec 12 and 16 2026)");
    await gearBack();
    await sub("Accessories");
    ok(await page.locator(".gear-cats .gear-tile").count() === 0, "accessories: none open at 0 steps");
    await gearBack();
    const codes = () => page.locator(".gear-list");
    await page.fill(".gear-fake", "0"); await page.locator(".gear-fake").dispatchEvent("change"); await page.waitForTimeout(100);
    await sub("Peak Power-ups");
    var lockedAll = await codes().locator(".gear-row.locked").count();
    await gearBack();
    await page.fill(".gear-fake", "46"); await page.locator(".gear-fake").dispatchEvent("change"); await page.waitForTimeout(100);
    await sub("Peak Power-ups");
    ok(lockedAll === 46 && await codes().locator(".gear-row.locked").count() === 0, "Peak Power-ups: all 45 locked (owner cut 7, then Summit fever, then Speed walker, then Tent and Jetpack added, Dec 17 2026) at 0 peaks, all open at 46 with the demo override");
    ok(await page.locator(".hike-sheet .gear-dev").count() === 0, "customize: developer mode isn't in it any more (owner, Dec 16 2026)");
    await page.locator(".hike-sheet-x").click(); await page.waitForTimeout(300);
    // Developer mode: one on/off button, no menu (owner, Dec 17 2026)
    await page.evaluate(() => localStorage.setItem("pb-dev-on", "0"));
    const devBtn = page.locator(".hike-dev-btn");
    ok(await devBtn.innerText() === "Developer mode: off" && await page.locator(".hike-dev-row").count() === 0, "developer mode: starts off, no test rows");
    await devBtn.click(); await page.waitForTimeout(300);
    ok(await devBtn.innerText() === "Developer mode: on" && await devBtn.getAttribute("aria-pressed") === "true" && await page.locator(".hike-sheet").count() === 0 &&
      await page.locator(".hike-dev-row").count() === 2 && await page.locator(".hike-powers.all .hike-power").count() >= 44,
      "developer mode on: no menu, every Peak Power-up + weather + interaction buttons on the game screen");
    { // every Peak Power-up lasts 7 s then recharges 7 s, switches too (owner, Dec 17 2026)
      const tiny = page.locator(".hike-power", { hasText: "Tiny mode" });
      await tiny.click(); await page.waitForTimeout(300);
      const sel = !(await page.evaluate(() => HikeGear.on("tiny"))) && await tiny.evaluate(el => el.classList.contains("sel") && getComputedStyle(el).backgroundColor === "rgb(0, 0, 0)") &&
        await page.locator(".hike-go").isHidden() && await page.locator(".hike-feet.pw-ready").count() === 1 &&
        await page.locator(".hike-foot").first().evaluate(el => getComputedStyle(el).backgroundColor === "rgb(0, 0, 0)");
      ok(sel, "Peak Power-ups: a small button only selects it (black); a walking one keeps Left / Right, black while charged (owner, Dec 17 2026)");
      const foot = await page.evaluate(() => JSON.parse(localStorage.getItem(HikeGear.mine("pb-hike"))).foot);
      await page.locator(foot === "L" ? ".hike-foot[data-foot=R]" : ".hike-foot[data-foot=L]").dispatchEvent("pointerdown"); await page.waitForTimeout(300);
      const on1 = await page.evaluate(() => HikeGear.on("tiny")) && await tiny.evaluate(el => el.classList.contains("run")) && await page.locator(".hike-feet.pw-ready").count() === 0;
      await page.waitForTimeout(10200);
      const off = !(await page.evaluate(() => HikeGear.on("tiny"))) && await page.locator(".hike-power.rest", { hasText: "Tiny mode" }).count() === 1 &&
        await page.locator(".hike-foot .hike-fill").count() === 0; // no bar on Left / Right (owner, Dec 17 2026)
      ok(on1 && off && await page.evaluate(() => HikeItems.POWERS.every(k => { const want = k.kind === "deck" ? 5 : (k.kind === "ride" || k.kind === "hold") && k.id !== "gravity" ? 4 : 7; return k.secs === want && (!k.ride || k.ride.secs === want) && HikeItems.waitOf(k.id) === 7; }) && HikeHeli.S === 4),
        "Peak Power-ups: 7 s recharge for all; 7 s on, rides and holds 4 s, decks 5 s (owner, Dec 20 2026: \"7 on, 7 off\", then faster but shorter)");
    }
    { // passing hikers and animals never close together (owner, Dec 17 2026): over 100 miles, every animal is at least
      // ~120 steps from where you meet a hiker coming down
      const r = await page.evaluate(() => {
        const ft = 5280 / HikeSim.STEPS_PER_MILE, a = HikeArt.critters(0, 528000), m = [];
        for (let i = 0; i < 528000 / HikeMeet.GAP + 2; i++) { const x = HikeMeet.meetAt(i); if (x >= 0) m.push(x); }
        const near = a.map(s => Math.min(...m.map(x => Math.abs(s.at - x))) / ft), avg = (v) => Math.round(v.reduce((t, x) => t + x, 0) / v.length);
        const gaps = (v) => v.slice(1).map((x, i) => (x - v[i]) / ft);
        return { n: a.length, min: Math.round(Math.min(...near)), near: avg(near), hikers: avg(gaps(m)), animals: avg(gaps(a.map(s => s.at))),
          alt: a.every((s, i) => i === 0 || m.some(x => x > a[i - 1].at && x < s.at)) };
      });
      // owner, Dec 17 2026: "Hiker: every 1,000, an animal every 1,000, plus or minus for both, and about 500 steps between each"
      ok(r.n > 100 && r.min >= 230 && r.near >= 430 && Math.abs(r.hikers - 1000) < 30 && Math.abs(r.animals - 1000) < 30 && r.alt,
        "Simulator: hikers and animals take turns, each about every 1,000 steps, about 500 apart " + JSON.stringify(r));
    }
    { // a hold one: hold the go button (Car), a ride: "Get a ride" (Friendly stranger)
      await page.locator(".hike-power", { hasText: "Friendly stranger" }).click(); await page.waitForTimeout(200);
      ok(await page.locator(".hike-go").innerText() === "Get a ride", "Friendly stranger: go button says Get a ride (owner, Dec 17 2026)");
      await page.locator(".hike-power", { hasText: /^Car$/ }).click(); await page.waitForTimeout(200);
      const s0 = await page.evaluate(() => JSON.parse(localStorage.getItem(HikeGear.mine("pb-hike"))).steps);
      const box = await page.locator(".hike-go").boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.waitForTimeout(1000);
      const word = await page.locator(".hike-go").innerText(); await page.waitForTimeout(9300); await page.mouse.up();
      await page.waitForTimeout(300);
      const s1 = await page.evaluate(() => JSON.parse(localStorage.getItem(HikeGear.mine("pb-hike"))).steps);
      ok(s1 - s0 >= 95 && s1 - s0 <= 100 && await page.locator(".hike-power.rest", { hasText: /^Car$/ }).count() === 1 && await page.locator(".hike-power.rest .hike-fill.load").count() === 1 &&
        await page.locator(".hike-go").isHidden() && await page.locator(".hike-foot").first().isVisible() && word === "Hit the gas",
        "Car: holding the go button for the whole 10 s drives 100 steps, the button keeps saying Hit the gas; then it is put away (Left / Right back) and recharges on its small button (owner, Dec 17 2026) " + (s1 - s0) + " " + word);
      await page.waitForTimeout(4500);
      // every ride starts and ends on the ground (owner, Dec 17 2026): where you're drawn at the very start and end
      const air = await page.evaluate(() => {
        const g = document.createElement("canvas").getContext("2d"), bad = [];
        ["zip", "bushwhack", "jump", "cannon", "rocket", "glider", "tramp", "hotair", "teleport", "gravity", "eagle", "warp", "dragon", "ufo"].forEach(kind => {
          [0, 1].forEach(f => { let y = 0; g.setTransform(1, 0, 0, 1, 0, 0); HikeRides.draw(g, kind, f, 0, 0, 0, (c) => { y = Math.min(y, c.getTransform().f); });
            if (y < (kind === "dragon" ? -30 : kind === "tramp" ? -12 : -6)) bad.push(kind + "@" + f + ":" + Math.round(y)); });
        });
        return bad;
      });
      ok(air.length === 0, "rides: every one starts and ends on the ground " + air.join(" "));
      // the world reacts (owner's notes, Dec 17 2026): what's running hits things near you, and it stays hit after
      const world = await page.evaluate(() => {
        const R = {}; HikeWorld.frame(R, "golf", 1000); const golf = HikeWorld.passer(77, 1050), far = HikeWorld.passer(78, 1300);
        HikeWorld.frame(R, "", 1000); const kept = HikeWorld.passer(77, 1300);
        HikeWorld.frame(R, "trex", 2000); HikeWorld.passer(79, 2020);
        HikeWorld.frame(R, "mule", 3000); const ride = HikeWorld.animal(80, 3010, 1).gone;
        HikeWorld.frame({}, "", 0); // a new hike: all back
        return !golf.gone && kept !== null && HikeWorld.passer(77, 1050).lift === 0 && ride && !HikeWorld.animal(80, 3010, 1).gone && far.lift === 0;
      });
      ok(world, "Peak Power-ups: the world reacts (golf swing, T. rex, mule stack), kept for the hike, reset on a new one (owner, Dec 17 2026)");
      // boards and skates (owner, Dec 17 2026): the go button gets you on, then Kickflip / Coast / Pump; the 5 s start with the first push
      const steps = () => page.evaluate(() => JSON.parse(localStorage.getItem(HikeGear.mine("pb-hike"))).steps);
      await page.locator(".hike-power", { hasText: /^Skateboard$/ }).click(); await page.waitForTimeout(150);
      const hopOn = await page.locator(".hike-go").isHidden() ? "Hop on" : "go showing"; // picking it puts you on it (owner, Dec 17 2026)
      const armed = await page.locator(".hike-feet.decking.deck-board").count() === 1 && await page.locator(".hike-deck-trick").innerText() === "Kickflip" &&
        !(await page.locator(".hike-deck-coast").isVisible()) && await page.locator(".hike-deck-push").innerText() === "Push" && !(await page.locator(".hike-foot").first().isVisible()) &&
        await page.locator(".hike-power.run", { hasText: "Skateboard" }).count() === 0;
      const b0 = await steps();
      for (let i = 0; i < 3; i++) { await page.locator(".hike-deck-push").dispatchEvent("pointerdown"); await page.waitForTimeout(60); }
      await page.waitForTimeout(1000); // speed carries over: the pushes roll you on (owner, Dec 19 2026)
      const pumped = await steps() - b0, running = await page.locator(".hike-power.run", { hasText: "Skateboard" }).count() === 1;
      await page.waitForTimeout(9300);
      ok(hopOn === "Hop on" && armed && pumped >= 3 && running && await page.locator(".hike-feet.decking").count() === 0 && await page.locator(".hike-power.rest", { hasText: "Skateboard" }).count() === 1,
        "Skateboard: picking it puts you on it, Kickflip and Push (no Coast button; letting go rolls on, Dec 19 2026) in place of Left / Right; its 10 s start with the first pump; off and recharging after (owner, Dec 17 2026) " + pumped);
      await page.locator(".hike-power", { hasText: /^Bike$/ }).click(); await page.waitForTimeout(150);
      const bikeSel = await page.locator(".hike-feet.pedalling").count() === 1 && await page.locator(".hike-pedal").first().isVisible() &&
        await page.locator(".hike-go").innerText() === "Wheelie" && await page.locator(".hike-go").isDisabled() && !(await page.evaluate(() => HikeGear.on("bike")));
      for (const sd of ["L", "R", "L", "R"]) { await page.locator(`.hike-pedal[data-pedal=${sd}]`).dispatchEvent("pointerdown"); await page.waitForTimeout(80); }
      ok(bikeSel && await page.locator(".hike-power.run", { hasText: /^Bike$/ }).count() === 1 && !(await page.locator(".hike-go").isDisabled()),
        "Bike: picking it shows both pedals and Wheelie at once; the first pedal starts it; Wheelie wakes up after a few pedals (owner, Dec 17 2026)");
      await page.waitForTimeout(10300);
      await page.locator(".hike-power", { hasText: /^Bunny hop$/ }).click(); await page.waitForTimeout(200);
      const ears = await page.locator(".hike-feet.act-single").count() === 1 && !(await page.locator(".hike-foot").first().isVisible()) &&
        await page.locator(".hike-go").innerText() === "Hop" && await page.locator(".hike-go").evaluate(el => getComputedStyle(el).backgroundColor === "rgb(0, 0, 0)") &&
        await page.locator(".hike-go").evaluate(el => Math.abs(el.getBoundingClientRect().height - 72) < 3) && !(await page.evaluate(() => HikeGear.on("bunny")));
      const h0 = await steps(); await page.locator(".hike-go").click(); await page.waitForTimeout(600); await page.locator(".hike-go").click(); await page.waitForTimeout(600);
      ok(ears && await steps() - h0 === 4 && await page.evaluate(() => HikeGear.on("bunny")),
        "Bunny hop picked: a black Hop button where Left / Right were; pressing it starts the 10 s and hops (owner, Dec 17 2026)");
      await page.locator(".hike-power", { hasText: /^Bunny hop$/ }).click(); await page.waitForTimeout(200);
      ok(await page.locator(".hike-foot").first().isVisible(), "a picked Peak Power-up tapped again is put away: Left / Right are back");
      await page.waitForTimeout(10300);
      await page.evaluate(n => { const k = HikeGear.mine("pb-hike"), g = JSON.parse(localStorage.getItem(k)); g.steps = n; g.wait = {}; localStorage.setItem(k, JSON.stringify(g)); }, s0); // back to where it was
    }
    ok(await page.evaluate(() => HikeItems.GEAR.filter(k => k.draft && !k.winter).every(k => HikeItems.offered(k) && HikeGear.unlocked(k))), "developer mode on: new ideas (drafts) open too");
    await devBtn.click(); await page.waitForTimeout(300);
    ok(await devBtn.innerText() === "Developer mode: off" && await page.locator(".hike-dev-row").count() === 0 &&
      await page.evaluate(() => HikeItems.GEAR.filter(k => k.draft).every(k => !HikeItems.offered(k))), "developer mode off: test rows and new ideas gone");
    await page.evaluate(() => { [HikeGear.mine("pb-hiker"), "pb-hiker-peaks", "pb-hiker-all", "pb-hiker-winter"].forEach(k => localStorage.removeItem(k)); });
    await page.goto(base + "#hike/pick"); await page.waitForTimeout(200);
    ok(await page.locator(".hike-route").first().evaluate(el => el.classList.contains("going") && /^5 \/ 11,600/.test(el.querySelector(".hike-taps").textContent) && !!el.querySelector(".hike-bar i")),
      "hike list: the hike in progress is on top with its progress (owner, Dec 11 2026)");
    ok(await page.evaluate(() => { const b = document.querySelector(".hike-board").getBoundingClientRect(); return b.height <= innerHeight / 3 + 1 && getComputedStyle(document.querySelector(".hike-board")).backgroundColor === "rgb(255, 255, 255)"; }) &&
      /^1ST$/.test(await page.locator(".hike-board-at").first().innerText()), "leaderboard: an arcade high-score panel, white (inverted, owner Dec 17 2026), at most a third of the screen (owner, Dec 17 2026)");
    ok(await page.locator(".hike-board li").count() === await page.evaluate(() => App.hikers().length) &&
      await page.evaluate(() => { const b = document.querySelector(".hike-board"), s = document.querySelector(".hike-start"); return !!b && !!s && !!(b.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING) && s.textContent === "Select a hike to begin."; }),
      "hike list: leaderboard with every hiker, above 'Select a hike to begin.' (owner, Dec 17 2026)");
    await page.locator(".hike-route.going").click(); await page.waitForTimeout(200);
    ok((await page.locator(".hike-count b").innerText()) === "5", "hike list: tapping the hike in progress carries on where it was");
    await page.evaluate(() => { const k = HikeGear.mine("pb-hike"), g = JSON.parse(localStorage.getItem(k)); g.steps = 11599; g.foot = "L"; g.sel = undefined; localStorage.setItem(k, JSON.stringify(g)); });
    await page.reload(); await page.waitForTimeout(300);
    await page.locator(".hike-foot[data-foot='R']").dispatchEvent("pointerdown"); await page.waitForTimeout(5000); // the drive home plays first (owner, Dec 12 2026)
    ok(await page.locator(".sheet", { hasText: "Back at the car" }).count() === 1, "hike: last step = drive home, then back at the car");
    const me = await page.evaluate(() => Data.state.me);
    ok(await page.evaluate((id) => Hike.badge(id).got, me), "hike: finishing earns the Sore Thumbs badge");
    ok(await page.evaluate(() => Data.state.simhikes.some(x => x.person === Data.state.me && x.route === "cascade-and-porter")), "hike: the finish is saved to the shared data (so everyone sees the badge)");
    await page.evaluate(() => localStorage.removeItem(HikeGear.mine("pb-hike")));
    // Map: every hiker's name fits across the top, nothing scrolls sideways
    await page.goto(base + "#map"); await page.waitForTimeout(400);
    ok(await page.locator(".map-chips").evaluate(el => el.scrollWidth <= el.clientWidth + 1), "map: names fit, no sideways scroll");
    // Trailheads (owner, Dec 10 2026): every planner trailhead named zoomed out; AMR and Roaring Brook share a P until zoom 15
    const thNames = await page.locator(".th-label").allInnerTexts(), thCount = await page.evaluate(() => TRAILHEAD_POINTS.length);
    ok(thNames.length === thCount - 1 && thNames.some(t => /AMR[\s\S]*Roaring Brook/.test(t)) && await page.locator(".th-label.hide").count() === 0, "map: trailheads named, AMR + Roaring Brook joined " + thNames.length);
    // Double tap on an empty spot zooms in one step (owner, Dec 16 2026; js/maptap.js)
    { const spot = await page.evaluate(() => { for (let y = 300; y < 600; y += 23) for (let x = 60; x < 330; x += 31) { const el = document.elementFromPoint(x, y);
        if (el && el.closest("#map") && !el.closest(".leaflet-marker-icon, .leaflet-control, .leaflet-interactive, button, a")) return [x, y]; } return null; });
      const z0 = await page.evaluate(() => document.querySelector("#map").leafletMap.getZoom());
      if (spot) { await page.touchscreen.tap(spot[0], spot[1]); await page.waitForTimeout(100); await page.touchscreen.tap(spot[0], spot[1]); await page.waitForTimeout(600); }
      ok(spot && await page.evaluate(() => document.querySelector("#map").leafletMap.getZoom()) === z0 + 1, "map: double tap zooms in one step"); }
    await page.evaluate(() => document.querySelector("#map").leafletMap.setView([44.1501, -73.7678], 15) && 0); await page.waitForTimeout(400);
    ok(await page.locator(".th-label", { hasText: "Roaring Brook Falls" }).count() === 1 && await page.locator(".th-label", { hasText: "AMR" }).count() === 1, "map: AMR and Roaring Brook split zoomed in");
    await page.goto(base + "#person/d-ash/stats"); await page.waitForTimeout(200);
    ok(await page.locator(".stat-row", { hasText: "Together with Birch" }).count() === 1, "couple goal shows on a member's stats");
    ok(errors.length === 0, "peaks: no script errors " + errors.join(" | "));
    await ctx.close();
  }

  // --- Plan a trip (owner, Dec 9 2026, round 19): days, single peaks + whole groups, saved as an "Upcoming" trip that starts a log ---
  if (part("plan")) {
    const ctx = await newPhone({ ...devices["iPhone 15"] });
    await ctx.route(/opentopomap|nationalmap|open-meteo/, r => r.abort());
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", note(errors));
    page.on("dialog", d => d.accept());
    await page.goto(base); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
    await page.goto(base + "#plan"); await page.waitForTimeout(300);
    await page.fill("#pstart", "2099-07-10"); await page.locator("#pstart").dispatchEvent("change");
    await page.fill("#pend", "2099-07-12"); await page.locator("#pend").dispatchEvent("change");
    while (await page.locator(".plan .chips").first().locator('.chip[aria-pressed="false"]').count()) await page.locator(".plan .chips").first().locator('.chip[aria-pressed="false"]').first().click(); // everyone going
    ok(await page.locator(".plan .plan-step .step-no").count() === 5 && await page.locator(".plan ol.criteria li").count() === 4, "plan: five numbered steps; numbered suggestion criteria");
    ok(await page.locator(".plan", { hasText: "Team needs" }).count() === 0 && await page.locator(".plan .chip", { hasText: /^Add$/ }).count() === 0, "plan: no team-needs line, no Add button");
    ok(await page.locator(".plan h3.sub", { hasText: /Hike groups|Single peaks/ }).count() === 0 && await page.locator(".plan ol.sugg-list > li.sugg").count() >= 1, "plan: one numbered suggestion list");
    ok(await page.locator(".plan .held-why", { hasText: /is saving Allen for their 46th/ }).count() === 1, "plan: a group held for someone's 46th says so");
    ok(await page.locator(".plan ol.sugg-list > li.sugg").count() > 8, "plan: every group with something new is suggested (no cut-off)");
    const multi = await page.locator(".plan ol.sugg-list > li.sugg").evaluateAll(ls => ls.findIndex(l => l.querySelectorAll(".pick-row").length >= 2));
    const firstGroup = page.locator(".plan ol.sugg-list > li.sugg").nth(multi);
    ok(await page.locator(".plan ol.sugg-list > li.sugg").evaluateAll(ls => ls.every(l => l.querySelector(".group-name"))), "plan: every group, one-peak groups too, has a title");
    const groupSize = await firstGroup.locator(".pick-row").count();
    await firstGroup.locator(".group-name").click();
    const groupN = (parseInt(await page.locator(".plan .picked-line").innerText()) || 0);
    ok(groupSize >= 2 && groupN === groupSize, "plan: tapping a group name picks all its peaks (" + groupN + "/" + groupSize + ")");
    ok(await page.locator(".plan .pick-row .faces").count() > 0, "plan: heads show who still needs each peak");
    await page.locator(".plan .sugg-list .pick-row", { hasText: /^Esther$/ }).first().click();
    ok((parseInt(await page.locator(".plan .picked-line").innerText()) || 0) === groupN + 1, "plan: a single peak button adds just that peak");
    await page.fill("#pnick", "Test plan");
    await page.fill("#pdoc", "https://docs.google.com/document/d/test");
    await page.getByRole("button", { name: "Save plan" }).click(); await page.waitForTimeout(400);
    const id = await page.evaluate(() => Data.state.trips.filter(t => t.status === "plan" && t.title === "Test plan")[0].id);
    ok(page.url().endsWith("#planned/" + id) && await page.locator(".planned .plan-badge", { hasText: "Upcoming" }).count() === 1, "plan saved: its plan page opens, marked Upcoming");
    ok(await page.locator(".planned .trip-date").innerText().then(t => /to/.test(t)), "plan page: several days");
    ok(await page.locator(".planned a.doc-btn", { hasText: "trip plan" }).getAttribute("href") === "#tripdoc/" + id, "plan page: links the trip doc (demo: the made-up page)");
    await page.goto(base + "#trips"); await page.waitForTimeout(200);
    ok(await page.locator(".trip-tile", { hasText: "Test plan" }).locator(".plan-badge", { hasText: "Upcoming" }).count() === 1, "plan shows in the trip list, marked Upcoming");
    await page.goto(base + "#plan/" + id); await page.waitForTimeout(300);
    ok((parseInt(await page.locator(".plan .picked-line").innerText()) || 0) === groupN + 1 && await page.inputValue("#pnick") === "Test plan", "Edit plan: comes back filled in");
    await page.goto(base + "#trips"); await page.waitForTimeout(200);
    await page.locator(".trip-tile", { hasText: "Test plan" }).click(); await page.waitForTimeout(250);
    ok(page.url().endsWith("#planned/" + id), "a plan's tile opens its plan page");
    await page.getByRole("link", { name: "Start the trip log" }).click(); await page.waitForTimeout(300);
    ok(page.url().endsWith("#log/" + id) && await page.locator(".log .picked .chip").count() === groupN + 1 && await page.inputValue("#date") === "Jul 10, 2099", "Start the trip log: Log filled in from the plan");
    await page.getByRole("button", { name: "Save trip" }).click(); await page.waitForTimeout(500);
    const after = await page.evaluate(id => { const t = Data.state.trips.filter(x => x.id === id)[0]; return [t.status, Rules.liveClimbs(Data.state).filter(c => c.trip === id).length]; }, id);
    ok(after[0] === "" && after[1] >= groupN + 1, "logged plan becomes a real trip with climbs (" + after + ")");
    ok(errors.length === 0, "plan: no script errors " + errors.join(" | "));
    await ctx.close();
  }

  // --- Plan page and Crew line (owner, Dec 10 2026): links only; the trip doc holds the rest ---
  if (part("planpage")) {
    const ctx = await newPhone({ ...devices["iPhone 15"] });
    await ctx.route(/opentopomap|nationalmap|archive-api\.open-meteo|exactdn/, r => r.abort());
    // A stand-in forecast answer: one sunny day per day asked for (the cloud can't reach Open-Meteo).
    await ctx.route(/api\.open-meteo\.com\/v1\/forecast/, r => {
      const u = new URL(r.request().url()), days = [];
      for (let d = new Date(u.searchParams.get("start_date") + "T12:00:00Z"); d.toISOString().slice(0, 10) <= u.searchParams.get("end_date"); d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10));
      const n = days.length, fill = v => days.map(() => v);
      r.fulfill({ contentType: "application/json", body: JSON.stringify({ daily: { time: days, weather_code: fill(1), temperature_2m_max: fill(55), temperature_2m_min: fill(38),
        precipitation_sum: fill(0), snowfall_sum: fill(0), wind_speed_10m_max: fill(12), wind_gusts_10m_max: fill(25) } }) });
    });
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", note(errors));
    await page.goto(base); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
    await page.goto(base + "#planned/demo-plan-1"); await page.waitForTimeout(250);
    const links = await page.locator(".planned a.plan-line").evaluateAll(as => as.map(a => a.href));
    ok(links.some(u => u === "https://www.mountain-forecast.com/peaks/Mount-Marcy/forecasts/latest") && links.some(u => /adk\.org\/high-peaks-conditions-report/.test(u)), "plan page: Mountain Forecast and conditions links " + links.length);
    ok(await page.locator(".dock").count() === 0 && await page.locator(".planned a.doc-btn", { hasText: "trip plan" }).count() === 1, "plan page: no tabs; demo trip doc link in its own section");
    await page.waitForTimeout(400);
    ok(await page.locator(".planned .wx-list .wx-day").count() === 3 && await page.locator(".planned .wx-list", { hasText: "Open-Meteo" }).count() === 1, "plan page: 3-day summit forecast with credit");
    // Demo trip doc: a made-up white page inside the app, with the crew-doc tabs and a food grid (owner, Dec 10 2026)
    await page.locator(".planned a.doc-btn", { hasText: "trip plan" }).click(); await page.waitForTimeout(250);
    ok(/#tripdoc\/demo-plan-1$/.test(page.url()) && await page.locator(".fake-doc .doc-tab").count() === 6 && await page.locator(".fake-doc .doc-table").count() === 1, "demo trip doc page opens in the app");
    // Other trips (owner, Dec 15 2026): canoe, camping... under High peaks | Other trips; never in the 46 list
    await page.goto(base + "#trips"); await page.waitForTimeout(200);
    ok(await page.locator(".trip-switch a").count() === 2 && await page.locator(".trip-tile.other-tile").count() === 0, "trips: High peaks | Other trips switch; other trips stay out of the 46 list");
    await page.locator(".trip-switch a", { hasText: "Other trips" }).click(); await page.waitForTimeout(250);
    ok(/#trips\/other$/.test(page.url()) && await page.locator(".other-tile").count() === 4, "trips: Other trips lists the demo canoe, kayak, hike and paddle trips");
    await page.locator(".other-tile", { hasText: "Loon Lagoon" }).click(); await page.waitForTimeout(250);
    ok(await page.locator(".other-sheet .stat-row", { hasText: "Canoe, Camping" }).count() === 1 && await page.locator(".other-sheet .note", { hasText: "Loons" }).count() === 1 &&
      await page.locator(".other-sheet button", { hasText: "Add photos" }).count() === 1, "other trip card: kind, notes, Add photos");
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "other trip card: no sideways scroll");
    // Bonus-list peaks on an other trip tick the list for everyone who went, and open the trip
    await page.goto(base + "#person/d-ash/bonus/fire-towers"); await page.waitForTimeout(250);
    ok(await page.locator(".bonus-peak.on", { hasText: "Owls Head Mountain" }).first().textContent().then(t => /Oct 5, 2024/.test(t)), "bonus list: a peak done on an other trip is ticked with the trip's date");
    // A fire tower on a 46 weekend, and a linked other trip (owner, Dec 17 2026; js/triplinks.js)
    ok(await page.locator(".bonus-peak.on", { hasText: "Vanderwhacker Mountain" }).first().textContent().then(t => /Sep 20, 2025/.test(t)), "bonus list: a fire tower done on a 46 hike is ticked with the hike's date");
    await page.locator(".bonus-peak.on", { hasText: "Vanderwhacker Mountain" }).first().click(); await page.waitForTimeout(300);
    ok(await page.locator(".trip-sheet .stat-row.edit-bonus", { hasText: "Vanderwhacker" }).count() === 1 &&
      await page.locator(".trip-sheet .stat-row.edit-links", { hasText: "Recovery Paddle" }).count() === 1, "46 trip card: Bonus peaks and Linked trips rows");
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "46 trip card with links: no sideways scroll");
    await page.locator(".trip-sheet .edit-links button", { hasText: "Recovery Paddle" }).click(); await page.waitForTimeout(400);
    ok(await page.locator(".other-sheet h2", { hasText: "Recovery Paddle" }).count() === 1 &&
      await page.locator(".other-sheet .stat-row.edit-links", { hasText: "Return of the Dix" }).count() === 1, "linked trip opens its card, which links back");
    await page.goto(base + "#log/demo-trip-17"); await page.waitForTimeout(300);
    ok(await page.locator(".link-pick .pick-row[aria-pressed=true]", { hasText: "Recovery Paddle" }).count() === 1 &&
      await page.locator(".bonus-pick .chip", { hasText: "Vanderwhacker" }).count() === 1, "Edit trip on a 46 hike: shows its bonus peak and linked trip");
    await page.locator(".link-pick .pick-row[aria-pressed=true]", { hasText: "Recovery Paddle" }).click();
    await page.locator(".log .save-bar .btn").click(); await page.waitForTimeout(400);
    ok(await page.evaluate(() => { const s = Data.state; return s.trips.filter(t => t.id === "demo-trip-17" || t.id === "demo-other-4").every(t => !t.links); }), "unlinking on Edit trip clears both sides");
    await page.goto(base + "#other"); await page.waitForTimeout(200);
    await page.fill("#nick", "Test float"); await page.locator(".other-log .chip", { hasText: "Kayak" }).click(); await page.fill("#date", "6/1/2021");
    await page.locator(".other-log .save-bar .btn").click(); await page.waitForTimeout(400);
    ok(/#trips\/other$/.test(page.url()) && await page.locator(".other-sheet h2", { hasText: "Test float" }).count() === 1, "log another trip: saves and opens its card");
    await page.goto(base + "#crew"); await page.waitForTimeout(200);
    ok(await page.locator(".crew .crew-hint", { hasText: "Select your profile" }).count() === 1, "Crew: 'Select your profile' at the top");
    // Blur area (owner's standing rule, Dec 10 2026): no text or buttons in the top 16 px (the test phone has no notch,
    // so 16 px stands for env(safe-area-inset-top) + 16 px).
    for (const r of ["crew", "map", "trips", "scoops", "person/d-ash", "person/d-ash/peaks", "person/d-ash/bonus/adk-29er", "plan", "planned/demo-plan-1", "tripdoc/demo-plan-1", "log", "trips/other", "person/d-ash/trips/other", "other", "other/demo-other-1"]) {
      await page.goto(base + "#" + r); await page.waitForTimeout(300);
      const bad = await page.evaluate(() => [...document.querySelectorAll("button, a, input, select, textarea, h1, h2, h3, p, span, b, label, li")].filter(el => {
        const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none" || el.closest(".sr-only")) return false;
        const rc = el.getBoundingClientRect(); if (!rc.width || !rc.height) return false;
        const texty = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(el.tagName);
        return texty && rc.top < 16 && rc.bottom > 0;
      }).map(el => el.tagName + " " + (el.textContent || "").trim().slice(0, 20)));
      ok(bad.length === 0, "blur area clear on #" + r + " " + bad.join(" | "));
    }
    ok(errors.length === 0, "plan page: no script errors " + errors.join(" | "));
    await ctx.close();
  }

  // --- The Juice look on the smallest iPhone: every screen fits and has no script errors ---
  if (part("small")) {
    const ctx = await newPhone({ ...devices["iPhone SE"] });
    await ctx.route(/opentopomap|nationalmap/, r => r.abort());
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", note(errors));
    await page.goto(base); await page.evaluate(() => localStorage.clear());
    for (const screen of ["peaks", "crew", "person/d-cedar", "person/d-cedar/stats", "person/d-cedar/trips", "log", "map", "scoops", "hike", "hike/pick"]) {
      await page.goto(base + "#" + screen); await page.reload(); await page.waitForTimeout(150);
      const w = await page.evaluate(() => { const m = document.querySelector("main"); return [document.documentElement.scrollWidth, innerWidth, m.scrollWidth, m.clientWidth]; });
      ok(w[0] <= w[1] && w[2] <= w[3], `iPhone SE ${screen}: fits (${w})`);
    }
    // Crew: one tile per hiker, most peaks first, each showing peaks / 46
    await page.goto(base + "#crew"); await page.waitForTimeout(200);
    const cts = await page.locator(".crew-tag.peaks").allInnerTexts();
    const wts = await page.locator(".crew-tag.winter").allInnerTexts();
    ok(wts.length === cts.length && wts.every(t => /^\d+ W$/.test(t.trim())) && wts.some(t => t.trim() !== "0 W"), "crew: tiles show winter count NW " + wts);
    ok(cts.length >= 3 && cts.every(t => /^\d+\/46$/.test(t.trim())) && cts.every((t, i) => i === 0 || parseInt(cts[i - 1]) >= parseInt(t)), "crew: tiles show peaks / 46, most first " + cts);
    // Peaks page: the board of all 46, tally shown, a peak opens its card with its outline on top
    await page.goto(base + "#person/d-cedar/peaks"); await page.waitForTimeout(200);
    ok(await page.locator(".board .tile").count() === 46, "board: 46 peaks");
    ok(await page.locator(".tile .ttally").count() > 0, "passport: tally shown on climbed peaks");
    await page.locator(".tile").first().click();
    ok(await page.locator(".sheet.photo-bg").count() === 0 && await page.locator(".sheet .peak-hero.on").count() === 1, "peak card: bagged outline, no photo");
    ok(/^Marcy$/.test((await page.locator(".sheet h2").innerText()).trim()) && /5,344 ft/.test(await page.locator(".sheet").innerText()), "peak card is Marcy");
    ok(errors.length === 0, "iPhone SE: no script errors " + errors.join(" | "));
    await ctx.close();
  }

  // --- Stress: smallest phone (320 px), very long names, 20 hikers ---
  if (part("stress")) {
    const ctx = await newPhone({ ...devices["iPhone SE"], viewport: { width: 320, height: 568 } });
    await ctx.route(/opentopomap|nationalmap/, r => r.abort());
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", note(errors));
    await page.goto(base); await page.evaluate(() => {
      const s = JSON.parse(JSON.stringify(DEMO_DATA));
      s.people[0].trail = "Supercalifragilisticexpialidocious12345";
      for (let i = 0; i < 14; i++) s.people.push({ id: "d-x" + i, name: "Hikername" + i, trail: "", hiker: "Y" });
      localStorage.setItem("pb.demo", JSON.stringify(s));
    });
    for (const screen of ["crew", "person/d-ash", "person/d-ash/badges", "person/d-ash/trips", "map", "plan"]) {
      await page.goto(base + "#" + screen); await page.reload(); await page.waitForTimeout(300);
      const w = await page.evaluate(() => { const m = document.querySelector("main"); return [document.documentElement.scrollWidth, innerWidth, m.scrollWidth, m.clientWidth]; });
      ok(w[0] <= w[1] && w[2] <= w[3], `320px long names ${screen}: no overflow (${w})`);
    }
    await page.goto(base + "#log"); await page.waitForTimeout(300);
    await page.getByRole("button", { name: "Lower Great Range" }).click();
    for (const n of ["Birch", "Cedar", "Fern", "Hemlock", "Sprout"]) await page.getByRole("button", { name: n, exact: true }).click();
    const w = await page.evaluate(() => { const m = document.querySelector("main"); return [document.documentElement.scrollWidth, innerWidth, m.scrollWidth, m.clientWidth]; });
    ok(w[0] <= w[1] && w[2] <= w[3], `320px who-did-which grid stays inside (${w})`);
    const chipsH = await page.goto(base + "#map").then(() => page.waitForTimeout(300)).then(() => page.locator(".map-chips").boundingBox());
    // Owner (Dec 8 2026): no sideways scrolling. 20 names can't fit one row on a 320px phone, so they wrap; none is cut off.
    const fit = await page.evaluate(() => { const b = document.querySelector(".map-chips"); return { box: b.scrollWidth <= b.clientWidth + 1,
      names: [...b.querySelectorAll(".chip")].every(c => c.scrollWidth <= c.clientWidth + 1) }; });
    ok(chipsH && fit.box && fit.names, "map name chips: 20 hikers, no sideways scroll, no name cut off " + JSON.stringify(fit));
    await page.screenshot({ path: path.join(OUT, "stress-map-320.png") });
    // Odd addresses never show a blank screen
    for (const r of ["constructor", "__proto__", "toString", "person/nope", "log/nope"]) {
      await page.goto(base + "#" + r); await page.waitForTimeout(200);
      ok(await page.locator("nav.tabs").isVisible(), `#${r} shows a screen`);
    }
    // Property versions of two past bugs (fast-check makes up the inputs; same seed every run):
    // any address shows a screen (was: #constructor showed a blank page), and any typed text shows as plain text
    // (was checked with one <img onerror> example only).
    const fc = require("fast-check");
    for (const r of fc.sample(fc.oneof(fc.string(), fc.stringMatching(/^[a-z_\/]{0,20}$/), fc.constantFrom("__proto__/x", "person/__proto__", "planned/constructor")), { numRuns: 40, seed: 46 })) {
      await page.goto(base + "#" + encodeURI(r)); await page.waitForTimeout(60);
      if (!(await page.locator("nav.tabs").isVisible())) { ok(false, "any address shows a screen: " + JSON.stringify(r)); break; }
    }
    const texts = fc.sample(fc.oneof(fc.string(), fc.string({ unit: "grapheme" }), fc.constantFrom("<b>x</b>", "<img src=x onerror=alert(1)>", "&amp;", "<script>1</script>")), { numRuns: 200, seed: 46 });
    const bad = await page.evaluate(ts => ts.filter(t => { const el = U.h("p", { title: t }, t, U.h("span", null, t)); return el.textContent !== t + t || el.querySelectorAll("*").length !== 1 || el.title !== t; }), texts);
    ok(bad.length === 0, "any typed text shows as plain text, never as page code " + JSON.stringify(bad.slice(0, 3)));
    ok(errors.length === 0, "320px: no script errors " + errors.join(" | "));
    // Double-tapping SAVE TRIP makes one trip
    await page.evaluate(() => { const s = JSON.parse(JSON.stringify(DEMO_DATA)); localStorage.setItem("pb.demo", JSON.stringify(s)); localStorage.removeItem("pb.draft"); });
    await page.goto(base + "#log"); await page.reload(); await page.waitForTimeout(300);
    await page.fill("#date", "");
    await page.getByRole("button", { name: "Porter", exact: true }).click();
    const n0 = await page.evaluate(() => JSON.parse(localStorage.getItem("pb.demo")).trips.length);
    await page.getByRole("button", { name: "SAVE TRIP" }).dblclick(); await page.waitForTimeout(300);
    const n1 = await page.evaluate(() => JSON.parse(localStorage.getItem("pb.demo")).trips.length);
    ok(n1 === n0 + 1, `double tap makes one trip (${n0} -> ${n1})`);
    await ctx.close();
  }

  // A press-and-hold edit on a trip card shows on the list behind it at once (owner, Dec 16 2026: a new trip
  // nickname didn't show on the trip button until something else redrew the screen).
  if (part("hold")) {
    const ctx = await newPhone({ ...devices["iPhone 15"] });
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", note(errors));
    await page.goto(base + "#trips"); await page.evaluate(() => { localStorage.clear(); }); await page.reload(); await page.waitForTimeout(400);
    await page.locator(".trip-tile", { hasText: "Big Slide Energy" }).click(); await page.waitForTimeout(300); // a past trip (the first tile is an upcoming plan)
    const title = page.locator(".trip-sheet h2").first(), box = await title.boundingBox();
    await page.mouse.move(box.x + 20, box.y + box.height / 2); await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up();
    await page.waitForTimeout(200);
    await page.getByRole("textbox", { name: "Trip nickname" }).fill("Held-press test name");
    await page.locator(".edit-sheet").getByRole("button", { name: "Save" }).click(); await page.waitForTimeout(300);
    ok(await page.locator(".trip-sheet h2").first().innerText().then(t => /Held-press test name/.test(t)), "nickname edit: the reopened trip card shows the new nickname");
    ok(await page.locator(".trip-tile", { hasText: "Held-press test name" }).count() === 1, "nickname edit: the trip button behind the card shows the new nickname at once");
    await page.locator(".trip-sheet .close").evaluate(b => b.click()); await page.waitForTimeout(200);
    ok(await page.locator(".trip-tile", { hasText: "Held-press test name" }).count() === 1, "nickname edit: still shown after closing the card");
    ok(errors.length === 0, "nickname edit: no script errors " + errors.join(" | "));
    await ctx.close();
  }

  await browser.close(); server.close();
  console.log(fails ? fails + " FAILED" : "ALL GOOD");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
