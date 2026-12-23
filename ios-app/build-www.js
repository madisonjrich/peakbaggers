// Copies the web app's files into www/, which the iPhone app carries inside it (so it opens with no signal).
// The list of files comes from sw.js, the same list the web app keeps on phones, plus the photo folders.
// DEMO=1 leaves out the server address, for test builds: made-up hikers, nothing saved to the sheet.
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = path.join(__dirname, "www");
const list = /var FILES = (\[[\s\S]*?\]);/.exec(fs.readFileSync(path.join(ROOT, "sw.js"), "utf8"));
if (!list) throw new Error("Can't find the FILES list in sw.js");
const files = JSON.parse(list[1].replace(/,\s*\]$/, "]")).filter(f => f !== "./");
fs.rmSync(OUT, { recursive: true, force: true });
for (const f of files) { const to = path.join(OUT, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), to); }
for (const d of ["img/peaks", ...(process.env.DEMO ? ["img/crew-demo"] : [])]) fs.cpSync(path.join(ROOT, d), path.join(OUT, d), { recursive: true });
if (process.env.DEMO) fs.writeFileSync(path.join(OUT, "js/config.js"), 'var PB_CONFIG = { API_URL: "" };\n');
// Every script and style the page asks for must be inside, or the app would open broken with no signal.
const html = fs.readFileSync(path.join(OUT, "index.html"), "utf8");
const missing = [...html.matchAll(/(?:src|href)="((?:js|data|css|vendor)\/[^"]+)"/g)].map(m => m[1]).filter(f => !fs.existsSync(path.join(OUT, f)));
if (missing.length) throw new Error("Missing from sw.js FILES: " + missing.join(", "));
console.log(files.length + " files copied into www/");
