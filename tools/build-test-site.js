// Makes the TEST SITE in dist/: the same app files, marked TEST (name, icon, a yellow tag). Nothing in the repo is changed.
// The test site's host (Cloudflare) runs this by itself after every push. By hand: node tools/build-test-site.js
// Setup and how to use it: docs/TEST-SITE.md. The crew's app on GitHub Pages never uses this file.
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "dist");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8"), write = (f, s) => fs.writeFileSync(path.join(OUT, f), s);
// Swap one piece of text for another; stop if it isn't there, so a renamed line can't quietly leave the test site looking live.
function swap(text, from, to) { if (!text.includes(from)) throw new Error("Not found: " + from); return text.split(from).join(to); }

fs.rmSync(OUT, { recursive: true, force: true });
for (const d of ["css", "data", "fonts", "icons", "img", "js", "vendor"]) {
  fs.cpSync(path.join(ROOT, d), path.join(OUT, d), { recursive: true, filter: f => !f.split(path.sep).includes("private") });
}

let page = read("index.html");
page = swap(page, "<title>Peak Baggers</title>", "<title>TEST Peak Baggers</title>");
page = swap(page, 'apple-mobile-web-app-title" content="Peak Baggers"', 'apple-mobile-web-app-title" content="PB TEST"');
page = swap(page, 'href="icons/', 'href="icons/test/');
page = swap(page, "</head>", '<link rel="stylesheet" href="css/testsite.css">\n</head>');
write("index.html", page);

const man = JSON.parse(read("manifest.json"));
man.name = "TEST Peak Baggers"; man.short_name = "PB TEST";
man.icons.forEach(i => { i.src = swap(i.src, "icons/", "icons/test/"); });
write("manifest.json", JSON.stringify(man, null, 2));

// Every build gets its own cache name, so a phone always picks up the newest test build, even if nobody raised pb-vNNN.
// "index.html" comes off the list because Cloudflare forwards that address to "./", which is on the list already.
const build = execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim().slice(0, 7) + "-" + Date.now().toString(36);
let sw = read("sw.js");
if (!/var CACHE = "pb-v\d+";/.test(sw)) throw new Error("Not found: the CACHE line in sw.js");
sw = sw.replace(/var CACHE = "pb-v\d+";/, 'var CACHE = "pb-test-' + build + '";');
sw = swap(sw, '"index.html", ', '"css/testsite.css", ');
sw = swap(sw, '"icons/icon-', '"icons/test/icon-');
write("sw.js", sw);

// The yellow tag on the bottom row carries the version number (js/update.js), so it can be read on every screen.
const version = /var PB_VERSION = (\d+);/.exec(read("js/update.js"));
if (!version) throw new Error("Not found: PB_VERSION in js/update.js");
write("css/testsite.css", swap(read("css/testsite.css"), "TEST VERSION", "TEST " + version[1]));

write("404.html", "Not found"); // without this file Cloudflare answers a missing picture with the whole app page
write("_headers", "/*\n  X-Robots-Tag: noindex\n"); // keep the test site out of search engines
console.log("Test site built in dist/ (" + build + ")");
