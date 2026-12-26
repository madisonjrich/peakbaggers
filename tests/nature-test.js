// "What is this?" (js/screens/nature.js, js/naturesound.js, apps-script/NatureID.gs). Run: node tests/nature-test.js
// To also hear a real recording through the whole chain (microphone > model > list): NATURE_WAV=/path/bird.wav EXPECT="Wood Thrush" node tests/nature-test.js
const { chromium, devices } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), vm = require("vm");
const { makeWorld } = require("./fake-google.js");
const ROOT = path.join(__dirname, ".."), OUT = path.join(__dirname, "screenshots"), WAV = process.env.NATURE_WAV;
fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const ok = (c, what) => { if (!c) { fails++; console.log("FAIL:", what); } };

// ---- The server, on a fake Google ----
{
  const w = makeWorld(), token = w.signIn("ash@x.com"), jpeg = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF]), Buffer.alloc(100)]).toString("base64");
  let sent = [], answer = [200, {}];
  w.ctx.UrlFetchApp = { fetch: (url, o) => { sent.push([url, o]); return { getResponseCode: () => answer[0], getContentText: () => JSON.stringify(answer[1]) }; } };
  const ask = (kind, more) => w.call("identify", Object.assign({ kind, jpeg, month: 7 }, more), token);
  ok(!w.call("identify", { kind: "plant", jpeg }, "nope").ok, "server: strangers refused");
  ok(/isn't set up/.test(ask("plant").error) && !sent.length, "server: no key = says so, sends nothing");
  w.props.PLANTNET_KEY = "pk"; w.props.CLAUDE_KEY = "ck";
  ok(!ask("bird").ok && !ask("plant", { jpeg: "AAAA" }).ok && !sent.length, "server: bad kind or not a photo refused");
  answer = [200, { results: [{ score: .82, species: { scientificNameWithoutAuthor: "Cornus canadensis", commonNames: ["Bunchberry"] }, images: [{ url: { s: "https://bs.plantnet.org/image/s/x" }, citation: "A / CC" }] }, { score: .01, species: {} }] }];
  let r = ask("plant");
  ok(r.ok && r.matches.length === 1 && r.matches[0].name === "Bunchberry" && r.matches[0].word === "Strong match" && r.matches[0].pic, "server: plant match, weak ones dropped");
  answer = [200, { results: [{ score: .4, species: { scientificNameWithoutAuthor: "X y" }, images: [{ url: { s: "https://evil.example/x" } }] }] }];
  r = ask("plant"); ok(r.matches[0].name === "X y" && r.matches[0].pic === "" && r.matches[0].word === "Likely", "server: only Pl@ntNet pictures passed on");
  answer = [404, {}]; r = ask("plant"); ok(r.ok && !r.matches.length && /doesn't look like a plant/.test(r.note), "server: not a plant");
  const claude = (stop, text) => [200, { stop_reason: stop, content: [{ type: "thinking", thinking: "" }, { type: "text", text }] }];
  answer = claude("end_turn", JSON.stringify({ matches: [{ name: "Moose", sure: "likely", why: "Large oval pellets." }], note: "Measure one." }));
  sent = []; r = ask("scat"); const body = JSON.parse(sent[0][1].payload);
  ok(r.ok && r.matches[0].name === "Moose" && r.matches[0].word === "Likely" && r.note === "Measure one.", "server: droppings match");
  ok(body.messages[0].content[0].source.data === jpeg && /July/.test(body.messages[0].content[1].text) && !/Ash|ash@/.test(sent[0][1].payload), "server: photo and month go out, no names");
  answer = claude("refusal", ""); ok(!ask("rock").ok, "server: a refusal is an error, not an empty answer");
  answer = claude("max_tokens", "{\"matches\":"); ok(!ask("rock").ok, "server: a cut-off answer is an error");
  answer = [500, {}]; ok(!ask("rock").ok, "server: service down");
  answer = claude("end_turn", JSON.stringify({ matches: [], note: "" }));
  let last; for (let i = 0; i < 45; i++) last = ask("rock"); ok(/most photos for today/.test(last.error), "server: daily limit");
}

// ---- What the ear shows ----
{
  const c = { console, Date, Math, window: {}, navigator: {} }; vm.createContext(c);
  for (const f of ["data/naturesounds.js", "js/naturesound.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), c);
  const S = c.NATURE_SOUNDS, N = c.NatureSound, i = n => S.findIndex(s => s[0] === n), hear = (list, day) => { const h = {}; list.forEach((o, k) => { const a = new Float32Array(S.length); for (const n in o) a[i(n)] = o[n]; N.add(h, a, day, k); }); return Object.values(h).filter(N.show).map(x => x.name); };
  const june = new Date(2026, 5, 15), jan = new Date(2026, 0, 15);
  ok(S.every(s => s.length === 4 && (s[3] === "" || s[3].length === 48)) && i("Bicknell's Thrush") >= 0 && i("Spring Peeper") >= 0 && i("Coyote") >= 0, "ear: the list has the forest birds, frogs and coyote");
  ok(hear([{ Ovenbird: .6 }], june).join() === "Ovenbird", "ear: a likely bird shows");
  ok(!hear([{ Ovenbird: .3 }], june).length && hear([{ Ovenbird: .3 }, { Ovenbird: .3 }], june).length === 1, "ear: a maybe needs to be heard twice");
  ok(!hear([{ Ovenbird: .6 }], jan).length && hear([{ Ovenbird: .9 }], jan).length === 1, "ear: out of season needs a strong score");
  ok(!hear([{ Engine: .99, "Human vocal": .99 }], june).length, "ear: engines and people aren't listed");
  for (let d = 0; d < 366; d++) { const x = N.chance(S[0][3], new Date(2028, 0, 1 + d)); if (!(x >= 0 && x <= 1)) { ok(false, "ear: every day has a week, " + d); break; } }
  const t = N.resample(Float32Array.from({ length: 16000 }, (_, k) => Math.sin(k / 16000 * 2 * Math.PI * 100)), 16000);
  ok(t.length === 48000 && Math.abs(t[120] - Math.sin(120 / 48000 * 2 * Math.PI * 100)) < .01, "ear: other sample rates converted");
}

// ---- The screen ----
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".woff2": "font/woff2", ".wasm": "application/wasm" };
const server = http.createServer((q, r) => {
  if (q.url.startsWith("/js/config.js")) { r.writeHead(200, { "Content-Type": "text/javascript" }); return r.end('var PB_CONFIG = { API_URL: "" };'); }
  const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
server.listen(0, "127.0.0.1", async () => {
  const base = `http://127.0.0.1:${server.address().port}/index.html`;
  const b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"].concat(WAV ? ["--use-file-for-fake-audio-capture=" + WAV] : []) });
  for (const dev of ["iPhone SE", "iPhone 15"]) {
    const ctx = await b.newContext({ ...devices[dev] }), p = await ctx.newPage(), errs = [];
    p.on("pageerror", e => errs.push(String(e))); p.on("console", m => { if (m.type() === "error" && !/net::|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    for (const k of ["plant", "scat", "rock", "sound"]) {
      await p.goto(base + "#nature/" + k); await p.waitForTimeout(250);
      const m = await p.evaluate(() => { const s = document.querySelector("main"); return { wide: s.scrollWidth - s.clientWidth, small: [...s.querySelectorAll("button")].filter(x => x.offsetParent && x.offsetHeight < 44).length, cut: [...s.querySelectorAll("button")].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent) }; });
      ok(m.wide <= 0 && !m.small && !m.cut.length, `${dev} ${k}: fits, buttons 44 px or more ${JSON.stringify(m)}`);
      if (dev === "iPhone 15") await p.screenshot({ path: path.join(OUT, "nature-" + k + ".png") });
    }
    await p.goto(base + "#nature/scat"); await p.waitForTimeout(200);
    await p.getByRole("button", { name: "Pellets", exact: true }).click();
    ok(await p.locator(".nature-guide li").count() === 4, dev + ": droppings filter");
    if (dev === "iPhone 15") {
      await p.goto(base + "#crew"); await p.waitForTimeout(200); await p.locator(".log-btn").click(); await p.getByRole("link", { name: "What is this?" }).click(); await p.waitForTimeout(200);
      ok(await p.locator(".nature-kinds").isVisible(), "opens from the + menu");
      await p.goto(base + "#nature/sound"); await p.waitForTimeout(200);
      await p.getByRole("button", { name: "Listen", exact: true }).click();
      await p.waitForFunction(() => /Listening|voices|couldn't/.test(document.querySelector(".nature-state").textContent), null, { timeout: 30000 });
      await p.waitForTimeout(WAV ? 14000 : 6000);
      ok(/Listening|voices/.test(await p.locator(".nature-state").innerText()), "listening: " + await p.locator(".nature-state").innerText());
      if (WAV) { const t = await p.locator(".nature-list").innerText(); console.log("Heard:", t.replace(/\n+/g, " | ")); ok(t.includes(process.env.EXPECT || ""), "heard " + process.env.EXPECT); }
      await p.screenshot({ path: path.join(OUT, "nature-listening.png") });
      await p.getByRole("button", { name: "Stop", exact: true }).click(); ok(await p.getByRole("button", { name: "Listen", exact: true }).isVisible(), "stops");
      await p.goto(base + "#nature/rock"); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, "nature-rock-full.png") });
    }
    ok(!errs.length, dev + ": no script errors: " + errs.join(" | ")); await ctx.close();
  }
  await b.close(); server.close(); console.log(fails ? fails + " failed" : "All nature tests passed."); process.exit(fails ? 1 : 0);
});
