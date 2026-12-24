// Which browser engine the screen tests run in. Chrome's engine (Chromium) unless ENGINE says otherwise:
//   ENGINE=webkit node tests/ui-test.js   -> Apple's engine, the one iPhones use (GitHub runs this on a Mac after
//   every push, see .github/workflows/iphone-engine.yml; the Claude cloud machines only have Chromium).
const playwright = require("playwright");
const name = process.env.ENGINE || "chromium";
if (name !== "chromium" && name !== "webkit") throw new Error("ENGINE must be chromium or webkit, not " + name);
module.exports = { name, engine: playwright[name], devices: playwright.devices };
