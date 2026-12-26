// @ts-check
// CONFIG: which server (Apps Script web app, address ends in /exec) this copy of the app talks to.
// Paste an address from Deploy > Manage deployments. Empty = DEMO mode with made-up hikers (nothing is saved to a sheet).
// These addresses are not secrets: the server only answers people who signed in with a code.
// Only the crew's real site and the iPhone app get LIVE. Every other address (the test site, a laptop) gets TEST, so
// code being tried out can't reach the crew's real log (owner, Dec 26 2026; docs/TEST-SITE.md).
var PB_CONFIG = (function () {
  "use strict";
  var LIVE = "https://script.google.com/macros/s/AKfycbzYBce8DYAje-kpqU5VHaLTYHCNirMlDKQdHjQel2n1UhE-6UShER_L1-FwIXLSpUhHxQ/exec";
  var TEST = "https://script.google.com/macros/s/AKfycbxG9OrxwkZ0VnhK0xYizXJ787cmYy_0kTlIKNi4OaqTd3NdgljpzNtUoVAHrRzX1Sya/exec"; // the test copy of the sheet
  var crew = location.hostname === "madisonjrich.github.io" || location.protocol === "capacitor:"; // capacitor: = inside the iPhone app
  return { API_URL: crew ? LIVE : TEST };
})();
