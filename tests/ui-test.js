// Clicks through every screen at iPhone sizes in DEMO mode and checks for errors and sideways overflow.
// Run: node tests/ui-test.js   (starts its own little web server; screenshots go to tests/screenshots/)
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = path.join(__dirname, "screenshots");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
fs.mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});

let fails = 0;
const ok = (c, what) => { if (!c) { fails++; console.log("FAIL:", what); } };

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const port = server.address().port, base = `http://127.0.0.1:${port}/index.html`;
  const browser = await chromium.launch();
  for (const [label, dev] of [["iphone-se", devices["iPhone SE"]], ["iphone-15", devices["iPhone 15"]], ["iphone-15-pro-max", devices["iPhone 15 Pro Max"]]]) {
    const ctx = await browser.newContext({ ...dev });
    await ctx.route(/opentopomap|nationalmap/, r => r.abort()); // no map tiles in tests (works like no signal)
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", e => errors.push(String(e)));
    page.on("console", m => { if (m.type() === "error" && !/ERR_FAILED|net::/.test(m.text())) errors.push(m.text()); });
    for (const screen of ["crew", "person/d-cedar", "log", "plan", "map", "badges", "scoops"]) {
      await page.goto(base + "#" + screen); await page.waitForTimeout(400);
      const wide = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      ok(wide[0] <= wide[1], `${label} ${screen}: no sideways scrolling (${wide})`);
      const inner = await page.evaluate(() => { const m = document.querySelector("main"); return m ? [m.scrollWidth, m.clientWidth] : [0, 0]; });
      ok(inner[0] <= inner[1], `${label} ${screen}: nothing sticks out inside the screen (${inner})`);
      const tabsVisible = await page.locator("nav.tabs").isVisible();
      ok(tabsVisible, `${label} ${screen}: tab bar visible`);
      if (label === "iphone-15") await page.screenshot({ path: path.join(OUT, screen.replace("/", "-") + ".png") });
    }
    ok(errors.length === 0, `${label}: no script errors: ${errors.join(" | ")}`);
    await ctx.close();
  }

  // A full flow on one phone: log a hike, catch a duplicate, rate a flavor, check the count moved.
  const ctx = await browser.newContext({ ...devices["iPhone 15"] });
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", e => errors.push(String(e)));
  await page.goto(base + "#person/d-fern"); await page.waitForTimeout(300);
  const before = await page.locator(".big-count").innerText();
  await page.evaluate(() => { localStorage.clear(); });
  // Fern logs Cliff (new for her) as herself: switch "me" to Fern in demo
  await page.evaluate(() => { const s = JSON.parse(JSON.stringify(DEMO_DATA)); s.me = "d-fern"; localStorage.setItem("pb.demo", JSON.stringify(s)); });
  await page.goto(base + "#log"); await page.reload(); await page.waitForTimeout(300);
  await page.fill("#date", "2026-09-12");
  await page.fill("#search", "cliff");
  await page.getByRole("button", { name: "Cliff", exact: true }).click();
  await page.fill("#note", "<img src=x onerror=alert(1)> =1+1");
  await page.getByRole("button", { name: "SAVE TRIP" }).click(); await page.waitForTimeout(300);
  ok(await page.getByText("Trip saved.").isVisible(), "trip saved message");
  await page.goto(base + "#person/d-fern"); await page.waitForTimeout(300);
  const after = await page.locator(".big-count").innerText();
  ok(parseInt(after) === parseInt(before) + 1, `Fern's count went up by one (${before} -> ${after})`);
  ok(await page.getByText("<img src=x onerror=alert(1)> =1+1").first().isVisible(), "a note with HTML in it shows as plain text");
  ok(await page.locator("img[src=x]").count() === 0, "no HTML got injected");
  // Same date + peak again: duplicate offer
  await page.goto(base + "#log"); await page.waitForTimeout(300);
  await page.fill("#date", "2026-09-12"); await page.fill("#search", "cliff");
  await page.getByRole("button", { name: "Cliff", exact: true }).click();
  await page.getByRole("button", { name: "SAVE TRIP" }).click(); await page.waitForTimeout(300);
  ok(await page.getByRole("heading", { name: "Already logged" }).isVisible(), "duplicate trip offers to join");
  await page.getByRole("button", { name: /ADD TO MY EARLIER TRIP|JOIN/ }).click(); await page.waitForTimeout(200);
  // Rate a flavor
  await page.goto(base + "#scoops"); await page.waitForTimeout(300);
  await page.getByRole("button", { name: /^Mint Chip/ }).click();
  await page.fill("#score", "47"); await page.getByRole("button", { name: "SAVE" }).click();
  ok(await page.getByText("Whole number from 1 to 46").isVisible(), "score 47 refused");
  await page.fill("#score", "46"); await page.getByRole("button", { name: "SAVE" }).click(); await page.waitForTimeout(200);
  ok(await page.getByText("You: 46/46").isVisible(), "rating saved");
  await page.goto(base + "#badges"); await page.waitForTimeout(300);
  ok(await page.locator(".bdg.got", { hasText: "46 out of 46" }).count() === 1, "perfect-score badge earned");
  await page.screenshot({ path: path.join(OUT, "badges-after.png") });
  ok(errors.length === 0, "flow: no script errors " + errors.join(" | "));


  // --- Every skin: every screen fits and has no script errors ---
  {
    const ctx = await browser.newContext({ ...devices["iPhone SE"] });
    await ctx.route(/opentopomap|nationalmap/, r => r.abort());
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", e => errors.push(String(e)));
    await page.goto(base);
    for (const skin of ["trailhead", "topo", "poster", "notebook", "night", "lodge", "marker"]) {
      await page.evaluate(k => { localStorage.clear(); localStorage.setItem("pb.skin", k); }, skin);
      for (const screen of ["crew", "person/d-cedar", "log", "map", "badges", "scoops", "skins"]) {
        await page.goto(base + "#" + screen); await page.reload(); await page.waitForTimeout(150);
        const w = await page.evaluate(() => { const m = document.querySelector("main"); return [document.documentElement.scrollWidth, innerWidth, m.scrollWidth, m.clientWidth]; });
        ok(w[0] <= w[1] && w[2] <= w[3], `skin ${skin} ${screen}: fits (${w})`);
      }
      ok(await page.evaluate(k => (document.documentElement.getAttribute("data-skin") || "trailhead") === k, skin), `skin ${skin} applied`);
      // Owner's rule: no rounded corners on buttons, fields, cards or signs (only stamps, patches, pins and dots are round)
      for (const screen of ["crew", "person/d-cedar", "log", "skins"]) {
        await page.goto(base + "#" + screen); await page.waitForTimeout(100);
        const round = await page.evaluate(() => [...document.querySelectorAll("button, input, select, textarea, .card, .plank, .tile, .seg, .pbar, .note, .bdg, .skin-card, .top .skin-btn")]
          .filter(el => !el.matches(".stamp, .patch") && getComputedStyle(el).borderTopLeftRadius !== "0px")
          .map(el => el.className || el.tagName));
        ok(round.length === 0, `skin ${skin} ${screen}: square corners (${round.slice(0, 5)})`);
      }
    }
    // Crew: one progress bar per hiker, most peaks first, bar width = peaks / 46
    await page.goto(base + "#crew"); await page.waitForTimeout(200);
    const rows = await page.evaluate(() => [...document.querySelectorAll(".plank")].map(el => ({
      ct: parseInt(el.querySelector(".ct").textContent, 10),
      pct: parseFloat(el.querySelector(".pbar .fill").style.width) })));
    ok(rows.length >= 3 && rows.every(r => Math.abs(r.pct - r.ct / 46 * 100) < 0.01), "crew: each bar is peaks / 46 " + JSON.stringify(rows));
    const ppl = rows.slice(1); // first sign is the team
    ok(ppl.every((r, i) => i === 0 || ppl[i - 1].ct >= r.ct), "crew: hikers sorted most peaks first");
    ok(await page.locator(".discs").count() === 0, "crew: no dots any more");
    // Passport: three views, the choice is remembered, tally shown, a peak opens its card with a picture on top
    await page.goto(base + "#person/d-cedar"); await page.waitForTimeout(200);
    for (const [btn, cls] of [["BOARD", ".board .tile"], ["PATCHES", ".patches .patch"], ["STAMPS", ".stamps .stamp"]]) {
      await page.locator(".seg button", { hasText: btn }).click();
      ok(await page.locator(cls).count() === 46, "passport " + btn + ": 46 peaks");
    }
    await page.locator(".seg button", { hasText: "BOARD" }).click();
    await page.reload(); await page.waitForTimeout(200);
    ok(await page.locator(".board .tile").count() === 46, "passport: view choice remembered after reload");
    ok(await page.locator(".tile .ttally").count() > 0, "passport: tally shown on climbed peaks");
    await page.locator(".tile").first().click();
    ok(await page.locator(".sheet.has-hero .hero").count() === 1, "peak card has a hero picture");
    ok(/Marcy, 5,344 ft/.test(await page.locator(".sheet h2").innerText()), "peak card is Marcy");
    ok(await page.evaluate(() => { const ph = PHOTOS.marcy; return !ph || /Photo:/.test(document.querySelector(".sheet .credit").textContent); }), "photo is credited");
    ok(errors.length === 0, "skins: no script errors " + errors.join(" | "));
    await ctx.close();
  }

  // --- Own peak photo (demo mode: stays on this phone) ---
  {
    const ctx = await browser.newContext({ ...devices["iPhone 13"] });
    await ctx.route(/opentopomap|nationalmap/, r => r.abort());
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", e => errors.push(String(e)));
    await page.goto(base); await page.evaluate(() => { localStorage.clear(); localStorage.setItem("pb.passportView", "board"); });
    // Someone you don't log for: no photo buttons
    await page.goto(base + "#person/d-cedar"); await page.reload(); await page.waitForTimeout(200);
    await page.locator(".tile").first().click();
    ok(await page.locator(".photo-btns").count() === 0, "photo: no add button on someone else's card");
    // Your own card: add, see it, reload, remove
    await page.goto(base + "#person/d-ash"); await page.reload(); await page.waitForTimeout(200);
    await page.locator(".tile").first().click();
    await page.locator(".photo-btns input[type=file]").setInputFiles(path.join(__dirname, "..", "img", "peaks", "gothics.jpg"));
    await page.waitForSelector(".sheet .credit:has-text(\"Ash's own photo\")", { timeout: 5000 }).catch(() => {});
    ok(/Ash's own photo/.test(await page.locator(".sheet .credit").innerText()), "photo: credit says it's Ash's own");
    await page.waitForTimeout(300);
    ok(/^url\("?blob:/.test(await page.locator(".sheet .hero").evaluate(el => el.style.backgroundImage)), "photo: shows on the card");
    ok(await page.locator(".photo-btns button", { hasText: "REMOVE PHOTO" }).count() === 1, "photo: can remove");
    await page.reload(); await page.waitForTimeout(300); await page.locator(".tile").first().click(); await page.waitForTimeout(400);
    ok(/^url\("?blob:/.test(await page.locator(".sheet .hero").evaluate(el => el.style.backgroundImage)), "photo: still there after reload");
    page.once("dialog", d => d.accept());
    await page.locator(".photo-btns button", { hasText: "REMOVE PHOTO" }).click(); await page.waitForTimeout(300);
    ok(/Wikimedia/.test(await page.locator(".sheet .credit").innerText()), "photo: removed, stock photo back");
    // Someone you log for (Sprout): button names them
    await page.goto(base + "#person/d-sprout"); await page.waitForTimeout(200);
    await page.locator(".tile").first().click();
    ok(await page.locator(".photo-btns button", { hasText: "ADD SPROUT'S PHOTO" }).count() === 1, "photo: can add for someone you log for");
    ok(errors.length === 0, "photo: no script errors " + errors.join(" | "));
    await ctx.close();
  }

  // --- Stress: smallest phone (320 px), very long names, 20 hikers ---
  {
    const ctx = await browser.newContext({ ...devices["iPhone SE"], viewport: { width: 320, height: 568 } });
    await ctx.route(/opentopomap|nationalmap/, r => r.abort());
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", e => errors.push(String(e)));
    await page.goto(base); await page.evaluate(() => {
      const s = JSON.parse(JSON.stringify(DEMO_DATA));
      s.people[0].trail = "Supercalifragilisticexpialidocious12345";
      for (let i = 0; i < 14; i++) s.people.push({ id: "d-x" + i, name: "Hikername" + i, trail: "", hiker: "Y" });
      localStorage.setItem("pb.demo", JSON.stringify(s));
    });
    for (const screen of ["crew", "person/d-ash", "map", "badges", "plan"]) {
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
    ok(chipsH && chipsH.height < 70, "map name chips stay one row with 20 hikers");
    await page.screenshot({ path: path.join(OUT, "stress-map-320.png") });
    // Odd addresses never show a blank screen
    for (const r of ["constructor", "__proto__", "toString", "person/nope", "log/nope"]) {
      await page.goto(base + "#" + r); await page.waitForTimeout(200);
      ok(await page.locator("nav.tabs").isVisible(), `#${r} shows a screen`);
    }
    ok(errors.length === 0, "320px: no script errors " + errors.join(" | "));
    // Double-tapping SAVE TRIP makes one trip
    await page.evaluate(() => { const s = JSON.parse(JSON.stringify(DEMO_DATA)); localStorage.setItem("pb.demo", JSON.stringify(s)); });
    await page.goto(base + "#log"); await page.reload(); await page.waitForTimeout(300);
    await page.getByRole("button", { name: "I only know the month or year" }).click();
    await page.fill("#fuzzy", "");
    await page.fill("#search", "porter"); await page.getByRole("button", { name: "Porter", exact: true }).click();
    const n0 = await page.evaluate(() => JSON.parse(localStorage.getItem("pb.demo")).trips.length);
    await page.getByRole("button", { name: "SAVE TRIP" }).dblclick(); await page.waitForTimeout(300);
    const n1 = await page.evaluate(() => JSON.parse(localStorage.getItem("pb.demo")).trips.length);
    ok(n1 === n0 + 1, `double tap makes one trip (${n0} -> ${n1})`);
    await ctx.close();
  }

  await browser.close(); server.close();
  console.log(fails ? fails + " FAILED" : "ALL GOOD");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
